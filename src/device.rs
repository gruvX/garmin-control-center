use crate::{
    fit::{Document, Result, auxiliary, require},
    store::{Connection, Store, component},
    vault::{Files, Vault, hash},
};
use roxmltree::Node;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
pub const FIT: &str = "Settings/Settings.fit";
pub const FOCUS: &str = "Settings/FocusSettings.bin";
pub const PREV: &str = "Settings/GCCPREV.bak";
pub const TEMP: &str = "Settings/GCCNEXT.tmp";
pub const MODEL: &str = "fenix 9 Pro - inReach, 51mm";
#[derive(Serialize, Deserialize, PartialEq, Debug, Clone)]
#[serde(rename_all = "PascalCase")]
pub struct Device {
    pub unit: u32,
    pub name: String,
    pub version: String,
    pub import: bool,
}
pub fn watch(s: &str) -> bool {
    let s = s
        .to_lowercase()
        .replace('ē', "e")
        .replace('í', "i")
        .replace(['®', '™'], "");
    let name = s.trim().strip_prefix("garmin ").unwrap_or(s.trim()).trim();
    [
        "fenix",
        "forerunner",
        "epix",
        "instinct",
        "venu",
        "vivoactive",
        "vivomove",
        "vivosmart",
        "vivofit",
        "enduro",
        "marq",
        "tactix",
        "quatix",
        "descent",
        "approach s",
        "approach j",
        "d2",
        "lily",
        "swim",
        "legacy",
        "fr ",
        "fr9",
        "fr7",
        "fr6",
        "fr5",
        "fr2",
    ]
    .iter()
    .any(|k| name.starts_with(k))
}
fn child<'a, 'b>(n: Node<'a, 'b>, k: &str) -> Option<Node<'a, 'b>> {
    let mut c = n
        .children()
        .filter(|x| x.has_tag_name(k) && x.tag_name().namespace() == n.tag_name().namespace());
    let first = c.next()?;
    c.next().is_none().then_some(first)
}
fn text<'a, 'b>(n: Node<'a, 'b>, k: &str) -> &'a str {
    child(n, k)
        .and_then(|v| v.text())
        .unwrap_or_default()
        .trim()
}
impl Device {
    pub fn parse(b: &[u8]) -> Result<Self> {
        require(b.len() <= 4194304)?;
        let xml = roxmltree::Document::parse_with_options(
            std::str::from_utf8(b).map_err(|_| "invalid")?,
            roxmltree::ParsingOptions {
                allow_dtd: false,
                nodes_limit: 200000,
                ..Default::default()
            },
        )
        .map_err(|_| "invalid")?;
        let root = xml.root_element();
        require(root.has_tag_name("Device"))?;
        let model = child(root, "Model").ok_or("invalid")?;
        let name = text(model, "Description");
        require(!name.is_empty() && name.len() <= 128 && !name.chars().any(char::is_control))?;
        let unit = text(root, "Id").parse().unwrap_or_default();
        let version = text(model, "SoftwareVersion")
            .parse::<u32>()
            .ok()
            .filter(|&n| n > 0)
            .map(|v| format!("{}.{:02}", v / 100, v % 100))
            .unwrap_or_else(|| "—".into());
        let tag = |n: Node, k: &str| {
            n.has_tag_name(k) && n.tag_name().namespace() == root.tag_name().namespace()
        };
        let import = root
            .descendants()
            .filter(|n| tag(*n, "DataType") && text(*n, "Name") == "FIT_TYPE_2")
            .flat_map(|n| n.children())
            .any(|f| {
                tag(f, "File")
                    && text(f, "TransferDirection") == "InputToUnit"
                    && child(f, "Location").is_some_and(|l| {
                        text(l, "Path")
                            .replace('\\', "/")
                            .trim_matches('/')
                            .eq_ignore_ascii_case("Garmin/NewFiles")
                            && text(l, "FileExtension").eq_ignore_ascii_case("FIT")
                    })
            });
        Ok(Self {
            unit,
            version,
            import,
            name: name.into(),
        })
    }
    pub fn writable(&self) -> bool {
        watch(&self.name) && !matches!(self.unit, 0 | u32::MAX) && self.version != "—"
    }
    pub fn original(&self) -> bool {
        self.name == MODEL
    }
    pub fn advanced(&self) -> bool {
        self.original() && self.version == "8.26"
    }
    pub fn demo() -> Self {
        Self {
            unit: 12345,
            version: "8.26".into(),
            import: true,
            name: MODEL.into(),
        }
    }
    pub fn check(&self, s: &dyn Store, doc: &Document) -> Result<()> {
        s.refresh();
        require(
            self.writable()
                && self.unit == doc.unit()
                && *self == Self::parse(&s.read("GarminDevice.xml")?)?
                && doc.bytes == s.read(FIT)?,
        )
    }
    pub fn queue(&self, s: &dyn Store) -> Result<Files> {
        let mut files = Files::new();
        for f in s.files("NewFiles")? {
            let b = f.as_bytes();
            require(
                b.len() == 40
                    && b[36..].eq_ignore_ascii_case(b".fit")
                    && b[..36].iter().enumerate().all(|(i, c)| {
                        if [8, 13, 18, 23].contains(&i) {
                            *c == b'-'
                        } else {
                            c.is_ascii_hexdigit()
                        }
                    }),
            )?;
            let data = s.read(&format!("NewFiles/{f}"))?;
            require(auxiliary(&data))?;
            files.insert(f, hash(&data).into_bytes());
        }
        Ok(files)
    }
    pub fn ready(&self, s: &dyn Store, doc: &Document, v: &Vault) -> Result<Files> {
        self.check(s, doc)?;
        require(
            v.get::<Value>("pending")?.is_none()
                && v.get::<Value>("focus-sent")?.is_none()
                && (!self.original() || (!s.exists(TEMP)? && !s.exists(PREV)?)),
        )?;
        if self.advanced() {
            crate::profile::parse(&s.read(FOCUS)?)?;
        }
        self.queue(s)
    }
    pub fn backup(&self, s: &dyn Store, doc: &Document, v: &Vault) -> Result<()> {
        let mut files = Files::from([(FIT.to_string(), doc.bytes.clone())]);
        let mut size = doc.bytes.len();
        for dir in ["Settings", "Sports", "Apps/Settings", "Backup/Backups"] {
            if !s.exists(dir)? {
                continue;
            }
            for file in s.files(dir)? {
                let path = format!("{dir}/{file}");
                require(component(&file))?;
                if path.eq_ignore_ascii_case(FIT) {
                    continue;
                }
                if dir == "Backup/Backups"
                    || [".set", ".bin", ".fit"]
                        .iter()
                        .any(|ext| file.to_ascii_lowercase().ends_with(ext))
                {
                    let b = s.read(&path)?;
                    size += b.len();
                    require(size <= 268435456 && files.len() < 8192)?;
                    files.insert(path, b);
                }
            }
        }
        require(
            *self == Self::parse(&s.read("GarminDevice.xml")?)?
                && doc.unit() == self.unit
                && s.read(FIT)? == doc.bytes,
        )?;
        v.snapshot(files)?;
        Ok(())
    }
    pub fn stage(
        &self,
        s: &dyn Store,
        doc: &Document,
        v: &Vault,
        patch: &[u8],
        delta: Value,
    ) -> Result<()> {
        require(
            self.import
                && Document::load(patch.to_vec(), self.original())?.unit() == self.unit
                && patch != doc.bytes,
        )?;
        let q = self.ready(s, doc, v)?;
        let backup = v.snapshot(Files::from([(FIT.into(), doc.bytes.clone())]))?;
        let tmp = format!(
            "NewFiles/GCC{}.tmp",
            &hash(crate::vault::stamp().as_bytes())[..5]
        );
        require(self.ready(s, doc, v)? == q && !s.exists(&tmp)?)?;
        v.set(
            "pending",
            &json!({"Unit":self.unit,"Changes":delta,"Hash":hash(patch),"Backup":backup}),
        )?;
        let dest = "NewFiles/Settings.fit";
        let result = (|| {
            s.create(&tmp, patch)?;
            require(s.read(&tmp)? == patch)?;
            self.check(s, doc)?;
            require(!s.exists(dest)? && s.files("NewFiles")?.len() == q.len() + 1)?;
            for (file, h) in q {
                require(hash(&s.read(&format!("NewFiles/{file}"))?).as_bytes() == h)?
            }
            s.rename(&tmp, dest)?;
            require(s.read(dest)? == patch)
        })();
        if result.is_err() {
            if s.read(&tmp).is_ok_and(|b| b == patch) {
                s.remove(&tmp)?
            }
            if !s.exists(dest)? && !s.exists(&tmp)? {
                v.clear("pending")?
            }
        }
        result
    }
    pub fn install(
        &self,
        s: &dyn Store,
        doc: &Document,
        v: &Vault,
        name: &str,
        data: &[u8],
    ) -> Result<()> {
        require(face_name(name) && (1024..=10000000).contains(&data.len()))?;
        let q = self.ready(s, doc, v)?;
        require(self.original() || !apps(s)?.is_empty())?;
        let path = format!("Apps/{name}");
        let key = hash(crate::vault::stamp().as_bytes());
        let tmp = format!("Apps/GCC{}.tmp", &key[..5]);
        let old = format!("Apps/GCC{}.bak", &key[..5]);
        require(!s.exists(&tmp)? && !s.exists(&old)?)?;
        let before = if s.exists(&path)? {
            let b = s.read(&path)?;
            require(!b.is_empty() && b != data)?;
            v.save_face(name, &b)?;
            Some(b)
        } else {
            None
        };
        s.create(&tmp, data)?;
        let result = (|| {
            require(s.read(&tmp)? == data && self.ready(s, doc, v)? == q)?;
            if let Some(b) = &before {
                require(&s.read(&path)? == b)?;
                s.rename(&path, &old)?;
            }
            s.rename(&tmp, &path)?;
            require(s.read(&path)? == data)
        })();
        if result.is_err() {
            if let Some(b) = &before {
                if s.exists(&old)? && s.read(&old)? == *b && !s.exists(&path)? {
                    s.rename(&old, &path)?;
                }
            }
            if s.read(&tmp).is_ok_and(|b| b == data) {
                s.remove(&tmp)?
            }
        } else if let Some(b) = before {
            if s.read(&old)? == b {
                s.remove(&old)?
            }
        }
        result
    }
}
pub fn apps(s: &dyn Store) -> Result<Vec<String>> {
    Ok(s.files("Apps")?
        .into_iter()
        .filter(|x| x.to_ascii_lowercase().ends_with(".prg"))
        .collect())
}
pub fn face_name(name: &str) -> bool {
    let Some((stem, ext)) = name.rsplit_once('.') else {
        return false;
    };
    component(name)
        && ext.eq_ignore_ascii_case("prg")
        && (1..=63).contains(&stem.len())
        && stem.as_bytes()[0].is_ascii_alphanumeric()
        && stem
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}
pub fn details(c: &Connection, d: &Device) -> Value {
    json!({"name":d.name,"version":d.version,"transport":c.kind,"free":c.free,"total":c.total,"battery":c.battery,"mode":"limited"})
}
