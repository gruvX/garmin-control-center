//! Face Studio. Projects contain settings, generated Connect IQ sources and optional
//! locally compiled programs. Private signing material lives outside the projects.
use crate::{
    desktop,
    fit::{Result, require},
    vault::{self, hash},
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    fs,
    io::Write,
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
};
use windows::{
    Win32::Security::Cryptography::*,
    core::{GUID, PCWSTR},
};

pub const TARGET: &str = "fenix9pro51mm";
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
#[serde(deny_unknown_fields)]
pub struct Design {
    pub id: String,
    pub name: String,
    pub device: String,
    pub layout: u8,
    pub color: String,
    pub slots: [u8; 3],
    pub seconds: u8,
    pub aod: u8,
    pub hour12: bool,
    pub width: u8,
    pub shift: i8,
    pub day_first: bool,
    pub tint: bool,
}
#[derive(Serialize, Deserialize, Default)]
struct Tools {
    java: PathBuf,
    jar: PathBuf,
}
#[derive(Serialize, Deserialize)]
struct Product {
    version: String,
    fingerprint: String,
    filename: String,
    hash: String,
}
fn root() -> PathBuf {
    vault::base().join("Studio")
}
fn folder(id: &str) -> Result<PathBuf> {
    require(id.len() == 32 && id.bytes().all(|b| b.is_ascii_hexdigit()))?;
    Ok(root().join("Projects").join(id))
}
fn uuid() -> Result<String> {
    Ok(format!(
        "{:032x}",
        GUID::new().map_err(|_| "vault")?.to_u128()
    ))
}
fn write(file: &Path, b: &[u8]) -> Result<()> {
    let temp = file.with_extension(uuid()?);
    fs::write(&temp, b)
        .and_then(|_| fs::rename(temp, file))
        .map_err(|_| "vault")
}
fn to_bytes<T: Serialize>(v: &T) -> Result<Vec<u8>> {
    serde_json::to_vec_pretty(v).map_err(|_| "invalid")
}
fn load<T: serde::de::DeserializeOwned>(p: &Path) -> Result<T> {
    let b = fs::read(p).map_err(|_| "vault")?;
    require(b.len() < 1_000_000)?;
    serde_json::from_slice(&b).map_err(|_| "invalid")
}
fn configured() -> Tools {
    let mut tools: Tools = load(&root().join("tools.json")).unwrap_or_default();
    if !tools.jar.is_file() {
        let mut locations = vec![];
        for dir in ["APPDATA", "LOCALAPPDATA"] {
            if let Some(p) = std::env::var_os(dir) {
                let f = PathBuf::from(p).join("Garmin/ConnectIQ/current-sdk.cfg");
                if let Ok(s) = fs::read_to_string(f) {
                    locations.push(PathBuf::from(s.trim_start_matches('\u{feff}').trim()))
                }
            }
        }
        if let Some(s) = std::env::var_os("CONNECTIQ_HOME") {
            locations.push(PathBuf::from(s))
        }
        if let Some(f) = locations
            .iter()
            .map(|p| p.join("bin/monkeybrains.jar"))
            .find(|f| f.is_file())
        {
            tools.jar = f
        }
    }
    if !tools.java.is_file() {
        let mut dirs = vec![];
        if let Some(s) = std::env::var_os("JAVA_HOME") {
            dirs.push(PathBuf::from(s).join("bin"));
        }
        if let Some(s) = std::env::var_os("PATH") {
            dirs.extend(std::env::split_paths(&s).filter(|p| p.is_absolute()))
        }
        if let Some(f) = dirs
            .iter()
            .map(|p| p.join("java.exe"))
            .find(|f| f.is_file())
        {
            tools.java = f
        }
    }
    tools
}
fn devices() -> Vec<Value> {
    let mut list = vec![];
    if let Some(dir) = std::env::var_os("APPDATA") {
        for f in fs::read_dir(PathBuf::from(dir).join("Garmin/ConnectIQ/Devices"))
            .into_iter()
            .flatten()
            .flatten()
        {
            let Ok(info) = load::<Value>(&f.path().join("compiler.json")) else {
                continue;
            };
            let Some(id) = info["deviceId"].as_str() else {
                continue;
            };
            let res = &info["resolution"];
            if id.len() <= 50
                && id.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_')
                && res["height"] == res["width"]
                && res["width"].as_u64().unwrap_or(0) >= 360
                && info["displayType"] == "amoled"
                && info["appTypes"]
                    .as_array()
                    .is_some_and(|a| a.iter().any(|t| t["type"] == "watchFace"))
            {
                list.push(json!({"id":id,"name":info["displayName"],"size":res["height"]}))
            }
        }
    }
    list.sort_by_key(|v| v["id"] != TARGET);
    list
}
fn generate_key() -> Result<Vec<u8>> {
    // Use the OS provider for an ephemeral RSA key, exporting PKCS#8 for the SDK.
    struct Handle(NCRYPT_HANDLE);
    impl Drop for Handle {
        fn drop(&mut self) {
            unsafe {
                let _ = NCryptFreeObject(self.0);
            }
        }
    }
    unsafe {
        let flags = NCRYPT_FLAGS(0);
        let mut provider = NCRYPT_PROV_HANDLE::default();
        NCryptOpenStorageProvider(&mut provider, MS_KEY_STORAGE_PROVIDER, 0)
            .map_err(|_| "signing")?;
        let _p = Handle(NCRYPT_HANDLE(provider.0));
        let mut key = NCRYPT_KEY_HANDLE::default();
        NCryptCreatePersistedKey(
            provider,
            &mut key,
            NCRYPT_RSA_ALGORITHM,
            PCWSTR::null(),
            CERT_KEY_SPEC(0),
            flags,
        )
        .map_err(|_| "signing")?;
        let h = Handle(NCRYPT_HANDLE(key.0));
        NCryptSetProperty(h.0, NCRYPT_LENGTH_PROPERTY, &4096u32.to_le_bytes(), flags)
            .map_err(|_| "signing")?;
        NCryptSetProperty(
            h.0,
            NCRYPT_EXPORT_POLICY_PROPERTY,
            &NCRYPT_ALLOW_PLAINTEXT_EXPORT_FLAG.to_le_bytes(),
            flags,
        )
        .map_err(|_| "signing")?;
        NCryptFinalizeKey(key, flags).map_err(|_| "signing")?;
        let mut n = 0;
        NCryptExportKey(
            key,
            None,
            NCRYPT_PKCS8_PRIVATE_KEY_BLOB,
            None,
            None,
            &mut n,
            flags,
        )
        .map_err(|_| "signing")?;
        require((1000..8192).contains(&n))?;
        let mut b = vec![0; n as usize];
        NCryptExportKey(
            key,
            None,
            NCRYPT_PKCS8_PRIVATE_KEY_BLOB,
            None,
            Some(&mut b),
            &mut n,
            flags,
        )
        .map_err(|_| "signing")?;
        b.truncate(n as usize);
        Ok(b)
    }
}
struct SigningFile(PathBuf);
impl Drop for SigningFile {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.0);
    }
}
fn signing_file() -> Result<SigningFile> {
    let dir = root().join("Signing");
    fs::create_dir_all(&dir).map_err(|_| "vault")?;
    let key = dir.join("studio.dpapi");
    if !key.try_exists().map_err(|_| "vault")? {
        vault::save(&key, &generate_key()?, false)?;
    }
    let p = dir.join(uuid()?).with_extension("der");
    let mut file = fs::File::create_new(&p).map_err(|_| "vault")?;
    let tmp = SigningFile(p);
    file.write_all(&vault::read(&key)?).map_err(|_| "vault")?;
    drop(file);
    Ok(tmp)
}
impl Design {
    pub fn validate(&self) -> Result<()> {
        if !self.id.is_empty() {
            folder(&self.id)?;
        }
        if self.name.trim().is_empty()
            || self.name.chars().count() > 24
            || !self
                .name
                .chars()
                .all(|c| c.is_alphanumeric() || " ._+-".contains(c))
        {
            return Err("badName");
        }
        require(
            !self.device.is_empty()
                && self.device.len() <= 50
                && self
                    .device
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b == b'_'),
        )?;
        require(
            self.color.len() == 6
                && self.color.bytes().all(|b| b.is_ascii_hexdigit())
                && self.layout < 3
                && self.slots.iter().all(|i| *i < 8)
                && self.seconds < 3
                && self.aod < 3
                && (7..=16).contains(&self.width)
                && (-12..=12).contains(&self.shift),
        )
    }
    fn dir(&self) -> Result<PathBuf> {
        folder(&self.id)
    }
    fn prg(&self) -> String {
        format!("WQ{}.prg", self.id[..6].to_ascii_uppercase())
    }
    fn manifest(&self) -> String {
        format!(
            r#"<?xml version="1.0" encoding="UTF-8"?>
<iq:manifest xmlns:iq="http://www.garmin.com/xml/connectiq" version="3">
 <iq:application entry="StudioApp" id="{}" launcherIcon="@Drawables.Icon" minApiLevel="4.0.0" name="@Strings.Name" type="watchface">
  <iq:products><iq:product id="{}"/></iq:products>
  <iq:permissions><iq:uses-permission id="SensorHistory"/></iq:permissions>
  <iq:languages><iq:language>eng</iq:language></iq:languages>
  <iq:barrels/>
 </iq:application>
</iq:manifest>
"#,
            self.id, self.device
        )
    }
    fn code(&self) -> String {
        let color = u32::from_str_radix(&self.color, 16).unwrap();
        let dim = |div| {
            format!(
                "{:06X}",
                (color >> 16) / div << 16 | ((color >> 8) & 255) / div << 8 | (color & 255) / div
            )
        };
        include_str!("../face/Studio.mc")
            .replace("@COLOR@", &self.color)
            .replace("@DARK@", &dim(6))
            .replace("@DIM@", &dim(2))
            .replace("@LAYOUT@", &self.layout.to_string())
            .replace("@AOD@", &self.aod.to_string())
            .replace("@SECONDS@", &self.seconds.to_string())
            .replace("@WIDTH@", &self.width.to_string())
            .replace("@SHIFT@", &self.shift.to_string())
            .replace("@SLOTS@", &format!("{:?}", self.slots))
            .replace("@HOUR12@", &self.hour12.to_string())
            .replace("@TINT@", &self.tint.to_string())
            .replace("@DAYFIRST@", &self.day_first.to_string())
    }
    fn source(&self) -> Result<PathBuf> {
        let dir = self.dir()?.join("Generated");
        fs::create_dir_all(dir.join("source"))
            .and_then(|_| fs::create_dir_all(dir.join("resources")))
            .map_err(|_| "vault")?;
        for (name,data) in [
 ("manifest.xml",self.manifest()),("monkey.jungle","project.manifest = manifest.xml\nbase.sourcePath = source\nbase.resourcePath = resources\n".into()),
 ("source/Studio.mc",self.code()),
 ("resources/resources.xml",format!(r#"<resources><string id="Name">{}</string><bitmap id="Icon" filename="icon.svg"/></resources>"#,self.name)),
 ("resources/icon.svg",format!(r##"<svg xmlns="http://www.w3.org/2000/svg" width="65" height="65" viewBox="0 0 65 65"><circle cx="32" cy="32" r="31" fill="#111918"/><circle cx="32" cy="32" r="27" stroke="#{}" fill="none" stroke-width="3"/><path d="M12 32 L21 32 L26 19 L34 46 L40 27 L44 32 L53 32" stroke="#{}" fill="none" stroke-width="4"/></svg>"##,self.color,self.color))
 ]{write(&dir.join(name),data.as_bytes())?;}
        Ok(dir)
    }
    fn save(&mut self) -> Result<()> {
        self.validate()?;
        if self.id.is_empty() {
            self.id = uuid()?;
        }
        let dir = self.dir()?;
        fs::create_dir_all(&dir).map_err(|_| "vault")?;
        self.source()?;
        write(&dir.join("face.json"), &to_bytes(self)?)
    }
    fn fingerprint(&self) -> String {
        hash(&to_bytes(self).unwrap())
    }
    pub fn product(&self) -> Result<(String, Vec<u8>)> {
        self.validate()?;
        let dir = self.dir()?;
        let record: Product = load(&dir.join("build.json"))?;
        require(
            record.version == env!("CARGO_PKG_VERSION")
                && record.fingerprint == self.fingerprint()
                && record.filename == self.prg(),
        )?;
        let data = fs::read(dir.join(&record.filename)).map_err(|_| "vault")?;
        require(hash(&data) == record.hash)?;
        Ok((record.filename, data))
    }
    fn compile(&self) -> Result<()> {
        let tools = configured();
        if !tools.java.is_file()
            || !tools.jar.is_file()
            || !devices().iter().any(|v| v["id"] == self.device)
        {
            return Err("noSdk");
        }
        let out = self.dir()?;
        let dir = out.join("Generated");
        let temp = out.join(format!("{}.prg", uuid()?));
        let key = signing_file()?;
        let result = Command::new(&tools.java)
            .current_dir(tools.jar.parent().ok_or("noSdk")?)
            .creation_flags(0x08000000)
            .args([
                "-Xms64m",
                "-Dfile.encoding=UTF-8",
                "-jar",
                "monkeybrains.jar",
                "-f",
            ])
            .arg(dir.join("monkey.jungle"))
            .args(["-d", &self.device, "-y"])
            .arg(&key.0)
            .arg("-o")
            .arg(&temp)
            .arg("-r")
            .output()
            .map_err(|_| "noSdk")?;
        drop(key);
        let mut log = result.stdout;
        log.extend(result.stderr);
        write(&out.join("compile.log"), &log)?;
        if !result.status.success() {
            let _ = fs::remove_file(&temp);
            return Err("compileError");
        }
        let b = fs::read(&temp).map_err(|_| "compileError")?;
        require((1024..=10000000).contains(&b.len()))?;
        fs::rename(&temp, out.join(self.prg())).map_err(|_| "vault")?;
        let _ = fs::remove_file(temp.with_extension("prg.debug.xml"));
        write(
            &out.join("build.json"),
            &to_bytes(&Product {
                fingerprint: self.fingerprint(),
                filename: self.prg(),
                hash: hash(&b),
                version: env!("CARGO_PKG_VERSION").into(),
            })?,
        )
    }
}
pub fn command(cmd: &str, design: Option<Design>) -> Result<Value> {
    let mut selected = None;
    let mut error = None;
    match cmd {
        "studioList" => {}
        "studioJava" | "studioSdk" => {
            let mut tools = configured();
            let jar = cmd == "studioSdk";
            if let Some(file) = desktop::choose_tool(jar)? {
                if jar {
                    tools.jar = file
                } else {
                    tools.java = file
                }
                fs::create_dir_all(root()).map_err(|_| "vault")?;
                write(&root().join("tools.json"), &to_bytes(&tools)?)?;
            }
        }
        "studioSave" | "studioBuild" => {
            let mut d = design.ok_or("invalid")?;
            d.save()?;
            if cmd == "studioBuild" {
                error = d.compile().err()
            }
            selected = Some(d.id);
        }
        "studioFolder" => {
            let d = design.ok_or("invalid")?;
            let dir = d.dir()?;
            require(dir.join("face.json").is_file())?;
            let exe =
                PathBuf::from(std::env::var_os("SystemRoot").ok_or("vault")?).join("explorer.exe");
            Command::new(exe).arg(dir).spawn().map_err(|_| "vault")?;
        }
        _ => return Err("blocked"),
    }
    let mut projects = vec![];
    for e in fs::read_dir(root().join("Projects"))
        .into_iter()
        .flatten()
        .flatten()
    {
        let p = e.path().join("face.json");
        if let Ok(d) = load::<Design>(&p) {
            if d.validate().is_ok() && d.dir().ok().as_ref() == Some(&e.path()) {
                let built = d.product().is_ok();
                projects.push(json!({"face":d,"built":built,"file":d.prg()}));
            }
        }
    }
    projects.sort_by_key(|p| p["face"]["name"].to_string());
    let tools = configured();
    Ok(
        json!({"mode":"studio","projects":projects,"selected":selected,"problem":error,"devices":devices(),"java":tools.java.is_file(),"sdk":tools.jar.is_file()}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    fn example() -> Design {
        Design {
            id: "".into(),
            name: "Vector".into(),
            device: TARGET.into(),
            layout: 0,
            color: "C6FF62".into(),
            slots: [0, 1, 2],
            seconds: 0,
            aod: 0,
            hour12: false,
            width: 14,
            shift: 0,
            day_first: true,
            tint: true,
        }
    }
    #[test]
    fn designs_are_data() {
        let mut d = example();
        for layout in 0..3 {
            d.layout = layout;
            d.validate().unwrap();
            assert!(!d.code().contains('@'));
            assert!(d.code().contains(&format!("const style = {layout};")));
        }
        d.name = "</string>".into();
        assert!(d.validate().is_err());
        d = example();
        d.color = "BAD;00".into();
        assert!(d.validate().is_err());
        d = example();
        d.id = "../folder".into();
        assert!(d.validate().is_err());
        d = example();
        d.slots[2] = 9;
        assert!(d.validate().is_err());
    }
    #[test]
    #[ignore = "Uses a local Connect IQ SDK and a dedicated Studio key. Generates three sample projects."]
    fn studio_sdk() {
        for i in 0..3 {
            let mut d = example();
            d.layout = i;
            d.name = ["Vector", "Duplex", "Orbit"][i as usize].into();
            d.color = ["C6FF62", "FF914E", "72E0FF"][i as usize].into();
            d.seconds = i;
            d.width = if i == 1 { 16 } else { 13 };
            let existing = command("studioList", None).unwrap();
            if let Some(face) = existing["projects"]
                .as_array()
                .unwrap()
                .iter()
                .find(|f| f["face"]["name"] == d.name && f["face"]["layout"] == i)
            {
                d.id = face["face"]["id"].as_str().unwrap().to_string();
                if face["face"] != json!(d) {
                    d.id.clear();
                    d.name.push_str(" Sample");
                }
            }
            d.save().unwrap();
            println!("Compiling {}", d.name);
            d.compile().unwrap();
            let (filename, b) = d.product().unwrap();
            let file = d.dir().unwrap().join(filename);
            assert!(fs::read(&file).unwrap() == b);
            let mut other = d.clone();
            other.device = "wrongtarget".into();
            assert!(other.product().is_err());
            println!("{} bytes", b.len());
            d.tint = !d.tint;
            assert!(d.product().is_err());
        }
    }
}
