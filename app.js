"use strict";
const $ = (id) => document.getElementById(id),
  icon = (id) => icons[id] || "",
  btn = (name, id, action, cls = "", title = name) =>
    `<button class="${cls}" data-action="${action}" title="${title}" aria-label="${title}">${icon(id)}${name}</button>`;
const modes = {
  map: ["Штаты", "map", "Найди штат на карте"],
  ab: ["По аббревиатуре", "crosshair", "Найди штат по коду"],
  code: ["Ввод аббревиатур", "keyboard", "Введи две буквы"],
  name: ["Названия штатов", "book-open", "Введи название по коду"],
  similar: ["Похожие коды", "shuffle", "Различай похожие аббревиатуры"],
  cities: ["Штат и город", "building-2", "Найди штат и введи город"],
  choice: [
    "Выбор города",
    "list-restart",
    "Найди штат и выбери город из четырёх",
  ],
  city: ["Ввод городов", "keyboard", "Введи город выделенного штата"],
  find: ["По городу", "map-pin", "Найди штат по городу"],
  zone: ["Часовые пояса", "clock", "Выбери часовой пояс города"],
  dispatch: ["Dispatcher Mode", "truck", "Настрой сочетание навыков"],
  mistakes: ["Работа над ошибками", "target", "Повтори сложные задания"],
};
const skills = {
  map: "Расположение",
  ab: "Штат по коду",
  code: "Аббревиатура",
  name: "Название",
  city: "Крупнейший город",
  choice: "Выбор города",
  find: "Штат по городу",
  zone: "Часовой пояс",
};
const zones = {
  ET: "Eastern",
  CT: "Central",
  MT: "Mountain",
  PT: "Pacific",
  AKT: "Alaska",
  HT: "Hawaii",
};
const by = (code) => states.find((s) => s.code === code),
  shuffle = (a) => {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
const defaultDB = () => ({
  blurMap: false,
  history: [],
  errors: {},
  pairs: {},
  totals: {},
  cfg: {
    count: 50,
    timer: true,
    hints: true,
    steps: ["map", "code", "city", "zone"],
    group: "all",
  },
});
let db = defaultDB();

function save() {
  try {
    localStorage.statewise = JSON.stringify(db);
  } catch {
    $("heading").title = "Хранилище недоступно";
    if (!$("warning"))
      document.body.insertAdjacentHTML(
        "afterbegin",
        '<p id="warning">Прогресс сохраняется только до закрытия страницы</p>',
      );
  }
}
let mode = "map",
  page = "train",
  queue = [],
  idx,
  step,
  tries,
  hinted,
  feedback,
  review,
  results,
  done,
  elapsed,
  spent,
  finished,
  selected = by("TX"),
  options,
  typo;
const current = () => queue[idx],
  target = () => by(current().code),
  kind = () => current().steps[step],
  mapSkill = (k) => ["map", "ab", "find"].includes(k);
const colors = ["var(--first)", "#ffda73", "#ffab64", "#fb847e"];
const groups = [
  "MI MN MS MO",
  "MA MD ME MT",
  "AL AK AR AZ",
  "NE NH NJ NM NV NY",
  "WA WI WV WY",
];
// Read only known fields. Discard malformed entries individually.
function restore() {
  const clean = defaultDB();
  let raw;
  try {
    raw = JSON.parse(localStorage.statewise || "{}");
  } catch {
    return clean;
  }
  if (!raw || typeof raw !== "object") return clean;
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const time = (n) => Number.isFinite(n) && n >= 0;
  const skill = (k) => typeof k === "string" && Object.hasOwn(skills, k);
  clean.blurMap = raw.blurMap === true;
  const cfg = raw.cfg || {};
  if ([10, 25, 50].includes(cfg.count)) clean.cfg.count = cfg.count;
  for (const k of ["timer", "hints"])
    if (typeof cfg[k] === "boolean") clean.cfg[k] = cfg[k];
  if (
    Array.isArray(cfg.steps) &&
    cfg.steps.length &&
    cfg.steps.every((k) => clean.cfg.steps.includes(k))
  )
    clean.cfg.steps = [...new Set(cfg.steps)];
  for (const [pair, n] of Object.entries(raw.pairs || {})) {
    const parts = pair.split(" ");
    if (
      parts.length === 2 &&
      parts.every(by) &&
      parts[0] !== parts[1] &&
      count(n)
    )
      clean.pairs[pair] = n;
  }
  if (
    groups.includes(cfg.group) ||
    (cfg.group === "auto" && Object.keys(clean.pairs).length)
  )
    clean.cfg.group = cfg.group;
  for (const [code, t] of Object.entries(raw.totals || {})) {
    if (
      by(code) &&
      count(t?.count) &&
      count(t.right) &&
      t.right <= t.count &&
      t.count
    )
      clean.totals[code] = { count: t.count, right: t.right };
  }
  for (const e of Object.values(raw.errors || {})) {
    const k = e?.steps?.[0];
    if (by(e?.code) && skill(k))
      clean.errors[e.code + "-" + k] = { code: e.code, steps: [k] };
  }
  if (Array.isArray(raw.history))
    clean.history = raw.history.filter(
      (r) =>
        r &&
        typeof r.mode === "string" &&
        Object.hasOwn(modes, r.mode) &&
        count(r.date) &&
        count(r.count) &&
        time(r.elapsed) &&
        Array.isArray(r.results) &&
        r.results.length &&
        r.results.every(
          (t) =>
            by(t?.code) &&
            skill(t.k) &&
            time(t.seconds) &&
            typeof t.ok === "boolean",
        ),
    );
  return clean;
}
db = restore();
const closePopup = () => $("popup").close();
function popup(title, body) {
  $("popup").innerHTML = tr(
    '<div class="row"><h2>' +
      title +
      "</h2>" +
      btn("", "x", "closePopup", "", "Закрыть") +
      '</div><div class="stack">' +
      body +
      "</div>",
  );
  if (!$("popup").open) $("popup").showModal();
  $("popup").scrollTop = 0;
}
$("popup").onclick = (e) => {
  const d = $("popup"),
    r = d.getBoundingClientRect();
  if (
    e.target === d &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    closePopup();
};
function menu() {
  popup(
    "Режим тренировки",
    Object.entries(modes)
      .map(
        ([key, [n, i, d]]) =>
          `<button class="${mode === key ? "active" : ""}" data-action="choose:${key}">${icon(i)}<span>${n}<br><small>${d}</small></span></button>`,
      )
      .join("") + btn("Свободное изучение", "compass", "learn"),
  );
}
function choose(key) {
  if (key === "dispatch" || key === "similar") return settings(key);
  if (key === "mistakes" && !Object.keys(db.errors).length)
    return popup(
      "Ошибок пока нет",
      "<p>Здесь появятся задания с ошибками, пропусками и подсказками.</p>",
    );
  if (results.length && !finished)
    return popup(
      "Начать новый раунд?",
      `<p>Завершённые ответы уже сохранены. Текущий раунд прервётся.</p>` +
        btn("Начать", "play", `start:${key}`, "primary"),
    );
  start(key);
}
function settings(key = mode) {
  const cfg = db.cfg,
    check = (id, n, v) =>
      `<label><input type="checkbox" id="${id}" ${v ? "checked" : ""}>${n}</label>`;
  let extra =
    key === "dispatch"
      ? "<b>Этапы задания</b>" +
        ["map", "code", "city", "zone"]
          .map((k) => check("cfg" + k, skills[k], cfg.steps.includes(k)))
          .join("")
      : key === "similar"
        ? '<b>Группа кодов</b><select id="group">' +
          ["all", ...groups, "auto"]
            .map(
              (g) =>
                `<option ${cfg.group === g ? "selected" : ""} value="${g}">${g === "all" ? "Все группы" : g === "auto" ? "Часто путаю" : g}</option>`,
            )
            .join("") +
          "</select>"
        : "";
  popup(
    "Настройки",
    `<b>${modes[key][0]}</b>${extra}<label>Количество вопросов<select id="count">${[10, 25, 50].map((v) => `<option ${v === cfg.count ? "selected" : ""}>${v}</option>`).join("")}</select></label>` +
      check("timed", "Таймер", cfg.timer) +
      check("hints", "Подсказки", cfg.hints) +
      '<p>Города взяты из тетради. Часовой пояс указан для города. В коротких списках вопросы не повторяются.</p><p class="error" id="msg"></p>' +
      btn("Начать новый раунд", "play", `apply:${key}`, "primary"),
  );
}
function applySettings(key) {
  let steps =
    key === "dispatch"
      ? ["map", "code", "city", "zone"].filter((k) => $("cfg" + k).checked)
      : db.cfg.steps;
  if (!steps.length)
    return ($("msg").textContent = tr("Выбери хотя бы один этап"));
  let group = $("group")?.value || db.cfg.group;
  if (key === "similar" && group === "auto" && !Object.keys(db.pairs).length)
    return ($("msg").textContent = tr(
      "Сначала нужно накопить ошибки в выборе штатов или вводе кодов.",
    ));
  db.cfg = {
    steps,
    group,
    count: +$("count").value,
    timer: $("timed").checked,
    hints: $("hints").checked,
  };
  save();
  start(key);
}
function start(key) {
  closePopup();
  if (key === "mistakes" && !Object.keys(db.errors).length) key = "map";
  mode = key;
  let list = states;
  if (key === "similar") {
    let g = db.cfg.group;
    let pool =
      g === "auto"
        ? Object.keys(db.pairs)
            .sort((a, b) => db.pairs[b] - db.pairs[a])
            .slice(0, 8)
            .join(" ")
        : g === "all"
          ? groups.join(" ")
          : g;
    list = states.filter((s) => pool.split(" ").includes(s.code));
  }
  let steps = {
    cities: ["map", "city"],
    choice: ["map", "choice"],
    dispatch: db.cfg.steps,
    similar: ["ab"],
  }[key] || [key];
  queue = shuffle(
    key === "mistakes"
      ? Object.values(db.errors).map((e) => ({ ...e }))
      : list.map((s) => ({ code: s.code, steps })),
  ).slice(0, db.cfg.count);
  idx = step = elapsed = 0;
  results = [];
  done = {};
  finished = false;
  resetStep();
  resetZoom();
  showPage("train");
}
function resetStep() {
  tries = spent = 0;
  hinted = review = typo = false;
  feedback = "";
  options = [];
  if (kind() === "choice") {
    let s = target(),
      alt = {
        TX: ["Dallas", "Austin", "San Antonio"],
        CA: ["San Diego", "San Francisco", "Sacramento"],
        FL: ["Miami", "Tampa", "Orlando"],
        IL: ["Aurora", "Springfield", "Naperville"],
        NY: ["Albany", "Buffalo", "Rochester"],
        AL: ["Tuscaloosa", "Montgomery", "Mobile"],
        AK: ["Juneau", "Fairbanks", "Sitka"],
        AZ: ["Tucson", "Mesa", "Scottsdale"],
        AR: ["Fayetteville", "Fort Smith", "Springdale"],
        CO: ["Aurora", "Colorado Springs", "Boulder"],
        CT: ["New Haven", "Stamford", "Hartford"],
        DE: ["Dover", "Newark", "Milford"],
        GA: ["Savannah", "Augusta", "Columbus"],
        HI: ["Hilo", "Kailua", "Pearl City"],
        ID: ["Meridian", "Nampa", "Idaho Falls"],
        IN: ["Fort Wayne", "Evansville", "South Bend"],
        IA: ["Cedar Rapids", "Davenport", "Sioux City"],
        KS: ["Topeka", "Kansas City", "Overland Park"],
        KY: ["Lexington", "Frankfort", "Bowling Green"],
        LA: ["Baton Rouge", "Shreveport", "Lafayette"],
        ME: ["Bangor", "Augusta", "Lewiston"],
        MD: ["Annapolis", "Frederick", "Rockville"],
        MA: ["Cambridge", "Worcester", "Springfield"],
        MI: ["Grand Rapids", "Lansing", "Ann Arbor"],
        MN: ["Saint Paul", "Rochester", "Duluth"],
        MS: ["Gulfport", "Biloxi", "Hattiesburg"],
        MO: ["St. Louis", "Springfield", "Jefferson City"],
        MT: ["Helena", "Missoula", "Bozeman"],
        NE: ["Lincoln", "Bellevue", "Grand Island"],
        NV: ["Reno", "Henderson", "Carson City"],
        NH: ["Nashua", "Concord", "Portsmouth"],
        NJ: ["Trenton", "Jersey City", "Paterson"],
        NM: ["Santa Fe", "Las Cruces", "Roswell"],
        NC: ["Raleigh", "Greensboro", "Durham"],
        ND: ["Bismarck", "Grand Forks", "Minot"],
        OH: ["Cleveland", "Cincinnati", "Toledo"],
        OK: ["Tulsa", "Norman", "Edmond"],
        OR: ["Salem", "Eugene", "Bend"],
        PA: ["Pittsburgh", "Harrisburg", "Allentown"],
        RI: ["Warwick", "Cranston", "Newport"],
        SC: ["Columbia", "Greenville", "Myrtle Beach"],
        SD: ["Rapid City", "Pierre", "Aberdeen"],
        TN: ["Memphis", "Knoxville", "Chattanooga"],
        UT: ["Provo", "Ogden", "West Jordan"],
        VT: ["Montpelier", "Rutland", "Barre"],
        VA: ["Richmond", "Norfolk", "Chesapeake"],
        WA: ["Tacoma", "Spokane", "Olympia"],
        WV: ["Huntington", "Morgantown", "Wheeling"],
        WI: ["Madison", "Green Bay", "Kenosha"],
        WY: ["Casper", "Laramie", "Jackson"],
      }[s.code];
    options = shuffle([
      s.c,
      ...(alt ||
        shuffle([
          ...new Set(states.map((t) => t.c).filter((c) => c !== s.c)),
        ]).slice(0, 3)),
    ]);
  }
}
function showPage(p) {
  page = p;
  $("nav").innerHTML = tr(
    [
      ["train", "Тренировка", "map"],
      ["learn", "Изучение", "compass"],
      ["stats", "Статистика", "chart-no-axes-column"],
    ]
      .map(([k, n, i]) => btn(n, i, `page:${k}`, p === k ? "on" : ""))
      .join(""),
  );
  drawActions();
  $("heading").textContent = tr(
    p === "train"
      ? "Штаты США"
      : p === "learn"
        ? "Изучение карты"
        : "Статистика",
  );
  $("modes").innerHTML = tr(
    p === "train"
      ? `<button class="box" data-action="menu">${icon(modes[mode][1])}${modes[mode][0]}${icon("chevron-down")}</button>` +
          btn("", "rotate-ccw", "restart", "box", "Начать заново")
      : p === "stats"
        ? btn("Работа над ошибками", "target", "choose:mistakes", "primary")
        : "",
  );
  $("layout").hidden = p === "stats";
  $("stats").hidden = p !== "stats";
  render();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    document.body.classList.toggle("compact");
  }
}
const fmt = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const percent = (rows) =>
  rows.length
    ? Math.round((100 * rows.filter((r) => r.ok).length) / rows.length) + "%"
    : "—";
let last = performance.now();
setInterval(() => {
  let now = performance.now(),
    delta = Math.min(1, (now - last) / 1000);
  last = now;
  if (
    page === "train" &&
    !document.hidden &&
    !finished &&
    !review &&
    !$("popup").open
  ) {
    elapsed += delta;
    spent += delta;
    if ($("time")) $("time").textContent = fmt(elapsed);
  }
}, 200);
function render() {
  $("flash")?.remove();
  if (page === "stats") return statistics();
  paint();
  if (page === "learn") return learn();
  if (finished) return summary();
  let s = target(),
    k = kind(),
    q = current(),
    total = queue.length,
    answer =
      s[k === "name" ? "n" : k === "code" ? "code" : k === "zone" ? "z" : "c"];
  let prompt = {
    map: "Найди штат на карте",
    ab: "Найди штат по коду",
    find: "Найди штат по городу",
    code: "Введи аббревиатуру",
    name: "Введи название штата",
    city: "Введи крупнейший город",
    choice: "Выбери крупнейший город",
    zone: "Выбери часовой пояс",
  }[k];
  if (s.code === "AL" && ["city", "choice"].includes(k))
    prompt = "Город по записям в тетради";
  let title =
    k === "ab" || k === "name"
      ? s.code
      : k === "find" || k === "zone"
        ? s.c
        : s.n;
  let control = "";
  if (review) {
    prompt = "Правильный ответ";
    title = s.n + " · " + s.code;
    control =
      "<b>" +
      s.c +
      " · " +
      s.z +
      "</b>" +
      btn("Дальше", "arrow-right", "advance", "primary wide");
  } else if (k === "choice" || k === "zone") {
    control =
      '<div class="grid">' +
      (k === "zone" ? Object.keys(zones) : options)
        .map((v) => btn(v, "", `answer:${v}`, "box", zones[v] || v))
        .join("") +
      "</div>";
  } else if (!mapSkill(k)) {
    control = `<form id="answerForm"><input id="answer" placeholder="${k === "code" ? "Код" : k === "name" ? "Название на английском" : "Город на английском"}" autocomplete="off" spellcheck="false" ${k === "code" ? 'maxlength="2" autocapitalize="characters"' : ""}><button class="primary" aria-label="Ответить">${icon("arrow-right")}</button></form>`;
  }
  let extra =
    k === "zone"
      ? s.n
      : k === "find" && states.filter((t) => t.c === s.c).length > 1
        ? "Найди оба штата в любом порядке"
        : "";
  if (k === "find" && extra) {
    if (results.some((r) => r.k === "find" && by(r.code).c === s.c))
      extra = "Найди второй штат";
    else if (
      !queue.some(
        (q, i) => i > idx && q.steps.includes("find") && by(q.code).c === s.c,
      )
    )
      extra = "Подойдёт любой из двух штатов";
  }
  if (hinted && !review)
    extra = mapSkill(k)
      ? "Штат выделен на карте"
      : k === "zone"
        ? zones[s.z]
        : answer[0] + " · " + answer.length + " букв и пробелов";
  $("panel").innerHTML =
    tr(`<div><div class="row"><b>Вопрос ${idx + 1} <span class="muted">из ${total}</span></b>${btn("", "pause", "pauseRound", "", "Пауза")}</div><div class="progress"><div style="width:${(100 * idx) / total}%"></div></div></div>
 <div class="task"><div class="badge">${icon(review ? "book-open" : mapSkill(k) ? "map-pin" : k === "zone" ? "clock" : "keyboard")}</div>
 <p>${prompt}</p><h2>${title}</h2>${extra && !review ? "<p>" + extra + "</p>" : ""}${control}${feedback ? '<p class="error">' + feedback + "</p>" : ""}
 ${q.steps.length > 1 ? "<small>Этап " + (step + 1) + " из " + q.steps.length + "</small>" : ""}</div>
 <div class="pair"><div><small>${icon("target")}Точность</small><strong>${percent(results)}</strong></div>${db.cfg.timer ? "<div><small>" + icon("timer") + 'Время</small><strong id="time">' + fmt(elapsed) + "</strong></div>" : ""}</div>
 ${review ? "" : '<div class="pair">' + (db.cfg.hints ? btn("Подсказка", "lightbulb", "hint", "soft") : "") + btn("Пропустить", "skip-forward", "skip", "box") + "</div>"}`);
  $("answer")?.focus({ preventScroll: true });
}
function pauseRound() {
  popup(
    "Пауза",
    btn("Продолжить", "play", "closePopup", "primary") +
      btn("Начать заново", "rotate-ccw", "replay"),
  );
}
function hint() {
  hinted = true;
  if (mapSkill(kind())) resetZoom();
  render();
}
const norm = (v) => v.trim().toLowerCase().replace(/\s+/g, " ");
function near(a, b) {
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) [a, b] = [b, a];
  for (let i = 0; i < b.length; i++) {
    if (a.length < b.length && b.slice(0, i) + b.slice(i + 1) === a)
      return true;
    if (
      a.length === b.length &&
      ((a.slice(0, i) === b.slice(0, i) && a.slice(i + 1) === b.slice(i + 1)) ||
        a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b)
    )
      return true;
  }
  return false;
}
function attempt(value) {
  if (!value.trim() || review || finished) return;
  let k = kind(),
    s = target(),
    v = norm(value),
    correct =
      mapSkill(k) || k === "code"
        ? s.code
        : k === "name"
          ? s.n
          : k === "zone"
            ? s.z
            : s.c;
  let other = by(v.toUpperCase());
  if (k === "find" && other?.c === s.c && other !== s) {
    if (results.some((r) => r.k === "find" && r.code === other.code)) {
      feedback = "Этот штат уже найден";
      render();
      return;
    }
    let j = queue.findIndex(
      (q, i) => i > idx && q.code === other.code && q.steps.includes("find"),
    );
    if (j >= 0) queue[j].code = s.code;
    else if (mode === "mistakes" && !tries && !hinted)
      delete db.errors[s.code + "-find"];
    current().code = other.code;
    return record();
  }
  if (
    v === norm(correct) ||
    (k === "city" && s.code === "NY" && ["nyc", "new york city"].includes(v))
  )
    return record();
  if (["name", "city"].includes(k) && near(v, norm(correct))) {
    typo = true;
    feedback = "Опечатка. Написание — " + correct;
    return record();
  }
  if (other && (mapSkill(k) || k === "code")) {
    let pair = [s.code, other.code].sort().join(" ");
    db.pairs[pair] = (db.pairs[pair] || 0) + 1;
    save();
  }
  tries++;
  feedback =
    mapSkill(k) && other
      ? "Это " + other.n + ". Попробуй ещё."
      : "Попробуй ещё раз";
  if (tries >= 3) return record(true);
  render();
  if (mapSkill(k) && other) {
    let el = $(other.code);
    el.style.fill = "#fb847e";
    setTimeout(paint, 550);
  }
}
function record(skip = false) {
  if (review || finished) return;
  let s = target(),
    k = kind(),
    ok = !skip && !hinted && !tries,
    key = s.code + "-" + k;
  let r = { code: s.code, k, ok, typo, seconds: spent };
  results.push(r);
  if (ok) delete db.errors[key];
  else db.errors[key] = { code: s.code, steps: [k] };
  let t = (db.totals[s.code] ??= { count: 0, right: 0 });
  t.count++;
  t.right += +ok;
  save();
  let grade = skip || hinted ? 3 : Math.min(tries, 2);
  done[s.code] = Math.max(done[s.code] || 0, grade);
  if (skip || typo) {
    review = true;
    if (skip) feedback = "Повторим это задание в работе над ошибками";
    render();
    $("panel").querySelector(".primary")?.focus({ preventScroll: true });
  } else {
    let message =
      k === "zone"
        ? s.c + " · " + s.z
        : k === "city" || k === "choice"
          ? s.c + ", " + s.code
          : s.n + " · " + s.code;
    advance();
    if (
      !finished &&
      !(k === "map" && kind() === "code") &&
      !(k === "find" && kind() === "find" && target().c === s.c)
    ) {
      $("flash")?.remove();
      let notice = document.createElement("div");
      notice.id = "flash";
      notice.textContent = "✓  " + message;
      $("atlas").append(notice);
      setTimeout(() => notice.remove(), 1200);
    }
  }
}
function advance() {
  if (++step >= current().steps.length) {
    step = 0;
    idx++;
  }
  if (idx === queue.length) {
    finished = true;
    db.history.unshift({
      date: Date.now(),
      mode,
      elapsed,
      results,
      count: queue.length,
      timed: db.cfg.timer,
    });
    save();
    resetZoom();
  } else {
    resetStep();
    if (!step) resetZoom();
  }
  render();
}
function breakdown(rows) {
  return (
    Object.entries(skills)
      .map(([k, n]) => {
        let a = rows.filter((r) => r.k === k);
        return a.length
          ? `<div class="line">${n}<b>${a.filter((r) => r.ok).length}/${a.length} · ${percent(a)}</b></div>`
          : "";
      })
      .join("") +
    "<p>Опечаток — " +
    rows.filter((r) => r.typo).length +
    "</p>"
  );
}
function summary() {
  $("panel").innerHTML = tr(
    '<h2>Раунд завершён</h2><h1 class="green">' +
      percent(results) +
      (db.cfg.timer ? " · " + fmt(elapsed) : "") +
      "</h1><div>" +
      breakdown(results) +
      "</div>" +
      btn("Ещё раз", "rotate-ccw", "replay", "primary") +
      (Object.keys(db.errors).length
        ? btn("Повторить ошибки", "target", "start:mistakes", "soft")
        : "") +
      btn("Все режимы", "layers", "menu", "box"),
  );
}
function statistics() {
  let h = db.history,
    rows = h.flatMap((r) => r.results),
    all = Object.entries(db.totals).sort(
      ([, a], [, b]) => a.right / a.count - b.right / b.count,
    );
  let records = {};
  for (let r of h) {
    const key =
      modes[r.mode][0] +
      " · " +
      r.count +
      " · " +
      [...new Set(r.results.map((t) => skills[t.k]))].join(", ");
    let old = records[key],
      rate = r.results.filter((t) => t.ok).length / r.results.length;
    if (
      !old ||
      rate > old.rate ||
      (rate === old.rate && r.timed && (!old.timed || r.elapsed < old.elapsed))
    )
      records[key] = { ...r, rate };
  }
  $("stats").innerHTML =
    tr(`<div class="row"><h2>Завершённые раунды · ${h.length}</h2><b>${percent(rows)}</b></div><p>Среднее время на ответ — ${rows.length ? (rows.reduce((a, r) => a + r.seconds, 0) / rows.length).toFixed(1) + " с" : "—"}. Правильные ответы с опечаткой учитываются отдельно.</p>
 ${breakdown(rows)}<h2>Личные рекорды</h2>${
   Object.entries(records)
     .map(
       ([key, r]) =>
         '<div class="line">' +
         key +
         "<b>" +
         percent(r.results) +
         (r.timed ? " · " + fmt(r.elapsed) : "") +
         "</b></div>",
     )
     .join("") || "<p>Заверши первую тренировку для записи рекорда.</p>"
 }
 <h2>Часто путаешь</h2>${
   Object.entries(db.pairs)
     .sort((a, b) => b[1] - a[1])
     .slice(0, 8)
     .map(
       ([g, n]) =>
         '<div class="line">' +
         g
           .split(" ")
           .map((c) => by(c).n + " (" + c + ")")
           .join(" ↔ ") +
         "<b>× " +
         n +
         "</b></div>",
     )
     .join("") || "<p>Нет перепутанных пар.</p>"
 }
 <h2>Освоение штатов</h2><p>Все ответы, начиная с самых сложных штатов. Для повторения — ${Object.keys(db.errors).length} заданий.</p>
 ${[...all.map(([c]) => by(c)), ...states.filter((s) => !db.totals[s.code])]
   .map((s) => {
     let t = db.totals[s.code];
     return (
       '<div class="line">' +
       s.n +
       " · " +
       s.code +
       "<b>" +
       (t
         ? t.right +
           "/" +
           t.count +
           " · " +
           Math.round((t.right / t.count) * 100) +
           "%"
         : "—") +
       "</b></div>"
     );
   })
   .join("")}
 <h2>История</h2>${h
   .map(
     (r) =>
       '<details><summary class="line">' +
       new Date(r.date).toLocaleString(lang) +
       " · " +
       modes[r.mode][0] +
       " · " +
       r.count +
       "<b>" +
       percent(r.results) +
       (r.timed ? " · " + fmt(r.elapsed) : "") +
       "</b></summary>" +
       breakdown(r.results) +
       "<p>" +
       r.results
         .filter((t) => !t.ok)
         .map((t) => by(t.code).n + " — " + skills[t.k])
         .join(", ") +
       "</p></details>",
   )
   .join("")}`);
}
function learn() {
  let s = selected;
  $("panel").innerHTML = tr(
    `<select id="learnState" aria-label="Штат">${states.map((t) => '<option value="' + t.code + '" ' + (s === t ? "selected" : "") + ">" + t.n + "</option>").join("")}</select>
 <div class="task"><div class="badge">${icon("map-pin")}</div><h2>${s.n}</h2><p>Выбери любой штат на карте</p></div>
 <div><div class="line">Код<b>${s.code}</b></div><div class="line">Город<b>${s.c}</b></div><div class="line">Часовой пояс<b>${zones[s.z]} · ${s.z}</b></div></div>
 <p>Города по записям из тетради. Часовой пояс относится к городу. ${s.code === "AL" ? "По оценке Census за 2025 год Huntsville больше Birmingham." : ""}</p>` +
      btn("Тренироваться", "play", "page:train", "primary"),
  );
}
const land = $("land"),
  svg = $("map");
