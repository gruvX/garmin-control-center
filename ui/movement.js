// Movement, dial artwork and the local playback transport.
// The editable coordinate system stays at 466 units for all display sizes.
const isHand = (p) => p.kind === "hand";
const handNames = () => [
  L("Hour", "Часовая", "Stundu"),
  L("Minute", "Минутная", "Minūšu"),
  L("Second", "Секундная", "Sekunžu"),
];
const hand = (source, variant = 0) =>
  base(
    "hand",
    233,
    233,
    [128, 177, 201][source],
    ["C7EBEF", "EEF6FA", "FF792E"][source],
    {
      source,
      variant,
      width: [22, 14, 4][source],
      height: [22, 27, 51][source],
      depth: 4,
      glow: source === 2 ? 5 : 1,
      motion: 1,
    },
  );
const hasHands = () =>
  [0, 1].every((n) =>
    items().some((p) => isHand(p) && !p.hidden && p.source === n),
  );
const hasTime = () =>
  hasHands() || items().some((p) => p.kind === "time" && !p.hidden);
function example(hybrid) {
  const d = create(true),
    ink = hybrid ? "B3E8F4" : "FAD899",
    signal = hybrid ? "FF7E36" : "EDB66C";
  d.name = hybrid ? "Vector Steel" : "Aurum";
  d.color = signal;
  d.art.paper = "050A10";
  const elem = (k, s, c, v) => base(k, 233, 233, s, c, v);
  const a = (d.pro.layers = [
    elem("metal", 462, hybrid ? "14304A" : "26333A", {
      variant: 0,
      depth: 8,
      width: 29,
    }),
    elem("ticks", 446, hybrid ? "91C0CF" : "C8AC84", { width: 2, height: 14 }),
    elem("ticks", 397, hybrid ? "C6F2F1" : "EBC785", {
      width: hybrid ? 11 : 9,
      height: hybrid ? 24 : 20,
      variant: 1,
      source: 1,
      depth: 4,
      glow: 3,
    }),
    elem("ticks", hybrid ? 310 : 292, ink, {
      source: hybrid ? 5 : 4,
      height: hybrid ? 28 : 20,
      font: hybrid ? 1 : 3,
      depth: 2,
      variant: 1,
    }),
  ]);
  if (hybrid) {
    a.push(
      base("text", 233, 130, 15, "9DC5D7", { font: 1, text: "V E C T O R" }),
      base("panel", 233, 304, 139, "040E1B", {
        width: 3,
        height: 54,
        depth: 4,
      }),
      base("time", 233, 304, 36, "C3F9FF", { font: 1, glow: 7 }),
      base("date", 233, 161, 22, "EFF8FF", { font: 2 }),
    );
    for (const [i, x] of [144, 322].entries()) {
      const c = i ? "66F5D4" : "FF8657";
      a.push(
        base("metal", x, 233, 78, "0C1928", { width: 4, variant: 1, depth: 3 }),
        base("ring", x, 233, 75, c, {
          width: 4,
          variant: 1,
          source: i,
          glow: 5,
        }),
        base("icon", x, 219, 13, c, { variant: i ? 1 : 2, glow: 4 }),
        base("value", x, 244, 20, "ECF6FC", { source: i ? 2 : 7, font: 1 }),
      );
    }
    a.push(hand(0, 0), hand(1, 0), hand(2, 3));
  } else {
    a.push(
      base("metal", 233, 312, 91, "0D1D23", { width: 5, variant: 1, depth: 3 }),
      base("ticks", 233, 312, 80, "E8C994", {
        width: 1,
        height: 7,
        variant: 0,
      }),
      {
        ...hand(2, 2),
        x: 233,
        y: 312,
        size: 36,
        width: 3,
        height: 10,
        color: signal,
      },
      base("text", 233, 163, 15, "F9E1C0", {
        font: 3,
        text: "A U R U M",
        depth: 1,
      }),
      { ...hand(0, 1), size: 108, color: ink },
      { ...hand(1, 1), size: 162, width: 12, color: "FFEAC5" },
    );
  }
  return d;
}
const currentScreen = () =>
  studioState?.devices.find((v) => v.id === face.device);
const modelName = (d) =>
  (d.installed ? "✓  " : "") +
  d.name +
  "  ·  " +
  d.size +
  " px" +
  (d.mip ? "  MIP" : "");
const status = (d) =>
  (d?.mip ? "MIP 64" : "AMOLED") +
  "  ·  " +
  (d?.installed
    ? L("SDK ready", "Профиль установлен", "Profils instalēts")
    : L("Preview only", "Только просмотр", "Priekšskatījums"));
const aodLabel = () =>
  hasHands() ? L("Hands", "Стрелки", "Rādītāji") : L("Time", "Время", "Laiks");
