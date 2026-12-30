//! Independent, strict reader for the subset of FIT used by the settings editor.
//! The complete file stays in the local process. The web view gets labels and scalar values.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub type Edits = BTreeMap<String, u32>;
pub type Result<T> = std::result::Result<T, &'static str>;

#[derive(Deserialize, Serialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Field {
    pub key: String,
    message_id: u16,
    field_id: u8,
    #[serde(default)]
    pub value: u32,
    pub label: String,
    pub group: String,
    pub time: bool,
    pub editable: bool,
    pub options: Vec<String>,
}

#[derive(Clone, Copy)]
struct Slot {
    offset: usize,
    len: usize,
    kind: u8,
    big: bool,
}
struct Definition {
    id: u16,
    big: bool,
    parts: Vec<(u8, usize, u8)>,
    extra: usize,
}
pub struct Document {
    pub bytes: Vec<u8>,
    slots: BTreeMap<(u16, u8), Option<Slot>>,
    pub fields: Vec<Field>,
}

pub fn crc(data: &[u8]) -> u16 {
    data.iter().fold(0u16, |mut c, &byte| {
        c ^= byte as u16;
        for _ in 0..8 {
            c = if c & 1 == 1 {
                (c >> 1) ^ 0xa001
            } else {
                c >> 1
            };
        }
        c
    })
}
pub fn require(valid: bool) -> Result<()> {
    if valid { Ok(()) } else { Err("invalid") }
}
fn number(bytes: &[u8], big: bool) -> Result<u32> {
    if bytes.len() == 1 {
        return Ok(bytes[0] as u32);
    }
    let ar: [u8; 4] = bytes.try_into().map_err(|_| "invalid")?;
    Ok(if big {
        u32::from_be_bytes(ar)
    } else {
        u32::from_le_bytes(ar)
    })
}
impl Document {
    fn parse(bytes: Vec<u8>, fields: Vec<Field>) -> Result<Self> {
        require(bytes.len() >= 16 && matches!(bytes[0], 12 | 14) && &bytes[8..12] == b".FIT")?;
        let mut p = bytes[0] as usize;
        let end = bytes.len() - 2;
        require(number(&bytes[4..8], false)? as usize + p == end && crc(&bytes) == 0)?;
        require(p == 12 || bytes[12..14] == [0, 0] || crc(&bytes[..14]) == 0)?;
        let mut defs: BTreeMap<u8, Definition> = BTreeMap::new();
        let mut slots = BTreeMap::new();
        while p < end {
            let hdr = bytes[p];
            p += 1;
            require(hdr & 0x80 == 0)?;
            let index = hdr & 15;
            if hdr & 64 != 0 {
                require(p + 5 <= end && bytes[p + 1] <= 1)?;
                let big = bytes[p + 1] == 1;
                let pair = [bytes[p + 2], bytes[p + 3]];
                let id = if big {
                    u16::from_be_bytes(pair)
                } else {
                    u16::from_le_bytes(pair)
                };
                let count = bytes[p + 4] as usize;
                p += 5;
                require(p + 3 * count <= end)?;
                let mut parts = Vec::with_capacity(count);
                for _ in 0..count {
                    parts.push((bytes[p], bytes[p + 1] as usize, bytes[p + 2]));
                    p += 3;
                }
                let mut extra = 0;
                if hdr & 32 != 0 {
                    require(p < end)?;
                    let n = bytes[p] as usize;
                    p += 1;
                    require(p + 3 * n <= end)?;
                    for _ in 0..n {
                        extra += bytes[p + 1] as usize;
                        p += 3
                    }
                }
                defs.insert(
                    index,
                    Definition {
                        id,
                        big,
                        parts,
                        extra,
                    },
                );
            } else {
                require(hdr & 48 == 0)?;
                let def = defs.get(&index).ok_or("invalid")?;
                for &(num, len, kind) in &def.parts {
                    require(p + len <= end)?;
                    let slot = Slot {
                        offset: p,
                        len,
                        kind,
                        big: def.big,
                    };
                    slots
                        .entry((def.id, num))
                        .and_modify(|v| *v = None)
                        .or_insert(Some(slot));
                    p += len;
                }
                p += def.extra;
                require(p <= end)?;
            }
        }
        let doc = Self {
            bytes,
            slots,
            fields,
        };
        let identity = doc.slot(0, 0)?;
        let unit = doc.slot(0, 3)?;
        require(
            identity.len == 1
                && doc.read(identity)? == 2
                && unit.len == 4
                && !matches!(doc.read(unit)?, 0 | u32::MAX),
        )?;
        for field in &doc.fields {
            let slot = doc.slot(field.message_id, field.field_id)?;
            require(if field.time {
                slot.len == 4 && slot.kind == 134
            } else {
                slot.len == 1 && slot.kind == 0
            })?;
            require(doc.read(slot)? == field.value)?;
        }
        Ok(doc)
    }
    fn slot(&self, msg: u16, id: u8) -> Result<Slot> {
        self.slots
            .get(&(msg, id))
            .copied()
            .flatten()
            .ok_or("invalid")
    }
    fn read(&self, s: Slot) -> Result<u32> {
        number(&self.bytes[s.offset..s.offset + s.len], s.big)
    }
    pub fn patch(&self, edits: &Edits) -> Result<Vec<u8>> {
        require(!edits.is_empty() && edits.len() <= self.fields.len())?;
        let mut next = self.bytes.clone();
        for (key, &v) in edits {
            let field = self
                .fields
                .iter()
                .find(|f| f.key == *key && f.editable)
                .ok_or("invalid")?;
            require(v != field.value)?;
            let s = self.slot(field.message_id, field.field_id)?;
            if field.time {
                require(v < 86400 && v % 60 == 0)?;
                let value = if s.big {
                    v.to_be_bytes()
                } else {
                    v.to_le_bytes()
                };
                next[s.offset..s.offset + 4].copy_from_slice(&value);
            } else {
                require((v as usize) < field.options.len() && v < 255)?;
                next[s.offset] = v as u8;
            }
        }
        if edits.contains_key("sleep") || edits.contains_key("wake") {
            let time = |k: &str| {
                edits
                    .get(k)
                    .copied()
                    .or_else(|| self.fields.iter().find(|f| f.key == k).map(|f| f.value))
            };
            if time("wake") == time("sleep") {
                return Err("sleep");
            }
        }
        let end = next.len() - 2;
        let sum = crc(&next[..end]);
        next[end..].copy_from_slice(&sum.to_le_bytes());
        require(crc(&next) == 0)?;

        let check = Self::parse(next.clone(), vec![])?;
        require(check.unit() == self.unit())?;
        for f in &self.fields {
            require(
                check.read(check.slot(f.message_id, f.field_id)?)?
                    == edits.get(&f.key).copied().unwrap_or(f.value),
            )?;
        }
        Ok(next)
    }
    pub fn unit(&self) -> u32 {
        self.read(self.slot(0, 3).unwrap()).unwrap()
    }
    pub fn preview(&self, edits: &Edits) -> Result<usize> {
        Ok(self
            .patch(edits)?
            .iter()
            .zip(&self.bytes)
            .filter(|(x, y)| x != y)
            .count())
    }
    pub fn load(bytes: Vec<u8>, original: bool) -> Result<Self> {
        require(bytes.len() <= 8 * 1024 * 1024)?;
        let mut d = Self::parse(bytes, vec![])?;
        for mut f in schema() {
            let Ok(s) = d.slot(f.message_id, f.field_id) else {
                continue;
            };
            if if f.time {
                s.len != 4 || s.kind != 134
            } else {
                s.len != 1 || s.kind != 0
            } {
                continue;
            }
            f.value = d.read(s)?;
            if if f.time {
                f.value >= 86400
            } else {
                f.value == 255
            } {
                continue;
            }
            f.editable &=
                (f.key != "depth" || original) && (f.time || (f.value as usize) < f.options.len());
            d.fields.push(f);
        }
        if d.fields
            .iter()
            .filter(|f| f.time && f.value % 60 == 0)
            .count()
            != 2
        {
            for f in &mut d.fields {
                if f.time {
                    f.editable = false
                }
            }
        }
        Ok(d)
    }
    pub fn energy_slot(&self, other: &Self) -> Result<(u16, u8)> {
        require(self.unit() == other.unit() && self.bytes.len() == other.bytes.len())?;
        let mut diff = self
            .bytes
            .iter()
            .zip(&other.bytes)
            .take(self.bytes.len() - 2)
            .enumerate()
            .filter(|(_, (a, b))| a != b);
        let (off, (&0, &1)) = diff.next().ok_or("invalid")? else {
            return Err("invalid");
        };
        require(diff.next().is_none())?;
        let (&k, _) = self
            .slots
            .iter()
            .find(|(_, s)| s.is_some_and(|s| s.offset == off && s.len == 1 && s.kind == 0))
            .ok_or("invalid")?;
        require(
            matches!(k.0, 2 | 415)
                && k != (2, 86)
                && !schema().iter().any(|f| (f.message_id, f.field_id) == k),
        )?;
        Ok(k)
    }
    pub fn energy(&self, k: (u16, u8)) -> Result<u8> {
        let s = self.slot(k.0, k.1)?;
        require(s.len == 1 && s.kind == 0 && self.bytes[s.offset] <= 1)?;
        Ok(self.bytes[s.offset])
    }
    pub fn toggle(&self, k: (u16, u8)) -> Result<Vec<u8>> {
        let mut b = self.bytes.clone();
        b[self.slot(k.0, k.1)?.offset] = 1 - self.energy(k)?;
        seal(&mut b);
        require(Self::load(b.clone(), false)?.energy(k)? != self.energy(k)?)?;
        Ok(b)
    }
}
pub fn schema() -> Vec<Field> {
    serde_json::from_str(include_str!("schema.json")).expect("FIT schema")
}
fn seal(b: &mut [u8]) {
    let n = b.len() - 2;
    let sum = crc(&b[..n]);
    b[n..].copy_from_slice(&sum.to_le_bytes());
}
pub fn fixture() -> Vec<u8> {
    let mut b = vec![
        14, 16, 0, 0, 0, 0, 0, 0, 46, 70, 73, 84, 0, 0, 64, 0, 0, 0, 0, 2, 0, 1, 0, 3, 4, 140, 0,
        2, 57, 48, 0, 0,
    ];
    for f in schema() {
        b.extend([64, 0, 0, f.message_id as u8, 0, 1, f.field_id]);
        if f.time {
            b.extend([4, 134, 0]);
            b.extend((if f.key == "sleep" { 79200u32 } else { 21600 }).to_le_bytes())
        } else {
            b.extend([
                1,
                0,
                0,
                matches!(
                    f.key.as_str(),
                    "time" | "depth" | "move" | "activity" | "wrist"
                ) as u8,
            ]);
        }
    }
    let size = b.len() as u32 - 14;
    b[4..8].copy_from_slice(&size.to_le_bytes());
    seal(&mut b[..14]);
    b.extend([0, 0]);
    seal(&mut b);
    b
}
pub fn auxiliary(b: &[u8]) -> bool {
    if b.len() < 22 || !matches!(b[0], 12 | 14) || &b[8..12] != b".FIT" || crc(b) != 0 {
        return false;
    }
    let p = b[0] as usize;
    let end = b.len() - 2;
    if number(&b[4..8], false).unwrap() as usize + p != end
        || (p == 14 && b[12..14] != [0, 0] && crc(&b[..14]) != 0)
        || p + 6 > end
        || !(64..80).contains(&b[p])
        || b[p + 2] > 1
        || b[p + 3..p + 5] != [0, 0]
    {
        return false;
    }
    let mut off = p + 7 + 3 * b[p + 5] as usize;
    if off >= end || b[off - 1] != b[p] & 15 {
        return false;
    }
    for v in b[p + 6..off - 1].chunks_exact(3) {
        if v == [0, 1, 0] {
            return off < end && matches!(b[off], 29 | 41);
        }
        off += v[1] as usize
    }
    false
}
#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> Vec<u8> {
        let body = vec![
            64, 0, 0, 0, 0, 2, 0, 1, 0, 3, 4, 140, 0, 2, 1, 0, 0, 0, 65, 0, 0, 2, 0, 1, 4, 1, 0, 1,
            0,
        ];
        let mut b = vec![12, 16, 0, 0, body.len() as u8, 0, 0, 0, 46, 70, 73, 84];
        b.extend(body);
        b.extend(crc(&b).to_le_bytes());
        b
    }
    fn fields() -> Vec<Field> {
        vec![Field {
            key: "time".into(),
            label: String::new(),
            group: String::new(),
            message_id: 2,
            field_id: 4,
            value: 0,
            time: false,
            editable: true,
            options: vec!["12".into(), "24".into()],
        }]
    }
    #[test]
    fn changes_only_field_and_checksum() {
        let d = Document::parse(fixture(), fields()).unwrap();
        let diff = d.patch(&Edits::from([("time".into(), 1)])).unwrap();
        assert_eq!(diff[40], 1);
        assert_eq!(d.bytes[40], 0);
    }
    #[test]
    fn rejects_bad_data() {
        let mut data = fixture();
        for i in 0..data.len() {
            assert!(Document::parse(data[..i].to_vec(), fields()).is_err())
        }
        data[34] ^= 1;
        assert!(Document::parse(data, fields()).is_err());
    }
    #[test]
    fn rejects_missing_unchanged_and_out_of_range() {
        let d = Document::parse(fixture(), fields()).unwrap();
        for (k, v) in [("time", 0), ("time", 2), ("depth", 1)] {
            assert!(d.preview(&Edits::from([(k.into(), v)])).is_err());
        }
    }
}
