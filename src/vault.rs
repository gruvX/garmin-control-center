//! Windows user-scoped snapshots. On-disk format remains compatible with 2.x.
use crate::{
    device::Device,
    fit::{Result, require},
};
use serde::{Serialize, de::DeserializeOwned};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    io::{Cursor, Read, Write},
    path::{Path, PathBuf},
};
use windows::{
    Win32::{
        Foundation::{HLOCAL, LocalFree},
        Security::Cryptography::*,
        System::SystemInformation::GetLocalTime,
    },
    core::PCWSTR,
};
pub type Files = BTreeMap<String, Vec<u8>>;
pub fn hash(b: &[u8]) -> String {
    format!("{:X}", Sha256::digest(b))
}
pub fn base() -> PathBuf {
    PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap()).join("GarminControlCenter")
}
pub fn stamp() -> String {
    let d = unsafe { GetLocalTime() };
    format!(
        "{:04}{:02}{:02}-{:02}{:02}{:02}-{:03}",
        d.wYear, d.wMonth, d.wDay, d.wHour, d.wMinute, d.wSecond, d.wMilliseconds
    )
}
fn protect(bytes: &[u8], encrypt: bool) -> Result<Vec<u8>> {
    require(!bytes.is_empty() && bytes.len() <= 300_000_000)?;
    let input = CRYPT_INTEGER_BLOB {
        cbData: bytes.len() as u32,
        pbData: bytes.as_ptr() as *mut u8,
    };
    let mut out = CRYPT_INTEGER_BLOB::default();
    // DPAPI owns the output allocation until LocalFree. The input is borrowed for this call only.
    unsafe {
        if encrypt {
            CryptProtectData(
                &input,
                PCWSTR::null(),
                None,
                None,
                None,
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        } else {
            CryptUnprotectData(
                &input,
                None,
                None,
                None,
                None,
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        }
        .map_err(|_| "vault")?;
        require(!out.pbData.is_null())?;
        let result = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        let _ = LocalFree(Some(HLOCAL(out.pbData.cast())));
        Ok(result)
    }
}
pub fn read(p: &Path) -> Result<Vec<u8>> {
    let data = fs::read(p).map_err(|_| "vault")?;
    protect(&data, false)
}
pub(crate) fn save(p: &Path, data: &[u8], replace: bool) -> Result<()> {
    let parent = p.parent().ok_or("vault")?;
    fs::create_dir_all(parent).map_err(|_| "vault")?;
    let tmp = p.with_extension(format!("{}.{}.tmp", std::process::id(), stamp()));
    let mut f = fs::File::create_new(&tmp).map_err(|_| "vault")?;
    let result = (|| {
        f.write_all(&protect(data, true)?)
            .and_then(|_| f.sync_all())
            .map_err(|_| "vault")?;
        drop(f);
        require(read(&tmp)? == data && (replace || !p.exists()))?;
        fs::rename(&tmp, p).map_err(|_| "vault")
    })();
    if result.is_err() {
        let _ = fs::remove_file(tmp);
    }
    result
}
pub fn archive(files: &Files) -> Result<Vec<u8>> {
    let mut z = zip::ZipWriter::new(Cursor::new(vec![]));
    for (name, data) in files {
        z.start_file(
            name.replace('\\', "/"),
            zip::write::SimpleFileOptions::default()
                .compression_method(zip::CompressionMethod::Deflated),
        )
        .map_err(|_| "vault")?;
        z.write_all(data).map_err(|_| "vault")?;
    }
    Ok(z.finish().map_err(|_| "vault")?.into_inner())
}
pub fn unpack(data: &[u8]) -> Result<Files> {
    let mut zip = zip::ZipArchive::new(Cursor::new(data)).map_err(|_| "vault")?;
    let mut files = Files::new();
    let mut left = 268435456u64;
    require(zip.len() <= 8192)?;
    for i in 0..zip.len() {
        let f = zip.by_index(i).map_err(|_| "vault")?;
        require(f.size() <= left && f.enclosed_name().is_some())?;
        let name = f.name().replace('\\', "/");
        let mut bytes = vec![];
        f.take(left + 1)
            .read_to_end(&mut bytes)
            .map_err(|_| "vault")?;
        left = left.checked_sub(bytes.len() as u64).ok_or("vault")?;
        require(files.insert(name, bytes).is_none())?;
    }
    Ok(files)
}
#[derive(Clone)]
pub struct Vault(pub PathBuf);
impl Vault {
    pub fn for_device(id: u32) -> Self {
        Self(base().join("Devices").join(&hash(&id.to_le_bytes())[..24]))
    }
    pub fn resume() -> Result<Device> {
        serde_json::from_slice(&read(&base().join("last-device.dpapi"))?).map_err(|_| "vault")
    }
    pub fn select(&self, dev: &Device) -> Result<()> {
        self.set("device", dev)?;
        save(
            &base().join("last-device.dpapi"),
            &serde_json::to_vec(dev).map_err(|_| "vault")?,
            true,
        )
    }
    fn key(&self, k: &str) -> PathBuf {
        self.0.join("ControlCenter").join(format!("{k}.dpapi"))
    }
    pub fn get<T: DeserializeOwned>(&self, k: &str) -> Result<Option<T>> {
        let p = self.key(k);
        if !p.try_exists().map_err(|_| "vault")? {
            return Ok(None);
        }
        serde_json::from_slice(&read(&p)?)
            .map(Some)
            .map_err(|_| "vault")
    }
    pub fn set<T: Serialize>(&self, k: &str, v: &T) -> Result<()> {
        save(
            &self.key(k),
            &serde_json::to_vec(v).map_err(|_| "vault")?,
            true,
        )
    }
    pub fn clear(&self, k: &str) -> Result<()> {
        match fs::remove_file(self.key(k)) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            _ => Err("vault"),
        }
    }
    pub fn save_face(&self, key: &str, b: &[u8]) -> Result<()> {
        save(
            &self
                .0
                .join("ControlCenter/Faces")
                .join(format!("{}-{}.dpapi", stamp(), key)),
            b,
            false,
        )
    }
    pub fn paths(&self) -> Vec<PathBuf> {
        let mut paths: Vec<_> = fs::read_dir(&self.0)
            .into_iter()
            .flatten()
            .flatten()
            .map(|e| e.path().join("Settings.zip.dpapi"))
            .filter(|p| p.is_file())
            .collect();
        paths.sort_by_cached_key(|p| {
            std::cmp::Reverse(p.metadata().and_then(|e| e.modified()).ok())
        });
        paths
    }
    pub fn snapshot(&self, files: Files) -> Result<PathBuf> {
        let p = self.0.join(stamp()).join("Settings.zip.dpapi");
        save(&p, &archive(&files)?, false)?;
        require(unpack(&read(&p)?)? == files)?;
        Ok(p)
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dpapi_zip() {
        let fs = Files::from([("Settings/Settings.fit".into(), crate::fit::fixture())]);
        let z = archive(&fs).unwrap();
        let mut locked = protect(&z, true).unwrap();
        assert_ne!(z, locked);
        assert_eq!(unpack(&protect(&locked, false).unwrap()).unwrap(), fs);
        *locked.last_mut().unwrap() ^= 1;
        assert!(protect(&locked, false).is_err());
    }
}
