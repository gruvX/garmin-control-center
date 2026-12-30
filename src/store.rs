//! Device paths are relative to the GARMIN directory on a removable volume or WPD object.
use crate::fit::{Result, require};
use std::{
    fs,
    io::{Read, Write},
    os::windows::fs::MetadataExt,
    path::PathBuf,
};
use windows::{Win32::Storage::FileSystem::*, core::HSTRING};
pub const MAX: u64 = 64 * 1024 * 1024;
pub fn component(name: &str) -> bool {
    let stem = name
        .split('.')
        .next()
        .unwrap_or("")
        .trim()
        .to_ascii_uppercase();
    !name.is_empty()
        && !name.ends_with([' ', '.'])
        && !name
            .chars()
            .any(|c| c.is_control() || r#"\/:*?"<>|"#.contains(c))
        && !matches!(
            stem.as_str(),
            "CON" | "AUX" | "NUL" | "PRN" | "CONIN$" | "CONOUT$"
        )
        && !(stem.len() == 4
            && (stem.starts_with("LPT") || stem.starts_with("COM"))
            && stem.as_bytes()[3].is_ascii_digit())
}
pub trait Store {
    fn refresh(&self) {}
    fn files(&self, path: &str) -> Result<Vec<String>>;
    fn exists(&self, path: &str) -> Result<bool>;
    fn read(&self, path: &str) -> Result<Vec<u8>>;
    fn create(&self, path: &str, data: &[u8]) -> Result<()>;
    fn rename(&self, from: &str, to: &str) -> Result<()>;
    fn remove(&self, path: &str) -> Result<()>;
}
pub struct Connection {
    pub store: Box<dyn Store>,
    pub kind: &'static str,
    pub free: f64,
    pub total: f64,
    pub battery: Option<u32>,
}
pub struct Disk(pub PathBuf);
impl Disk {
    fn resolve(&self, path: &str) -> Result<PathBuf> {
        let mut p = self.0.clone();
        let check = |p: &PathBuf| match fs::symlink_metadata(p) {
            Ok(m) => require(m.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT.0 == 0),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            _ => Err("usb"),
        };
        check(&p)?;
        for part in path.split('/') {
            require(component(part))?;
            p.push(part);
            check(&p)?
        }
        Ok(p)
    }
}
impl Store for Disk {
    fn files(&self, path: &str) -> Result<Vec<String>> {
        let mut files = vec![];
        for entry in fs::read_dir(self.resolve(path)?).map_err(|_| "usb")? {
            let entry = entry.map_err(|_| "usb")?;
            let name = entry.file_name().into_string().map_err(|_| "usb")?;
            let p = self.resolve(&format!("{path}/{name}"))?;
            if p.is_file() {
                files.push(name)
            }
        }
        Ok(files)
    }
    fn exists(&self, path: &str) -> Result<bool> {
        self.resolve(path)?.try_exists().map_err(|_| "usb")
    }
    fn read(&self, path: &str) -> Result<Vec<u8>> {
        let mut data = vec![];
        fs::File::open(self.resolve(path)?)
            .and_then(|f| f.take(MAX + 1).read_to_end(&mut data))
            .map_err(|_| "usb")?;
        require(data.len() as u64 <= MAX)?;
        Ok(data)
    }
    fn create(&self, path: &str, b: &[u8]) -> Result<()> {
        let mut f = fs::File::create_new(self.resolve(path)?).map_err(|_| "usb")?;
        f.write_all(b).and_then(|_| f.sync_all()).map_err(|_| "usb")
    }
    fn rename(&self, from: &str, to: &str) -> Result<()> {
        require(from.rsplit_once('/').map(|x| x.0) == to.rsplit_once('/').map(|x| x.0))?;
        let src = HSTRING::from(self.resolve(from)?.as_os_str());
        let dst = HSTRING::from(self.resolve(to)?.as_os_str());
        unsafe { MoveFileW(&src, &dst) }.map_err(|_| "usb")
    }
    fn remove(&self, path: &str) -> Result<()> {
        fs::remove_file(self.resolve(path)?).map_err(|_| "usb")
    }
}
pub fn connect() -> Result<Option<Connection>> {
    let mut found = vec![];
    let drives = unsafe { GetLogicalDrives() };
    for i in 0..26 {
        if drives & (1 << i) == 0 {
            continue;
        }
        let root = format!("{}:\\", (b'A' + i) as char);
        let h = HSTRING::from(&root);
        if unsafe { GetDriveTypeW(&h) } != 2 {
            continue;
        }
        let disk = Disk(PathBuf::from(root).join("GARMIN"));
        if disk.exists("GarminDevice.xml") != Ok(true) {
            continue;
        }
        let (mut free, mut total) = (0, 0);
        unsafe {
            let _ = GetDiskFreeSpaceExW(&h, Some(&mut free), Some(&mut total), None);
        }
        found.push(Connection {
            store: Box::new(disk),
            free: free as f64 / 1e9,
            total: total as f64 / 1e9,
            battery: None,
            kind: "USB Drive",
        });
    }
    if found.is_empty() {
        found = crate::wpd::discover()?
    }
    if found.len() > 1 {
        return Err("multiple");
    }
    Ok(found.pop())
}
