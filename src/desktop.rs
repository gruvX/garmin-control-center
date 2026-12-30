use crate::{
    fit::{Result, require},
    vault,
};
use std::{collections::HashMap, fs, os::windows::ffi::OsStringExt, path::PathBuf, sync::LazyLock};
use windows::{
    Win32::{
        Globalization::GetUserDefaultUILanguage,
        UI::{Controls::Dialogs::*, WindowsAndMessaging::*},
    },
    core::{HSTRING, PCWSTR, PWSTR, w},
};
static DICT: LazyLock<HashMap<String, [String; 2]>> =
    LazyLock::new(|| serde_json::from_str(include_str!("../Languages.json")).unwrap());
pub struct Language {
    pub choice: String,
    pub code: String,
}
impl Default for Language {
    fn default() -> Self {
        let s = fs::read_to_string(vault::base().join("language.txt")).unwrap_or_default();
        Self::new(s.trim_start_matches('\u{feff}').trim())
    }
}
impl Language {
    pub fn new(choice: &str) -> Self {
        let choice = match choice {
            "ru" | "lv" | "en" => choice,
            _ => "auto",
        };
        let code = if choice == "auto" {
            match unsafe { GetUserDefaultUILanguage() } & 1023 {
                25 => "ru",
                38 => "lv",
                _ => "en",
            }
        } else {
            choice
        };
        Self {
            choice: choice.into(),
            code: code.into(),
        }
    }
    pub fn save(&mut self, choice: &str) -> Result<()> {
        require(matches!(choice, "auto" | "en" | "ru" | "lv"))?;
        fs::write(vault::base().join("language.txt"), choice).map_err(|_| "vault")?;
        *self = Self::new(choice);
        Ok(())
    }
    pub fn t(&self, k: &str) -> String {
        if self.code != "ru" {
            if let Some(row) = DICT.get(k) {
                return row[(self.code == "lv") as usize].clone();
            }
        }
        k.into()
    }
    pub fn pick<'a>(&self, en: &'a str, ru: &'a str, lv: &'a str) -> &'a str {
        match self.code.as_str() {
            "ru" => ru,
            "lv" => lv,
            _ => en,
        }
    }
    pub fn confirm(&self, what: &str) -> bool {
        let warning = self.pick(
            "Experimental transfer. The watch may reject these changes. Continue?",
            "Экспериментальная запись. Часы могут отклонить изменения. Продолжить?",
            "Eksperimentāls ieraksts. Pulkstenis var noraidīt izmaiņas. Turpināt?",
        );
        let text = HSTRING::from(format!("{what}\n\n{warning}"));
        unsafe {
            MessageBoxW(
                None,
                &text,
                w!("WristQuay"),
                MB_YESNO | MB_DEFBUTTON2 | MB_ICONWARNING | MB_SETFOREGROUND,
            ) == IDYES
        }
    }
}
pub fn choose_face() -> Result<Option<(String, Vec<u8>)>> {
    let mut path = vec![0u16; 32768];
    let filter: Vec<u16> = "Connect IQ (*.prg)\0*.prg\0\0".encode_utf16().collect();
    let mut dialog = OPENFILENAMEW {
        lStructSize: std::mem::size_of::<OPENFILENAMEW>() as u32,
        lpstrFile: PWSTR(path.as_mut_ptr()),
        nMaxFile: path.len() as u32,
        lpstrFilter: PCWSTR(filter.as_ptr()),
        Flags: OFN_FILEMUSTEXIST | OFN_NOCHANGEDIR | OFN_PATHMUSTEXIST | OFN_EXPLORER,
        ..Default::default()
    };
    if !unsafe { GetOpenFileNameW(&mut dialog) }.as_bool() {
        return Ok(None);
    }
    let n = path.iter().position(|v| *v == 0).ok_or("invalid")?;
    let file = PathBuf::from(std::ffi::OsString::from_wide(&path[..n]));
    let name = file
        .file_name()
        .and_then(|f| f.to_str())
        .ok_or("invalid")?
        .to_owned();
    require(
        crate::device::face_name(&name)
            && (1024..=10000000).contains(&fs::metadata(&file).map_err(|_| "invalid")?.len()),
    )?;
    Ok(Some((name, fs::read(file).map_err(|_| "invalid")?)))
}
