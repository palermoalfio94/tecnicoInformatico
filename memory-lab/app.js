/* Stato, navigazione e motore del laboratorio. Script classici per funzionare anche con file://. */
"use strict";
const $ = (s) => document.querySelector(s),
  root = $("#app"),
  STORE = "memory-lab-v1";
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// Consumi didattici in GB: ogni pulsante rappresenta un programma diverso.
const RAM_APPS = [
  ["Browser", 1.5, "🌐"],
  ["Scrittura testi", 1, "📝"],
  ["Musica", 0.5, "♫"],
  ["Posta elettronica", 0.5, "✉"],
  ["Chat", 0.5, "💬"],
  ["Lettore PDF", 0.5, "▤"],
  ["Calcolatrice", 0.25, "＋"],
  ["Blocco note", 0.25, "▥"],
  ["Videogioco", 4, "🎮"],
  ["Montaggio video", 3, "🎬"],
];
const ramUsage = (ram) => ram.open.reduce((total, i) => total + RAM_APPS[i][1], 0);
const ramAmount = (gb) => gb.toLocaleString("it-IT", { maximumFractionDigits: 2 });
const defaults = () => ({
  version: 1,
  name: "",
  avatar: 0,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  tutorial: false,
  visited: [],
  completed: [false, false, false, false, false, false],
  best: [0, 0, 0, 0, 0, 0],
  notes: [false, false, false, false, false, false],
  discovery: [0, 0, 0, 0, 0, 0],
  experiments: [false, false, false, false, false, false],
  observations: ["", "", "", "", "", ""],
  quiz: [null, null, null, null, null, null],
  sims: {
    ram: {
      labVersion: 2,
      recovered: false,
      open: [],
      power: true,
      saved: false,
      opened: [],
      overflow: false,
      shutdown: false,
    },
    rom: {
      labVersion: 2,
      introRead: false,
      demoSeen: false,
      locked: 0,
      powerOff: false,
      prediction: null,
      verified: false,
      sequence: [],
      pool: shuffle([0, 1, 2, 3]),
      missing: false,
      failed: false,
      booted: false,
    },
    cache: { slots: [], requests: 0, hits: 0, evictions: 0, last: "" },
    hdd: {
      files: [],
      serial: 0,
      savedKinds: [],
      reads: 0,
      deletes: 0,
      cycled: false,
      power: true,
    },
    ssd: { race: false, started: 0, scenarios: [false, false, false, false] },
    units: {
      files: [],
      serial: 0,
      kinds: [],
      overflow: false,
      conversions: [false, false, false],
      photoAnswer: null,
    },
  },
  final: {
    clients: [false, false, false],
    current: 0,
    solution: null,
    reason: null,
    flowStep: -1,
    flowDone: false,
    complete: false,
    date: "",
  },
});
function loadState() {
  const fresh = defaults();
  try {
    const data = JSON.parse(localStorage.getItem(STORE) || "null");
    if (!data || data.version !== 1) return fresh;
    if (typeof data.name === "string") fresh.name = data.name.slice(0, 40);
    if (Number.isInteger(data.avatar)) fresh.avatar = clamp(data.avatar, 0, 3);
    fresh.reduced = Boolean(data.reduced);
    fresh.tutorial = Boolean(data.tutorial);
    for (const key of ["completed", "notes", "experiments"])
      if (Array.isArray(data[key]) && data[key].length === 6)
        fresh[key] = data[key].map((v) => v === true);
    if (Array.isArray(data.best) && data.best.length === 6)
      fresh.best = data.best.map((n) =>
        Number.isInteger(n) && n >= 0 && n <= 100 && n % 20 === 0 ? n : 0,
      );
    fresh.completed = fresh.best.map((n, i) => n >= 70 && fresh.experiments[i]);
    fresh.notes = fresh.experiments.slice();
    if (Array.isArray(data.visited))
      fresh.visited = [
        ...new Set(
          data.visited.filter((n) => Number.isInteger(n) && n >= 0 && n < 6),
        ),
      ];
    if (Array.isArray(data.discovery) && data.discovery.length === 6)
      fresh.discovery = data.discovery.map((n) =>
        Number.isInteger(n) ? clamp(n, 0, 3) : 0,
      );
    if (Array.isArray(data.observations) && data.observations.length === 6)
      fresh.observations = data.observations.map((s) =>
        typeof s === "string" ? s.slice(0, 1200) : "",
      );
    // Ogni simulazione è validata separatamente: dati danneggiati non impediscono l'accesso.
    const s = data.sims || {};
    if (s.ram && Array.isArray(s.ram.open)) {
      // Le vecchie quattro applicazioni mantengono il loro significato.
      const current = s.ram.labVersion === 2;
      const mapOld = [0, 8, 9, 2];
      const valid = (n) => Number.isInteger(n) && n >= 0 && n < (current ? RAM_APPS.length : 4);
      const restore = (ids) => [...new Set(ids.filter(valid).map(n => current ? n : mapOld[n]))];
      const ram = fresh.sims.ram;
      ram.open = restore(s.ram.open);
      ram.opened = Array.isArray(s.ram.opened) ? restore(s.ram.opened) : [];
      for (const key of ["saved", "shutdown"]) ram[key] = s.ram[key] === true;
      // La nuova sfida va provata: un vecchio tentativo di apertura non era un blocco.
      ram.overflow = current && s.ram.overflow === true;
      ram.recovered = ram.overflow && current && s.ram.recovered === true;
      if (ramUsage(ram) > 8) ram.overflow = true;
    }
    if (
      s.rom &&
      Array.isArray(s.rom.sequence) &&
      s.rom.sequence.every((n) => Number.isInteger(n) && n >= 0 && n < 4) &&
      new Set(s.rom.sequence).size === s.rom.sequence.length
    ) {
      fresh.sims.rom = {
        sequence: s.rom.labVersion === 2 ? s.rom.sequence : [],
        pool:
          Array.isArray(s.rom.pool) &&
          s.rom.pool.length === 4 &&
          new Set(s.rom.pool).size === 4 &&
          s.rom.pool.every((n) => Number.isInteger(n) && n >= 0 && n < 4)
            ? s.rom.pool
            : fresh.sims.rom.pool,
        missing: !!s.rom.missing,
        failed: !!s.rom.failed,
        booted: !!s.rom.booted,
        labVersion: 2,
        introRead: s.rom.labVersion === 2 && s.rom.introRead === true,
        demoSeen: s.rom.labVersion === 2 && s.rom.demoSeen === true,
        locked: s.rom.labVersion === 2 && Number.isInteger(s.rom.locked)
          ? Math.min(clamp(s.rom.locked, 0, 4), s.rom.sequence.findIndex((n, i) => n !== i) === -1 ? s.rom.sequence.length : s.rom.sequence.findIndex((n, i) => n !== i)) : 0,
        powerOff: s.rom.labVersion === 2 && s.rom.powerOff === true,
        prediction: s.rom.labVersion === 2 && ["yes", "no"].includes(s.rom.prediction) ? s.rom.prediction : null,
        verified: s.rom.labVersion === 2 && s.rom.verified === true,
      };
    }
    if (
      s.cache &&
      Array.isArray(s.cache.slots) &&
      s.cache.slots.length <= 3 &&
      new Set(s.cache.slots).size === s.cache.slots.length &&
      s.cache.slots.every((v) => ["A", "B", "C", "D", "E"].includes(v)) &&
      ["requests", "hits", "evictions"].every(
        (k) => Number.isInteger(s.cache[k]) && s.cache[k] >= 0,
      ) &&
      s.cache.hits <= s.cache.requests
    ) {
      fresh.sims.cache = {
        ...s.cache,
        last: typeof s.cache.last === "string" ? s.cache.last : "",
      };
    }
    for (const id of ["hdd", "units"]) {
      const v = s[id];
      if (
        v &&
        Array.isArray(v.files) &&
        v.files.length <= 500 &&
        v.files.every(
          (f) =>
            f &&
            typeof f.id === "string" &&
            typeof f.name === "string" &&
            f.name.length <= 80 &&
            Number.isFinite(f.mb) &&
            f.mb > 0 &&
            f.mb <= 8000 &&
            typeof f.kind === "string",
        ) &&
        v.files.reduce((t, f) => t + f.mb, 0) <= 8000
      ) {
        fresh.sims[id].files = v.files;
        fresh.sims[id].serial =
          Number.isInteger(v.serial) && v.serial >= 0
            ? v.serial
            : v.files.length;
        const kindKey = id === "hdd" ? "savedKinds" : "kinds";
        fresh.sims[id][kindKey] = Array.isArray(v[kindKey])
          ? [...new Set(v[kindKey].filter((x) => typeof x === "string"))]
          : [];
        if (id === "hdd") {
          fresh.sims.hdd.reads =
            Number.isInteger(v.reads) && v.reads >= 0 ? v.reads : 0;
          fresh.sims.hdd.deletes =
            Number.isInteger(v.deletes) && v.deletes >= 0 ? v.deletes : 0;
          fresh.sims.hdd.cycled = !!v.cycled;
          fresh.sims.hdd.power = v.power !== false;
        } else {
          fresh.sims.units.overflow = !!v.overflow;
          fresh.sims.units.photoAnswer = ["yes", "no"].includes(v.photoAnswer)
            ? v.photoAnswer
            : null;
          fresh.sims.units.conversions =
            Array.isArray(v.conversions) && v.conversions.length === 3
              ? v.conversions.map(Boolean)
              : [false, false, false];
        }
      }
    }
    if (s.ssd) {
      fresh.sims.ssd.race = !!s.ssd.race;
      fresh.sims.ssd.started = 0;
      if (Array.isArray(s.ssd.scenarios) && s.ssd.scenarios.length === 4)
        fresh.sims.ssd.scenarios = s.ssd.scenarios.map(Boolean);
    }
    if (Array.isArray(data.quiz) && data.quiz.length === 6)
      fresh.quiz = data.quiz.map((q, i) => {
        if (
          !q ||
          !Array.isArray(q.ids) ||
          q.ids.length !== 5 ||
          new Set(q.ids).size !== 5 ||
          !q.ids.every(
            (n) =>
              Number.isInteger(n) && n >= 0 && n < CONTENT[i].questions.length,
          ) ||
          !Number.isInteger(q.index) ||
          q.index < 0 ||
          q.index > 5 ||
          !Array.isArray(q.results) ||
          q.results.length !== q.index ||
          !q.results.every((v) => typeof v === "boolean")
        )
          return null;
        return {
          ids: q.ids,
          index: q.index,
          results: q.results,
          answered: typeof q.answered === "boolean" ? q.answered : null,
          draft: null,
          orderPool: [],
        };
      });
    if (data.final && fresh.completed.every(Boolean)) {
      const f = data.final;
      if (Array.isArray(f.clients) && f.clients.length === 3)
        fresh.final.clients = f.clients.map(Boolean);
      fresh.final.current = Number.isInteger(f.current)
        ? clamp(f.current, 0, 2)
        : 0;
      fresh.final.flowDone = !!f.flowDone && fresh.final.clients.every(Boolean);
      fresh.final.complete = !!f.complete && fresh.final.flowDone;
      fresh.final.date = typeof f.date === "string" ? f.date.slice(0, 30) : "";
    }
    return fresh;
  } catch (e) {
    return fresh;
  }
}
let notebookReturn = { view: "home", station: 0, phase: "discover" };
let state = loadState(),
  view = "home",
  station = 0,
  phase = "discover",
  message = "",
  messageType = "",
  byteText = "",
  byteCollapsed = false,
  toastTimer,
  raceTimer = null,
  flowTimer = null,
  romTimer = null,
  romPlayback = null;
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
    $("#saveState").textContent =
      "Offline · progressi salvati su questo dispositivo";
  } catch (e) {
    $("#saveState").textContent =
      "Salvataggio non disponibile: non chiudere la pagina";
  }
  header();
}
function header() {
  document.body.classList.toggle("reduced", state.reduced);
  $("#student").innerHTML = state.name
    ? '<span class="student-avatar">' +
      avatar(state.avatar) +
      "</span><span>" +
      esc(state.name) +
      " · " +
      state.completed.filter(Boolean).length +
      "/6 postazioni</span>"
    : "";
  $("#noteCount").textContent = state.notes.filter(Boolean).length + "/6";
  $("#motion").textContent = "Animazioni: " + (state.reduced ? "OFF" : "ON");
  $("#motion").setAttribute("aria-pressed", String(state.reduced));
  $("#progressBar").style.width =
    ((state.completed.filter(Boolean).length + (state.final.complete ? 1 : 0)) /
      7) *
      100 +
    "%";
}
function say(text) {
  byteText = text;
  $("#announcer").textContent = text;
  renderByte();
}
function renderByte() {
  $("#byte").className = byteCollapsed ? "collapsed" : "";
  $("#byte").innerHTML =
    `<div class="byte-bot">${robot()}</div><div class="byte-text"><span class="byte-name">BYTE / GUIDA DEL LAB</span><p>${esc(byteText)}</p><button id="rereadByte">${byteCollapsed ? "Riapri BYTE" : "Rileggi"}</button><button id="collapseByte">${byteCollapsed ? "" : "Riduci"}</button></div>`;
  $("#rereadByte").onclick = () => {
    byteCollapsed = false;
    renderByte();
    if (byteText) $("#announcer").textContent = byteText;
  };
  $("#collapseByte").hidden = byteCollapsed;
  $("#collapseByte").onclick = () => {
    byteCollapsed = true;
    renderByte();
  };
}
function feedback(text, type = "") {
  message = text;
  messageType = type;
  $("#announcer").textContent = text;
}
function feedbackHTML() {
  return `<div class="feedback ${messageType}" role="status">${esc(message || "Osserva, prova e controlla che cosa cambia. Gli errori sono parte del laboratorio.")}</div>`;
}
function toast(text) {
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").hidden = true), 3500);
}
function dialog(title, html, buttons = [["Ho capito", () => {}]]) {
  $("#dialogTitle").textContent = title;
  $("#dialogBody").innerHTML = html;
  $("#dialogActions").innerHTML = buttons
    .map(
      (b, i) =>
        `<button data-dialog="${i}" class="${i === buttons.length - 1 ? "primary" : ""}">${esc(b[0])}</button>`,
    )
    .join("");
  $("#dialogActions")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("#dialog").close();
          buttons[Number(b.dataset.dialog)][1]();
        }),
    );
  $("#dialog").showModal();
}
$("#byteHelp").onclick = () =>
  dialog(
    "BYTE · La tua guida",
    `<div class="byte-dialog-robot">${robot()}</div><p>${esc(byteText)}</p>`,
  );
