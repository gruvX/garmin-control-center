use crate::{
    desktop::{Language, choose_face},
    device::{self, Device, FIT, FOCUS, PREV, TEMP},
    fit::{self, Document, Edits, Result, require},
    profile,
    store::{self, Store},
    vault::{self, Files, Vault, hash},
};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Action {
    cmd: String,
    design: Option<crate::studio::Design>,
    edits: Edits,
    language: String,
    mode: u8,
    topic: usize,
    from: u32,
    to: u32,
}
struct Session {
    d: Device,
    doc: Document,
    v: Vault,
    focus: Option<Vec<u8>>,
    live: bool,
}
#[derive(Default)]
pub struct Engine {
    session: Option<Session>,
    demo: bool,
    language: Language,
    reviewed: Option<Edits>,
    experimental: bool,
}
fn snapshot(path: &std::path::Path, d: &Device) -> Result<(Document, Files)> {
    let mut files = vault::unpack(&vault::read(path)?)?;
    let doc = Document::load(files.remove(FIT).ok_or("vault")?, d.original())?;
    require(doc.unit() == d.unit)?;
    Ok((doc, files))
}
fn usage(log: &str) -> (Value, Option<(f64, String)>) {
    const KEYS: [&str; 15] = [
        "Screen Brightness",
        "Screen Brightness in Activity",
        "Screen Brightness During Sleep",
        "Backlight Gesture",
        "Activity Backlight Gesture",
        "Sleep Backlight Gesture",
        "Current backlight timeout",
        "Current backlight timeout in activity",
        "Time in Always On Mode",
        "Time on since last charge",
        "Smart notifications count",
        "Time in Do Not Disturb",
        "Battery saver mode",
        "Time with backlight on",
        "Gesture up count",
    ];
    let mut data = BTreeMap::new();
    let mut stamp = None;
    let mut sample = None;
    {
        for line in log.lines().map(str::trim) {
            if line.len() == 23 && line.ends_with(" UTC") {
                data.clear();
                stamp = None;
                if line
                    .bytes()
                    .zip(b"00-00-0000 00:00:00 UTC")
                    .all(|(c, &pattern)| {
                        if pattern == b'0' {
                            c.is_ascii_digit()
                        } else {
                            c == pattern
                        }
                    })
                {
                    stamp = Some(format!(
                        "{}-{}-{} {} UTC",
                        &line[6..10],
                        &line[..2],
                        &line[3..5],
                        &line[11..16]
                    ));
                }
            }
            if let Some(time) = stamp.as_ref() {
                if let Some(x) = line
                    .strip_prefix("Ending Battery percentage:")
                    .and_then(|s| s.trim().strip_suffix('%'))
                    .and_then(|s| s.trim().parse::<f64>().ok())
                    .filter(|x| (0.0..=100.0).contains(x))
                {
                    sample = Some(((x * 10.).round() / 10., time.clone()));
                }
            }
            if let Some((key, value)) = line.trim().split_once(':') {
                let value = value.trim();
                if let Some(i) = KEYS.iter().position(|k| *k == key) {
                    if value.len() < 64
                        && value
                            .bytes()
                            .all(|c| c.is_ascii_alphanumeric() || b" .:()%-".contains(&c))
                    {
                        data.insert(i, value.to_string());
                    }
                }
            }
        }
    }
    (json!(data), sample)
}
#[cfg(test)]
#[test]
fn historical_level_is_dated_and_bounded() {
    let (_, value) = usage(
        "01-31-2025 09:14:30 UTC\nEnding Battery percentage: 80.2345%\n02-01-2025 10:11:12 UTC\nEnding Battery percentage: 200%",
    );
    assert_eq!(value, Some((80.2, "2025-01-31 09:14 UTC".into())));
    assert_eq!(usage("Ending Battery percentage: 58%").1, None);
}
fn row_fields(doc: &Document, l: &Language) -> Value {
    let mut fields = doc.fields.clone();
    for f in &mut fields {
        f.label = l.t(&f.label);
        f.group = l.t(&f.group);
        for o in &mut f.options {
            *o = l.t(o)
        }
    }
    json!(fields)
}
fn demo() -> Result<(Session, Value)> {
    let d = Device::demo();
    let doc = Document::load(fit::fixture(), true)?;
    Ok((
        Session {
            d: d.clone(),
            doc,
            v: Vault(std::path::PathBuf::new()),
            focus: None,
            live: false,
        },
        json!({"mode":"demo","name":d.name,"version":d.version,"free":19.5,"total":32,"battery":84,"queue":0,"apps":1,"errors":0,"canImport":true,"send":false,"original":true}),
    ))
}
impl Session {
    fn fill(&self, out: &mut Value, lang: &Language, experimental: bool) -> Result<()> {
        let Self {
            d,
            doc,
            v,
            focus,
            live,
        } = self;
        let mut history = vec![];
        for p in v.paths().iter().take(100) {
            if let Ok((old, files)) = snapshot(p, d) {
                let mut diff = Edits::new();
                for f in doc.fields.iter().filter(|f| f.editable) {
                    if let Some(x) = old
                        .fields
                        .iter()
                        .find(|x| x.key == f.key && x.editable && x.value != f.value)
                    {
                        diff.insert(x.key.clone(), x.value);
                    }
                }
                let date = p
                    .parent()
                    .and_then(|f| f.file_name())
                    .and_then(|s| s.to_str())
                    .unwrap_or("");
                let date = if date.len() >= 13
                    && date.is_ascii()
                    && date.bytes().all(|b| b.is_ascii_digit() || b == b'-')
                {
                    format!(
                        "{}-{}-{} · {}:{}",
                        &date[..4],
                        &date[4..6],
                        &date[6..8],
                        &date[9..11],
                        &date[11..13]
                    )
                } else {
                    "—".into()
                };
                history.push(json!({"date":date,"diff":diff,"files":files.len()+1}));
            }
        }
        out["snapshots"] = json!(history);
        out["canImport"] = json!(d.import);
        out["original"] = json!(d.original());
        out["advanced"] = json!(d.advanced());
        if let Some(draft) = v.get::<Value>("draft")? {
            if draft["Unit"] == d.unit {
                out["draft"] = draft["Changes"].clone();
            }
        }
        let mut rules = vec![];
        if let Some(b) = focus {
            let p = profile::parse(b)?;
            for r in p.rules(d, v)? {
                let labels: Vec<_> = r
                    .codes
                    .iter()
                    .map(|n| lang.t(&profile::label(r.topic, *n)))
                    .collect();
                rules.push(json!({"key":r.key,"label":lang.t(profile::TOPICS[r.topic]),"codes":r.codes,"labels":labels,"value":r.current,"topic":r.topic}));
            }
            if let Some(draft) = v.get::<Value>("profile-draft")? {
                if draft["Unit"] == d.unit
                    && draft["Version"] == d.version
                    && draft["Source"] == p.signature()
                {
                    out["profileDraft"] = draft["Delta"].clone()
                }
            }
        }
        out["rules"] = json!(rules);
        out["profile"] = json!(focus.is_some());
        out["direct"] =
            json!(experimental && d.advanced() && *live && focus.is_some() && out["clean"] == true);
        out["learning"] = json!(v.get::<Value>("learn3")?.is_some());
        out["calibration"] = json!(match v.get::<Value>("power-step")? {
            None => 0,
            Some(p) if p["During"].is_null() => 1,
            _ => 2,
        });
        if let Ok(k) = profile::proof(v, d) {
            out["energy"] = json!(doc.energy(k).ok())
        }
        Ok(())
    }
    fn receipt(&self, s: &dyn Store, out: &mut Value, l: &Language) -> Result<()> {
        let Self { d, doc, v, .. } = self;
        if let Some(p) = v.get::<Value>("pending")? {
            if p["Unit"] == d.unit
                && !s.exists("NewFiles/Settings.fit")?
                && s.files("NewFiles").is_ok()
            {
                let delta: Edits =
                    serde_json::from_value(p["Changes"].clone()).map_err(|_| "vault")?;
                let matched = !delta.is_empty()
                    && delta.iter().all(|(k, n)| {
                        if k == "power" {
                            profile::proof(v, d)
                                .and_then(|k| doc.energy(k))
                                .ok()
                                .map(u32::from)
                                == Some(*n)
                        } else {
                            doc.fields.iter().any(|f| &f.key == k && f.value == *n)
                        }
                    });
                out["message"] = json!(if matched {
                    l.t("Подтверждено чтением с часов")
                } else {
                    l.pick(
                        "The settings did not match. Check the watch.",
                        "Настройки не совпали. Проверь часы.",
                        "Iestatījumi nesakrīt. Pārbaudi pulksteni.",
                    )
                    .into()
                });
                v.set("last", &json!({"Message":out["message"]}))?;
                v.clear("pending")?;
            }
        }
        if let Some(p) = v.get::<Value>("focus-sent")? {
            if p["Unit"] == d.unit && p["Version"] == d.version {
                let interrupted = s.exists(PREV)? || s.exists(TEMP)? || !s.exists(FOCUS)?;
                out["recover"] = json!(interrupted && d.advanced());
                if p["Removed"] == true && !interrupted && self.focus.is_some() {
                    let b = self.focus.as_ref().unwrap();
                    let exact = hash(b) == p["Expected"];
                    out["message"] = json!(if exact {
                        l.pick(
                            "Profile verified. Check watch behavior.",
                            "Файл профиля совпал. Проверь работу часов.",
                            "Profils pārbaudīts. Pārbaudi pulksteni.",
                        )
                    } else {
                        l.pick(
                            "Profile differs. Check the watch.",
                            "Профиль изменился. Проверь часы.",
                            "Profils atšķiras. Pārbaudi pulksteni.",
                        )
                    });
                    v.clear("focus-sent")?;
                } else if !interrupted {
                    out["message"] = json!(l.pick(
                        "Unplug USB, refresh, reconnect and refresh again.",
                        "Отключи USB, нажми «Обновить», подключи снова и повтори обновление.",
                        "Atvieno USB, atjauno, pievieno un atjauno vēlreiz."
                    ))
                }
            }
        }
        Ok(())
    }
}
impl Engine {
    pub fn start(experimental: bool) -> Self {
        Self {
            experimental,
            ..Self::default()
        }
    }
    fn scan(&mut self) -> Result<Value> {
        self.session = None;
        self.reviewed = None;
        let (session, mut out) = if self.demo {
            demo()?
        } else if let Some(c) = store::connect()? {
            let s = c.store.as_ref();
            let d = Device::parse(&s.read("GarminDevice.xml")?)?;
            let mut out = device::details(&c, &d);
            let Ok(doc) = s
                .read(FIT)
                .and_then(|b| Document::load(b, d.original()))
                .and_then(|doc| {
                    require(doc.unit() == d.unit)?;
                    Ok(doc)
                })
            else {
                out["message"] = json!(
                    self.language
                        .t("Не удалось прочитать или проверить формат Settings.fit.")
                );
                return Ok(out);
            };
            let v = Vault::for_device(d.unit);
            v.select(&d)?;
            let focus = s.read(FOCUS).ok().filter(|b| profile::parse(b).is_ok());
            let sess = Session {
                d,
                doc,
                v,
                focus,
                live: true,
            };
            sess.receipt(s, &mut out, &self.language)?;
            let Session {
                d, v, doc, focus, ..
            } = &sess;
            let latest = v.paths().first().and_then(|p| snapshot(p, d).ok());
            if latest.is_none_or(|(prev, files)| {
                prev.bytes != doc.bytes || files.get(FOCUS) != focus.as_ref()
            }) {
                let mut files = Files::from([(FIT.to_string(), doc.bytes.clone())]);
                if let Some(f) = focus {
                    files.insert(FOCUS.to_string(), f.clone());
                }
                v.snapshot(files)?;
            }
            let apps = device::apps(s).ok();
            out["install"] = json!(apps.as_ref().is_some_and(|x| d.original() || !x.is_empty()));
            out["apps"] = json!(apps.as_ref().map(Vec::len));
            out["faces"] = json!(apps.unwrap_or_default());
            if let Ok(bytes) = s.read("Debug/usage.log") {
                let (stats, last) = usage(&String::from_utf8_lossy(&bytes));
                out["usage"] = stats;
                if c.battery.is_none() {
                    if let Some((level, time)) = last {
                        out["batteryEstimate"] = json!(level);
                        out["measuredAt"] = json!(time);
                    }
                }
            }
            out["appSettings"] = json!(s.files("Apps/Settings").ok().map(|list| {
                list.iter()
                    .filter(|n| n.to_ascii_lowercase().ends_with(".set"))
                    .count()
            }));
            out["queue"] = json!(s.files("NewFiles").ok().map(|q| q.len()));
            out["errors"] = json!(
                [
                    "Apps/Logs/CIQ_LOG.YML",
                    "Apps/Logs/CIQ_LOG.TXT",
                    "EVNTLOGS/ERR_LOG.TXT",
                    "Debug/ERR_LOG.TXT"
                ]
                .iter()
                .filter(|path| s
                    .read(path)
                    .is_ok_and(|b| b.iter().any(|x| *x != 0 && !x.is_ascii_whitespace())))
                .count()
            );
            let clean = d.ready(s, doc, v).is_ok();
            out["mode"] = json!("live");
            out["send"] = json!(clean && d.import);
            out["clean"] = json!(clean);
            (sess, out)
        } else {
            let Ok(d) = Vault::resume() else {
                return Ok(json!({"mode":"empty"}));
            };
            let v = Vault::for_device(d.unit);
            if let Some(mut p) = v.get::<Value>("focus-sent")? {
                if p["Unit"] == d.unit {
                    p["Removed"] = json!(true);
                    v.set("focus-sent", &p)?
                }
            }
            let Some(path) = v.paths().into_iter().next() else {
                return Ok(json!({"mode":"empty"}));
            };
            let (doc, files) = snapshot(&path, &d)?;
            let focus = files
                .get(FOCUS)
                .filter(|b| profile::parse(b).is_ok())
                .cloned();
            let out = json!({"name":d.name,"version":d.version,"mode":"offline","send":false});
            (
                Session {
                    d,
                    v,
                    doc,
                    focus,
                    live: false,
                },
                out,
            )
        };
        out["fields"] = row_fields(&session.doc, &self.language);
        if !self.demo {
            session.fill(&mut out, &self.language, self.experimental)?
        }
        self.session = Some(session);
        Ok(out)
    }
    fn perform(&mut self, a: Action) -> Result<Value> {
        match a.cmd.as_str() {
            "studioList" | "studioOpen" | "studioSave" | "studioBuild" | "studioJava"
            | "studioSdk" | "studioFolder" => return crate::studio::command(&a.cmd, a.design),
            "demo" | "scan" => {
                self.demo = a.cmd == "demo";
                return self.scan();
            }
            "language" => {
                self.language.save(&a.language)?;
                return self.scan();
            }
            _ => {}
        }
        let sess = self.session.as_ref().ok_or("blocked")?;
        let Session {
            d,
            doc,
            v,
            focus,
            live,
        } = sess;
        let l = &self.language;
        if a.cmd == "preview" {
            let bytes = doc.preview(&a.edits)?;
            self.reviewed = Some(a.edits);
            return Ok(json!({"mode":"preview","bytes":bytes}));
        }
        if self.demo {
            return Err("blocked");
        }
        if a.cmd == "draft" {
            let path = v.paths().into_iter().next().ok_or("vault")?;
            require(snapshot(&path, d)?.0.bytes == doc.bytes)?;
            if a.edits.is_empty() {
                v.clear("draft")?
            } else {
                doc.preview(&a.edits)?;
                v.set("draft", &json!({"Unit":d.unit,"Changes":a.edits}))?
            }
            return Ok(json!({"mode":"saved"}));
        }
        if a.cmd == "profileSave" && d.advanced() {
            let b = focus.as_ref().ok_or("invalid")?;
            let p = profile::parse(b)?;
            if a.edits.is_empty() {
                v.clear("profile-draft")?
            } else {
                p.patch(b, &a.edits, &p.rules(d, v)?)?;
                v.set("profile-draft",&json!({"Unit":d.unit,"Version":d.version,"Source":p.signature(),"Delta":a.edits}))?;
            }
            return Ok(json!({"mode":"profileSaved"}));
        }
        if !*live {
            return Err("blocked");
        }
        let c = store::connect()?.ok_or("usb")?;
        let s = c.store.as_ref();
        require(Device::parse(&s.read("GarminDevice.xml")?)? == *d && doc.bytes == s.read(FIT)?)?;
        let cancel = json!({"mode":"cancelled"});
        let sent = json!({"mode":"sent","message":l.t("Передача проверена. Когда Garmin Express завершит все операции, отсоедини часы и дождись циферблата. Подключи ещё раз для сверки настроек.")});
        match a.cmd.as_str() {
            "backup" => d.backup(s, doc, v)?,
            "apply" => {
                require(self.reviewed.take() == Some(a.edits.clone()))?;
                let patch = doc.patch(&a.edits)?;
                let mut msg = d.name.clone();
                for f in doc.fields.iter() {
                    if let Some(&next) = a.edits.get(&f.key) {
                        let show = |n: u32| {
                            if f.time {
                                format!("{:02}:{:02}", n / 3600, n / 60 % 60)
                            } else {
                                l.t(&f.options[n as usize])
                            }
                        };
                        msg.push_str(&format!(
                            "\n{}   {} → {}",
                            l.t(&f.label),
                            show(f.value),
                            show(next)
                        ));
                    }
                }
                if !l.confirm(&msg) {
                    return Ok(cancel);
                }
                d.stage(s, doc, v, &patch, json!(a.edits))?;
                v.clear("draft")?;
                return Ok(sent);
            }
            "studioDeploy" => {
                let design = a.design.ok_or("invalid")?;
                require(d.original() && design.device == crate::studio::TARGET)?;
                let (name, b) = design.product()?;
                if !l.confirm(&format!(
                    "{}\n{}  ·  {}  ·  {} B",
                    d.name,
                    design.name,
                    name,
                    b.len()
                )) {
                    return Ok(cancel);
                }
                d.install(s, doc, v, &name, &b)?;
            }
            "install" => {
                let Some((name, data)) = choose_face()? else {
                    return Ok(cancel);
                };
                if !l.confirm(&format!("{}\n{}  ·  {} B", d.name, name, data.len())) {
                    return Ok(cancel);
                }
                d.install(s, doc, v, &name, &data)?;
            }
            "calPower" => {
                d.ready(s, doc, v)?;
                profile::calibrate(v, d, doc)?
            }
            "cancelPower" => v.clear("power-step")?,
            "togglePower" => {
                let k = profile::proof(v, d)?;
                let n = 1 - doc.energy(k)?;
                if !l.confirm(&format!(
                    "{}\n{} → {}",
                    d.name,
                    l.t("Энергосбережение"),
                    l.t(&profile::label(2, n as u32))
                )) {
                    return Ok(cancel);
                }
                d.stage(s, doc, v, &doc.toggle(k)?, json!({"power":n}))?;
                return Ok(sent);
            }
            "cancelLearn" => v.clear("learn3")?,
            "startLearn" | "learn" | "profileApply" if d.advanced() => {
                let b = focus.as_ref().ok_or("invalid")?;
                require(s.read(FOCUS)? == *b)?;
                d.ready(s, doc, v)?;
                match a.cmd.as_str() {
                    "startLearn" => profile::start(v, d, b, a.mode, a.topic, a.from, a.to)?,
                    "learn" => profile::learn(v, d, b)?,
                    _ => {
                        require(self.experimental)?;
                        let p = profile::parse(b)?;
                        let rules = p.rules(d, v)?;
                        p.patch(b, &a.edits, &rules)?;
                        let mut msg = format!("{}\nFocusSettings.bin  ·  {}", d.name, d.version);
                        for r in rules {
                            if let Some(&n) = a.edits.get(&r.key) {
                                msg.push_str(&format!(
                                    "\n{}   {}   {} → {}",
                                    r.key,
                                    l.t(profile::TOPICS[r.topic]),
                                    l.t(&profile::label(r.topic, r.current)),
                                    l.t(&profile::label(r.topic, n))
                                ))
                            }
                        }
                        if !l.confirm(&msg) {
                            return Ok(cancel);
                        }
                        profile::send(s, d, doc, v, b, &a.edits)?;
                        v.clear("profile-draft")?;
                    }
                }
            }
            "recover"
                if d.advanced()
                    && l.confirm(&format!(
                        "{} · {}",
                        d.name,
                        l.t("Восстановить исходный профиль")
                    )) =>
            {
                profile::recover(s, d, doc, v)?
            }
            _ => return Err("blocked"),
        }
        drop(c);
        self.scan()
    }
    pub fn dispatch(&mut self, a: Action) -> Result<Value> {
        let result = match self.perform(a) {
            Ok(result) => result,
            Err(error) => {
                return Ok(
                    json!({"error":error,"language":self.language.code,"choice":self.language.choice}),
                );
            }
        };
        Ok(json!({"language":self.language.code,"choice":self.language.choice,"result":result}))
    }
    pub fn verify(&mut self) -> Result<()> {
        for lang in ["ru", "en", "lv"] {
            self.language = Language::new(lang);
            let r = self.dispatch(Action {
                cmd: "demo".into(),
                ..Default::default()
            })?;
            require(
                r["language"] == lang
                    && r["result"]["raw"].is_null()
                    && r["result"]["source"].is_null()
                    && !r.to_string().contains("\"Unit\":"),
            )?;
            let doc = &self.session.as_ref().unwrap().doc;
            require(doc.fields.iter().filter(|f| f.editable).count() == 27)?;
            for f in doc.fields.iter().filter(|f| f.editable) {
                let choices: Vec<u32> = if f.time {
                    vec![3600, 80400]
                } else {
                    (0..f.options.len() as u32).collect()
                };
                for n in choices {
                    if n != f.value {
                        doc.preview(&Edits::from([(f.key.clone(), n)]))?;
                    }
                }
            }
            for cmd in [
                "apply",
                "install",
                "studioDeploy",
                "profileApply",
                "togglePower",
                "backup",
                "draft",
            ] {
                require(
                    self.perform(Action {
                        cmd: cmd.into(),
                        ..Default::default()
                    })
                    .is_err(),
                )?;
            }
        }
        Ok(())
    }
}
