// Four Bins: a week of your waste, sorted.
// Plain JavaScript. No framework, no build step, no network calls.
// Everything the person logs stays in this browser (localStorage).

const STORE_KEY = "fourbins.v1";
const VISION_URL = "https://four-bins-vision.kannaatinku67.workers.dev/";
const CACHE_KEY = "fourbins.cache.v1";   // photo hash -> result, so the same photo costs nothing twice
const CALLS_KEY = "fourbins.calls.v1";   // { day, count }, so one household cannot burn the quota
const DAILY_CAP = 30;
const UNLISTED_GRAMS = 50; // rough estimate for items not in the list

const $ = (sel) => document.querySelector(sel);

/* ---------------------------------------------------------------- state */

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoDate(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function todayISO() {
  return isoDate(new Date());
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.entries)) return parsed;
    }
  } catch (err) {
    // A corrupt or blocked store should never break the page.
  }
  return { weekStart: todayISO(), entries: [] };
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    // Private mode can refuse writes. The page still works for this session.
  }
}

let state = loadState();
let sample = { active: false, entries: [] }; // a demo week, kept apart from the real log

function entries() {
  return sample.active ? sample.entries : state.entries;
}
let pendingItem = null; // the item waiting for "which bin did you use"
let pendingCount = 1;   // how many of it, chosen in the same sheet

/* ------------------------------------------------------------- helpers */

function gramsOf(entry) {
  return entry.grams * entry.count;
}

function fmtWeight(g) {
  if (g >= 1000) {
    const kg = Math.round((g / 1000) * 100) / 100;
    return kg + " kg";
  }
  return Math.round(g) + " g";
}

function fmtDay(iso) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

// One rule everywhere: the week is the last seven days, ending today.
function weekRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 6);
  return { start: isoDate(start), end: isoDate(end) };
}

function inWeek(entry) {
  const range = weekRange();
  const day = entryDay(entry);
  return day >= range.start && day <= range.end;
}

function weekLabel() {
  const range = weekRange();
  return fmtDay(range.start) + " to " + fmtDay(range.end);
}

function entryDay(entry) {
  return isoDate(new Date(entry.ts));
}

/* --------------------------------------------------------------- totals */

function computeWeek() {
  const byBin = { wet: 0, dry: 0, sanitary: 0, hazardous: 0 };
  let total = 0;
  let items = 0;
  const mistakes = [];

  let unlistedWeight = 0;
  for (const entry of entries()) {
    if (!inWeek(entry)) continue;
    const g = gramsOf(entry);
    if (entry.unlisted) {
      unlistedWeight += g;
      continue;
    }
    byBin[entry.bin] += g;
    total += g;
    items += entry.count;
    if (!entry.unlisted && entry.bin !== entry.correct) mistakes.push(entry);
  }

  // Accuracy is the weight sorted correctly, against the rules we know.
  // Items outside the list have no rule to check, so they sit outside the
  // fraction entirely and are reported separately.
  let correctWeight = 0;
  for (const entry of entries()) {
    if (!inWeek(entry)) continue;
    if (!entry.unlisted && entry.bin === entry.correct) correctWeight += gramsOf(entry);
  }
  const diverted = byBin.wet + byBin.dry;
  const rate = total > 0 ? Math.round((correctWeight / total) * 100) : 0;

  // Group mistakes by item and pick the one carrying the most weight.
  const groups = {};
  for (const entry of mistakes) {
    const key = entry.item;
    if (!groups[key]) {
      groups[key] = { item: key, grams: 0, count: 0, correct: entry.correct, used: entry.bin };
    }
    groups[key].grams += gramsOf(entry);
    groups[key].count += entry.count;
  }
  const worst = Object.values(groups).sort((a, b) => b.grams - a.grams)[0] || null;

  // Wrong bin counts units, the same unit as items logged.
  const wrongUnits = mistakes.reduce((sum, e) => sum + e.count, 0);

  return { byBin, total, items, diverted, correctWeight, rate, mistakes, worst, wrongUnits, unlistedWeight };
}

