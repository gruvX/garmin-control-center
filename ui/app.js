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
  return (
    '<svg class="case" viewBox="-157 -157 314 314" aria-hidden="true"><defs>' +
    grad("metal", "494a46 c0bfb4 f3efe5 82837f b4b3ad 636660 2f3431", 26) +
    grad("link", "464844 a7aaa0 d2d2c9 969790 4b4e47", 85) +
    grad("edge", "fefcf0 96978e 474942 c3c4ba f8f4e3 595953 383a35", 57) +
    grad("rim", "aeaFA8 77796f 494a44 96978d dbd9ce 63635a", 123) +
    grad("glass", "333c36 111a18 090f0d 111813", 65) +
    '<pattern id="grain" width="1" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><path d="M0 0H1" stroke="#fff" opacity=".17" stroke-width="1"/></pattern></defs>' +
    "<g>" +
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
    "</g></svg>"
  );
}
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
  tools: ["Profiles & service", "Профили и сервис", "Profili un apkope"],
  about: ["About", "О приложении", "Par lietotni"],
  browser: [
    "Cannot open browser",
    "Не удалось открыть браузер",
    "Nevar atvērt pārlūku",
  ],
  verifyWatch: [
    "Verify with watch",
    "Сверить с часами",
    "Salīdzināt ar pulksteni",
  ],
  checkSteps: ["Finish verification", "Завершить сверку", "Pabeigt pārbaudi"],
  changedUSB: ["USB changed", "Подключение изменилось", "USB izmaiņas"],
  diag: ["Diagnostics", "Диагностика", "Diagnostika"],
  device: ["Workspace", "Устройство", "Ierīce"],
  local: ["Local storage", "Локально", "Lokāli"],
  language: ["Language", "Язык", "Valoda"],
  auto: ["Windows default", "Как в Windows", "Kā Windows"],
  demo: ["Demo mode", "Деморежим", "Demonstrācija"],
  live: ["Connected", "Подключено", "Savienots"],
  limited: ["Read only", "Только чтение", "Tikai lasīšana"],
  offline: [
    "Watch disconnected",
    "Часы не подключены",
    "Pulkstenis nav pievienots",
  ],
  empty: ["No watch connected", "Часы не подключены", "Nav savienojuma"],
  error: ["Connection issue", "Ошибка подключения", "Savienojuma kļūda"],
  refresh: ["Refresh", "Обновить", "Atjaunot"],
  exit: ["Exit demo", "Выйти из демо", "Iziet no demonstrācijas"],
  connect: ["Connect your watch", "Подключи часы", "Pievieno pulksteni"],
  intro: [
    "To edit settings, connect a USB data cable and select file transfer on the watch. If needed, click Refresh.",
    "Чтобы изменить настройки, подключи часы USB-кабелем с передачей данных. На часах выбери передачу файлов. Если часы не появились, нажми «Обновить».",
    "Lai mainītu iestatījumus, pievieno USB datu kabeli un izvēlies failu pārsūtīšanu. Ja vajag, spied Atjaunot.",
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
  review: ["Review changes", "Посмотреть правки", "Pārskatīt izmaiņas"],
  save: ["Save draft", "Сохранить", "Saglabāt"],
  discard: ["Reset", "Сбросить", "Atiestatīt"],
  apply: ["Send to watch", "Отправить на часы", "Sūtīt uz pulksteni"],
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
    "Check the draft before sending. Import is experimental.",
    "Сначала проверь черновик. Импорт экспериментальный.",
    "Pirms sūtīšanas pārskati melnrakstu. Imports ir eksperimentāls.",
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
  firmware: ["Installed software", "Версия ПО", "Programmatūra"],
};
const icons = {
  about: "M12 3a9 9 0 1 1-.01 0M12 7.5v.1M10.5 11H12v5h1.5",
  heart: "M12 21 3.8 12.7C-1 7 6 0 12 6.7 18 0 25 7 20.2 12.7Z",
  usbCable:
    "M7 3v5m6-5v5M5 8h10v3a5 5 0 0 1-10 0ZM10 16v2a3 3 0 1 0 6 0v-2a3 3 0 0 1 3-3h2",
  studio:
    "M8 3V1h8v2M8 21v2h8v-2 M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18 M12 7v5l3 2",
  copy: "M9 8h11v13H9zM5 16H3V3h12v2",
  build: "M8 5l-6 7 6 7M16 5l6 7-6 7M14 4l-4 16",
  overview: "M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z",
  settings:
    "M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m7 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
  history: "M4 5v5h5M4 10a8.6 8.6 0 1 1 1.4 7M12 7v5l3 2",
  tools: "M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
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
  '<svg viewBox="0 0 42 38" width="36" height="34" fill="none" aria-hidden="true"><path d="M3 9 11 30 20 9 28 30 38 5" stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="37" cy="29" r="3" fill="#ff985a"/></svg>';
function toast(s) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = s;
  $("#notice").className = "show";
  noticeTimer = setTimeout(() => ($("#notice").className = ""), 5200);
}
function send(cmd, extra = {}) {
  if (request) return;
  request = cmd;
  if (cmd === "preferences") {
    window.ipc.postMessage(JSON.stringify({ cmd, ...extra }));
    return;
  }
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
    if (["usb", "multiple"].includes(reply.error) && last !== "scan") {
      model.stale = true;
      model.send = model.direct = model.clean = false;
      render();
    }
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
  if (r.mode === "exported") {
    toast(
      tr(
        "PNG saved in Studio / Previews",
        "PNG сохранён в Studio / Previews",
        "PNG saglabāts Studio / Previews",
      ),
    );
    return;
  }
  if (r.mode === "preferences") return;
  if (r.preferences) {
    prefs = r.preferences;
    applyPrefs();
  }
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
    render();
    toast(t("saved"));
    return;
  }
  if (r.mode === "cancelled" || r.mode === "opened") return;
  if (r.mode === "sent") {
    model.send = model.clean = model.direct = false;
    model.message = "";
    model.transfer = r.transfer;
    oldEdits = [];
    futureEdits = [];
    filterMode = "";
    model.queue = null;
    model.stale = false;
    model.previous = null;
    edits = {};
    dirty = false;
    model.draft = {};
    page = "overview";
    render();
    $("main").scrollTop = 0;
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
  oldEdits = [];
  futureEdits = [];
  filterMode = "";
  readAt = new Date().toLocaleTimeString(
    lang === "lv" ? "lv-LV" : lang === "ru" ? "ru-RU" : "en-GB",
  );
  profileDraft = { ...(r.profileDraft || {}) };
  profileDirty = false;
  if (!keep || !dirty || !same) loadDraft(r.draft);
  else {
    loadDraft(edits);
    dirty = true;
  }
  if (
    last === "demo" ||
    (blank() && page === "history") ||
    (last === "scan" && model.transfer && page !== "about")
  ) {
    page = "overview";
    group = "";
  }
  if (last === "language") group = "";
  render();
  if (model.transfer && page === "overview") $("main").scrollTop = 0;
  if (last === "backup") toast(t("backed"));
  if (last === "studioDeploy")
    toast(
      tr(
        "Transferred and verified",
        "Файл передан и проверен",
        "Fails nosūtīts un pārbaudīts",
      ),
    );
  if (["install", "learn", "recover"].includes(last)) toast(t("good"));
  if (window.openStudio && last === "demo") {
    window.openStudio = false;
    go("studio");
    send("studioList");
    return;
  }
  if (window.checkUI && isDemo() && $(".watch") && editable().length === 27) {
    go("settings");
    setEdit(
      editable().find((f) => f.key === "time"),
      0,
    );
    send("preview", { edits });
  }
};

