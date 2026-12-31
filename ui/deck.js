// Dashboard, live dial catalogue and local workspace preferences.
const deckIcons = {
  find: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  star: "m12 2 3.1 6.3 7 1-5 5 1.2 7-6.3-3.4-6.3 3.4 1.2-7-5-5 7-1Z",
  next: "M9 5l7 7-7 7",
  prev: "m15 5-7 7 7 7",
  customize:
    "M12 3a9 9 0 1 0 0 18c3 0-1-6 3-6h2a5 5 0 0 0 4-5c0-4-4-7-9-7ZM7 11h.2M11 7h.2M16 9h.2",
  focus: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  tune: "M3 8h8m5 0h5M3 16h4m5 0h9M11 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M7 16a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
  undoEdit: "M4 5v6h6M4 11q4-6 10-5a8 8 0 0 1 1 15",
  redoEdit: "M20 5v6h-6m6 0q-4-6-10-5a8 8 0 0 0-1 15",
  archive: "M3 4H21V9H3ZM5 9v11h14V9M10 13h4",
  library: "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
  bolt: "M14 2 4 14h7l-1 8 10-13h-7Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
};
Object.assign(icons, deckIcons);
Object.assign(D, {
  library: ["Dial gallery", "Циферблаты", "Ciparnīcas"],
  find: [
    "Find a setting or action",
    "Поиск настроек и действий",
    "Meklēt iestatījumus un darbības",
  ],
  customize: ["Appearance", "Оформление", "Izskats"],
  starred: ["Favorites", "Избранное", "Izlase"],
  previewFace: ["Preview", "Примерить", "Priekšskatījums"],
  editFace: ["Edit in Studio", "В конструктор", "Atvērt studijā"],
  sample: [
    "Local time and sample metrics",
    "Время ПК и примеры показателей",
    "Datora laiks un datu paraugi",
  ],
  compare: ["Compare", "Сравнить", "Salīdzināt"],
  closePanel: ["Close", "Закрыть", "Aizvērt"],
  allFaces: ["See all", "Смотреть все", "Skatīt visas"],
  undoEdit: ["Undo", "Отменить правку", "Atsaukt"],
  redoEdit: ["Redo", "Повторить правку", "Atcelt atsaukšanu"],
  night: ["Always On", "Режим AOD", "Vienmēr ieslēgts"],
  activeMode: ["Active", "Активный", "Aktīvs"],
  noResult: ["Nothing found", "Ничего не найдено", "Nekas nav atrasts"],
});
let prefs = { theme: 0, motion: 0, compact: false, dial: 0, favorites: [] },
  nightPreview = false,
  filterMode = "",
  dialGroup = 0,
  oldEdits = [],
  futureEdits = [],
  lastDeck = "",
  searchIndex = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const motionOn = () =>
  prefs.motion === 1 || (prefs.motion === 0 && !reduced.matches);
function applyPrefs() {
  const el = document.documentElement;
  el.dataset.theme = ["fjord", "ember", "lilac", "ice"][prefs.theme];
  el.classList.toggle("still", !motionOn());
  el.classList.toggle("compact", prefs.compact);
}
reduced.addEventListener("change", applyPrefs);
function remember() {
  applyPrefs();
  send("preferences", { preferences: prefs });
}
const ibDeck = (key, action, ico, active = false, off = false) =>
  `<button class="iconKey ${active ? "chosen" : ""}" aria-label="${esc(key)}" title="${esc(key)}" data-action="${action}" ${off ? "disabled" : ""}>${icon(ico)}</button>`;
