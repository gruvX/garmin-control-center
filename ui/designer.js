// Free composition. Coordinates use the same normalized 466px grid as the template editor.
const designer = (() => {
  const L = tr,
    kinds = [
      "time",
      "date",
      "value",
      "ring",
      "chart",
      "text",
      "icon",
      "panel",
      "ticks",
      "hand",
      "metal",
    ];
  const labels = () => [
    L("Time", "Время", "Laiks"),
    L("Date", "Дата", "Datums"),
    L("Metric", "Данные", "Dati"),
    L("Ring", "Кольцо", "Gredzens"),
    L("Graph", "График", "Grafiks"),
    L("Text", "Текст", "Teksts"),
    L("Icon", "Иконка", "Ikona"),
    L("Panel", "Панель", "Panelis"),
    L("Scale", "Шкала", "Skala"),
    L("Hand", "Стрелка", "Rādītājs"),
    L("Dial", "Диск", "Disks"),
  ];
  const keys = [
    "studio",
    "date",
    "number",
    "orbit",
    "trend",
    "text",
    "heart",
    "panel",
    "ticks",
    "hand",
    "metal",
  ];
  const path = {
    number: "M9 3 6 21M18 3l-3 18M3 9h18M2 15h18",
    orbit: "M12 3a9 9 0 1 1-9 9M12 7a5 5 0 1 1-5 5M3 8V4h4",
    trend: "M3 4v16h18M5 14l5-6 4 5 6-9",
    heart: "M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z",
    panel: "M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3",
    hand: "M12 2l3 5-2 10h-2L9 7zM12 17v5M6 4a10 10 0 1 0 12 0",
    metal: "M12 2a10 10 0 1 0 .1 0M12 5a7 7 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0",
    ticks: "M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3",
    up: "M6 14l6-6 6 6",
    down: "M6 10l6 6 6-6",
    trash: "M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7",
    locked: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    unlock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0",
    pace: "M4 12l8-8 8 8M4 20l8-8 8 8",
    bolt: "M14 1 4 14h7l-1 9L21 9h-8Z",
    summit: "m1 19 8-14 5 9 3-5 6 10Z",
    sun: "M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2m-16 0 2-2M18 6l2-2",
    flag: "M5 22V2l14 5-14 6",
  };
  Object.assign(icons, path);
  const builtins = ["heart", "bolt", "pace", "summit", "sun", "flag"];
  const fonts = ["Segoe UI", "Bahnschrift", "Consolas", "Georgia"];
  const digit = (p) => ["time", "date", "value"].includes(p.kind);
  const live = (p) =>
    digit(p) || p.kind === "ring" || p.kind === "chart" || p.kind === "hand";
  const isLayer = () => !!face.pro;
  const items = () => face.pro.layers;
  let selected = -1,
    grab = null,
    editing = null,
    activeFont = "",
    loading = "",
    fontName = "",
    fontSeq = 0;
  const images = new Map(),
    sheets = new Map();
  const base = (kind, x, y, size, color, more = {}) => ({
    kind,
    x,
    y,
    size,
    color,
    height: 52,
    width: kind === "ring" ? 9 : 3,
    glow: 0,
    depth: 0,
    font: 0,
    source: 0,
    variant: 0,
    rotation: 0,
    text: "",
    image: "",
    locked: false,
    hidden: false,
    ...more,
  });
  /*MOVEMENT*/
  const create = (blank = false) => {
    const d = preset(4);
    d.name = blank ? "Untitled" : "Ion";
    d.aod = 1;
    d.seconds = 2;
    d.color = "7EFFE3";
    d.art.paper = blank ? "000000" : "070C16";
    d.art.fade = 0;
    d.pro = { font_name: "", font_data: "", layers: [] };
    if (!blank) {
      const mint = "64FFD7",
        purple = "AA92FF",
        white = "EDF8FF",
        red = "FF6987";
      d.pro.layers = [
        base("ticks", 233, 233, 396, "58738B", { width: 2 }),
        base("panel", 233, 219, 342, "0A1827", {
          height: 121,
          depth: 6,
          glow: 5,
        }),
        base("text", 233, 76, 15, mint, {
          text: "I O N   /   0 1",
          font: 2,
          glow: 5,
        }),
        base("icon", 109, 131, 19, red, { glow: 8 }),
        base("icon", 297, 131, 20, mint, { variant: 1, glow: 6 }),
        base("icon", 170, 360, 21, purple, { variant: 2, glow: 6 }),
        base("ring", 233, 233, 438, mint, {
          width: 9,
          source: 0,
          glow: 10,
          depth: 2,
        }),
        base("ring", 233, 233, 417, purple, { width: 5, source: 1, glow: 6 }),
        base("date", 233, 106, 22, white, { font: 2 }),
        base("time", 233, 216, 105, white, { font: 1, glow: 15, depth: 4 }),
        base("value", 147, 132, 22, white, { font: 2 }),
        base("value", 329, 132, 22, white, { font: 2, source: 2 }),
        base("chart", 233, 312, 219, red, { height: 41, width: 3, glow: 8 }),
        base("value", 241, 362, 26, purple, { font: 2, source: 1, glow: 6 }),
      ];
    }
    return d;
  };
  const setIndex = (i) => {
    selected = i;
    grab = null;
    editing = null;
  };
  const chosen = () => face.pro?.layers[selected];
  function notifyLimit() {
    toast(
      L(
        "Limit reached. Use up to 32 layers, 12 live and 6 numeric.",
        "Лимит проекта — 32 слоя, из них до 12 живых и 6 числовых.",
        "Līdz 32 slāņiem, 12 dinamiskiem un 6 skaitļu slāņiem.",
      ),
    );
  }
  function add(p) {
    const arr = items();
    if (
      arr.length >= 32 ||
      (live(p) && arr.filter(live).length >= 12) ||
      (digit(p) && arr.filter(digit).length >= 6)
    )
      return notifyLimit();
    if (
      p.image &&
      p.image.length + arr.reduce((s, n) => s + n.image.length, 0) > 2500000
    )
      return assetError();
    historyStep();
    if (p.kind === "metal") {
      arr.unshift(p);
      setIndex(0);
    } else {
      arr.push(p);
      setIndex(arr.length - 1);
    }
    studioTab = 1;
    asleep = false;
    markEdit();
    $(".inspector").scrollTop = 0;
  }
  function newItem(k) {
    if (k === "hand") {
      const i =
        [0, 1, 2].find(
          (i) => !items().some((p) => isHand(p) && p.source === i && !p.hidden),
        ) ?? 2;
      return add(hand(i, i === 2 ? 3 : 0));
    }
    if (k === "metal")
      return add(
        base("metal", 233, 233, 454, "163A55", { width: 20, depth: 5 }),
      );
    if (k === "ticks")
      return add(
        base("ticks", 233, 233, 438, "CADDE8", { height: 16, width: 3 }),
      );
    const n = kinds.indexOf(k);
    if (n < 0) return;
    const p = base(
      k,
      233,
      [218, 127, 336, 233, 303, 85, 157, 227, 233][n],
      [92, 26, 34, 420, 236, 21, 42, 270, 391][n],
      [
        "F1FCFF",
        "EBF1FA",
        "80FFDD",
        "62FFD8",
        "FF6786",
        "B9A5FF",
        "FF7389",
        "152339",
        "678395",
      ][n],
    );
    if (k === "text") p.text = L("My watch", "Мои часы", "Mans pulkstenis");
    if (k === "panel") {
      p.height = 120;
      p.depth = 5;
    }
    if (k === "time") p.font = 1;
    if (["time", "ring", "chart", "icon"].includes(k)) p.glow = 8;
    add(p);
  }
  function getPic(data) {
    if (!images.has(data)) {
      const im = new Image();
      im.onload = () => {
        underlay = null;
        repaint();
      };
      im.onerror = assetError;
      im.src = "data:image/png;base64," + data;
      if (images.size > 40) images.clear();
      images.set(data, im);
    }
    return images.get(data);
  }
  function assetError() {
    toast(
      L(
        "Cannot open this asset. Check type and size.",
        "Не удалось загрузить. Проверь формат и размер.",
        "Pārbaudi faila tipu un lielumu.",
      ),
    );
  }
  async function applyFont(data) {
    if (!data || data === activeFont || data === loading) return;
    const family = "WQUser" + ++fontSeq;
    loading = data;
    try {
      const f = new FontFace(
        family,
        Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
      );
      await f.load();
      if (loading !== data) return;
      document.fonts.add(f);
      fontName = family;
      activeFont = data;
      sheets.clear();
      underlay = null;
    } finally {
      if (loading === data) loading = "";
    }
  }
  function assets() {
    const pro = face.pro;
    if (!pro) return true;
    let ok = true;
    if (
      pro.layers.some((p) => !p.hidden && p.font === 4) &&
      pro.font_data !== activeFont
    ) {
      if (loading !== pro.font_data)
        applyFont(pro.font_data)
          .then(() => repaint())
          .catch(assetError);
      ok = false;
    }
    for (const p of pro.layers)
      if (p.image && !p.hidden && !getPic(p.image).naturalWidth) ok = false;
    return ok;
  }
  async function loadAsset(file, type) {
    if (!file) return;
    const owner = face,
      p = chosen();
    if (!p) return;
    try {
      if (type === "typeFile") {
        if (file.size > 3000000 || !/\.(otf|ttf|woff2?)$/i.test(file.name))
          throw Error();
        const bytes = new Uint8Array(await file.arrayBuffer());
        let str = "";
        for (let n = 0; n < bytes.length; n += 8192)
          str += String.fromCharCode(...bytes.subarray(n, n + 8192));
        const data = btoa(str);
        await applyFont(data);
        if (owner !== face || p !== chosen() || activeFont !== data || request)
          return;
        historyStep();
        face.pro.font_data = data;
        face.pro.font_name = file.name.slice(0, 86);
        p.font = 4;
      } else {
        if (file.size > 8000000 || !/\.(svg|png|jpe?g|webp)$/i.test(file.name))
          throw Error();
        const url = await new Promise((ok, no) => {
          const reader = new FileReader();
          reader.onload = () => ok(reader.result);
          reader.onerror = no;
          reader.readAsDataURL(file);
        });
        const im = new Image();
        im.src = url;
        await im.decode();
        const cv = document.createElement("canvas");
        cv.width = cv.height = 288;
        const k = 288 / Math.max(im.naturalWidth, im.naturalHeight);
        if (isHand(p)) {
          cv.width = Math.max(1, Math.round(im.naturalWidth * k));
          cv.height = Math.max(1, Math.round(im.naturalHeight * k));
        }
        const q = cv.getContext("2d");
        q.translate(cv.width / 2, cv.height / 2);
        q.scale(k, k);
        q.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
        const image = cv.toDataURL().split(",")[1];
        if (
          items().reduce(
            (s, n) => s + (n === p ? 0 : n.image.length),
            image.length,
          ) > 2500000
        )
          throw Error();
        if (owner !== face || p !== chosen() || request) return;
        historyStep();
        p.image = image;
      }
      markEdit();
    } catch {
      assetError();
    }
  }
  const family = (p) => (p.font === 4 ? fontName : fonts[p.font]);
  const cssFont = (p, size) =>
    (p.font === 4 ? "400" : p.font === 1 ? "600" : "650") +
    " " +
    size +
    "px '" +
    family(p) +
    "',sans-serif";
  function brighten(hex, n) {
    return (
      "#" +
      hex
        .match(/../g)
        .map((s) =>
          Math.round(clip(parseInt(s, 16) * n, 0, 255))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  }
  function fx(q, p, draw, mult = 1) {
    const c = "#" + p.color;
    q.save();
    q.lineJoin = q.lineCap = "round";
    const ink = (color) => {
      q.fillStyle = color;
      q.strokeStyle = color;
      draw(color);
    };
    if (p.glow) {
      q.shadowColor = c;
      q.shadowBlur = p.glow * mult;
      ink(c);
      q.shadowBlur = 0;
    }
    if (p.depth) {
      q.save();
      q.translate(0, p.depth);
      ink(brighten(p.color, 0.28));
      q.restore();
      q.save();
      q.translate(0, -1);
      ink(brighten(p.color, 1.52));
      q.restore();
    }
    ink(c);
    q.restore();
  }
  function backdrop(q, p) {
    q.save();
    q.translate(p.x, p.y);
    q.rotate((p.rotation * Math.PI) / 180);
    const s = p.size,
      k = q.getTransform().a,
      ratio = Math.hypot(k, q.getTransform().b);
    q.lineWidth = p.width;
    function shape() {
      if (p.kind === "panel") {
        q.beginPath();
        q.roundRect(
          -s / 2,
          -p.height / 2,
          s,
          p.height,
          Math.min(p.width * 4, p.height / 2, s / 2),
        );
        q.fill();
      } else if (p.kind === "text") {
        q.textBaseline = "middle";
        q.textAlign = "center";
        q.font = cssFont(p, s);
        q.fillText(p.text, 0, 0, 454);
      } else if (p.kind === "icon") {
        if (p.image) {
          const pic = getPic(p.image);
          if (pic.naturalWidth) q.drawImage(pic, -s / 2, -s / 2, s, s);
        } else {
          q.save();
          q.scale(s / 24, s / 24);
          q.translate(-12, -12);
          q.lineWidth = 2;
          const v = new Path2D(path[builtins[p.variant]]);
          if (p.variant < 2) q.fill(v);
          else q.stroke(v);
          q.restore();
        }
      } else if (p.kind === "ticks") graduations(q, p);
    }
    if (p.kind === "metal") {
      metal(q, p);
      q.restore();
      return;
    }
    fx(q, p, shape, ratio);
    if (p.kind === "panel" && p.depth) {
      q.strokeStyle = "#ffffff30";
      q.lineWidth = 1;
      q.stroke();
    }
    q.restore();
  }
  function background(f, size, preview = false) {
    const cv = plate(f, size),
      q = cv.getContext("2d");
    for (const p of f.pro.layers) if (!live(p) && !p.hidden) backdrop(q, p);
    return preview ? cv : displayColors(cv);
  }
  const chars = "0123456789:.-/% ";
  function sheet(p, side) {
    const key = [
      p.color,
      p.font,
      fontName,
      p.depth,
      p.glow,
      p.size,
      side,
      currentScreen()?.mip,
    ].join("-");
    if (sheets.has(key)) return sheets.get(key);
    const cv = document.createElement("canvas"),
      q = cv.getContext("2d"),
      scale = side / 466;
    const step = Math.ceil(p.size * 0.62 * scale),
      pad = Math.ceil((p.glow * 0.72 + p.depth + 2) * scale);
    const w = Math.min(256, step + pad * 2),
      h = Math.min(256, Math.ceil(p.size * scale) + pad * 2);
    cv.width = 4 * w;
    cv.height = 4 * h;
    for (let i = 0; i < 15; i++) {
      const x = (i % 4) * w,
        y = Math.floor(i / 4) * h;
      q.save();
      q.beginPath();
      q.rect(x, y, w, h);
      q.clip();
      q.translate(x + w / 2, y + h / 2);
      q.scale(scale, scale);
      q.font = cssFont(p, p.size);
      q.textAlign = "center";
      q.textBaseline = "alphabetic";
      const measure = q.measureText("0");
      const rise =
        (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) /
        2;
      fx(q, p, () => q.fillText(chars[i], 0, rise, p.size * 0.59), scale);
      q.restore();
    }
    const obj = { cv: displayColors(cv), w, h, step };
    if (sheets.size >= 14) sheets.clear();
    sheets.set(key, obj);
    return obj;
  }
  function value(p, d, design = face) {
    const pair = (v) => String(v).padStart(2, "0");
    const h = d.getHours(),
      dd = pair(d.getDate()),
      mm = pair(d.getMonth() + 1);
    if (p.kind === "date")
      return design.day_first ? dd + "/" + mm : mm + "/" + dd;
    if (p.kind === "time")
      return (
        pair(design.hour12 ? h % 12 || 12 : h) +
        ":" +
        pair(d.getMinutes()) +
        (p.variant ? ":" + pair(d.getSeconds()) : "")
      );
    return ["74", "8420", "86", "1780", "6.4", "12", "3", "84"][p.source];
  }
  function metric(p, d) {
    return (
      [
        0.74,
        0.86,
        d.getSeconds() / 60,
        d.getMinutes() / 60,
        ((d.getHours() % 12) + d.getMinutes() / 60) / 12,
      ][p.source] || 0
    );
  }
  const samples = [
    61, 63, 59, 61, 68, 64, 69, 66, 72, 86, 67, 62, 70, 66, 75, 78, 73, 71, 80,
    74, 68, 72, 79, 74,
  ];
  function drawLive(q, p, now, side, design = face) {
    q.save();
    q.translate(p.x, p.y);
    if (isHand(p)) pointer(q, p, now, side);
    else if (digit(p)) {
      const { cv, w, h, step } = sheet(p, side),
        s = value(p, now, design);
      q.scale(466 / side, 466 / side);
      for (let i = 0; i < s.length; i++) {
        const n = chars.indexOf(s[i]);
        q.drawImage(
          cv,
          (n % 4) * w,
          Math.floor(n / 4) * h,
          w,
          h,
          (i - (s.length - 1) / 2) * step - w / 2,
          -h / 2,
          w,
          h,
        );
      }
    } else {
      q.lineWidth = p.width;
      const part = metric(p, now),
        start = p.variant === 1 ? Math.PI * 0.75 : -Math.PI / 2,
        span = p.variant === 1 ? 1.5 * Math.PI : 2 * Math.PI;
      if (p.kind === "ring") {
        q.beginPath();
        q.arc(0, 0, p.size / 2, start, start + span);
        q.strokeStyle = brighten(p.color, 0.18);
        q.stroke();
      }
      fx(
        q,
        p,
        () => {
          q.beginPath();
          if (p.kind === "ring") {
            if (!part) return;
            q.arc(0, 0, p.size / 2, start, start + span * part);
          } else
            samples.forEach((v, i) => {
              const x = p.size * (i / 23 - 0.5),
                y = p.height * (0.5 - (v - 55) / 35);
              if (p.variant) q.moveTo(x, p.height / 2);
              q.lineTo(x, y);
            });
          q.stroke();
        },
        q.canvas.width / 466,
      );
    }
    q.restore();
  }

  function rect(p) {
    const s = p.size;
    let w = s,
      h = s;
    if (digit(p)) {
      w =
        (p.kind === "value"
          ? value(p, new Date()).length
          : p.kind === "time" && p.variant
            ? 8
            : 5) *
        s *
        0.62;
      h = s * 0.9;
    }
    if (["chart", "panel"].includes(p.kind)) h = p.height;
    if (p.kind === "text") {
      const q = $("#dial")?.getContext("2d");
      if (q) {
        q.font = cssFont(p, s);
        w = Math.min(454, q.measureText(p.text).width + 8);
      }
    }
    return [p.x - w / 2, p.y - h / 2, w, h];
  }
  // Independent previews share the editor renderer without changing the open project.
  const plates = new WeakMap();
  function digitalSleep(cv, design, d) {
    const p = design.pro.layers.find((p) => p.kind === "time" && !p.hidden);
    if (p && design.aod !== 2) {
      const z = clip(p.size / 150, 0.36, 0.85),
        tx = clip(p.x, 176 * z, 466 - 176 * z),
        ty = clip(p.y, 68 * z, 466 - 68 * z);
      const tmp = preset(4);
      tmp.hour12 = design.hour12;
      tmp.art.scale = z * 100;
      tmp.art.x[0] = tx;
      tmp.art.y[0] = ty;
      tmp.tint = false;
      tmp.aod = 1;
      paintFace(cv, tmp, true, d);
    }
    return;
  }
  function preview(cv, design, night, d) {
    if (!design.pro) return paintFace(cv, design, night, d);
    const q = cv.getContext("2d"),
      scale = cv.width / 466;
    q.setTransform(scale, 0, 0, scale, 0, 0);
    q.fillStyle = "#000";
    q.fillRect(0, 0, 466, 466);
    if (night) {
      if (design.pro.layers.some(isHand))
        return nightDial(q, d, design.pro.layers);
      return digitalSleep(cv, design, d);
    }
    if (!plates.has(design)) plates.set(design, background(design, 466, true));
    q.drawImage(plates.get(design), 0, 0);
    for (const p of design.pro.layers)
      if (live(p) && !p.hidden) drawLive(q, p, d, 466, design);
  }
  function paint(cv, night, d) {
    if (!cv) return;
    d = playback(d);
    const q = cv.getContext("2d"),
      side = editorTarget(),
      ratio = cv.width / 466;
    q.setTransform(ratio, 0, 0, ratio, 0, 0);
    q.fillStyle = "#000";
    q.fillRect(0, 0, 466, 466);
    if (night) {
      const hint = cv.id === "dial" ? $(".studioHint") : null;
      if (hint) {
        hint.classList.remove("warn");
        hint.textContent =
          face.aod === 2
            ? L("Display off", "Экран выключен", "Izslēgts")
            : hasHands()
              ? L(
                  "Always On · hours and minutes",
                  "Always On · часы и минуты",
                  "Always On · stundas un minūtes",
                )
              : L(
                  "Always On · simplified time only",
                  "Always On · только контуры времени",
                  "Always On · tikai laika kontūras",
                );
      }
      if (hasHands() && face.aod !== 2) return nightDial(q, d);
      return digitalSleep(cv, face, d);
    }
    if (!assets()) return;
    if (!underlay) underlay = background(face, side);
    q.drawImage(underlay, 0, 0, 466, 466);
    for (const p of items()) if (live(p) && !p.hidden) drawLive(q, p, d, side);
    q.save();
    if (cv.id !== "dial") {
      q.restore();
      return;
    }
    if (showGrid || grab) {
      q.setLineDash([6, 5]);
      q.strokeStyle = "#ffffff55";
      q.lineWidth = 1;
      for (let a of [116, 233, 350]) {
        q.beginPath();
        q.moveTo(0, a);
        q.lineTo(466, a);
        q.moveTo(a, 0);
        q.lineTo(a, 466);
        q.stroke();
      }
      q.setLineDash([]);
    }
    const p = chosen();
    if (p && !p.hidden && studioTab === 1) {
      if (isHand(p)) {
        q.translate(p.x, p.y);
        q.rotate(angle(p, d));
        q.strokeStyle = p.locked ? "#858585" : "#bcff82";
        q.lineWidth = 1.2;
        q.setLineDash([4, 3]);
        q.strokeRect(
          -p.width / 2 - 4,
          -p.size - 4,
          p.width + 8,
          p.size + p.height + 8,
        );
        q.fillStyle = q.strokeStyle;
        if (!p.locked) q.fillRect(-4, -p.size - 8, 8, 8);
      } else {
        const [x, y, w, h] = rect(p);
        q.strokeStyle = p.locked ? "#9da7b5" : "#bcff82";
        q.lineWidth = 1.5;
        q.strokeRect(x - 4, y - 4, w + 8, h + 8);
        if (!p.locked) {
          q.fillStyle = "#bcff82";
          for (const u of [x - 4, x + w + 4])
            for (const v of [y - 4, y + h + 4]) q.fillRect(u - 3, v - 3, 6, 6);
        }
      }
    }
    q.restore();
    const hint = $(".studioHint");
    if (hint) {
      const noClock = !hasTime();
      const cut = items().some((p) => {
        if (p.hidden) return false;
        const [, , w, h] = rect(p);
        if (isHand(p))
          return (
            Math.hypot(p.x - 233, p.y - 233) + Math.max(p.size, p.height) > 233
          );
        if (p.kind === "metal")
          return Math.hypot(p.x - 233, p.y - 233) + p.size / 2 > 233;
        if (["ring", "ticks"].includes(p.kind))
          return (
            Math.hypot(p.x - 233, p.y - 233) + p.size / 2 + p.width / 2 > 233
          );
        const a = (p.rotation * Math.PI) / 180,
          dx = p.x - 233,
          dy = p.y - 233;
        return (
          Math.hypot(
            Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) + w / 2,
            Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) + h / 2,
          ) > 233
        );
      });
      hint.classList.toggle("warn", (noClock && items().length > 0) || cut);
      if (cut && !noClock) {
        hint.textContent = L(
          "A layer may extend past the edge",
          "Слой может выйти за край экрана",
          "Slānis var pārsniegt ekrāna malu",
        );
        return;
      }
      hint.textContent =
        !noClock && anchor
          ? L(
              "Preview · sample data",
              "Просмотр · примеры данных",
              "Priekšskatījums · parauga dati",
            )
          : noClock
            ? L(
                "Add time or both hour and minute hands",
                "Добавь время или часовую и минутную стрелки",
                "Pievieno laiku vai stundu un minūšu rādītājus",
              )
            : L(
                "Local time · sample data",
                "Местное время · примеры данных",
                "Vietējais laiks · parauga dati",
              );
    }
  }
  const title = (p) =>
    isHand(p)
      ? handNames()[p.source]
      : p.kind === "text"
        ? p.text || labels()[5]
        : p.kind === "value"
          ? metricNames()[p.source]
          : p.kind === "ring"
            ? sources()[p.source]
            : p.kind === "chart"
              ? L("Heart rate", "Пульс", "Pulss")
              : labels()[kinds.indexOf(p.kind)];
  const sources = () => [
    metricNames()[7],
    metricNames()[2],
    L("Seconds", "Секунды", "Sekundes"),
    L("Minutes", "Минуты", "Minūtes"),
    L("Hours", "Часы", "Stundas"),
  ];
  function list(ib) {
    let out = '<div class="pieceList">';
    for (const group of [true, false]) {
      const layers = items()
        .map((p, i) => [p, i])
        .filter(([p]) => live(p) === group)
        .reverse();
      out +=
        '<div class="group">' +
        (group
          ? L("Live", "Динамические", "Dinamiski")
          : L("Artwork", "Оформление", "Noformējums")) +
        "<span>" +
        layers.length +
        "</span></div>";
      for (const [p, i] of layers) {
        const name = esc(title(p));
        out +=
          '<div class="layerRow ' +
          (selected === i && studioTab === 1 ? "selected" : "") +
          (p.hidden ? " ghost" : "") +
          '"><button data-action="choose:' +
          i +
          '" title="' +
          name +
          '"><span style="color:#' +
          p.color +
          '">' +
          icon(keys[kinds.indexOf(p.kind)]) +
          "</span><span>" +
          name +
          "</span></button>" +
          ib(
            "freeze:" + i,
            p.locked ? "locked" : "unlock",
            L("Lock", "Закрепить", "Bloķēt"),
            p.locked,
          ) +
          ib(
            "view:" + i,
            p.hidden ? "hidden" : "eye",
            L("Show / hide", "Видимость", "Redzamība"),
          ) +
          "</div>";
      }
    }
    return (
      out +
      "</div>" +
      btn(
        L("Background", "Фон", "Fons"),
        "editTab:0",
        "photo",
        "backPlate" + (studioTab === 0 ? " chosen" : ""),
      )
    );
  }
  const choices = () =>
    '<div class="startButtons">' +
    btn(L("Blank", "С нуля", "Tukšs"), "blankFace", "plus") +
    btn("Ion", "ionFace", "orbit") +
    btn(L("Analog", "Стрелки", "Analogs"), "analogFace", "hand") +
    btn(L("Hybrid", "Гибрид", "Hibrīds"), "hybridFace", "studio") +
    btn(L("Gallery", "Шаблоны", "Veidnes"), "templates", "overview") +
    "</div>";
  function toolbar() {
    return (
      '<div class="addStrip">' +
      [9, 8, 10, 0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => btn(labels()[i], "insert:" + kinds[i], keys[i]))
        .join("") +
      "</div>"
    );
  }
  function inspector(ib) {
    const p = chosen();
    if (!p)
      return (
        '<div class="emptyPro">' +
        icon("layers") +
        "<h3>" +
        L("Build in layers", "Создавай по слоям", "Veido slāņos") +
        "</h3><p>" +
        L(
          "Add an element below or select it directly on the dial. Drag to move, use the wheel to resize.",
          "Добавь элемент снизу или выбери его прямо на циферблате. Перетаскивай мышью, меняй размер колёсиком.",
          "Pievieno elementu vai atlasi to ciparnīcā. Velc, lai pārvietotu, un ritini, lai mainītu izmēru.",
        ) +
        "</p></div>"
      );
    const row = (s, v) =>
      '<label class="srow"><span>' + s + "</span>" + v + "</label>";
    const select = (k, s, v, n = p[k]) =>
      row(
        s,
        selectBox(
          'data-part="' + k + '"',
          v,
          v.map((_, i) => i),
          n,
        ),
      );
    const range = (key, s, min, max) =>
      '<label class="rail"><span>' +
      s +
      '</span><output id="part-' +
      key +
      '">' +
      p[key] +
      '</output><input data-part="' +
      key +
      '" min="' +
      min +
      '" max="' +
      max +
      '" type="range" value="' +
      p[key] +
      '"></label>';
    const label = labels()[kinds.indexOf(p.kind)];
    const head =
      '<div class="partHead"><h3>' +
      label +
      "</h3>" +
      ib("raise", "up", L("Bring forward", "Выше", "Uz augšu")) +
      ib("lower", "down", L("Send backward", "Ниже", "Uz leju")) +
      ib("duplicate", "copy", L("Duplicate", "Копия", "Kopija")) +
      ib(
        "dropPiece",
        "trash",
        L("Delete", "Удалить", "Dzēst"),
        false,
        p.locked,
      ) +
      "</div>";
    if (p.locked)
      return (
        head +
        btn(
          L("Unlock", "Разблокировать", "Atbloķēt"),
          "freeze:" + selected,
          "unlock",
        )
      );
    let f =
      '<div class="coordinates">' +
      ["x", "y"]
        .map(
          (key) =>
            "<label>" +
            key.toUpperCase() +
            '<input type="number" min="0" max="466" data-part="' +
            key +
            '" value="' +
            p[key] +
            '"></label>',
        )
        .join("") +
      ib("snapCenter", "align", L("Center X", "По центру X", "Centrēt X")) +
      "</div>";
    if (p.kind === "time")
      f +=
        select("variant", L("Display", "Показать", "Rādīt"), [
          "HH:MM",
          "HH:MM:SS",
        ]) +
        select(
          "hour12",
          L("Format", "Формат", "Formāts"),
          ["24 h", "12 h"],
          Number(face.hour12),
        );
    if (p.kind === "date")
      f += select(
        "day_first",
        L("Order", "Порядок", "Secība"),
        ["MM/DD", "DD/MM"],
        Number(face.day_first),
      );
    if (p.kind === "value")
      f += select("source", L("Source", "Источник", "Avots"), metricNames());
    if (p.kind === "text")
      f +=
        '<input class="partText" maxlength="64" data-part="text" value="' +
        esc(p.text) +
        '">';
    if (p.kind === "icon") {
      f +=
        '<div class="glyphPicker">' +
        builtins
          .map((k, i) => ib("glyph:" + i, k, k, !p.image && i === p.variant))
          .join("") +
        "</div>" +
        btn(
          L("Import icon", "Своя иконка", "Ielādēt ikonu"),
          "loadIcon",
          "upload",
          "photoBtn",
        ) +
        "<p>SVG · PNG · JPG · WebP ≤ 8 MB</p>";
    }
    if (p.kind === "ring")
      f +=
        select("source", L("Source", "Источник", "Avots"), sources()) +
        select("variant", L("Arc", "Дуга", "Loks"), ["360°", "270°"]);
    if (p.kind === "chart")
      f +=
        select("variant", L("Style", "Вид", "Stils"), [
          L("Line", "Линия", "Līnija"),
          L("Bars", "Столбцы", "Stabiņi"),
        ]) +
        "<p>" +
        L(
          "Last 24 heart rate samples. Missing history displays a dash.",
          "Последние 24 замера пульса. Если данных нет, на часах появится прочерк.",
          "Pēdējie 24 pulsa mērījumi. Ja datu nav, parādās svītra.",
        ) +
        "</p>";
    if (isHand(p)) {
      f +=
        select("source", L("Role", "Назначение", "Loma"), handNames()) +
        select(
          "motion",
          L("Motion", "Ход", "Kustība"),
          [
            L("Tick", "Шаг", "Solis"),
            L("Sweep", "Плавный", "Plūstoša"),
            ...(p.source === 2 ? [L("Recoil", "Отскок", "Atsitiens")] : []),
          ],
          p.motion || 0,
        );
      if (!p.image)
        f += select("variant", L("Shape", "Форма", "Forma"), [
          L("Lume", "Люминофор", "Luminofors"),
          L("Dauphine", "Дофин", "Dauphine"),
          L("Baton", "Батон", "Stienis"),
          L("Lollipop", "Метка", "Punkts"),
          L("Open", "Скелетон", "Skelets"),
          L("Arrow", "Копьё", "Bulta"),
        ]);
      f +=
        btn(
          p.image
            ? L("Replace hand", "Заменить стрелку", "Aizstāt rādītāju")
            : L("Import hand", "Своя стрелка", "Ielādēt rādītāju"),
          "loadIcon",
          "upload",
          "photoBtn",
        ) +
        (p.image
          ? btn(
              L("Use shape", "Вернуть форму", "Lietot formu"),
              "glyph:" + p.variant,
              "hand",
            )
          : "") +
        "<p>" +
        L(
          "PNG or SVG · tip up. Tail length sets the pivot. Extra frames only while awake.",
          "PNG или SVG остриём вверх. Длина хвоста задаёт ось. Анимация работает в активном режиме.",
          "PNG vai SVG ar galu uz augšu. Aste nosaka asi. Animācija tikai aktīvā režīmā.",
        ) +
        "</p>";
      f += range("height", L("Tail", "Хвост", "Aste"), 0, 100);
    }
    if (p.kind === "metal")
      f += select("variant", L("Finish", "Фактура", "Apdare"), [
        L("Sunburst", "Солнечные лучи", "Saules stari"),
        L("Grooves", "Бороздки", "Rievas"),
        L("Satin", "Сатин", "Satīns"),
      ]);
    if (p.kind === "ticks") {
      f += select("source", L("Scale", "Разметка", "Skala"), [
        L("Ticks", "Риски", "Iedaļas"),
        L("Applied", "Накладные", "Indeksi"),
        L("Dots", "Точки", "Punkti"),
        "1 – 12",
        "I – XII",
        "3 · 6 · 9 · 12",
        "00 – 55",
        "00 – 23",
      ]);
      if (p.source < 3)
        f += select("variant", L("Marks", "Деления", "Iedaļas"), [
          "60",
          "12",
          "120",
          "24",
          "36",
          "72",
        ]);
      if (p.source !== 2)
        f += range(
          "height",
          p.source < 3
            ? L("Length", "Длина", "Garums")
            : L("Font size", "Кегль", "Burtu izmērs"),
          4,
          p.source === 0 ? 50 : 60,
        );
    }
    if (
      digit(p) ||
      p.kind === "text" ||
      (p.kind === "ticks" && p.source >= 3)
    ) {
      f += select("font", L("Typeface", "Шрифт", "Fonts"), [
        ...fonts,
        ...(face.pro.font_data ? [face.pro.font_name] : []),
      ]);
      f +=
        btn(
          face.pro.font_data
            ? L(
                "Replace project font",
                "Заменить шрифт проекта",
                "Aizstāt fontu",
              )
            : L("Import font", "Свой шрифт", "Ielādēt fontu"),
          "loadFont",
          "upload",
          "photoBtn",
        ) + "<p>TTF · OTF · WOFF · WOFF2 ≤ 3 MB</p>";
    }
    f += range(
      "size",
      isHand(p)
        ? L("Length", "Длина", "Garums")
        : L("Size", "Размер", "Izmērs"),
      10,
      maxSize(p),
    );
    if (["panel", "chart"].includes(p.kind))
      f += range("height", L("Height", "Высота", "Augstums"), 6, 360);
    if (
      ["chart", "ring", "panel", "ticks", "metal", "hand"].includes(p.kind) &&
      !(p.kind === "ticks" && p.source >= 3)
    )
      f += range(
        "width",
        p.kind === "panel"
          ? L("Radius", "Скругление", "Rādiuss")
          : L("Stroke", "Толщина", "Biezums"),
        1,
        isHand(p) || p.kind === "metal" ? 36 : 24,
      );
    if (!live(p) || isHand(p))
      f += range("rotation", L("Angle", "Угол", "Leņķis"), -180, 180);
    f +=
      '<div class="swatches">' +
      ["EBF7FF", "65FFDB", "98FF67", "FFBD60", "FF6786", "B098FF", "49B8FF"]
        .map(
          (c) =>
            '<button data-action="hue:' +
            c +
            '" aria-label="#' +
            c +
            '" style="--sw:#' +
            c +
            '" class="' +
            (p.color === c ? "picked" : "") +
            '"></button>',
        )
        .join("") +
      '<label title="RGB"><input type="color" data-part="color" value="#' +
      p.color +
      '"></label></div>';
    f +=
      "<h3>" +
      L("Light & depth", "Свет и объём", "Gaisma un dziļums") +
      "</h3>" +
      range("glow", L("Glow", "Свечение", "Mirdzums"), 0, 24) +
      range("depth", L("Depth", "Объём", "Dziļums"), 0, 12);
    return head + f;
  }
  function maxSize(p) {
    if (isHand(p)) return 230;
    if (p.kind === "metal") return 466;
    return digit(p)
      ? p.kind === "time"
        ? 142
        : 100
      : p.kind === "text"
        ? 128
        : 454;
  }
  function focus(i) {
    setIndex(i);
    studioTab = i === -1 ? 0 : 1;
    asleep = false;
    render();
    $(".inspector").scrollTop = 0;
  }
  function action(k, v) {
    if (k === "motion") {
      play(v);
      return true;
    }
    if (
      [
        "blankFace",
        "ionFace",
        "analogFace",
        "hybridFace",
        "templates",
      ].includes(k)
    ) {
      if (studioDirty && !confirm(t("lose"))) return true;
      const device = face.device;
      face =
        k === "analogFace" || k === "hybridFace"
          ? example(k === "hybridFace")
          : k === "templates"
            ? preset()
            : create(k === "blankFace");
      face.device = device;
      startEdit();
      studioDirty = false;
      studioBuilt = false;
      studioMessage = "";
      render();
      return true;
    }
    if (!face.pro) return false;
    if (k === "choose") {
      focus(+v);
      return true;
    }
    if (k === "insert") {
      newItem(v);
      return true;
    }
    if (k === "loadFont" || k === "loadIcon") {
      $(k === "loadFont" ? "#typeFile" : "#iconFile").click();
      return true;
    }
    const p = chosen();
    if (k === "duplicate" && p) {
      add({
        ...p,
        locked: false,
        hidden: false,
        x: clip(p.x + 12, 0, 466),
        y: clip(p.y + 14, 0, 466),
      });
      return true;
    }
    if (k === "freeze" || k === "view") {
      historyStep();
      const a = items()[+v],
        key = k === "view" ? "hidden" : "locked";
      a[key] = !a[key];
      markEdit();
      return true;
    }
    if (
      !p ||
      !["raise", "lower", "snapCenter", "glyph", "hue", "dropPiece"].includes(k)
    )
      return false;
    if (p.locked) return true;
    historyStep();
    if (k === "dropPiece") {
      items().splice(selected, 1);
      setIndex(-1);
    } else if (k === "snapCenter") p.x = 233;
    else if (k === "glyph") {
      p.image = "";
      p.variant = +v;
    } else if (k === "hue") p.color = v;
    else {
      const step = k === "raise" ? 1 : -1;
      let i = selected + step;
      while (items()[i] && live(items()[i]) !== live(p)) i += step;
      if (items()[i]) {
        items()[selected] = items()[i];
        items()[i] = p;
        selected = i;
      }
    }
    markEdit();
    return true;
  }
  function exportScene(action) {
    if (action === "studioBuild" && !hasTime())
      return toast(
        L(
          "Add visible digital time or hour and minute hands.",
          "Добавь цифровое время или часовую и минутную стрелки.",
          "Pievieno laiku vai stundu un minūšu rādītājus.",
        ),
      );
    if (
      !assets() ||
      (currentPhoto(face.art) && !currentPhoto(face.art).naturalWidth)
    )
      return assetError();
    const side = editorTarget(),
      design = structuredClone(face);
    design.art.bitmap = background(face, side).toDataURL().split(",")[1];
    for (const p of design.pro.layers)
      if (!p.hidden && digit(p)) {
        const { cv, w, h, step } = sheet(p, side);
        p.sheet = { w, h, step, png: cv.toDataURL().split(",")[1] };
      } else if (!p.hidden && isHand(p)) {
        const { cv, step } = sprite(p, side);
        p.sheet = {
          w: cv.width,
          h: cv.height,
          step,
          png: cv.toDataURL().split(",")[1],
        };
      }
    if (JSON.stringify(design).length > 17000000) return assetError();
    if (action === "studioBuild") {
      studioTab = 2;
      studioMessage = "";
      render();
    }
    send(action, { design });
  }

  function bind(e) {
    const el = e.target,
      k = el.dataset.part;
    if (page !== "studio" || !face.pro || request) return;
    if (el.id === "typeFile" || el.id === "iconFile") {
      if (e.type === "change") {
        loadAsset(el.files[0], el.id);
        el.value = "";
      }
      return;
    }
    if (!k || !chosen() || chosen().locked) return;
    const p = chosen();
    if (e.type === "input" && el.tagName === "SELECT") return;
    if (editing !== el) {
      historyStep();
      editing = el;
    }
    if (k === "hour12" || k === "day_first") face[k] = !!Number(el.value);
    else if (k === "color") p.color = el.value.slice(1).toUpperCase();
    else if (k === "text") p.text = el.value;
    else if (el.tagName === "SELECT") {
      p[k] = +el.value;
      if (isHand(p) && p.source !== 2 && p.motion === 2) p.motion = 1;
      if (p.kind === "ticks" && k === "source" && p.source === 0)
        p.height = Math.min(p.height, 50);
    } else p[k] = clip(Math.round(+el.value), +el.min, +el.max);
    if (e.type === "change") {
      editing = null;
      if (el.type === "text" || el.type === "number") {
        if (el.type === "number") el.value = p[k];
        const label = $(".pieceList .selected button span:last-child");
        if (label) label.textContent = title(p);
        markEdit(false);
      } else markEdit();
      return;
    }
    if ($("#part-" + k)) $("#part-" + k).textContent = p[k];
    markEdit(false);
  }
  document.addEventListener("input", bind);
  document.addEventListener("change", bind);
  function inside(p, x, y) {
    if (p.locked || p.hidden) return false;
    const d = Math.hypot(x - p.x, y - p.y);
    if (isHand(p)) {
      const a = angle(p, lastDialTime || new Date()),
        u = x - p.x,
        v = y - p.y;
      const along = u * Math.sin(a) - v * Math.cos(a);
      return (
        along >= -p.height - 4 &&
        along <= p.size + 5 &&
        Math.abs(u * Math.cos(a) + v * Math.sin(a)) <=
          Math.max(7, p.width / 2 + 3)
      );
    }
    if (p.kind === "ticks") {
      const inset = p.source < 3 ? Math.min(p.height, p.size * 0.27) : 0;
      return (
        Math.abs(d - (p.size - inset) / 2) <
        Math.max(9, (inset || p.height) * 0.55)
      );
    }
    if (p.kind === "ring" || p.kind === "metal")
      return Math.abs(d - p.size / 2) < Math.max(9, p.width / 2 + 3);
    const [, , w, h] = rect(p),
      a = (-p.rotation * Math.PI) / 180,
      u = x - p.x,
      v = y - p.y;
    return (
      Math.abs(u * Math.cos(a) - v * Math.sin(a)) <= w / 2 + 4 &&
      Math.abs(u * Math.sin(a) + v * Math.cos(a)) <= h / 2 + 4
    );
  }
  function active() {
    return (
      page === "studio" && face.pro && !request && !asleep && !$("#modal").open
    );
  }
  function handle(x, y) {
    const p = chosen();
    if (!p || p.locked || p.hidden || studioTab !== 1) return null;
    if (isHand(p)) {
      const a = angle(p, lastDialTime || new Date());
      return Math.hypot(
        x - p.x - (p.size + 4) * Math.sin(a),
        y - p.y + (p.size + 4) * Math.cos(a),
      ) < 11
        ? { sx: 1, sy: 1 }
        : null;
    }
    const [u, v, w, h] = rect(p);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        if (
          Math.hypot(x - p.x - sx * (w / 2 + 4), y - p.y - sy * (h / 2 + 4)) <
          10
        )
          return { sx, sy, w, h, size: p.size, height: p.height };
      }
    return null;
  }
  document.addEventListener("pointerdown", (e) => {
    if (e.target.id !== "dial" || !active() || e.button !== 0) return;
    const [x, y] = dialXY(e);
    const sizing = e.altKey ? null : handle(x, y);
    let i = sizing ? selected : -1;
    if (!sizing && !e.altKey) {
      for (const group of [true, false]) {
        i = items().findLastIndex((p) => live(p) === group && inside(p, x, y));
        if (i >= 0) break;
      }
    }
    if (i !== selected || studioTab !== 1) focus(i);
    const p = chosen(),
      a = face.art;
    const im = currentPhoto(a);
    if (!p && !im?.naturalWidth) return;
    const cv = $("#dial");
    cv.focus({ preventScroll: true });
    cv.setPointerCapture(e.pointerId);
    grab = {
      sizing,
      x,
      y,
      px: p ? p.x : a.pan_x,
      py: p ? p.y : a.pan_y,
      metrics: p ? null : photoMetrics(a, im),
    };
  });
  document.addEventListener("pointermove", (e) => {
    if (!active() || e.target.id !== "dial") return;
    if (!grab) {
      const [x, y] = dialXY(e);
      const grip = handle(x, y);
      e.target.style.cursor = grip
        ? grip.sx === grip.sy
          ? "nwse-resize"
          : "nesw-resize"
        : "grab";
      return;
    }
    const [x, y] = dialXY(e),
      dx = x - grab.x,
      dy = y - grab.y;
    if (!grab.changed) {
      if (Math.hypot(dx, dy) < 2) return;
      historyStep();
      grab.changed = true;
    }
    const p = chosen();
    if (p && grab.sizing) {
      const { sx, sy, w, h, size, height } = grab.sizing;
      if (isHand(p))
        p.size = clip(Math.round(Math.hypot(x - p.x, y - p.y) - 4), 10, 230);
      else if (p.kind === "panel" || p.kind === "chart") {
        p.size = clip(Math.round(size + 2 * dx * sx), 10, maxSize(p));
        p.height = clip(Math.round(height + 2 * dy * sy), 6, 360);
      } else
        p.size = clip(
          Math.round(
            size * (1 + (2 * (dx * sx * w + dy * sy * h)) / (w * w + h * h)),
          ),
          10,
          maxSize(p),
        );
      for (const key of ["size", "height"]) {
        const el = $('[data-part="' + key + '"]');
        if (el) {
          el.value = p[key];
          $("#part-" + key).textContent = p[key];
        }
      }
    } else if (p) {
      const snap = (v) =>
        !e.shiftKey && Math.abs(v - 233) < 4
          ? 233
          : clip(Math.round(v), 0, 466);
      p.x = snap(grab.px + dx);
      p.y = snap(grab.py + dy);
      for (const k of ["x", "y"]) {
        const el = $('[data-part="' + k + '"]');
        if (el) el.value = p[k];
      }
    } else {
      const { kx, ky } = grab.metrics;
      face.art.pan_x = kx
        ? clip(Math.round(grab.px + (dx * 100) / kx), -100, 100)
        : 0;
      face.art.pan_y = ky
        ? clip(Math.round(grab.py + (dy * 100) / ky), -100, 100)
        : 0;
    }
    if (!p || !live(p)) underlay = null;
    studioDirty = true;
    studioBuilt = false;
    studioMessage = "";
    $("#edited").classList.add("on");
    paint($("#dial"), false, new Date());
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    document.addEventListener(event, (e) => {
      if (!grab || e.target.id !== "dial") return;
      const changed = grab.changed;
      grab = null;
      if (changed) {
        markEdit();
        $("#dial").focus({ preventScroll: true });
      }
    });
  document.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.target.id !== "dial") return;
      e.preventDefault();
      const p = chosen();
      if (p?.locked) return;
      if (!p && ![1, 2].includes(face.art.scene)) return;
      historyStep();
      if (p) p.size = clip(p.size - Math.sign(e.deltaY) * 3, 10, maxSize(p));
      else
        face.art.zoom = clip(face.art.zoom - Math.sign(e.deltaY) * 5, 100, 400);
      markEdit();
    },
    { passive: false },
  );
  document.addEventListener("keydown", (e) => {
    if (
      !active() ||
      studioTab !== 1 ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    const p = chosen();
    if (!p || p.locked) return;
    if (e.key === "Delete") {
      e.preventDefault();
      action("dropPiece");
      return;
    }
    if (!["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(e.key))
      return;
    const k = ["ArrowLeft", "ArrowRight"].includes(e.key) ? "x" : "y";
    e.preventDefault();
    historyStep();
    p[k] = clip(
      p[k] +
        (e.shiftKey ? 10 : 1) *
          (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1),
      0,
      466,
    );
    markEdit();
  });
  return {
    create,
    preview,
    example,
    animating,
    transport,
    resetClock,
    modelName,
    status,
    aodLabel,
    list,
    choices,
    inspector,
    toolbar,
    action,
    paint,
    exportScene,
    setIndex,
    get index() {
      return selected;
    },
  };
})();