// Source RGB colors are retained so switching back to AMOLED is lossless.
function displayColors(cv) {
  if (!currentScreen()?.mip) return cv;
  const q = cv.getContext("2d"),
    im = q.getImageData(0, 0, cv.width, cv.height),
    a = im.data;
  for (let i = 0; i < a.length; i += 4)
    for (let k = i; k < i + 3; k++) a[k] = Math.round(a[k] / 85) * 85;
  q.putImageData(im, 0, 0);
  return cv;
}
function metal(q, p) {
  const r = p.size / 2,
    lip = Math.min(r * 0.32, p.width);
  const disk = (rad, fill) => {
    q.beginPath();
    q.arc(0, 0, rad, 0, Math.PI * 2);
    q.fillStyle = fill;
    q.fill();
  };
  if (currentScreen()?.mip) {
    // Preserve legibility at 64 colors. Fine machining would alias at 218 px.
    disk(r, "#555555");
    disk(r - 1, "#000000");
    disk(r - lip, "#555555");
    disk(Math.max(1, r - lip - 2), brighten(p.color, 0.69));
    return;
  }
  if (p.glow) {
    q.shadowColor = "#" + p.color;
    q.shadowBlur = p.glow;
    disk(r, "#" + p.color);
    q.shadowColor = "transparent";
  }
  const steel = q.createConicGradient(-0.52, 0, 0);
  [
    "#253342",
    "#c9d2d3",
    "#384855",
    "#19232a",
    "#9cabb1",
    "#f5f2e7",
    "#566270",
    "#253342",
  ].forEach((c, i) => steel.addColorStop(i / 7, c));
  if (p.depth) {
    q.shadowColor = "#000";
    q.shadowBlur = p.depth;
    q.shadowOffsetY = p.depth / 2;
  }
  disk(r, steel);
  q.shadowColor = "transparent";
  q.shadowOffsetY = 0;
  disk(r - 1, "#070b0e");
  disk(r - 2, brighten(p.color, 0.48));
  disk(r - lip, steel);
  const area = Math.max(1, r - lip - Math.min(2, r * 0.05));
  const g = q.createRadialGradient(0, -area * 0.36, 0, 0, 0, area);
  g.addColorStop(0, brighten(p.color, 1.58));
  g.addColorStop(0.82, "#" + p.color);
  g.addColorStop(1, brighten(p.color, 0.42));
  disk(area, g);
  q.save();
  q.clip();
  if (p.variant === 0) {
    const shine = q.createConicGradient(-0.3, 0, 0);
    ["#0007", "#d5efff32", "#0006", "#0008", "#aacdfc27", "#0007"].forEach(
      (c, i) => shine.addColorStop(i / 5, c),
    );
    disk(area, shine);
    for (let i = 0; i < 720; i++) {
      q.rotate(Math.PI / 360);
      q.fillStyle = i % 3 ? "#00000012" : "#ffffff0d";
      q.fillRect(0, -area, 0.55, area);
    }
  }
  if (p.variant !== 2)
    for (let i = 2; i < area; i += p.variant ? 2.5 : 5) {
      q.strokeStyle = p.variant ? "#aee0ff19" : "#96dbff09";
      q.lineWidth = 0.85;
      q.beginPath();
      q.arc(0, 0, i, 0, Math.PI * 2);
      q.stroke();
    }
  q.restore();
}
function graduations(q, p) {
  const n = [60, 12, 120, 24, 36, 72][p.variant],
    style = p.source,
    r = p.size / 2,
    len = Math.min(r * 0.54, p.height === 52 && style === 0 ? 13 : p.height);
  if (style >= 3) {
    q.font = cssFont(p, p.height);
    q.textBaseline = "middle";
    q.textAlign = "center";
    const roman = [
      "XII",
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
      "X",
      "XI",
    ];
    for (let i = 0; i < (style === 7 ? 24 : 12); i++) {
      if (style === 5 && i % 3) continue;
      const a = (i * Math.PI) / (style === 7 ? 12 : 6);
      const label =
        style === 4
          ? roman[i]
          : style === 6
            ? String(i * 5).padStart(2, "0")
            : style === 7
              ? String(i).padStart(2, "0")
              : String(i || 12);
      q.fillText(label, r * Math.sin(a), -r * Math.cos(a));
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const major = i % (n / 12) === 0,
      h = major ? len : len * 0.39,
      w = p.width * (major ? 1 : 0.64);
    q.save();
    q.translate(0, -r);
    if (style === 2) {
      q.beginPath();
      q.arc(0, w / 2, w / 2, 0, 2 * Math.PI);
      q.fill();
    } else if (style === 1) {
      const g = q.createLinearGradient(-w / 2, 0, w / 2, 0);
      ["#0b151e", "#edf4f7", "#4b5662", "#172435", "#cad0d1"].forEach((c, j) =>
        g.addColorStop(j / 4, c),
      );
      const c = q.fillStyle;
      q.fillStyle = g;
      q.fillRect(-w / 2, 0, w, h);
      q.fillStyle = c;
      q.fillRect(-w * 0.27, h * 0.09, w * 0.54, h * 0.82);
    } else q.fillRect(-w / 2, 0, w, h);
    q.restore();
    q.rotate((2 * Math.PI) / n);
  }
}

// Bake one small sprite per hand. The same pixels, axle and scale are used
// in the desktop animation and by Graphics.AffineTransform in Monkey C.
const pointers = new WeakMap();
function sprite(p, side) {
  const key = [
    side,
    p.color,
    p.variant,
    p.width,
    p.height,
    p.size,
    p.glow,
    p.depth,
    currentScreen()?.mip,
  ].join("/");
  const old = pointers.get(p);
  if (old?.key === key && old.image === p.image) return old;
  const k = side / 466,
    l = p.size,
    w = p.width,
    b = p.height;
  const edge = Math.max(p.glow, p.depth) + 4;
  const cv = document.createElement("canvas");
  const step = Math.ceil((l + edge) * k);
  cv.width = 2 * Math.ceil((Math.max(11, w * 0.72) + edge) * k);
  cv.height = step + Math.ceil((Math.max(b, 11) + edge) * k);
  const q = cv.getContext("2d");
  q.translate(cv.width / 2, step);
  q.scale(k, k);
  const ink = "#" + p.color,
    half = w / 2;
  const alloy = q.createLinearGradient(-half, 0, half, 0);
  [
    brighten(p.color, 0.48),
    "#ffffff",
    ink,
    brighten(p.color, 0.42),
    ink,
    "#ffffff",
  ].forEach((c, i) => alloy.addColorStop([0, 0.09, 0.48, 0.51, 0.89, 1][i], c));
  function needle() {
    if (p.image) {
      const im = getPic(p.image);
      if (im.naturalWidth) q.drawImage(im, -half, -l, w, l + b);
      return;
    }
    q.fillStyle = p.depth ? alloy : ink;
    const poly = (points) => {
      q.beginPath();
      for (const [x, y] of points) q.lineTo(x * w, y * l);
      q.closePath();
      q.fill();
    };
    if (p.variant === 0 || p.variant === 4) {
      poly([
        [0, -1],
        [0.46, -0.88],
        [0.5, -0.31],
        [0.29, 0],
        [-0.29, 0],
        [-0.5, -0.31],
        [-0.46, -0.88],
      ]);
      q.save();
      q.fillStyle = "#061019";
      q.fillRect(-w * 0.29, -l * 0.86, w * 0.58, l * 0.58);
      if (!p.variant) {
        q.fillStyle = ink;
        q.fillRect(-w * 0.2, -l * 0.837, w * 0.4, l * 0.54);
      }
      q.restore();
    } else if (p.variant === 1)
      poly([
        [0, -1],
        [0.5, -0.36],
        [0.18, 0],
        [-0.18, 0],
        [-0.5, -0.36],
      ]);
    else if (p.variant === 2) q.fillRect(-half, -l, w, l);
    else if (p.variant === 3) {
      q.fillStyle = ink;
      q.fillRect(-w * 0.34, -l, w * 0.68, l);
      q.beginPath();
      q.arc(0, -l * 0.8, Math.min(w * 1.5, 8), 0, 2 * Math.PI);
      q.fill();
      q.fillStyle = "#fff6d8";
      q.beginPath();
      q.arc(0, -l * 0.8, Math.min(w * 0.79, 4), 0, 2 * Math.PI);
      q.fill();
    } else
      poly([
        [0, -1],
        [0.7, -0.75],
        [0.18, -0.78],
        [0.18, 0],
        [-0.18, 0],
        [-0.18, -0.78],
        [-0.7, -0.75],
      ]);
    q.fillStyle = p.variant === 3 ? ink : q.fillStyle;
    q.fillRect(-w * 0.32, -1, w * 0.64, b + 1);
    if (p.variant === 3 && b >= 12) q.fillRect(-w, b * 0.66, 2 * w, b * 0.34);
  }
  if (p.glow) {
    q.shadowColor = ink;
    q.shadowBlur = p.glow * k;
    needle();
    q.shadowBlur = 0;
  }
  q.shadowColor = "#000e";
  q.shadowOffsetX = p.depth * 0.5 * k;
  q.shadowOffsetY = p.depth * k;
  q.shadowBlur = p.depth * k;
  needle();
  q.shadowColor = "transparent";
  const hub = Math.min(10, Math.max(4, w * 0.54)),
    disc = (r, c) => {
      q.beginPath();
      q.arc(0, 0, r, 0, 2 * Math.PI);
      q.fillStyle = c;
      q.fill();
    };
  disc(hub, "#070e14");
  disc(hub * 0.85, alloy);
  disc(hub * 0.58, "#26303b");
  disc(hub * 0.36, ink);
  const obj = { key, cv: displayColors(cv), step, image: p.image };
  pointers.set(p, obj);
  return obj;
}
function angle(p, d, night = false) {
  const u = d.getMilliseconds() / 1000,
    m = d.getMinutes(),
    s = night
      ? 0
      : d.getSeconds() +
        (p.motion === 1
          ? u
          : p.motion === 2
            ? 0.32 * Math.sin(2 * Math.PI * u) * (1 - u)
            : 0);
  return (
    ((p.rotation +
      [
        (d.getHours() % 12) * 30 + m * 0.5 + (p.motion ? s / 120 : 0),
        m * 6 + (p.motion ? s / 10 : 0),
        s * 6,
      ][p.source]) *
      Math.PI) /
    180
  );
}
function pointer(q, p, d, side) {
  q.rotate(angle(p, d));
  const { cv, step } = sprite(p, side);
  q.scale(466 / side, 466 / side);
  q.drawImage(cv, -cv.width / 2, -step);
}
function nightDial(q, d, layers = items()) {
  q.save();
  q.translate(d.getMinutes() % 2 ? 3 : -3, d.getMinutes() % 4 < 2 ? -3 : 3);
  const seen = new Set();
  for (const p of layers) {
    if (!isHand(p) || p.hidden || p.source === 2 || seen.has(p.source))
      continue;
    seen.add(p.source);
    q.save();
    q.translate(p.x, p.y);
    q.rotate(angle(p, d, true));
    q.strokeStyle = p.source ? "#899CA6" : "#B9CDD7";
    q.lineWidth = p.source ? 3 : 5;
    q.beginPath();
    q.moveTo(0, 0);
    q.lineTo(0, -p.size);
    q.stroke();
    q.restore();
  }
  q.restore();
}
let rate = 1,
  anchor = 0,
  baseTime = 0,
  lastPaint = 0,
  lastDialTime = null;
function resetClock() {
  rate = 1;
  anchor = 0;
  baseTime = 0;
}
function playTime(d) {
  return anchor ? new Date(baseTime + (performance.now() - anchor) * rate) : d;
}
function transport() {
  return (
    '<div class="transport">' +
    btn(rate ? "Ⅱ" : "▶", "motion:pause", "", rate ? "" : "chosen") +
    '<input id="scrub" aria-label="' +
    L("Preview time", "Время просмотра", "Priekšskatījuma laiks") +
    '" type="range" min="0" max="86399" value="0">' +
    '<output id="dialTime"></output>' +
    [1, 60, 720]
      .map((n) =>
        btn(
          n === 1 ? L("Now", "Сейчас", "Tagad") : n + "×",
          "motion:" + n,
          "",
          (n === 1 ? !anchor : rate === n) ? "chosen" : "",
        ),
      )
      .join("") +
    "</div>"
  );
}
function clockControls(d) {
  lastDialTime = d;
  const slider = $("#scrub"),
    label = $("#dialTime");
  if (!slider) return;
  slider.value = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  const t = d.toTimeString().slice(0, 8);
  if (label.textContent !== t) label.textContent = t;
}
function play(mode) {
  const now = playTime(new Date());
  if (mode === "1") resetClock();
  else {
    rate = mode === "pause" ? (rate ? 0 : 1) : +mode;
    anchor = performance.now();
    baseTime = +now;
  }
  render();
}
document.addEventListener("input", (e) => {
  if (e.target.id !== "scrub") return;
  const d = playTime(new Date());
  d.setHours(0, 0, +e.target.value, 0);
  rate = 0;
  anchor = performance.now();
  baseTime = +d;
  const pause = $('[data-action="motion:pause"]');
  pause.textContent = "▶";
  pause.classList.add("chosen");
  for (const el of document.querySelectorAll(
    ".transport button:not(:first-child)",
  ))
    el.classList.remove("chosen");
  repaint();
});
function animating() {
  return (
    page === "studio" &&
    !!face.pro &&
    rate !== 0 &&
    (rate > 1 ||
      (!asleep &&
        items().some(
          (p) => isHand(p) && p.source === 2 && !p.hidden && p.motion,
        )))
  );
}
function frame(t) {
  if (t - lastPaint >= 32 && animating() && !document.hidden) {
    lastPaint = t;
    paint($("#dial"), asleep, new Date());
  }
  if (page === "studio" && face.pro && animating())
    requestAnimationFrame(frame);
  else animationStarted = false;
}
let animationStarted = false;
function playback(d) {
  const stamp = playTime(d);
  clockControls(stamp);
  if (!animationStarted && animating()) {
    animationStarted = true;
    requestAnimationFrame(frame);
  }
  return stamp;
}
