//! Windows Portable Devices transport. All COM objects stay on the worker thread.
use crate::{
    device::watch,
    fit::{Result, require},
    store::{Connection, MAX, Store, component},
};
use std::ptr::null_mut;
use windows::{
    Win32::{
        Devices::PortableDevices::*,
        Foundation::PROPERTYKEY,
        System::Com::{StructuredStorage::PropVariantClear, *},
    },
    core::{GUID, HSTRING, Interface, PCWSTR, PWSTR, w},
};
trait Usb<T> {
    fn usb(self) -> Result<T>;
}
impl<T> Usb<T> for windows::core::Result<T> {
    fn usb(self) -> Result<T> {
        self.map_err(|_| "usb")
    }
}
pub struct Apartment(bool);
impl Apartment {
    pub fn init() -> Self {
        Self(unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }.is_ok())
    }
}
impl Drop for Apartment {
    fn drop(&mut self) {
        if self.0 {
            unsafe { CoUninitialize() }
        }
    }
}
fn instance<T: Interface>(id: &GUID) -> Result<T> {
    unsafe { CoCreateInstance(id, None, CLSCTX_INPROC_SERVER) }.usb()
}
fn owned(p: PWSTR) -> Result<String> {
    if p.is_null() {
        return Err("usb");
    }
    // Enumeration and GetStringValue return task-allocated, nul-terminated strings.
    unsafe {
        let s = p.to_string();
        CoTaskMemFree(Some(p.0.cast()));
        s.map_err(|_| "usb")
    }
}
#[derive(Clone)]
struct Entry {
    id: String,
    name: String,
    dir: bool,
}
struct Mtp {
    device: IPortableDevice,
    content: IPortableDeviceContent,
    props: IPortableDeviceProperties,
    root: String,
    cache: std::cell::RefCell<std::collections::BTreeMap<String, Vec<Entry>>>,
}
impl Drop for Mtp {
    fn drop(&mut self) {
        unsafe {
            let _ = self.device.Close();
        }
    }
}
impl Mtp {
    fn values(&self, id: &str) -> Result<IPortableDeviceValues> {
        unsafe { self.props.GetValues(&HSTRING::from(id), None) }.usb()
    }
    // Cache listings only during one command. Open a fresh stream for each read.
    fn children(&self, id: &str) -> Result<Vec<Entry>> {
        if let Some(items) = self.cache.borrow().get(id) {
            return Ok(items.clone());
        }
        let items = self.enumerate(id)?;
        self.cache.borrow_mut().insert(id.to_owned(), items.clone());
        Ok(items)
    }
    fn enumerate(&self, id: &str) -> Result<Vec<Entry>> {
        let e = unsafe { self.content.EnumObjects(0, &HSTRING::from(id), None) }.usb()?;
        let mut items = vec![];
        loop {
            let mut ids = [PWSTR::null(); 32];
            let mut n = 0;
            let hr = unsafe { e.Next(&mut ids, &mut n) };
            let block: Vec<_> = ids
                .into_iter()
                .filter(|p| !p.is_null())
                .map(owned)
                .collect();
            hr.ok().usb()?;
            require(block.len() == n as usize)?;
            for id in block {
                let id = id?;
                let v = self.values(&id)?;
                let get = |key: &PROPERTYKEY| owned(unsafe { v.GetStringValue(key) }.usb()?);
                let name =
                    get(&WPD_OBJECT_ORIGINAL_FILE_NAME).or_else(|_| get(&WPD_OBJECT_NAME))?;
                let kind = unsafe { v.GetGuidValue(&WPD_OBJECT_CONTENT_TYPE) }.usb()?;
                let dir =
                    kind == WPD_CONTENT_TYPE_FOLDER || kind == WPD_CONTENT_TYPE_FUNCTIONAL_OBJECT;
                items.push(Entry { id, name, dir });
                require(items.len() < 50000)?;
            }
            if n < 32 {
                break;
            }
        }
        Ok(items)
    }
    fn find(&self, path: &str) -> Result<Option<Entry>> {
        let mut here = Entry {
            id: self.root.clone(),
            name: "GARMIN".into(),
            dir: true,
        };
        for part in path.split('/') {
            require(component(part) && here.dir)?;
            let mut list = self
                .children(&here.id)?
                .into_iter()
                .filter(|e| e.name.eq_ignore_ascii_case(part));
            let Some(item) = list.next() else {
                return Ok(None);
            };
            require(list.next().is_none())?;
            here = item
        }
        Ok(Some(here))
    }
    fn get(&self, path: &str, dir: bool) -> Result<String> {
        let item = self.find(path)?.ok_or("usb")?;
        require(item.dir == dir)?;
        Ok(item.id)
    }
    fn names(p: &IPortableDeviceValues, name: &str) -> Result<()> {
        require(component(name))?;
        unsafe {
            p.SetStringValue(&WPD_OBJECT_ORIGINAL_FILE_NAME, &HSTRING::from(name))
                .usb()?;
            p.SetStringValue(&WPD_OBJECT_NAME, &HSTRING::from(name))
                .usb()
        }
    }
    fn open(id: &str) -> Result<Connection> {
        let device: IPortableDevice = instance(&PortableDeviceFTM)?;
        let client: IPortableDeviceValues = instance(&PortableDeviceValues)?;
        unsafe {
            client
                .SetStringValue(&WPD_CLIENT_NAME, w!("WristQuay"))
                .usb()?;
            device.Open(&HSTRING::from(id), &client).usb()?;
        }
        let content = unsafe { device.Content() }.usb()?;
        let props = unsafe { content.Properties() }.usb()?;
        let mut mtp = Self {
            device,
            content,
            props,
            root: String::new(),
            cache: Default::default(),
        };
        let battery = mtp
            .values("DEVICE")
            .ok()
            .and_then(|v| unsafe { v.GetUnsignedIntegerValue(&WPD_DEVICE_POWER_LEVEL) }.ok())
            .filter(|x| (1..=100).contains(x));
        let mut roots = vec![];
        for volume in mtp.children("DEVICE")?.into_iter().filter(|e| e.dir) {
            if volume.name.eq_ignore_ascii_case("GARMIN") {
                roots.push((volume.id, "DEVICE".into()));
                continue;
            }
            if let Ok(items) = mtp.children(&volume.id) {
                for entry in items {
                    if entry.dir && entry.name.eq_ignore_ascii_case("GARMIN") {
                        roots.push((entry.id, volume.id.clone()))
                    }
                }
            }
        }
        require(roots.len() == 1)?;
        let (root, vol) = roots.pop().unwrap();
        mtp.root = root;
        require(mtp.exists("GarminDevice.xml")?)?;
        let info = mtp.values(&vol).ok();
        let space = |key: &PROPERTYKEY| {
            info.as_ref()
                .and_then(|v| unsafe { v.GetUnsignedLargeIntegerValue(key) }.ok())
                .unwrap_or_default() as f64
                / 1e9
        };
        Ok(Connection {
            kind: "USB / MTP",
            free: space(&WPD_STORAGE_FREE_SPACE_IN_BYTES),
            total: space(&WPD_STORAGE_CAPACITY),
            battery,
            store: Box::new(mtp),
        })
    }
}
impl Store for Mtp {
    fn refresh(&self) {
        self.cache.borrow_mut().clear()
    }
    fn exists(&self, path: &str) -> Result<bool> {
        Ok(self.find(path)?.is_some())
    }
    fn files(&self, path: &str) -> Result<Vec<String>> {
        Ok(self
            .children(&self.get(path, true)?)?
            .into_iter()
            .filter(|e| !e.dir)
            .map(|e| e.name)
            .collect())
    }
    fn read(&self, path: &str) -> Result<Vec<u8>> {
        let id = HSTRING::from(self.get(path, false)?);
        let mut stream = None;
        let mut size = 0;
        unsafe {
            self.content
                .Transfer()
                .usb()?
                .GetStream(&id, &WPD_RESOURCE_DEFAULT, 0, &mut size, &mut stream)
                .usb()?
        }
        let stream = stream.ok_or("usb")?;
        let mut buf = vec![0u8; size.clamp(4096, 1024 * 1024) as usize];
        let mut out = vec![];
        loop {
            let mut n = 0;
            unsafe { stream.Read(buf.as_mut_ptr().cast(), buf.len() as u32, Some(&mut n)) }
                .ok()
                .usb()?;
            if n == 0 {
                break;
            }
            require(n as usize <= buf.len() && out.len() as u64 + n as u64 <= MAX)?;
            out.extend_from_slice(&buf[..n as usize]);
        }
        Ok(out)
    }
    fn create(&self, path: &str, b: &[u8]) -> Result<()> {
        self.refresh();
        let (parent, name) = path.rsplit_once('/').ok_or("invalid")?;
        let folder = self.get(parent, true)?;
        require(!self.exists(path)? && !b.is_empty())?;
        let props: IPortableDeviceValues = instance(&PortableDeviceValues)?;
        Self::names(&props, name)?;
        unsafe {
            props
                .SetStringValue(&WPD_OBJECT_PARENT_ID, &HSTRING::from(folder))
                .usb()?;
            props
                .SetUnsignedLargeIntegerValue(&WPD_OBJECT_SIZE, b.len() as u64)
                .usb()?;
            props
                .SetGuidValue(&WPD_OBJECT_CONTENT_TYPE, &WPD_CONTENT_TYPE_GENERIC_FILE)
                .usb()?;
            props
                .SetGuidValue(&WPD_OBJECT_FORMAT, &WPD_OBJECT_FORMAT_UNSPECIFIED)
                .usb()?;
            let mut stream = None;
            let mut size = 0;
            self.content
                .CreateObjectWithPropertiesAndData(&props, &mut stream, &mut size, null_mut())
                .usb()?;
            let stream = stream.ok_or("usb")?;
            for part in b.chunks(size.clamp(4096, 1024 * 1024) as usize) {
                let mut written = 0;
                stream
                    .Write(part.as_ptr().cast(), part.len() as u32, Some(&mut written))
                    .ok()
                    .usb()?;
                require(written as usize == part.len())?;
            }
            self.refresh();
            stream.Commit(STGC_DEFAULT).usb()
        }
    }
    fn rename(&self, from: &str, to: &str) -> Result<()> {
        self.refresh();
        let id = self.get(from, false)?;
        let (dir, name) = to.rsplit_once('/').ok_or("invalid")?;
        require(from.rsplit_once('/').map(|x| x.0) == Some(dir) && !self.exists(to)?)?;
        let props: IPortableDeviceValues = instance(&PortableDeviceValues)?;
        Self::names(&props, name)?;
        self.refresh();
        unsafe { self.props.SetValues(&HSTRING::from(&id), &props) }.usb()?;
        require(self.exists(to)? && !self.exists(from)?)
    }
    fn remove(&self, path: &str) -> Result<()> {
        self.refresh();
        let id = self.get(path, false)?;
        let ids: IPortableDevicePropVariantCollection =
            instance(&PortableDevicePropVariantCollection)?;
        let values: IPortableDeviceValues = instance(&PortableDeviceValues)?;
        unsafe {
            values
                .SetStringValue(&WPD_OBJECT_ID, &HSTRING::from(id))
                .usb()?;
            let mut v = values.GetValue(&WPD_OBJECT_ID).usb()?;
            let added = ids.Add(&v);
            PropVariantClear(&mut v).usb()?;
            added.usb()?;
            let mut result = None;
            self.refresh();
            self.content.Delete(0, &ids, &mut result).usb()?;
        }
        require(!self.exists(path)?)
    }
}
fn watches() -> Result<Vec<String>> {
    let manager: IPortableDeviceManager = instance(&PortableDeviceManager)?;
    let mut n = 0;
    unsafe { manager.GetDevices(null_mut(), &mut n) }.usb()?;
    if n == 0 {
        return Ok(vec![]);
    }
    require(n <= 1024)?;
    let mut ids = vec![PWSTR::null(); n as usize];
    let status = unsafe { manager.GetDevices(ids.as_mut_ptr(), &mut n) };
    let list: Vec<_> = ids
        .into_iter()
        .filter(|p| !p.is_null())
        .map(owned)
        .collect();
    status.usb()?;
    require(n as usize == list.len())?;
    let mut result = vec![];
    for name in list {
        let name = name?;
        let id = HSTRING::from(&name);
        let matches = |maker: bool| {
            let mut data = [0u16; 1024];
            let mut len = data.len() as u32;
            let ptr = PWSTR(data.as_mut_ptr());
            let status = unsafe {
                if maker {
                    manager.GetDeviceManufacturer(PCWSTR(id.as_ptr()), ptr, &mut len)
                } else {
                    manager.GetDeviceFriendlyName(PCWSTR(id.as_ptr()), ptr, &mut len)
                }
            };
            let s = String::from_utf16_lossy(
                &data[..data.iter().position(|v| *v == 0).unwrap_or(data.len())],
            );
            status.is_ok() && (s.to_ascii_lowercase().contains("garmin") || watch(&s))
        };
        if matches(false) || matches(true) || name.to_ascii_lowercase().contains("vid_091e") {
            result.push(name)
        }
    }
    Ok(result)
}

pub fn discover() -> Result<Vec<Connection>> {
    watches()?
        .into_iter()
        .map(|name| Mtp::open(&name).map_err(|_| "usb"))
        .collect()
}

// Presence only. Never open a device, enumerate its files or expose its ID to the view.
pub fn presence() -> Result<(u32, Vec<String>)> {
    let mut ids = watches()?;
    ids.sort();
    Ok((
        unsafe { windows::Win32::Storage::FileSystem::GetLogicalDrives() },
        ids,
    ))
}
