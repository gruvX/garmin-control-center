"use strict";
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
function watch() {
  const c = (r, fill, stroke = "none", w = 1) =>
    '<circle r="' +
    r +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    w +
    '"/>';
  const rot = (a, s) => '<g transform="rotate(' + a + ')">' + s + "</g>";
  const grad = (id, colors, a = 0) =>
    '<linearGradient id="' +
    id +
    '" gradientTransform="rotate(' +
    a +
    ' .5 .5)">' +
    colors
      .split(" ")
      .map(
        (color, i, arr) =>
          '<stop offset="' +
          i / (arr.length - 1) +
          '" stop-color="#' +
          color +
          '"/>',
      )
      .join("") +
    "</linearGradient>";
  const strap =
    "<g>" +
    repeat(
      4,
      (i) =>
        '<g transform="translate(0 ' +
        (122 + i * 31) +
        ')"><rect x="-78" width="156" height="32" rx="6" fill="url(#metal)" stroke="#121716" stroke-width="2"/><rect x="-47" y="-2" width="94" height="30" rx="4" fill="url(#link)" stroke="#414641"/><path d="M-74 3H-48M48 3H74" stroke="#fff9" stroke-width="2"/><path d="M-42 0H42" stroke="#fff9"/></g>',
    ) +
    "</g>";
  const screw =
    '<g transform="translate(0 -128)">' +
    c(5.2, "#30332f", "#e8e5d7", 0.75) +
    c(4, "url(#edge)") +
    '<path fill="#292a28" d="M0 -3 1 -1.6 2.8 -1.5 2 0 2.8 1.5 1 1.6 0 3 -1 1.6 -2.8 1.5 -2 0 -2.8 -1.5 -1 -1.6Z"/></g>';
  const nums =
    '<g stroke="#f8fff2" fill="none" stroke-width="10" stroke-linejoin="round"><path d="M-87 -20l12 -9v61"/><rect x="-56" y="-27" width="33" height="55" rx="10"/><path d="M17 7v-26q0 -9 9 -9h12q10 0 10 10v7q0 7 -8 12L17 19v9h37M90 33v-61h-7L61 9v3h39"/></g>'.replace(
      "17 7v-26",
      "17 -13v-6",
    );
  return (
    '<svg class="watch" viewBox="-192 -174 384 348" aria-hidden="true"><defs>' +
    grad("metal", "494a46 c0bfb4 f3efe5 82837f b4b3ad 636660 2f3431", 26) +
    grad("link", "464844 a7aaa0 d2d2c9 969790 4b4e47", 85) +
    grad("edge", "fefcf0 96978e 474942 c3c4ba f8f4e3 595953 383a35", 57) +
    grad("rim", "aeaFA8 77796f 494a44 96978d dbd9ce 63635a", 123) +
    grad("glass", "333c36 111a18 090f0d 111813", 65) +
    '<pattern id="grain" width="1" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><path d="M0 0H1" stroke="#fff" opacity=".17" stroke-width="1"/></pattern></defs>' +
    '<g transform="rotate(10)">' +
    strap +
    rot(180, strap) +
    repeat(4, (i) =>
      rot(
        36 + (i % 2) * 108 + Math.floor(i / 2) * 180,
        '<path d="M-42 -113L-13 -177Q-10 -182 3 -173L19 -157L33 -101Z" fill="url(#metal)" stroke="#323932" stroke-width="2"/>',
      ),
    ) +
    repeat(5, (i) =>
      rot(
        [62, 119, 240, 270, 300][i],
        '<rect x="-20" y="-149" width="40" height="20" rx="5" fill="' +
          (i === 0 ? "#ff731d" : "url(#metal)") +
          '" stroke="#2d2e27" stroke-width="2"/>',
      ),
    ) +
    '<path d="M126 -67Q149 -18 138 43" fill="none" stroke="#ff7219" stroke-width="9"/>' +
    c(143, "url(#edge)", "#111813", 2) +
    c(139, "url(#rim)", "#ddddd3", 0.9) +
    c(135, "url(#metal)", "#21241f", 1.2) +
    c(135, "url(#grain)") +
    c(120, "url(#edge)", "#e7e5d9", 1) +
    c(116, "#151817", "#191917", 2) +
    c(112, "#10130f", "#55564c", 0.8) +
    repeat(5, (i) => rot(36 + i * 72, screw)) +
    repeat(60, (i) =>
      rot(
        i * 6,
        '<path d="M0 -111v' +
          (i % 5 == 0 ? "5" : "2") +
          '" stroke="' +
          (i % 5 === 0 ? "#dddccf" : "#767c72") +
          '" stroke-width="' +
          (i % 5 == 0 ? 1.6 : 0.8) +
          '"/>',
      ),
    ) +
    c(103, "url(#glass)", "#000", 1) +
    '<g font-family="Consolas,monospace" text-anchor="middle" fill="#c8fb69" font-weight="bold"><path d="M-67 -62A92 92 0 0 1 66 -62" stroke="#cbfb73" stroke-width="4" fill="none" stroke-dasharray="3 2"/><text y="-45" font-size="16" letter-spacing="2">FRI  16</text><g transform="scale(.86) translate(-4 0)">' +
    nums +
    '<rect x="-6" y="-15" width="8" height="8" rx="2"/><rect x="-6" y="7" width="8" height="8" rx="2"/></g><path d="M-65 41H65" stroke="#4b5845"/><text y="64" font-size="18"><tspan fill="#ff8453">♥</tspan> 67   <tspan fill="#fff">8420</tspan></text><path d="M-37 79q37 17 74 0" fill="none" stroke="#c8fb69" stroke-width="4"/></g></g></svg>'
  );
}
function terrain() {
  let lines = "";
  for (let i = 0; i < 42; i++) {
    const r = 28 + i * 10;
    let path = "";
    for (let j = 0; j <= 180; j++) {
      const a = (j * Math.PI) / 90,
        f =
          r *
          (1 +
            0.11 * Math.cos(3 * a + i * 0.027) +
            0.05 * Math.sin(6 * a - 0.08 * i) +
            0.024 * Math.sin(11 * a + i * 0.12));
      path +=
        (j ? "L" : "M") +
        (679 + f * Math.cos(a) * 1.6).toFixed(1) +
        " " +
        (194 + f * Math.sin(a)).toFixed(1);
    }
    lines +=
      '<path d="' +
      path +
      'Z" stroke-width="' +
      (i % 5 == 0 ? 1.4 : 0.75) +
      '"/>';
  }
  return (
    '<svg class="terrain" viewBox="0 0 1000 350" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#bce594">' +
    lines +
    "</svg>"
  );
}
const visual = terrain() + watch();
const D = {
  studio: ["Face Studio", "Конструктор", "Ciparnīcu studija"],
  studioBuild: [
    "Compiling locally…",
    "Идёт локальная сборка…",
    "Notiek kompilēšana…",
  ],
  compileError: [
    "Build failed. Open compile.log in the project folder.",
    "Ошибка сборки. Подробности в compile.log в папке проекта.",
    "Kļūda. Skati compile.log projekta mapē.",
  ],
  noSdk: [
    "Select the local SDK (monkeybrains.jar), Java and install the target profile in SDK Manager.",
    "Выбери SDK (monkeybrains.jar), Java и установи профиль часов через SDK Manager.",
    "Izvēlies SDK (monkeybrains.jar), Java un instalē pulksteņa profilu SDK Manager.",
  ],
  signing: [
    "Could not create the local Studio key.",
    "Не удалось создать локальный ключ Studio.",
    "Neizdevās izveidot Studio atslēgu.",
  ],
  badName: [
    "Name the project with up to 24 letters or digits.",
    "Введи название из букв и цифр до 24 символов.",
    "Izmanto līdz 24 burtiem vai cipariem.",
  ],
  usb: [
    "Check the USB cable and close other watch apps.",
    "Проверь USB и закрой другие программы, работающие с часами.",
    "Pārbaudi USB un aizver citas pulksteņa lietotnes.",
  ],
  vault: [
    "Cannot verify the local copy.",
    "Не удалось проверить локальную копию.",
    "Nevar pārbaudīt vietējo kopiju.",
  ],
  multiple: [
    "Connect only one watch.",
    "Подключи только одни часы.",
    "Pievieno tikai vienu pulksteni.",
  ],
  overview: ["Overview", "Обзор", "Pārskats"],
  settings: ["Settings", "Настройки", "Iestatījumi"],
  history: ["Backups", "Резервные копии", "Kopijas"],
  tools: ["Device tools", "Инструменты", "Rīki"],
  diag: ["Diagnostics", "Диагностика", "Diagnostika"],
  device: ["Workspace", "Устройство", "Ierīce"],
  local: ["Local storage", "Локально", "Lokāli"],
  language: ["Language", "Язык", "Valoda"],
  auto: ["Windows default", "Как в Windows", "Kā Windows"],
  demo: ["Demo mode", "Деморежим", "Demonstrācija"],
  live: ["Connected", "Подключено", "Savienots"],
  limited: ["Read only", "Только чтение", "Tikai lasīšana"],
  offline: ["Local copy", "Локальная копия", "Lokālā kopija"],
  empty: ["No watch connected", "Часы не подключены", "Nav savienojuma"],
  error: ["Connection issue", "Ошибка подключения", "Savienojuma kļūda"],
  refresh: ["Refresh", "Обновить", "Atjaunot"],
  exit: ["Exit demo", "Выйти из демо", "Iziet no demonstrācijas"],
  connect: ["Connect your watch", "Подключи часы", "Pievieno pulksteni"],
  intro: [
    "Use a USB data cable and select file transfer on the watch. Close Garmin Express after updates finish.",
    "Подключи часы кабелем USB, выбери передачу файлов и закрой Garmin Express после обновления.",
    "Pievieno ar USB datu kabeli un izvēlies failu pārsūtīšanu. Pēc atjaunināšanas aizver Garmin Express.",
  ],
  try: ["Explore demo", "Открыть демо", "Apskatīt paraugu"],
  edit: ["Edit settings", "Настроить", "Rediģēt"],
  backup: ["Back up", "Создать копию", "Veidot kopiju"],
  status: ["Device status", "Состояние часов", "Ierīces statuss"],
  battery: ["Battery", "Заряд", "Akumulators"],
  storage: ["Storage used", "Занято памяти", "Izmantotā atmiņa"],
  fit: ["FIT integrity", "Проверка FIT", "FIT pārbaude"],
  good: ["Verified", "Проверено", "Pārbaudīts"],
  fields: ["Editable fields", "Доступно для правки", "Rediģējami lauki"],
  quick: ["Quick access", "Быстрый доступ", "Ātrā piekļuve"],
  firm: ["Firmware", "Прошивка", "Versija"],
  sleep: ["Sleep schedule", "Режим сна", "Miega grafiks"],
  display: ["Display & touch", "Экран и касания", "Ekrāns un skārieni"],
  units: ["Units", "Единицы", "Mērvienības"],
  sync: ["Sync", "Синхронизация", "Sinhronizācija"],
  advanced: ["Advanced controls", "Расширенные настройки", "Papildu vadība"],
  faces: ["Watch faces", "Циферблаты", "Ciparnīcas"],
  screen: ["Display profiles", "Профили экрана", "Ekrāna profili"],
  power: ["Battery saver", "Энергосбережение", "Enerģijas taupīšana"],
  alerts: ["Notifications", "Уведомления", "Paziņojumi"],
  calibrate: ["Calibration", "Калибровка", "Kalibrēšana"],
  busy: ["Working…", "Подожди…", "Uzgaidi…"],
  checking: ["Checking USB…", "Проверка USB…", "Pārbauda USB…"],
  review: ["Review changes", "Проверить правки", "Pārbaudīt izmaiņas"],
  save: ["Save draft", "Сохранить", "Saglabāt"],
  discard: ["Reset", "Сбросить", "Atiestatīt"],
  apply: ["Send to watch", "На часы", "Sūtīt uz pulksteni"],
  done: ["Done", "Готово", "Gatavs"],
  cancel: ["Cancel", "Отмена", "Atcelt"],
  metric: ["Metric", "Метрические", "Metriskās"],
  imperial: ["Imperial", "Британские", "Britu"],
  pending: ["Changes", "Изменения", "Izmaiņas"],
  ready: [
    "Draft validated in memory. Nothing has been sent.",
    "Черновик проверен в памяти. На часы ничего не отправлено.",
    "Melnraksts pārbaudīts atmiņā. Nekas nav nosūtīts.",
  ],
  warn: [
    "Import is experimental. Verify on the watch after reconnecting.",
    "Импорт экспериментальный. После переподключения сверь результат на часах.",
    "Eksperimentāls imports. Pēc pievienošanas pārbaudi rezultātu pulkstenī.",
  ],
  only: [
    "Sample data · No writes to the watch",
    "Пример данных · Запись на часы отключена",
    "Parauga dati · Rakstīšana atspējota",
  ],
  locked: [
    "Sending unavailable. Check USB, import support and the transfer queue.",
    "Передача недоступна. Проверь USB, поддержку импорта и очередь.",
    "Pārsūtīšana nav pieejama. Pārbaudi USB, importēšanu un rindu.",
  ],
  invalid: [
    "Settings failed validation. Refresh and retry.",
    "Проверка не пройдена. Обнови данные и повтори.",
    "Pārbaude neizdevās. Atjauno un mēģini vēlreiz.",
  ],
  blocked: [
    "Unavailable in this mode",
    "Недоступно в этом режиме",
    "Šajā režīmā nav pieejams",
  ],
  badtime: [
    "Bedtime and wake time must differ.",
    "Время сна и пробуждения совпадает.",
    "Miega un pamošanās laikiem jāatšķiras.",
  ],
  saved: ["Draft saved locally", "Черновик сохранён", "Melnraksts saglabāts"],
  backed: ["Backup verified", "Копия проверена", "Kopija pārbaudīta"],
  encrypted: [
    "Protected with Windows DPAPI for your account. The latest eight copies are shown.",
    "Копии защищены Windows DPAPI для твоей учётной записи. Показаны последние восемь.",
    "Kopijas aizsargā Windows DPAPI. Redzamas astoņas jaunākās.",
  ],
  none: [
    "No local backups yet",
    "Локальных копий пока нет",
    "Lokālo kopiju vēl nav",
  ],
  restore: ["Load changes", "В черновик", "Ielādēt izmaiņas"],
  files: ["Files", "Файлы", "Faili"],
  apps: ["Visible .prg files", "Доступно файлов .prg", "Redzamie .prg faili"],
  appSettings: [
    "Settings files (.set)",
    "Файлы настроек (.set)",
    "Iestatījumu faili (.set)",
  ],
  logged: [
    "Battery · last reading",
    "Заряд · из журнала",
    "Akumulators · žurnāls",
  ],
  measured: [
    "Last battery reading",
    "Последний замер заряда",
    "Pēdējais mērījums",
  ],
  queue: ["Queued files", "Файлы в очереди", "Faili rindā"],
  errors: ["Logs with entries", "Непустые журналы", "Žurnāli ar ierakstiem"],
  official: [
    "Independent utility",
    "Независимая утилита",
    "Neatkarīga lietotne",
  ],
  lose: [
    "Discard unsaved edits?",
    "Отменить несохранённые изменения?",
    "Atmest nesaglabātās izmaiņas?",
  ],
  bytes: ["Changed bytes", "Изменено байт", "Mainīti baiti"],
  open: ["Open full history", "Вся история", "Pilna vēsture"],
  wait: [
    "Disconnect and reconnect after import.",
    "После импорта переподключи часы.",
    "Pēc importa pievieno vēlreiz.",
  ],
  firmware: ["Installed software", "Версия ПО", "Programmatūra"],
};
const icons = {
  studio:
    "M8 3V1h8v2M8 21v2h8v-2 M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18 M12 7v5l3 2",
  copy: "M9 8h11v13H9zM5 16H3V3h12v2",
  build: "M8 5l-6 7 6 7M16 5l6 7-6 7M14 4l-4 16",
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  settings:
    "M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 4h4v4H7zM13 10h4v4h-4zM8 16h4v4H8z",
  history: "M4 5v5h5M4 10a8.6 8.6 0 1 1 1.4 7M12 7v5l3 2",
  tools: "M21 5a6 6 0 0 1-7 8L6 21a2 2 0 0 1-3-3l8-8a6 6 0 0 1 8-7l-4 4 2 2z",
  diag: "M2 12h5l3-9 4 18 3-9h5",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  open: "M5 19 19 5M6 5h13v13",
  refresh:
    "M20 3v6h-6M4 21v-6h6M4 10a8.3 8.3 0 0 1 15-3M20 14a8.3 8.3 0 0 1-15 3",
  backup: "M4 14v6h16v-6M12 3v12m-5-5 5 5 5-5",
  battery: "M2 7h17v10H2zM22 10v4M5 10v4m3-4v4m3-4v4",
  storage: "M3 14l3-9h12l3 9v5H3zM3 14h18m-4 2.5h1",
  fit: "M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6",
  display: "M5 4h14v16H5zM9 2h6M9 22h6M12 8v4l3 2",
  units: "M3 16 16 3l5 5L8 21zM8 12l2 2m1-5 2 2m1-5 2 2",
  sleep: "M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12z",
  sync: "M5 8h14l-4-4M19 16H5l4 4",
  faces: "M12 3a9 9 0 1 0 .1 0M12 7v5l3 2",
  language: "M12 3a9 9 0 1 0 .1 0M3 12h18M12 3q-8 9 0 18 8-9 0-18",
  alerts: "M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 20h4",
  calibrate: "M3 12h18M12 3v18M12 5a7 7 0 1 0 .1 0",
  power: "M12 2v10M7 5a8.5 8.5 0 1 0 10 0",
  check: "M4 12l5 5L20 6",
  x: "M5 5l14 14M19 5 5 19",
};
const icon = (k) =>
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="' +
  (icons[k] || icons.settings) +
  '"/></svg>';
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let lang = "en",
  choice = "auto",
  model = { mode: "empty" },
  page = "overview",
  group = "",
  edits = {},
  dirty = false,
  request = "",
  noticeTimer;