const kindNames = () => [
  tr("All", "Все", "Visas"),
  tr("Digital", "Цифровые", "Digitālās"),
  tr("Analog", "Стрелочные", "Analogās"),
  tr("Hybrid", "Гибридные", "Hibrīda"),
];
const dialTypes = [3, 1, 2, 1, 1, 1, 2, 1, 1];
const galleryFaces = [
  designer.example(true),
  preset(0),
  designer.example(false),
  designer.create(false),
  preset(1),
  preset(2),
  preset(3),
  preset(4),
  preset(5),
];
const selectedFace = () => galleryFaces[prefs.dial];
function watchStage() {
  return `<div class="scenery"></div><div class="watchStage" title="${esc(t("sample"))}">
 <div class="floatCase">${frameSVG.replace('class="case"', 'class="case watch"')}<canvas id="liveDial" width="466" height="466"></canvas><i class="reflection"></i></div></div>`;
}
function drawDials(all = true) {
  if (!["overview", "library", "about"].includes(page) || document.hidden)
    return;
  const live = $("#liveDial");
  if (live) designer.preview(live, selectedFace(), nightPreview, new Date());
  if (all)
    for (const cv of document.querySelectorAll("canvas[data-showcase]"))
      designer.preview(
        cv,
        galleryFaces[+cv.dataset.showcase],
        false,
        new Date(2026, 1, 16, 10, 9, 38),
      );
}
alpine.addEventListener("load", () => drawDials());
// Animate only the visible clock, never the entire workspace.
let nextTick;
function tickDial() {
  clearTimeout(nextTick);
  if (document.hidden || !$("#liveDial")) return;
  const active =
    !$("#modal").open && $(".summit")?.getBoundingClientRect().bottom > 0;
  if (active) drawDials(false);
  nextTick = setTimeout(
    tickDial,
    active &&
      motionOn() &&
      !nightPreview &&
      selectedFace().pro?.layers.some((p) => p.kind === "hand")
      ? 50
      : 1000,
  );
}
document.addEventListener("visibilitychange", tickDial);
document.addEventListener("visibilitychange", () => drawDials());
let cursorFrame;
document.addEventListener(
  "pointermove",
  (e) => {
    const panel = e.target.closest(".summit");
    if (!panel || !motionOn() || e.pointerType === "touch") return;
    cancelAnimationFrame(cursorFrame);
    cursorFrame = requestAnimationFrame(() => {
      const b = panel.getBoundingClientRect();
      panel.style.setProperty(
        "--dx",
        ((e.clientX - b.left) / b.width - 0.5).toFixed(3),
      );
      panel.style.setProperty(
        "--dy",
        ((e.clientY - b.top) / b.height - 0.5).toFixed(3),
      );
    });
  },
  { passive: true },
);
function showStatus() {
  const mode = model.stale ? "changedUSB" : model.mode;
  return `<span class="status ${mode}"><i></i>${esc(t(mode))}</span>`;
}
function hero(libraryMode = false) {
  const connected = model.mode === "live" && !model.stale,
    offline = model.mode === "offline";
  const name =
    model.name === "fenix 9 Pro - inReach, 51mm"
      ? "fēnix 9 Pro"
      : model.name || t("connect");
  const title = libraryMode ? selectedFace().name : name;
  let details = model.name
    ? [
        model.name === "fenix 9 Pro - inReach, 51mm" ? "inReach  •  51 mm" : "",
        model.version ? t("firm") + " " + model.version : "",
        connected ? model.transport?.replace(/\s*\/\s*/g, "/") : "",
      ]
        .filter(Boolean)
        .join("  •  ")
    : t("intro");
  const edit = btn(t("editFace"), "openDial", "studio", "lime");
  let actions = libraryMode
    ? edit +
      btn(t("night"), "aod", "sleep", nightPreview ? "glass enabled" : "glass")
    : blank()
      ? btn(t("refresh"), "scan", "refresh", "lime") +
        btn(t("try"), "demo", "studio", "glass")
      : btn(
          offline
            ? tr("View settings", "Открыть настройки", "Skatīt iestatījumus")
            : t("edit"),
          "settings",
          "settings",
          "lime",
        ) +
        (connected
          ? btn(t("backup"), "backup", "archive", "glass")
          : isDemo()
            ? btn(t("exit"), "scan", "x", "glass")
            : btn(t("refresh"), "scan", "refresh", "glass"));
  if (libraryMode)
    details = kindNames()[dialTypes[prefs.dial]] + "　/　" + t("sample");
  let hint = libraryMode
    ? ""
    : offline
      ? tr(
          "Saved copy. Connect via USB in file transfer mode to send changes.",
          "Сохранённая копия. Для отправки правок подключи часы по USB в режиме передачи файлов.",
          "Saglabāta kopija. Lai nosūtītu izmaiņas, pievieno pulksteni USB failu pārsūtīšanas režīmā.",
        )
      : isDemo()
        ? t("only")
        : "";
  return `<article class="summit ${hint ? "hinted" : ""}">${watchStage()}<div class="summitText">
 ${libraryMode ? '<div class="dialNav">' + ibDeck(tr("Previous", "Предыдущий", "Iepriekšējā"), "cycle:-1", "prev") + ibDeck(tr("Next", "Следующий", "Nākamā"), "cycle:1", "next") + "</div>" : showStatus()}
 <h2 class="${title.length > 16 ? "long" : ""}">${esc(title)}</h2><p>${esc(details)}</p>${hint ? "<p class='copyHint'>" + esc(hint) + "</p>" : ""}
 <div class="row">${actions}</div></div>
 <div class="dialActions">${libraryMode ? "" : ibDeck(t("night"), "aod", nightPreview ? "sun" : "sleep", nightPreview)}${ibDeck(t("previewFace"), "expandDial", "focus")}</div></article>`;
}
function meter(label, value, ico, ratio, goTo, color) {
  const n = ratio == null ? 0 : clip(ratio, 0, 1);
  return `<button class="instrument" data-action="${goTo}" style="--meter:${color}"><span class="meterIcon"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="3"/><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="${n * 132} 133" transform="rotate(-90 24 24)"/></svg>${icon(ico)}</span><span><small>${esc(label)}</small><b>${esc(value)}</b></span></button>`;
}
function overview() {
  const current = (model.mode === "live" || isDemo()) && !model.stale,
    b = model.battery ?? model.batteryEstimate,
    hasSpace = model.total > 0 && model.free != null;
  let stats = "";
  if (!blank() && !model.stale) {
    if (current) {
      stats =
        meter(
          t(model.measuredAt ? "logged" : "battery"),
          b == null ? "—" : b + "%",
          "bolt",
          b / 100,
          "diag",
          "#68e4c4",
        ) +
        meter(
          tr("Free space", "Свободно", "Brīva vieta"),
          hasSpace ? model.free.toFixed(1) + " GB" : "—",
          "storage",
          hasSpace ? model.free / model.total : 0,
          "diag",
          "#78bfff",
        );
    }
    stats += meter(
      tr("Editable", "Параметры", "Rediģējami"),
      editable().length + " / " + model.fields.length,
      "settings",
      editable().length / model.fields.length,
      "settings",
      "#b59aff",
    );
    if (!current)
      stats += meter(
        t("pending"),
        Object.keys(edits).length,
        "tune",
        null,
        "settings",
        "#66cee5",
      );
    stats += meter(
      t("history"),
      model.snapshots?.length ?? "—",
      "archive",
      null,
      "history",
      "#ffa86a",
    );
    if (!current)
      stats += meter(
        t("starred"),
        prefs.favorites.length,
        "star",
        null,
        "stars",
        "#f4cd76",
      );
  }
  const fast = [
    ["display", "backlight"],
    ["units", "distance"],
    ["sleep", "sleep"],
    ["sync", "sync"],
  ].filter(([, k]) => editable().some((f) => f.key === k));
  const all = editable().filter((f) => prefs.favorites.includes(f.key));
  return (
    progressPanel() +
    '<section class="deviceDeck">' +
    hero() +
    (stats ? '<div class="instruments">' + stats + "</div>" : "") +
    "</section>" +
    `<div class="blockTitle"><h3>${t("library")}</h3><button data-action="library">${t("allFaces")} ${icon("next")}</button></div>` +
    catalog(true) +
    (all.length || fast.length
      ? `<div class="blockTitle"><h3>${all.length ? t("starred") : t("quick")}</h3>${ibDeck(t("find"), "find", "find")}</div><div class="speedKeys">${all.length ? all.map((f) => btn(f.label + " · " + val(f, edits[f.key] ?? f.value), "jump:" + f.key, "star")).join("") : fast.map(([k, id]) => btn(t(k), "jump:" + id, k)).join("")}</div>`
      : "")
  );
}
function catalog(short = false) {
  return (
    '<div class="catalog ' +
    (short ? "short" : "") +
    '">' +
    galleryFaces
      .map((d, i) => {
        if (short ? i > 3 : dialGroup && dialGroup !== dialTypes[i]) return "";
        return `<button class="dialCard ${i === prefs.dial ? "picked" : ""}" style="--tint:#${d.color}" data-action="pickDial:${i}" aria-pressed="${i === prefs.dial}" title="${t("previewFace")} · ${d.name}"><canvas data-showcase="${i}" width="214" height="214"></canvas><span><b>${d.name}</b><small>${kindNames()[dialTypes[i]]}</small></span>${i === prefs.dial ? icon("check") : ""}</button>`;
      })
      .join("") +
    "</div>"
  );
}
function library() {
  return (
    hero(true) +
    `<div class="blockTitle"><div class="tabs">${kindNames()
      .map((v, i) => btn(v, "kind:" + i, "", i === dialGroup ? "chosen" : ""))
      .join(
        "",
      )}</div>${btn(tr("Blank design", "С нуля", "Tukša ciparnīca"), "openDial:blank", "plus")}</div>` +
    catalog()
  );
}