const fieldNotes = {
  0: [
    "Screen intensity in this mode.",
    "Интенсивность подсветки в этом режиме.",
    "Ekrāna spilgtums šajā režīmā.",
  ],
  1: [
    "Delay before the display dims.",
    "Через какое время экран потускнеет.",
    "Laiks līdz ekrāna aptumšošanai.",
  ],
  2: [
    "Keep a dimmed face visible at rest. Uses more power.",
    "Оставлять приглушённый циферблат в покое. Увеличивает расход заряда.",
    "Rādīt aptumšotu ciparnīcu miera stāvoklī. Patērē vairāk enerģijas.",
  ],
  3: [
    "Wake the screen when you raise your wrist.",
    "Включать экран при поднятии запястья.",
    "Aktivizēt ekrānu, paceļot roku.",
  ],
  4: [
    "Light up the display for incoming alerts.",
    "Подсвечивать экран при новом оповещении.",
    "Ieslēgt ekrānu, saņemot paziņojumu.",
  ],
  5: [
    "Allow alerts from the paired phone in this mode.",
    "Разрешать оповещения с телефона в этом режиме.",
    "Atļaut tālruņa paziņojumus šajā režīmā.",
  ],
  6: [
    "Show app alerts from your phone.",
    "Показывать оповещения приложений телефона.",
    "Rādīt tālruņa lietotņu paziņojumus.",
  ],
  7: [
    "Show incoming message alerts.",
    "Показывать оповещения о новых сообщениях.",
    "Rādīt jaunu ziņu paziņojumus.",
  ],
  8: [
    "Signal incoming calls on your watch.",
    "Оповещать о входящих звонках на часах.",
    "Ziņot par ienākošajiem zvaniem.",
  ],
  9: [
    "How long an alert stays on screen.",
    "Как долго уведомление остаётся на экране.",
    "Cik ilgi ekrānā redzams paziņojums.",
  ],
  time: [
    "Choose the clock format on supported screens.",
    "Как часы показывают время на системных экранах.",
    "Laika formāts pulksteņa sistēmas ekrānos.",
  ],
  date: [
    "Choose which comes first, day or month.",
    "Что показывать первым в дате — день или месяц.",
    "Rādīt dienu vai mēnesi vispirms.",
  ],
  wrist: [
    "Select the wrist you wear the watch on for gestures.",
    "На какой руке носишь часы. Влияет на распознавание жестов.",
    "Uz kuras rokas nēsā pulksteni. Ietekmē žestu atpazīšanu.",
  ],
  move: [
    "Get a reminder after a long period of inactivity.",
    "Часы напомнят размяться после долгого перерыва в движении.",
    "Atgādinājums izkustēties pēc ilgstoša miera.",
  ],
  distance: [
    "Units for routes and distance travelled.",
    "В каких единицах показывать длину маршрута и пройденный путь.",
    "Maršruta un veiktās distances mērvienības.",
  ],
  speed: [
    "Speed units in activity data.",
    "В каких единицах показывать скорость на тренировке.",
    "Ātruma mērvienība treniņā.",
  ],
  elev: [
    "Units for altitude above sea level.",
    "Единицы высоты над уровнем моря.",
    "Augstums virs jūras līmeņa.",
  ],
  temperature: [
    "Temperature scale for weather and sensor readings.",
    "Шкала температуры для погоды и показаний датчиков.",
    "Temperatūras skala laikapstākļiem un sensoriem.",
  ],
  depth: [
    "Depth display units. Check the dive profile before use.",
    "Единицы глубины. Перед погружением проверь их в профиле на часах.",
    "Dziļuma vienības. Pirms niršanas pārbaudi tās pulkstenī.",
  ],
  weight: [
    "Units for body weight in your profile.",
    "В каких единицах показывать вес в профиле.",
    "Ķermeņa svara vienības profilā.",
  ],
  height: [
    "Units for your height in the user profile.",
    "Единицы роста в профиле пользователя.",
    "Auguma vienības lietotāja profilā.",
  ],
  sleep: [
    "Usual start of your sleep schedule in local time.",
    "Начало обычного периода сна по местному времени.",
    "Parastais gulētiešanas laiks pēc vietējā laika.",
  ],
  wake: [
    "End of the sleep schedule. Alarms are set separately.",
    "Конец периода сна. Будильник настраивается отдельно.",
    "Miega perioda beigas. Modinātāju iestata atsevišķi.",
  ],
  heartUnits: [
    "Show pulse in bpm or relative to maximum or reserve.",
    "Пульс в ударах в минуту, процентах от максимума или резерва.",
    "Pulss sitienos minūtē vai procentos no maksimuma vai rezerves.",
  ],
  powerUnits: [
    "Watts or percentage of functional threshold power (FTP).",
    "Мощность в ваттах или процентах от функционального порога (FTP).",
    "Vati vai procenti no funkcionālās sliekšņa jaudas (FTP).",
  ],
  backlight: [
    "Select what turns on the backlight. See Profiles for brightness.",
    "Что включает подсветку. Яркость по режимам смотри в «Профилях».",
    "Kas ieslēdz apgaismojumu. Spilgtumu skati profilos.",
  ],
  orientation: [
    "Rotate the interface on supported models.",
    "Поворот интерфейса на моделях с поддержкой этой функции.",
    "Saskarnes pagriešana atbalstītajos modeļos.",
  ],
  notificationOrientation: [
    "Rotate notification text independently of the main screen.",
    "Как поворачивать текст уведомлений относительно экрана.",
    "Paziņojumu teksta orientācija ekrānā.",
  ],
  tap: [
    "Choose when the watch responds to taps.",
    "Когда часы реагируют на касания экрана.",
    "Kad pulkstenis reaģē uz pieskārieniem.",
  ],
  sensitivity: [
    "Higher sensitivity detects lighter touches.",
    "При высокой чувствительности легче срабатывают слабые касания.",
    "Lielāka jutība uztver vieglākus pieskārienus.",
  ],
  sync: [
    "How often the watch attempts to sync data.",
    "Как часто часы пытаются синхронизировать данные.",
    "Cik bieži pulkstenis mēģina sinhronizēt datus.",
  ],
  weather: [
    "Receive weather data during sync.",
    "Получать данные о погоде при синхронизации.",
    "Saņemt laikapstākļu datus sinhronizācijas laikā.",
  ],
  courses: [
    "Include saved courses during sync.",
    "Загружать сохранённые маршруты при синхронизации.",
    "Sinhronizēt saglabātos maršrutus.",
  ],
  workouts: [
    "Include planned workouts during sync.",
    "Загружать запланированные тренировки на часы.",
    "Ielādēt pulkstenī plānotos treniņus.",
  ],
  ephemeris: [
    "Refresh satellite predictions to speed up GPS acquisition.",
    "Обновлять данные о положении спутников для ускорения поиска GPS.",
    "Atjaunot satelītu datus ātrākai GPS uztveršanai.",
  ],
  activity: [
    "Track daily movement, including steps.",
    "Собирать данные о повседневной активности, включая шаги.",
    "Uzskaitīt ikdienas aktivitātes, tostarp soļus.",
  ],
  hrv: [
    "Record beat-to-beat intervals during activities.",
    "Записывать интервалы между ударами сердца во время занятий.",
    "Treniņā reģistrēt intervālus starp sirdspukstiem.",
  ],
  weatherAlerts: [
    "Alerts for changes in weather.",
    "Оповещения об изменениях погоды.",
    "Brīdinājumi par laikapstākļu izmaiņām.",
  ],
  hr: [
    "Wrist heart rate sensor mode.",
    "Режим работы датчика пульса на запястье.",
    "Plaukstas pulsa sensora režīms.",
  ],
  bluetooth: [
    "Wireless connection for nearby devices.",
    "Беспроводная связь с устройствами поблизости.",
    "Bezvadu savienojums ar tuvumā esošām ierīcēm.",
  ],
  threshold: [
    "Estimate the training threshold from activity data.",
    "Оценка порога по данным тренировок.",
    "Sliekšņa noteikšana pēc treniņu datiem.",
  ],
  group: [
    "See group members during a shared activity.",
    "Отображение участников совместной тренировки.",
    "Grupas dalībnieki kopīgā treniņā.",
  ],
};
function note(key) {
  return fieldNotes[key]
    ? '<span class="explain">' + esc(tr(...fieldNotes[key])) + "</span>"
    : "";
}