const t = (k) => D[k]?.[{ en: 0, ru: 1, lv: 2 }[lang]] || k;
const $ = (q) => document.querySelector(q),
  btn = (label, action, ico = "", style = "", off = false) =>
    '<button class="' +
    style +
    '" data-action="' +
    esc(action) +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    (ico ? icon(ico) : "") +
    esc(label) +
    "</button>";
const logo =
  '<svg viewBox="0 0 40 40" width="36" height="36" fill="none"><path d="M32 13a14 14 0 1 0 1 12" stroke="currentColor" stroke-width="4"/><path d="M13 27l4-11 13-6-6 13z" fill="currentColor"/><circle cx="20" cy="19" r="2" fill="#171c19"/></svg>';
function toast(s) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = s;
  $("#notice").className = "show";
  noticeTimer = setTimeout(() => ($("#notice").className = ""), 5200);
}
function send(cmd, extra = {}) {
  if (request) return;
  request = cmd;
  document.body.classList.add("loading");
  $("#notice").textContent = t(
    cmd === "studioBuild"
      ? "studioBuild"
      : cmd === "scan"
        ? "checking"
        : "busy",
  );
  $("#notice").className = "show";
  clearTimeout(noticeTimer);
  window.ipc.postMessage(JSON.stringify({ cmd, ...extra }));
}
function val(f, v = f.value) {
  return f.time
    ? [Math.floor(v / 3600), (v / 60) % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")
    : (f.options[v] ?? String(v));
}
function setEdit(f, v) {
  if (f.value === v) delete edits[f.key];
  else edits[f.key] = v;
  dirty = true;
}
const editable = () => model.fields?.filter((f) => f.editable) || [],
  isDemo = () => model.mode === "demo",
  blank = () => !model.fields;
function loadDraft(delta) {
  edits = {};
  for (const f of editable()) {
    const v = delta?.[f.key];
    if (
      Number.isInteger(v) &&
      v !== f.value &&
      (f.time ? v >= 0 && v < 86400 && v % 60 === 0 : f.options[v] != null)
    )
      edits[f.key] = v;
  }
  dirty = false;
}
window.receive = (reply) => {
  const last = request;
  request = "";
  document.body.classList.remove("loading");
  $("#notice").className = "";
  if (reply.language) lang = reply.language;
  if (reply.error) {
    if (["scan", "demo"].includes(last)) {
      model = { mode: "error", message: t(reply.error) };
      page = "overview";
      render();
    }
    toast(t(reply.error === "sleep" ? "badtime" : reply.error));
    return;
  }
  lang = reply.language || lang;
  choice = reply.choice || choice;
  let r = reply.result;
  if (r.mode === "studio") {
    studioResult(r, last);
    if (window.checkUI && $("#dial")?.getContext("2d") && $("#projectPicker"))
      window.ipc.postMessage("rendered");
    return;
  }
  if (r.mode === "preview") {
    review(r.bytes);
    if (window.checkUI && $("#modal").open && r.bytes > 0) {
      $("#modal").close();
      go("studio");
      send("studioList");
    }
    return;
  }
  if (r.mode === "profileSaved") {
    model.profileDraft = { ...profileDraft };
    profileDirty = false;
    render();
    toast(t("saved"));
    return;
  }
  if (r.mode === "saved") {
    model.draft = { ...edits };
    dirty = false;
    toast(t("saved"));
    return;
  }
  if (r.mode === "cancelled") return;
  if (r.mode === "sent") {
    model.send = model.clean = model.direct = false;
    model.message = r.message;
    edits = {};
    dirty = false;
    model.draft = {};
    page = "overview";
    render();
    toast(t("wait"));
    return;
  }
  if (r.mode === "error" && !["scan", "demo"].includes(last)) {
    model.send = false;
    render();
    toast(r.message);
    return;
  }
  const keep = last === "language" || last === "backup";
  const same =
    model.name === r.name &&
    model.version === r.version &&
    model.mode === r.mode;
  model = r;
  profileDraft = { ...(r.profileDraft || {}) };
  profileDirty = false;
  if (!keep || !dirty || !same) loadDraft(r.draft);
  else {
    loadDraft(edits);
    dirty = true;
  }
  if (last === "demo" || blank() || last === "scan") {
    page = "overview";
    group = "";
  }
  if (last === "language") group = "";
  render();
  if (last === "backup") toast(t("backed"));
  if (last === "studioDeploy")
    toast(
      tr(
        "Transferred and verified",
        "Файл передан и проверен",
        "Fails nosūtīts un pārbaudīts",
      ),
    );
  if (["install", "learn", "profileApply", "recover"].includes(last))
    toast(t("good"));
  if (window.checkUI && isDemo() && $(".watch") && editable().length === 27) {
    go("settings");
    setEdit(
      editable().find((f) => f.key === "time"),
      0,
    );
    send("preview", { edits });
  }
};

function hero() {
  const ready = !blank(),
    named = model.name,
    title =
      named === "fenix 9 Pro - inReach, 51mm"
        ? "fēnix 9 Pro"
        : named || t("connect");
  const caption =
    named === "fenix 9 Pro - inReach, 51mm"
      ? "inReach  ·  51 mm"
      : model.transport || "USB  /  MTP";
  return (
    '<article class="hero">' +
    visual +
    '<div class="herotext"><small><i></i>' +
    (ready ? "GARMIN  /  " + esc(caption) : "WRISTQUAY   /   USB") +
    '</small><h2 class="' +
    (title.length > 18 ? "long" : "") +
    '">' +
    esc(title) +
    "</h2><p>" +
    (named
      ? esc(t("firm") + " " + model.version) +
        (ready
          ? " <em></em> " +
            esc(isDemo() ? t("demo") : model.transport || t("offline"))
          : "")
      : esc(t("intro"))) +
    '</p><div class="row">' +
    (ready
      ? btn(t("edit"), "settings", "settings", "lime") +
        btn(t("backup"), "backup", "backup", "glass", model.mode !== "live")
      : btn(t("try"), "demo", "arrow", "lime")) +
    "</div></div></article>"
  );
}
function overview() {
  if (blank()) return hero();
  const battery = model.battery ?? model.batteryEstimate,
    used = model.total > 0 ? Math.max(0, model.total - model.free) : null;
  const stat = (key, value, suffix, v, color) =>
    "<section><label>" +
    icon(key) +
    t(key === "battery" && model.measuredAt ? "logged" : key) +
    "</label><strong>" +
    value +
    " <span>" +
    suffix +
    '</span></strong><div class="bar ' +
    color +
    '"><i style="width:' +
    Math.min(100, v) +
    '%"></i></div>' +
    (key === "battery" && model.measuredAt
      ? '<div class="measured">' + esc(model.measuredAt) + "</div>"
      : "") +
    "</section>";
  const cards =
    stat(
      "battery",
      battery ?? "—",
      battery == null ? "" : "%",
      battery || 0,
      "green",
    ) +
    stat(
      "storage",
      used === null ? "—" : used.toFixed(1),
      used === null ? "" : "/ " + model.total.toFixed(0) + " GB",
      used ? (100 * used) / model.total : 0,
      "dark",
    ) +
    "<section><label>" +
    icon("fit") +
    t("fit") +
    '</label><strong class="ok">' +
    t("good") +
    icon("check") +
    '</strong><div class="verified">' +
    t("fields") +
    " <b>" +
    editable().length +
    " / " +
    model.fields.length +
    "</b></div></section>";
  const list = [
    ["display", "backlight"],
    ["units", "distance"],
    ["sleep", "sleep"],
    ["sync", "sync"],
  ].filter((pair) => editable().some((f) => f.key === pair[1]));
  return (
    hero() +
    "<h3>" +
    t("status") +
    '</h3><div class="stats">' +
    cards +
    "</div>" +
    (list.length
      ? "<h3>" +
        t("quick") +
        '</h3><div class="quick">' +
        list
          .map(
            ([name, k]) =>
              '<button data-action="jump:' +
              k +
              '">' +
              icon(name) +
              t(name) +
              icon("arrow") +
              "</button>",
          )
          .join("") +
        "</div>"
      : "")
  );
}
function editor() {
  const keys = [...new Set(editable().map((f) => f.group))];
  if (!keys.includes(group)) group = keys[0];
  const fields = editable().filter((f) => f.group === group);
  const rows = fields
    .map((f) => {
      let v = edits[f.key] ?? f.value;
      const control = f.time
        ? '<input type="time" data-field="' +
          f.key +
          '" value="' +
          val(f, v) +
          '" required>'
        : '<select data-field="' +
          f.key +
          '">' +
          f.options
            .map(
              (x, n) =>
                '<option value="' +
                n +
                '" ' +
                (n === v ? "selected" : "") +
                ">" +
                esc(x) +
                "</option>",
            )
            .join("") +
          "</select>";
      return (
        '<label class="setting ' +
        (f.key in edits ? "changed" : "") +
        '"><span>' +
        esc(f.label) +
        (f.key in edits
          ? "<small>" + esc(val(f)) + " → " + esc(val(f, v)) + "</small>"
          : "") +
        "</span>" +
        control +
        "</label>"
      );
    })
    .join("");
  const switcher =
    '<div class="tabs">' +
    keys
      .map((k, i) => btn(k, "group:" + i, "", k === group ? "chosen" : ""))
      .join("") +
    "</div>";
  const presets = fields.some((f) =>
    ["distance", "speed", "elev", "temperature", "height", "weight"].includes(
      f.key,
    ),
  )
    ? '<div class="row presets">' +
      btn(t("metric"), "metric") +
      btn(t("imperial"), "imperial") +
      "</div>"
    : "";
  let count = Object.keys(edits).length;
  return (
    switcher +
    '<article class="paper">' +
    presets +
    (rows || t("limited")) +
    '</article><div class="dock"><div><b>' +
    t("pending") +
    "  ·  " +
    count +
    "</b><p>" +
    esc(isDemo() ? t("only") : model.send ? t("warn") : t("locked")) +
    '</p></div><div class="row">' +
    btn(t("discard"), "discard", "", "", !count) +
    btn(t("save"), "draft", "backup", "", isDemo() || (!count && !dirty)) +
    btn(t("review"), "preview", "check", "solid", !count) +
    "</div></div>"
  );
}
function review(bytes) {
  const rows = editable()
    .filter((f) => f.key in edits)
    .map(
      (f) =>
        '<div class="setting"><span>' +
        esc(f.label) +
        "</span><b>" +
        esc(val(f)) +
        " → " +
        esc(val(f, edits[f.key])) +
        "</b></div>",
    )
    .join("");
  const modal = $("#modal");
  modal.innerHTML =
    "<h3>" +
    t("review") +
    "</h3><p>" +
    t("ready") +
    " " +
    t("bytes") +
    " · " +
    bytes +
    "</p>" +
    rows +
    "<p>" +
    esc(isDemo() ? t("only") : model.send ? t("warn") : t("locked")) +
    '</p><div class="row">' +
    btn(t("cancel"), "close") +
    btn(t("apply"), "apply", "arrow", "solid", !model.send || isDemo()) +
    "</div>";
  modal.showModal();
}
function history() {
  return (
    "<p>" +
    t("encrypted") +
    '</p><div class="row">' +
    btn(t("backup"), "backup", "backup", "solid", model.mode !== "live") +
    btn(
      fullHistory ? t("history") : t("open"),
      "fullHistory",
      "history",
      "",
      (model.snapshots?.length || 0) <= 8,
    ) +
    '</div><article class="paper">' +
    (model.snapshots
      ?.slice(0, fullHistory ? 100 : 8)
      .map(
        (row, i) =>
          '<div class="setting"><b>' +
          esc(row.date) +
          "</b><span>" +
          t("files") +
          " · " +
          row.files +
          "</span>" +
          btn(
            t("restore") + " · " + Object.keys(row.diff).length,
            "restore:" + i,
            "",
            "",
            !Object.keys(row.diff).length,
          ) +
          "</div>",
      )
      .join("") || "<p>" + t("none") + "</p>") +
    "</article>"
  );
}
function diag() {
  const info = [
    [t("firm"), model.version],
    ["USB", model.transport],
    [t("apps"), model.apps],
    [t("appSettings"), model.appSettings],
    ...(model.measuredAt
      ? [[t("measured"), model.batteryEstimate + "% · " + model.measuredAt]]
      : []),
    [t("errors"), model.errors],
    [t("queue"), model.queue],
    ["FIT 2", model.canImport ? "✓" : "—"],
    ...(model.fields || [])
      .filter((f) => !f.editable)
      .map((f) => [f.label, val(f)]),
  ];
  return (
    '<article class="paper">' +
    info
      .map(
        ([k, v]) =>
          '<div class="setting">' +
          esc(k) +
          "<b>" +
          esc(v ?? "—") +
          "</b></div>",
      )
      .join("") +
    "</article>"
  );
}
let pane = "screen",
  scope = 1,
  lesson = 2,
  profileDraft = {},
  profileDirty = false,
  fullHistory = false;
const tr = (a, b, c) => [a, b, c][{ en: 0, ru: 1, lv: 2 }[lang] ?? 0];
const modes = () => [
  tr("Everyday", "Обычный", "Ikdiena"),
  tr("Activity", "Тренировка", "Aktivitāte"),
  tr("Sleep", "Сон", "Miegs"),
];
const topics = () => [
  tr("Brightness", "Яркость", "Spilgtums"),
  tr("Timeout", "Тайм-аут", "Taimauts"),
  tr("Always-on display", "Постоянный экран", "Vienmēr ieslēgts ekrāns"),
  tr("Wrist gesture", "Жест запястья", "Plaukstas žests"),
  tr("Wake on alert", "Экран при оповещении", "Ieslēgt ar paziņojumu"),
  tr("Phone notifications", "Уведомления телефона", "Tālruņa paziņojumi"),
  tr("App alerts", "Уведомления приложений", "Lietotņu paziņojumi"),
  tr("Messages", "Сообщения", "Ziņas"),
  tr("Calls", "Звонки", "Zvani"),
  tr("Notification duration", "Время показа уведомления", "Paziņojumu ilgums"),
];
const toggles = () => [
  tr("Off", "Выкл.", "Izslēgts"),
  tr("On", "Вкл.", "Ieslēgts"),
];
const selectBox = (id, labels, values, n, lock = false) =>
  "<select " +
  id +
  (lock ? " disabled" : "") +
  ">" +
  labels
    .map(
      (v, i) =>
        '<option value="' +
        values[i] +
        '" ' +
        (n === values[i] ? "selected" : "") +
        ">" +
        esc(v) +
        "</option>",
    )
    .join("") +
  "</select>";
const toolRow = (label, content) =>
  '<div class="setting"><span>' + esc(label) + "</span>" + content + "</div>";
function tools() {
  const live = model.mode === "live",
    allowed = live && model.clean;
  const tabs = ["screen", "alerts", "power", "faces", "calibrate"]
    .map((k) => btn(t(k), "pane:" + k, k, pane === k ? "chosen" : ""))
    .join("");
  let body = "";
  if (model.recover)
    body += btn(
      tr(
        "Recover original profile",
        "Восстановить исходный профиль",
        "Atjaunot sākotnējo profilu",
      ),
      "recover",
      "history",
      "solid",
    );
  if (["screen", "alerts", "calibrate"].includes(pane)) {
    body +=
      '<div class="row presets">' +
      modes()
        .map((name, i) =>
          btn(name, "scope:" + (i + 1), "", scope === i + 1 ? "solid" : ""),
        )
        .join("") +
      "</div>";
  }
  if (pane === "screen" || pane === "alerts") {
    const rules = (model.rules || []).filter(
      (r) =>
        r.key.startsWith(scope + ".") && r.topic < 5 === (pane === "screen"),
    );
    for (const r of rules) {
      const selected = profileDraft[r.key] ?? r.value;
      body += toolRow(
        r.label,
        selectBox(
          'data-profile="' + esc(r.key) + '" aria-label="' + esc(r.label) + '"',
          r.labels,
          r.codes,
          selected,
          !model.advanced,
        ),
      );
    }
    if (!rules.length)
      body +=
        "<p>" +
        tr(
          "No verified fields for this profile.",
          "Для этого профиля пока нет проверенных полей.",
          "Šim profilam nav pārbaudītu lauku.",
        ) +
        "</p>";
    if (model.advanced && model.profile) {
      const changes = Object.keys(profileDraft).length;
      body +=
        '<div class="row presets">' +
        btn(
          t("save") + " · " + changes,
          "profileSave",
          "backup",
          "",
          !profileDirty,
        ) +
        btn(t("discard"), "profileReset", "", "", !changes) +
        btn(
          t("apply"),
          "profileApply",
          "arrow",
          "solid",
          !changes || !model.direct,
        ) +
        "</div>";
      body +=
        "<p>" +
        tr(
          "Changes cover all three modes. Direct profile transfer requires --experimental-profiles. A transfer may reset alerts.",
          "Черновик общий для трёх режимов. Для прямой записи нужен запуск с --experimental-profiles. Настройки уведомлений могут сброситься.",
          "Melnraksts aptver visus trīs režīmus. Tiešai ierakstīšanai vajag --experimental-profiles. Paziņojumi var tikt atiestatīti.",
        ) +
        "</p>";
    }
  }
  if (pane === "calibrate") {
    if (model.learning) {
      body +=
        "<p>" +
        tr(
          "Change just the selected setting on the watch. Reconnect and refresh before comparing.",
          "Поменяй на часах только выбранную настройку. После подключения нажми «Обновить», затем сравни данные.",
          "Maini tikai izvēlēto iestatījumu. Pievieno pulksteni un atjauno pirms salīdzināšanas.",
        ) +
        "</p>" +
        btn(
          tr("Compare", "Сравнить", "Salīdzināt"),
          "learn",
          "check",
          "solid",
          !allowed,
        ) +
        btn(t("cancel"), "cancelLearn", "", "", !live);
    } else {
      const values =
        lesson === 0
          ? [0, 1, 2, 3]
          : lesson === 1
            ? [4, 8, 15, 30]
            : lesson === 9
              ? [10, 15, 30, 60]
              : [0, 1];
      const labels =
        lesson === 0
          ? [
              tr("Ultra low", "Минимальная", "Minimāls"),
              tr("Low", "Низкая", "Zems"),
              tr("Medium", "Средняя", "Vidējs"),
              tr("High", "Высокая", "Augsts"),
            ]
          : values.length === 2
            ? toggles()
            : values.map((n) => n + tr(" s", " с", " s"));
      body +=
        "<p>" +
        tr(
          "Select the current and target values. Record the baseline before changing one setting on the watch.",
          "Выбери текущее и новое значения. Сохрани исходное состояние до изменения одной настройки на часах.",
          "Izvēlies pašreizējo un jauno vērtību. Saglabā sākotnējo stāvokli pirms vienas izmaiņas pulkstenī.",
        ) +
        "</p>";
      body += toolRow(
        t("settings"),
        selectBox(
          'id="lesson"',
          topics(),
          topics().map((_, i) => i),
          lesson,
        ),
      );
      body +=
        toolRow(
          tr("Current", "Сейчас", "Pašlaik"),
          selectBox('id="oldValue"', labels, values, values[0]),
        ) +
        toolRow(
          tr("Target", "После изменения", "Jaunā vērtība"),
          selectBox('id="newValue"', labels, values, values[1]),
        );
      body += btn(
        tr(
          "Record baseline",
          "Запомнить исходное состояние",
          "Saglabāt sākumstāvokli",
        ),
        "startLearn",
        "calibrate",
        "solid",
        !allowed || !model.advanced || !model.profile,
      );
    }
  }
  if (pane === "faces") {
    body +=
      "<p>" +
      tr(
        "Choose a trusted .prg built for this exact model. A matching filename replaces the previous version.",
        "Выбирай доверенный .prg для этой модели. Файл с совпадающим именем заменит прежнюю версию.",
        "Izvēlies uzticamu .prg šim modelim. Vienāds faila nosaukums aizstās veco versiju.",
      ) +
      "</p>";
    body += btn(
      tr("Choose .prg", "Выбрать .prg", "Izvēlēties .prg"),
      "install",
      "open",
      "solid",
      !allowed || !model.install,
    );
    for (const name of model.faces || []) body += toolRow(name, icon("faces"));
  }
  if (pane === "power") {
    if (model.advanced && model.profile) {
      body +=
        '<div class="row presets">' +
        btn(
          tr("Economy · 4 s", "Экономный · 4 с", "Taupīgs · 4 s"),
          "preset:eco",
          "power",
        ) +
        btn(
          tr("Medium · 8 s", "Средняя яркость · 8 с", "Vidējs · 8 s"),
          "preset:normal",
          "screen",
        ) +
        "</div>";
      body +=
        "<p>" +
        tr(
          "Updates the everyday draft. Economy also disables AOD when calibrated.",
          "Меняет черновик обычного режима. Экономный вариант также отключает AOD, если он откалиброван.",
          "Maina ikdienas melnrakstu. Taupīgais režīms izslēdz arī kalibrētu AOD.",
        ) +
        "</p>";
    }
    if (model.energy != null)
      body += toolRow(
        t("power"),
        btn(
          toggles()[model.energy] + " → " + toggles()[1 - model.energy],
          "togglePower",
          "power",
          "solid",
          !model.send,
        ),
      );
    const step = model.calibration || 0;
    body +=
      "<p>" +
      tr(
        "Calibration requires three readings. Reconnect and refresh after each switch. Leave other settings unchanged.",
        "Калибровка требует трёх чтений. После каждой смены переподключи часы и нажми «Обновить». Другие параметры не меняй.",
        "Kalibrēšanai vajag trīs nolasījumus. Pēc katras izmaiņas pievieno un atjauno. Pārējos iestatījumus nemaini.",
      ) +
      "</p>";
    body += btn(
      step +
        1 +
        " / 3 · " +
        tr("Record", "Записать состояние", "Saglabāt stāvokli") +
        " · " +
        toggles()[step % 2],
      "calPower",
      "calibrate",
      "solid",
      !model.send,
    );
    if (step) body += btn(t("cancel"), "cancelPower", "", "", !live);
  }
  const metrics = model.usage || {};
  const labels = [
    topics()[0],
    topics()[0] + " · " + modes()[1],
    topics()[0] + " · " + modes()[2],
    topics()[3],
    topics()[3] + " · " + modes()[1],
    topics()[3] + " · " + modes()[2],
    topics()[1],
    topics()[1] + " · " + modes()[1],
    "AOD",
    tr("Since last charge", "После зарядки", "Kopš uzlādes"),
    t("alerts"),
    tr("Do not disturb", "Не беспокоить", "Netraucēt"),
    t("power"),
    tr("Backlight", "Подсветка", "Apgaismojums"),
    topics()[3],
  ];
  if (pane === "power" && Object.keys(metrics).length)
    body +=
      "<h3>" +
      t("diag") +
      "</h3>" +
      Object.entries(metrics)
        .map(([k, v]) => toolRow(labels[k], esc(v)))
        .join("");
  return (
    '<div class="tabs">' +
    tabs +
    "</div><p>" +
    tr(
      "Availability depends on the connected model and firmware.",
      "Доступность зависит от модели и прошивки подключённых часов.",
      "Pieejamība ir atkarīga no modeļa un programmaparatūras.",
    ) +
    '</p><article class="paper">' +
    body +
    "</article>"
  );
}
/*STUDIO*/
function render() {
  $("#app").classList.toggle("editing", page === "studio");
  if (page === "studio") {
    const listTop = $(".pieceList")?.scrollTop || 0;
    const top = $(".inspector")?.scrollTop || 0;
    $("#app").innerHTML = studio();
    $(".inspector").scrollTop = top;
    if ($(".pieceList")) {
      $(".pieceList").scrollTop = listTop;
      $(".pieceList .selected")?.scrollIntoView({ block: "nearest" });
    }
    repaint();
    return;
  }
  const old = $("main")?.scrollTop || 0;
  document.documentElement.lang = lang;
  const menu = ["overview", "settings", "studio", "history", "diag", "tools"]
    .map((k) =>
      btn(
        t(k),
        k,
        k,
        k === page ? "active" : "",
        blank() &&
          k !== "studio" &&
          k !== "overview" &&
          k !== "tools" &&
          k !== "diag",
      ),
    )
    .join("");
  const picker =
    '<label class="picker">' +
    icon("language") +
    '<select id="lang" aria-label="' +
    t("language") +
    '">' +
    ["auto", "en", "ru", "lv"]
      .map(
        (l, i) =>
          '<option value="' +
          l +
          '" ' +
          (choice === l ? "selected" : "") +
          ">" +
          [t("auto"), "English", "Русский", "Latviešu"][i] +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const status =
    '<span class="status ' +
    model.mode +
    '"><i></i>' +
    esc(t(model.mode)) +
    "</span>";
  $("#app").innerHTML =
    '<aside><div class="brand">' +
    logo +
    "WristQuay</div><small>" +
    t("device") +
    "</small><nav>" +
    menu +
    "</nav><footer>" +
    picker +
    '<div class="version">' +
    t("official") +
    '<br>v3.3.0 &nbsp; / &nbsp; Windows</div></footer></aside><main><div class="content"><header><h1>' +
    t(page) +
    '</h1><div class="row">' +
    status +
    btn(t(isDemo() ? "exit" : "refresh"), "scan", isDemo() ? "x" : "refresh") +
    "</div></header>" +
    (model.message ? '<p class="message">' + esc(model.message) + "</p>" : "") +
    { overview, settings: editor, history, tools, diag }[page]() +
    "</div></main>";
  $("main").scrollTop = old;
}
function go(name) {
  page = name;
  render();
  $("main").scrollTop = 0;
}
function confirmLeave() {
  return !(dirty || profileDirty) || confirm(t("lose"));
}
document.addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.id === "lang") {
    if (!confirmLeave()) {
      el.value = choice;
      return;
    }
    dirty = false;
    send("language", { language: el.value });
    return;
  }
  if (el.id === "lesson") {
    lesson = Number(el.value);
    render();
    return;
  }
  if (el.dataset.profile) {
    const key = el.dataset.profile,
      rule = model.rules.find((r) => r.key === key);
    if (Number(el.value) === rule.value) delete profileDraft[key];
    else profileDraft[key] = Number(el.value);
    profileDirty = true;
    render();
    return;
  }
  if (!el.dataset.field) return;
  const f = editable().find((f) => f.key === el.dataset.field);
  if (!f || !el.value) {
    render();
    return;
  }
  const value = f.time
    ? el.value
        .split(":")
        .reduce((n, x, i) => n + Number(x) * (i ? 60 : 3600), 0)
    : Number(el.value);
  setEdit(f, value);
  render();
  const ctrl = $('[data-field="' + f.key + '"]');
  if (ctrl) ctrl.focus({ preventScroll: true });
});
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button[data-action]");
  if (!el || el.disabled || request) return;
  const [action, arg] = el.dataset.action.split(":");
  if (action === "studio") {
    go(action);
    if (!studioState) send("studioList");
    return;
  }
  if (
    page === "studio" &&
    ![
      "overview",
      "settings",
      "history",
      "tools",
      "diag",
      "scan",
      "demo",
    ].includes(action)
  ) {
    studioAction(action, arg);
    return;
  }
  if (["overview", "settings", "history", "tools", "diag"].includes(action))
    return go(action);
  if (["backup", "demo", "scan"].includes(action)) {
    if (confirmLeave()) send(action);
    return;
  }
  if (action === "jump") {
    group = editable().find((f) => f.key === arg)?.group;
    return go("settings");
  }
  if (action === "group") {
    group = [...new Set(editable().map((f) => f.group))][Number(arg)];
    return go("settings");
  }
  if (action === "metric" || action === "imperial") {
    editable()
      .filter((f) =>
        [
          "distance",
          "speed",
          "elev",
          "temperature",
          "weight",
          "height",
        ].includes(f.key),
      )
      .forEach((f) => setEdit(f, action === "metric" ? 0 : 1));
    return render();
  }
  if (action === "pane") {
    pane = arg;
    return render();
  }
  if (action === "scope") {
    scope = Number(arg);
    return render();
  }
  if (action === "fullHistory") {
    fullHistory = !fullHistory;
    return render();
  }
  if (action === "preset" && model.advanced && model.profile) {
    const target = arg === "eco" ? [1, 4, 0] : [2, 8];
    for (const rule of model.rules) {
      const value = target[rule.topic];
      if (!rule.key.startsWith("1.") || !rule.codes.includes(value)) continue;
      if (rule.value === value) delete profileDraft[rule.key];
      else profileDraft[rule.key] = value;
    }
    pane = "screen";
    scope = 1;
    profileDirty = true;
    return render();
  }
  if (action === "profileReset") {
    profileDraft = {};
    profileDirty = true;
    return render();
  }
  if (action === "profileSave" || action === "profileApply") {
    if (action === "profileApply" && dirty && !confirm(t("lose"))) return;
    return send(action, { edits: profileDraft });
  }
  if (action === "startLearn" && confirmLeave())
    return send(action, {
      mode: scope,
      topic: lesson,
      from: Number($("#oldValue").value),
      to: Number($("#newValue").value),
    });
  if (
    [
      "recover",
      "install",
      "learn",
      "cancelLearn",
      "calPower",
      "togglePower",
      "cancelPower",
    ].includes(action) &&
    confirmLeave()
  )
    return send(action);
  if (action === "restore" && confirmLeave()) {
    loadDraft(model.snapshots[Number(arg)].diff);
    dirty = true;
    return go("settings");
  }
  if (action === "discard") {
    edits = {};
    dirty = Boolean(model.draft && Object.keys(model.draft).length);
    return render();
  }
  if (action === "close" || action === "apply") $("#modal").close();
  if (["preview", "draft", "apply"].includes(action)) send(action, { edits });
});
render();
send(window.startDemo ? "demo" : "scan");