function navSection(title, keys) {
  return `<small>${esc(title)}</small><nav>${keys.map((k) => btn(t(k), k, k, k === page ? "active" : "", blank() && k === "history")).join("")}</nav>`;
}
function workspace() {
  const heading = tr("Watch", "Часы", "Pulkstenis");
  const menu =
    navSection(heading, ["overview", "settings", "tools", "history", "diag"]) +
    navSection(tr("Design", "Дизайн", "Dizains"), ["library", "studio"]);
  const scan = isDemo()
    ? "exit"
    : pendingUSB() && !model.stale
      ? "verifyWatch"
      : "refresh";
  const show = page !== "overview" && page !== "about" && page !== "customize";
  return `<aside><div class="brand">${logo}WristQuay</div>${menu}
 <footer><nav>${["customize", "about"].map((k) => btn(t(k), k, k, page === k ? "active" : "")).join("")}</nav>
 <label class="picker">${icon("language")}<select id="lang" aria-label="${t("language")}">${["auto", "en", "ru", "lv"].map((l, i) => '<option value="' + l + '" ' + (choice === l ? "selected" : "") + ">" + [t("auto"), "English", "Русский", "Latviešu"][i] + "</option>").join("")}</select></label>
 </footer></aside>
 <main><div class="content" data-page="${page}"><header><h1>${esc(t(page))}</h1><div class="row">
 ${show ? showStatus() : ""}<button class="finder" data-action="find" title="${t("find")}" aria-label="${t("find")}">${icon("find")}<span>${tr("Search", "Поиск", "Meklēt")}</span><kbd>Ctrl K</kbd></button>
 ${scan === "refresh" ? ibDeck(t(scan), "scan", "refresh") : btn(t(scan), "scan", isDemo() ? "x" : "refresh")}
 </div></header>
 ${["library", "customize"].includes(page) ? "" : context()}
 ${!["about", "customize", "library"].includes(page) && model.message ? '<p class="message">' + esc(model.message) + "</p>" : ""}
 ${{ overview, settings: editor, history, tools, diag, about, library, customize }[page]()}
 </div></main>`;
}
function customize() {
  const names = [
    tr("Glacier", "Ледник", "Ledājs"),
    tr("Copper", "Медь", "Varš"),
    tr("Iris", "Ирис", "Īriss"),
    tr("Daylight", "Светлая", "Gaišs"),
  ];
  return `<div class="blockTitle"><h3>${tr("Theme", "Тема интерфейса", "Saskarnes tēma")}</h3></div><div class="themes">${names.map((n, i) => `<button class="skin skin${i} ${i === prefs.theme ? "picked" : ""}" data-action="skin:${i}" aria-pressed="${i === prefs.theme}"><span></span><b>${n}${i === prefs.theme ? icon("check") : ""}</b></button>`).join("")}</div>
 <article class="paper">${toolRow(tr("Motion", "Анимации", "Animācija"), selectBox('id="motion" aria-label="Motion"', [t("auto"), toggles()[1], toggles()[0]], [0, 1, 2], prefs.motion))}
 ${toolRow(tr("Compact layout", "Компактный интерфейс", "Kompakts skats"), btn(toggles()[Number(prefs.compact)], "compact", "settings", prefs.compact ? "solid" : ""))}
 <div class="setting"><span>${t("find")}</span><kbd>Ctrl + K</kbd></div><div class="setting"><span>${t("undoEdit") + " / " + t("redoEdit")}</span><kbd>Ctrl + Z / Ctrl + Y</kbd></div></article>`;
}
function saveStep() {
  oldEdits.push({ ...edits });
  if (oldEdits.length > 60) oldEdits.shift();
  futureEdits = [];
}
function rewind(redo) {
  const [from, to] = redo ? [futureEdits, oldEdits] : [oldEdits, futureEdits];
  if (!from.length) return;
  to.push({ ...edits });
  edits = from.pop();
  dirty = true;
  render();
}
function editorBar() {
  const stars =
    t("starred") +
    " · " +
    editable().filter((f) => prefs.favorites.includes(f.key)).length;
  return `<div class="editorBar">${btn(stars, "stars", "star", filterMode === "star" ? "chosen" : "")}${btn(t("pending") + " · " + Object.keys(edits).length, "changes", "tune", filterMode === "changes" ? "chosen" : "")}
 <div class="spring"></div>${ibDeck(t("undoEdit"), "undoEdit", "undoEdit", false, !oldEdits.length)}${ibDeck(t("redoEdit"), "redoEdit", "redoEdit", false, !futureEdits.length)}</div>`;
}
function diffBackup(i) {
  const row = model.snapshots?.[i];
  if (!row) return;
  const pairs = editable().filter((f) => f.key in row.diff);
  const dialog = $("#modal");
  dialog.className = "comparing";
  dialog.innerHTML = `<h3>${esc(row.date)}</h3><div class="compare"><div class="diff"><b>${t("settings")}</b><span>${tr("Current", "Сейчас", "Pašlaik")}</span><span>${tr("Backup", "Копия", "Kopija")}</span></div>${pairs.map((f) => `<div class="diff"><b>${esc(f.label)}</b><span>${esc(val(f))}</span><span>${esc(val(f, row.diff[f.key]))}</span></div>`).join("")}</div><div class="row">${btn(t("closePanel"), "close")}${btn(t("restore"), "restore:" + i, "history", "solid", !pairs.length)}</div>`;
  dialog.showModal();
}
function spotlight() {
  const modal = $("#modal");
  modal.className = "spotlight";
  modal.innerHTML = `<div class="lookup">${icon("find")}<input id="lookup" autocomplete="off" placeholder="${t("find")}" aria-label="${t("find")}">${ibDeck(t("closePanel"), "close", "x")}</div><div id="matches"></div>`;
  modal.showModal();
  $("#lookup").focus();
  $("#lookup").addEventListener("input", listMatches);
  listMatches();
}
const simplify = (v) =>
  v.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