function go(next, idx = station, nextPhase = phase) {
  stopROMPlayback();
  clearInterval(raceTimer);
  raceTimer = null;
  clearTimeout(flowTimer);
  flowTimer = null;
  view = next;
  station = idx;
  phase = nextPhase;
  message = "";
  messageType = "";
  if (view === "station") {
    if (!state.visited.includes(idx)) state.visited.push(idx);
    say(CONTENT[idx].intro);
  } else if (view === "home")
    say(
      state.name
        ? "Bentornato nel laboratorio. Le sei postazioni sono tutte esplorabili: scegli tu l’ordine. In ogni postazione scopri il concetto, completa l’esperimento e dimostra ciò che hai imparato. Il tuo quaderno raccoglie automaticamente le osservazioni. Per la missione finale servono almeno 70 punti in ciascuna verifica."
        : "Ciao, sono BYTE. Ti accompagnerò tra memorie, chip e archivi. Scegli un avatar e inserisci il tuo nome, o un nome di fantasia: non serve un account. Faremo esperimenti veri nel nostro modello virtuale. Niente fretta: puoi ripassare, riprovare e stampare il tuo quaderno.",
    );
  save();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  const h = root.querySelector("h1");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}
$("#home").onclick = () => go("home");
$("#notebook").onclick = openNotebook;
$("#motion").onclick = () => {
  state.reduced = !state.reduced;
  save();
};
$("#reset").onclick = () =>
  dialog(
    "Ricominciare da zero?",
    "<p>Questa azione cancella il nome e i progressi di Memory Lab su questo browser. Operazione PC non viene modificato.</p>",
    [
      ["Annulla", () => {}],
      [
        "Cancella questa partita",
        () => {
          state = defaults();
          byteCollapsed = false;
          go("home");
        },
      ],
    ],
  );
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
// Illustrazioni SVG originali, incorporate e utilizzabili offline.
function robot() {
  return '<svg viewBox="0 0 90 85" aria-hidden="true"><path d="M45 9V2m-5 0h10" stroke="#82e7c6" stroke-width="3"/><rect x="9" y="18" width="72" height="49" rx="16" fill="#82e7c6"/><rect x="20" y="28" width="50" height="24" rx="9" fill="#153246"/><circle cx="34" cy="40" r="5" fill="#c8ffe5"/><circle cx="57" cy="40" r="5" fill="#c8ffe5"/><path d="M35 59h20M18 73l-5 8m59-8 5 8M4 33v15m82-15v15" stroke="#82e7c6" stroke-width="5" stroke-linecap="round"/></svg>';
}
function avatar(id) {
  const c = ["#82e7c6", "#b8a1ff", "#ffd071", "#ff9fba"][id];
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M9 79c0-24 62-24 62 0" fill="${c}"/><circle cx="40" cy="32" r="23" fill="#eec6aa"/><path d="M17 29C14 1 69-4 64 32L52 15 21 31" fill="${["#273e57", "#553a51", "#343d54", "#4d3241"][id]}"/><circle cx="32" cy="34" r="2.4" fill="#203344"/><circle cx="49" cy="34" r="2.4" fill="#203344"/><path d="M34 46q7 6 14-1" fill="none" stroke="#926c67" stroke-width="2"/>${id === 1 ? '<path d="M20 32h17v9H20zm24 0h17v9H44zm-7 3h7" fill="none" stroke="#31465b" stroke-width="2"/>' : ""}</svg>`;
}
function hardware(id) {
  let inner = "";
  const c = CONTENT.find((s) => s.id === id)?.color || "#82e7c6";
  if (id === "ram")
    inner = `<path d="m16 69 160-28 14 55-160 27z" fill="#295847" stroke="${c}"/><path d="m30 113 142-25" stroke="#cbb76c" stroke-width="9" stroke-dasharray="7 3"/>${[0, 1, 2, 3].map((_, i) => `<path d="m${37 + i * 33} 73 22-4 5 21-22 4z" fill="#112f2d" stroke="#7abf9f"/>`).join("")}`;
  else if (id === "rom")
    inner = `<rect x="50" y="35" width="104" height="85" rx="8" fill="#4b3f70" stroke="${c}"/><path d="M40 47h-13m13 20H27m13 20H27m13 20H27m137-60h14m-14 20h14m-14 20h14m-14 20h14M65 25V12m25 13V12m25 13V12m25 13V12M65 130v13m25-13v13m25-13v13m25-13v13" stroke="${c}" stroke-width="5"/><rect x="69" y="55" width="65" height="42" rx="4" fill="#211b37"/><path d="m99 60-13 23h16l-3 17 20-26h-18l9-14z" fill="${c}"/>`;
  else if (id === "cache")
    inner = `<path d="M33 40h137v85H33z" fill="#5b492d" stroke="${c}"/><path d="M23 52H8m15 20H8m15 20H8m15 20H8m172-60h15m-15 20h15m-15 20h15m-15 20h15M51 30V16m25 14V16m25 14V16m25 14V16m25 14V16" stroke="${c}" stroke-width="4"/><rect x="61" y="58" width="80" height="50" rx="7" fill="#251e17"/><path d="m101 61-22 29h20l-4 17 25-32h-22z" fill="${c}"/>`;
  else if (id === "hdd")
    inner =
      '<rect x="20" y="12" width="160" height="138" rx="13" fill="#334e70" stroke="#82baff" stroke-width="2"/><g class="platter"><circle cx="100" cy="82" r="54" fill="#9eafc5"/><circle cx="100" cy="82" r="43" fill="none" stroke="#71869f" stroke-width="9"/><path d="M100 28v108M46 82h108" stroke="#b7c8d9"/><circle cx="100" cy="82" r="13" fill="#304866"/></g><g class="head"><path d="m170 136-40-72-13 10 40 65z" fill="#d5e4ef" stroke="#536d87" stroke-width="2"/><circle cx="168" cy="136" r="9" fill="#6a8ba4"/></g><circle cx="32" cy="25" r="3" fill="#9bb9d4"/>';
  else if (id === "ssd")
    inner = `<rect x="17" y="30" width="171" height="112" rx="10" fill="#573b50" stroke="${c}"/><rect x="33" y="47" width="137" height="74" rx="5" fill="#2d243b"/>${[0, 1, 2].map((_, i) => `<rect x="${42 + i * 41}" y="60" width="31" height="34" rx="3" fill="#84657c" stroke="${c}"/>`).join("")}<path d="M41 109h100" stroke="${c}" stroke-width="3"/><path d="M49 142v9m12-9v9m12-9v9m12-9v9m12-9v9" stroke="#ddc072" stroke-width="5"/>`;
  else if (id === "units")
    inner = `<rect x="40" y="47" width="126" height="76" rx="20" fill="#3e6347" stroke="${c}"/><path d="M165 65h29v39h-29" fill="#a4b4a0" stroke="#80987b" stroke-width="3"/><path d="M175 70v29m10-29v29" stroke="#657c65" stroke-width="4"/><text x="103" y="94" text-anchor="middle" fill="#d9ffca" font-size="24" font-family="monospace">8 GB</text><path d="M53 39v-9m20 5v-18m20 14v-9" stroke="${c}" stroke-width="3"/>`;
  else
    inner =
      '<rect x="40" y="30" width="120" height="100" rx="10" fill="#294653" stroke="#82e7c6"/><text x="100" y="88" text-anchor="middle" fill="#82e7c6" font-size="28" font-family="monospace">CPU</text>';
  return `<svg class="hardware" viewBox="0 0 210 165" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}
function labRoom(compact = false) {
  return `<div class="lab-room"><span class="room-label">MEMORY RESEARCH FACILITY / LAB 06</span><div class="room-light"></div><div class="room-stations">${CONTENT.map((s, i) => `<button class="bench ${compact ? "compact" : ""} ${state.completed[i] ? "completed" : ""}" style="--accent:${s.color}" data-station="${i}" ${compact ? 'tabindex="-1" aria-hidden="true"' : ""}><span class="bench-status">${state.completed[i] ? "✓ " + state.best[i] + "/100" : state.experiments[i] ? "ESPERIMENTO ✓" : state.visited.includes(i) ? "IN CORSO" : "ESPLORA"}</span>${hardware(s.id)}<strong>${s.name}</strong><span>${s.label}</span>${compact ? "" : `<span class="bench-score">Verifica: ${state.best[i]}/100</span>`}</button>`).join("")}</div></div>`;
}
function render() {
  header();
  if (view === "home") home();
  else if (view === "station") stationScreen();
  else if (view === "notebook") notebook();
  else if (view === "final") finalMission();
  else if (view === "diploma") diploma();
  renderByte();
}
function home() {
  if (!state.name) {
    root.innerHTML = `<section class="welcome"><div class="welcome-copy"><div class="eyebrow">IL TUO PRIMO TURNO IN LABORATORIO</div><h1>Grandi idee.<br>Piccole <span>memorie.</span></h1><h2 style="font-size:22px">MEMORY LAB</h2><p>Diventa un tecnico delle memorie del computer. Sei postazioni da esplorare, esperimenti da vivere e un quaderno da portare con te.</p><div class="login"><form id="entryForm"><label for="name">Come ti chiami? Puoi usare un nome di fantasia.</label><input id="name" type="text" maxlength="40" required autocomplete="off" placeholder="Il tuo nome"><label>Scegli il tuo avatar</label><div class="avatars">${[0, 1, 2, 3].map((i) => `<button class="avatar ${state.avatar === i ? "selected" : ""}" type="button" data-avatar="${i}" aria-label="Avatar ${i + 1}" aria-pressed="${state.avatar === i}">${avatar(i)}</button>`).join("")}</div><button class="primary" type="submit">Entra nel laboratorio</button></form><p class="muted" style="font-size:13px;margin-top:16px">Circa 60 minuti · Nessun timer · Tutto offline</p></div></div>${labRoom(true)}</section>`;
    root.querySelectorAll("[data-avatar]").forEach(
      (b) =>
        (b.onclick = () => {
          state.avatar = Number(b.dataset.avatar);
          root.querySelectorAll("[data-avatar]").forEach((n) => {
            n.classList.toggle("selected", n === b);
            n.setAttribute("aria-pressed", String(n === b));
          });
          save();
        }),
    );
    $("#entryForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#name").value.trim();
      if (!name) {
        toast("Inserisci un nome per entrare.");
        return;
      }
      state.name = name;
      go("home");
      tutorial();
    };
    return;
  }
  const count = state.completed.filter(Boolean).length,
    total = state.best.reduce((a, b) => a + b, 0);
  root.innerHTML = `<div class="lab-top"><div><div class="eyebrow">IL LABORATORIO È TUO. SCEGLI DOVE INIZIARE.</div><h1>Bentornato, ${esc(state.name)}.</h1><p>Ogni memoria ha un ruolo. Scoprilo mettendola alla prova.</p></div><div class="lab-stats"><div><strong>${count}/6</strong><span>POSTAZIONI SUPERATE</span></div><div><strong>${total}<small style="font-size:14px">/600</small></strong><span>MIGLIORI RISULTATI</span></div></div></div>${labRoom()}<div class="final-console"><div class="console-symbol">⌘</div><div><h3>Missione finale: ripara il computer</h3><p>${count === 6 ? "Tre clienti ti aspettano. È il momento di unire le competenze." : "Supera le sei postazioni con almeno 70/100 per aprire l’officina."}</p></div><button id="enterFinal" class="${count === 6 ? "primary" : ""}" ${count !== 6 ? "disabled" : ""}>${state.final.complete ? "Rivedi il diploma" : count === 6 ? "Entra nell’officina" : "Officina bloccata"}</button></div><div class="actions"><button id="tutorial" class="quiet small">Rileggi il tutorial</button><span class="muted" style="font-size:14px">I punteggi crescono con il miglior tentativo. Nessuna classifica.</span></div>`;
  root
    .querySelectorAll("[data-station]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          go("station", Number(b.dataset.station), "discover")),
    );
  $("#enterFinal").onclick = () =>
    go(state.final.complete ? "diploma" : "final");
  $("#tutorial").onclick = tutorial;
}
function tutorial() {
  dialog(
    "Benvenuto, tecnico delle memorie",
    `<p>Le sei postazioni sono tutte accessibili. Scegli quella che ti incuriosisce: non c’è un ordine obbligatorio.</p><ol><li><b>Scopri:</b> sfoglia quattro brevi spiegazioni illustrate.</li><li><b>Sperimenta:</b> usa il modello e completa gli obiettivi. Ricevi una pagina del quaderno.</li><li><b>Dimostra:</b> rispondi a cinque esercizi. Ogni risposta vale 20 punti; servono almeno 70/100. Con cinque risposte, il primo punteggio utile è 80.</li></ol><p>Puoi consultare teoria e quaderno anche durante una verifica. I tentativi sono illimitati e conserviamo il miglior risultato. Dopo le sei postazioni, aiuta tre clienti e conquista il diploma.</p>`,
    [
      [
        "Cominciamo",
        () => {
          state.tutorial = true;
          save();
        },
      ],
    ],
  );
}
function stationScreen() {
  const s = CONTENT[station];
  document.documentElement.style.setProperty("--accent", s.color);
  root.innerHTML = `<div class="station-heading"><div><div class="eyebrow">POSTAZIONE / ${s.label}</div><h1>${s.name} <span style="font-weight:400;color:var(--muted)">· ${s.subtitle}</span></h1><p>Miglior verifica: <b>${state.best[station]}/100</b> · ${state.completed[station] ? "✓ Postazione superata" : state.experiments[station] ? "✓ Esperimento completato" : "Esperimento da completare"}</p></div>${hardware(s.id)}</div><div class="phase-tabs" role="tablist" aria-label="Fasi della postazione">${[
    ["discover", "Scopri"],
    ["experiment", "Sperimenta"],
    ["quiz", "Dimostra"],
  ]
    .map(
      ([id, label], i) =>
        `<button role="tab" aria-selected="${phase === id}" class="${phase === id ? "active" : ""}" data-phase="${id}"><span class="phase-num">${i + 1}</span>${label}</button>`,
    )
    .join(
      "",
    )}<button id="quickTheory" class="quiet">Ripasso rapido</button></div><section id="stationBody"></section>`;
  root.querySelectorAll("[data-phase]").forEach(
    (b) =>
      (b.onclick = () => {
        clearInterval(raceTimer);
        stopROMPlayback();
        phase = b.dataset.phase;
        message = "";
        messageType = "";
        render();
        save();
      }),
  );
  $("#quickTheory").onclick = () =>
    dialog(
      s.name + " — Ripasso",
      s.slides.map((t) => `<h3>${t[0]}</h3><p>${t[1]}</p>`).join(""),
    );
  if (phase === "discover") discover();
  else if (phase === "experiment") experiment();
  else quizScreen();
}
function discover() {
  const s = CONTENT[station],
    step = state.discovery[station],
    t = s.slides[step];
  $("#stationBody").innerHTML =
    `<section class="panel discover"><div class="theory-visual">${hardware(s.id)}</div><div class="theory-content"><div class="theory-steps" aria-label="Scegli spiegazione">${s.slides.map((_, i) => `<button aria-label="Spiegazione ${i + 1}" data-slide="${i}" class="${i === step ? "active" : ""}"></button>`).join("")}</div><div class="eyebrow">SCOPRI / ${step + 1} DI 4</div><h2>${t[0]}</h2><p>${t[1]}</p><div class="example"><b>Un esempio:</b> ${t[2]}</div><div class="actions"><button id="prevTheory" ${step === 0 ? "disabled" : ""}>Precedente</button><button id="nextTheory" class="primary">${step === 3 ? "Passa all’esperimento" : "Continua"}</button></div></div></section>`;
  root.querySelectorAll("[data-slide]").forEach(
    (b) =>
      (b.onclick = () => {
        state.discovery[station] = Number(b.dataset.slide);
        save();
        discover();
      }),
  );
  $("#prevTheory").onclick = () => {
    state.discovery[station]--;
    save();
    discover();
  };
  $("#nextTheory").onclick = () => {
    if (step < 3) {
      state.discovery[station]++;
      save();
      discover();
    } else {
      phase = "experiment";
      message = "";
      stationScreen();
    }
  };
}
function goals(items) {
  return `<ol class="goals simple-steps">${items.map(([label, done]) => `<li class="${done ? "done" : ""}">${done ? "✓" : "○"} ${label}</li>`).join("")}</ol>`;
}
const SIMPLE_HELP = [
  "A destra trovi dieci programmi: aprili e chiudili per vedere quanta RAM occupano. Prima prova a superare 8 GB e a far ripartire il PC; poi tieni aperti 8 programmi restando sotto gli 8 GB.",
  "Prima scopri a cosa serve il firmware e osserva l’accensione. Poi rimetti in ordine i passaggi e verifica se le istruzioni restano anche senza corrente.",
  "Chiedi due volte il dato A. La prima volta arriva dalla RAM; la seconda è già nella cache.",
  "Salva una fotografia, aprila, poi spegni e riaccendi il disco. La fotografia rimane salvata.",
  "Avvia il confronto e guarda quale barra finisce prima. Poi scegli HDD oppure SSD.",
  "Copia un videogioco e un video sulla chiavetta. Prova ad aggiungere un altro video: ci sarà abbastanza spazio?",
];
function experiment() {
  const id = CONTENT[station].id;
  if (!message) say(SIMPLE_HELP[station]);
  $("#stationBody").classList.toggle("ram-station", id === "ram");
  $("#stationBody").classList.toggle("rom-station", id === "rom");
  $("#stationBody").innerHTML = `<div class="exp-instructions"><b>Prova guidata</b><p>${SIMPLE_HELP[station]}</p></div><div id="experimentFeedback">${feedbackHTML()}</div><div id="simContent"></div><div class="actions"><button id="completeExperiment" class="${experimentReady() ? "primary" : ""}">${state.experiments[station] ? "Aggiorna la scheda del quaderno" : "Ho finito: salva la scheda"}</button><button id="toQuiz">Passa alla verifica</button></div>`;
  ({ram:renderRAM, rom:renderROM, cache:renderCache, hdd:renderHDD, ssd:renderSSD, units:renderUnits})[id]();
  $("#completeExperiment").onclick = completeExperiment;
  $("#toQuiz").onclick = () => { stopROMPlayback(); phase = "quiz"; message = ""; stationScreen(); };
}
function rerenderExperiment() { save(); experiment(); }
function experimentReady(i = station) {
  const s = state.sims;
  return [
    () => s.ram.overflow && s.ram.recovered && s.ram.open.length >= 8 && ramUsage(s.ram) < 8,
    () => s.rom.demoSeen && s.rom.locked === 4 && s.rom.verified,
    () => s.cache.requests >= 2 && s.cache.hits >= 1,
    () => s.hdd.savedKinds.length >= 1 && s.hdd.reads >= 1 && s.hdd.cycled && s.hdd.power,
    () => s.ssd.race && s.ssd.scenarios[0],
    () => s.units.kinds.includes("game") && s.units.kinds.includes("video") && s.units.overflow,
  ][i]();
}
function observation(i) {
  return [
    "Ho superato gli 8 GB e bloccato il PC del modello. Chiudendo programmi ho liberato RAM e fatto ripartire il PC. Poi ho tenuto aperti otto programmi sotto gli 8 GB: conta quanto spazio occupano, non soltanto quanti sono.",
    "Ho osservato l’accensione e ricostruito la sequenza: corrente, firmware, controllo dei componenti e caricamento del sistema operativo. Ho spento e riacceso il PC: le istruzioni del firmware erano ancora presenti. Nei PC moderni sono generalmente conservate in memoria flash non volatile.",
    "Ho chiesto un dato e poi un dato già presente nella cache. La cache conserva una copia dei dati, così la CPU può ritrovarli più rapidamente.",
    "Ho salvato e aperto un file sul disco. Dopo aver spento e riacceso l’unità, il file era ancora presente: l’HDD conserva i dati senza corrente.",
    "Ho osservato due caricamenti: nell’esempio l’SSD ha finito prima dell’HDD. I tempi di 2 e 6 secondi servono a capire il confronto e non sono misure reali.",
    "Ho copiato un videogioco da 6 GB e un video da 1,5 GB su una chiavetta da 8 GB. Un altro video non entra: 9 GB superano la capacità disponibile.",
  ][i];
}
function completeExperiment() {
  if (!experimentReady()) {
    feedback(
      "Segui i pochi passi indicati con il cerchio. Dopo averli provati, premi di nuovo Ho finito.",
      "bad",
    );
    experiment();
    return;
  }
  state.experiments[station] = true;
  state.notes[station] = true;
  state.observations[station] = observation(station);
  if (state.best[station] >= 70) state.completed[station] = true;
  save();
  feedback(
    "✓ Esperimento completato. La scheda è nel Quaderno del Tecnico: puoi aprirla in qualsiasi momento. Ora mettiti alla prova.",
    "good",
  );
  say(
    "Hai concluso l’esperimento e raccolto una nuova scheda. Nel quaderno trovi definizione, caratteristiche, esempio e ciò che hai osservato: ti servirà anche per ripassare durante le verifiche. Adesso prova a spiegare il meccanismo con parole tue, poi passa alla fase Dimostra. Puoi sempre tornare qui.",
  );
  stationScreen();
}

function renderRAM() {
  const s = state.sims.ram;
  const used = ramUsage(s), frozen = used > 8;
  const success = experimentReady(0);
  const task = !s.overflow
    ? "Sfida 1 · Prova a superare gli 8 GB"
    : frozen
      ? "PC bloccato! Chiudi qualche programma per liberare RAM"
      : "Sfida 2 · Tieni aperti 8 programmi con meno di 8 GB";
  const explanation = !s.overflow
    ? "A destra trovi i programmi che puoi aprire sul PC. Ognuno occupa una parte della RAM. Aprine diversi e osserva la barra: che cosa succede se chiedono più di 8 GB?"
    : frozen
      ? "I programmi richiedono più memoria di quella disponibile. Puoi ancora usare i pulsanti Chiudi a destra: togli programmi finché rientri negli 8 GB."
      : "Ora scegli con attenzione: tieni aperti almeno 8 programmi contemporaneamente, restando sempre sotto gli 8 GB. Puoi aprirli e chiuderli quante volte vuoi.";
  $("#simContent").innerHTML = `
    <div class="ram-task ${success ? "ram-success" : ""}" role="status">
      <h3>${success ? "✓ Sfide riuscite: 8 programmi aperti senza bloccare il PC!" : task}</h3>
      <p>${success ? "Hai scelto programmi che insieme richiedono meno di 8 GB. Ora puoi salvare la scheda del quaderno." : explanation}</p>
    </div>
    <div class="experiment ram-experiment">
      <section class="sim-scene ram-workspace">
        <h3>Il tuo computer · 8 GB di RAM</h3>
        <div class="computer ram-monitor ${frozen ? "ram-frozen" : "booted"}">
          ${frozen ? `<div><b>PC BLOCCATO!</b><p>Richiesti ${ramAmount(used)} GB<br>Disponibili soltanto 8 GB</p><span>Chiudi programmi per farlo ripartire ↓</span></div>` : `<div><b>${s.open.length ? "PC in funzione" : "Il PC è pronto"}</b><p>${s.open.length} programmi aperti</p><div class="ram-desktop">${s.open.map(i => `<span title="${RAM_APPS[i][0]}">${RAM_APPS[i][2]}</span>`).join("") || "Apri un programma dal pannello a destra →"}</div></div>`}
        </div>
        <label for="ramMeter">${frozen ? "RAM richiesta" : "RAM occupata"}: <b>${ramAmount(used)} / 8 GB</b></label>
        <div id="ramMeter" class="meter ${frozen ? "ram-meter-full" : ""}" role="meter" aria-label="RAM occupata" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${Math.min(used,8)}" aria-valuetext="${ramAmount(used)} GB richiesti su 8 disponibili${frozen ? ", PC bloccato" : ""}"><span style="width:${Math.min(used / 8 * 100, 100)}%"></span></div>
        <div class="meter-caption"><span>${frozen ? "Capacità superata" : ramAmount(8-used) + " GB liberi"}</span><span><b>${s.open.length} / 8 programmi</b></span></div>
        ${used === 8 ? '<p class="ram-warning">Sei esattamente a 8 GB: il PC funziona, ma per la seconda sfida devi restare <b>sotto</b> gli 8 GB.</p>' : ""}
        <p class="ram-local-feedback ${frozen ? "ram-warning" : ""}" role="status">${esc(message || "Aprendo un programma la barra sale. Chiudendolo, lo spazio torna libero.")}</p>
        <p class="muted ram-model-note">Consumi scelti per il gioco. In questo modello, superare 8 GB blocca il PC; su un computer reale può anche causare rallentamenti.</p>
      </section>
      <section class="panel ram-programs">
        <h3>I programmi che puoi aprire</h3>
        <p>Ogni programma occupa la RAM indicata. <b>Chiudi</b> quelli aperti per liberare spazio.</p>
        <div class="ram-program-grid">${RAM_APPS.map(([name,gb,icon],i) => {
          const opened = s.open.includes(i);
          return `<button data-ram-app="${i}" aria-pressed="${opened}" class="ram-program ${opened ? "opened" : ""}" ${frozen && !opened ? "disabled" : ""} aria-label="${opened ? "Chiudi" : "Apri"} ${name}, ${ramAmount(gb)} GB"><span class="ram-program-icon" aria-hidden="true">${icon}</span><span><b>${name}</b><small>${ramAmount(gb)} GB di RAM</small></span><span class="ram-program-action">${opened ? "Chiudi" : "Apri"}</span></button>`;
        }).join("")}</div>
      </section>
    </div>
    <div class="ram-challenge-goals">${goals([
          ["Supera gli 8 GB e osserva il blocco", s.overflow],
          ["Chiudi programmi e fai ripartire il PC", s.recovered],
          ["Tieni aperti 8 programmi con meno di 8 GB", success],
        ])}</div>`;
  root.querySelectorAll("[data-ram-app]").forEach(button => {
    button.onclick = () => {
      const i = Number(button.dataset.ramApp), wasOpen = s.open.includes(i);
      if (frozen && !wasOpen) return;
      if (wasOpen) s.open = s.open.filter(n => n !== i);
      else {
        s.open.push(i);
        if (!s.opened.includes(i)) s.opened.push(i);
      }
      const now = ramUsage(s);
      if (now > 8) {
        s.overflow = true;
        feedback(`PC bloccato! I programmi richiedono ${ramAmount(now)} GB: hai superato gli 8 GB. Chiudi qualche programma per liberare RAM.`, "bad");
      } else if (frozen) {
        s.recovered = true;
        feedback(`Il PC è ripartito! Chiudendo ${RAM_APPS[i][0]} hai liberato ${ramAmount(RAM_APPS[i][1])} GB. Ora prova a tenere aperti 8 programmi sotto gli 8 GB.`, "good");
      } else {
        feedback(`${RAM_APPS[i][0]} ${wasOpen ? "chiuso" : "aperto"}: ${ramAmount(now)} GB occupati, ${ramAmount(8-now)} GB liberi.`, "good");
      }
      rerenderExperiment();
    };
  });
}
const BOOT = ["Accensione", "Lettura del firmware", "Controllo dei componenti", "Caricamento del sistema operativo"];
const BOOT_SCENES = [
  { icon: "⏻", part: "ALIMENTAZIONE", text: "Il PC riceve corrente. Ora può iniziare l’avvio." },
  { icon: "▦", part: "MEMORIA DEL FIRMWARE", text: "Il PC legge le istruzioni iniziali del firmware, conservate anche senza corrente." },
  { icon: "⚙", part: "COMPONENTI", text: "Il firmware controlla che i componenti essenziali rispondano." },
  { icon: "▤", part: "DISCO → RAM", text: "Il sistema operativo viene caricato dal disco nella RAM. Il PC è pronto!" },
];
function stopROMPlayback() {
  clearTimeout(romTimer);
  romTimer = null;
  romPlayback = null;
}
function playROM(mode) {
  stopROMPlayback();
  const s = state.sims.rom;
  romPlayback = { mode, step: -1, paused: false, next: tick };
  function tick() {
    if (view !== "station" || station !== 1 || phase !== "experiment") {
      stopROMPlayback();
      return;
    }
    const play = romPlayback;
    if (!play) return;
    play.step++;
    if (play.step === 4) {
      stopROMPlayback();
      if (mode === "demo") {
        s.demoSeen = true;
        feedback("Hai visto l’avvio! Ora le tessere sono mescolate: ricostruisci tu la sequenza.", "good");
      } else if (mode === "test") {
        s.booted = true;
        s.locked = 4;
        feedback("✓ Il computer è partito! Ora spegnilo e scopri se le istruzioni iniziali restano memorizzate.", "good");
      } else {
        s.powerOff = false;
        s.verified = true;
        feedback((s.prediction === "yes" ? "✓ La tua previsione era giusta! " : "La prova ti ha fatto scoprire qualcosa: ") + "il firmware è ancora presente dopo lo spegnimento. Le sue istruzioni non hanno bisogno della corrente per restare memorizzate.", "good");
      }
      rerenderExperiment();
      return;
    }
    if (mode === "test" && s.sequence[play.step] !== play.step) {
      const position = play.step;
      const chosen = BOOT[s.sequence[position]];
      const hints = [
        "Il PC è ancora spento: prima deve ricevere corrente. Quale tessera lo accende?",
        "Il PC è acceso, ma deve prima leggere le istruzioni iniziali. Cerca la tessera del firmware.",
        "Le istruzioni sono state lette. Prima di caricare il sistema operativo, bisogna controllare i componenti.",
        "I componenti sono stati controllati. Ora può essere caricato il sistema operativo.",
      ];
      s.sequence = s.sequence.slice(0, position);
      s.failed = true;
      stopROMPlayback();
      feedback(`Avvio fermo al passaggio ${position + 1}: hai scelto «${chosen}». ${hints[position]} I passaggi corretti restano al loro posto.`, "bad");
      rerenderExperiment();
      return;
    }
    if (mode === "test") s.locked = Math.max(s.locked, play.step + 1);
    feedback(BOOT_SCENES[play.step].text, "good");
    rerenderExperiment();
    romTimer = setTimeout(tick, 3500);
  }
  tick();
}
function renderROM() {
  const s = state.sims.rom, playing = romPlayback !== null;
  const stage = !s.introRead ? "intro" : !s.demoSeen ? "demo" : s.locked < 4 ? "puzzle" : "power";
  if (s.pool.every((v,i)=>v===i)) s.pool.reverse();
  const current = playing ? romPlayback.step : -1;
  const scene = current >= 0 ? BOOT_SCENES[current] : null;
  const screen = `<div class="rom-screen ${playing ? "rom-playing" : ""} ${s.powerOff && !playing ? "rom-off" : ""}">
    <span class="rom-scene-icon" aria-hidden="true">${scene ? scene.icon : s.powerOff ? "⏻" : s.locked === 4 ? "✓" : "▣"}</span>
    <b>${scene ? BOOT[current] : s.powerOff ? "PC spento · corrente tolta" : s.locked === 4 ? "Computer pronto" : "Il computer aspetta di partire"}</b>
    <p>${scene ? scene.text : s.powerOff ? "La RAM si è svuotata. Le istruzioni iniziali saranno rimaste?" : "Un modello del computer: qui puoi provare senza cambiare il tuo PC."}</p>
    ${scene ? `<span class="rom-component">${scene.part}</span><div class="rom-scene-dots" aria-label="Passaggio ${current+1} di 4">${[0,1,2,3].map(i=>`<span class="${i===current ? "active" : ""}">${i+1}</span>`).join("")}</div>` : ""}
    ${playing ? `<button id="romPause">${romPlayback.paused ? "Riprendi l’accensione" : "Pausa: voglio leggere"}</button>` : ""}
  </div>`;
  let activity;
  if (stage === "intro") {
    activity = `<section class="rom-intro panel"><div class="eyebrow">PRIMA DI GIOCARE · UNA BREVE SPIEGAZIONE</div><h2>Chi dice al computer come partire?</h2>
      <p>Appena acceso, il PC deve leggere alcune <b>istruzioni iniziali</b>. Questo piccolo programma si chiama <b>firmware</b>: controlla i componenti e prepara l’avvio del sistema operativo.</p>
      <p>Queste istruzioni <b>restano memorizzate anche senza corrente</b>. Si parla spesso di ROM; nei PC moderni il firmware è generalmente conservato in memoria flash.</p>
      <div class="rom-route"><span>👀 Guarda l’accensione</span><span>🧩 Ricostruisci l’ordine</span><span>⏻ Spegni e verifica</span></div>
      <button id="romWatch" class="primary">Ho capito: guarda l’accensione</button></section>`;
  } else if (stage === "demo") {
    activity = `<section class="panel"><h2>1 · Guarda che cosa succede all’accensione</h2><p>Segui le quattro scene: tra poco dovrai rimetterle nell’ordine giusto.</p>${screen}
      <div class="rom-demo-sequence">${BOOT.map((label,i)=>`<div class="${current===i ? "active" : ""}"><b>${i+1}</b> ${label}</div>`).join("")}</div>
      ${playing ? '<p class="muted">Accensione in corso… osserva i componenti che si illuminano.</p>' : '<button id="romWatch" class="primary">Accendi e osserva</button>'}</section>`;
  } else if (stage === "puzzle") {
    activity = `<div class="experiment rom-experiment"><section class="panel"><h2>2 · Rimetti in moto il PC</h2><p>Le tessere si sono mescolate! Cliccale nell’ordine giusto o trascinale negli spazi. Poi prova ad accendere.</p>
      <div class="boot-slots rom-slots">${[0,1,2,3].map(i=>`<button data-rom-slot="${i}" ${playing || i<s.locked ? "disabled" : ""} class="${i<s.locked ? "rom-locked" : ""}" aria-label="Passaggio ${i+1}${s.sequence[i]===undefined ? ', vuoto' : ', '+BOOT[s.sequence[i]]}${i<s.locked ? ', corretto e bloccato' : ''}"><b>${i<s.locked ? "✓" : i+1}</b>${s.sequence[i]===undefined ? "Inserisci un passaggio" : BOOT[s.sequence[i]]}${i>=s.locked && s.sequence[i]!==undefined ? '<small>Clicca per togliere</small>' : ""}</button>`).join("")}</div>
      <div class="boot-tiles rom-tiles">${s.pool.filter(i=>!s.sequence.includes(i)).map(i=>`<button data-boot-step="${i}" draggable="${!playing}" ${playing ? "disabled" : ""}><span aria-hidden="true">${BOOT_SCENES[i].icon}</span>${BOOT[i]}</button>`).join("")}</div>
      <div class="actions"><button id="romTry" class="primary" ${playing ? "disabled" : ""}>Prova ad accendere</button><button id="romReplay" ${playing ? "disabled" : ""}>Riguarda l’esempio</button></div>
      <p class="muted">I passaggi corretti vengono fissati. Se sbagli, correggi solo quelli successivi.</p></section><section class="sim-scene">${screen}<div class="feedback ${messageType}" role="status">${esc(message || "Sistema le quattro tessere, poi osserva se il computer parte.")}</div></section></div>`;
  } else {
    activity = `<section class="panel"><h2>3 · E se togliamo la corrente?</h2><p>Hai ricostruito l’avvio. Ora prova a spegnere il PC: che cosa succede alle istruzioni del firmware?</p>${screen}
      ${!s.powerOff && !playing && !s.verified ? '<button id="romPowerOff" class="primary">Spegni il PC e togli la corrente</button>' : ""}
      ${s.powerOff && !playing ? `<div class="rom-prediction"><h3>Alla prossima accensione, il firmware ci sarà ancora?</h3><div class="actions"><button data-rom-prediction="yes" aria-pressed="${s.prediction==='yes'}">Sì, le istruzioni restano</button><button data-rom-prediction="no" aria-pressed="${s.prediction==='no'}">No, si cancellano</button></div><p>Fai una previsione, poi verifica sul computer.</p><button id="romPowerOn" class="primary" ${!s.prediction ? "disabled" : ""}>Riaccendi e verifica</button></div>` : ""}
      ${playing ? '<p>Riaccensione in corso: osserva se il PC trova ancora le istruzioni iniziali.</p>' : ""}
      ${s.verified ? '<div class="rom-result"><h3>✓ Il firmware è ancora qui!</h3><p>Il PC è ripartito seguendo gli stessi passaggi. <b>Le istruzioni del firmware si conservano anche senza corrente.</b> Ora salva la scheda del quaderno.</p><button id="romAgain">Riprova la sequenza</button></div>' : ""}
      <div class="feedback ${messageType}" role="status">${esc(message || "Spegni il PC per continuare la prova.")}</div></section>`;
  }
  $("#simContent").innerHTML = activity + `<div class="rom-goals">${goals([["Osserva un’accensione completa",s.demoSeen],["Ricostruisci correttamente i quattro passaggi",s.locked===4],["Spegni, fai una previsione e verifica riaccendendo",s.verified]])}</div>`;
  if ($("#romPause")) $("#romPause").onclick=()=>{
    if(!romPlayback) return;
    romPlayback.paused = !romPlayback.paused;
    clearTimeout(romTimer);
    if(!romPlayback.paused) romTimer=setTimeout(romPlayback.next,3500);
    rerenderExperiment();
  };
  if ($("#romWatch")) $("#romWatch").onclick=()=>{s.introRead=true;playROM("demo");};
  if ($("#romReplay")) $("#romReplay").onclick=()=>playROM("demo");
  if ($("#romTry")) $("#romTry").onclick=()=>{
    if(s.sequence.length<4){feedback("Manca qualche tessera: completa i quattro spazi prima di accendere.","bad");rerenderExperiment();return;}
    playROM("test");
  };
  function addTile(i, slot) {
    if(playing || s.sequence.includes(i) || !Number.isInteger(i) || i<0 || i>3) return;
    const at = slot===undefined ? s.sequence.length : Math.max(s.locked,Math.min(slot,s.sequence.length));
    s.sequence.splice(at,0,i);
    feedback("Tessera inserita. Quando i quattro spazi sono pieni, premi Prova ad accendere.");
    rerenderExperiment();
  }
  root.querySelectorAll("[data-boot-step]").forEach(b=>{
    b.onclick=()=>addTile(Number(b.dataset.bootStep));
    b.ondragstart=e=>e.dataTransfer.setData("text/plain",b.dataset.bootStep);
  });
  root.querySelectorAll("[data-rom-slot]").forEach(b=>{
    const i=Number(b.dataset.romSlot);
    b.onclick=()=>{if(playing||i<s.locked||i>=s.sequence.length)return;s.sequence.splice(i,1);feedback("Tessera rimossa: puoi sceglierne un’altra.");rerenderExperiment();};
    b.ondragover=e=>{if(!playing&&i>=s.locked)e.preventDefault();};
    b.ondrop=e=>{e.preventDefault();if(i<s.locked)return;const raw=e.dataTransfer.getData("text/plain");if(/^[0-3]$/.test(raw))addTile(Number(raw),i);};
  });
  if($("#romPowerOff")) $("#romPowerOff").onclick=()=>{s.powerOff=true;s.prediction=null;feedback("Corrente tolta. Secondo te, le istruzioni iniziali sono ancora memorizzate?");rerenderExperiment();};
  root.querySelectorAll("[data-rom-prediction]").forEach(b=>b.onclick=()=>{s.prediction=b.dataset.romPrediction;feedback("Previsione registrata. Ora riaccendi il PC per vedere che cosa succede.");rerenderExperiment();});
  if($("#romPowerOn")) $("#romPowerOn").onclick=()=>{if(s.prediction)playROM("reboot");};
  if($("#romAgain")) $("#romAgain").onclick=()=>{
    s.sequence=[];s.locked=0;s.powerOff=false;s.prediction=null;s.verified=false;
    s.pool=shuffle([0,1,2,3]);if(s.pool.every((v,i)=>v===i))s.pool.reverse();
    feedback("Un nuovo giro: rimetti in ordine i passaggi dell’avvio.");rerenderExperiment();
  };
}
function renderCache() {
  const s=state.sims.cache;
  $("#simContent").innerHTML=`<div class="experiment"><section class="sim-scene"><h3>La CPU chiede il dato A</h3><div class="flow"><div class="flow-block">CPU</div><span class="flow-link">↔</span><div class="flow-block">CACHE</div><span class="flow-link">↔</span><div class="flow-block">RAM</div></div><div class="cache-slots">${[0,1,2].map((_,i)=>`<div class="cache-slot ${s.slots[i] ? "filled" : ""}">${s.slots[i] || "–"}</div>`).join("")}</div><button class="primary" data-request="A">${s.slots.includes("A") ? "Chiedi di nuovo il dato A" : "Chiedi il dato A"}</button><p>${s.last || "La cache è vuota. Premi il pulsante per cercare A."}</p></section><section class="panel"><h3>La stessa richiesta, due volte</h3>${goals([["Chiedi un dato: arriva dalla RAM",s.requests>=1],["Chiedi di nuovo un dato già nella cache",s.hits>=1]])}<p><b>Da ricordare:</b> una copia in cache permette di ritrovare il dato più rapidamente, senza cercarlo di nuovo nella RAM.</p></section></div>`;
  $("[data-request]").onclick=()=>{s.requests++;if(s.slots.includes("A")){s.hits++;s.last="✓ A è già nella cache: la CPU lo trova qui, più rapidamente.";}else{if(s.slots.length===3){s.slots.shift();s.evictions++;}s.slots.push("A");s.last="A arriva dalla RAM. Una copia viene messa nella cache: ora chiedilo di nuovo.";}feedback(s.last,"good");rerenderExperiment();};
}
function sumFiles(files) { return files.reduce((t,f)=>t+f.mb,0); }
function renderHDD() {
  const s=state.sims.hdd;
  $("#simContent").innerHTML=`<div class="experiment"><section class="sim-scene"><h3>Disco ${s.power ? "acceso" : "spento"}</h3><div class="disk-wrap" id="diskMotion">${hardware("hdd")}</div><div class="actions"><button data-hdd-add="photo" class="${!s.savedKinds.length ? "primary" : ""}" ${!s.power ? "disabled" : ""}>Salva una fotografia</button><button id="hddPower" class="${s.reads && !(s.cycled && s.power) ? "primary" : ""}">${s.power ? "Spegni il disco" : "Riaccendi il disco"}</button></div></section><section class="panel"><h3>File salvati</h3>${s.files.length ? `<ul class="file-list">${s.files.map(f=>`<li><span>▧ ${esc(f.name)}</span><button data-read-file="${esc(f.id)}" ${!s.power ? "disabled" : ""}>Apri il file</button></li>`).join("")}</ul>` : "<p>Nessun file salvato. Salva la prima fotografia.</p>"}${!s.power ? "<p>Il disco è spento. I file restano memorizzati; per aprirli devi riaccenderlo.</p>" : ""}${goals([["Salva una fotografia",s.savedKinds.length>=1],["Apri un file",s.reads>=1],["Spegni e riaccendi: i file sono ancora qui",s.cycled&&s.power]])}<p><b>Da ricordare:</b> i file sul disco restano anche senza corrente.</p></section></div>`;
  $("[data-hdd-add]").onclick=()=>{if(!s.power)return;if(sumFiles(s.files)+800>8000){feedback("Il disco del modello è pieno. Puoi aprire un file già presente.","bad");}else{s.files.push({id:"h"+(++s.serial),kind:"photo",name:"Fotografia "+s.serial,mb:800});if(!s.savedKinds.includes("photo"))s.savedKinds.push("photo");feedback("Fotografia salvata sul disco. Ora premi Apri il file.","good");}rerenderExperiment();};
  root.querySelectorAll("[data-read-file]").forEach(b=>b.onclick=()=>{if(!s.power)return;s.reads++;feedback("Fotografia aperta! Il file rimane sul disco. Ora spegni e riaccendi il disco.","good");rerenderExperiment();});
  $("#hddPower").onclick=()=>{s.power=!s.power;if(!s.power&&s.files.length)s.cycled=true;feedback(s.power ? "Disco riacceso: i file salvati sono ancora presenti!" : "Disco spento: i file restano memorizzati. Ora riaccendilo.","good");rerenderExperiment();};
}
function renderSSD() {
  const s=state.sims.ssd;
  $("#simContent").innerHTML=`<div class="experiment"><section class="sim-scene"><h3>Lo stesso caricamento su due computer</h3><div class="race-lane"><h3>HDD · disco con parti in movimento</h3><div class="meter"><span id="hddRace" style="width:${s.race?100:0}%"></span></div><span id="hddRaceText">${s.race?"✓ Finito in 6 secondi":"In attesa"}</span></div><div class="race-lane ssd"><h3>SSD · memoria con chip</h3><div class="meter"><span id="ssdRace" style="width:${s.race?100:0}%"></span></div><span id="ssdRaceText">${s.race?"✓ Finito in 2 secondi":"In attesa"}</span></div><button id="startRace" class="primary">${s.race?"Ripeti il confronto":"Avvia il confronto"}</button><p>Tempi inventati per questo esempio: 6 e 2 secondi. Le prestazioni reali possono cambiare.</p></section><section class="panel"><h3>Quale ha finito prima?</h3><p>Guarda le due barre, poi scegli.</p><div class="actions"><button data-device="hdd" ${!s.race?"disabled":""}>HDD</button><button data-device="ssd" ${!s.race?"disabled":""}>SSD</button></div>${goals([["Avvia e osserva il confronto",s.race],["Indica quale ha finito prima",s.scenarios[0]]])}<p><b>Da ricordare:</b> un SSD può caricare dati più rapidamente di un HDD, senza testine o piatti in movimento.</p></section></div>`;
  $("#startRace").onclick=()=>{s.started=Date.now();startRaceTimer();save();};
  root.querySelectorAll("[data-device]").forEach(b=>b.onclick=()=>{if(!s.race)return;const ok=b.dataset.device==="ssd";if(ok)s.scenarios[0]=true;feedback(ok?"✓ Esatto: nell’esempio l’SSD finisce in 2 secondi, l’HDD in 6." : "Guarda i tempi: 2 secondi sono meno di 6. Quale unità ha impiegato 2 secondi?",ok?"good":"bad");rerenderExperiment();});
  if(s.started) startRaceTimer();
}
function startRaceTimer() {
  clearInterval(raceTimer);
  const s=state.sims.ssd;
  function tick(){
    if(view!=="station"||station!==4||phase!=="experiment"){clearInterval(raceTimer);return;}
    const elapsed=Date.now()-s.started,h=clamp(elapsed/6000*100,0,100),d=clamp(elapsed/2000*100,0,100);
    $("#hddRace").style.width=h+"%";$("#ssdRace").style.width=d+"%";
    $("#hddRaceText").textContent=h===100?"✓ Finito in 6 secondi":Math.round(h)+"%";
    $("#ssdRaceText").textContent=d===100?"✓ Finito in 2 secondi":Math.round(d)+"%";
    $("#startRace").disabled=true;
    if(h===100){clearInterval(raceTimer);s.race=true;s.started=0;feedback("Confronto finito. Quale barra ha raggiunto prima il traguardo?","good");rerenderExperiment();}
  }
  tick();if(s.started)raceTimer=setInterval(tick,100);
}
function photoUnitExplanation(answer) {
  return answer==="yes" ? "✓ Corretto: una fotografia può occupare alcuni MB. La dimensione cambia con qualità e formato." : "Riprova: i TB sono adatti a un intero archivio. Per una singola fotografia scegli MB.";
}
function renderUnits() {
  const s=state.sims.units,used=sumFiles(s.files),gb=n=>(n/1000).toLocaleString("it-IT"),files=["game","video"].map(id=>FILES.find(f=>f.id===id));
  $("#simContent").innerHTML=`<div class="experiment"><section class="sim-scene"><h3>Che cosa entra in una chiavetta da 8 GB?</h3><div class="usb-visual">${gb(used)} / 8 GB</div><div class="meter"><span style="width:${used/80}%"></span></div><div class="meter-caption"><span>${gb(used)} GB usati</span><span>${gb(8000-used)} GB liberi</span></div><div class="actions">${files.map(f=>`<button data-usb-add="${f.id}">${f.id==="game"?"Copia un videogioco":"Copia un video"}<br>${gb(f.mb)} GB</button>`).join("")}</div>${s.files.length?`<ul class="file-list">${s.files.map(f=>`<li><span>${esc(f.name)} · ${gb(f.mb)} GB</span><button data-delete-file="${esc(f.id)}">Elimina</button></li>`).join("")}</ul>`:"<p>Chiavetta vuota: inizia dal videogioco.</p>"}<p>Dimensioni dei file scelte per l’esercizio.</p></section><section class="panel"><h3>Tre piccoli passi</h3>${goals([["Copia un videogioco da 6 GB",s.kinds.includes("game")],["Copia un video da 1,5 GB",s.kinds.includes("video")],["Prova a copiare un altro video: entra?",s.overflow]])}<p><b>Da ricordare:</b> puoi copiare un file soltanto se c’è abbastanza spazio libero.</p><details class="optional-practice"><summary>Una domanda in più (facoltativa)</summary><p>Per una fotografia digitale, quale unità è ragionevole?</p><div class="photo-unit-answers"><button data-photo-unit="yes" aria-pressed="${s.photoAnswer==="yes"}">MB</button> <button data-photo-unit="no" aria-pressed="${s.photoAnswer==="no"}">TB</button></div><p id="photoFeedback" role="status" ${s.photoAnswer?"":"hidden"} class="inline-feedback ${s.photoAnswer==="yes"?"good":"bad"}">${s.photoAnswer?photoUnitExplanation(s.photoAnswer):""}</p></details></section></div>`;
  root.querySelectorAll("[data-usb-add]").forEach(b=>b.onclick=()=>{const f=FILES.find(f=>f.id===b.dataset.usbAdd);if(used+f.mb>8000){s.overflow=true;feedback(`${gb(used)} + ${gb(f.mb)} = ${gb(used+f.mb)} GB: supera 8 GB. Il file non entra e non è stato copiato.`,"good");}else{s.files.push({id:"u"+(++s.serial),kind:f.id,name:f.name+" "+s.serial,mb:f.mb});if(!s.kinds.includes(f.id))s.kinds.push(f.id);feedback(`File copiato! Restano ${gb(8000-used-f.mb)} GB liberi.` ,"good");}rerenderExperiment();});
  root.querySelectorAll("[data-delete-file]").forEach(b=>b.onclick=()=>{s.files=s.files.filter(f=>f.id!==b.dataset.deleteFile);feedback("File eliminato: lo spazio torna libero.","good");rerenderExperiment();});
  root.querySelectorAll("[data-photo-unit]").forEach(b=>b.onclick=()=>{s.photoAnswer=b.dataset.photoUnit;const result=$("#photoFeedback");result.hidden=false;result.className="inline-feedback "+(s.photoAnswer==="yes"?"good":"bad");result.textContent=photoUnitExplanation(s.photoAnswer);root.querySelectorAll("[data-photo-unit]").forEach(option=>option.setAttribute("aria-pressed",String(option.dataset.photoUnit===s.photoAnswer)));$("#announcer").textContent=result.textContent;save();});
}

// Verifiche: un tentativo ha 5 domande; almeno un esercizio pratico è sempre incluso.
function newQuiz() {
  const pool = CONTENT[station].questions,
    interactive = shuffle(
      pool
        .map((q, i) => (q.type !== "choice" ? i : null))
        .filter((i) => i !== null),
    )[0],
    others = shuffle(
      pool.map((_, i) => i).filter((i) => i !== interactive),
    ).slice(0, 4);
  state.quiz[station] = {
    ids: shuffle([interactive, ...others]),
    index: 0,
    results: [],
    answered: null,
    draft: null,
    orderPool: [],
  };
  save();
}
function quizScreen() {
  const body = $("#stationBody");
  if (!state.experiments[station]) {
    body.innerHTML = `<div class="panel"><h2>Prima le mani in pasta.</h2><p>La verifica usa ciò che hai osservato nell’esperimento. Completa gli obiettivi e acquisisci la scheda del quaderno, poi torna qui.</p><button class="primary" id="backExperiment">Apri l’esperimento</button></div>`;
    $("#backExperiment").onclick = () => {
      phase = "experiment";
      stationScreen();
    };
    return;
  }
  let quiz = state.quiz[station];
  if (!quiz) {
    body.innerHTML = `<div class="panel question-shell"><div class="eyebrow">DIMOSTRA / ${CONTENT[station].name}</div><h2>Ora tocca a te spiegare.</h2><p>Cinque esercizi casuali da una banca di ${CONTENT[station].questions.length} domande. Ogni risposta corretta vale 20 punti. Servono almeno 70/100: con cinque esercizi significa almeno quattro risposte corrette (80/100).</p><p>Puoi aprire il Quaderno del Tecnico o il Ripasso rapido, e tornare alle altre fasi. Il tentativo resta salvato. Il miglior punteggio non diminuisce.</p><button id="startQuiz" class="primary">Inizia la verifica</button></div>`;
    $("#startQuiz").onclick = () => {
      newQuiz();
      quizScreen();
    };
    return;
  }
  if (quiz.index === 5) {
    const score = quiz.results.filter(Boolean).length * 20;
    body.innerHTML = `<div class="panel quiz-result"><div class="eyebrow">VERIFICA CONCLUSA</div><h2>${score >= 70 ? "Postazione superata!" : "Ogni tentativo ti insegna qualcosa."}</h2><div class="big-score">${score}<span style="font-size:25px">/100</span></div><p>${score >= 70 ? "Hai dimostrato di aver capito il meccanismo. Puoi esplorare un’altra postazione o migliorare il risultato." : "Per superare servono almeno quattro risposte corrette. Ripassa le spiegazioni e prova una nuova selezione di esercizi."}</p><p class="muted">Miglior risultato conservato: ${state.best[station]}/100.</p><div class="actions" style="justify-content:center"><button id="retryQuiz" class="primary">Nuovo tentativo</button><button id="returnLab">Torna al laboratorio</button></div></div>`;
    $("#retryQuiz").onclick = () => {
      newQuiz();
      quizScreen();
    };
    $("#returnLab").onclick = () => go("home");
    return;
  }
  const q = CONTENT[station].questions[quiz.ids[quiz.index]],
    answered = quiz.answered !== null;
  let input = "";
  if (q.type === "choice")
    input = `<div class="question-options">${q.options.map((o, i) => `<button data-choice="${i}" class="${quiz.draft === i ? "selected" : ""} ${answered && i === q.correct ? "correct" : ""} ${answered && quiz.draft === i && !quiz.answered ? "incorrect" : ""}" ${answered ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
  if (q.type === "number")
    input = `<label for="quizNumber">Risposta in ${q.unit}</label><div class="calc-row" style="margin-top:12px"><input id="quizNumber" type="number" step="any" min="0" placeholder="Scrivi il numero" ${answered ? "disabled" : ""} value="${quiz.draft ?? ""}"><span style="align-self:center">${q.unit}</span></div>`;
  if (q.type === "match") {
    const opts = shuffle(q.pairs.map((p) => p[1]));
    input = q.pairs
      .map(
        ([left], i) =>
          `<div class="match-row"><label for="match${i}">${left}</label><select id="match${i}" data-match="${i}" ${answered ? "disabled" : ""}><option value="">Scegli…</option>${opts.map((o) => `<option ${quiz.draft?.[i] === o ? "selected" : ""} value="${esc(o)}">${esc(o)}</option>`).join("")}</select></div>`,
      )
      .join("");
  }
  if (q.type === "order") {
    if (!Array.isArray(quiz.draft)) quiz.draft = [];
    if (!quiz.orderPool?.length)
      quiz.orderPool = shuffle(q.items.map((_, i) => i));
    input = `<p class="muted" style="font-size:14px">Clicca le tessere nell’ordine richiesto. Clicca una tessera inserita per rimuoverla.</p><div class="answer-order">${quiz.draft.map((id, pos) => `<button data-unorder="${pos}" ${answered ? "disabled" : ""}>${pos + 1}. ${esc(q.items[id])}</button>`).join("") || '<span class="muted">La tua sequenza apparirà qui.</span>'}</div><div class="order-pool">${quiz.orderPool
      .filter((id) => !quiz.draft.includes(id))
      .map(
        (id) =>
          `<button data-order="${id}" ${answered ? "disabled" : ""}>${esc(q.items[id])}</button>`,
      )
      .join("")}</div>`;
  }
  body.innerHTML = `<div class="panel question-shell"><div class="quiz-top"><span>ESERCIZIO ${quiz.index + 1} / 5</span><span>${quiz.results.filter(Boolean).length * 20} punti finora</span></div><h2>${esc(q.prompt)}</h2>${input}${answered ? `<div class="feedback ${quiz.answered ? "good" : "bad"}" role="status"><b>${quiz.answered ? "✓ Corretto." : "✕ Da rivedere."}</b> ${esc(q.why)}${q.type === "number" ? " Risposta: " + q.answer + " " + q.unit + "." : ""}${q.type === "match" ? " " + q.pairs.map((p) => p.join(": ")).join("; ") + "." : ""}${q.type === "order" ? " Ordine: " + q.items.join(" → ") + "." : ""}</div>` : ""}<div class="actions"><button id="submitQuiz" class="primary">${answered ? "Prossimo esercizio" : "Conferma risposta"}</button></div><p class="muted" style="font-size:13px;margin-top:20px">Un errore non blocca il percorso. Potrai riprovare la verifica e mantenere il risultato migliore.</p></div>`;
  root.querySelectorAll("[data-choice]").forEach(
    (b) =>
      (b.onclick = () => {
        quiz.draft = Number(b.dataset.choice);
        save();
        quizScreen();
      }),
  );
  if ($("#quizNumber"))
    $("#quizNumber").oninput = (e) => {
      quiz.draft = e.target.value;
    };
  root.querySelectorAll("[data-match]").forEach(
    (select) =>
      (select.onchange = () => {
        if (!Array.isArray(quiz.draft)) quiz.draft = [];
        quiz.draft[Number(select.dataset.match)] = select.value;
        save();
      }),
  );
  root.querySelectorAll("[data-order]").forEach(
    (b) =>
      (b.onclick = () => {
        quiz.draft.push(Number(b.dataset.order));
        save();
        quizScreen();
      }),
  );
  root.querySelectorAll("[data-unorder]").forEach(
    (b) =>
      (b.onclick = () => {
        quiz.draft.splice(Number(b.dataset.unorder), 1);
        save();
        quizScreen();
      }),
  );
  $("#submitQuiz").onclick = () => {
    if (answered) {
      quiz.results.push(quiz.answered);
      quiz.index++;
      quiz.answered = null;
      quiz.draft = null;
      quiz.orderPool = [];
      if (quiz.index === 5) {
        const score = quiz.results.filter(Boolean).length * 20;
        state.best[station] = Math.max(state.best[station], score);
        state.completed[station] = state.best[station] >= 70;
        toast(
          score >= 70
            ? "Postazione superata: " + score + "/100"
            : "Tentativo concluso: ripassa e riprova.",
        );
      }
      save();
      stationScreen();
      return;
    }
    let valid = false,
      correct = false;
    if (q.type === "choice") {
      valid = Number.isInteger(quiz.draft);
      correct = quiz.draft === q.correct;
    } else if (q.type === "number") {
      valid = quiz.draft !== null && String(quiz.draft).trim() !== "";
      correct = Number(quiz.draft) === q.answer;
    } else if (q.type === "match") {
      valid =
        Array.isArray(quiz.draft) && q.pairs.every((p, i) => !!quiz.draft[i]);
      correct = valid && q.pairs.every((p, i) => quiz.draft[i] === p[1]);
    } else if (q.type === "order") {
      valid = quiz.draft.length === q.items.length;
      correct = valid && quiz.draft.every((n, i) => n === i);
    }
    if (!valid) {
      toast("Completa la risposta prima di confermare.");
      return;
    }
    quiz.answered = correct;
    save();
    quizScreen();
  };
}
function tableHTML() {
  return `<div class="table-scroll"><table><caption>Le memorie a confronto</caption><thead><tr>${["Memoria", "Funzione", "Volatilità", "Velocità relativa", "Capacità indicativa", "Esempio"].map((s) => `<th>${s}</th>`).join("")}</tr></thead><tbody>${COMPARISON.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p style="font-size:12px">Confronto qualitativo e semplificato. Capacità e prestazioni variano con i dispositivi. La velocità della memoria del firmware non è il criterio principale per confrontarla con la memoria di lavoro.</p>`;
}
function notesHTML() {
  const acquired = state.notes.filter(Boolean).length;
  return `<article class="notebook"><div class="notebook-title"><div class="eyebrow" style="color:#3d6e5d">MEMORY LAB / APPUNTI DI LABORATORIO</div><h1>Il Quaderno del Tecnico</h1><p><b>${esc(state.name || "Tecnico in formazione")}</b> · ${acquired}/6 schede acquisite · Migliori risultati: ${state.best.reduce((a, b) => a + b, 0)}/600</p></div>${acquired ? `<div class="note-grid">${CONTENT.map((s, i) => (state.notes[i] ? `<section class="note-card">${hardware(s.id)}<h2>${s.name} · ${s.subtitle}</h2><p><b>Definizione.</b> ${s.note.definition}</p><ul>${s.note.features.map((f) => `<li>${f}</li>`).join("")}</ul><p><b>Esempio.</b> ${s.note.example}</p><div class="observation"><b>Ho osservato:</b> ${esc(state.observations[i])}</div><p class="note-score">Miglior verifica: ${state.best[i]}/100 ${state.completed[i] ? "· ✓ Superata" : "· Da superare"}</p></section>` : "")).join("")}</div>` : '<div class="empty-note"><h2>Le pagine aspettano i tuoi esperimenti.</h2><p>Completa gli obiettivi di una postazione e premi “Concludi l’esperimento”. La prima scheda apparirà qui.</p></div>'}${state.completed.every(Boolean) ? tableHTML() : '<p style="margin-top:24px;font-size:14px">La tabella comparativa si sblocca dopo aver superato tutte le sei postazioni.</p>'}</article>`;
}
function openNotebook() {
  notebookReturn = { view, station, phase };
  go("notebook");
}
function notebook() {
  root.innerHTML = `<div class="actions" style="margin:0 0 20px"><button id="printNotes" class="primary">Stampa / Salva come PDF</button><button id="closeNotes">${notebookReturn.view === "station" ? "Torna alla postazione" : notebookReturn.view === "final" ? "Torna all’officina" : "Torna al laboratorio"}</button></div>${notesHTML()}`;
  $("#printNotes").onclick = () => printDocument("notes");
  $("#closeNotes").onclick = () =>
    go(notebookReturn.view, notebookReturn.station, notebookReturn.phase);
  say(
    "Questo è il tuo Quaderno del Tecnico. Ogni scheda contiene una definizione, le caratteristiche, un esempio e le osservazioni dell’esperimento che hai svolto. Puoi consultarlo durante le verifiche. Quando vuoi, stampalo o scegli Salva come PDF nella finestra di stampa del browser. La tabella finale apparirà dopo tutte le postazioni superate.",
  );
}
function finalMission() {
  if (!state.completed.every(Boolean)) {
    go("home");
    return;
  }
  const f = state.final;
  if (f.clients.every(Boolean)) {
    renderFinalFlow();
    return;
  }
  const i = f.current,
    c = CLIENTS[i];
  if (f.clients[i]) {
    f.current = f.clients.findIndex((v) => !v);
    finalMission();
    return;
  }
  root.innerHTML = `<div class="station-heading"><div><div class="eyebrow">OFFICINA / CLIENTE ${i + 1} DI 3</div><h1>Ripara il computer</h1><p>Prima scegli un intervento, poi spiega il motivo. Puoi sempre riprovare.</p></div><span class="pill">${f.clients.filter(Boolean).length}/3 clienti aiutati</span></div><section class="panel client-card"><div class="client-avatar">${avatar(i)}</div><div><div class="eyebrow">${c.name} / ${c.role}</div><blockquote>“${c.text}”</blockquote><h3>Quale intervento proponi?</h3><div class="question-options">${c.solutions.map((s, n) => `<button data-solution="${n}" class="${f.solution === n ? "selected" : ""}">${s}</button>`).join("")}</div><h3>Per quale motivo?</h3><div class="question-options">${c.reasons.map((s, n) => `<button data-reason="${n}" class="${f.reason === n ? "selected" : ""}">${s}</button>`).join("")}</div><button id="checkClient" class="primary">Proponi l’intervento</button>${feedbackHTML()}</div></section>`;
  root.querySelectorAll("[data-solution]").forEach(
    (b) =>
      (b.onclick = () => {
        f.solution = Number(b.dataset.solution);
        save();
        finalMission();
      }),
  );
  root.querySelectorAll("[data-reason]").forEach(
    (b) =>
      (b.onclick = () => {
        f.reason = Number(b.dataset.reason);
        save();
        finalMission();
      }),
  );
  $("#checkClient").onclick = () => {
    if (f.solution === null || f.reason === null) {
      toast("Scegli sia l’intervento sia la motivazione.");
      return;
    }
    if (f.solution === c.answer && f.reason === c.reason) {
      f.clients[i] = true;
      f.solution = null;
      f.reason = null;
      save();
      dialog("✓ Cliente aiutato: " + c.name, `<p>${c.why}</p>`, [
        [
          "Continua",
          () => {
            f.current = f.clients.findIndex((v) => !v);
            if (f.current < 0) f.current = 0;
            save();
            finalMission();
          },
        ],
      ]);
    } else {
      feedback("Intervento da rivedere. " + c.why, "bad");
      finalMission();
    }
  };
  say(
    "Nell’officina non basta scegliere un componente: serve spiegare perché può aiutare quella persona. Considera il problema concreto, controlla le caratteristiche del computer e ricorda che una singola modifica non risolve ogni possibile lentezza. Scegli un intervento e una motivazione: se serve, il quaderno è sempre a disposizione.",
  );
}
const FLOWSTEPS = [
  [
    "HDD / SSD",
    "Il programma e i suoi file sono conservati nell’archiviazione non volatile. Aprendolo, il sistema legge i dati necessari.",
    "hdd",
  ],
  [
    "RAM",
    "Dati e istruzioni necessari vengono caricati nella memoria di lavoro. Il programma in esecuzione usa la RAM.",
    "ram",
  ],
  [
    "CACHE",
    "La cache conserva copie di alcuni dati e istruzioni utili, per ridurre alcune attese del processore.",
    "cache",
  ],
  [
    "CPU",
    "La CPU esegue le istruzioni e lavora sui dati. Questo schema è un modello semplificato: il funzionamento reale comprende altri passaggi.",
    "cpu",
  ],
];
function renderFinalFlow() {
  const f = state.final;
  root.innerHTML = `<div class="eyebrow">OFFICINA / TUTTI I CLIENTI AIUTATI</div><h1>Segui il viaggio dei dati.</h1><p class="muted">Apri un programma e osserva le memorie che collaborano. Modello semplificato: non descrive ogni trasferimento reale.</p><div class="panel"><div class="final-flow">${FLOWSTEPS.map(([name, desc, id], i) => `<div class="flow-block ${f.flowStep === i ? "active" : ""}">${hardware(id)}${name}</div>`).join("")}</div><div class="feedback" id="flowExplanation">${f.flowStep >= 0 ? FLOWSTEPS[f.flowStep][1] : "Il programma è nell’archiviazione. Premi Apri programma per cominciare."}</div><div class="actions"><button id="startFlow" class="primary">${f.flowStep < 0 ? "Apri programma" : "Ripeti il percorso"}</button><button id="stepFlow" ${f.flowStep < 0 || f.flowStep >= 3 ? "disabled" : ""}>Passaggio successivo</button>${f.flowDone ? '<button id="claimDiploma" class="primary">Ritira il diploma</button>' : ""}</div><p class="muted" style="font-size:14px;margin:18px 0 0">La ROM o flash del firmware interviene prima, all’avvio del computer. Il percorso qui rappresenta l’apertura di un programma a PC già avviato.</p></div>`;
  $("#startFlow").onclick = () => {
    f.flowStep = 0;
    save();
    renderFinalFlow();
  };
  $("#stepFlow").onclick = () => {
    f.flowStep = clamp(f.flowStep + 1, 0, 3);
    if (f.flowStep === 3) f.flowDone = true;
    save();
    renderFinalFlow();
  };
  if ($("#claimDiploma"))
    $("#claimDiploma").onclick = () => {
      f.complete = true;
      f.date = new Date().toLocaleDateString("it-IT");
      save();
      go("diploma");
    };
  say(
    "Hai aiutato tutti i clienti. Ora segui il percorso semplificato di un programma: archiviazione, RAM, cache e CPU. Avvia l’apertura e fai avanzare i passaggi con calma. Ogni componente svolge un compito diverso. La memoria del firmware non è un archivio per i tuoi documenti: serve soprattutto a preparare l’avvio.",
  );
}
function diplomaHTML(print = false) {
  return `<article class="diploma"><div class="medal">✦</div><div class="eyebrow">MEMORY LAB / IL LABORATORIO DELLE MEMORIE</div><h1>DIPLOMA DI TECNICO<br>DELLA MEMORIA</h1><p>Conferito a</p><div class="student-name">${esc(state.name)}</div><p>per aver esplorato sei postazioni, completato gli esperimenti<br>e aiutato i tre clienti dell’officina.</p><div class="score-total">${state.best.reduce((a, b) => a + b, 0)} <span style="font-size:24px">/ 600</span></div><small>Punteggio complessivo dei migliori tentativi</small><div class="diploma-grid">${CONTENT.map((s, i) => `<div>${s.name}<b>${state.best[i]}/100</b></div>`).join("")}</div><p>Hai imparato a scegliere le memorie in base al loro compito.<br>Continua a osservare, provare e fare domande.</p><p><b>${esc(state.final.date)}</b></p><small>Attestato didattico · Nessun valore di certificazione professionale</small>${print ? "" : `<div class="actions" style="justify-content:center"><button id="printDiploma" class="primary">Stampa / Salva diploma in PDF</button><button id="openFinalNotes">Apri il tuo quaderno</button><button id="labAgain" class="quiet">Torna al laboratorio</button></div>`}</article>`;
}
function diploma() {
  if (!state.final.complete) {
    go("home");
    return;
  }
  root.innerHTML = diplomaHTML();
  $("#printDiploma").onclick = () => printDocument("diploma");
  $("#openFinalNotes").onclick = openNotebook;
  $("#labAgain").onclick = () => go("home");
  say(
    "Complimenti: sei arrivato al diploma. Hai sperimentato il lavoro della RAM, l’avvio del firmware, i dati già pronti nella cache e l’archiviazione di HDD e SSD. Sai anche leggere le capacità e scegliere un intervento motivato. Il quaderno rimane tuo per ripassare: stampalo insieme al diploma o salvalo come PDF.",
  );
}
let printKind = "notes";
function printDocument(kind) {
  printKind = kind;
  $("#printArea").innerHTML =
    kind === "diploma" ? diplomaHTML(true) : notesHTML();
  window.print();
}
window.addEventListener("beforeprint", () => {
  $("#printArea").innerHTML =
    printKind === "diploma" && state.final.complete
      ? diplomaHTML(true)
      : notesHTML();
});
say(CONTENT[0].intro);
go("home");