/* --------------------------------------------------------------- render */

function render() {
  $("#weekLabel").textContent = weekLabel();
  $("#sampleBanner").hidden = !sample.active;
  renderToday();
  renderWeek();
}

function renderToday() {
  const list = $("#todayList");
  const today = todayISO();
  const todays = entries()
    .filter((e) => entryDay(e) === today)
    .sort((a, b) => b.ts - a.ts);

  list.innerHTML = "";
  $("#todayEmpty").hidden = todays.length > 0;

  let total = 0;
  let unlistedToday = 0;
  for (const entry of todays) {
    if (entry.unlisted) {
      unlistedToday += gramsOf(entry);
      continue;
    }
    total += gramsOf(entry);
    const bin = BINS[entry.bin];
    const wrong = !entry.unlisted && entry.bin !== entry.correct;

    const li = document.createElement("li");

    const main = document.createElement("div");
    main.className = "entry-main";

    const name = document.createElement("div");
    name.className = "entry-name";
    name.textContent = entry.item;

    const meta = document.createElement("div");
    meta.className = "entry-meta";
    meta.textContent =
      bin.name + (wrong ? ", should be " + BINS[entry.correct].name : "") + " · " + fmtWeight(gramsOf(entry));

    main.appendChild(name);
    main.appendChild(meta);

    const stepper = document.createElement("div");
    stepper.className = "stepper";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "One fewer " + entry.item);
    minus.addEventListener("click", () => changeCount(entry.id, -1));
    const count = document.createElement("span");
    count.textContent = entry.count;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "One more " + entry.item);
    plus.addEventListener("click", () => changeCount(entry.id, 1));
    stepper.appendChild(minus);
    stepper.appendChild(count);
    stepper.appendChild(plus);

    const del = document.createElement("button");
    del.className = "del";
    del.type = "button";
    del.textContent = "×";
    del.setAttribute("aria-label", "Remove " + entry.item);
    del.addEventListener("click", () => removeEntry(entry.id));

    li.appendChild(main);
    li.appendChild(stepper);
    li.appendChild(del);
    list.appendChild(li);
  }

  $("#todayTotal").textContent =
    fmtWeight(total) + (unlistedToday > 0 ? " listed, plus " + fmtWeight(unlistedToday) + " not on the list" : "");
}

