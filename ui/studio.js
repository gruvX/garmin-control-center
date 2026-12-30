// Local editor. Nothing drawn on the canvas is a reading from the connected device.
const palette = [
  "C6FF62",
  "FF914E",
  "72E0FF",
  "F0B7FF",
  "FFC64D",
  "FF636B",
  "E9ECEB",
];
const layouts = ["Vector", "Duplex", "Orbit"];
const defaultFace = () => ({
  id: "",
  name: "Vector",
  device: "fenix9pro51mm",
  layout: 0,
  color: palette[0],
  slots: [0, 1, 2],
  seconds: 0,
  aod: 0,
  hour12: false,
  width: 13,
  shift: 0,
  day_first: true,
  tint: true,
});
let face = defaultFace(),
  studioState = null,
  studioTab = 0,
  asleep = false,
  studioDirty = false,
  studioMessage = "",
  activeSlot = 0;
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
const sameFace = (a, b) =>
  a &&
  b &&
  Object.keys(defaultFace()).every(
    (k) => JSON.stringify(a[k]) === JSON.stringify(b[k]),
  );
function paintFace(canvas, f, sleep = false, now = new Date()) {
  if (!canvas) return;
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
    hi = sleep ? "#95a39d" : "#eff8f3",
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
    if (!sleep) {
      rect(x - 51, y - 34, 102, 68, 16, "#293533");
      rect(x - 50, y - 32, 100, 65, 15, "#101918");
    }
    label(x, y - 13, sampleNames[i], sleep ? dim : accent, 16);
    label(x, y + 12, v, sleep ? "#798580" : "#f5fff9", 23);
  }
  function hand(pos, len, w, c) {
    const a = (pos * Math.PI) / 30;
    line(233, 214, 233 + Math.sin(a) * len, 214 - Math.cos(a) * len, w, c);
  }
  if (!sleep) {
    dot(233, 233, 230, "#080e0f");
    dot(233, 233, 201, "#1c2726");
    dot(233, 233, 199, "#070d0e");
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30,
        x = Math.sin(a),
        y = -Math.cos(a),
        r = i % 5 === 0 ? 203 : 212,
        lit = (f.seconds === 0 && i <= s) || (f.seconds === 1 && i === s);
      line(
        233 + x * r,
        233 + y * r,
        233 + x * 224,
        233 + y * 224,
        i % 5 === 0 || lit ? 6 : 4,
        lit ? (i === s ? "#fff" : accent) : i % 5 === 0 ? "#83908e" : "#34403f",
      );
    }
  }
  const details = !sleep || f.aod === 0;
  if (details) {
    if (!sleep) {
      line(136, 88, 164, 88, 3, accent);
      line(302, 88, 330, 88, 3, accent);
    }
    const d = two(now.getDate()),
      mo = two(now.getMonth() + 1);
    label(233, 88, f.day_first ? d + " / " + mo : mo + " / " + d, hi, 22);
  }
  if (f.layout === 0) {
    pair(61, 155 + f.shift, hh, 1, hi);
    pair(253, 155 + f.shift, m, 1, lo);
    dot(233, 192 + f.shift, sleep ? 2 : 6, lo);
    dot(233, 230 + f.shift, sleep ? 2 : 6, lo);
    if (details) {
      cell(123, 324, 0);
      cell(233, 324, 1);
      cell(343, 324, 2);
    }
  } else if (f.layout === 1) {
    pair(98, 119 + f.shift, hh, 0.96, hi);
    pair(98, 249 + f.shift, m, 0.96, lo);
    if (details) {
      cell(315, 155, 0);
      cell(315, 234, 1);
      cell(315, 313, 2);
    }
  } else {
    if (!sleep)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          x = Math.sin(a),
          y = -Math.cos(a);
        line(
          233 + x * 92,
          214 + y * 92,
          233 + x * 103,
          214 + y * 103,
          4,
          "#566564",
        );
      }
    hand((h % 12) * 5 + m / 12, 57, sleep ? 2 : 14, hi);
    hand(m, 85, sleep ? 2 : 9, lo);
    if (!sleep && f.seconds !== 2) hand(s, 97, 2, accent);
    dot(233, 214, sleep ? 3 : 12, lo);
    if (!sleep) dot(233, 214, 6, "#152122");
    if (details) {
      cell(100, 214, 0);
      cell(366, 214, 1);
      cell(233, 342, 2);
    }
  }
  if (!sleep)
    label(
      233,
      f.layout === 2 ? 391 : 390,
      (f.hour12 ? (h < 12 ? "AM" : "PM") : "24H") +
        (f.seconds !== 2 ? "   " + two(s) : ""),
      accent,
      17,
    );
}
const frameSVG =
  watch()
    .split("<g font-family")[0]
    .replace('class="watch"', 'class="case"')
    .replace('viewBox="-192 -174 384 348"', 'viewBox="-157 -157 314 314"')
    .replace("rotate(10)", "rotate(0)") + "</g></svg>";
