//! Synthetic storage only. These tests never enumerate or write real USB devices.
use crate::{
    device::*,
    fit::{self, Document, Edits},
    profile,
    store::{Disk, Store},
    vault::{Vault, read, unpack},
};
use serde_json::json;
use std::{fs, path::PathBuf};

struct Rig {
    root: PathBuf,
    d: Device,
    doc: Document,
    disk: Disk,
    v: Vault,
}
impl Rig {
    fn new() -> Self {
        let root = std::env::temp_dir().join(format!(
            "wristquay-{}-{:?}-{}",
            std::process::id(),
            std::thread::current().id(),
            crate::vault::stamp()
        ));
        fs::create_dir(&root).unwrap();
        let disk = Disk(root.join("GARMIN"));
        for p in ["Settings", "NewFiles", "Apps", "Sports"] {
            fs::create_dir_all(disk.0.join(p)).unwrap()
        }
        disk.create("GarminDevice.xml", xml(MODEL).as_bytes())
            .unwrap();
        let doc = Document::load(fit::fixture(), true).unwrap();
        disk.create(FIT, &doc.bytes).unwrap();
        disk.create(FOCUS, &profile_data()).unwrap();
        let v = Vault(root.join("Local"));
        Self {
            root,
            d: Device::demo(),
            doc,
            disk,
            v,
        }
    }
}
impl Drop for Rig {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.root);
    }
}
fn xml(name: &str) -> String {
    format!(
        r#"<Device xmlns="http://www.garmin.com/xmlschemas/GarminDevice/v2"><Model><Description>{name}</Description><SoftwareVersion>826</SoftwareVersion></Model><Id>12345</Id><MassStorageMode><DataType><Name>FIT_TYPE_2</Name><File><TransferDirection>InputToUnit</TransferDirection><Location><Path>Garmin/NewFiles</Path><FileExtension>FIT</FileExtension></Location></File></DataType></MassStorageMode></Device>"#
    )
}
fn profile_data() -> Vec<u8> {
    let mut b = vec![8, 44, 18, 51];
    for tag in [10, 18, 26] {
        b.extend([tag, 15, 10, 2, 8, 1, 42, 9, 24, 2, 40, 1, 80, 8, 128, 1, 1])
    }
    b.extend([34, 2, 10, 0, 50, 32]);
    b.extend([0; 32]);
    b
}
#[test]
fn descriptor_and_capabilities() {
    assert_eq!(
        Device::parse(xml(MODEL).as_bytes()).unwrap(),
        Device::demo()
    );
    for name in [
        "fēnix 8",
        "Garmin Forerunner 265",
        "Venu 3",
        "vívoactive 5",
        "Epix Pro",
        "Instinct 2",
        "Enduro",
        "MARQ",
        "tactix",
        "quatix",
        "Approach S",
        "D2",
        "Descent",
    ] {
        let d = Device::parse(xml(name).as_bytes()).unwrap();
        assert!(d.writable() && d.import && !d.advanced());
        let doc = Document::load(fit::fixture(), d.original()).unwrap();
        assert_eq!(doc.fields.iter().filter(|f| f.editable).count(), 26);
        assert!(doc.patch(&Edits::from([("depth".into(), 0)])).is_err());
    }
    assert!(!Device::parse(xml("Unknown").as_bytes()).unwrap().writable());
    assert!(
        !Device::parse(
            xml(MODEL)
                .replace("InputToUnit", "OutputFromUnit")
                .as_bytes()
        )
        .unwrap()
        .import
    );
    assert!(Device::parse(b"<!DOCTYPE Device [<!ENTITY x 'test'>]><Device/>").is_err());
}
#[test]
fn queue_and_receipts() {
    let r = Rig::new();
    let s = &r.disk;
    let edits = Edits::from([("time".into(), 0)]);
    let b = r.doc.patch(&edits).unwrap();
    s.create("NewFiles/unrelated.bin", &[0]).unwrap();
    assert!(r.d.stage(s, &r.doc, &r.v, &b, json!(edits)).is_err());
    s.remove("NewFiles/unrelated.bin").unwrap();
    r.d.stage(s, &r.doc, &r.v, &b, json!(edits)).unwrap();
    assert_eq!(s.read("NewFiles/Settings.fit").unwrap(), b);
    assert_eq!(s.read(FIT).unwrap(), r.doc.bytes);
    assert!(r.d.stage(s, &r.doc, &r.v, &b, json!(edits)).is_err());
    let files = unpack(&read(&r.v.paths()[0]).unwrap()).unwrap();
    assert_eq!(files[FIT], r.doc.bytes);
}
#[test]
fn stale_source_and_paths() {
    let r = Rig::new();
    for file in [
        "../other",
        "C:/other",
        "Apps/NUL.txt",
        "Apps/file:other",
        "Apps/trailing.",
    ] {
        assert!(r.disk.exists(file).is_err())
    }
    for name in ["x.prg.exe", "../x.prg", "COM1.prg", ".prg", "*x.prg"] {
        assert!(!face_name(name))
    }
    let b = r.doc.patch(&Edits::from([("date".into(), 1)])).unwrap();
    fs::write(r.disk.0.join(FIT), b).unwrap();
    assert!(r.d.ready(&r.disk, &r.doc, &r.v).is_err());
}
#[test]
fn replace_watch_face() {
    let r = Rig::new();
    let s = &r.disk;
    s.create("Apps/Sample.prg", &[0; 1024]).unwrap();
    r.d.install(s, &r.doc, &r.v, "Sample.prg", &[1; 1024])
        .unwrap();
    assert_eq!(s.read("Apps/Sample.prg").unwrap(), [1; 1024]);
    assert_eq!(s.files("Apps").unwrap().len(), 1);
}
#[test]
fn profile_round_trip_and_recovery() {
    let r = Rig::new();
    let b = profile_data();
    let s = &r.disk;
    for n in 0..b.len() {
        assert!(profile::parse(&b[..n]).is_err());
    }
    let delta = Edits::from([("1.5.3".into(), 3)]);
    profile::send(s, &r.d, &r.doc, &r.v, &b, &delta).unwrap();
    let next = s.read(FOCUS).unwrap();
    assert_eq!(profile::parse(&next).unwrap().0["1.5.3"].1, 3);
    assert_eq!(next.iter().zip(&b).filter(|(x, y)| x != y).count(), 1);
    s.create(PREV, &b).unwrap();
    profile::recover(s, &r.d, &r.doc, &r.v).unwrap();
    assert_eq!(s.read(FOCUS).unwrap(), b);
    assert!(!s.exists(TEMP).unwrap());
    let mut new = r.d.clone();
    new.version = "8.27".into();
    assert!(profile::send(s, &new, &r.doc, &r.v, &b, &delta).is_err());
}
#[test]
fn isolated_calibration() {
    let r = Rig::new();
    let mut b = profile_data();
    profile::start(&r.v, &r.d, &b, 1, 3, 1, 0).unwrap();
    let p = profile::parse(&b).unwrap();
    b[p.0["1.5.5"].0] = 0;
    b[p.0["2.5.5"].0] = 0;
    assert!(profile::learn(&r.v, &r.d, &b).is_err());
    b[p.0["2.5.5"].0] = 1;
    profile::learn(&r.v, &r.d, &b).unwrap();
    assert!(
        p.rules(&r.d, &r.v)
            .unwrap()
            .iter()
            .any(|r| r.topic == 3 && r.key == "1.5.5")
    );
}
#[test]
fn power_requires_return_to_baseline() {
    let r = Rig::new();
    let mut b = fit::fixture();
    b.truncate(b.len() - 2);
    b.extend([64, 0, 0, 2, 0, 1, 200, 1, 0, 0, 0]);
    let size = (b.len() - 14) as u32;
    b[4..8].copy_from_slice(&size.to_le_bytes());
    let sum = fit::crc(&b[..12]);
    b[12..14].copy_from_slice(&sum.to_le_bytes());
    b.extend(fit::crc(&b).to_le_bytes());
    let a = Document::load(b, true).unwrap();
    let on = Document::load(a.toggle((2, 200)).unwrap(), true).unwrap();
    profile::calibrate(&r.v, &r.d, &a).unwrap();
    profile::calibrate(&r.v, &r.d, &on).unwrap();
    assert!(profile::proof(&r.v, &r.d).is_err());
    assert!(profile::calibrate(&r.v, &r.d, &on).is_err());
    profile::calibrate(&r.v, &r.d, &a).unwrap();
    assert_eq!(profile::proof(&r.v, &r.d).unwrap(), (2, 200));
}
#[test]
fn fixture_is_private() {
    crate::engine::Engine::default().verify().unwrap()
}