function renderWeek() {
  const week = computeWeek();

  // The headline number
  $("#rateNum").textContent = week.rate + "%";
  $("#rateCaption").textContent = week.total
    ? fmtWeight(week.correctWeight) + " of " + fmtWeight(week.total) + " of listed items was sorted correctly"
    : "Log something to see your week";

  $("#statTotal").textContent = fmtWeight(week.total);
  $("#statItems").textContent = String(week.items);
  $("#statWrong").textContent = String(week.wrongUnits);

  const unlistedNote = $("#unlistedNote");
  if (week.unlistedWeight > 0) {
    unlistedNote.hidden = false;
    unlistedNote.textContent =
      "Left out of the figure: " + fmtWeight(week.unlistedWeight) + " from items that are not on the list, so there is no rule to check them against.";
  } else {
    unlistedNote.hidden = true;
  }

  // Worst item
  const worstBox = $("#worstBox");
  if (week.worst) {
    const correct = BINS[week.worst.correct];
    const used = BINS[week.worst.used];
    worstBox.hidden = false;
    $("#worstTitle").textContent = week.worst.item;
    $("#worstBody").textContent =
      "You put " +
      (week.worst.count > 1 ? week.worst.count + " of these" : "this") +
      " in " +
      used.name +
      " (" +
      used.colour.toLowerCase() +
      "). " +
      fmtWeight(week.worst.grams) +
      " of your week went to the wrong stream this way.";
    $("#worstRule").textContent = correct.name + " bin: " + STREAM_RULES[correct.key];
  } else {
    worstBox.hidden = true;
  }

  // Earlier this week, so a mistake on another day can still be fixed
  const pastBox = $("#pastBox");
  const pastList = $("#pastList");
  const today = todayISO();
  const earlier = entries()
    .filter((e) => inWeek(e) && entryDay(e) !== today)
    .sort((a, b) => b.ts - a.ts);

  pastList.innerHTML = "";
  pastBox.hidden = earlier.length === 0;
  let lastDay = "";
  for (const entry of earlier) {
    const day = entryDay(entry);
    if (day !== lastDay) {
      lastDay = day;
      const head = document.createElement("p");
      head.className = "past-day";
      head.textContent = fmtDay(day);
      pastList.appendChild(head);
    }
    const row = document.createElement("div");
    row.className = "past-row";

    const name = document.createElement("span");
    name.className = "past-name";
    name.textContent = entry.item + (entry.count > 1 ? " ×" + entry.count : "");

    const meta = document.createElement("span");
    meta.className = "past-meta";
    meta.textContent = BINS[entry.bin].name + " · " + fmtWeight(gramsOf(entry));

    const del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.textContent = "×";
    del.setAttribute("aria-label", "Remove " + entry.item + " from " + fmtDay(day));
    del.addEventListener("click", () => removeEntry(entry.id));

    row.appendChild(name);
    row.appendChild(meta);
    row.appendChild(del);
    pastList.appendChild(row);
  }

  // Bin breakdown
  const breakdown = $("#breakdown");
  breakdown.innerHTML = "";
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const g = week.byBin[key];
    const share = week.total ? (g / week.total) * 100 : 0;

    const row = document.createElement("div");
    row.className = "bin-line";

    const label = document.createElement("span");
    label.className = "label";
    label.textContent = bin.name;

    const track = document.createElement("span");
    track.className = "bar-track";
    const fill = document.createElement("span");
    fill.className = "bar-fill";
    fill.style.width = Math.max(share, g > 0 ? 3 : 0) + "%";
    track.appendChild(fill);

    const amt = document.createElement("span");
    amt.className = "amt";
    amt.textContent = g > 0 ? fmtWeight(g) : "none";

    row.appendChild(label);
    row.appendChild(track);
    row.appendChild(amt);
    breakdown.appendChild(row);
  }

  // Seven day columns
  const days = $("#days");
  days.innerHTML = "";
  const start = new Date(weekRange().start + "T12:00:00");
  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const key = isoDate(d);
    let g = 0;
    for (const entry of entries()) {
      if (entryDay(entry) === key) g += gramsOf(entry);
    }
    perDay.push({ key, g, label: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
  }
  const peak = Math.max(1, ...perDay.map((p) => p.g));

  for (const day of perDay) {
    const wrap = document.createElement("div");
    wrap.className = "day";
    const col = document.createElement("div");
    if (day.g > 0) {
      col.className = "col";
      col.style.height = Math.max(6, Math.round((day.g / peak) * 56)) + "px";
    } else {
      col.className = "col empty-col";
    }
    col.title = fmtWeight(day.g);
    const lab = document.createElement("small");
    lab.textContent = day.label;
    wrap.appendChild(col);
    wrap.appendChild(lab);
    days.appendChild(wrap);
  }
}

/* -------------------------------------------------------------- actions */

function changeCount(id, delta) {
  const entry = entries().find((e) => e.id === id);
  if (!entry) return;
  entry.count = Math.max(1, Math.min(20, entry.count + delta));
  if (!sample.active) saveState();
  render();
}

function removeEntry(id) {
  if (sample.active) {
    sample.entries = sample.entries.filter((e) => e.id !== id);
  } else {
    state.entries = state.entries.filter((e) => e.id !== id);
    saveState();
  }
  render();
}