function repaint() {
  if (page !== "studio") return;
  paintFace($("#dial"), face, asleep);
  const swatch = $("#customTone");
  if (swatch) swatch.style.setProperty("--tone", "#" + face.color);
  const panel = $(".faceCanvas");
  if (panel) panel.style.setProperty("--tone", "#" + face.color);
  document
    .querySelectorAll("[data-mini]")
    .forEach((el, i) =>
      paintFace(
        el,
        { ...face, layout: i },
        false,
        new Date(2026, 1, 16, 10, 9, 38),
      ),
    );
}
setInterval(() => {
  if (page === "studio" && !asleep && !document.hidden)
    paintFace($("#dial"), face);
}, 1000);
function studioResult(r, last) {
  studioState = r;
  const selected = r.projects.find((p) => p.face.id === r.selected);
  if (selected) {
    face = structuredClone(selected.face);
    studioDirty = false;
  } else if (!face.id && !studioDirty && r.projects.length) {
    face = structuredClone(
      (r.projects.find((p) => p.face.name === "Vector") || r.projects[0]).face,
    );
  }
  if (!face.id && !studioDirty && r.devices.length)
    face.device = r.devices[0].id;
  studioMessage = r.problem
    ? t(r.problem)
    : last === "studioSave"
      ? tr("Saved locally", "Проект сохранён", "Projekts saglabāts")
      : last === "studioBuild"
        ? tr("Build complete", "Сборка готова", "Būvējums gatavs")
        : "";
  if (last === "studioBuild") studioTab = 2;
  if (page === "studio") {
    render();
    if (studioMessage) toast(studioMessage);
  }
}
function studio() {
  const L = tr;
  const projects = studioState?.projects || [],
    devs = studioState?.devices || [];
  const built = projects.find((p) => p.built && sameFace(p.face, face));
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
  const target = devices.find((d) => d.id === face.device);
  const chip = (name, action, active) =>
    btn(name, action, "", active ? "chosen" : "");
  const sub = (title, body) =>
    '<div class="studioBlock"><strong>' + title + "</strong>" + body + "</div>";
  const row = (title, body) =>
    '<label class="studioRow"><span>' + title + "</span>" + body + "</label>";
  const select = (key, values, n, ids = values.map((_, i) => i)) =>
    selectBox('data-face="' + key + '"', values, ids, n);
  const editor = (key, val, min, max) =>
    '<input type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    val +
    '" data-face="' +
    key +
    '"><output id="out-' +
    key +
    '">' +
    val +
    "</output>";
  const tabNames = [
    L("Design", "Дизайн", "Dizains"),
    L("Data", "Данные", "Dati"),
    L("Build", "Сборка", "Būvēšana"),
  ];
  let fields = "";
  if (studioTab === 0) {
    fields = sub(
      L("Layout", "Макет", "Izkārtojums"),
      '<div class="designs">' +
        layouts
          .map(
            (name, i) =>
              '<button data-action="layout:' +
              i +
              '" class="' +
              (face.layout === i ? "picked" : "") +
              '"><canvas data-mini="' +
              i +
              '" width="154" height="154"></canvas>' +
              name +
              "</button>",
          )
          .join("") +
        "</div>",
    );
    fields += sub(
      L("Accent", "Акцент", "Akcents") + "<code>#" + face.color + "</code>",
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
        '<label id="customTone">+<input type="color" data-face="color" value="#' +
        face.color +
        '"></label></div>',
    );
    fields += row(
      L("Seconds", "Секунды", "Sekundes"),
      select(
        "seconds",
        [
          L("Progress ring", "Шкала", "Skala"),
          L("Moving mark", "Бегущий маркер", "Marķieris"),
          L("Hidden", "Скрыты", "Slēptas"),
        ],
        face.seconds,
      ),
    );
    fields += row(
      L("Minute color", "Цвет минут", "Minūšu krāsa"),
      select(
        "tint",
        [L("White", "Белый", "Balts"), L("Accent", "Акцент", "Akcents")],
        Number(face.tint),
      ),
    );
    if (face.layout !== 2) {
      fields += row(
        L("Digit weight", "Толщина цифр", "Ciparu biezums"),
        editor("width", face.width, 7, 16),
      );
      fields += row(
        L("Vertical shift", "Сдвиг по высоте", "Nobīde"),
        editor("shift", face.shift, -12, 12),
      );
    }
  } else if (studioTab === 1) {
    const names = [
      L("Heart rate", "Пульс", "Pulss"),
      L("Steps", "Шаги", "Soļi"),
      L("Battery", "Заряд", "Akumulators"),
      L("Calories", "Калории", "Kalorijas"),
      L("Distance · km", "Дистанция · км", "Attālums · km"),
      L("Floors", "Этажи", "Stāvi"),
      L("Notifications", "Уведомления", "Paziņojumi"),
      L("Step goal · %", "Цель шагов · %", "Soļu mērķis · %"),
    ];
    const places =
      face.layout === 1
        ? [
            L("Top", "Сверху", "Augšā"),
            L("Middle", "В центре", "Vidū"),
            L("Bottom", "Снизу", "Apakšā"),
          ]
        : [
            L("Left", "Слева", "Pa kreisi"),
            face.layout === 2
              ? L("Right", "Справа", "Pa labi")
              : L("Middle", "В центре", "Vidū"),
            face.layout === 2
              ? L("Bottom", "Снизу", "Apakšā")
              : L("Right", "Справа", "Pa labi"),
          ];
    fields += sub(
      L("Data fields", "Поля данных", "Datu lauki"),
      face.slots
        .map((v, i) => row(places[i], select("slot" + i, names, v)))
        .join(""),
    );
    fields += row(
      L("Time format", "Формат времени", "Laiks"),
      select("hour12", ["24 h", "12 h"], Number(face.hour12)),
    );
    fields += row(
      L("Date format", "Формат даты", "Datums"),
      select("day_first", ["MM / DD", "DD / MM"], Number(face.day_first)),
    );
    fields += row(
      "Always On",
      select(
        "aod",
        [
          L("Time + data", "Время и данные", "Laiks un dati"),
          L("Time only", "Только время", "Tikai laiks"),
          L("Black screen", "Чёрный экран", "Melns ekrāns"),
        ],
        face.aod,
      ),
    );
    fields +=
      "<p>" +
      L(
        "In sleep mode the watch updates once a minute. Sample values are shown here.",
        "В режиме сна часы обновляются раз в минуту. На макете показаны примеры данных.",
        "Miega režīmā atjaunojas reizi minūtē. Priekšskatījumā redzami piemēra dati.",
      ) +
      "</p>";
  } else {
    fields += row(
      L("Device", "Модель", "Modelis"),
      select(
        "device",
        devices.map((d) => d.name),
        face.device,
        devices.map((d) => d.id),
      ),
    );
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
    if (!devs.some((d) => d.id === face.device))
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
  return (
    '<div class="studioBar"><div class="row">' +
    selectBox(
      'id="projectPicker" aria-label="Project"',
      [
        L("New project", "Новый проект", "Jauns projekts"),
        ...projects.map((p) => p.face.name),
      ],
      ["", ...projects.map((p) => p.face.id)],
      face.id,
    ) +
    btn(L("Duplicate", "Копия", "Kopija"), "copyFace", "copy") +
    '</div><div class="row">' +
    btn(
      L("Save", "Сохранить", "Saglabāt") + (studioDirty ? " •" : ""),
      "studioSave",
      "backup",
    ) +
    btn(
      L("Build .prg", "Собрать .prg", "Būvēt .prg"),
      "studioBuild",
      "build",
      "solid",
    ) +
    "</div></div>" +
    '<div class="studioGrid"><div class="faceCanvas">' +
    terrain() +
    '<div class="faceMeta"><span>● &nbsp; ' +
    L("PREVIEW", "МАКЕТ", "PARAUGS") +
    "</span><span>" +
    target.size +
    " × " +
    target.size +
    '</span></div><div class="deviceArt">' +
    frameSVG +
    '<canvas id="dial" width="932" height="932" aria-label="Watch preview"></canvas></div><div class="glassModes">' +
    chip(L("Active", "Активный", "Aktīvs"), "wakeFace", !asleep) +
    chip("Always On", "sleepFace", asleep) +
    "</div><small>" +
    L(
      "Local time · sample metrics",
      "Местное время · примеры данных",
      "Vietējais laiks · parauga dati",
    ) +
    '</small></div><div class="studioPanel"><input id="faceName" value="' +
    esc(face.name) +
    '" maxlength="24" aria-label="Project name"><div class="editTabs">' +
    tabNames
      .map((name, i) => chip(name, "editTab:" + i, studioTab === i))
      .join("") +
    "</div>" +
    fields +
    "</div></div>"
  );
}
function changeFace(redraw = true) {
  studioMessage = "";
  studioDirty = true;
  if (redraw) render();
  else {
    repaint();
    const sendButton = $('button[data-action="studioDeploy"]');
    if (sendButton) sendButton.disabled = true;
    const file = $(".buildStatus b");
    if (file)
      file.textContent = tr(
        "No current build",
        "Нужна сборка",
        "Nepieciešams būvējums",
      );
    const saveButton = $('button[data-action="studioSave"]');
    if (saveButton && !saveButton.textContent.endsWith("•"))
      saveButton.append(" •");
  }
}
function studioAction(action, arg) {
  if (action === "editTab") {
    studioTab = Number(arg);
    render();
    return;
  }
  if (action === "wakeFace" || action === "sleepFace") {
    asleep = action === "sleepFace";
    render();
    return;
  }
  if (action === "layout") {
    face.layout = Number(arg);
    return changeFace();
  }
  if (action === "swatch") {
    face.color = arg;
    return changeFace();
  }
  if (action === "copyFace") {
    face.id = "";
    face.name = face.name.slice(0, 21) + " 2";
    return changeFace();
  }
  if (
    [
      "studioSave",
      "studioBuild",
      "studioJava",
      "studioSdk",
      "studioFolder",
      "studioDeploy",
    ].includes(action)
  ) {
    if (action === "studioDeploy" && !confirmLeave()) return;
    if (action === "studioBuild") {
      studioTab = 2;
      studioMessage = "";
      render();
    }
    send(action, { design: face });
  }
}
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "faceName") {
    face.name = el.value;
    changeFace(false);
  }
  if (el.type === "range" && el.dataset.face) {
    face[el.dataset.face] = Number(el.value);
    $("#out-" + el.dataset.face).textContent = el.value;
    changeFace(false);
  }
});
document.addEventListener("change", (e) => {
  const el = e.target,
    key = el.dataset.face;
  if (el.id === "projectPicker") {
    if (studioDirty && !confirm(t("lose"))) {
      el.value = face.id;
      return;
    }
    face = structuredClone(
      studioState?.projects.find((p) => p.face.id === el.value)?.face ||
        defaultFace(),
    );
    studioDirty = false;
    studioMessage = "";
    render();
    return;
  }
  if (!key) return;
  if (key.startsWith("slot")) face.slots[Number(key.at(-1))] = Number(el.value);
  else if (key === "color") face.color = el.value.slice(1).toUpperCase();
  else if (key === "device") face.device = el.value;
  else if (["tint", "hour12", "day_first"].includes(key))
    face[key] = el.value === "1";
  else face[key] = Number(el.value);
  if (key === "aod") asleep = true;
  changeFace();
});