land.innerHTML = states
  .map((s) => `<path id="${s.code}" d="${s.d}"/>`)
  .join("");
function paint() {
  let study = page === "learn",
    live = study || (!finished && !review && mapSkill(kind()));
  const toggle = $("mapVisibility");
  toggle.hidden = page !== "train" || finished || mapSkill(kind());
  const blurred = !toggle.hidden && db.blurMap;
  toggle.title = tr(blurred ? "Показать карту" : "Размыть карту");
  toggle.setAttribute("aria-label", toggle.title);
  svg.classList.toggle("blurred", blurred);
  svg.inert = blurred;
  $("zoom").hidden = blurred;
  land.classList.toggle("live", live);
  let labels = "";
  for (let s of states) {
    let el = $(s.code),
      active = study
        ? s === selected
        : !blurred &&
          !finished &&
          target() === s &&
          (!mapSkill(kind()) || hinted || review);
    let grade = study ? undefined : done[s.code];
    el.style.fill = active
      ? "#18ae92"
      : grade !== undefined
        ? colors[grade]
        : "";
    el.classList.toggle("selected", active);
    if (grade !== undefined && !active) {
      let [x, y] = s.a;
      const callout = {
        RI: [953, 218],
        CT: [939, 235],
        NJ: [927, 253],
        DE: [919, 272],
        MD: [912, 291],
        MA: [958, 190],
        NH: [925, 139],
        VT: [884, 127],
      };
      if (callout[s.code]) {
        let [u, v] = callout[s.code];
        labels +=
          '<line x1="' + x + '" y1="' + y + '" x2="' + u + '" y2="' + v + '"/>';
        x = u;
        y = v;
      }
      let detail = mode === "dispatch" ? currentDetails(s, x) : "";
      labels += `<text x="${x}" y="${y}">${s.code}${detail}</text>`;
    }
    if (study && active) {
      let [x, y] = s.p;
      labels += `<circle cx="${x}" cy="${y}" r="7" fill="#12354a" stroke="white" stroke-width="3"/><text x="${Math.min(x, 930)}" y="${y - 14}" font-size="17">${s.c}</text>`;
    }
  }
  $("labels").innerHTML = labels;
  $("legend").innerHTML = tr(
    study
      ? "Выбери штат, чтобы увидеть город"
      : colors
          .map(
            (c, i) =>
              '<span><i style="background:' +
              c +
              '"></i>' +
              ["С первого раза", "Со второго", "С третьего", "С помощью"][i] +
              "</span>",
          )
          .join(""),
  );
}
function currentDetails(s, x) {
  if (!finished && target() === s) return "";
  return scale >= 1.7 ||
    !["RI", "CT", "NJ", "DE", "MD", "MA", "NH", "VT", "WV", "HI"].includes(
      s.code,
    )
    ? `<tspan x="${x}" dy="10" font-size="8">${s.n}</tspan><tspan x="${x}" dy="10" font-size="8">${s.c} · ${s.z}</tspan>`
    : "";
}
let scale = 1,
  dx = 0,
  dy = 0,
  drag;