function addEntry(item, binUsed, count) {
  const entry = {
    id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
    item: item.name,
    grams: item.grams,
    correct: item.correct,
    bin: binUsed,
    count: count || 1,
    unlisted: !!item.unlisted,
    ts: Date.now()
  };
  if (sample.active) {
    sample.entries.push(entry);
  } else {
    state.entries.push(entry);
    saveState();
  }
  render();
  showFeedback(entry);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showFeedback(entry) {
  const box = $("#feedback");
  const bin = BINS[entry.bin];
  box.hidden = false;

  if (entry.unlisted) {
    box.className = "feedback good";
    box.innerHTML = "";
    const head = document.createElement("strong");
    head.textContent = "Logged in " + bin.name + " (" + bin.colour.toLowerCase() + ")";
    const note = document.createElement("p");
    note.textContent = "Not in the list, so this one is counted at a rough " + UNLISTED_GRAMS + " g.";
    box.appendChild(head);
    box.appendChild(note);
    return;
  }

  if (entry.bin === entry.correct) {
    box.className = "feedback good";
    box.innerHTML = "";
    const head = document.createElement("strong");
    head.textContent = "Right bin";
    const note = document.createElement("p");
    note.textContent = STREAM_RULES[entry.correct];
    box.appendChild(head);
    box.appendChild(note);
    const detail = ITEM_DETAIL[entry.item];
    const prep = document.createElement("p");
    prep.textContent = "Before it goes out: " + ((detail && detail.prep) || BIN_PREP[entry.correct]);
    box.appendChild(prep);
    const next = document.createElement("p");
    next.textContent = "After collection: " + ((detail && detail.next) || BIN_NEXT[entry.correct]);
    box.appendChild(next);
    const item = itemById(entry.item);
    if (item && item.note) {
      const extra = document.createElement("p");
      extra.textContent = item.note;
      box.appendChild(extra);
    }
    return;
  }

  const correct = BINS[entry.correct];
  box.className = "feedback bad";
  box.innerHTML = "";
  const head = document.createElement("strong");
  head.textContent = "That one goes in " + correct.name + " (" + correct.colour.toLowerCase() + ")";
  const note = document.createElement("p");
  note.textContent = STREAM_RULES[correct.key];
  box.appendChild(head);
  box.appendChild(note);
  const detail = ITEM_DETAIL[entry.item];
  const prep = document.createElement("p");
  prep.textContent = "Before it goes out: " + ((detail && detail.prep) || BIN_PREP[entry.correct]);
  box.appendChild(prep);
  const next = document.createElement("p");
  next.textContent = "After collection: " + ((detail && detail.next) || BIN_NEXT[entry.correct]);
  box.appendChild(next);

  const item = itemById(entry.item);
  if (item && item.note) {
    const extra = document.createElement("p");
    extra.textContent = item.note;
    box.appendChild(extra);
  }
}


/* ------------------------------------------------------------- camera */

// The photo path: send the picture to the Worker, get a bin back, show the
// reason and the rule, and let the person log it in one tap. Any failure
// falls back to the search box rather than guessing.
function isSupported(name) {
  const n = String(name || "").trim().toLowerCase();
  if (!n) return false;
  return SUPPORTED.some((s) => {
    const t = s.toLowerCase();
    return t === n || n.includes(t) || t.includes(n);
  });
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Storage can be refused. The camera still works, it just cannot remember.
  }
}

// A tiny average hash of the photo, so the same picture does not cost a call twice.
function photoHash(canvas) {
  const small = document.createElement("canvas");
  small.width = 16;
  small.height = 16;
  const ctx = small.getContext("2d");
  ctx.drawImage(canvas, 0, 0, 16, 16);
  const data = ctx.getImageData(0, 0, 16, 16).data;
  let total = 0;
  const greys = [];
  for (let i = 0; i < data.length; i += 4) {
    const g = (data[i] + data[i + 1] + data[i + 2]) / 3;
    greys.push(g);
    total += g;
  }
  const mean = total / greys.length;
  let bits = "";
  for (const g of greys) bits += g > mean ? "1" : "0";
  let hex = "";
  for (let i = 0; i < bits.length; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

function callsLeftToday() {
  const today = todayISO();
  const record = readJSON(CALLS_KEY, null);
  if (!record || record.day !== today) return DAILY_CAP;
  return Math.max(0, DAILY_CAP - record.count);
}

function countCall() {
  const today = todayISO();
  const record = readJSON(CALLS_KEY, null);
  const count = record && record.day === today ? record.count + 1 : 1;
  writeJSON(CALLS_KEY, { day: today, count });
}

function downscale(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 900;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.82), hash: photoHash(canvas) });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

