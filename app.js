// Four Bins: a week of your waste, sorted.
// Plain JavaScript. No framework, no build step, no network calls.
// Everything the person logs stays in this browser (localStorage).

const STORE_KEY = "fourbins.v1";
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
let pendingItem = null; // the item waiting for "which bin did you use"

/* ------------------------------------------------------------- helpers */

function gramsOf(entry) {
  return entry.grams * entry.count;
}

function fmtWeight(g) {
  if (g >= 1000) {
    const kg = g / 1000;
    if (kg >= 10) return Math.round(kg) + " kg";
    return kg.toFixed(2).replace(/0$/, "") + " kg";
  }
  return Math.round(g) + " g";
}

function fmtDay(iso) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function weekLabel() {
  const start = new Date(state.weekStart + "T12:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return fmtDay(state.weekStart) + " to " + fmtDay(isoDate(end));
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

  for (const entry of state.entries) {
    const g = gramsOf(entry);
    byBin[entry.bin] += g;
    total += g;
    items += entry.count;
    if (!entry.unlisted && entry.bin !== entry.correct) mistakes.push(entry);
  }

  const diverted = byBin.wet + byBin.dry;
  const rate = total > 0 ? Math.round((diverted / total) * 100) : 0;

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

  return { byBin, total, items, diverted, rate, mistakes, worst };
}

/* --------------------------------------------------------------- render */

function render() {
  $("#weekLabel").textContent = weekLabel();
  renderToday();
  renderWeek();
}

function renderToday() {
  const list = $("#todayList");
  const today = todayISO();
  const todays = state.entries
    .filter((e) => entryDay(e) === today)
    .sort((a, b) => b.ts - a.ts);

  list.innerHTML = "";
  $("#todayEmpty").hidden = todays.length > 0;

  let total = 0;
  for (const entry of todays) {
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
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = bin.hex;
    meta.appendChild(dot);
    meta.appendChild(
      document.createTextNode(
        bin.name + (wrong ? " (should be " + BINS[entry.correct].name + ")" : "") + " · " + fmtWeight(gramsOf(entry))
      )
    );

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

  $("#todayTotal").textContent = fmtWeight(total);
}

function renderWeek() {
  const week = computeWeek();

  // Ring
  const circumference = 2 * Math.PI * 54;
  const arc = $("#ringArc");
  arc.setAttribute("stroke-dasharray", String(circumference));
  arc.setAttribute("stroke-dashoffset", String(circumference * (1 - week.rate / 100)));
  $("#rateNum").textContent = week.rate + "%";
  $("#rateCaption").textContent = week.total
    ? fmtWeight(week.diverted) + " of " + fmtWeight(week.total) + " went to the green or blue stream"
    : "Log something to see your week";

  $("#statTotal").textContent = fmtWeight(week.total);
  $("#statItems").textContent = String(week.items);
  $("#statWrong").textContent = String(week.mistakes.length);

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

  // Bin breakdown
  const breakdown = $("#breakdown");
  breakdown.innerHTML = "";
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const g = week.byBin[key];
    const share = week.total ? (g / week.total) * 100 : 0;

    const row = document.createElement("div");
    row.className = "bin-line";

    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = bin.hex;

    const label = document.createElement("span");
    label.textContent = bin.name;

    const track = document.createElement("span");
    track.className = "bar-track";
    const fill = document.createElement("span");
    fill.className = "bar-fill";
    fill.style.width = Math.max(share, g > 0 ? 3 : 0) + "%";
    fill.style.background = bin.hex;
    track.appendChild(fill);

    const amt = document.createElement("span");
    amt.className = "amt";
    amt.textContent = g > 0 ? fmtWeight(g) : "none";

    row.appendChild(dot);
    row.appendChild(label);
    row.appendChild(track);
    row.appendChild(amt);
    breakdown.appendChild(row);
  }

  // Seven day columns
  const days = $("#days");
  days.innerHTML = "";
  const start = new Date(state.weekStart + "T12:00:00");
  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const key = isoDate(d);
    let g = 0;
    for (const entry of state.entries) {
      if (entryDay(entry) === key) g += gramsOf(entry);
    }
    perDay.push({ key, g, label: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
  }
  const peak = Math.max(1, ...perDay.map((p) => p.g));

  for (const day of perDay) {
    const wrap = document.createElement("div");
    wrap.className = "day";
    const col = document.createElement("div");
    col.className = "col" + (day.g > 0 ? " has" : "");
    col.style.height = Math.round((day.g / peak) * 62) + "px";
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
  const entry = state.entries.find((e) => e.id === id);
  if (!entry) return;
  entry.count = Math.max(1, Math.min(20, entry.count + delta));
  saveState();
  render();
}

function removeEntry(id) {
  state.entries = state.entries.filter((e) => e.id !== id);
  saveState();
  render();
}

function addEntry(item, binUsed) {
  const entry = {
    id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
    item: item.name,
    grams: item.grams,
    correct: item.correct,
    bin: binUsed,
    count: 1,
    unlisted: !!item.unlisted,
    ts: Date.now()
  };
  state.entries.push(entry);
  saveState();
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
  const item = itemById(entry.item);
  if (item && item.note) {
    const extra = document.createElement("p");
    extra.textContent = item.note;
    box.appendChild(extra);
  }
}

/* ---------------------------------------------------------- bin sheet */

function openBinSheet(item) {
  pendingItem = item;
  $("#sheetItem").textContent = item.name;
  $("#sheet").hidden = false;
  document.body.style.overflow = "hidden";
}

function closeBinSheet() {
  pendingItem = null;
  $("#sheet").hidden = true;
  document.body.style.overflow = "";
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
  ctx.fillStyle = ink;
  ctx.font = "700 200px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(week.rate + "%", 80, 400);

  ctx.fillStyle = soft;
  ctx.font = "400 30px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("diverted from landfill this week", 84, 452);
  ctx.fillText(fmtWeight(week.diverted) + " of " + fmtWeight(week.total) + " kept in the green and blue streams", 84, 498);

  // Bars per bin
  let y = 580;
  for (const key of ["wet", "dry", "sanitary", "hazardous"]) {
    const bin = BINS[key];
    const g = week.byBin[key];
    const share = week.total ? g / week.total : 0;

    ctx.fillStyle = bin.hex;
    ctx.fillRect(80, y - 26, 16, 36);

    ctx.fillStyle = ink;
    ctx.font = "600 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(bin.name, 116, y);

    ctx.fillStyle = "#E7E0D4";
    ctx.fillRect(330, y - 20, 480, 14);
    ctx.fillStyle = bin.hex;
    ctx.fillRect(330, y - 20, Math.max(share * 480, g > 0 ? 8 : 0), 14);

    ctx.fillStyle = soft;
    ctx.font = "400 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(g > 0 ? fmtWeight(g) : "none", 840, y);

    y += 86;
  }

  // Worst item
  y += 20;
  if (week.worst) {
    ctx.fillStyle = "#C0392B";
    ctx.font = "600 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("THE ONE TO FIX", 80, y);
    ctx.fillStyle = ink;
    ctx.font = "700 44px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(week.worst.item, 80, y + 62);
    ctx.fillStyle = soft;
    ctx.font = "400 26px ui-sans-serif, system-ui, sans-serif";
    wrapText(ctx, "Goes in the " + BINS[week.worst.correct].name + " bin. " + fmtWeight(week.worst.grams) + " of your week was sorted into the wrong stream this way.", 80, y + 112, 920, 36);
  } else if (week.total > 0) {
    ctx.fillStyle = "#2E7D46";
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
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const sample = [
    ["Vegetable peels", "wet", 2, 0],
    ["Leftover rice", "wet", 1, 0],
    ["Tea leaves", "wet", 2, 1],
    ["Milk packet", "wet", 2, 1], // wrong: should be dry
    ["Newspaper", "dry", 1, 1],
    ["Plastic water bottle", "dry", 3, 2],
    ["Diaper", "sanitary", 1, 2],
    ["Banana peel", "wet", 3, 3],
    ["Cardboard box", "dry", 1, 3],
    ["AA battery", "dry", 2, 4], // wrong: should be hazardous
    ["Chips packet", "dry", 2, 4],
    ["Sanitary napkin", "sanitary", 2, 5],
    ["Glass bottle", "dry", 1, 5],
    ["Egg shells", "wet", 2, 6]
  ];

  const sixDaysAgo = new Date();
  sixDaysAgo.setDate(sixDaysAgo.getDate() - 6);
  state = { weekStart: isoDate(sixDaysAgo), entries: [] };
  for (const [name, bin, count, daysAgo] of sample) {
    const item = itemById(name);
    if (!item) continue;
    state.entries.push({
      id: String(now) + Math.random().toString(16).slice(2, 6),
      item: item.n,
      grams: item.g,
      correct: item.b,
      bin,
      count,
      unlisted: false,
      ts: now - daysAgo * day
    });
  }
  saveState();
  render();
  setView("week");
}

/* ----------------------------------------------------------------- nav */

function setView(name) {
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
          openBinSheet({ name, grams: UNLISTED_GRAMS, correct: key, unlisted: true });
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
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = bin.hex;
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = bin.name;
    const colour = document.createElement("span");
    colour.className = "colour";
    colour.textContent = bin.colour;
    button.appendChild(swatch);
    button.appendChild(name);
    button.appendChild(colour);
    button.addEventListener("click", () => {
      const item = pendingItem;
      closeBinSheet();
      if (item) addEntry(item, key);
    });
    options.appendChild(button);
  }

  $("#cancelBin").addEventListener("click", closeBinSheet);
  $("#sheet").addEventListener("click", (event) => {
    if (event.target.id === "sheet") closeBinSheet();
  });

  // Tabs
  for (const tab of document.querySelectorAll(".tabs button")) {
    tab.addEventListener("click", () => setView(tab.dataset.view));
  }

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
    const head = document.createElement("div");
    head.className = "bin-head";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.style.background = bin.tint;
    badge.style.color = bin.hex;
    badge.textContent = bin.name.charAt(0);
    const title = document.createElement("h3");
    title.textContent = bin.name + " · " + bin.colour + " bin";
    head.appendChild(badge);
    head.appendChild(title);
    const body = document.createElement("p");
    body.textContent = STREAM_RULES[key];
    card.appendChild(head);
    card.appendChild(body);
    ref.appendChild(card);
  }
}

/* ------------------------------------------------------------------ go */

wire();
render();
setView("log");