let presenceTimer,
  readAt = "";
function checkUSB() {
  if (isDemo()) return;
  if (request || $("#modal").open || page === "studio") {
    presenceTimer = setTimeout(checkUSB, 1200);
    return;
  }
  if (dirty || profileDirty) {
    model.stale = true;
    model.send = model.direct = model.clean = false;
    render();
  } else send("scan");
}
window.usbChanged = () => {
  clearTimeout(presenceTimer);
  presenceTimer = setTimeout(checkUSB, 800);
};
const pendingUSB = () => ["queued", "detached"].includes(model.transfer?.state);
function availability() {
  if (isDemo()) return t("only");
  if (model.stale)
    return tr(
      "USB changed. Save your draft and refresh.",
      "USB изменился. Сохрани черновик и обнови данные.",
      "USB savienojums mainījies. Saglabā melnrakstu un atjauno.",
    );
  if (model.mode === "offline")
    return tr(
      "Local draft only. Connect the watch to send.",
      "Черновик на компьютере. Для отправки подключи часы.",
      "Vietējs melnraksts. Pievieno pulksteni, lai nosūtītu.",
    );
  if (pendingUSB())
    return tr(
      "Verify the last transfer first.",
      "Сначала сверь предыдущую отправку.",
      "Vispirms pārbaudi iepriekšējo pārsūtīšanu.",
    );
  if (model.mode === "live" && !model.canImport)
    return tr(
      "This watch does not advertise settings import.",
      "Часы не сообщают о поддержке импорта настроек.",
      "Pulkstenis nenorāda iestatījumu importa atbalstu.",
    );
  return model.send ? t("warn") : t("locked");
}
function callout(title, body, ico = "display", cls = "") {
  return (
    '<div class="guide ' +
    cls +
    '"><span>' +
    icon(ico) +
    "</span><div><b>" +
    esc(title) +
    "</b><p>" +
    esc(body) +
    "</p></div></div>"
  );
}
function context() {
  if (
    page === "about" ||
    (page === "overview" &&
      !model.stale &&
      !model.profileDetached &&
      ["demo", "offline"].includes(model.mode))
  )
    return "";
  if (model.stale)
    return callout(
      t("changedUSB"),
      tr(
        "Save your draft, then refresh to identify the watch again.",
        "Сохрани черновик и нажми «Обновить», чтобы заново определить часы.",
        "Saglabā melnrakstu un atjauno datus, lai atpazītu pulksteni.",
      ),
      "refresh",
      "amber",
    );
  if (model.profileDetached)
    return callout(
      tr(
        "Profile awaiting verification",
        "Профиль ждёт сверки",
        "Profils gaida pārbaudi",
      ),
      tr(
        "When the watch face returns, reconnect the same watch in file transfer mode. Refresh to compare the profile.",
        "Когда появится циферблат, подключи эти же часы в режиме передачи файлов. Нажми «Обновить», чтобы сверить профиль.",
        "Kad parādās ciparnīca, pievieno to pašu pulksteni failu pārsūtīšanas režīmā. Atjauno datus, lai salīdzinātu profilu.",
      ),
      "sync",
    );
  if (pendingUSB() && page === "overview") return "";
  if (model.mode === "offline")
    return callout(
      t("offline") +
        " · " +
        tr("Saved copy", "Сохранённая копия", "Saglabāta kopija"),
      tr(
        "Save a draft here. To change the watch, connect it via USB, select file transfer and refresh.",
        "Здесь можно сохранить черновик. Чтобы изменить настройки на часах, подключи их по USB, выбери передачу файлов и нажми «Обновить».",
        "Vari saglabāt melnrakstu. Lai mainītu iestatījumus pulkstenī, pievieno to ar USB, izvēlies failu pārsūtīšanu un atjauno datus.",
      ),
      "usbCable",
      "amber",
    );
  if (isDemo()) return callout(t("demo"), t("only"), "studio");
  if (model.mode === "limited")
    return callout(
      t("limited"),
      tr(
        "USB detected. Unlock the watch and select file transfer, then refresh.",
        "Часы обнаружены. Разблокируй их, выбери передачу файлов и обнови данные.",
        "Pulkstenis atrasts. Atbloķē to, izvēlies failu pārsūtīšanu un atjauno datus.",
      ),
      "usbCable",
      "amber",
    );
  if (page !== "overview" && blank())
    return callout(t(model.mode), t("intro"), "usbCable", "amber");
  if (pendingUSB())
    return (
      '<div class="returnStep">' +
      btn(t("checkSteps"), "overview", "sync") +
      "</div>"
    );
  return "";
}
function compareFields(data) {
  const rows = data.items
    .map((item) => {
      const { key, expected, actual } = item,
        f = model.fields?.find((f) => f.key === key);
      const show = (n) =>
        n == null
          ? tr("Unavailable", "Не прочитано", "Nav datu")
          : key === "power"
            ? toggles()[n]
            : f
              ? val(f, n)
              : n;
      const done = ["verified", "mismatch"].includes(data.state);
      return (
        '<div class="diff"><b>' +
        esc(f?.label || (key === "power" ? t("power") : key)) +
        "</b><span>" +
        esc(show(expected)) +
        "</span>" +
        (done
          ? '<span class="' +
            (expected === actual ? "match" : "miss") +
            '">' +
            icon(expected === actual ? "check" : "x") +
            esc(show(actual)) +
            "</span>"
          : "") +
        "</div>"
      );
    })
    .join("");
  return (
    '<div class="compare"><div class="diff"><span>' +
    t("settings") +
    "</span><span>" +
    tr("Sent", "Отправлено", "Nosūtīts") +
    "</span><span>" +
    (!pendingUSB() ? tr("Read back", "На часах", "Pulkstenī") : "") +
    "</span></div>" +
    rows +
    "</div>"
  );
}
function progressPanel() {
  const data = model.transfer;
  if (!data) return "";
  if (model.stale) return "";
  if (model.unverifiedFile)
    return callout(
      t("locked"),
      tr(
        "The queued file could not be verified. Wait for transfers to finish, then refresh. Do not send again.",
        "Файл в очереди не удалось сверить. Дождись конца передачи и нажми «Обновить». Не отправляй настройки повторно.",
        "Neizdevās pārbaudīt rindas failu. Gaidi pārsūtīšanas beigas un atjauno. Nesūti vēlreiz.",
      ),
      "diag",
      "amber",
    );
  const detached = data.state === "detached",
    ok = data.state === "verified";
  const titles = [
    tr(
      "Copied via USB. Waiting for the watch",
      "Файл записан. Часы ещё не подтвердили настройки",
      "Fails ierakstīts. Gaida apstiprinājumu",
    ),
    tr(
      "USB disconnected. Wait for the watch face",
      "USB отключён. Дождись циферблата",
      "USB atvienots. Sagaidi ciparnīcu",
    ),
    tr(
      "All changes confirmed",
      "Все изменения подтверждены",
      "Visas izmaiņas apstiprinātas",
    ),
    tr(
      "Some changes are unconfirmed",
      "Не все изменения подтверждены",
      "Dažas izmaiņas nav apstiprinātas",
    ),
  ];
  const steps = [
    [
      tr("Disconnect safely", "Отсоедини часы", "Atvieno pulksteni"),
      tr(
        "If there is no active transfer, safely eject now. If Windows or Garmin Express is updating the watch, wait for it to finish first.",
        "Если передачи нет, можно безопасно извлечь часы сейчас. Если идёт обновление или копирование, дождись его окончания в Garmin Express или Windows.",
        "Ja Garmin Express vai Windows kopē failus vai atjauninājumus, pagaidi, līdz tas beidzas. Citādi vari droši atvienot tūlīt.",
      ),
    ],
    [
      tr("Wait for the watch face", "Дождись циферблата", "Sagaidi ciparnīcu"),
      tr(
        "The watch processes changes after leaving USB mode. When the normal face returns and updates finish, no extra wait is needed.",
        "Часы обрабатывают файл при выходе из USB. Как только обновления завершились и появился обычный циферблат, ждать больше не нужно.",
        "Pulkstenis apstrādā failu pēc iziešanas no USB režīma. Kad atjauninājumi pabeigti un redzama ciparnīca, ilgāk nav jāgaida.",
      ),
    ],
    [
      tr("Reconnect to verify", "Подключи для сверки", "Pievieno pārbaudei"),
      tr(
        "Use file transfer on the same watch. WristQuay reads the values again. If this screen stays open, use the button below. Nothing will be resent.",
        "Подключи эти же часы в режиме передачи файлов. WristQuay заново прочитает значения. Если экран не сменился, нажми кнопку ниже. Повторной отправки не будет.",
        "Pievieno to pašu pulksteni failu pārsūtīšanas režīmā. WristQuay nolasīs vērtības. Ja ekrāns nemainās, spied pogu zemāk. Nekas netiks sūtīts atkārtoti.",
      ),
    ],
  ];
  const index = pendingUSB() ? Number(detached) : ok ? 2 : 3;
  return (
    '<article class="transfer ' +
    (ok ? "good" : index === 3 ? "attention" : "") +
    '"><div class="transferTitle">' +
    icon(ok ? "fit" : index === 3 ? "diag" : "sync") +
    "<h3>" +
    titles[index] +
    "</h3></div><p>" +
    esc(model.name) +
    " · " +
    (pendingUSB()
      ? tr(
          "The file was copied. Verification requires a fresh read.",
          "Копия файла проверена по USB. Для подтверждения нужно прочитать настройки после импорта.",
          "Kopija pārbaudīta ar USB. Vērtības jānolasa pēc importa.",
        )
      : ok
        ? tr(
            "Read back from the watch and matched.",
            "Значения считаны с часов и совпали с отправленными.",
            "Nolasītās vērtības sakrīt.",
          )
        : tr(
            "Check the marked fields on the watch. Firmware may ignore an import.",
            "Проверь выделенные значения на часах. Прошивка могла пропустить часть настроек.",
            "Pārbaudi atzīmētās vērtības pulkstenī. Programmaparatūra var ignorēt importu.",
          )) +
    "</p>" +
    (pendingUSB()
      ? "<ol>" +
        steps
          .map(
            ([title, text], i) =>
              '<li class="' +
              (i === index ? "current" : i < index ? "passed" : "") +
              '"><span>' +
              (i < index ? icon("check") : i + 1) +
              "</span><div><b>" +
              title +
              "</b><p>" +
              text +
              "</p></div></li>",
          )
          .join("") +
        "</ol>" +
        btn(t("verifyWatch"), "scan", "refresh", "solid") +
        "<details><summary>" +
        t("pending") +
        " · " +
        data.items.length +
        "</summary>" +
        compareFields(data) +
        "</details>"
      : compareFields(data) +
        btn(t("settings"), "settings", "settings", "solid")) +
    "</article>"
  );
}