async function analysePhoto(file) {
  const box = $("#vision");
  box.hidden = false;
  box.className = "vision";
  box.innerHTML = "<p class='soft'>Looking at the photo.</p>";

  let photo;
  try {
    photo = await downscale(file);
  } catch (err) {
    return showVisionProblem("error");
  }

  // The same photo twice costs nothing.
  const cache = readJSON(CACHE_KEY, {});
  if (cache[photo.hash]) {
    renderVision(cache[photo.hash]);
    return;
  }

  if (callsLeftToday() <= 0) {
    return showVisionProblem("daily");
  }

  try {
    const response = await fetch(VISION_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        image: photo.dataUrl,
        mime: "image/jpeg",
        items: ITEMS.map((i) => ({ n: i.n, b: i.b }))
      })
    });

    if (response.status === 429) return showVisionProblem("quota");
    if (!response.ok) return showVisionProblem("error");

    countCall();
    const data = await response.json();
    if (!data || !data.ok) {
      return showVisionProblem(data && data.error === "quota" ? "quota" : "error");
    }
    cache[photo.hash] = data.result;
    writeJSON(CACHE_KEY, cache);
    renderVision(data.result);
  } catch (err) {
    showVisionProblem(navigator.onLine === false ? "offline" : "error");
  }
}

function showVisionProblem(kind) {
  const box = $("#vision");
  box.hidden = false;
  box.className = "vision";
  const messages = {
    offline: "No connection, so the camera cannot check this. The search below still works and covers the same items.",
    quota: "The camera has used up its free quota for now. The search below covers the same items.",
    daily: "The camera has reached its limit for today on this phone. The search below covers the same items, and the camera works again tomorrow.",
    error: "That photo did not come back with an answer. Try again, or type the name below."
  };
  box.innerHTML = "";
  const p = document.createElement("p");
  p.className = "soft";
  p.textContent = messages[kind] || messages.error;
  box.appendChild(p);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "link";
  button.textContent = "Use the search instead";
  button.addEventListener("click", () => $("#q").focus());
  box.appendChild(button);
}

