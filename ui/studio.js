// Studio uses a 466-unit design space independent of display resolution.
const glyphs = JSON.parse("__GLYPHS__");
const alpine = new Image();
alpine.src = "data:image/jpeg;base64,__ALPINE__";
const palette = [
  "FF824A",
  "C6FF62",
  "63DDFF",
  "FFC454",
  "FF7190",
  "C7ABFF",
  "FFFFFF",
];
const themes = ["Alpine", "Aurora", "Circuit", "Meridian", "Vector", "Duplex"];
const sampleNames = [
  "BPM",
  "STEPS",
  "BAT %",
  "KCAL",
  "KM",
  "UP",
  "MSG",
  "GOAL %",
];
const clip = (v, min, max) => Math.max(min, Math.min(max, v));
function preset(i = 0) {
  const art = {
    x: [233, 233, 128, 233, 338, 233],
    y: [122, 298, 357, 357, 357, 244],
    visible: [true, true, true, true, true, false],
    scale: 75,
    font: 1,
    cards: 1,
    ink: "FFFFFF",
    paper: "090E16",
    scene: 1,
    zoom: 100,
    pan_x: 0,
    pan_y: 0,
    rotation: 0,
    shade: 0,
    mono: false,
    fade: 58,
    caption: "SUMMIT",
    letter: 22,
    photo: "",
  };
  const d = {
    id: "",
    name: themes[i],
    device: "fenix9pro51mm",
    layout: 0,
    color: palette[0],
    slots: [0, 1, 2],
    seconds: 1,
    aod: 0,
    hour12: false,
    width: 11,
    shift: 0,
    day_first: true,
    tint: false,
    art,
  };
  if (i > 0) {
    art.scene = [1, 3, 4, 0, 0, 4][i];
    art.scale = 92;
    art.font = i === 4 || i === 5 ? 0 : 1;
    art.cards = i === 1 || i === 3 ? 1 : i === 2 ? 2 : 0;
    art.y = [209, 96, 330, 330, 330, 273];
    d.color = ["", "82FFDF", "61DFFF", "FFC880", "C6FF62", "FF7E54"][i];
    d.tint = true;
    d.seconds = i === 1 ? 2 : 0;
    if (i === 2) {
      art.visible[5] = true;
      art.caption = "SYS   /   ONLINE";
      art.letter = 15;
      art.y[0] = 190;
      d.width = 9;
    }
    if (i === 3) {
      d.layout = 2;
      art.paper = "10191E";
      art.x = [233, 233, 100, 366, 233, 233];
      art.y = [215, 85, 215, 215, 350, 291];
      art.scale = 95;
    }
    if (i === 5) {
      d.layout = 1;
      art.x = [164, 233, 319, 319, 319, 233];
      art.y = [241, 87, 159, 237, 315, 386];
      art.scale = 89;
    }
  }
  return d;
}
function migrate(d) {
  if (d.art) {
    // v3.3 used a fixed 13-unit graduation and an unused default height of 52.
    for (const p of d.pro?.layers || [])
      if (p.kind === "ticks" && p.height === 52 && p.source === 0)
        p.height = 13;
    return d;
  }
  const a = preset([4, 5, 3][d.layout]).art;
  a.scene = 0;
  a.font = 0;
  a.cards = 0;
  a.paper = "080E0F";
  a.scale = 100;
  a.x = [
    [233, 233, 123, 233, 343, 233],
    [171, 233, 315, 315, 315, 233],
    [233, 233, 100, 366, 233, 233],
  ][d.layout];
  a.y = [
    [211, 88, 324, 324, 324, 390],
    [238, 88, 155, 234, 313, 390],
    [214, 88, 214, 214, 342, 391],
  ][d.layout];
  a.y[0] += d.shift;
  d.art = a;
  d.shift = 0;
  return d;
}
/*DESIGNER*/
let face = designer.example(true),
  studioState = null,
  studioTab = 0,
  asleep = false,
  studioDirty = false,
  studioMessage = "",
  layer = 6,
  showGrid = false,
  showCase = true,
  selectedTheme = 0,
  studioBuilt = false;
let original = null,
  photoToken = "",
  drag = null,
  underlay = null,
  redoStack = [],
  undoStack = [],
  typing = null;
const sx = (s) => document.querySelector(s);
const editorTarget = () =>
  studioState?.devices.find((d) => d.id === face.device)?.size || 466;
function currentPhoto(a) {
  if (a.scene === 1) return alpine;
  if (a.scene !== 2 || !a.photo) return null;
  if (photoToken !== a.photo) {
    photoToken = a.photo;
    original = new Image();
    original.onload = () => {
      underlay = null;
      repaint();
    };
    original.onerror = badImage;
    original.src = "data:image/jpeg;base64," + a.photo;
  }
  return original;
}
alpine.onload = () => {
  underlay = null;
  repaint();
};
function photoMetrics(a, img) {
  let w = img.naturalWidth,
    h = img.naturalHeight;
  if (a.rotation % 2) [w, h] = [h, w];
  const k = ((466 / Math.min(w, h)) * a.zoom) / 100;
  return {
    kx: Math.max(0, (k * w - 466) / 2),
    ky: Math.max(0, (k * h - 466) / 2),
    k,
  };
}
function plate(f, side) {
  const a = f.art,
    cv = document.createElement("canvas");
  cv.width = cv.height = side;
  const q = cv.getContext("2d");
  q.scale(side / 466, side / 466);
  q.fillStyle = "#000";
  q.fillRect(0, 0, 466, 466);
  q.beginPath();
  q.arc(233, 233, 233, 0, 2 * Math.PI);
  q.clip();
  q.fillStyle = "#" + a.paper;
  q.fillRect(0, 0, 466, 466);
  const img = currentPhoto(a);
  if (img?.naturalWidth) {
    const { kx, ky, k } = photoMetrics(a, img);
    q.save();
    q.translate(233 + (kx * a.pan_x) / 100, 233 + (ky * a.pan_y) / 100);
    q.rotate((a.rotation * Math.PI) / 2);
    q.imageSmoothingQuality = "high";
    if (a.mono) q.filter = "grayscale(100%)";
    const w = img.naturalWidth * k,
      h = img.naturalHeight * k;
    q.drawImage(img, -w / 2, -h / 2, w, h);
    q.restore();
  } else if (a.scene >= 3) {
    if (a.scene === 3) {
      const g = q.createLinearGradient(0, 0, 430, 480);
      g.addColorStop(0, "#151330");
      g.addColorStop(0.52, "#0E2449");
      g.addColorStop(1, "#070D1C");
      q.fillStyle = g;
      q.fillRect(0, 0, 466, 466);
    }
    q.save();
    q.translate(233, 233);
    q.rotate(a.scene === 3 ? -0.63 : -0.28);
    for (let i = 0; i < 135; i++) {
      q.beginPath();
      const y = i * 5 - 330;
      q.moveTo(-360, y);
      q.bezierCurveTo(
        -40,
        y + 120 * Math.sin(i / 15),
        40,
        y - 144 * Math.sin(i / 13),
        380,
        y - 30,
      );
      q.globalAlpha =
        a.scene === 3 ? 0.03 + 0.65 * Math.pow(Math.sin(i / 16), 10) : 0.23;
      q.lineWidth = a.scene === 3 ? 4 : 0.9;
      q.strokeStyle = a.scene === 3 && i < 48 ? "#9871FF" : "#" + f.color;
      q.stroke();
    }
    q.restore();
  }
  q.fillStyle = "rgba(0,0,0," + a.shade / 100 + ")";
  q.fillRect(0, 0, 466, 466);
  const vignette = q.createLinearGradient(0, 90, 0, 440);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0," + a.fade / 100 + ")");
  q.fillStyle = vignette;
  q.fillRect(0, 0, 466, 466);
  if (a.visible[5]) {
    q.font = "700 " + a.letter + "px 'Segoe UI',sans-serif";
    q.fillStyle = "#" + f.color;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillText(a.caption, a.x[5], a.y[5], 410);
  }
  return cv;
}