function editor() {
  if (blank()) return btn(t("try"), "demo", "studio");
  const keys = [...new Set(editable().map((f) => f.group))];
  if (!keys.includes(group)) group = keys[0];
  const fields = editable().filter((f) =>
    filterMode === "star"
      ? prefs.favorites.includes(f.key)
      : filterMode === "changes"
        ? f.key in edits
        : f.group === group,
  );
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
        '<div class="setting fieldLine ' +
        (f.key in edits ? "changed" : "") +
        '">' +
        ibDeck(
          t("starred") + " · " + f.label,
          "star:" + f.key,
          "star",
          prefs.favorites.includes(f.key),
        ) +
        '<label for="field-' +
        f.key +
        '">' +
        esc(f.label) +
        note(f.key) +
        (f.key in edits
          ? "<small>" + esc(val(f)) + " → " + esc(val(f, v)) + "</small>"
          : "") +
        "</label>" +
        ([
          "move",
          "weather",
          "courses",
          "workouts",
          "ephemeris",
          "activity",
          "hrv",
        ].includes(f.key) && f.options.length === 2
          ? binToggle(f, v)
          : control.replace(
              "data-field=",
              'id="field-' + f.key + '" data-field=',
            )) +
        "</div>"
      );
    })
    .join("");
  const switcher =
    '<div class="tabs">' +
    keys
      .map((k, i) =>
        btn(k, "group:" + i, "", !filterMode && k === group ? "chosen" : ""),
      )
      .join("") +
    "</div>";
  const presets =
    !filterMode &&
    fields.some((f) =>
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
    '<p class="lead">' +
    tr(
      "Common watch settings. Edits stay in your draft until you choose to send them.",
      "Общие настройки часов. Правки остаются в черновике, пока ты сам их не отправишь.",
      "Pulksteņa pamata iestatījumi. Izmaiņas paliek melnrakstā līdz nosūtīšanai.",
    ) +
    "</p>" +
    switcher +
    editorBar() +
    '<article class="paper">' +
    presets +
    (rows ||
      "<p>" +
        (filterMode === "star"
          ? tr(
              "Use the star beside a setting to pin it here.",
              "Нажми на звезду рядом с настройкой, чтобы закрепить её здесь.",
              "Nospied zvaigznīti pie iestatījuma, lai to šeit piespraustu.",
            )
          : filterMode === "changes"
            ? tr(
                "No draft edits",
                "В черновике нет изменений",
                "Melnrakstā nav izmaiņu",
              )
            : t("limited")) +
        "</p>") +
    '</article><div class="dock"><div><b>' +
    t("pending") +
    "  ·  " +
    count +
    "</b><p>" +
    esc(availability()) +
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
    "</p>" +
    rows +
    (model.send
      ? "<p>" +
        tr(
          "After sending, disconnect USB to let the watch import the file. Reconnect once the watch face returns to verify each value.",
          "После отправки отключи USB, чтобы часы обработали файл. Когда появится циферблат, подключи часы снова для проверки каждого значения.",
          "Pēc nosūtīšanas atvieno USB, lai pulkstenis apstrādā failu. Kad redzama ciparnīca, pievieno vēlreiz, lai pārbaudītu vērtības.",
        ) +
        "</p>"
      : "") +
    "<p>" +
    esc(availability()) +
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
    btn(
      t("backup"),
      "backup",
      "backup",
      "solid",
      model.mode !== "live" || model.stale,
    ) +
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
            t("compare") + " · " + Object.keys(row.diff).length,
            "compare:" + i,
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
  const b = model.battery ?? model.batteryEstimate,
    hasSpace = model.total > 0 && model.free != null,
    gb = (n) => n.toFixed(1) + " GB";
  const snap = model.snapshots || [],
    stats = model.usage || {},
    local = model.mode === "offline";
  const card = (title, ico, rows, hint = "") =>
    '<section class="infoBox"><h3>' +
    icon(ico) +
    title +
    "</h3>" +
    rows
      .filter((x) => x[1] != null)
      .map(
        ([k, v, detail]) =>
          '<div class="infoRow"><span>' +
          esc(k) +
          (detail || "") +
          "</span><b>" +
          esc(v) +
          "</b></div>",
      )
      .join("") +
    (hint ? "<p>" + esc(hint) + "</p>" : "") +
    "</section>";
  const kpi = (title, val, pct, ico) =>
    "<div><label>" +
    icon(ico) +
    esc(title) +
    "</label><strong>" +
    esc(val ?? "—") +
    "</strong>" +
    (pct != null
      ? '<div class="bar green"><i style="width:' +
        Math.min(100, Math.max(0, pct)) +
        '%"></i></div>'
      : "") +
    "</div>";
  const readOnly = (model.fields || []).filter((f) => !f.editable);
  let head =
    '<p class="lead">' +
    tr(
      "Checks the last USB read, local copies and available logs. No changes are sent.",
      "Здесь собраны результаты чтения по USB, локальные копии и журналы. Проверка ничего не меняет на часах.",
      "USB nolasīšanas rezultāti, vietējās kopijas un žurnāli. Pārbaude neko nemaina pulkstenī.",
    ) +
    "</p>";
  if (!model.name) return head + btn(t("try"), "demo", "studio");
  const when = local ? snap[0]?.date : readAt;
  const kpis =
    '<div class="readings">' +
    (local
      ? ""
      : kpi(
          model.measuredAt ? t("logged") : t("battery"),
          b != null ? b + "%" : null,
          b,
          "battery",
        ) +
        kpi(
          tr("Free space", "Свободно", "Brīva vieta"),
          hasSpace ? gb(model.free) : null,
          hasSpace ? (100 * model.free) / model.total : null,
          "storage",
        )) +
    kpi(
      tr("Editable fields", "Доступно для правок", "Rediģējami lauki"),
      model.fields ? editable().length + " / " + model.fields.length : null,
      model.fields?.length
        ? (100 * editable().length) / model.fields.length
        : null,
      "settings",
    ) +
    kpi(t("history"), model.snapshots?.length, null, "history") +
    "</div>";
  let boxes = card(
    tr("Device", "Устройство", "Ierīce"),
    "display",
    [
      [tr("Model", "Модель", "Modelis"), model.name],
      [t("firm"), model.version],
      ["USB", model.transport],
      [
        local
          ? tr("Copy date", "Дата копии", "Kopijas datums")
          : tr("Read at", "Время чтения", "Nolasīts"),
        when,
      ],
      [
        tr("Storage used", "Занято", "Aizņemts"),
        hasSpace
          ? gb(Math.max(0, model.total - model.free)) + " / " + gb(model.total)
          : null,
      ],
      [t("measured"), model.measuredAt],
    ],
    model.measuredAt
      ? tr(
          "Battery from the log. The current level may differ.",
          "Заряд взят из журнала и мог измениться.",
          "Uzlāde ir no žurnāla un var būt mainījusies.",
        )
      : "",
  );
  boxes += card(
    tr("Transfer readiness", "Готовность к отправке", "Gatavība pārsūtīt"),
    "fit",
    [
      [
        tr("Settings file", "Файл настроек", "Iestatījumu fails"),
        blank() ? t("limited") : tr("Validated", "Проверен", "Pārbaudīts"),
      ],
      [
        tr("Import support", "Поддержка импорта", "Importa atbalsts"),
        model.canImport == null
          ? null
          : model.canImport
            ? tr("Declared", "Заявлена", "Norādīts")
            : tr("Unknown", "Не заявлена", "Nav norādīts"),
      ],
      [t("queue"), model.queue],
      [
        tr("Draft edits", "Правки в черновике", "Izmaiņas melnrakstā"),
        Object.keys(edits).length,
      ],
      [tr("Last backup", "Последняя копия", "Jaunākā kopija"), snap[0]?.date],
    ],
    model.send
      ? tr(
          "Ready for review. Each transfer needs confirmation.",
          "Можно проверить правки. Каждая отправка требует подтверждения.",
          "Var pārskatīt izmaiņas. Katra pārsūtīšana jāapstiprina.",
        )
      : availability(),
  );
  if (!local)
    boxes += card(
      tr("Apps and logs", "Приложения и журналы", "Lietotnes un žurnāli"),
      "diag",
      [
        [t("apps"), model.apps ?? "—"],
        [t("appSettings"), model.appSettings ?? "—"],
        [t("errors"), model.errors ?? "—"],
        ...(model.logs || []).map((x) => [x, "•"]),
      ],
      tr(
        "Counts non-empty log files, including old entries. A dash means no reading.",
        "Считаем непустые файлы журналов, включая старые записи. Прочерк означает, что данных нет.",
        "Skaitīti žurnālu faili ar ierakstiem, arī veciem. Svītra nozīmē, ka datu nav.",
      ),
    );
  if (readOnly.length)
    boxes += card(
      t("limited"),
      "settings",
      readOnly.map((f) => [f.label, val(f), note(f.key)]),
    );
  if (!local)
    boxes += card(
      tr("Usage log", "Журнал использования", "Lietošanas žurnāls"),
      "power",
      Object.entries(stats).map(([k, v]) => [usageLabels()[k], v]),
      Object.keys(stats).length
        ? tr(
            "Last recorded values, in the watch’s own format.",
            "Последняя запись в формате часов. Показатели могут отличаться от текущих.",
            "Pēdējais ieraksts pulksteņa formātā. Vērtības var būt mainījušās.",
          )
        : tr(
            "No readable usage data on this device.",
            "Часы не предоставили доступных данных об использовании.",
            "Nav pieejamu lietošanas datu.",
          ),
    );
  const receipt = model.transfer || model.previous;
  return (
    head +
    kpis +
    '<div class="infoGrid">' +
    boxes +
    "</div>" +
    (receipt
      ? '<section class="infoBox receipt"><h3>' +
        icon("sync") +
        tr("Most recent transfer", "Последняя отправка", "Pēdējā pārsūtīšana") +
        "</h3>" +
        (pendingUSB()
          ? btn(t("checkSteps"), "overview", "sync")
          : compareFields(receipt)) +
        "</section>"
      : "")
  );
}
function about() {
  const link = (ico, title, copy, button, action) =>
    '<section class="infoBox"><h3>' +
    icon(ico) +
    title +
    "</h3><p>" +
    copy +
    "</p>" +
    btn(button, action, "open") +
    "</section>";
  return (
    '<article class="summit aboutHero">' +
    watchStage() +
    '<div class="summitText"><small>WINDOWS x64  /  v4.0.0</small><h2>WristQuay</h2><p>' +
    tr(
      "An independent Garmin watch utility and watch face editor.",
      "Независимая программа для настройки часов Garmin и создания циферблатов.",
      "Neatkarīgs rīks Garmin pulksteņu iestatīšanai un ciparnīcu veidošanai.",
    ) +
    "</p>" +
    btn(
      tr("Project on GitHub", "Проект на GitHub", "Projekts GitHub"),
      "openRepo",
      "open",
      "lime",
    ) +
    '</div></article><div class="infoGrid aboutLinks">' +
    link(
      "heart",
      "GitHub Sponsors",
      tr(
        "Support gruvX voluntarily. If GitHub opens the author’s profile, sponsorship is not available yet. All features are free.",
        "Поддержать gruvX можно добровольно. Если GitHub открывает профиль автора, приём пожертвований ещё недоступен. Все функции бесплатны.",
        "Atbalsts gruvX ir brīvprātīgs. Ja GitHub atver autora profilu, ziedojumi vēl nav pieejami. Visas funkcijas ir bez maksas.",
      ),
      tr("Support the project", "Поддержать проект", "Atbalstīt projektu"),
      "openSponsors",
    ) +
    link(
      "diag",
      tr("Feedback", "Обратная связь", "Atsauksmes"),
      tr(
        "Report an issue or suggest an improvement. Include the model and firmware. Leave out personal files and serial numbers.",
        "Сообщи об ошибке или предложи улучшение. Укажи модель и прошивку. Личные файлы и серийный номер оставь у себя.",
        "Ziņo par kļūdu vai iesaki uzlabojumu. Norādi modeli un programmaparatūru. Nepievieno personīgos failus vai sērijas numuru.",
      ),
      "GitHub Issues",
      "openIssues",
    ) +
    '</div><p class="lead">gruvX / garmin-control-center · ' +
    t("official") +
    "</p>"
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
const toolRow = (label, content, topic) =>
  '<div class="setting"><span>' +
  esc(label) +
  note(topic) +
  "</span>" +
  content +
  "</div>";
function tools() {
  const live = model.mode === "live" && !model.stale,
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
        r.topic,
      );
    }
    if (!rules.length)
      body +=
        "<p>" +
        tr(
          "No verified settings for this mode. If supported, open Calibration to compare a single change on the watch.",
          "Для этого режима пока нет проверенных параметров. Если модель поддерживает обучение, открой «Калибровку» и сравни одну правку на часах.",
          "Šim režīmam nav pārbaudītu iestatījumu. Ja atbalstīts, atver kalibrēšanu un salīdzini vienu izmaiņu pulkstenī.",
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
  const descriptions = {
    screen: tr(
      "Set brightness, gestures and always-on display separately for daily use, workouts and sleep.",
      "Яркость, жесты и постоянный экран (AOD) отдельно для обычного режима, тренировки и сна.",
      "Spilgtums, žesti un vienmēr ieslēgts ekrāns ikdienai, treniņiem un miegam.",
    ),
    alerts: tr(
      "Choose which alerts reach the watch in each mode. Phone permissions still apply.",
      "Выбери уведомления для каждого режима. Разрешения на телефоне действуют отдельно.",
      "Izvēlies katra režīma paziņojumus. Jāņem vērā arī tālruņa atļaujas.",
    ),
    faces: tr(
      "Review installed files or add a trusted program built for this model. Design faces in Face Studio.",
      "Просмотр файлов и установка готового циферблата для этой модели. Для создания открой «Конструктор».",
      "Skati failus vai instalē programmai atbilstošu ciparnīcu. Veido ciparnīcas studijā.",
    ),
    power: tr(
      "Prepare a low-power profile or check the system battery saver if supported.",
      "Подготовь экономичный профиль или проверь системное энергосбережение, если модель его поддерживает.",
      "Sagatavo taupīgu profilu vai pārbaudi enerģijas taupīšanu, ja modelis to atbalsta.",
    ),
    calibrate: tr(
      "Compare one change made on the watch to identify a setting for this firmware.",
      "Сравниваем данные до и после одной ручной правки на часах, чтобы найти параметр для этой прошивки.",
      "Salīdzina vienu pulkstenī veiktu izmaiņu, lai atrastu iestatījumu šai programmaparatūrai.",
    ),
  };
  return (
    '<p class="lead">' +
    tr(
      "Mode-specific profiles and service tasks depend on the model and firmware. Edit everyday preferences in Settings.",
      "Здесь — отдельные режимы часов и обслуживание. Набор функций зависит от прошивки. Общие параметры меняй в «Настройках».",
      "Režīmu profili un apkope ir atkarīgi no modeļa un programmaparatūras. Pamata iestatījumus maini sadaļā Iestatījumi.",
    ) +
    '</p><div class="tabs">' +
    tabs +
    '</div><article class="paper">' +
    callout(t(pane), descriptions[pane], pane) +
    (blank() ? "" : body) +
    "</article>"
  );
}
function usageLabels() {
  return [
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
}
/*STUDIO*/
/*DECK*/
function render() {
  $("#app").classList.toggle("editing", page === "studio");
  if (page === "studio") {
    const listTop = $(".pieceList")?.scrollTop || 0;
    const top = $(".inspector")?.scrollTop || 0;
    lastDeck = "studio";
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
  $("#app").innerHTML = workspace();
  if (lastDeck !== page && motionOn()) $(".content").classList.add("arrive");
  lastDeck = page;
  drawDials();
  tickDial();
  const dock = $("main .dock");
  if (dock) {
    if (!dirty && !Object.keys(edits).length) dock.remove();
    else $("main").after(dock);
  }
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
  if (el.id === "motion") {
    prefs.motion = Number(el.value);
    remember();
    return;
  }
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
  saveStep();
  setEdit(f, value);
  render();
  const ctrl = $('[data-field="' + f.key + '"]');
  if (ctrl) ctrl.focus({ preventScroll: true });
});
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button[data-action]");
  if (!el || el.disabled || request) return;
  const [action, arg] = el.dataset.action.split(":");
  if (action === "expandDial") return inspectDial();
  if (action === "exitInspect") return $("#modal").close();
  if (action === "fromInspect") {
    $("#modal").close();
    return actionDeck("openDial");
  }
  if (action === "exportDial") return exportDial(arg);
  if (page !== "studio" && actionDeck(action, arg)) return;
  if (action === "flip") {
    const f = editable().find((f) => f.key === arg);
    if (!f || f.options.length !== 2) return;
    saveStep();
    setEdit(f, 1 - (edits[arg] ?? f.value));
    render();
    document.getElementById("field-" + arg)?.focus({ preventScroll: true });
    return;
  }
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
  if (["openRepo", "openIssues", "openSponsors"].includes(action))
    return send(action);
  if (
    ["overview", "settings", "history", "tools", "diag", "about"].includes(
      action,
    )
  )
    return go(action);
  if (["backup", "demo", "scan"].includes(action)) {
    if (confirmLeave()) send(action);
    return;
  }
  if (action === "jump") {
    filterMode = "";
    group = editable().find((f) => f.key === arg)?.group;
    go("settings");
    const target = document.getElementById("field-" + arg);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
    return;
  }
  if (action === "group") {
    filterMode = "";
    group = [...new Set(editable().map((f) => f.group))][Number(arg)];
    return go("settings");
  }
  if (action === "metric" || action === "imperial") {
    saveStep();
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
    saveStep();
    filterMode = "changes";
    loadDraft(model.snapshots[Number(arg)].diff);
    dirty = true;
    return go("settings");
  }
  if (action === "discard") {
    saveStep();
    edits = {};
    dirty = Boolean(model.draft && Object.keys(model.draft).length);
    return render();
  }
  if (action === "close" || action === "apply") $("#modal").close();
  if (["preview", "draft", "apply"].includes(action)) send(action, { edits });
});
render();
send(window.startDemo ? "demo" : "scan");