function renderVision(result) {
  const box = $("#vision");
  box.hidden = false;
  box.className = "vision";

  const name = (result.item || "").trim();
  const matched = ITEMS.find((i) => i.n.toLowerCase() === (result.matched_item || "").toLowerCase()) || null;
  const tested = isSupported(matched ? matched.n : name);

  // Two layers. The tested items should be near certain. Anything else is the
  // model reasoning from the four rules, and below a confidence threshold it
  // must not answer at all: it hands over to the search.
  const lowConfidence = !result.bin || result.bin === "unknown" || result.confidence === "low";
  if (lowConfidence) {
    box.innerHTML = "";
    const head = document.createElement("p");
    head.className = "soft";
    head.textContent =
      "I am not sure enough about this one" + (name ? " (" + name + ")" : "") + " to tell you a bin. Type the name below and the search will sort it.";
    box.appendChild(head);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = "Search for it";
    button.addEventListener("click", () => {
      const input = $("#q");
      input.value = name;
      input.focus();
      input.dispatchEvent(new Event("input"));
    });
    box.appendChild(button);
    return;
  }

  const bin = BINS[result.bin];
  box.innerHTML = "";

  const label = document.createElement("p");
  label.className = "soft";
  label.textContent =
    "That looks like " + (name || "this") + (tested ? ", one of the tested items." : ".");

  const binName = document.createElement("h3");
  binName.className = "vision-bin";
  binName.textContent = bin.name + " bin (" + bin.colour.toLowerCase() + ")";

  const reason = document.createElement("p");
  reason.textContent = result.reason || "";

  const rule = document.createElement("p");
  rule.className = "soft";
  rule.textContent = result.rule || STREAM_RULES[result.bin];

  const prep = document.createElement("p");
  prep.className = "soft";
  prep.textContent = "Before it goes out: " + (result.prep || BIN_PREP[result.bin]);

  const next = document.createElement("p");
  next.className = "soft";
  next.textContent = "After collection: " + (result.next || BIN_NEXT[result.bin]);

  const caution = document.createElement("p");
  caution.className = "soft";
  caution.textContent = tested
    ? result.confidence === "high"
      ? ""
      : "The camera is fairly sure. Check the rule above before you trust it."
    : "This is not one of the tested items. The answer comes from the four rules above, not from a checked list, so check it before you trust it.";

  const actions = document.createElement("div");
  actions.className = "vision-actions";

  const logIt = document.createElement("button");
  logIt.type = "button";
  logIt.className = "btn";
  logIt.textContent = "Log it in " + bin.name;
  logIt.addEventListener("click", () => {
    addEntry(
      { name: matched ? matched.n : name || "Photo item", grams: matched ? matched.g : UNLISTED_GRAMS, correct: result.bin, unlisted: !matched },
      result.bin,
      1
    );
    box.hidden = true;
    box.innerHTML = "";
  });

  const again = document.createElement("button");
  again.type = "button";
  again.className = "btn secondary";
  again.textContent = "Try another photo";
  again.addEventListener("click", () => $("#photo").click());

  actions.appendChild(logIt);
  actions.appendChild(again);

  box.appendChild(label);
  box.appendChild(binName);
  box.appendChild(reason);
  if (caution.textContent) box.appendChild(caution);
  box.appendChild(rule);
  box.appendChild(prep);
  box.appendChild(next);
  box.appendChild(actions);
}

/* ---------------------------------------------------------- bin sheet */


let sheetFromHistory = false;

function openBinSheet(item) {
  pendingItem = item;
  pendingCount = 1;
  $("#sheetCount").textContent = "1";
  $("#sheetItem").textContent = item.name + " · about " + item.grams + " g each";
  $("#sheet").hidden = false;
  document.body.style.overflow = "hidden";
  try {
    history.pushState({ sheet: true }, "");
    sheetFromHistory = true;
  } catch (err) {
    // Older browsers: the Cancel button still closes it.
  }
}

function closeBinSheet(fromHistory) {
  pendingItem = null;
  $("#sheet").hidden = true;
  document.body.style.overflow = "";
  if (sheetFromHistory && !fromHistory) {
    sheetFromHistory = false;
    try { history.back(); } catch (err) { /* nothing to unwind */ }
  }
  sheetFromHistory = false;
}

/* --------------------------------------------------------------- share */

