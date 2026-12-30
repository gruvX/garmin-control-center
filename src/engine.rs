use crate::fit::{Document, Edits, Result};
use serde::Deserialize;
use serde_json::{Value, json};
use std::{
    io::Write,
    os::windows::process::CommandExt,
    path::PathBuf,
    process::{Command, Stdio},
};

#[derive(Deserialize, Default)]
#[serde(default, deny_unknown_fields)]
pub struct Action {
    pub cmd: String,
    pub edits: Edits,
    pub language: String,
    pub page: u8,
}

#[derive(Default)]
pub struct Engine {
    state: Value,
    document: Option<Document>,
    source: Value,
    demo: bool,
    language: String,
}
fn adapter() -> Result<PathBuf> {
    let here = std::env::current_exe().map_err(|_| "adapter")?;
    let path = here
        .parent()
        .ok_or("adapter")?
        .join("adapter")
        .join("GarminControlCenter.exe");
    if !path.is_file() {
        return Err("adapter");
    }
    Ok(path)
}
fn call(request: Value) -> Result<Value> {
    let mut child = Command::new(adapter()?)
        .arg("--bridge")
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "adapter")?;
    writeln!(child.stdin.take().ok_or("adapter")?, "{request}").map_err(|_| "adapter")?;
    let data = child.wait_with_output().map_err(|_| "adapter")?;
    if !data.status.success() {
        return Err("adapter");
    }
    serde_json::from_slice(&data.stdout).map_err(|_| "adapter")
}
impl Engine {
    fn request(&self, cmd: &str) -> Value {
        json!({"Action":cmd,"Source":self.source,"Version":self.state["version"],"Model":self.state["name"]})
    }
    fn receive(&mut self, mut response: Value) -> Result<Value> {
        self.document = None;
        self.source = Value::Null;
        let model = &mut response["result"];
        let raw = model["raw"].take();
        self.source = model["source"].take();
        if let Some(hex) = raw.as_str() {
            let fields = serde_json::from_value(model["fields"].clone()).map_err(|_| "invalid")?;
            self.document = Some(Document::from_hex(hex, fields)?);
        }
        self.state = model.clone();
        Ok(response)
    }
    fn scan(&mut self) -> Result<Value> {
        self.document = None;
        let response =
            call(json!({"Action":if self.demo{"demo"}else{"scan"},"Language":self.language}))?;
        self.receive(response)
    }
    fn prepare(&self, edits: &Edits) -> Result<String> {
        self.document.as_ref().ok_or("invalid")?.preview(edits)
    }
    pub fn dispatch(&mut self, a: Action) -> Result<Value> {
        match a.cmd.as_str() {
            "scan" => {
                self.demo = false;
                self.scan()
            }
            "demo" => {
                self.demo = true;
                self.language = a.language;
                self.scan()
            }
            "language" if ["auto", "en", "ru", "lv"].contains(&a.language.as_str()) => {
                let res = call(json!({"Action":"language","Language":a.language}))?;
                if res["result"]["mode"] != "saved" {
                    return Ok(res);
                }
                self.language = a.language;
                self.scan()
            }
            "preview" => {
                let changed = self.prepare(&a.edits)?.split(',').count();
                Ok(json!({"result":{"mode":"preview","bytes":changed}}))
            }
            "draft" if !self.demo && self.document.is_some() => {
                if !a.edits.is_empty() {
                    self.prepare(&a.edits)?;
                }
                let mut req = self.request("draft");
                req["Delta"] = json!(a.edits);
                call(req)
            }
            "apply" if !self.demo && self.state["send"] == true => {
                let mut req = self.request("apply");
                req["Expected"] = json!(self.prepare(&a.edits)?);
                req["Delta"] = json!(a.edits);
                let result = call(req)?;
                if result["result"]["mode"] == "sent" {
                    self.state["send"] = json!(false);
                    self.document = None;
                }
                Ok(result)
            }
            "backup" if !self.demo && self.state["mode"] == "live" => {
                let result = call(self.request("backup"))?;
                self.receive(result)
            }
            "tools" if !self.demo && a.page <= 8 => {
                let status = Command::new(adapter()?)
                    .arg("--page")
                    .arg(a.page.to_string())
                    .status()
                    .map_err(|_| "adapter")?;
                if !status.success() {
                    return Err("adapter");
                }
                self.scan()
            }
            _ => Err("blocked"),
        }
    }

    pub fn verify(&mut self) -> Result<()> {
        for lang in ["en", "lv", "ru"] {
            let reply = self.dispatch(Action {
                cmd: "demo".into(),
                language: lang.into(),
                ..Default::default()
            })?;
            if !reply["result"]["raw"].is_null()
                || !reply["result"]["source"].is_null()
                || reply["language"] != lang
            {
                return Err("privacy");
            }
            let doc = self.document.as_ref().ok_or("invalid")?;
            let mut cases = 0;
            for f in doc.fields.iter().filter(|f| f.editable) {
                let choices: Vec<u32> = if f.time {
                    vec![3600, 80040]
                } else {
                    (0..f.options.len() as u32).collect()
                };
                for v in choices {
                    if v == f.value {
                        continue;
                    }
                    let edits = Edits::from([(f.key.clone(), v)]);
                    let expected = doc.preview(&edits)?;
                    // Test only against a generated fixture. The adapter does not open USB in this mode.
                    let answer =
                        call(json!({"Action":"compare","Delta":edits,"Expected":expected}))?;
                    if answer["result"]["mode"] != "match" {
                        return Err("comparison");
                    }
                    cases += 1;
                }
            }
            if cases < 27 {
                return Err("coverage");
            }
            for cmd in ["apply", "backup", "tools", "draft"] {
                if self
                    .dispatch(Action {
                        cmd: cmd.into(),
                        ..Default::default()
                    })
                    .is_ok()
                {
                    return Err("demo");
                }
            }
        }
        Ok(())
    }
}