function listMatches() {
  const terms = simplify($("#lookup").value).split(/\s+/);
  const all = [
    ...editable().map((f) => [
      f.label,
      "jump:" + f.key,
      prefs.favorites.includes(f.key) ? "star" : "settings",
      f.group + " · " + val(f, edits[f.key] ?? f.value),
      f.key + " " + (fieldNotes[f.key] || []).join(" "),
    ]),
    ...["screen", "alerts", "power", "faces", "calibrate"].map((k, i) => [
      t(k),
      "gotoPane:" + k,
      k,
      t("tools"),
      [
        topics().slice(0, 5).join(" ") + " AOD brightness яркость жест экран",
        topics().slice(5).join(" "),
        "battery saver",
        "prg",
        "",
      ][i],
    ]),
    ...[
      "overview",
      "settings",
      "tools",
      "history",
      "diag",
      "library",
      "studio",
      "about",
      "customize",
    ]
      .filter((k) => k !== "history" || !blank())
      .map((k) => [
        t(k),
        k,
        k,
        "WristQuay",
        k + " " + (k === "about" ? "GitHub Sponsors донат поддержка" : ""),
      ]),
    ...galleryFaces.map((f, i) => [
      f.name,
      "pickDial:" + i,
      "studio",
      t("library"),
      kindNames()[dialTypes[i]],
    ]),
  ];
  const results = all.filter(([title, , , detail, extra]) =>
    terms.every((t) => simplify([title, detail, extra].join(" ")).includes(t)),
  );
  searchIndex = 0;
  $("#matches").innerHTML =
    results
      .map(
        ([title, action, ico, detail], i) =>
          `<button data-action="${action}" class="${i === 0 ? "hit" : ""}">${icon(ico)}<b>${esc(title)}</b><small>${esc(detail)}</small></button>`,
      )
      .join("") || "<p>" + t("noResult") + "</p>";
}
document.addEventListener("keydown", (ev) => {
  if (page === "studio" || request) return;
  if ($("#lookup") && $("#modal").open) {
    const hits = Array.from(document.querySelectorAll("#matches button"));
    if (!hits.length || !["ArrowDown", "ArrowUp", "Enter"].includes(ev.key))
      return;
    if (ev.key === "Enter" && ev.target !== $("#lookup")) return;
    ev.preventDefault();
    if (ev.key === "Enter") return hits[searchIndex].click();
    hits[searchIndex].classList.remove("hit");
    searchIndex =
      (searchIndex + hits.length + (ev.key === "ArrowUp" ? -1 : 1)) %
      hits.length;
    hits[searchIndex].classList.add("hit");
    hits[searchIndex].scrollIntoView({ block: "nearest" });
    return;
  }
  if ($("#modal").open || !ev.ctrlKey) return;
  if (ev.code === "KeyK") {
    ev.preventDefault();
    spotlight();
  }
  if (
    page === "settings" &&
    ["KeyZ", "KeyY"].includes(ev.code) &&
    ev.target.tagName !== "INPUT"
  ) {
    ev.preventDefault();
    rewind(ev.code === "KeyY" || ev.shiftKey);
  }
});
$("#modal").addEventListener("close", () => {
  if (!$("#modal").open) {
    $("#modal").className = "";
    $("#modal").replaceChildren();
  }
});
function actionDeck(k, arg) {
  const dialog = $("#modal");
  if (dialog.open && dialog.classList.contains("spotlight")) dialog.close();
  if (k === "restore" && dialog.open) dialog.close();
  if (["library", "customize"].includes(k)) {
    go(k);
    return true;
  }
  if (k === "find") {
    spotlight();
    return true;
  }
  if (k === "gotoPane") {
    pane = arg;
    go("tools");
    return true;
  }
  if (k === "undoEdit" || k === "redoEdit") {
    rewind(k === "redoEdit");
    return true;
  }
  if (k === "star") {
    const a = new Set(prefs.favorites);
    if (a.has(arg)) a.delete(arg);
    else a.add(arg);
    prefs.favorites = [...a];
    render();
    remember();
    return true;
  }
  if (k === "stars" || k === "changes") {
    const target = k === "stars" ? "star" : "changes";
    filterMode = page === "settings" && filterMode === target ? "" : target;
    go("settings");
    return true;
  }
  if (k === "kind") {
    dialGroup = +arg;
    if (dialGroup && dialTypes[prefs.dial] !== dialGroup) {
      prefs.dial = dialTypes.indexOf(dialGroup);
      remember();
    }
    render();
    return true;
  }

  if (k === "aod") {
    nightPreview = !nightPreview;
    render();
    return true;
  }
  if (k === "pickDial" || k === "cycle") {
    const ids = galleryFaces
      .map((_, i) => i)
      .filter((i) => !dialGroup || dialTypes[i] === dialGroup);
    if (k === "pickDial") {
      prefs.dial = +arg;
      if (page !== "library" || dialTypes[prefs.dial] !== dialGroup)
        dialGroup = 0;
    } else
      prefs.dial =
        ids[(ids.indexOf(prefs.dial) + ids.length + Number(arg)) % ids.length];
    go("library");
    remember();
    return true;
  }
  if (k === "openDial") {
    if (studioDirty && !confirm(t("lose"))) return true;
    const device = face.device;
    face =
      arg === "blank" ? designer.create(true) : structuredClone(selectedFace());
    face.device = device;
    startEdit();
    studioDirty = false;
    studioBuilt = false;
    studioMessage = "";
    go("studio");
    if (!studioState) send("studioList");
    return true;
  }
  if (k === "skin" || k === "compact") {
    if (k === "skin") prefs.theme = +arg;
    else prefs.compact = !prefs.compact;
    render();
    remember();
    return true;
  }
  if (k === "compare") {
    diffBackup(+arg);
    return true;
  }
  return false;
}
applyPrefs();

