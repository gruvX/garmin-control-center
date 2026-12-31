//! Validate the editable scene separately from the transient print-ready images.
//! Only typed numbers and checked colors are inserted into Monkey C.
use super::{Design, Result, STANDARD, require, write};
use base64::Engine as _;
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub(super) struct Composer {
    font_data: String,
    font_name: String,
    layers: Vec<Piece>,
}
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct Piece {
    kind: String,
    x: i16,
    y: i16,
    size: u16,
    height: u16,
    width: u8,
    color: String,
    glow: u8,
    depth: u8,
    font: u8,
    source: u8,
    variant: u8,
    rotation: i16,
    #[serde(default, skip_serializing_if = "is_tick")]
    motion: u8,
    text: String,
    image: String,
    locked: bool,
    hidden: bool,
    #[serde(default, skip_serializing)]
    sheet: Option<Sheet>,
}
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct Sheet {
    png: String,
    w: u16,
    h: u16,
    step: u16,
}
fn check_png(data: &str) -> Result<(Vec<u8>, u32, u32)> {
    let b = STANDARD.decode(data).map_err(|_| "invalid")?;
    require(
        b.len() >= 45
            && b.starts_with(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR")
            && b.ends_with(b"IEND\xaeB\x60\x82"),
    )?;
    let w = u32::from_be_bytes(b[16..20].try_into().unwrap());
    let h = u32::from_be_bytes(b[20..24].try_into().unwrap());
    Ok((b, w, h))
}
fn is_tick(n: &u8) -> bool {
    *n == 0
}
impl Piece {
    fn digits(&self) -> bool {
        matches!(self.kind.as_str(), "time" | "date" | "value")
    }
    fn live(&self) -> bool {
        self.digits() || matches!(self.kind.as_str(), "ring" | "chart" | "hand")
    }
    fn validate(&self) -> Result<()> {
        require(
            (self.live()
                || matches!(
                    self.kind.as_str(),
                    "text" | "icon" | "panel" | "ticks" | "metal"
                ))
                && (0..=466).contains(&self.x)
                && (0..=466).contains(&self.y)
                && (6..=466).contains(&self.size)
                && if self.kind == "hand" {
                    self.size <= 230 && self.height <= 100 && self.source <= 2 && self.motion <= 2
                } else {
                    self.motion == 0 && (4..=466).contains(&self.height)
                }
                && (1..=36).contains(&self.width)
                && self.color.len() == 6
                && self.color.bytes().all(|v| v.is_ascii_hexdigit())
                && self.glow <= 24
                && self.depth <= 12
                && self.font <= 4
                && self.source <= 7
                && self.variant <= 5
                && (-180..=180).contains(&self.rotation)
                && self.text.chars().count() <= 64
                && self.image.len() <= 500_000,
        )?;
        if !self.image.is_empty() {
            let (_, w, h) = check_png(&self.image)?;
            require(
                matches!(self.kind.as_str(), "icon" | "hand")
                    && w > 0
                    && h > 0
                    && w <= 320
                    && h <= 320,
            )?;
        }
        Ok(())
    }
}
impl Composer {
    pub(super) fn validate(&self, d: &Design) -> Result<()> {
        require(
            d.art.is_some()
                && self.layers.len() <= 32
                && self.font_name.chars().count() <= 100
                && self.font_data.len() <= 4_200_000
                && self.layers.iter().map(|p| p.image.len()).sum::<usize>() <= 2_500_000
                && self.layers.iter().filter(|p| p.digits()).count() <= 6
                && self.layers.iter().filter(|p| p.live()).count() <= 12,
        )?;
        if !self.font_data.is_empty() {
            let b = STANDARD.decode(&self.font_data).map_err(|_| "invalid")?;
            require(
                b.len() > 12 && matches!(&b[..4], b"\0\x01\0\0" | b"OTTO" | b"wOFF" | b"wOF2"),
            )?;
        }
        for p in &self.layers {
            p.validate()?;
            require(p.font != 4 || !self.font_data.is_empty())?;
        }
        Ok(())
    }
    pub(super) fn has_time(&self) -> bool {
        self.layers.iter().any(|p| !p.hidden && p.kind == "time")
            || (0..2).all(|n| {
                self.layers
                    .iter()
                    .any(|p| p.kind == "hand" && !p.hidden && p.source == n)
            })
    }
    pub(super) fn hands(&self) -> bool {
        self.layers.iter().any(|p| !p.hidden && p.kind == "hand")
    }
    pub(super) fn resources(&self, dir: &Path) -> Result<String> {
        let mut xml = String::new();
        for (i, p) in self
            .layers
            .iter()
            .enumerate()
            .filter(|(_, p)| !p.hidden && (p.digits() || p.kind == "hand"))
        {
            let s = p.sheet.as_ref().ok_or("invalid")?;
            let (b, w, h) = check_png(&s.png)?;
            if p.kind == "hand" {
                // Compact upright sprite. Step is the distance from its top to the axle.
                require(
                    w == s.w as u32
                        && h == s.h as u32
                        && (2..=192).contains(&w)
                        && (2..=560).contains(&h)
                        && s.step > 0
                        && s.step < s.h,
                )?;
            } else {
                require(
                    s.w > 0
                        && s.h > 0
                        && s.step > 0
                        && s.step <= s.w
                        && s.w <= 256
                        && s.h <= 256
                        && w == 4 * s.w as u32
                        && h == 4 * s.h as u32,
                )?;
            }
            write(&dir.join(format!("resources/type{i}.png")), &b)?;
            xml.push_str(&format!(r#"<bitmap id="Type{i}" filename="type{i}.png"/>"#));
        }
        // Exclude obsolete rasterised glyphs when a custom typeface is replaced.
        for i in 0..32 {
            if !self
                .layers
                .get(i)
                .is_some_and(|p| (p.digits() || p.kind == "hand") && !p.hidden)
            {
                let f = dir.join(format!("resources/type{i}.png"));
                if f.is_file() {
                    std::fs::remove_file(f).map_err(|_| "vault")?;
                }
            }
        }
        Ok(xml)
    }
    pub(super) fn code(&self, base: String) -> String {
        let mut calls = String::new();
        let mut load = String::new();
        let mut sleep = String::new();
        let mut has_chart = false;
        let mut analog_sleep = String::new();
        let mut seen = [false; 2];
        let mut animate = false;
        for (i, p) in self
            .layers
            .iter()
            .enumerate()
            .filter(|(_, p)| p.live() && !p.hidden)
        {
            let (x, y, size, source, variant) = (p.x, p.y, p.size, p.source, p.variant);
            let ink = u32::from_str_radix(&p.color, 16).unwrap();
            let shade = |amount: u32| {
                format!(
                    "0x{:06X}",
                    (((ink >> 16) * amount / 100) << 16)
                        | ((((ink >> 8) & 255) * amount / 100) << 8)
                        | ((ink & 255) * amount / 100)
                )
            };
            let (c, bg, glow) = (shade(100), shade(18), shade(32));
            let (pen, halo, depth) = (p.width, p.glow, p.depth);
            if p.digits() {
                let Some(s) = &p.sheet else { continue };
                let value = match p.kind.as_str() {
                    "date" => "dateText".into(),
                    "time" => {
                        if sleep.is_empty() {
                            sleep = format!("sleepTime({x},{y},{size},hh,m);");
                        }
                        if variant == 1 {
                            "clockText+\":\"+s.format(\"%02d\")".into()
                        } else {
                            "clockText".into()
                        }
                    }
                    _ => format!("values[{source}]"),
                };
                load.push_str(&format!(
                    "        sheets.add(WatchUi.loadResource(Rez.Drawables.Type{i}));\n"
                ));
                calls.push_str(&format!(
                    "        stamp({x},{y},{value},sheets[index],{},{},{}); index+=1;\n",
                    s.w, s.h, s.step
                ));
            } else if p.kind == "hand" {
                let mode = p.motion;
                let off = p.rotation;
                if source < 2 && !seen[source as usize] {
                    analog_sleep
                        .push_str(&format!("nightHand({x},{y},{size},{source},{off},h,m);"));
                    seen[source as usize] = true;
                }
                animate |= source == 2 && mode != 0;
                let Some(sheet) = &p.sheet else { continue };
                load.push_str(&format!(
                    "        sheets.add(WatchUi.loadResource(Rez.Drawables.Type{i}));\n"
                ));
                calls.push_str(&format!("        pointer({x},{y},{source},{off},{mode},h,m,s,sheets[index],{}); index+=1;\n",sheet.step));
            } else if p.kind == "ring" {
                calls.push_str(&format!("        ring({x},{y},{size},{pen},{c},{bg},{glow},{halo},{depth},{source},{variant},s,m,h);\n"));
            } else {
                has_chart = true;
                calls.push_str(&format!(
                    "        chart({x},{y},{size},{},{pen},{c},{glow},{halo},{depth},{variant});\n",
                    p.height
                ));
            }
        }
        let prefix = base.split("    function cell(").next().unwrap();
        let prefix = prefix.replace(
            "    var ticks = [];",
            "    var sheets = [];\n    var historyPoints = [];\n    var historyTime = -1;",
        );
        let (before, tail) = prefix
            .split_once("        for (var i=0; i<60; i++) {")
            .expect("clock template");
        let (_, after) = tail
            .split_once("    function onEnterSleep")
            .expect("sleep hook");
        let prefix = format!("{before}{load}    }}\n    function onEnterSleep{after}");
        let mut out = prefix;
        if self.hands() {
            if seen == [true, true] {
                sleep = analog_sleep;
            }
            out = out
                .replace("sleeping=true;", "sleeping=true; stopMotion();")
                .replace(
                    "sleeping=false; last=-1;",
                    "sleeping=false; last=-1; startMotion();",
                );
            out.push_str(
                &include_str!("../face/Hands.mc")
                    .replace("@ANIMATE@", if animate { "true" } else { "false" }),
            );
        }
        out.push_str(&include_str!("../face/Composer.mc").replace("@MOTION@",if self.hands() {"if(!sleeping){startMotion();syncPhase(s);}"}else{""}).replace("@DRAW@",&calls).replace("@SLEEP@",&sleep)
           .replace("@HISTORY@",if has_chart{"if (!sleeping && (historyTime<0 || now-historyTime>=60 || now<historyTime)) {collect();historyTime=now;}"}else{""}));
        out
    }
}