function drawCard() {
  const week = computeWeek();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");

  const ink = "#1E1B16";
  const soft = "#5D564B";

  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header
  ctx.fillStyle = ink;
  ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("FOUR BINS", 80, 120);
  ctx.fillStyle = soft;
  ctx.font = "400 28px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(weekLabel(), 80, 168);

  // Big number
  ctx.fillStyle = "#0B5CFF";
  ctx.font = "700 200px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(week.total > 0 ? week.rate + "%" : "0", 80, 400);

  ctx.fillStyle = soft;
  ctx.font = "400 30px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(week.total > 0 ? "of everything you logged went in the right bin" : "nothing logged this week", 84, 452);
  if (week.total > 0) ctx.fillText(fmtWeight(week.correctWeight) + " of " + fmtWeight(week.total) + " this week", 84, 498);

  // Bars per bin
  let y = 580;
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const g = week.byBin[key];
    const share = week.total ? g / week.total : 0;

    ctx.fillStyle = ink;
    ctx.font = "600 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(bin.name, 116, y);

    ctx.fillStyle = "#EFEFEF";
    ctx.fillRect(330, y - 20, 480, 14);
    ctx.fillStyle = ink;
    ctx.fillRect(330, y - 20, Math.max(share * 480, g > 0 ? 8 : 0), 14);

    ctx.fillStyle = soft;
    ctx.font = "400 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(g > 0 ? fmtWeight(g) : "none", 840, y);

    y += 86;
  }

  // Worst item
  y += 20;
  if (week.worst) {
    ctx.fillStyle = soft;
    ctx.font = "600 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("THE ONE TO FIX", 80, y);
    ctx.fillStyle = ink;
    ctx.font = "700 44px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(week.worst.item, 80, y + 62);
    ctx.fillStyle = soft;
    ctx.font = "400 26px ui-sans-serif, system-ui, sans-serif";
    wrapText(ctx, "Goes in the " + BINS[week.worst.correct].name + " bin. " + fmtWeight(week.worst.grams) + " of your week was sorted into the wrong stream this way.", 80, y + 112, 920, 36);
  } else if (week.total > 0) {
    ctx.fillStyle = ink;
    ctx.font = "600 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("Nothing in the wrong bin this week.", 80, y);
  }

  ctx.fillStyle = "#A79E90";
  ctx.font = "400 24px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("Chennai four-stream segregation · logged on my own phone", 80, 1270);

  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