function inspectDial() {
  const modal = $("#modal"),
    studio = page === "studio",
    d = studio ? face : selectedFace();
  const panel = (name, id) =>
    `<figure><div><canvas id="${id}" width="466" height="466"></canvas></div><figcaption>${name}${btn("PNG", "exportDial:" + id, "backup")}</figcaption></figure>`;
  modal.className = "inspect";
  modal.innerHTML = `<div class="blockTitle"><h3>${esc(d.name)}</h3>${ibDeck(t("closePanel"), "exitInspect", "x")}</div><div class="dialCompare">${panel(t("activeMode"), "showMain")}${panel("Always On", "showNight")}</div><div class="bottomCompare"><span>${t("sample")}</span>${studio ? "" : btn(t("editFace"), "fromInspect", "studio", "solid")}</div>`;
  modal.showModal();
  const draw = (cv, night, time) => {
    if (studio) paintFace(cv, d, night, time);
    else designer.preview(cv, d, night, time);
  };
  const main = $("#showMain"),
    sleep = $("#showNight");
  let prev = 0,
    minute = -1;
  const frame = (time) => {
    if (!main.isConnected || !modal.open) return;
    if (
      !document.hidden &&
      (time - prev >=
        (motionOn() && d.pro?.layers.some((p) => p.kind === "hand")
          ? 40
          : 980) ||
        prev === 0)
    ) {
      const now = new Date();
      draw(main, false, now);
      if (minute !== now.getMinutes() || (studio && d.pro)) {
        draw(sleep, true, now);
        minute = now.getMinutes();
      }
      prev = time;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());
}
function exportDial(id) {
  const cv = document.getElementById(id);
  if (!cv || !["showMain", "showNight"].includes(id)) return;
  const image = document.createElement("canvas");
  image.width = image.height = 466;
  const ctx = image.getContext("2d");
  ctx.beginPath();
  ctx.arc(233, 233, 233, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(cv, 0, 0);
  send("studioPreview", {
    image: image.toDataURL("image/png").split(",")[1],
    mode: id === "showNight" ? 1 : 0,
  });
}
function binToggle(f, v) {
  return `<button type="button" class="binToggle" role="switch" aria-checked="${v === 1}" id="field-${f.key}" data-action="flip:${f.key}"><span>${esc(val(f, v))}</span><i></i></button>`;
}