function paintFace(canvas, f, sleep = false, now = new Date()) {
  if (!canvas) return;
  if (f.pro) return designer.paint(canvas, sleep, now);
  const q = canvas.getContext("2d"),
    accent = "#" + f.color,
    dim =
      "#" +
      f.color
        .match(/../g)
        .map((x) =>
          Math.floor(parseInt(x, 16) / 2)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
  let h = now.getHours(),
    m = now.getMinutes(),
    s = now.getSeconds(),
    hh = f.hour12 ? ((h + 11) % 12) + 1 : h;
  const two = (v) => String(v).padStart(2, "0"),
    hi = sleep ? "#95a39d" : "#" + f.art.ink,
    lo = f.tint ? (sleep ? dim : accent) : hi;
  q.setTransform(canvas.width / 466, 0, 0, canvas.height / 466, 0, 0);
  q.fillStyle = "#000";
  q.fillRect(0, 0, 466, 466);
  if (sleep && f.aod === 2) return;
  if (sleep) q.translate(m % 2 === 0 ? -3 : 3, m % 4 < 2 ? -3 : 3);
  function line(x, y, a, b, w, c) {
    q.strokeStyle = c;
    q.lineWidth = w;
    q.lineCap = "round";
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(a, b);
    q.stroke();
  }
  function dot(x, y, r, c) {
    q.fillStyle = c;
    q.beginPath();
    q.arc(x, y, r, 0, Math.PI * 2);
    q.fill();
  }
  function rect(x, y, w, h, r, c) {
    q.fillStyle = c;
    q.beginPath();
    q.roundRect(x, y, w, h, r);
    q.fill();
  }
  function label(x, y, v, c, size) {
    q.fillStyle = c;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.font = "bold " + size + "px 'Segoe UI', sans-serif";
    q.fillText(v, x, y, 98);
  }
  function digit(x, y, n, z, c) {
    const mask = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][n],
      w = sleep ? 2 : Math.floor(f.width * z);
    if (f.art.font === 1) {
      const path = glyphs[n];
      q.beginPath();
      q.lineWidth = w;
      q.lineCap = q.lineJoin = "round";
      q.strokeStyle = c;
      q.moveTo(x + path[0] * z, y + path[1] * z);
      for (let i = 2; i < path.length; i += 2)
        q.lineTo(x + path[i] * z, y + path[i + 1] * z);
      q.stroke();
      return;
    }
    const a = x + 5 * z,
      b = x + 63 * z,
      mid = y + 56 * z,
      bottom = y + 112 * z,
      g = (f.width * 0.52 + 2) * z;
    const bars = [
      [a + g, y, b - g, y],
      [b, y + g, b, mid - g],
      [b, mid + g, b, bottom - g],
      [a + g, bottom, b - g, bottom],
      [a, mid + g, a, bottom - g],
      [a, y + g, a, mid - g],
      [a + g, mid, b - g, mid],
    ];
    bars.forEach((v, i) => {
      if (mask & (1 << i)) line(...v, w, c);
    });
  }
  function pair(x, y, n, z, c) {
    digit(x, y, Math.floor(n / 10), z, c);
    digit(x + 84 * z, y, n % 10, z, c);
  }
  function cell(x, y, k) {
    const i = f.slots[k],
      v = ["72", "8420", "86", "1780", "6.4", "12", "3", "84"][i];
    if (!sleep && f.art.cards === 2)
      line(x - 22, y + 31, x + 22, y + 31, 3, accent);
    if (!sleep && !f.art.cards) {
      rect(x - 51, y - 34, 102, 68, 16, "#293533");
      rect(x - 50, y - 32, 100, 65, 15, "#101918");
    }
    label(x, y - 14, sampleNames[i], sleep ? dim : accent, 16);
    label(x, y + 12, v, sleep ? "#798580" : hi, 23);
  }

  const a = f.art,
    z = a.scale / 100,
    cx = a.x[0],
    cy = a.y[0];
  function hand(pos, len, w, c) {
    const rad = (pos * Math.PI) / 30;
    line(
      cx,
      cy,
      cx + Math.sin(rad) * len * z,
      cy - Math.cos(rad) * len * z,
      sleep ? 2 : w * z,
      c,
    );
  }
  if (!sleep) {
    if (canvas.id === "dial") {
      if (!underlay) underlay = plate(f, editorTarget());
      q.drawImage(underlay, 0, 0, 466, 466);
    } else q.drawImage(plate(f, Math.min(canvas.width, 466)), 0, 0, 466, 466);
    if (f.seconds !== 2)
      for (let i = 0; i < 60; i++) {
        const rad = (i * Math.PI) / 30,
          x = Math.sin(rad),
          y = -Math.cos(rad),
          r = i % 5 === 0 ? 203 : 212,
          lit = i === s || (f.seconds === 0 && i < s);
        line(
          233 + x * r,
          233 + y * r,
          233 + x * 224,
          233 + y * 224,
          i % 5 === 0 || lit ? 6 : 4,
          lit
            ? i === s
              ? "#fff"
              : accent
            : i % 5 === 0
              ? "#83908e"
              : "#34403f",
        );
      }
  }
  const details = !sleep || f.aod === 0;
  if (details && a.visible[1]) {
    const x = a.x[1],
      y = a.y[1],
      day = two(now.getDate()),
      mo = two(now.getMonth() + 1);
    if (!sleep) {
      line(x - 86, y, x - 65, y, 3, accent);
      line(x + 65, y, x + 86, y, 3, accent);
    }
    label(x, y, f.day_first ? day + " / " + mo : mo + " / " + day, hi, 22);
  }
  if (f.layout === 0) {
    pair(cx - 172 * z, cy - 56 * z, hh, z, hi);
    pair(cx + 20 * z, cy - 56 * z, m, z, lo);
    dot(cx, cy - 19 * z, sleep ? 2 : 6 * z, lo);
    dot(cx, cy + 19 * z, sleep ? 2 : 6 * z, lo);
  } else if (f.layout === 1) {
    const k = z * 0.96;
    pair(cx - 76 * k, cy - 124 * k, hh, k, hi);
    pair(cx - 76 * k, cy + 12 * k, m, k, lo);
  } else {
    if (!sleep)
      for (let i = 0; i < 12; i++) {
        const rad = (i * Math.PI) / 6,
          x = Math.sin(rad) * z,
          y = -Math.cos(rad) * z;
        line(cx + x * 92, cy + y * 92, cx + x * 103, cy + y * 103, 4, hi);
      }
    hand((h % 12) * 5 + m / 12, 57, 14, hi);
    hand(m, 85, 9, lo);
    if (!sleep && f.seconds !== 2) hand(s, 97, 2, accent);
    dot(cx, cy, sleep ? 3 : 12 * z, lo);
    if (!sleep) dot(cx, cy, 6 * z, "#152122");
  }
  if (details)
    for (let i = 2; i <= 4; i++) if (a.visible[i]) cell(a.x[i], a.y[i], i - 2);
  if (!sleep && f.hour12) label(233, 408, h < 12 ? "AM" : "PM", accent, 17);
  if (canvas.id === "dial" && !sleep) {
    if (showGrid || drag) {
      q.lineWidth = 1;
      q.strokeStyle = "#ffffff55";
      q.setLineDash([5, 6]);
      for (const x of [116, 233, 350]) {
        q.beginPath();
        q.moveTo(x, 0);
        q.lineTo(x, 466);
        q.moveTo(0, x);
        q.lineTo(466, x);
        q.stroke();
      }
      q.beginPath();
      q.arc(233, 233, 199, 0, 2 * Math.PI);
      q.stroke();
      q.setLineDash([]);
    }
    if (layer < 6 && a.visible[layer] && studioTab === 1) {
      const [x, y, w, h] = bounds(layer);
      q.strokeStyle = "#bcff70";
      q.lineWidth = 1.6;
      q.strokeRect(x, y, w, h);
      q.fillStyle = "#bcff70";
      for (let u of [x, x + w])
        for (let v of [y, y + h]) q.fillRect(u - 3, v - 3, 6, 6);
    }
  }
}
function bounds(i) {
  const a = face.art,
    z = a.scale / 100;
  let [w, h] =
    i === 0
      ? [
          [350 * z, 131 * z],
          [165 * z, 255 * z],
          [220 * z, 220 * z],
        ][face.layout]
      : i === 1
        ? [184, 38]
        : i === 5
          ? [
              clip(a.caption.length * a.letter * 0.68 + 16, 46, 418),
              a.letter * 1.35,
            ]
          : [103, 69];
  return [a.x[i] - w / 2, a.y[i] - h / 2, w, h];
}

