//! Narrow reader for known one-byte settings in format 44. Unknown data is preserved.
use crate::{
    device::{Device, FIT, FOCUS, PREV, TEMP},
    fit::{Document, Edits, Result, require},
    store::Store,
    vault::{self, Files, Vault, hash},
};
use base64::{Engine as _, engine::general_purpose::STANDARD as B64};
use serde_json::{Value, json};
use std::{collections::BTreeMap, path::Path};
#[derive(PartialEq, Debug)]
pub struct Profile(pub BTreeMap<String, (usize, u32)>);
#[derive(Clone, Copy)]
struct Token {
    key: u64,
    kind: u64,
    start: usize,
    end: usize,
    value: u64,
}
fn var(data: &[u8], p: &mut usize) -> Result<u64> {
    let mut out = 0;
    for i in 0..10 {
        let b = *data.get(*p).ok_or("invalid")?;
        *p += 1;
        require(i < 9 || b < 2)?;
        out |= ((b & 127) as u64) << (i * 7);
        if b < 128 {
            return Ok(out);
        }
    }
    Err("invalid")
}
fn decode(data: &[u8], mut p: usize, end: usize) -> Result<Vec<Token>> {
    let data = data.get(..end).ok_or("invalid")?;
    let mut result = vec![];
    while p < end {
        let h = var(data, &mut p)?;
        require((8..80000).contains(&h))?;
        let kind = h & 7;
        let mut start = p;
        let mut value = 0;
        match kind {
            0 => value = var(data, &mut p)?,
            1 => p += 8,
            5 => p += 4,
            2 => {
                let n = var(data, &mut p)?;
                require(n <= data.len() as u64)?;
                start = p;
                p += n as usize
            }
            _ => return Err("invalid"),
        }
        require(p <= end && result.len() < 65536)?;
        result.push(Token {
            key: h >> 3,
            kind,
            start,
            end: p,
            value,
        });
    }
    Ok(result)
}
fn one(list: &[Token], key: u64) -> Result<Token> {
    let mut items = list.iter().filter(|x| x.key == key);
    let t = *items.next().ok_or("invalid")?;
    require(items.next().is_none())?;
    Ok(t)
}
pub fn parse(b: &[u8]) -> Result<Profile> {
    require((80..=1048576).contains(&b.len()))?;
    let root = decode(b, 0, b.len())?;
    let ver = one(&root, 1)?;
    require(ver.kind == 0 && ver.value == 44)?;
    let sub = |t: Token| {
        require(t.kind == 2)?;
        decode(b, t.start, t.end)
    };
    let profiles = sub(one(&root, 2)?)?;
    let mut map = BTreeMap::new();
    for mode in 1..=3 {
        let group = sub(one(&profiles, mode)?)?;
        for section in [1, 5] {
            for t in sub(one(&group, section)?)? {
                let k = format!("{mode}.{section}.{}", t.key);
                let mut put = |k: String, f: Token| -> Result<()> {
                    if f.kind == 0 && f.end == f.start + 1 {
                        require(map.insert(k, (f.start, f.value as u32)).is_none())?;
                    }
                    Ok(())
                };
                if section == 1 && (2..=4).contains(&t.key) && t.kind == 2 {
                    for leaf in sub(t)? {
                        put(format!("{k}.{}", leaf.key), leaf)?
                    }
                } else {
                    put(k, t)?
                }
            }
        }
        require(
            map.get(&format!("{mode}.5.3")).is_some_and(|x| x.1 <= 3)
                && map.contains_key(&format!("{mode}.5.10")),
        )?;
    }
    Ok(Profile(map))
}
pub const TOPICS: [&str; 10] = [
    "Яркость",
    "Тайм-аут",
    "Всегда включённый дисплей",
    "Жест запястья",
    "Экран при оповещении",
    "Уведомления телефона",
    "Уведомления приложений",
    "Уведомления о сообщениях",
    "Уведомления о звонках",
    "Время показа уведомления",
];
pub fn choices(topic: usize) -> Vec<u32> {
    match topic {
        0 => vec![0, 1, 2, 3],
        1 => vec![4, 8, 15, 30],
        9 => vec![10, 15, 30, 60],
        _ => vec![0, 1],
    }
}
pub fn label(topic: usize, n: u32) -> String {
    match topic {
        0 => ["Минимальная", "Низкая", "Средняя", "Высокая"]
            .get(n as usize)
            .unwrap_or(&"—")
            .to_string(),
        1 | 9 => format!("{n} с"),
        _ => if n == 0 { "Выкл." } else { "Вкл." }.into(),
    }
}
fn binding(d: &Device) -> String {
    format!(
        "bindings-{}-{}",
        &hash(&d.unit.to_le_bytes())[..12],
        d.version.replace('.', "-")
    )
}
pub struct Rule {
    pub key: String,
    pub topic: usize,
    pub codes: Vec<u32>,
    pub current: u32,
}
impl Profile {
    pub fn signature(&self) -> String {
        hash(
            self.0
                .iter()
                .map(|(k, (_, v))| format!("{k}={v}"))
                .collect::<Vec<_>>()
                .join(",")
                .as_bytes(),
        )
    }
    pub fn rules(&self, d: &Device, v: &Vault) -> Result<Vec<Rule>> {
        let mut rules = vec![];
        for m in 1..=3 {
            for (k, i, codes) in [("5.3", 0, choices(0)), ("5.10", 1, vec![4, 8, 15])] {
                let key = format!("{m}.{k}");
                let current = self.0[&key].1;
                if codes.contains(&current) {
                    rules.push(Rule {
                        key,
                        topic: i,
                        codes,
                        current,
                    })
                }
            }
        }
        for link in v.get::<Vec<Value>>(&binding(d))?.unwrap_or_default() {
            let key = link["Path"].as_str().ok_or("vault")?.to_owned();
            let Some(topic) = TOPICS
                .iter()
                .position(|t| Some(*t) == link["Name"].as_str())
            else {
                continue;
            };
            let Some(&(_, current)) = self.0.get(&key) else {
                continue;
            };
            let codes = vec![num(&link["From"])?, num(&link["To"])?];
            if !codes.contains(&current) || !codes.iter().all(|n| choices(topic).contains(n)) {
                continue;
            }
            rules.retain(|r| {
                r.key != key && !(r.topic == topic && r.key.as_bytes()[0] == key.as_bytes()[0])
            });
            rules.push(Rule {
                key,
                topic,
                codes,
                current,
            });
        }
        Ok(rules)
    }
    pub fn patch(&self, b: &[u8], delta: &Edits, rules: &[Rule]) -> Result<Vec<u8>> {
        require(!delta.is_empty())?;
        let mut next = b.to_vec();
        for (k, &n) in delta {
            require(
                n < 128
                    && rules
                        .iter()
                        .any(|r| &r.key == k && r.codes.contains(&n) && r.current != n),
            )?;
            next[self.0[k].0] = n as u8;
        }
        let actual = parse(&next)?;
        require(actual.0.len() == self.0.len())?;
        for (k, (pos, n)) in &self.0 {
            require(actual.0.get(k) == Some(&(*pos, *delta.get(k).unwrap_or(n))))?
        }
        Ok(next)
    }
}
fn num(n: &Value) -> Result<u32> {
    n.as_u64()
        .and_then(|v| u32::try_from(v).ok())
        .ok_or("invalid")
}
fn decode64(b: &Value) -> Result<Vec<u8>> {
    B64.decode(b.as_str().ok_or("vault")?).map_err(|_| "vault")
}
fn same(d: &Device, p: &Value) -> Result<()> {
    require(p["Unit"] == d.unit && p["Version"] == d.version)
}
pub fn start(
    v: &Vault,
    d: &Device,
    b: &[u8],
    mode: u8,
    topic: usize,
    from: u32,
    to: u32,
) -> Result<()> {
    require(
        d.advanced()
            && (1..=3).contains(&mode)
            && topic < TOPICS.len()
            && from != to
            && choices(topic).contains(&from)
            && choices(topic).contains(&to),
    )?;
    parse(b)?;
    v.set("learn3",&json!({"Unit":d.unit,"Version":d.version,"mode":mode,"topic":topic,"from":from,"to":to,"raw":B64.encode(b)}))
}
pub fn learn(v: &Vault, d: &Device, b: &[u8]) -> Result<()> {
    let p = v.get::<Value>("learn3")?.ok_or("invalid")?;
    same(d, &p)?;
    let topic = num(&p["topic"])? as usize;
    let mode = num(&p["mode"])?;
    let x = num(&p["from"])?;
    let y = num(&p["to"])?;
    require(
        topic < TOPICS.len()
            && d.advanced()
            && x != y
            && choices(topic).contains(&x)
            && choices(topic).contains(&y),
    )?;
    let old = decode64(&p["raw"])?;
    let a = parse(&old)?;
    let z = parse(b)?;
    let mut diff =
        a.0.iter()
            .filter(|(k, f)| z.0.get(*k).map(|p| p.1) != Some(f.1));
    let (k, &(_, n)) = diff.next().ok_or("invalid")?;
    require(diff.next().is_none() && a.0.keys().eq(z.0.keys()) && n == x && z.0[k].1 == y)?;
    let section = if topic < 5 { 5 } else { 1 };
    require(k.starts_with(&format!("{mode}.{section}.")))?;
    if section == 1 {
        require(k.ends_with(".1") || k.ends_with(".6"))?
    }
    require(k.ends_with(".5.3") == (topic == 0) && k.ends_with(".5.10") == (topic == 1))?;
    let name = binding(d);
    let mut links = v.get::<Vec<Value>>(&name)?.unwrap_or_default();
    links.retain(|l| {
        l["Path"] != *k
            && !(l["Name"] == TOPICS[topic]
                && l["Path"]
                    .as_str()
                    .is_some_and(|k| k.starts_with(&format!("{mode}."))))
    });
    links.push(json!({"Name":TOPICS[topic],"Path":k,"From":x,"To":y,"A":label(topic,x),"B":label(topic,y)}));
    v.set(&name, &links)?;
    v.clear("learn3")
}
pub fn proof(v: &Vault, d: &Device) -> Result<(u16, u8)> {
    let p = v.get::<Value>("power-proof")?.ok_or("invalid")?;
    same(d, &p)?;
    require(d.writable() && d.import && p["Before"] == p["After"])?;
    let a = Document::load(decode64(&p["Before"])?, d.original())?;
    require(a.unit() == d.unit)?;
    a.energy_slot(&Document::load(decode64(&p["During"])?, d.original())?)
}
pub fn calibrate(v: &Vault, d: &Device, doc: &Document) -> Result<()> {
    require(d.writable() && d.import && doc.unit() == d.unit)?;
    let Some(mut p) = v.get::<Value>("power-step")? else {
        return v.set("power-step",&json!({"Unit":d.unit,"Version":d.version,"Before":B64.encode(&doc.bytes),"During":null,"Gone":false}));
    };
    same(d, &p)?;
    let a = Document::load(decode64(&p["Before"])?, d.original())?;
    if p["During"].is_null() {
        a.energy_slot(doc)?;
        p["During"] = json!(B64.encode(&doc.bytes));
        p["Gone"] = json!(false);
        v.set("power-step", &p)
    } else {
        require(a.bytes == doc.bytes)?;
        a.energy_slot(&Document::load(decode64(&p["During"])?, d.original())?)?;
        p["After"] = p["Before"].clone();
        v.set("power-proof", &p)?;
        v.clear("power-step")
    }
}
pub fn send(
    s: &dyn Store,
    d: &Device,
    doc: &Document,
    v: &Vault,
    b: &[u8],
    delta: &Edits,
) -> Result<()> {
    require(d.advanced() && s.read(FOCUS)? == b)?;
    let q = d.ready(s, doc, v)?;
    let p = parse(b)?;
    let next = p.patch(b, delta, &p.rules(d, v)?)?;
    let path = v.snapshot(Files::from([
        (FIT.into(), doc.bytes.clone()),
        (FOCUS.into(), b.to_vec()),
    ]))?;
    let receipt = json!({"Unit":d.unit,"Version":d.version,"Delta":delta,"Backup":path,"Previous":hash(b),"Expected":hash(&next),"Removed":false});
    require(q == d.ready(s, doc, v)?)?;
    v.set("focus-sent", &receipt)?;
    let result = (|| {
        s.create(TEMP, &next)?;
        require(s.read(TEMP)? == next)?;
        d.check(s, doc)?;
        require(q == d.queue(s)? && s.read(FOCUS)? == b && !s.exists(PREV)?)?;
        s.rename(FOCUS, PREV)?;
        require(s.read(PREV)? == b && !s.exists(FOCUS)?)?;
        s.rename(TEMP, FOCUS)?;
        require(s.read(FOCUS)? == next && s.read(PREV)? == b)?;
        s.remove(PREV)
    })();
    if result.is_err() {
        let _ = recover(s, d, doc, v);
    }
    result
}
pub fn recover(s: &dyn Store, d: &Device, doc: &Document, v: &Vault) -> Result<()> {
    let receipt = v.get::<Value>("focus-sent")?.ok_or("invalid")?;
    same(d, &receipt)?;
    require(d.advanced())?;
    d.check(s, doc)?;
    let path = Path::new(receipt["Backup"].as_str().ok_or("vault")?);
    require(v.paths().contains(&path.to_owned()))?;
    let saved = vault::unpack(&vault::read(path)?)?;
    let original = saved.get(FOCUS).ok_or("vault")?;
    require(
        hash(original) == receipt["Previous"]
            && Document::load(saved.get(FIT).ok_or("vault")?.clone(), true)?.unit() == d.unit,
    )?;
    if s.exists(PREV)? {
        require(s.read(PREV)? == *original)?;
        if s.exists(FOCUS)? && hash(&s.read(FOCUS)?) == receipt["Expected"] && !s.exists(TEMP)? {
            s.rename(FOCUS, TEMP)?;
        }
        if !s.exists(FOCUS)? {
            s.rename(PREV, FOCUS)?;
        }
    }
    if !s.exists(FOCUS)? {
        s.create(FOCUS, original)?
    }
    require(s.read(FOCUS)? == *original)?;
    if s.exists(TEMP)? {
        if hash(&s.read(TEMP)?) == receipt["Expected"] {
            s.remove(TEMP)?
        } else {
            s.rename(
                TEMP,
                &format!(
                    "Settings/GCC{}.partial",
                    &hash(vault::stamp().as_bytes())[..5]
                ),
            )?
        }
    }
    if s.exists(PREV)? && s.read(PREV)? == *original {
        s.remove(PREV)?
    }
    require(!s.exists(TEMP)? && !s.exists(PREV)?)?;
    v.clear("focus-sent")
}