function transform() {
  const limit = (scale - 1) / 2;
  dx = Math.max(-1000 * limit, Math.min(dx, 1000 * limit));
  dy = Math.max(-640 * limit, Math.min(dy, 640 * limit));
  $("world").setAttribute(
    "transform",
    `translate(${500 + dx} ${320 + dy}) scale(${scale}) translate(-500 -320)`,
  );
}
function resetZoom() {
  scale = 1;
  dx = dy = 0;
  transform();
  if (queue.length && $("panel").innerHTML) paint();
}
function zoom(f, x = 500, y = 320) {
  let old = scale;
  scale = Math.max(1, Math.min(9, scale * f));
  dx = x - 500 + ((dx - x + 500) * scale) / old;
  dy = y - 320 + ((dy - y + 320) * scale) / old;
  transform();
  paint();
}
drawZoom();
const point = (e) =>
  new DOMPoint(e.clientX, e.clientY).matrixTransform(
    svg.getScreenCTM().inverse(),
  );
svg.onwheel = (e) => {
  e.preventDefault();
  let p = point(e);
  zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y);
};
svg.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  svg.setPointerCapture(e.pointerId);
  drag = { p: point(e), dx, dy, code: e.target.id };
};
svg.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  let p = point(e),
    x = p.x - drag.p.x,
    y = p.y - drag.p.y;
  if (Math.hypot(x, y) > 6) drag.moved = true;
  if (drag.moved) {
    dx = drag.dx + x;
    dy = drag.dy + y;
    transform();
  }
};
svg.onpointercancel = () => (drag = null);
svg.onpointerup = (e) => {
  if (!drag || !e.isPrimary) return;
  let { code, moved } = drag;
  drag = null;
  if (moved || !by(code)) return;
  if (page === "learn") {
    selected = by(code);
    render();
  } else if (!finished && !review && mapSkill(kind())) attempt(code);
};
// Route UI events through an explicit action list, never executable HTML.
const actions = {
  closePopup,
  menu,
  fullscreen,
  pauseRound,
  advance,
  hint,
  resetZoom,
  toggleTheme,
  settings: () => settings(),
  restart: () => choose(mode),
  replay: () => start(mode),
  learn: () => {
    closePopup();
    showPage("learn");
  },
  page: (p) => {
    if (["train", "stats", "learn"].includes(p)) showPage(p);
  },
  choose: (k) => {
    if (Object.hasOwn(modes, k)) choose(k);
  },
  start: (k) => {
    if (Object.hasOwn(modes, k)) start(k);
  },
  apply: (k) => {
    if (Object.hasOwn(modes, k)) applySettings(k);
  },
  skip: () => record(true),
  answer: attempt,
  toggleMap: () => {
    db.blurMap = !db.blurMap;
    save();
    paint();
    $("answer")?.focus({ preventScroll: true });
  },
  zoomIn: () => zoom(1.5),
  zoomOut: () => zoom(1 / 1.5),
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const [key, arg] = button.dataset.action.split(":");
  if (Object.hasOwn(actions, key)) actions[key](arg);
});
document.addEventListener("change", ({ target: input }) => {
  if (input.id === "language") changeLang(input.value);
  if (input.id === "learnState") {
    selected = by(input.value);
    render();
  }
});
document.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.id === "answerForm") attempt($("answer").value);
});
start("map");
function drawActions() {
  $("actions").innerHTML = tr(
    preferences() +
      btn("", "settings-2", "settings", "box", "Настройки") +
      btn("", "maximize", "fullscreen", "box", "На весь экран"),
  );
}
function drawZoom() {
  $("zoom").innerHTML = tr(
    btn("", "plus", "zoomIn", "", "Приблизить") +
      btn("", "minus", "zoomOut", "", "Отдалить") +
      btn("", "locate", "resetZoom", "", "Сбросить масштаб"),
  );
}
changeLang(lang);