async function shareCard() {
  const canvas = drawCard();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;

  const file = new File([blob], "four-bins-week.png", { type: "image/png" });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "My week in four bins" });
      return;
    } catch (err) {
      // The person cancelled the share sheet, or the browser refused it.
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "four-bins-week.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* --------------------------------------------------------- sample week */

function loadSampleWeek() {
  if (sample.active) return;
  const ok = window.confirm("This opens a sample week so you can see how it works. Your own log stays exactly as it is.");
  if (!ok) return;

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const rows = [
    ["Vegetable peels", "wet", 2, 0],
    ["Leftover rice", "wet", 1, 0],
    ["Tea leaves", "wet", 2, 1],
    ["Milk packet", "wet", 2, 1],
    ["Newspaper", "dry", 1, 1],
    ["Plastic water bottle", "dry", 3, 2],
    ["Diaper", "sanitary", 1, 2],
    ["Banana peel", "wet", 3, 3],
    ["Cardboard box", "dry", 1, 3],
    ["AA battery", "dry", 2, 4],
    ["Chips packet", "dry", 2, 4],
    ["Sanitary napkin", "sanitary", 2, 5],
    ["Glass bottle", "dry", 1, 5],
    ["Egg shells", "wet", 2, 6]
  ];

  sample.entries = [];
  for (const [name, bin, count, daysAgo] of rows) {
    const item = itemById(name);
    if (!item) continue;
    sample.entries.push({
      id: "s" + String(now) + Math.random().toString(16).slice(2, 6),
      item: item.n,
      grams: item.g,
      correct: item.b,
      bin,
      count,
      unlisted: false,
      ts: now - daysAgo * day
    });
  }
  sample.active = true;
  render();
  setView("week");
}

function exitSample() {
  sample.active = false;
  sample.entries = [];
  render();
  setView("log");
}

/* ----------------------------------------------------------------- nav */

function setView(name) {
  const feedback = $("#feedback");
  if (feedback) feedback.hidden = true;
  for (const view of ["log", "week", "bins"]) {
    $("#view-" + view).hidden = view !== name;
  }
  for (const tab of document.querySelectorAll(".tabs button")) {
    tab.setAttribute("aria-selected", String(tab.dataset.view === name));
  }
  window.scrollTo({ top: 0 });
}

/* ---------------------------------------------------------------- wire */

function wire() {
  const input = $("#q");
  const results = $("#results");

  input.addEventListener("input", () => {
    const query = input.value.trim();
    results.innerHTML = "";
    $("#feedback").hidden = true;

    if (query.length < 2) {
      results.hidden = true;
      return;
    }

    const matches = searchItems(query);
    results.hidden = false;

    for (const item of matches) {
      const button = document.createElement("button");
      button.type = "button";
      const label = document.createElement("span");
      label.textContent = item.n;
      const hint = document.createElement("span");
      hint.className = "hint";
      hint.textContent = "~" + item.g + " g";
      button.appendChild(label);
      button.appendChild(hint);
      button.addEventListener("click", () => {
        input.value = "";
        results.hidden = true;
        openBinSheet({ name: item.n, grams: item.g, correct: item.b, unlisted: false });
      });
      results.appendChild(button);
    }

    if (!matches.length) {
      const box = document.createElement("div");
      box.className = "unlisted";
      const note = document.createElement("p");
      note.textContent = "Not in the list. Log it as:";
      const chips = document.createElement("div");
      chips.className = "chips";
      for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.textContent = BINS[key].name;
        chip.addEventListener("click", () => {
          const name = query.charAt(0).toUpperCase() + query.slice(1);
          input.value = "";
          results.hidden = true;
          addEntry({ name, grams: UNLISTED_GRAMS, correct: key, unlisted: true }, key, 1);
        });
        chips.appendChild(chip);
      }
      box.appendChild(note);
      box.appendChild(chips);
      results.appendChild(box);
    }
  });

  // Bin sheet
  const options = $("#binOptions");
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bin-option";
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = bin.name;
    const colour = document.createElement("span");
    colour.className = "colour";
    colour.textContent = bin.colour;
    button.appendChild(name);
    button.appendChild(colour);
    button.addEventListener("click", () => {
      const item = pendingItem;
      const count = pendingCount;
      closeBinSheet();
      if (item) addEntry(item, key, count);
    });
    options.appendChild(button);
  }

  $("#sheetMinus").addEventListener("click", () => {
    pendingCount = Math.max(1, pendingCount - 1);
    $("#sheetCount").textContent = String(pendingCount);
  });
  $("#sheetPlus").addEventListener("click", () => {
    pendingCount = Math.min(20, pendingCount + 1);
    $("#sheetCount").textContent = String(pendingCount);
  });

  $("#cancelBin").addEventListener("click", closeBinSheet);
  $("#sheet").addEventListener("click", (event) => {
    if (event.target.id === "sheet") closeBinSheet();
  });

  // Tabs
  for (const tab of document.querySelectorAll(".tabs button")) {
    tab.addEventListener("click", () => setView(tab.dataset.view));
  }

  $("#cameraBtn").addEventListener("click", () => $("#photo").click());
  $("#photoBtn").addEventListener("click", () => $("#photoFile").click());
  for (const input of ["#photo", "#photoFile"]) {
    $(input).addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (file) analysePhoto(file);
    });
  }

  $("#exitSample").addEventListener("click", exitSample);
  window.addEventListener("popstate", () => {
    if (!$("#sheet").hidden) closeBinSheet(true);
  });

  $("#shareBtn").addEventListener("click", shareCard);
  $("#sampleBtn").addEventListener("click", loadSampleWeek);

  $("#resetBtn").addEventListener("click", () => {
    const ok = window.confirm("Start a new week? This clears the entries on this device.");
    if (!ok) return;
    state = { weekStart: todayISO(), entries: [] };
    saveState();
    render();
    setView("log");
  });

  // Sources in the bins view
  const sources = $("#sources");
  for (const source of SOURCES) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = source.label;
    li.appendChild(a);
    li.appendChild(document.createTextNode(": " + source.note));
    sources.appendChild(li);
  }

  // Bins reference cards
  const ref = $("#binReference");
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const card = document.createElement("div");
    card.className = "bin-card";
    const title = document.createElement("h3");
    title.textContent = bin.name + " · " + bin.colour + " bin";
    const body = document.createElement("p");
    body.textContent = STREAM_RULES[key];
    card.appendChild(title);
    card.appendChild(body);
    ref.appendChild(card);
  }
}

/* ------------------------------------------------------------------ go */

wire();
render();
setView("log");
