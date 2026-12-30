#[path = "src/mark.rs"]
mod mark;
use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=src/mark.rs");
    println!("cargo:rerun-if-changed=build.rs");
    if env::var("TARGET").unwrap() != "x86_64-pc-windows-msvc" {
        return;
    }
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let sizes = [16u32, 32, 48, 64, 128, 256];
    let mut ico = vec![0, 0, 1, 0, sizes.len() as u8, 0];
    let mut data = Vec::new();
    for n in sizes {
        ico.extend([n as u8, n as u8, 0, 0, 1, 0, 32, 0]);
        let mask = n.div_ceil(32) * 4 * n;
        ico.extend((40 + n * n * 4 + mask).to_le_bytes());
        ico.extend(((6 + 16 * sizes.len() + data.len()) as u32).to_le_bytes());
        for v in [40, n, n * 2, 0x00200001, 0, n * n * 4, 0, 0, 0, 0] {
            data.extend(v.to_le_bytes());
        }
        for row in mark::mark(n).chunks(n as usize * 4).rev() {
            for px in row.chunks(4) {
                data.extend([px[2], px[1], px[0], px[3]]);
            }
        }
        data.resize(data.len() + mask as usize, 0);
    }
    ico.extend(data);
    fs::write(out.join("compass.ico"), ico).unwrap();
    fs::write(out.join("app.rc"), "1 ICON \"compass.ico\"\n").unwrap();
    let root = PathBuf::from(env::var_os("ProgramFiles(x86)").unwrap_or_default())
        .join("Windows Kits/10/bin");
    let rc = fs::read_dir(root)
        .into_iter()
        .flatten()
        .flatten()
        .map(|f| f.path().join("x64/rc.exe"))
        .filter(|p| p.exists())
        .max()
        .unwrap_or_else(|| PathBuf::from("rc.exe"));
    let status = Command::new(rc)
        .args(["/nologo", "/fo", "app.res", "app.rc"])
        .current_dir(&out)
        .status()
        .expect("Windows SDK resource compiler required");
    assert!(status.success());
    println!("cargo:rustc-link-arg={}", out.join("app.res").display());
}