const frameSVG = watch();
document.documentElement.style.setProperty(
  "--alpine",
  "url(" + alpine.src + ")",
);
function repaint() {
  if (page !== "studio") return;
  paintFace($("#dial"), face, asleep);
  for (const cv of document.querySelectorAll("[data-mini]")) {
    if (cv.dataset.ready && alpine.naturalWidth) continue;
    paintFace(
      cv,
      preset(+cv.dataset.mini),
      false,
      new Date(2026, 1, 16, 10, 9, 38),
    );
    if (alpine.naturalWidth) cv.dataset.ready = "1";
  }
  const stage = $(".bench");
  if (stage) stage.style.setProperty("--flair", "#" + face.color);
  const hint = $(".studioHint");
  if (hint && !face.pro) {
    const cut = face.art.visible.some((show, i) => {
      if (!show) return false;
      const [x, y, w, h] = bounds(i);
      const dx = Math.abs(233 - x - w / 2),
        dy = Math.abs(233 - y - h / 2);
      return i === 0 && face.layout === 2
        ? Math.hypot(dx, dy) + w / 2 > 233
        : Math.hypot(dx + w / 2, dy + h / 2) > 233;
    });
    hint.classList.toggle("warn", cut && !asleep);
    hint.textContent =
      cut && !asleep
        ? tr(
            "A layer may extend past the edge",
            "Слой может выйти за край экрана",
            "Slānis var pārsniegt ekrāna malu",
          )
        : tr(
            "Local time · sample data",
            "Местное время · примеры данных",
            "Vietējais laiks · parauga dati",
          );
  }
}
setInterval(() => {
  if (page === "studio" && !document.hidden && !designer.animating())
    paintFace($("#dial"), face, asleep);
}, 1000);
function studioResult(r, last) {
  if (r.opened) {
    face = migrate(r.opened);
    studioBuilt = r.built;
    studioDirty = false;
    studioMessage = "";
    startEdit();
  } else {
    const initial = !studioState;
    studioState = r;
    if (r.selected) {
      face.id = r.selected;
      studioDirty = false;
      studioBuilt = !!r.projects.find((p) => p.face.id === face.id)?.built;
      undoStack = [];
      redoStack = [];
    }
    if (
      initial &&
      !face.id &&
      !studioDirty &&
      r.devices.length &&
      r.devices[0].installed &&
      !r.devices.some((d) => d.installed && d.id === face.device)
    )
      face.device = r.devices[0].id;
    studioMessage = r.problem
      ? t(r.problem)
      : last === "studioSave"
        ? tr("Saved locally", "Проект сохранён", "Projekts saglabāts")
        : last === "studioBuild"
          ? tr("Build complete", "Сборка готова", "Būvējums gatavs")
          : "";
    if (last === "studioBuild") studioTab = 2;
  }
  underlay = null;
  if (page === "studio") {
    render();
    if (studioMessage) toast(studioMessage);
  }
}
Object.assign(icons, {
  back: "M20 12H4m7-7-7 7 7 7",
  photo: "M3 4H21V20H3ZM3 17l6-6 4 4 3-3 5 5M15 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  undo: "M4 5v6h6M4 11q6-7 12-4t3 10q-2 3-8 2",
  redo: "M20 5v6h-6m6 0q-6-7-12-4t-3 10q2 3 8 2",
  text: "M4 8V5h16v3m-8-3v14m-4 0h8",
  date: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
  eye: "M2 12q10-15 20 0-10 15-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  hidden: "M3 3l18 18M6 6l-4 6q6 9 14 6M10 5q7-2 12 7l-3 4",
  grid: "M3 3h18v18H3zM9 3v18m6 0V3M3 9h18M3 15h18",
  layers: "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  align: "M4 8h16v3H4zM7 15h10v3H7zM12 3v18",
  plus: "M12 4v16M4 12h16",
  upload: "M4 14v6h16v-6M12 3v12M7 8l5-5 5 5",
});
function metricNames() {
  return [
    tr("Heart rate", "Пульс", "Pulss"),
    tr("Steps", "Шаги", "Soļi"),
    tr("Battery", "Заряд", "Akumulators"),
    tr("Calories", "Калории", "Kalorijas"),
    tr("Distance · km", "Дистанция · км", "Attālums · km"),
    tr("Floors", "Этажи", "Stāvi"),
    tr("Notifications", "Уведомления", "Paziņojumi"),
    tr("Step goal · %", "Цель шагов · %", "Soļu mērķis · %"),
  ];
}
function studio() {
  const L = tr,
    a = face.art,
    projects = studioState?.projects || [],
    devs = studioState?.devices || [];
  const devices = devs.some((d) => d.id === face.device)
    ? devs
    : [
        ...devs,
        {
          id: face.device,
          name:
            face.device === "fenix9pro51mm"
              ? "fēnix 9 Pro · 51 mm"
              : face.device,
          size: 466,
        },
      ];
  const built =
    studioBuilt && !studioDirty && projects.find((p) => p.face.id === face.id);
  const chip = (name, action, active) =>
    btn(name, action, "", active ? "chosen" : "");
  const ib = (action, k, desc, active = false, off = false) =>
    '<button data-action="' +
    action +
    '" class="ib ' +
    (active ? "chosen" : "") +
    '" title="' +
    esc(desc) +
    '" aria-label="' +
    esc(desc) +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    icon(k) +
    "</button>";
  const row = (name, s) =>
    '<label class="srow"><span>' + name + "</span>" + s + "</label>";
  const select = (key, values, n, ids = values.map((_, i) => i)) =>
    selectBox('data-face="' + key + '"', values, ids, n);
  const range = (key, name, n, min, max, unit = "") =>
    '<label class="rail"><span>' +
    name +
    '</span><output id="out-' +
    key +
    '">' +
    n +
    unit +
    '</output><input type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    n +
    '" data-unit="' +
    unit +
    '" data-face="' +
    key +
    '"></label>';
  const color = (key, label, c) =>
    row(
      label,
      '<span class="tone"><input type="color" data-face="' +
        key +
        '" value="#' +
        c +
        '"><code>#' +
        c +
        "</code></span>",
    );
  const title = (s) => "<h3>" + s + "</h3>";
  const names = metricNames(),
    layerNames = [
      L("Time", "Время", "Laiks"),
      L("Date", "Дата", "Datums"),
      ...face.slots.map((v) => names[v]),
      L("Caption", "Надпись", "Teksts"),
      L("Background", "Фон", "Fons"),
    ];
  const tabs = [
    L("Canvas", "Фон", "Fons"),
    L("Layers", "Слои", "Slāņi"),
    L("Build", "Сборка", "Būvēt"),
  ];
  const tabBar =
    '<div class="tabLine">' +
    tabs.map((v, i) => chip(v, "editTab:" + i, studioTab === i)).join("") +
    "</div>";
  const stack = face.pro
    ? designer.list(ib)
    : [0, 1, 2, 3, 4, 5, 6]
        .map(
          (i) =>
            '<div class="layerRow ' +
            (layer === i && studioTab !== 2 ? "selected" : "") +
            " " +
            (a.visible[i] === false ? "ghost" : "") +
            '"><button data-action="pick:' +
            i +
            '">' +
            icon(
              ["studio", "date", "diag", "diag", "diag", "text", "photo"][i],
            ) +
            "<span>" +
            layerNames[i] +
            "</span></button>" +
            (i && i < 6
              ? ib(
                  "toggle:" + i,
                  a.visible[i] ? "eye" : "hidden",
                  L("Toggle", "Показать / скрыть", "Rādīt / slēpt"),
                )
              : "") +
            "</div>",
        )
        .join("");
  const colors =
    title(L("Palette", "Палитра", "Palete")) +
    '<div class="swatches">' +
    palette
      .map(
        (c) =>
          '<button aria-label="#' +
          c +
          '" style="--sw:#' +
          c +
          '" class="' +
          (face.color === c ? "picked" : "") +
          '" data-action="swatch:' +
          c +
          '"></button>',
      )
      .join("") +
    '<label title="RGB"><input type="color" data-face="color" value="#' +
    face.color +
    '"></label></div>' +
    color("ink", L("Main color", "Основной цвет", "Pamatkrāsa"), a.ink);
  const byLayer = (i) =>
    i === 0 ? L("Time", "Время", "Laiks") : layerNames[i];
  const format = () =>
    row(
      "Always On",
      select(
        "aod",
        [
          L("Time + data", "Время и данные", "Laiks un dati"),
          byLayer(0),
          L("Off", "Отключён", "Izslēgts"),
        ],
        face.aod,
      ),
    );
  const sec = () =>
    row(
      L("Seconds", "Секунды", "Sekundes"),
      select(
        "seconds",
        [
          L("Progress ring", "Шкала", "Skala"),
          L("Marker", "Маркер", "Marķieris"),
          L("Hidden", "Скрыты", "Slēptas"),
        ],
        face.seconds,
      ),
    );
  const hint = (s) => '<p class="hint">' + s + "</p>";
  const backdrops = [
    L("Solid", "Цвет", "Krāsa"),
    "Alpine",
    L("Photo", "Фото", "Foto"),
    "Aurora",
    L("Waves", "Волны", "Viļņi"),
  ];
  let fields = "";
  if (studioTab === 0) {
    fields =
      title(layerNames[6]) +
      '<div class="sceneList">' +
      [1, 3, 4, 0, ...(a.photo ? [2] : [])]
        .map(
          (i) =>
            '<button data-action="scene:' +
            i +
            '" class="' +
            (a.scene === i ? "picked" : "") +
            '" title="' +
            backdrops[i] +
            '"><span class="scene' +
            i +
            '" style="background-color:#' +
            a.paper +
            (i === 2
              ? ";background-image:url(data:image/jpeg;base64," + a.photo + ")"
              : "") +
            '"></span>' +
            backdrops[i] +
            "</button>",
        )
        .join("") +
      "</div>";
    fields += btn(
      L("Upload photo", "Загрузить фото", "Ielādēt foto"),
      "photoFile",
      "upload",
      "photoBtn",
    );
    if (a.photo)
      fields += btn(
        L("Remove imported photo", "Убрать своё фото", "Noņemt foto"),
        "clearPhoto",
        "x",
        "subtle",
      );
    if (a.scene === 1 || a.scene === 2) {
      fields += hint(
        L(
          "Drag the picture on the dial to frame it. Scroll to zoom.",
          "Перетаскивай фото на циферблате. Колёсико меняет масштаб.",
          "Velc attēlu uz ciparnīcas. Ritini, lai tuvinātu.",
        ),
      );
      fields +=
        range("zoom", L("Zoom", "Масштаб", "Mērogs"), a.zoom, 100, 400, "%") +
        '<div class="pairBtns">' +
        btn("90°", "rotatePhoto", "refresh") +
        chip(L("Mono", "Ч/б", "Melnbalts"), "mono", a.mono) +
        btn(L("Reset", "Сброс", "Atiestatīt"), "resetPhoto") +
        "</div>";
    }
    if ([0, 4].includes(a.scene))
      fields += color("paper", layerNames[6], a.paper);
    fields +=
      range("shade", L("Dim", "Затемнение", "Aptumšot"), a.shade, 0, 100, "%") +
      range(
        "fade",
        L("Gradient", "Градиент", "Gradients"),
        a.fade,
        0,
        100,
        "%",
      ) +
      (face.pro
        ? row(
            "Always On",
            select(
              "aod",
              [designer.aodLabel(), L("Off", "Отключён", "Izslēgts")],
              face.aod,
              [1, 2],
            ),
          )
        : colors + sec() + format());
  } else if (studioTab === 1 && face.pro) {
    fields = designer.inspector(ib);
  } else if (studioTab === 1) {
    const i = layer;
    fields = title(layerNames[i]);
    if (i > 0)
      fields += row(
        L("Visibility", "Видимость", "Redzamība"),
        chip(
          a.visible[i]
            ? L("Visible", "Виден", "Redzams")
            : L("Hidden", "Скрыт", "Slēpts"),
          "toggle:" + i,
          a.visible[i],
        ),
      );
    if (!i) {
      fields += row(
        L("Layout", "Вид", "Veids"),
        select(
          "layout",
          [
            L("Digital", "Цифровой", "Digitāls"),
            L("Stacked", "В две строки", "Divās rindās"),
            L("Analog", "Стрелки", "Analogs"),
          ],
          face.layout,
        ),
      );
      if (face.layout !== 2)
        fields +=
          row(
            L("Typeface", "Шрифт", "Fonts"),
            select("font", ["Segment", "Metro"], a.font),
          ) +
          range("width", L("Weight", "Толщина", "Biezums"), face.width, 7, 16) +
          row(
            L("Format", "Формат", "Formāts"),
            select("hour12", ["24 h", "12 h"], Number(face.hour12)),
          );
      fields +=
        range("scale", L("Size", "Размер", "Izmērs"), a.scale, 45, 145, "%") +
        row(
          L("Minutes", "Минуты", "Minūtes"),
          select(
            "tint",
            [L("Main", "Основной", "Pamata"), L("Accent", "Акцент", "Akcents")],
            Number(face.tint),
          ),
        );
    } else if (i === 1)
      fields += row(
        L("Format", "Формат", "Formāts"),
        select("day_first", ["MM / DD", "DD / MM"], Number(face.day_first)),
      );
    else if (i < 5)
      fields +=
        row(
          L("Metric", "Показатель", "Metrika"),
          select("slot" + (i - 2), names, face.slots[i - 2]),
        ) +
        row(
          L("All fields", "Все поля", "Visi lauki"),
          select(
            "cards",
            [
              L("Tiles", "Плашки", "Flīzes"),
              L("Minimal", "Без фона", "Minimāli"),
              L("Underline", "С линией", "Līnija"),
            ],
            a.cards,
          ),
        );
    else
      fields +=
        '<input id="caption" value="' +
        esc(a.caption) +
        '" maxlength="40" placeholder="ABC">' +
        range("letter", L("Size", "Размер", "Izmērs"), a.letter, 12, 52);
    fields +=
      title(L("Position", "Положение", "Pozīcija")) +
      '<div class="coordinates">' +
      ["x", "y"]
        .map(
          (key) =>
            "<label>" +
            key.toUpperCase() +
            '<input type="number" min="0" max="466" data-face="' +
            key +
            '" value="' +
            a[key][i] +
            '"></label>',
        )
        .join("") +
      ib("center", "align", L("Center", "По центру", "Centrēt")) +
      "</div>";
    fields +=
      hint(
        L(
          "Drag layers on the dial or use the arrow keys. Shift moves 10 px.",
          "Перетаскивай слои мышью или сдвигай стрелками. С Shift шаг 10 пикселей.",
          "Velc slāņus vai izmanto bultiņas. Shift pārvieto par 10 px.",
        ),
      ) +
      colors +
      sec() +
      format();
  } else {
    fields +=
      '<div class="modelSearch"><input type="search" id="modelQuery" placeholder="' +
      L("Find a model", "Найти модель", "Meklēt modeli") +
      '">' +
      ib(
        "refreshDevices",
        "redo",
        L(
          "Refresh SDK profiles",
          "Обновить профили SDK",
          "Atjaunot SDK profilus",
        ),
      ) +
      "</div>";
    fields += row(
      L("Device", "Модель", "Modelis"),
      select(
        "device",
        devices.map(designer.modelName),
        face.device,
        devices.map((d) => d.id),
      ),
    );
    fields += '<div id="modelMatches"></div>';
    const tool = (name, ok, action) =>
      '<div class="studioRow">' +
      name +
      btn(
        ok
          ? L("Ready", "Готово", "Gatavs")
          : L("Choose file", "Выбрать файл", "Izvēlēties"),
        action,
        ok ? "check" : "open",
      ) +
      "</div>";
    fields +=
      tool("Connect IQ SDK", studioState?.sdk, "studioSdk") +
      tool("Java", studioState?.java, "studioJava");
    fields +=
      "<p>" +
      L(
        "The local compiler uses a separate Studio signing key. Saving also generates the Monkey C source files.",
        "Компилятор использует отдельный локальный ключ Studio. При сохранении также создаётся исходный код на Monkey C.",
        "Kompilators izmanto atsevišķu Studio atslēgu. Saglabājot tiek izveidots Monkey C kods.",
      ) +
      "</p>";
    if (!devs.some((d) => d.id === face.device && d.installed))
      fields += "<p>" + t("noSdk") + "</p>";
    if (studioMessage)
      fields += '<p class="studioNote">' + esc(studioMessage) + "</p>";
    fields +=
      '<div class="buildStatus"><b>' +
      esc(
        built?.file ||
          L("No current build", "Нужна сборка", "Nepieciešams būvējums"),
      ) +
      "</b>" +
      btn(
        L("Project folder", "Папка проекта", "Mape"),
        "studioFolder",
        "open",
        "",
        !face.id,
      ) +
      "</div>";
    const can =
      built &&
      face.device === "fenix9pro51mm" &&
      model.mode === "live" &&
      model.original &&
      model.clean &&
      model.install;
    fields += btn(t("apply"), "studioDeploy", "arrow", "solid wide", !can);
    if (!can)
      fields +=
        "<p>" +
        L(
          "Direct transfer requires a matching build and connected fēnix 9 Pro inReach 51 mm.",
          "Для отправки нужна актуальная сборка и подключённые fēnix 9 Pro inReach 51 мм.",
          "Vajadzīgs atbilstošs būvējums un pievienots fēnix 9 Pro inReach 51 mm.",
        ) +
        "</p>";
  }

  const picker = selectBox(
    'id="projectPicker" aria-label="Project"',
    [
      L("New project", "Новый проект", "Jauns projekts"),
      ...projects.map((p) => p.face.name),
    ],
    ["", ...projects.map((p) => p.face.id)],
    face.id,
  );
  const bar =
    '<div class="studioTools">' +
    ib("overview", "back", L("Back", "Назад", "Atpakaļ")) +
    "<strong>" +
    logo +
    t("studio") +
    '</strong><span class="sep"></span><input id="faceName" value="' +
    esc(face.name) +
    '" maxlength="24" aria-label="Project name"><i id="edited" class="' +
    (studioDirty ? "on" : "") +
    '"></i><div class="spring"></div>' +
    ib(
      "undo",
      "undo",
      L("Undo", "Отменить", "Atsaukt"),
      false,
      !undoStack.length,
    ) +
    ib(
      "redo",
      "redo",
      L("Redo", "Вернуть", "Atcelt atsaukšanu"),
      false,
      !redoStack.length,
    ) +
    '<span class="sep"></span>' +
    btn(L("Save", "Сохранить", "Saglabāt"), "studioSave", "backup") +
    btn(
      L("Build .prg", "Собрать .prg", "Būvēt .prg"),
      "studioBuild",
      "build",
      "make",
    ) +
    "</div>";
  const left =
    '<section class="trackList ' +
    (face.pro ? "free" : "") +
    '">' +
    title(L("Project", "Проект", "Projekts")) +
    '<div class="projectLine">' +
    picker +
    ib("copyFace", "copy", L("Duplicate", "Копия", "Kopija")) +
    "</div>" +
    '<label class="screenPicker">' +
    L("Display", "Экран", "Ekrāns") +
    select(
      "device",
      devices.map(designer.modelName),
      face.device,
      devices.map((d) => d.id),
    ) +
    "<small>" +
    designer.status(devices.find((d) => d.id === face.device)) +
    "</small></label>" +
    designer.choices() +
    (face.pro ? "" : title(tabs[1])) +
    stack +
    "</section>";
  const mode =
    '<div class="switcher">' +
    chip(L("Active", "Активный", "Aktīvs"), "wakeFace", !asleep) +
    chip("Always On", "sleepFace", asleep) +
    "</div>";
  const center =
    '<div class="middle"><div class="bench"><div class="canvasBar"><span>' +
    editorTarget() +
    " × " +
    editorTarget() +
    "</span>" +
    mode +
    "<div>" +
    ib("expandDial", "focus", t("previewFace")) +
    ib("grid", "grid", L("Grid", "Сетка", "Režģis"), showGrid) +
    ib("case", "studio", L("Case", "Корпус", "Korpuss"), showCase) +
    '</div></div><div class="frame"><div class="deviceArt ' +
    (showCase ? "" : "bare") +
    '">' +
    (showCase ? frameSVG : "") +
    '<canvas id="dial" tabindex="0" width="932" height="932" aria-label="Watch preview"></canvas></div></div><div class="studioHint">' +
    L(
      "Local time · sample data",
      "Местное время · примеры данных",
      "Vietējais laiks · parauga dati",
    ) +
    "</div>" +
    (face.pro ? designer.transport() : "") +
    "</div>" +
    (face.pro
      ? designer.toolbar()
      : '<div class="gallery">' +
        themes
          .map(
            (name, i) =>
              '<button data-action="theme:' +
              i +
              '" class="' +
              (selectedTheme === i ? "picked" : "") +
              '"><canvas data-mini="' +
              i +
              '" width="166" height="166"></canvas>' +
              name +
              "</button>",
          )
          .join("") +
        "</div>") +
    "</div>";
  return (
    '<main class="workshop">' +
    bar +
    '<div class="workarea">' +
    left +
    center +
    '<section class="props">' +
    tabBar +
    '<div class="inspector">' +
    fields +
    '</div></section></div><input hidden type="file" id="typeFile" accept=".ttf,.otf,.woff,.woff2"><input hidden type="file" id="iconFile" accept="image/png,image/svg+xml,image/jpeg,image/webp"><input hidden id="uploadPhoto" type="file" accept="image/png,image/jpeg,image/webp"></main>'
  );
}
function startEdit() {
  designer.resetClock();
  designer.setIndex(-1);
  undoStack = [];
  redoStack = [];
  drag = null;
  typing = null;
  asleep = false;
  layer = 6;
  studioTab = 0;
  selectedTheme = themes.indexOf(face.name);
  underlay = null;
}
function snapshot() {
  return {
    face: structuredClone(face),
    sel: designer.index,
    selectedTheme,
    studioDirty,
    studioBuilt,
  };
}
function historyStep() {
  undoStack.push(snapshot());
  if (undoStack.length > (face.pro ? 18 : 40)) undoStack.shift();
  redoStack = [];
}
function markEdit(refresh = true) {
  studioDirty = true;
  studioBuilt = false;
  studioMessage = "";
  underlay = null;
  if (refresh) return render();
  $("#edited")?.classList.add("on");
  const un = $('[data-action="undo"]'),
    re = $('[data-action="redo"]'),
    dep = $('[data-action="studioDeploy"]');
  if (un) un.disabled = false;
  if (re) re.disabled = true;
  if (dep) dep.disabled = true;
  if ($(".buildStatus b")) $(".buildStatus b").textContent = "—";
  repaint();
}
function pick(i) {
  layer = i;
  studioTab = i === 6 ? 0 : 1;
  asleep = false;
  render();
  $(".inspector").scrollTop = 0;
}
function studioAction(action, arg) {
  const a = face.art;
  if (action === "refreshDevices") return send("studioList");
  if (action === "selectScreen") {
    const menu = $(".screenPicker select");
    menu.value = arg;
    if (menu.value) menu.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (designer.action(action, arg)) return;
  if (action === "editTab") {
    if (face.pro && arg === "0") designer.setIndex(-1);
    studioTab = +arg;
    if (studioTab === 0) layer = 6;
    if (studioTab === 1 && layer === 6) layer = 0;
    render();
    $(".inspector").scrollTop = 0;
    return;
  }
  if (action === "pick") return pick(+arg);
  if (
    action === "grid" ||
    action === "case" ||
    action === "wakeFace" ||
    action === "sleepFace"
  ) {
    if (action === "grid") showGrid = !showGrid;
    else if (action === "case") showCase = !showCase;
    else asleep = action === "sleepFace";
    render();
    return;
  }
  if (action === "undo" || action === "redo") {
    const [from, to] =
      action === "undo" ? [undoStack, redoStack] : [redoStack, undoStack];
    if (!from.length) return;
    to.push(snapshot());
    const prev = from.pop();
    designer.setIndex(prev.sel);
    ({ face, selectedTheme, studioDirty, studioBuilt } = prev);
    studioMessage = "";
    typing = null;
    underlay = null;
    render();
    return;
  }
  if (action === "photoFile") return $("#uploadPhoto").click();
  if (["studioSave", "studioBuild"].includes(action)) {
    if (face.pro) return designer.exportScene(action);
    const pic = currentPhoto(a);
    if (pic && !pic.naturalWidth) return badImage();
    const bitmap = plate(face, editorTarget())
      .toDataURL("image/png")
      .split(",")[1];
    if (bitmap.length > 2100000) return badImage();
    if (action === "studioBuild") {
      studioTab = 2;
      studioMessage = "";
      render();
    }
    send(action, { design: { ...face, art: { ...a, bitmap } } });
    return;
  }
  if (
    ["studioJava", "studioSdk", "studioFolder", "studioDeploy"].includes(action)
  ) {
    if (
      action === "studioDeploy" &&
      (!studioBuilt || studioDirty || !confirmLeave())
    )
      return;
    send(action, { design: face });
    return;
  }
  historyStep();
  if (action === "theme") {
    const was = face;
    selectedTheme = +arg;
    face = preset(+arg);
    face.device = was.device;
    if (!was.id && !themes.includes(was.name)) face.name = was.name;
    if (was.art.photo) {
      face.art.photo = was.art.photo;
      if (was.art.scene === 2)
        for (const k of [
          "scene",
          "zoom",
          "pan_x",
          "pan_y",
          "rotation",
          "mono",
          "shade",
          "fade",
        ])
          face.art[k] = was.art[k];
    }
    layer = 6;
    studioTab = 0;
    asleep = false;
  } else if (action === "toggle") a.visible[+arg] = !a.visible[+arg];
  else if (action === "center") a.x[layer] = 233;
  else if (action === "copyFace") {
    face.id = "";
    face.name = face.name.slice(0, 21) + " 2";
  } else if (action === "swatch") face.color = arg;
  else if (action === "mono") a.mono = !a.mono;
  else if (action === "rotatePhoto") {
    a.rotation = (a.rotation + 1) % 4;
    [a.pan_x, a.pan_y] = [-a.pan_y, a.pan_x];
  } else if (
    action === "resetPhoto" ||
    action === "clearPhoto" ||
    action === "scene"
  ) {
    Object.assign(a, {
      pan_x: 0,
      pan_y: 0,
      rotation: 0,
      zoom: 100,
      mono: false,
      shade: 0,
    });
    if (action === "scene") a.scene = +arg;
    if (action === "clearPhoto") {
      a.photo = "";
      if (a.scene === 2) a.scene = 0;
      original = null;
      photoToken = "";
    }
  }
  asleep = false;
  markEdit();
}
function badImage() {
  toast(
    tr(
      "Use a JPG, PNG or WebP under 25 MB.",
      "Выбери JPG, PNG или WebP до 25 МБ.",
      "Izvēlies JPG, PNG vai WebP līdz 25 MB.",
    ),
  );
}
async function importPhoto(file) {
  if (
    !file ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 25 * 1024 * 1024
  )
    return badImage();
  const start = face;
  try {
    const img = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const c = document.createElement("canvas"),
      ratio = Math.min(1, 1400 / Math.max(img.width, img.height));
    c.width = Math.max(1, Math.round(img.width * ratio));
    c.height = Math.max(1, Math.round(img.height * ratio));
    const q = c.getContext("2d");
    q.fillStyle = "#000";
    q.fillRect(0, 0, c.width, c.height);
    q.imageSmoothingQuality = "high";
    q.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    let photo = c.toDataURL("image/jpeg", 0.92).split(",")[1];
    if (photo.length > 2500000)
      photo = c.toDataURL("image/jpeg", 0.78).split(",")[1];
    if (photo.length > 2500000) return badImage();
    if (start !== face || page !== "studio" || request) return;
    historyStep();
    Object.assign(face.art, {
      photo,
      scene: 2,
      zoom: 110,
      rotation: 0,
      pan_x: 0,
      pan_y: 0,
      shade: 12,
      fade: 52,
      mono: false,
    });
    studioTab = 0;
    if (face.pro) designer.setIndex(-1);
    layer = 6;
    asleep = false;
    selectedTheme = -1;
    markEdit();
    $(".inspector").scrollTop = 0;
  } catch {
    badImage();
  }
}
document.addEventListener("paste", (e) => {
  if (page === "studio" && !request && e.clipboardData?.files.length)
    importPhoto(e.clipboardData.files[0]);
});
document.addEventListener("change", (e) => {
  const el = e.target,
    k = el.dataset.face;
  if (el.id === "faceName" || el.id === "caption") {
    typing = null;
    return;
  }
  if (el.id === "uploadPhoto") {
    if (el.files.length) importPhoto(el.files[0]);
    el.value = "";
    return;
  }
  if (el.id === "projectPicker") {
    if (studioDirty && !confirm(t("lose"))) {
      el.value = face.id;
      return;
    }
    if (el.value) send("studioOpen", { design: { ...preset(), id: el.value } });
    else {
      const device = face.device;
      face = designer.create(true);
      face.device = device;
      studioDirty = false;
      studioBuilt = false;
      studioMessage = "";
      startEdit();
      render();
    }
    return;
  }
  if (!k) return;
  if (el.tagName === "SELECT") {
    historyStep();
    const a = face.art;
    if (k.startsWith("slot")) face.slots[+k.at(-1)] = +el.value;
    else if (k === "device") face.device = el.value;
    else if (["tint", "hour12", "day_first"].includes(k))
      face[k] = el.value === "1";
    else (k in a ? a : face)[k] = +el.value;
    if (k === "device") studioBuilt = false;
    if (k === "aod") asleep = true;
    if (k === "layout") {
      const p = preset(face.layout === 0 ? 0 : face.layout === 1 ? 5 : 3).art;
      Object.assign(a, { x: p.x, y: p.y, scale: p.scale });
    }
    markEdit();
  } else {
    typing = null;
    render();
  }
});
document.addEventListener("input", (e) => {
  const el = e.target,
    k = el.dataset.face;
  if (
    !["faceName", "caption"].includes(el.id) &&
    (!k || el.tagName !== "INPUT")
  )
    return;
  if (typing !== el) {
    typing = el;
    historyStep();
  }
  const a = face.art;
  if (el.id === "faceName") face.name = el.value;
  else if (el.id === "caption") {
    a.caption = el.value;
    a.visible[5] = true;
    const hidden = $('.layerRow.ghost [data-action="toggle:5"]');
    if (hidden) {
      hidden.closest(".layerRow").classList.remove("ghost");
      hidden.innerHTML = icon("eye");
      const vis = $('.inspector [data-action="toggle:5"]');
      if (vis) {
        vis.classList.add("chosen");
        vis.textContent = tr("Visible", "Виден", "Redzams");
      }
    }
  } else if (k === "x" || k === "y")
    a[k][layer] = clip(Math.round(+el.value), 0, 466);
  else if (el.type === "color")
    (k === "color" ? face : a)[k] = el.value.slice(1).toUpperCase();
  else {
    (k in a ? a : face)[k] = +el.value;
    $("#out-" + k).textContent = el.value + el.dataset.unit;
  }
  markEdit(false);
});
function dialXY(e) {
  const r = $("#dial").getBoundingClientRect();
  return [
    ((e.clientX - r.left) * 466) / r.width,
    ((e.clientY - r.top) * 466) / r.height,
  ];
}
function syncCoords() {
  for (const k of ["x", "y"]) {
    const el = $('[data-face="' + k + '"]');
    if (el) el.value = face.art[k][layer];
  }
}
document.addEventListener("pointerdown", (e) => {
  if (face.pro) return;
  if (e.target.id !== "dial" || asleep || request || e.button !== 0) return;
  const [x, y] = dialXY(e),
    a = face.art;
  const hit = [layer, 4, 3, 2, 0, 1, 5].find((i) => {
    if (i > 5 || !a.visible[i]) return false;
    const [u, v, w, h] = bounds(i);
    return x >= u && x <= u + w && y >= v && y <= v + h;
  });
  const i = e.altKey ? 6 : (hit ?? 6);
  if (i !== layer || studioTab === 2) pick(i);
  const cv = $("#dial");
  cv.focus({ preventScroll: true });
  cv.setPointerCapture(e.pointerId);
  const pic = currentPhoto(a);
  if (i === 6 && !pic?.naturalWidth) return;
  drag = {
    i,
    x,
    y,
    sx: a.x[i],
    sy: a.y[i],
    px: a.pan_x,
    py: a.pan_y,
    metrics: i === 6 ? photoMetrics(a, pic) : null,
    changed: false,
  };
});
document.addEventListener("pointermove", (e) => {
  if (!drag || request || page !== "studio") return;
  const [x, y] = dialXY(e),
    { i, sx, sy, px, py, metrics } = drag,
    a = face.art,
    dx = x - drag.x,
    dy = y - drag.y;
  if (!drag.changed) {
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    historyStep();
    drag.changed = true;
  }
  if (i === 6) {
    a.pan_x = metrics.kx
      ? clip(Math.round(px + (dx * 100) / metrics.kx), -100, 100)
      : 0;
    a.pan_y = metrics.ky
      ? clip(Math.round(py + (dy * 100) / metrics.ky), -100, 100)
      : 0;
    underlay = null;
  } else {
    const snap = (v) =>
      !e.shiftKey && Math.abs(v - 233) < 4 ? 233 : clip(Math.round(v), 0, 466);
    a.x[i] = snap(sx + dx);
    a.y[i] = snap(sy + dy);
    syncCoords();
  }
  studioDirty = true;
  studioBuilt = false;
  studioMessage = "";
  $("#edited").classList.add("on");
  paintFace($("#dial"), face, false);
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  document.addEventListener(event, (e) => {
    if (drag && e.target.id === "dial") {
      const changed = drag.changed;
      drag = null;
      if (changed) {
        render();
        $("#dial").focus({ preventScroll: true });
      }
    }
  });
document.addEventListener(
  "wheel",
  (e) => {
    if (face.pro || e.target.id !== "dial" || asleep || request) return;
    e.preventDefault();
    const a = face.art,
      k =
        layer === 6
          ? "zoom"
          : layer === 0
            ? "scale"
            : layer === 5
              ? "letter"
              : null;
    if (!k || (k === "zoom" && ![1, 2].includes(a.scene))) return;
    historyStep();
    const [lo, hi, step] =
      k === "zoom" ? [100, 400, 5] : k === "scale" ? [45, 145, 3] : [12, 52, 1];
    a[k] = clip(a[k] - Math.sign(e.deltaY) * step, lo, hi);
    markEdit();
  },
  { passive: false },
);
document.addEventListener("keydown", (e) => {
  if (
    page !== "studio" ||
    request ||
    $("#modal").open ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
  )
    return;
  if (e.ctrlKey && ["z", "y", "s"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    studioAction(
      e.key.toLowerCase() === "s"
        ? "studioSave"
        : e.key.toLowerCase() === "y" || e.shiftKey
          ? "redo"
          : "undo",
    );
    return;
  }
  if (
    face.pro ||
    asleep ||
    layer === 6 ||
    !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
  )
    return;
  e.preventDefault();
  historyStep();
  const key = ["ArrowLeft", "ArrowRight"].includes(e.key) ? "x" : "y",
    pos = face.art[key];
  pos[layer] = clip(
    pos[layer] +
      (e.shiftKey ? 10 : 1) *
        (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1),
    0,
    466,
  );
  markEdit();
});

document.addEventListener("input", (e) => {
  if (e.target.id !== "modelQuery") return;
  const simplify = (s) =>
    s
      .normalize("NFD")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const query = simplify(e.target.value);
  const hits = (studioState?.devices || []).filter((d) =>
    [d.name, d.id, String(d.size)].some((v) => simplify(v).includes(query)),
  );
  $("#modelMatches").innerHTML = !query
    ? ""
    : hits.length
      ? hits
          .map((d) =>
            btn(
              designer.modelName(d),
              "selectScreen:" + d.id,
              "",
              d.id === face.device ? "chosen" : "",
            ),
          )
          .join("")
      : "<p>" + tr("No matches", "Ничего не найдено", "Nav atrasts") + "</p>";
});
