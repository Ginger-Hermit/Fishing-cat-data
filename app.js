// Patch note: Start button on Home, a hint when Make my sheet is grey, a warning for a key that looks wrong, a second Download button above the list, and a clear message after downloading.
// Start-up display of each box (was style="display:..." in index.html): set it as the element's own style so show/hide code works.
document.querySelectorAll("[data-d]").forEach((e) => { e.style.display = e.dataset.d; e.removeAttribute("data-d"); });
const MODEL = "claude-haiku-5-5";
// Anthropic and Gemini are tested. Names can be changed under Settings.
const PROVIDERS = {
  anthropic: { name: "Anthropic", model: MODEL, tested: true, list: "https://docs.anthropic.com/en/docs/about-claude/models" },
  gemini: { name: "Google Gemini", model: "gemini-3.8-flash", tested: true, list: "https://ai.google.dev/gemini-api/docs/models" }
};
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
const LOOK_KEYS = ["fcd_theme", "fcd_size", "fcd_read", "fcd_btn", "fcd_nosave", "fcd_expire", "fcd_reset", "fcd_resethr", "fcd_showlog"];
const isSecret = (k) => /^fcd_key_/.test(k) || k === "fcd_hook" || k === "fcd_hooks";
function lsSet(k, v) {
  if (lsGet("fcd_nosave") === "1" && !LOOK_KEYS.includes(k)) return;
  try { localStorage.setItem(k, v); if (isSecret(k)) localStorage.setItem("fcd_stamp", String(Date.now())); } catch (e) {}
}
// Saved keys and links forget themselves after the time chosen in Settings (7 days unless changed).
function expireCheck() {
  try {
    const d = lsGet("fcd_expire") || "10", keys = Object.keys(localStorage).filter(isSecret), st = Number(lsGet("fcd_stamp"));
    if (!keys.length) { localStorage.removeItem("fcd_stamp"); return; }
    if (!st) { try { localStorage.setItem("fcd_stamp", String(Date.now())); } catch (e) {} return; }
    if (d !== "never" && Date.now() - st > Number(d) * 864e5) keys.concat("fcd_stamp").forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
}
expireCheck();
let PROMPT = "";
function buildPrompt(p) {
  const rankLine = p.ranks ? 'a rank like "#12"' : "no rank number (set rank to 0)";
  const roleLine = p.extra ? 'a column called "' + p.extra + '" (copy it exactly as shown; use "?" if unreadable or hidden)' : "a role under the name";
  return `These images show the member list of a Roblox game clan screen.
Each row shows ${rankLine}, a username, ${roleLine} and a points number (like 52.51K, 1.307M or 507).
The list may scroll: later images often show lower rows. Read EVERY image to the last one, and EVERY row that is fully visible in each. Skip rows cut off at the top or bottom edge. Keep rows in the order shown, top first.
Copy usernames exactly, letter by letter. Roblox names use only letters, digits and one underscore "_" (never dots or spaces). Look closely at 1 vs l vs I and 0 vs O; a digit next to other digits is usually a digit. If you are not sure of any letter in a name, add "unsure": true to that row. Points: copy exactly as shown. Never guess; use "?" if unreadable.
If a member count is shown on screen (like "Members 49"), add one last object {"members_on_screen": 49}.
Answer with ONLY a JSON array, no other text:
[{"rank": 12, "name": "example_name", "role": "${p.extra ? "value" : "Member"}", "points": "16.6K"}, ...]`;
}
// Newest 5 only. The full history is in CHANGELOG.md.
function showTab(which) {
  const shown = { home: "hometab", sheet: "sheet", discord: "discordtab", help: "helptab", settings: "settingstab", privacy: "privacytab", safety: "safetytab", legal: "legaltab" };
  const btn = { home: "t0", sheet: "t1", discord: "t6", help: "t4", settings: "t5" };
  for (const k in shown) {
    document.getElementById(shown[k]).style.display = k === which ? "" : "none";
    const b = btn[k] && document.getElementById(btn[k]);
    if (b) { b.classList.toggle("on", k === which); b.setAttribute("aria-selected", k === which); }
  }
  if (which === "discord") document.getElementById("discordtab").appendChild(document.getElementById("logbox"));
  if (which === "sheet") document.getElementById("sheet").appendChild(document.getElementById("logbox"));
  if (which === "discord") { setTimeout(dcPrev); const r = document.querySelector('input[name=dcsrc]:checked'); if (!r) document.querySelector('input[name=dcsrc][value='+(pv ? "sheet" : "files")+']').checked = true; dcShow(); }
  if (which === "settings") { renderSaved(); $("wipemsg").textContent = ""; }
  { const ib = document.getElementById("introbox"), on = which === "sheet"; ib.style.display = on ? "" : "none"; if (on) { document.getElementById("introtxt").textContent = "Turns screenshots or a video of your Roblox clan list into an Excel sheet."; } }
  document.getElementById("keybox").style.display = which === "sheet" ? "" : "none";
}
document.querySelector(".tablist").setAttribute("role", "tablist");
["t0", "t1", "t6", "t4", "t5"].forEach(id => document.getElementById(id).setAttribute("role", "tab"));
document.getElementById("t0").setAttribute("aria-selected", "true");
document.getElementById("t0").onclick = () => showTab("home");
document.getElementById("t1").onclick = () => showTab("sheet");
document.getElementById("t6").onclick = () => showTab("discord");
document.getElementById("t4").onclick = () => showTab("help");
document.getElementById("t5").onclick = () => showTab("settings");
document.querySelectorAll("[data-go]").forEach(a => { a.onclick = (e) => { e.preventDefault(); showTab(a.dataset.go); window.scrollTo(0, 0); }; });
showTab("home");

// Settings: theme and text size, remembered on this device only (never the key).
const THEMES = [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"], ["paper", "Paper"], ["sage", "Sage"], ["slate", "Slate"], ["midnight", "Midnight"]];
const TINT_MODE = { paper: "light", sage: "light", slate: "dark", midnight: "dark" };;
const SIZES = [["normal", "Normal"], ["large", "Large"]];
const READS = [["normal", "Normal"], ["easy", "Easier"]];
const BTNS = [["theme", "Auto"], ["blue", "Blue"], ["green", "Green"], ["purple", "Purple"], ["red", "Red"], ["orange", "Orange"]];
function loadSetting(k, list, d) {
  const v = lsGet(k);
  return list.some(x => x[0] === v) ? v : d;
}
let theme = loadSetting("fcd_theme", THEMES, "auto");
let size = loadSetting("fcd_size", SIZES, "normal");
let read = loadSetting("fcd_read", READS, "normal");
let btn = loadSetting("fcd_btn", BTNS, "theme");
function applyLook() {
  const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = theme === "auto" ? (dark ? "dark" : "light") : (TINT_MODE[theme] || theme);
  if (TINT_MODE[theme]) document.documentElement.dataset.tint = theme; else delete document.documentElement.dataset.tint;
  document.documentElement.dataset.size = size;
  document.documentElement.dataset.read = read; document.getElementById("easyread").checked = read === "easy";
  document.documentElement.dataset.btn = btn;
  for (const [box, list, cur] of [["themeBtns", THEMES, theme], ["sizeBtns", SIZES, size], ["btnBtns", BTNS, btn]]) {
    document.getElementById(box).innerHTML = list.map(x => `<button class="tab${x[0] === cur ? " on" : ""}" data-v="${x[0]}">${x[1]}${box === "themeBtns" ? `<span class="tk"><b>${x[0] === cur ? "\u2713" : ""}</b><i class="sw sw-${x[0]}">Aa</i></span>` : ""}</button>`).join("");
  }
}
document.getElementById("themeBtns").onclick = (e) => { const v = e.target.dataset.v; if (v) { theme = v; lsSet("fcd_theme", v); applyLook(); } };
document.getElementById("sizeBtns").onclick = (e) => { const v = e.target.dataset.v; if (v) { size = v; lsSet("fcd_size", v); applyLook(); } };
document.getElementById("nosave").checked = lsGet("fcd_nosave") === "1";
document.getElementById("nosave").onchange = () => { lsSet("fcd_nosave", document.getElementById("nosave").checked ? "1" : "0"); if (document.getElementById("nosave").checked) wipe("private"); renderSaved(); };
document.getElementById("resetday").value = lsGet("fcd_reset") || "5";
const resetTime = () => { document.getElementById("resettime").style.display = document.getElementById("resetday").value === "never" ? "none" : ""; }; // no reset, no time
resetTime();
document.getElementById("resetday").onchange = () => { lsSet("fcd_reset", document.getElementById("resetday").value); resetTime(); renderSaved(); rebase(); if (pv) pvDraw(); };
document.getElementById("resethr").value = lsGet("fcd_resethr") || "0";
document.getElementById("resethr").onchange = () => { lsSet("fcd_resethr", document.getElementById("resethr").value); renderSaved(); rebase(); if (pv) pvDraw(); };
const resetHour = () => { const v = Number(lsGet("fcd_resethr") || 0); return v >= 0 && v <= 23 ? v : 0; };
let readStamp = 0; // when the pictures were taken (newest file time); 0 = now
const readNow = () => new Date(readStamp || Date.now());
const resetDay = () => { const s = lsGet("fcd_reset") || "5", v = Number(s); return s === "never" ? -1 : v >= 0 && v <= 6 ? v : 5; }; // 0 = Sunday ... 6 = Saturday, -1 = points never reset
document.getElementById("expire").value = lsGet("fcd_expire") || "10";
document.getElementById("expire").onchange = () => { lsSet("fcd_expire", document.getElementById("expire").value); expireCheck(); renderSaved(); };
document.getElementById("btnBtns").onclick = (e) => { const v = e.target.dataset.v; if (v) { btn = v; lsSet("fcd_btn", v); applyLook(); } };
document.getElementById("easyread").onchange = (e) => { read = e.target.checked ? "easy" : "normal"; lsSet("fcd_read", read); applyLook(); };
applyLook();
// Update check: compares this page's BUILD with version.txt on the same site (nothing about you is sent).
const BUILD = "1.1.235";
document.getElementById("autoref").checked = lsGet("fcd_autoref") === "1";
document.getElementById("autoref").onchange = () => lsSet("fcd_autoref", document.getElementById("autoref").checked ? "1" : "0");
document.getElementById("reloadnow").onclick = (e) => { e.preventDefault(); location.reload(); };
if (lsGet("fcd_justupdated") === "1") {
  try { localStorage.removeItem("fcd_justupdated"); } catch (e) {}
  const nv = document.getElementById("newver");
  nv.textContent = "The page just updated to the newest version.";
  nv.style.display = "block";
  setTimeout(() => { nv.style.display = "none"; }, 8000);
}
async function checkUpdate() {
  try {
    const r = await fetch("version.txt?t=" + Date.now(), { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!r.ok) return;
    const v = (await r.text()).trim();
    if (!/^[\w.-]{1,40}$/.test(v) || v === BUILD) return;
    const busy = running || images.length > 0 || !!pv; // never reload mid-run or while a checked list is on screen
    if (document.getElementById("autoref").checked && !busy) {
      lsSet("fcd_justupdated", "1");
      const nv = document.getElementById("newver"); nv.textContent = "Updating to the newest version in 3 seconds..."; nv.style.display = "block";
      setTimeout(() => location.reload(), 3000); return;
    }
    document.getElementById("newver").style.display = "block";
  } catch (e) {}
}
if (location.protocol.startsWith("http")) { checkUpdate(); setInterval(checkUpdate, 5 * 60 * 1000); }
// Console: a plain list of what the page did. Nothing here is sent anywhere.
function scrub(t) { // remove the typed key and anything that looks like a key
  t = String(t);
  try { const k = document.getElementById("key").value.trim(); if (k.length >= 6) t = t.split(k).join("[key removed]"); } catch (e) {}
  return t.replace(/sk-[\w-]{8,}|AIza[\w-]{8,}/g, "[key removed]").replace(/https:\/\/discord\.com\/api\/webhooks\/\S+/g, "[link removed]");
}
function clog(text, priv) {
  let t = new Date().toLocaleTimeString();
  try { if (prog.t0) t = ((Date.now() - prog.t0) / 1000).toFixed(1) + "s"; } catch (e) {}
  const box = document.getElementById("console"), line = scrub(text), first = line.split("\n")[0];
  const bad = /error|failed|stopped|blocked|violation|could not|couldn't|BLOCKED/i.test(first), warn = !bad && /warn|check:/i.test(first);
  const row = document.createElement("span");
  if (bad) row.style.color = "#ff6b6b"; else if (warn) row.style.color = "#fbbf24";
  row.textContent = t.padStart(6) + "   " + line + "\n";
  if (priv) row.dataset.priv = "1";
  box.appendChild(row);
  while (box.firstChild && box.childNodes.length > 1 && box.textContent.length > 80000) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
  if (bad) { try { document.getElementById("logbox").open = true; document.getElementById("ghbug").textContent = "Report this error on GitHub"; } catch (e) {} }
}
function envInfo() {
  const n = navigator, c = n.connection || {};
  let mdl = "?"; try { mdl = modelFor(provider()); } catch (e) {}
  return "Page version: " + BUILD + "\nModel: " + mdl + "\nWindow: " + innerWidth + "x" + innerHeight + " at " + devicePixelRatio + "x, screen " + screen.width + "x" + screen.height
    + "\nOnline: " + n.onLine + (c.effectiveType ? ", connection " + c.effectiveType + ", about " + c.rtt + " ms delay, " + c.downlink + " Mbit/s" : "")
    + "\nComputer: " + (n.hardwareConcurrency || "?") + " cores" + (n.deviceMemory ? ", " + n.deviceMemory + " GB" : "") + ", " + n.language;
}
const why = (e) => (e && e.message ? e.message : String(e)) + (e && e.stack ? "\n" + String(e.stack).split("\n").slice(0, 4).join("\n") : "");
addEventListener("error", (e) => { try { clog("PAGE ERROR: " + e.message + " at " + String(e.filename).split("/").pop() + ":" + e.lineno + ":" + e.colno + (e.error && e.error.stack ? "\n" + String(e.error.stack).split("\n").slice(0, 4).join("\n") : "")); } catch (x) {} });
addEventListener("unhandledrejection", (e) => { try { clog("PAGE ERROR (promise): " + why(e.reason)); } catch (x) {} });
addEventListener("securitypolicyviolation", (e) => { try { clog("BLOCKED by the page's security rules: " + e.violatedDirective + " -> " + e.blockedURI + " (" + String(e.sourceFile).split("/").pop() + ":" + e.lineNumber + ")"); } catch (x) {} });
addEventListener("error", (e) => { try { const el = e.target; if (el && el !== window && (el.src || el.href)) clog("FAILED to load: " + (el.src || el.href)); } catch (x) {} }, true);
["error", "warn"].forEach((k) => { const o = console[k]; console[k] = (...a) => { try { clog((k === "error" ? "CONSOLE ERROR: " : "CONSOLE WARN: ") + a.map((x) => x && x.stack ? String(x.stack).split("\n").slice(0, 4).join("\n") : typeof x === "object" ? JSON.stringify(x).slice(0, 300) : String(x)).join(" ")); } catch (x) {} o.apply(console, a); }; });
let images = [];
const MAX_FILES = 30;

const $ = (id) => document.getElementById(id);
// A fault inside the page itself: plain words on screen, the real error goes in the Log.
const plain = (err) => (err instanceof TypeError || err instanceof SyntaxError || err instanceof RangeError || err instanceof ReferenceError) ? "Something went wrong on this page. Tap Copy error to send, and send it to the author." : err.message;
// Live steps under the button while a sheet is being made (nothing is sent anywhere)
const prog = {
  start(id, steps) { this.el = $(id); this.steps = steps; this.i = 0; this.t0 = Date.now(); clearInterval(this.timer); this.timer = setInterval(() => this.draw(), 1000); this.draw(); $("logbox").open = true; clog("Step: " + steps[0]); },
  next() { this.i++; this.draw(); if (this.steps[this.i]) clog("Step: " + this.steps[this.i]); },
  stop(ok) { clearInterval(this.timer); if (ok) this.i = this.steps.length; this.draw(ok ? 1 : 2); this.t0 = 0; },
  draw(end) {
    if (!this.el) return;
    const sec = Math.round((Date.now() - this.t0) / 1000);
    this.el.textContent = "";
    this.steps.forEach((n, k) => {
      const d = document.createElement("div"), now = k === this.i && end !== 1;
      d.className = k < this.i ? "dn" : now ? "now" : "";
      d.textContent = (k < this.i ? "\u2713 " : now ? (end === 2 ? "\u2717 " : "\u25B6 ") : "\u2022 ") + n + (now && end !== 2 ? " (" + sec + "s)" : "");
      this.el.appendChild(d);
    });
    if (end === 1) { const d = document.createElement("div"); d.className = "now"; d.textContent = "Done in " + sec + "s"; this.el.appendChild(d); }
  }
};
const dcSay = (text) => { if ($("discordtab").style.display !== "none") $("hookmsg").textContent = text; };
// Only a hint, never a block: the AI companies can change what their keys look like.
const KEY_LOOK = { gemini: /^(AIza|AQ\.)[\w.-]{10,}$/, anthropic: /^sk-ant-[\w-]{10,}$/ };
// listTap: the last tap was on a button by the list, so its message also shows next to those buttons (#msg is far above a long list).
let listTap = false, fileSay = "";
const setMsg = (text, bad) => { dcSay(text); document.querySelectorAll(".pvsay").forEach((e) => { e.textContent = listTap ? text : ""; e.className = "pvsay msg" + (bad ? " err" : ""); }); $("msg").textContent = text; $("msg").className = "msg" + (bad ? " err" : ""); $("copyerr").style.display = bad ? "block" : "none"; if (bad) $("logbox").hidden = false; if (bad) $("logbox").open = true; };

function showCount(id, n, clear) {
  const box = $(id);
  if (!n) { box.className = ""; box.replaceChildren(); return; }
  box.className = "ok";
  const span = document.createElement("span");
  span.textContent = "\u2713 " + n + (n === 1 ? " picture ready" : " pictures ready");
  const b = document.createElement("button");
  b.className = "tab"; b.textContent = "Clear"; b.onclick = clear;
  box.replaceChildren(span, b);
}
// running = an AI run is in progress: every start button and the company list stay locked until it ends.
let running = false, held = null; // held: the list from before this read, back again if the read fails
function refresh() {
  showCount("list", images.length, () => { images = []; $("files").value = ""; refresh(); dropFileSay(); });
  const key = $("key").value.trim(); listTap = false; keyOk();
  $("go").disabled = running || !(key && images.length);
  $("testgo").disabled = $("go").disabled;
  $("gohint").textContent = running || (key && images.length) ? "" : key ? "Add your screenshots first." : images.length ? "Paste your AI key first (step 1)." : "Add your AI key and screenshots first.";
  $("provider").disabled = running;
}

// The Excel part is big, so it loads only when it is needed.
let excelWait = null;
function loadExcel() {
  if (!excelWait) excelWait = new Promise(ok => { const s = document.createElement("script"); s.src = "exceljs.bare.min.js"; s.onload = () => ok(); s.onerror = () => { excelWait = null; ok(); }; document.head.appendChild(s); });
  return excelWait;
}

const vidId = (f) => f.name + "|" + f.size + "|" + f.lastModified;
function usedVids() { try { return JSON.parse(lsGet("fcd_usedvids")) || {}; } catch (e) { return {}; } }
function markUsedVids() {
  const u = usedVids(), day = new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" });
  images.filter((f) => f.type.startsWith("video/")).forEach((f) => { u[vidId(f)] = day; });
  const k = Object.keys(u); k.slice(0, Math.max(0, k.length - 200)).forEach((x) => delete u[x]);
  lsSet("fcd_usedvids", JSON.stringify(u));
}
// Clears an old message about files once it no longer applies.
function dropFileSay() { if (fileSay && $("msg").textContent === fileSay) setMsg(""); fileSay = ""; }
function addFiles(fileList) {
  loadExcel();
  const seen = usedVids(), old = [], bad = [], say = []; let full = false;
  for (const f of fileList) {
    if (f.type && f.type.startsWith("video/") && seen[vidId(f)]) old.push(f.name + " (" + seen[vidId(f)] + ")");
    if (!f.size || (!f.type.startsWith("image/") && !f.type.startsWith("video/"))) { bad.push(f.name); continue; }
    if (images.length >= MAX_FILES) { full = true; break; }
    images.push(f);
  }
  refresh();
  if (bad.length) say.push("Can't use " + bad.join(", ") + ". Add screenshots (PNG or JPG) or a video (MP4).");
  if (old.length) say.push("Used before: " + old.join(", ") + ". Fine to use again.");
  if (full) say.push("Up to " + MAX_FILES + " files at a time. Tap Clear to start again.");
  dropFileSay();
  if (say.length) { fileSay = say.join(" "); setMsg(fileSay, full); }
}

// Tiny 192x108 copy (small enough to be quick, big enough to see a few rows scroll in a small clan panel) of a picture, used to tell if two pictures are nearly the same.
function tinyPix(src) { const c = document.createElement("canvas"); c.width = 192; c.height = 108; const x = c.getContext("2d"); x.drawImage(src, 0, 0, 192, 108); return x.getImageData(0, 0, 192, 108).data; }
// How many pixels changed a lot between two pictures; under 6 = the same picture. (A scrolling list only changes a small patch, so an average over the whole screen would call it "same".)
function picMove(a, b) { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return Math.min(n, 250); } // 250 is what a small list scrolling gives, so it counts as much as a full screen

// Pull still frames from a video in the browser: up to 60 looks from start to end, then up to 36 more where the picture moved most (so waiting before the scroll costs little). Keeps the ones that changed, at most 24, closest together where it moved.
function videoFrames(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "auto";
    v.src = url;
    v.onerror = () => reject(new Error("This video could not be opened. Try an MP4 recording."));
    v.onloadedmetadata = async () => {
      try {
        const d = v.duration;
        if (!Number.isFinite(d) || !v.videoWidth) throw new Error("This video could not be read. Try an MP4 recording, or use screenshots.");
        const n = Math.min(60, Math.max(8, Math.ceil(d * 8))); // 8 a second: a quick scroll must not skip rows (repeats are dropped below)
        const scale = Math.min(1, 1280 / v.videoWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(v.videoWidth * scale);
        canvas.height = Math.round(v.videoHeight * scale);
        const ctx = canvas.getContext("2d"), looks = [];
        let last = null;
        const look = async (t, at) => { // one look, put in its place in the list; "move" = how much changed since the look before it, "w" = its share when the pictures are picked
          const seeked = new Promise((ok, bad) => { v.onseeked = ok; setTimeout(() => bad(new Error("This video got stuck while reading. Try an MP4 recording, or use screenshots.")), 8000); });
          v.currentTime = t;
          await seeked;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const px = tinyPix(canvas), was = looks[at - 1], next = looks[at], move = was ? picMove(was.px, px) : 0, x = { t, px, move, w: move, data: "" }, ref = next ? was : last;
          if (!ref || picMove(ref.px, px) >= 6) { x.data = canvas.toDataURL("image/jpeg", 0.85).split(",")[1]; if (!next) last = x; }
          if (next) { next.move = picMove(px, next.px); if (next.move < 6 && x.data) next.data = ""; const both = move + next.move || 1; x.w = next.w * move / both; next.w *= next.move / both; }
          looks.splice(at, 0, x);
        };
        const edge = Math.min(0.05, d / n / 2); // the first and last moment hold the top and the bottom of the list
        for (let i = 0; i < n; i++) await look(edge + i * (d - 2 * edge) / (n - 1), i);
        for (let k = 0; k < 36; k++) { // look again in the middle of the stretch that moved most
          let best = 0, at = 0;
          for (let i = 1; i < looks.length; i++) { const s = looks[i].t - looks[i - 1].t; if (s > 0.3 && looks[i].move >= 6 && looks[i].move * s > best) { best = looks[i].move * s; at = i; } }
          if (!at) break;
          await look((looks[at - 1].t + looks[at].t) / 2, at);
        }
        let sum = 0; looks.forEach((x) => { sum += x.w; x.sum = sum; });
        const kept = looks.filter((x) => x.data); let out = kept;
        if (kept.length > 24) { // too many? Keep 24, evenly spread over how much it moved
          const pick = new Set(); for (let k = 0, i = 0; k < 24; k++) { while (i < kept.length - 1 && Math.abs(kept[i + 1].sum - sum * k / 23) <= Math.abs(kept[i].sum - sum * k / 23)) i++; pick.add(i); }
          out = [...pick].map((i) => kept[i]);
        }
        clog("Video: " + d.toFixed(1) + "s, " + looks.length + " looks, " + kept.length + " different, " + out.length + " kept.");
        const pics = out.map((x) => ({ type: "image/jpeg", data: x.data })), steps = out.slice(1).map((x, i) => x.t - out[i].t).sort((a, b) => a - b);
        pics.gap = out.length < kept.length ? steps[steps.length >> 1] : 0; // usual seconds between two pictures, if some had to be left out
        resolve(pics);
      } catch (e) { reject(e); } finally { URL.revokeObjectURL(url); }
    };
  });
}

$("drop").onclick = () => $("files").click();
$("files").onchange = (e) => addFiles(e.target.files);
$("drop").ondragover = (e) => e.preventDefault();
$("drop").ondrop = (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); };
$("clanbox").value = lsGet("fcd_clan") || "";
$("rankbox").value = lsGet("fcd_rank") || "";
$("rankbox").oninput = () => lsSet("fcd_rank", $("rankbox").value.replace(/\D/g, "").slice(0, 5));
$("clanbox").oninput = () => lsSet("fcd_clan", clean($("clanbox").value, 40));
$("gamebox").value = lsGet("fcd_gamex") || "";
$("gamesel").value = lsGet("fcd_gamesel") || "";
$("gamesel").onchange = () => lsSet("fcd_gamesel", $("gamesel").value);
$("gamebox").oninput = () => lsSet("fcd_gamex", clean($("gamebox").value, 40));
// Privacy: see and clear what is saved on this device. Values are never shown or sent anywhere.
function savedKeys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("fcd_")) out.push(k); } } catch (e) {} return out; }
let hookNow = ""; const hookGet = () => hookNow || lsGet("fcd_hook") || "";
function renderSaved() {
  const keys = savedKeys().filter(k => lsGet(k)), lines = [];
  const has = k => keys.includes(k), ai = keys.filter(k => k.startsWith("fcd_key_")).map(k => { const id = k.slice(8); return PROVIDERS[id] ? PROVIDERS[id].name : "other"; });
  if (ai.length) lines.push("Your AI key" + (ai.length > 1 ? "s" : "") + " (" + ai.join(", ") + ")");
  const clan = []; if (has("fcd_prev")) { let n = ""; try { n = JSON.parse(lsGet("fcd_prev")).entries.length + " members, "; } catch (e) {} clan.push("last sheet, " + n + "names, points"); }
  if (has("fcd_clan")) clan.push("clan name"); if (has("fcd_rank")) clan.push("clan position"); if (has("fcd_game") || has("fcd_gamex") || has("fcd_gamesel")) clan.push("game");
  if (clan.length) lines.push("Clan: " + clan.join(", "));
  const dc = []; if (has("fcd_hook") || has("fcd_hooks")) dc.push("link"); if (has("fcd_art")) dc.push("header picture"); if (has("fcd_pingrole") || has("fcd_pingname")) dc.push("ping role");
  if (dc.length) lines.push("Discord: " + dc.join(", "));
  const gg = []; if (has("fcd_gemail")) gg.push("your email"); if (keys.some(k => k.startsWith("fcd_gsheet_"))) gg.push("which sheets are yours"); if (gg.length) lines.push("Google: " + gg.join(", "));
  if (has("fcd_usedvids")) lines.push("Names of videos you used");
  const tab = []; try { if (sessionStorage.getItem("fcd_list")) tab.push("the list you're checking"); if (sessionStorage.getItem("fcd_gtok")) tab.push("your Google sign-in"); } catch (e) {} if (tab.length) lines.push("Until you close this tab: " + tab.join(", "));
  const other = []; if (has("fcd_sheetlink")) other.push("Sheet link"); if (keys.some(k => k.startsWith("fcd_model_"))) other.push("AI model name");
  if (keys.some(k => !/^fcd_(key_|model_|prev$|clan$|rank$|game|hooks?$|art$|pingrole$|pingname$|gemail$|gsheet_|usedvids$|sheetlink$)/.test(k))) other.push("look and settings"); // everything not named above
  if (other.length) lines.push(other.join(", ").replace(/^./, c => c.toUpperCase()));
  const box = $("saved"); box.replaceChildren();
  (lines.length ? lines : ["Nothing saved."]).forEach(t => { const d = document.createElement("div"); d.textContent = (lines.length ? "\u2022 " : "") + t; box.appendChild(d); });
  const ns = lsGet("fcd_nosave") === "1"; $("keepprev").checked = !ns && lsGet("fcd_keepprev") !== "0"; $("keepprev").disabled = ns;
  $("hookbox").value = hookGet(); if (lsGet("fcd_hook")) $("hookkeep").checked = true; $("hookkeepnote").style.display = $("hookkeep").checked ? "" : "none"; try { hookDraw(); } catch (e) {}
  artShow();
}
$("keepprev").onchange = () => { lsSet("fcd_keepprev", $("keepprev").checked ? "1" : "0"); if (!$("keepprev").checked) { try { localStorage.removeItem("fcd_prev"); } catch (e) {} } renderSaved(); };
function wipe(what) {
  try { savedKeys().filter(k => (what === "all" && k !== "fcd_nosave" && k !== "fcd_expire") || (what === "private" && !LOOK_KEYS.includes(k)) || k.startsWith("fcd_key_")).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  $("key").value = ""; $("remember").checked = false;
  if (what !== "key") { // every box that was filled from something saved goes back to empty
    ["clanbox", "gamebox", "gamesel", "rankbox", "modelbox", "sheetlink", "hookbox", "hookname", "dcping", "dcrole", "dcrolename"].forEach((id) => { $(id).value = ""; });
    ["hookkeep", "sheetlinkkeep", "hookxlsx"].forEach((id) => { $(id).checked = false; });
    if (what === "all") { $("resetday").value = "5"; $("resethr").value = "0"; resetTime(); pv = held = null; window.fcdGoogleOut(); }
    try { ["fcd_gtok", "fcd_list"].forEach((k) => sessionStorage.removeItem(k)); } catch (e) {}
    hookNow = ""; hookAdd = false; prevMap = null; prevName = ""; pendingPrev = null; prevOff = null; showPrev(); pvDraw(); dcPingName(); dcPingShow(); $("sheetlink").oninput(); dcShow(); dcGate();
  }
  refresh(); renderSaved();
  $("wipemsg").textContent = what !== "key" ? "Everything saved on this device was deleted." : "Your key was forgotten.";
}
const confirmTap = (id, label, fn) => { let t = 0; $(id).onclick = () => { if (t) { clearTimeout(t); t = 0; $(id).textContent = label; fn(); return; } $(id).textContent = "Tap again to confirm"; t = setTimeout(() => { t = 0; $(id).textContent = label; }, 4000); }; };
confirmTap("wipekey", "Forget my key", () => wipe("key"));
confirmTap("wipeall", "Delete everything", () => wipe("all"));
renderSaved();
$("key").oninput = () => { keyOk(); refresh(); if ($("remember").checked) keepKey(); };

function provider() { return $("provider").value; }
function modelFor(id) { const m = (lsGet("fcd_model_" + id) || "").trim(); return /^[\w.\-]{1,80}$/.test(m) ? m : PROVIDERS[id].model; } // odd characters could change the web address
function applyProvider(clearKey) {
  const id = provider(), p = PROVIDERS[id];
  $("keylabel").textContent = "Your AI key (" + p.name + ")";
  const kh = $("keyhelp"), kl = {gemini: ["https://aistudio.google.com/app/apikey", "Get a free key"], anthropic: ["https://console.anthropic.com/settings/keys", "Get a key"]}[id];
  kh.style.display = kl ? "inline-block" : "none";
  if (kl) { kh.href = kl[0]; kh.textContent = kl[1]; }
  $("keylimit").style.display = id === "gemini" ? "block" : "none";
  $("untested").style.display = p.tested ? "none" : "block";
  $("modelbox").placeholder = p.model; $("modellist").href = p.list; $("modellist").textContent = "See " + p.name + " model names";
  $("modelbox").value = lsGet("fcd_model_" + id) || "";
  lsSet("fcd_provider", id);
  const kept = lsGet("fcd_key_" + id);
  $("remember").checked = !!kept;
  $("remnote").style.display = kept ? "block" : "none";
  if (clearKey || kept) { $("key").value = kept || ""; refresh(); }
}
// Don't save anything is on: a Remember box can't stay ticked
const NOTKEPT = "Not kept: Don't save anything is on in Settings, Privacy.";
function cantKeep(id) { if (lsGet("fcd_nosave") !== "1" || !$(id).checked) return false; $(id).checked = false; return true; }
function keepKey() {
  const no = cantKeep("remember"), id = provider(), on = $("remember").checked;
  $("remnote").textContent = no ? NOTKEPT : "Don't tick on a shared computer. Untick to delete it."; $("remnote").style.display = on || no ? "block" : "none";
  try { if (on && $("key").value.trim()) lsSet("fcd_key_" + id, $("key").value.trim()); else localStorage.removeItem("fcd_key_" + id); } catch (e) {}
}
$("remember").onchange = keepKey;
function bugReport(skipPrivate) {
  const box = $("console"); let t = "";
  box.childNodes.forEach((n) => { if (!(skipPrivate && n.dataset && n.dataset.priv)) t += n.textContent; });
  return scrub("Roblox Clan Tracker bug report\n" + new Date().toUTCString() + "\nError shown: " + ($("msg").className.includes("err") ? $("msg").textContent : "none") + "\nBrowser: " + navigator.userAgent + "\nCompany: " + provider() + "\n" + envInfo() + "\n\n" + (t || "(log is empty)"));
}
const bugCopy = async (btn, label) => {
  let done = "Copied! Paste it to Claude";
  try { await navigator.clipboard.writeText(bugReport(false)); } catch (e) { done = "Couldn't copy: select the log and copy by hand"; }
  btn.textContent = done; setTimeout(() => { btn.textContent = label; }, 3000);
};
// GitHub new-issue form, filled in. Opens only when tapped. Leaves out any copy of the AI's reply.
function issueUrl() {
  const full = bugReport(true), cut = full.indexOf("\n\n"), head = full.slice(0, cut).slice(0, 800), log = full.slice(cut + 2);
  const bad = log.split("\n").filter((l) => /error|failed|stopped|blocked/i.test(l)), last = bad.length ? bad[bad.length - 1].replace(/^\s*[\d.]+s?\s+/, "").slice(0, 80) : "describe it here";
  const body = "**What were you doing?** (optional)\n\n\n**Report** (made by the page; keys, pictures and AI replies are not included)\n```\n" + head + "\n\n" + log.slice(-1800) + "\n```";
  return "https://github.com/Ginger-Hermit/Fishing-cat-data/issues/new?title=" + encodeURIComponent("Problem: " + last) + "&body=" + encodeURIComponent(body);
}
$("ghbug").onclick = () => { $("ghbug").href = issueUrl(); };
$("copybug").onclick = () => bugCopy($("copybug"), "Copy bug report");
$("copyerr").onclick = () => bugCopy($("copyerr"), "Copy error to send");

try { ["fcd_key_openai", "fcd_model_openai"].forEach(k => localStorage.removeItem(k)); } catch (e) {} // OpenAI removed 14 Nov
const savedProvider = lsGet("fcd_provider");
if (savedProvider && PROVIDERS[savedProvider]) $("provider").value = savedProvider;
$("provider").onchange = () => applyProvider(true);
$("modelbox").oninput = () => lsSet("fcd_model_" + provider(), $("modelbox").value);
applyProvider(false);

// Warn if this page is opened from anywhere but the real address (a copy could steal keys).
const REAL_HOST = "roblox-clan-tracker.pages.dev", OLD_HOST = "fishing-cat-data.pages.dev"; // the old address still works
{
  const h = location.hostname;
  if (!(location.protocol === "file:" || h === "localhost" || h === REAL_HOST || h === OLD_HOST || h.endsWith("." + REAL_HOST))) {
    $("fake").style.display = "block";
    $("key").disabled = true;
    $("key").placeholder = "Don't paste your key here";
  }
  if (h === OLD_HOST) $("moved").style.display = "block";
}


// Tidy one value from the AI: text or number only, no hidden characters, not too long.
const tidy = (v, n) => (typeof v === "string" || typeof v === "number") ? String(v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : "";
function parseRows(text) {
  text = String(text ?? "").slice(0, 100000); // real replies are small; a giant one must not freeze the page
  let rows, cut = false;
  try { rows = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1)).flat(2); }
  catch (e) {
    // Reply was cut off or untidy: keep every complete row. It was cut off if no "]" follows the last row.
    rows = []; let end = 0;
    for (const m of text.matchAll(/\{[^{}]*\}/g)) { try { rows.push(JSON.parse(m[0])); end = m.index + m[0].length; } catch (x) {} }
    cut = !text.slice(end).includes("]");
  }
  if (!rows.length && !/\[\s*\]/.test(text)) throw new Error("The AI did not return a list of rows. Try again.");
  // Pictures overlap, so the same member can appear more than once. Keep the first one.
  const seen = new Set();
  const out = rows.filter(r => {
    if (!r || typeof r !== "object") return false;
    r.name = tidy(r.name, 60);
    if (!r.name || r.points === undefined) return false;
    const k = r.name.toLowerCase();
    if (k !== "?" && seen.has(k)) return false;
    seen.add(k);
    r.unsure = r.unsure === true;
    r.role = tidy(r.role, 40);
    r.points = tidy(r.points, 20) || "?";
    const n = Number(String(r.rank ?? "").replace(/^#\s*/, ""));
    r.rank = Number.isInteger(n) && n > 0 && n < 100000 ? n : "";
    return true;
  });
  out.cut = cut;
  return out;
}


// Excel: turn "52.51K" into 52510, read an earlier sheet, build the new one.
function parsePoints(t) {
  let u = String(t ?? "").trim().replace(/^(\d+),(\d{1,2})\s*([KkMmBbTt])$/, "$1.$2$3").replace(/,/g, "").replace(/^\+\s*/, "").replace(/\s*(pts?|points?)\.?$/i, "");
  if (/^\d{1,3}(?:[.\s\u00a0\u202f']\d{3})+$/.test(u)) u = u.replace(/\D/g, ""); // 1.234.567, 1 234, 1'234 = thousands marks
  const m = u.match(/^(\d+(?:\.\d+)?|\.\d+)\s*([KkMmBbTt]?)$/);
  if (!m) return null;
  const n = Math.round(parseFloat(m[1]) * { "": 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2].toLowerCase()]);
  return n <= 1e15 ? n : null; // bigger than Excel can hold exactly: treat as unreadable
}

// Zip bomb guard: read the zip's own list of sizes before unpacking (an Excel file is a zip)
function zipCheck(buf) {
  const v = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength), len = v.byteLength;
  let e = len - 22; while (e >= Math.max(0, len - 65557) && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < Math.max(0, len - 65557)) throw new Error("That file is not an Excel sheet.");
  let p = v.getUint32(e + 16, true), tot = 0; const n = v.getUint16(e + 10, true);
  if (n > 2000) throw new Error("That Excel file is too big to be one of ours.");
  for (let k = 0; k < n; k++) {
    if (p + 46 > len || v.getUint32(p, true) !== 0x02014b50) throw new Error("That Excel file is damaged.");
    tot += v.getUint32(p + 24, true); p += 46 + v.getUint16(p + 28, true) + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  if (tot > 1e8) throw new Error("That Excel file is too big to be one of ours.");
}
async function readPrevious(EJ, buf) {
  if (buf && buf.byteLength > 5e6) throw new Error("That Excel file is too big to be one of ours.");
  const wb = new EJ.Workbook();
  zipCheck(buf); await wb.xlsx.load(buf);
  const ws = wb.getWorksheet("Clan Members") || wb.worksheets[0];
  let head = 0;
  ws.eachRow((row, n) => { if (!head && String(row.getCell(2).value).trim() === "Username") head = n; });
  if (!head) throw new Error("That file is not a sheet made by this page.");
  const map = new Map(), names = new Map();
  for (let r = head + 1; r <= Math.min(ws.rowCount, 5000); r++) {
    const name = ws.getCell(r, 2).value;
    let pts = ws.getCell(r, 5).value;
    if (pts && typeof pts === "object" && "result" in pts) pts = pts.result;
    if (name && typeof pts === "number") { const k = String(name).trim().toLowerCase(); map.set(k, pts); names.set(k, String(name).trim()); }
  }
  map.hist = readHistory(wb, ws, map, names); map.names = names;
  return dayBase(map);
}
// A sheet made earlier today is not a fair baseline (a re-run would compare with itself): use the last earlier day instead.
function dayBase(map) {
  const hh = map.hist, t = readNow(), today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes());
  if (false) { // 13 Nov: always compare with the last sheet, even one made earlier today
    const col = hh.dates.length - 2, m2 = new Map();
    hh.players.forEach(([k, e]) => { if (e && typeof e.vals[col] === "number") m2.set(k, e.vals[col]); });
    if (m2.size) { m2.hist = hh; const w = weekBase(m2, hh.dates[col], today); w.full = map; w.from = hh.dates[col]; return w; }
  }
  const r = hh && hh.dates.length ? weekBase(map, hh.dates[hh.dates.length - 1], today) : map; if (r !== map) r.raw = map; return r; // raw: the sheet as read, so a later read time can pick the baseline again
}
// After the points reset, last week's totals are not a fair baseline: everyone starts the week from 0.
function weekBase(map, base, today) {
  const R = typeof resetDay === "function" ? resetDay() : 5;
  if (weekStart(base, R) >= weekStart(today, R)) return map;
  const z = new Map([...map].map(([k]) => [k, 0])); z.hist = map.hist; return z;
}

// Carries the Points history tab of the earlier sheet forward (no AI). Old sheets without it start a one-run history.
function readHistory(wb, ws, map, names) {
  const dv = (c) => { let v = c.value; if (v && typeof v === "object" && "result" in v) v = v.result; return v; };
  const day = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const at = (d) => Math.round(d.getTime() / 6e4) * 6e4; // keeps the time of the read, so a reset time later in the day is respected
  let dates = [], players = new Map(), season = [], crank = [];
  const hs = wb.getWorksheet("Points history");
  if (hs) {
    // New layout (13 Nov): #, Player, This week, Change, then one column per read, one row per player.
    if (String(dv(hs.getCell(3, 2))).trim() === "Player") {
      for (let c = 5; c <= Math.min(hs.columnCount, 400); c++) { const v = dv(hs.getCell(3, c)); if (v instanceof Date) dates.push(at(v)); else break; }
      for (let r = 4; dates.length && r <= Math.min(hs.rowCount, 5000); r++) {
        const name = dv(hs.getCell(r, 2));
        const sv = () => dates.map((_, i) => { const v = dv(hs.getCell(r, 5 + i)); return typeof v === "number" ? v : null; });
        if (String(name) === "Season points") { season = sv(); continue; }
        if (String(name) === "Clan rank") { crank = sv(); continue; }
        if (!name || String(name) === "Clan total") continue;
        players.set(String(name).trim().toLowerCase(), { name: String(name).trim(), vals: dates.map((_, i) => { const v = dv(hs.getCell(r, 5 + i)); return typeof v === "number" ? v : null; }) });
      }
    } else for (let c = 3; c <= Math.min(hs.columnCount, 400); c++) { const v = dv(hs.getCell(3, c)); if (v instanceof Date) dates.push(day(v)); else break; }
    // Old layout: Points and Gain rows under each name.
    for (let r = 4; dates.length && !players.size && String(dv(hs.getCell(3, 2))).trim() !== "Player" && r <= Math.min(hs.rowCount, 5000); r++) {
      if (String(dv(hs.getCell(r, 2))) !== "Points") continue;
      const name = dv(hs.getCell(r, 1));
      if (!name || String(name) === "Clan total") continue;
      players.set(String(name).trim().toLowerCase(), { name: String(name).trim(), vals: dates.map((_, i) => { const v = dv(hs.getCell(r, 3 + i)); return typeof v === "number" ? v : null; }) });
    }
  }
  if (!dates.length) {
    const d = dv(ws.getCell("L8"));
    dates = [day(d instanceof Date ? d : (wb.modified || wb.created || new Date()))];
  }
  const li = dates.length - 1;
  map.forEach((pts, k) => {
    let e = players.get(k);
    if (!e) { e = { name: names.get(k), vals: dates.map(() => null) }; players.set(k, e); }
    e.vals[li] = pts;
  });
  const lbs = wb.getWorksheet("Leaderboard"); // sheets made before 13 Nov
  if (lbs) for (let r = 4; r <= Math.min(lbs.rowCount, 5000); r++) {
    const e = players.get(String(dv(lbs.getCell(r, 2)) ?? "").trim().toLowerCase()), d = dv(lbs.getCell(r, 8)), v = dv(lbs.getCell(r, 9));
    if (e && d instanceof Date && typeof v === "number") e.start = [day(d), v];
  }
  return { dates, players: [...players], season, crank };
}

// One letter misread by the AI (healthles / Healthies) = same player. Only for names of 6+ letters, and only when the match is unique.
function nameFar(a, b) { // long names only: at most 3 letters wrong or missing (Healthles / Hedthlos)
  if (a.length < 8 || b.length < 8 || Math.abs(a.length - b.length) > 2) return false;
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length] <= (a.length >= 14 ? 5 : 3);
}
function nameNear(a, b) { // one letter off (or l/1/i, 0/o, q/g mix-ups)
  if (a.length < 6 || b.length < 6 || Math.abs(a.length - b.length) > 1) return false;
  const fold = (t) => t.replace(/q/g, "g").replace(/0/g, "o").replace(/[1i]/g, "l"); // letters the AI mixes up (pogger195 / poqqer195)
  if (a.length === b.length && fold(a) === fold(b)) return true;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  const [x, y] = a.length > b.length ? [a, b] : [b, a];
  return x.slice(i + 1) === y.slice(i);
}
const okName = (n) => /^[A-Za-z0-9]+(_[A-Za-z0-9]+)?$/.test(String(n).trim());
// Points started over mid-week (new season): most returning members went DOWN, so the old points are not a fair baseline. Everyone starts from 0.
function seasonFix(prev, rows) {
  if (!prev || prev.seasonReset) return prev;
  const forced = typeof document !== "undefined" && document.getElementById("newseason") && document.getElementById("newseason").checked;
  let pairs = 0, drops = 0;
  rows.forEach((r) => { const was = prev.get(String(r.name).trim().toLowerCase()), now = parsePoints(r.points); if (typeof was === "number" && was > 0 && typeof now === "number") { pairs++; if (now < was) drops++; } });
  if (!forced && (pairs < 5 || drops / pairs < 0.7)) return prev;
  const z = new Map([...prev].map(([k]) => [k, 0])); z.hist = prev.hist; z.seasonReset = true;
  clog(forced ? "New season ticked: Change starts from 0." : "Most points went down since the last sheet, so this looks like a new season: Change starts from 0.");
  return z;
}
function fixNames(prev, rows) {
  if (!prev) return prev;
  if (rows.some((r) => r.typed)) { // work on a copy: Reset must be able to bring the earlier names back
    const c = Object.assign(new Map(prev), prev);
    if (prev.hist) c.hist = Object.assign({}, prev.hist, { players: prev.hist.players.map(([k, e]) => [k, Object.assign({}, e)]) });
    prev = c;
  }
  const norm = (n) => String(n).trim().toLowerCase();
  const cur = new Set(rows.map((r) => norm(r.name)));
  const old = new Set([...prev.keys(), ...(prev.hist ? prev.hist.players.map(([k]) => k) : [])]);
  const free = [...old].filter((k) => !cur.has(k));
  rows.forEach((r) => {
    const k = norm(r.name);
    if (old.has(k)) return;
    let m = free.filter((f) => nameNear(f, k)); if (!m.length) m = free.filter((f) => nameFar(f, k)); // the safe one-letter match wins; the looser match only when nothing else fits
    if (m.length !== 1) return;
    // Close to a name from earlier runs = the AI misread it (l for 1 etc.), so keep the earlier spelling.
    const h = prev.hist && prev.hist.players.find(([x]) => x === m[0]);
    const was = (h && h[1] && h[1].name) || m[0];
    free.splice(free.indexOf(m[0]), 1);
    // You typed this name, or the earlier spelling is not a possible Roblox name (dots, two underscores) and the new one is: keep the new one and move the history to it.
    if (r.typed || (!okName(was) && okName(r.name))) {
      if (prev.has(m[0])) { prev.set(k, prev.get(m[0])); prev.delete(m[0]); }
      if (h) { h[0] = k; if (h[1] && h[1].name) h[1].name = String(r.name).trim(); }
      return;
    }
    r.name = was;
  });
  return prev;
}

// Start of the points week (UTC day number) for a reset day R (0 = Sunday, 5 = Friday), midnight on the device clock. R below 0 = points never reset, so it is all one week.
function weekStart(d, R) { if (R < 0) return 0; const s = d - (typeof resetHour === "function" ? resetHour() : 0) * 36e5, day = s - (((s % 864e5) + 864e5) % 864e5); return day - ((new Date(day).getUTCDay() - R + 7) % 7) * 864e5; }
function colL(n) { let t = ""; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; }

// Adds this run to the earlier history, with its time (same day twice = replace that column, unless the points were reset in between).
function mergeHist(prev, rows, R = 5, p) {
  p = p || 0;
  const n = readNow(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()), nowT = today + (n.getHours() * 60 + n.getMinutes()) * 6e4;
  // An earlier sheet with no history (old sheet, or one saved before this update) becomes the first column.
  const h = prev && (prev.hist || { dates: [nowT], players: [...prev].map(([k, v]) => [k, { name: k, vals: [v] }]) });
  const dates = h ? h.dates.slice() : [];
  const pl = new Map(h ? h.players.map(([k, e]) => [k, { name: e.name, vals: e.vals.slice(), start: e.start || null }]) : []);
  const pad = (a) => dates.map((_, i) => (a && typeof a[i] === "number" ? a[i] : null)), sea = pad(h && h.season), crk = pad(h && h.crank);
  let col = dates.length - 1;
  if (col > 0 && dates[col] >= today && dates[col] < today + 864e5 && weekStart(dates[col], R) === weekStart(nowT, R)) { dates[col] = nowT; pl.forEach((e) => { e.vals[col] = null; }); }
  else { dates.push(nowT); col = dates.length - 1; pl.forEach((e) => e.vals.push(null)); sea.push(null); crk.push(null); }
  sea[col] = p.season ? parsePoints(p.season) : null; crk[col] = p.crank && /^\d+$/.test(p.crank) ? +p.crank : null;
  rows.forEach((r) => {
    const num = parsePoints(r.points);
    if (num === null) return;
    const k = String(r.name).trim().toLowerCase();
    let e = pl.get(k);
    if (!e) { e = { name: String(r.name).trim(), vals: dates.map(() => null) }; pl.set(k, e); }
    e.name = String(r.name).trim(); e.vals[col] = num;
  });
  pl.forEach((e) => { if (!e.start) { const i = e.vals.findIndex((v) => v !== null); if (i >= 0) e.start = [dates[i], e.vals[i]]; } });
  // Earlier weeks fold into one column: the last read before the reset (the week score). Points that never reset: one column per calendar week, split at the month.
  const mk = (d) => { if (R >= 0) return weekStart(d, R); const x = new Date(d); return Math.max(weekStart(d, 1), Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), 1)); };
  for (let i = dates.length - 2; i >= 0; i--) {
    if (mk(dates[i]) < mk(nowT) && mk(dates[i]) === mk(dates[i + 1])) {
      pl.forEach((e) => { if (e.vals[i + 1] === null) e.vals[i + 1] = e.vals[i]; e.vals.splice(i, 1); });
      [sea, crk].forEach((a) => { if (a[i + 1] === null) a[i + 1] = a[i]; a.splice(i, 1); });
      dates.splice(i, 1);
    }
  }
  const N = dates.length;
  const list = [...pl.values()].map((e) => {
    const idx = e.vals.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
    const fi = idx.length ? idx[0] : 0, li = idx.length ? idx[idx.length - 1] : 0;
    const first = e.start ? e.start[1] : null, last = e.vals[li];
    return { name: e.name, vals: e.vals, fi, li, first, last, since: e.start ? e.start[0] : dates[fi], gained: first === null ? 0 : last - first, here: e.vals[N - 1] !== null };
  }).filter((e) => e.first !== null && e.last !== null && (e.here || Math.floor(dates[N - 1] / 864e5) - Math.floor(dates[e.li] / 864e5) <= 14)); // members who left stay greyed for 2 weeks, then drop
  list.sort((a, b) => (b.here - a.here) || (b.last - a.last));
  return { dates, list, season: sea, crank: crk };
}

// Same screenshots twice (every player's points equal the last sheet)? Compare with the day before in Points history instead.
function sameRunBase(prev, rows) {
  const hh = prev && (prev.hist || (prev.full && prev.full.hist)); if (!hh || hh.dates.length < 2) return prev;
  const norm = (n) => String(n).trim().toLowerCase();
  if (!rows.every((r) => { const v = parsePoints(r.points), b = prev.get(norm(r.name)); return v !== null && b === v; })) return prev;
  const col = hh.dates.length - 2, m2 = new Map(), R = resetDay();
  if (weekStart(hh.dates[col], R) < weekStart(hh.dates[col + 1], R)) return prev; // day before was last week: points reset since
  hh.players.forEach(([k, e]) => { if (e && typeof e.vals[col] === "number") m2.set(k, e.vals[col]); });
  if (!m2.size) return prev;
  clog("Same points as last sheet, so comparing with " + new Date(hh.dates[col]).toUTCString().slice(0, 16) + ".");
  m2.hist = hh; return m2;
}
// Depth Incremental shows 1030 as 1.03K like the game does (cells keep the real number).
function buildWorkbook(EJ, rows, prev, p, when) {
  const ptsFmt = () => (p.game === "Depth Incremental" ? '[>=1000]0.00,"K";#,##0' : "#,##0");
  prev = sameRunBase(fixNames(prev, rows), rows);
  prev = seasonFix(prev, rows);
  const wb = new EJ.Workbook();
  wb.calcProperties.fullCalcOnLoad = true;
  const NAVY = "FF1F3864", INK = "FF1F2937", GREY = "FF7F7F7F";
  const fill = (c) => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } });
  const ws = wb.addWorksheet("Clan Members", { views: [{ state: "frozen", ySplit: 3 }] });
  [11, 26, 18, 24, 22, 19, 14, 15, 12, 3, 29, 14, 44].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.mergeCells("A1:I1");
  ws.mergeCells("A2:C2");
  ws.getColumn(4).hidden = true; ws.getColumn(9).hidden = true; // as-shown text and arrows: kept for old tools, hidden to keep it calm
  [["E2", "Top 3", "FFFFE699", "FF000000"], ["F2", "Went up", "FFC6EFCE", "FF006100"], ["G2", "Went down", "FFFFC7CE", "FF9C0006"], ["H2", "\u2013 = new", "FFF2F2F2", "FF595959"]].forEach(([a, t, bg, fg]) => { const c = ws.getCell(a); c.value = t; c.fill = fill(bg); c.font = { bold: true, size: 9, color: { argb: fg } }; c.alignment = { horizontal: "center", vertical: "middle" }; });
  ws.getCell("A1").value = p.clan + " \u2013 Member Points";
  ws.getCell("A1").font = { bold: true, size: 16, color: { argb: NAVY } };
  ws.getCell("A2").value = p.game + "   \u00b7   Recorded " + when + "   \u00b7   " + rows.length + " members read";
  ws.getCell("A2").font = { color: { argb: GREY } };
  ["Rank", "Username", p.extra || "Role", "Points (as shown)", "Points (number)", "Previous Points", "Change", "% Change", "Trend"].forEach((h, i) => {
    const c = ws.getCell(3, i + 1);
    c.value = h; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(NAVY);
  });
  const rankLook = { 1: ["FFFFF2CC", "FF7F6000"], 2: ["FFEDEDED", "FF404040"], 3: ["FFFBE5D6", "FF843C0C"] };
  rows.forEach((r, i) => {
    const n = i + 4;
    const rk = ws.getCell(n, 1);
    rk.value = r.rank;
    const look = rankLook[r.rank];
    rk.font = { bold: true, color: { argb: look ? look[1] : GREY } };
    if (look) rk.fill = fill(look[0]);
    ws.getCell(n, 2).value = r.name;
    const role = ws.getCell(n, 3);
    role.value = r.role || "";
    if (p.extra) { /* extra column: plain text */ }
    else if (/owner/i.test(role.value)) { role.font = { bold: true, color: { argb: "FF7F6000" } }; role.fill = fill("FFFFE699"); }
    else if (/coach/i.test(role.value)) { role.font = { bold: true, color: { argb: "FF843C0C" } }; role.fill = fill("FFFCE4D6"); }
    ws.getCell(n, 4).value = String(r.points);
    ws.getCell(n, 4).font = { color: { argb: GREY } };
    const num = parsePoints(r.points);
    const e = ws.getCell(n, 5);
    if (num !== null) e.value = num;
    e.numFmt = ptsFmt(); e.font = { bold: true, color: { argb: INK } };
    const f = ws.getCell(n, 6);
    const before = prev && prev.get(String(r.name).trim().toLowerCase());
    if (before !== undefined && before !== false) f.value = before; else if (prev) f.value = "\u2013";
    f.numFmt = ptsFmt(); f.font = { color: { argb: GREY } };
    ws.getCell(n, 7).value = { formula: `IF(AND(ISNUMBER(F${n}),ISNUMBER(E${n})),E${n}-F${n},"\u2013")` };
    ws.getCell(n, 7).numFmt = "\\+#,##0;\\-#,##0;0";
    ws.getCell(n, 8).value = { formula: `IF(AND(ISNUMBER(F${n}),ISNUMBER(E${n}),F${n}<>0),E${n}/F${n}-1,"\u2013")` };
    ws.getCell(n, 8).numFmt = "\\+0.0%;\\-0.0%;0.0%";
    const arrows = `IF(G${n}>0,"\u25b2",IF(G${n}<0,"\u25bc","\u2013"))`;
    ws.getCell(n, 9).value = { formula: `IF(ISNUMBER(G${n}),${arrows},IF(AND(ISNUMBER(E${n}),F${n}="\u2013"),"new",""))` };
  });
  const last = rows.length + 3;
  const LINE = { style: "thin", color: { argb: "FFD0D5DD" } };
  const box = { left: LINE, right: LINE, top: LINE, bottom: LINE };
  ws.getRow(1).height = 30; ws.getRow(2).height = 18; ws.getRow(3).height = 30;
  ws.getCell("A1").alignment = { vertical: "middle" };
  ws.getCell("A2").alignment = { vertical: "middle" };
  for (let c = 1; c <= 9; c++) {
    const h = ws.getCell(3, c);
    h.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    h.border = { left: LINE, right: LINE, top: LINE, bottom: { style: "medium", color: { argb: NAVY } } };
  }
  const aligns = ["center", "left", "left", "right", "right", "right", "right", "right", "center"];
  for (let n = 4; n <= last; n++) {
    ws.getRow(n).height = 19.5;
    for (let c = 1; c <= 9; c++) {
      const cell = ws.getCell(n, c);
      cell.border = box;
      cell.alignment = { horizontal: aligns[c - 1], vertical: "middle", indent: (c === 2 || c === 3) ? 1 : 0 };
      if (!cell.font || !cell.font.color) cell.font = Object.assign({}, cell.font, { color: { argb: INK } });
    }
  }
  ws.autoFilter = `A3:I${last}`;
  const up = { font: { color: { argb: "FF006100" } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFC6EFCE" } } };
  const down = { font: { color: { argb: "FF9C0006" } }, fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFFC7CE" } } };
  ws.addConditionalFormatting({ ref: `G4:I${last}`, rules: [
    { type: "expression", priority: 1, formulae: ["AND(ISNUMBER($G4),$G4>0)"], style: up },
    { type: "expression", priority: 2, formulae: ["AND(ISNUMBER($G4),$G4<0)"], style: down }
  ] });
  ws.addConditionalFormatting({ ref: `E4:E${last}`, rules: [
    { type: "colorScale", priority: 3, cfvo: [{ type: "min" }, { type: "max" }], color: [{ argb: "FFFFFFFF" }, { argb: "FFB7E1CD" }] }
  ] });
  ws.addConditionalFormatting({ ref: `B4:B${last} D4:I${last}`, rules: [
    { type: "expression", priority: 4, formulae: ["MOD(ROW(),2)=0"], style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFF5F7FA" } } } }
  ] });
  // Clan Summary box
  const B = `B4:B${last}`, E = `E4:E${last}`, F = `F4:F${last}`, G = `G4:G${last}`;
  const head = (addr, text) => {
    const a = addr.split(":")[0];
    ws.mergeCells(addr);
    const c = ws.getCell(a);
    c.value = text; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(NAVY);
    c.alignment = { horizontal: "center", vertical: "middle" };
    const row = Number(a.slice(1));
    ws.getRow(row).height = 24;
    ["K", "L", "M"].forEach((col) => { ws.getCell(col + row).border = { left: LINE, right: LINE, top: LINE, bottom: { style: "medium", color: { argb: NAVY } } }; });
  };
  const line = (row, label, value, fmt, tint, say) => {
    const k = ws.getCell("K" + row), l = ws.getCell("L" + row), m = ws.getCell("M" + row);
    k.value = label; k.font = { bold: true, size: 10, color: { argb: INK } }; k.fill = fill(tint);
    m.value = say; m.font = { italic: true, size: 9, color: { argb: GREY } }; m.alignment = { vertical: "middle", indent: 1 }; m.border = box;
    k.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    if (value !== undefined && value !== null) l.value = value;
    if (fmt) l.numFmt = fmt;
    l.font = { color: { argb: INK } }; l.alignment = { horizontal: "right", vertical: "middle" };
    k.border = box; l.border = box;
    ws.getRow(row).height = 19.5;
  };
  head("K3:M3", "Clan Summary");
  line(4, "Members", { formula: `COUNTIF(${B},"<>(not read)")` }, "0", "FFDDEBF7", "People in this read.");
  line(5, "Total Points", { formula: `SUM(${E})` }, "#,##0", "FFDDEBF7", "Everyone's points added up.");
  line(6, "Average Points", { formula: `IFERROR(AVERAGE(${E}),"\u2013")` }, "#,##0", "FFDDEBF7", "Total points \u00f7 members.");
  line(7, "Total Change (returning)", { formula: `IF(COUNT(${G})=0,"\u2013",SUM(${G}))` }, "\\+#,##0;\\-#,##0;0", "FFE2EFDA", "Points gained since last read (old members only).");
  line(8, "Total % Change (returning)", { formula: `IF(OR(COUNT(${G})=0,SUM(${F})=0),"\u2013",SUM(${G})/SUM(${F}))` }, "\\+0.0%;\\-0.0%;0.0%", "FFE2EFDA", "That gain as a % of last read's total.");
  line(9, "Members Up", { formula: `IF(COUNT(${G})=0,"\u2013",COUNTIF(${G},">0"))` }, "0", "FFE2EFDA", "How many went up.");
  line(10, "Members Down", { formula: `IF(COUNT(${G})=0,"\u2013",COUNTIF(${G},"<0"))` }, "0", "FFFCE4D6", "How many went down.");
  line(11, "Top Gainer", { formula: `IF(COUNT(${G})=0,"\u2013",IF(MAX(${G})<=0,"Nobody",INDEX(${B},MATCH(MAX(${G}),${G},0))))` }, "@", "FFE2EFDA", "Biggest gain this read.");
  line(12, "Biggest Drop", { formula: `IF(COUNT(${G})=0,"\u2013",IF(MIN(${G})>=0,"Nobody",INDEX(${B},MATCH(MIN(${G}),${G},0))))` }, "@", "FFFCE4D6", "Biggest drop this read.");
  ws.getCell("K13").value = "Change values appear from the second week on. New members are left out of the change totals.";
  ws.getCell("K13").font = { italic: true, size: 9, color: { argb: GREY } }; ws.mergeCells("K13:M15"); ws.getCell("K13").alignment = { wrapText: true, vertical: "top" };
  ["L7", "L8"].forEach((a) => {
    const rr = a.slice(1);
    ws.addConditionalFormatting({ ref: a, rules: [
      { type: "expression", priority: 5, formulae: [`AND(ISNUMBER($L$${rr}),$L$${rr}>0)`], style: up },
      { type: "expression", priority: 6, formulae: [`AND(ISNUMBER($L$${rr}),$L$${rr}<0)`], style: down }
    ] });
  });
  // Top 10, Points history and Help (no AI: old numbers come from the earlier sheet)
  const R = Number.isInteger(p.reset) ? p.reset : 5, DN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][R], NR = R < 0; // NR: points never reset
  const H = mergeHist(prev, rows, R, p), N = H.dates.length, GRN = "FF006100", RED = "FF9C0006", SOFT = "FFF5F7FA", BLUE = "FFDDEBF7";
  const KEY = (parts) => ({ richText: parts.map(([text, c, b]) => ({ text, font: { size: 10, bold: !!b, color: { argb: c || INK } } })) });
  const WH = { bold: true, color: { argb: "FFFFFFFF" } };
  const medal = (c, i) => { const m = rankLook[i + 1]; if (m) { c.fill = fill(m[0]); c.font = { bold: true, color: { argb: m[1] } }; } };
  const nf = (n) => Number(n).toLocaleString("en-GB", { maximumFractionDigits: 0 });
  const top = wb.addWorksheet("Top 10", { views: [{ state: "frozen", ySplit: 3 }] });
  const hs = wb.addWorksheet("Points history", { views: [{ state: "frozen", ySplit: 3 }] }); // rows only: no frozen column line
  // Points history: one row per player, best first
  const LC = colL(4 + N), PC = colL(3 + N), HW = colL(Math.max(8, 4 + N));
  [6, 24, 13, 12].forEach((w, i) => { hs.getColumn(i + 1).width = w; });
  hs.mergeCells(`A1:${HW}1`); hs.mergeCells(`A2:${HW}2`);
  hs.getCell("A1").value = p.clan + " – Points history"; hs.getCell("A1").font = { bold: true, size: 16, color: { argb: NAVY } }; hs.getRow(1).height = 30;
  hs.getCell("A2").value = KEY([["• Sorted by " + (NR ? "points" : "this week") + ". Change = since the last read. Older reads on the right.\n"], ["• "], ["Green = went up", GRN, 1], ["   "], ["Red = went down", RED, 1], ["   "], ["Grey = left the clan (shown for 2 weeks)", GREY, 1], ["   – = not in that read.\n• The page reads this tab next time, so keep it."]]);
  hs.getCell("A2").alignment = { wrapText: true, vertical: "middle", indent: 1 }; hs.getCell("A2").fill = fill(BLUE); hs.getRow(2).height = 52;
  const navyHead = (c, t) => { c.value = t; c.font = WH; c.fill = fill(NAVY); c.alignment = { horizontal: "center", vertical: "middle" }; c.border = box; };
  ["#", "Player", NR ? "Points now" : "This week", "Change"].forEach((t, i) => navyHead(hs.getCell(3, i + 1), t));
  H.dates.forEach((d, i) => { hs.getColumn(5 + i).width = 12; const c = hs.getCell(3, 5 + i); navyHead(c, new Date(d)); c.numFmt = "d\\ mmm"; });
  hs.getRow(3).height = 24;
  { // Older months fold into a [+] group; the newest month stays open
    const mk = (d) => { const x = new Date(d); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, cur = mk(H.dates[N - 1]);
    let last = -1; H.dates.forEach((d, i) => { if (mk(d) < cur) last = i; });
    for (let i = 0; i <= last; i++) { const col = hs.getColumn(5 + i); col.outlineLevel = 1; col.hidden = true; }
    if (last >= 0) hs.getColumn(6 + last).collapsed = true;
  }
  let rank = 0;
  const RS = N > 1 && (weekStart(H.dates[N - 2], R) < weekStart(H.dates[N - 1], R) || !!(prev && prev.seasonReset)); // points started over since the last read
  H.list.forEach((e, i) => {
    const r = 4 + i, a = hs.getCell(r, 1), b = hs.getCell(r, 2), w = hs.getCell(r, 3), ch = hs.getCell(r, 4);
    if (e.here) a.value = ++rank;
    b.value = e.name;
    w.value = { formula: `IF(ISNUMBER(${LC}${r}),${LC}${r},"–")`, result: e.here ? e.vals[N - 1] : "–" };
    const pv = N > 1 ? e.vals[N - 2] : null;
    ch.value = RS ? { formula: `IF(ISNUMBER(${LC}${r}),${LC}${r},"–")`, result: e.here ? e.vals[N - 1] : "–" } : N > 1 ? { formula: `IF(AND(ISNUMBER(${LC}${r}),ISNUMBER(${PC}${r})),${LC}${r}-${PC}${r},IF(ISNUMBER(${LC}${r}),"new","–"))`, result: e.here ? (pv === null ? "new" : e.vals[N - 1] - pv) : "–" } : "–";
    w.numFmt = "#,##0"; ch.numFmt = "\\+#,##0;\\-#,##0;0";
    e.vals.forEach((v, k) => { const c = hs.getCell(r, 5 + k); c.value = v === null ? "–" : v; c.numFmt = "#,##0"; c.font = { color: { argb: v === null ? "FFBFBFBF" : GREY } }; });
    for (let c = 1; c <= 4 + N; c++) { const x = hs.getCell(r, c); x.border = box; x.alignment = { horizontal: c === 2 ? "left" : c === 1 ? "center" : "right", vertical: "middle", indent: c === 2 ? 1 : 0 }; if (i % 2) x.fill = fill(SOFT); }
    a.font = { bold: true, color: { argb: GREY } }; w.font = { bold: true, color: { argb: e.here ? INK : GREY } }; ch.font = { color: { argb: GREY } };
    b.font = e.here ? { bold: rank <= 3, color: { argb: INK } } : { italic: true, color: { argb: GREY } };
    if (e.here && rank <= 3) { medal(a, rank - 1); medal(b, rank - 1); }
    hs.getRow(r).height = 19.5;
  });
  const tr = 4 + H.list.length;
  hs.getCell(tr, 2).value = "Clan total";
  for (let c = 3; c <= 4 + N; c++) {
    const L = colL(c), x = hs.getCell(tr, c);
    if (c !== 4) x.value = { formula: `SUM(${L}4:${L}${tr - 1})` };
    else if (RS) x.value = { formula: `SUM(${LC}4:${LC}${tr - 1})` }; // new points week: points reset, so the total gain is this week's total
    else x.value = N > 1 ? { formula: `IF(COUNT(${PC}4:${PC}${tr - 1})=0,"–",SUMIFS(${LC}4:${LC}${tr - 1},${PC}4:${PC}${tr - 1},">=0")-SUMIFS(${PC}4:${PC}${tr - 1},${LC}4:${LC}${tr - 1},">=0"))` } : "–";
    x.numFmt = c === 4 ? "\\+#,##0;\\-#,##0;0" : "#,##0"; x.alignment = { horizontal: "right" };
  }
  for (let c = 1; c <= 4 + N; c++) { const x = hs.getCell(tr, c); x.font = { bold: true, color: { argb: NAVY } }; x.fill = fill("FFE8EDF5"); x.border = { left: LINE, right: LINE, bottom: LINE, top: { style: "medium", color: { argb: NAVY } } }; }
  // Clan season points and rank, one value per read (gradient colours; lower rank is better)
  [["Season points", H.season, ptsFmt(), ["FFFFF4D6", "FFFFD966", "FF63BE7B"], "FFF6B26B", "FFFFE599"], ["Clan rank", H.crank, "\\#0", ["FF63BE7B", "FFFFEB84", "FFF8696B"], "FF8E7CC3", "FFD9D2E9"]].forEach(([lab, vals, nf, cs, g1, g2], j) => {
    if (!vals.some((v) => v !== null)) return;
    const r = tr + 1 + j;
    hs.getCell(r, 2).value = lab;
    for (let c = 1; c <= 4 + N; c++) { const x = hs.getCell(r, c); x.border = box; x.alignment = { horizontal: c === 2 ? "left" : "right", vertical: "middle", indent: c === 2 ? 1 : 0 }; }
    for (let c = 1; c <= 2; c++) { const x = hs.getCell(r, c); x.font = { bold: true, color: { argb: INK } }; x.fill = { type: "gradient", gradient: "angle", degree: 0, stops: [{ position: 0, color: { argb: g1 } }, { position: 1, color: { argb: g2 } }] }; }
    vals.forEach((v, k) => { const x = hs.getCell(r, 5 + k); x.value = v === null ? "–" : v; x.numFmt = nf; x.font = { bold: true, color: { argb: v === null ? "FFBFBFBF" : INK } }; });
    const lv = vals[N - 1], pv = N > 1 ? vals[N - 2] : null;
    hs.getCell(r, 3).value = lv === null ? "–" : lv; hs.getCell(r, 3).numFmt = nf; hs.getCell(r, 3).font = { bold: true, color: { argb: INK } };
    const d = lv !== null && pv !== null ? (j ? pv - lv : lv - pv) : null, cd = hs.getCell(r, 4);
    cd.value = d === null ? "–" : d; cd.numFmt = "\\+#,##0;\\-#,##0;0"; cd.font = { bold: true, color: { argb: d > 0 ? GRN : d < 0 ? RED : GREY } };
    hs.addConditionalFormatting({ ref: `E${r}:${LC}${r}`, rules: [{ type: "colorScale", priority: 20 + j, cfvo: [{ type: "min" }, { type: "percentile", value: 50 }, { type: "max" }], color: cs.map((a) => ({ argb: a })) }] });
    hs.getRow(r).height = 21;
  });
  hs.addConditionalFormatting({ ref: `D4:D${tr}`, rules: [
    { type: "expression", priority: 7, formulae: ["AND(ISNUMBER(D4),D4>0)"], style: up },
    { type: "expression", priority: 8, formulae: ["AND(ISNUMBER(D4),D4<0)"], style: down }
  ] });

  // Top 10: this month (purple) then each week (green, newest first); past months one line each. Points that never reset: points now (green), then this month's gain (purple)
  const mon = (d) => { const x = new Date(d); return x.getUTCFullYear() * 12 + x.getUTCMonth(); };
  const weeks = [];
  H.dates.forEach((d, i) => { const w = weekStart(d, R); let o = weeks[weeks.length - 1]; if (!o || o.w !== w) { o = { w, cols: [] }; weeks.push(o); } o.cols.push(i); });
  const score = (e, o) => { for (let j = o.cols.length - 1; j >= 0; j--) if (e.vals[o.cols[j]] !== null) return e.vals[o.cols[j]]; return null; };
  const ranked = (get) => H.list.filter((e) => e.here).map((e) => [e.name, get(e)]).filter((x) => x[1] !== null).sort((a, b) => b[1] - a[1]);
  const gain = (e, m) => { let a = null, b = null; H.dates.forEach((d, i) => { const v = e.vals[i]; if (v === null || mon(d) > m) return; if (mon(d) === m) { if (a === null) a = v; b = v; } else a = v; }); return b === null ? null : b - a; }; // last read of the month minus the last one before it
  const monthOf = (m) => ranked((e) => { if (NR) return gain(e, m); let s = null; weeks.forEach((o) => { if (mon(o.w) === m) { const v = score(e, o); if (v !== null) s = (s || 0) + v; } }); return s; });
  const months = [...new Set(NR ? H.dates.map(mon) : weeks.map((o) => mon(o.w)))], curM = months[months.length - 1];
  const mName = (m) => new Date(Date.UTC(Math.floor(m / 12), m % 12, 1)).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const dS = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const thisMonth = monthOf(curM);
  const blocks = [["This month: " + mName(curM), thisMonth, "FF7030A0"]];
  if (NR) { blocks.unshift(["Points now", ranked((e) => e.vals[N - 1]), "FF2E7D4F"]); if (N < 2) blocks.pop(); } // one read has no gains yet
  else weeks.filter((o) => mon(o.w) === curM).reverse().forEach((o) => blocks.push(["Week " + dS(o.w) + " – " + dS(o.w + 6 * 864e5), ranked((e) => score(e, o)), "FF2E7D4F"]));
  const TW = colL(Math.max(4 * blocks.length - 1, 8));
  top.mergeCells(`A1:${TW}1`); top.mergeCells(`A2:${TW}2`);
  top.getCell("A1").value = p.clan + " – Top 10"; top.getCell("A1").font = { bold: true, size: 16, color: { argb: NAVY } }; top.getRow(1).height = 30;
  top.getCell("A2").value = NR ? KEY([["• "], ["Green", "FF2E7D4F", 1], [" = points right now.\n• "], ["Purple", "FF7030A0", 1], [" = points gained this month.\n• Gold, silver, bronze = top 3. Whole clan = everyone added up. Past months are one line each at the bottom."]]) : KEY([["• "], ["Purple", "FF7030A0", 1], [" = this month: every week score added up.\n• "], ["Green", "FF2E7D4F", 1], [" = each week, newest on the left. Week score = last read before " + DN + "'s reset.\n• Gold, silver, bronze = top 3. Whole clan = everyone added up. Past months are one line each at the bottom."]]);
  top.getCell("A2").alignment = { wrapText: true, vertical: "middle", indent: 1 }; top.getCell("A2").fill = fill(BLUE); top.getRow(2).height = 52;
  blocks.forEach(([t, list, col], b) => {
    const c0 = 1 + 4 * b;
    [5, 22, 13].forEach((w, i) => { top.getColumn(c0 + i).width = w; }); if (b) top.getColumn(c0 - 1).width = 3;
    top.mergeCells(4, c0, 4, c0 + 2);
    const h = top.getCell(4, c0); h.value = t; h.font = WH; h.fill = fill(col); h.alignment = { horizontal: "center", vertical: "middle" };
    ["#", "Player", "Points"].forEach((x, i) => { const c = top.getCell(5, c0 + i); c.value = x; c.font = { bold: true, color: { argb: col } }; c.border = box; c.alignment = { horizontal: i === 1 ? "left" : "center" }; });
    for (let i = 0; i < 10; i++) {
      const r = 6 + i, it = list[i], a = top.getCell(r, c0), n = top.getCell(r, c0 + 1), v = top.getCell(r, c0 + 2);
      [a, n, v].forEach((x) => { x.border = box; });
      if (!it) { [a, n, v].forEach((x) => { x.value = "\u2013"; x.font = { color: { argb: "FFBFBFBF" } }; x.alignment = { horizontal: x === n ? "left" : "center" }; }); continue; }
      a.value = i + 1; n.value = it[0]; v.value = it[1]; v.numFmt = "#,##0"; a.alignment = { horizontal: "center" };
      medal(a, i); medal(n, i);
    }
    const n = top.getCell(16, c0 + 1), v = top.getCell(16, c0 + 2);
    n.value = "Whole clan"; v.value = list.reduce((s, x) => s + x[1], 0); v.numFmt = "#,##0";
    [top.getCell(16, c0), n, v].forEach((x) => { x.font = { bold: true, color: { argb: col } }; x.border = { top: { style: "medium", color: { argb: col } }, bottom: LINE }; });
  });
  top.getRow(4).height = 22;
  const past = months.filter((m) => m !== curM).reverse();
  if (past.length) {
    top.getCell("A18").value = "Past months"; top.getCell("A18").font = { bold: true, size: 13, color: { argb: NAVY } };
    past.forEach((m, i) => {
      const L = monthOf(m), r = 19 + i, x = top.getCell(r, 1);
      top.mergeCells(r, 1, r, Math.max(4 * blocks.length - 1, 8));
      const pl = ["1st", "2nd", "3rd"].map((t, k) => (L[k] ? [[t + " ", "FF7F6000", 1], [L[k][0] + " " + nf(L[k][1]) + "   "]] : [])).flat();
      x.value = KEY([[mName(m) + "   ", NAVY, 1], ...pl, ["Whole clan " + nf(L.reduce((s, y) => s + y[1], 0)), GREY]]);
      if (i % 2) x.fill = fill(SOFT);
    });
  }

  // Help: one tab for words, tabs, maths and colours
  const hp = wb.addWorksheet("Help");
  [20, 62, 20].forEach((w, i) => { hp.getColumn(i + 1).width = w; });
  hp.getCell("A1").value = "Help"; hp.getCell("A1").font = { bold: true, size: 18, color: { argb: NAVY } }; hp.getRow(1).height = 30;
  hp.mergeCells("A2:C2");
  hp.getCell("A2").value = KEY([[NR ? "• Points never reset: they keep adding up.\n• Gold, silver, bronze = top 3. " : "• Points reset every " + DN + ", so each week starts from 0.\n• Gold, silver, bronze = top 3. "], ["Green = went up.", GRN, 1], [" "], ["Red = went down.", RED, 1], [" Grey = left the clan.\n• Made with Roblox Clan Tracker."]]);
  hp.getCell("A2").alignment = { wrapText: true, vertical: "middle", indent: 1 }; hp.getCell("A2").fill = fill(BLUE); hp.getRow(2).height = 52;
  let hr = 4;
  const sw = (v, bg, fg) => ({ v, bg, fg });
  const section = (title, col, heads, list) => {
    hp.getCell(hr, 1).value = title; hp.getCell(hr, 1).font = { bold: true, size: 14, color: { argb: NAVY } }; hp.getRow(hr).height = 24; hr++;
    heads.forEach((t, i) => { const c = hp.getCell(hr, i + 1); c.value = t; c.fill = fill(col); c.font = WH; c.border = box; c.alignment = { vertical: "middle", indent: 1 }; });
    hp.getRow(hr).height = 22; hr++;
    list.forEach((x) => {
      x.forEach((v, k) => {
        const c = hp.getCell(hr, k + 1);
        if (v && typeof v === "object") { c.value = v.v; c.fill = fill(v.bg); c.font = { bold: true, color: { argb: v.fg } }; c.alignment = { horizontal: k ? "center" : "left", vertical: "middle", indent: k ? 0 : 1 }; }
        else { c.value = v; c.font = k ? { color: { argb: INK } } : { bold: true, color: { argb: col } }; c.alignment = { wrapText: true, vertical: "middle", indent: 1 }; }
        c.border = box;
      });
      hp.getRow(hr).height = Math.max(22, 16 * Math.max(...x.map((v) => (typeof v === "string" ? v.split("\n").length : 1))) + 6); hr++;
    });
    hr++;
  };
  const ex = H.list.find((e) => e.here) || H.list[0], exNow = ex ? ex.vals[N - 1] : null, exPrev = ex && N > 1 ? ex.vals[N - 2] : null;
  const exMonth = ex && thisMonth.find((x) => x[0] === ex.name), here = H.list.filter((e) => e.here), tot = here.reduce((s, e) => s + e.vals[N - 1], 0);
  const dif = exNow !== null && exPrev !== null && exPrev !== undefined ? exNow - exPrev : null, sg = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + nf(Math.abs(n));
  const pct = dif !== null && exPrev ? (dif / exPrev) * 100 : null, upc = (n) => (n > 0 ? ["FFC6EFCE", GRN] : n < 0 ? ["FFFFC7CE", RED] : ["FFFFFFFF", INK]);
  const nm = ex ? ex.name : "Player";
  section("What the words mean", "FF5B4BA0", ["Word", "What it means"], [
    ["Change", "How many points since the last read."],
    NR ? null : ["Week score", "Your points at the last read before " + DN + "'s reset."],
    ["Month score", NR ? "Points gained in that month." : "All your week scores in that month added up."],
    ["Top 10", NR ? "The 10 best right now and this month (Top 10 tab)." : "The 10 best each week and each month (Top 10 tab)."],
    ["Clan total", "Everyone's points added up."]
  ].filter(Boolean));
  section("Your tabs", "FF2E7D4F", ["Tab", "What it is"], [
    ["Clan Members", "This read's list. Fix a wrong number here."],
    ["Top 10", "Best 10 " + (NR ? "right now" : "each week") + " and this month. Past months as one line."],
    ["Points history", "Every read side by side. Keep this tab: the page reads it next time."]
  ]);
  section("How the maths works", "FFC55A11", ["What", "Step by step (" + nm + ")", "Looks like"], [
    dif === null ? ["Change", "• Needs an earlier sheet to compare with.", sw("–", "FFFFFFFF", GREY)]
      : ["Change", "• " + nm + "'s points now: " + nf(exNow) + "\n• Take away last read: " + nf(exPrev) + "\n• = " + sg(dif), sw(sg(dif), ...upc(dif))],
    pct === null ? ["% Change", "• Needs an earlier sheet to compare with.", sw("–", "FFFFFFFF", GREY)]
      : ["% Change", "• Take the change: " + sg(dif) + "\n• Divide by last read: " + nf(exPrev) + "\n• = " + (pct >= 0 ? "+" : "−") + Math.abs(pct).toFixed(1) + "%", sw((pct >= 0 ? "+" : "−") + Math.abs(pct).toFixed(1) + "%", ...upc(pct))],
    NR ? null : ["Week score", "• Points reset every " + DN + "\n• Your last read before the reset is your week score", sw(nf(exNow || 0), "FFDDEBF7", NAVY)],
    ["Month score", (NR ? "• Points now, minus points at the end of last month\n• " : "• Add up all your week scores in the month\n• ") + nm + " this month: " + nf(exMonth ? exMonth[1] : 0), sw(nf(exMonth ? exMonth[1] : 0), "FFEDE4F5", "FF7030A0")],
    ["Clan total", "• Add up everyone's points: " + nf(tot), sw(nf(tot), "FFE8EDF5", NAVY)],
    ["Average", "• Clan total ÷ number of members\n• " + nf(tot) + " ÷ " + here.length + " = " + nf(here.length ? tot / here.length : 0), sw(nf(here.length ? tot / here.length : 0), "FFE8EDF5", NAVY)],
    ["Rank", "• Most points = 1st, next = 2nd, and so on", sw("1st " + nm, "FFFFF2CC", "FF7F6000")]
  ].filter(Boolean));
  section("Colours", NAVY, ["Colour", "What it means"], [
    [sw("Gold", "FFFFF2CC", "FF7F6000"), "1st place"], [sw("Silver", "FFEDEDED", "FF404040"), "2nd place"], [sw("Bronze", "FFFBE5D6", "FF843C0C"), "3rd place"],
    [sw("Green", "FFC6EFCE", GRN), "Went up"], [sw("Red", "FFFFC7CE", RED), "Went down"], [sw("Grey name", "FFFFFFFF", GREY), "Left the clan (kept so the history stays)"],
    [sw("–", "FFFFFFFF", "FFBFBFBF"), "Not in that read, or nothing to compare yet"]
  ]);
  return wb;
}

let prevMap = null, prevName = "";
function showPrev() {
  const box = $("previnfo");
  if (!prevMap) { box.className = ""; box.replaceChildren(); $("prevdrop").textContent = "Drop an earlier sheet (.xlsx) here, or tap to choose"; return; }
  box.className = "ok";
  const span = document.createElement("span"), full = prevMap.raw || prevMap.full || prevMap;
  const nm = prevName.replace(/\.xlsx$/i, ""), cut = nm.indexOf(" - ");
  const head = document.createElement("b"); head.textContent = "\u2713 Last sheet: " + (cut > 0 ? nm.slice(0, cut) : nm);
  const ul = document.createElement("ul"), li = (t, c) => { const e = document.createElement("li"); e.textContent = t; if (c) e.className = c; ul.append(e); return e; };
  if (cut > 0) li("Made " + nm.slice(cut + 3));
  let tot = 0, top = null; full.forEach((v, k) => { tot += v; if (!top || v > top[1]) top = [k, v]; });
  li(full.size + (full.size === 1 ? " member" : " members") + " \u00b7 " + tot.toLocaleString() + " points");
  if (top) li("Top: " + ((full.names && full.names.get(top[0])) || top[0]) + " " + top[1].toLocaleString());
  if (prevMap.from) {
    const w = li("\u26a0 You already made a sheet today", "warn"), sub = document.createElement("ul"), d = new Date(prevMap.from);
    for (const t of ["Changes count from the one before: " + d.getUTCDate() + " " + d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }), "That sheet had " + prevMap.size + (prevMap.size === 1 ? " member" : " members")]) { const e = document.createElement("li"); e.textContent = t; sub.append(e); }
    w.append(sub);
  }
  span.append(head, ul);
  const b = document.createElement("button");
  b.className = "tab"; b.textContent = "Remove";
  b.onclick = () => { prevMap = null; prevName = ""; try { localStorage.removeItem("fcd_prev"); } catch (e) {} showPrev(); if (pv) pvDraw(); };
  box.replaceChildren(span, b);
  $("prevdrop").textContent = "Tap to choose a different sheet";
}
$("prevdrop").onclick = () => $("prevfile").click();
$("prevdrop").ondragover = (e) => e.preventDefault();
$("prevdrop").ondrop = (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) $("prevfile").onchange({ target: { files: [f] } }); };
for (const id of ["drop", "prevdrop"]) {
  const el = $(id);
  el.setAttribute("role", "button"); el.tabIndex = 0;
  el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); } };
}
$("prevfile").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    await loadExcel();
    if (!window.ExcelJS) throw new Error("The spreadsheet part did not load. Refresh the page.");
    prevMap = await readPrevious(window.ExcelJS, await f.arrayBuffer());
    prevName = f.name; pendingPrev = null; prevOff = null;
    if (lsGet("fcd_keepprev") !== "0") try { lsSet("fcd_prev", JSON.stringify({ name: prevName, entries: [...(prevMap.raw || prevMap.full || prevMap)], hist: prevMap.hist })); } catch (e) {}
    showPrev();
    clog("Last sheet read: " + (prevMap.raw || prevMap).size + " members.");
    if (pv) pvDraw();
  } catch (err) {
    showPrev(); // the sheet you had before stays
    clog("Last sheet failed: " + err.message);
    setMsg(err instanceof Error && /made by this page|did not load/.test(err.message) ? err.message : "That file could not be read. Choose a sheet made by this page (.xlsx).", true);
  }
};
// A sheet you just made becomes the last sheet for the next run (saved now, used from the next list on, so this list's changes stay right).
let pendingPrev = null;
async function keepMade(buf, name) {
  try { await loadExcel(); const m = await readPrevious(window.ExcelJS, buf); pendingPrev = { m, name };
    if (lsGet("fcd_keepprev") !== "0") lsSet("fcd_prev", JSON.stringify({ name, entries: [...(m.raw || m.full || m)], hist: m.hist }));
    clog("Kept this sheet as your last sheet for next time (" + m.size + " members)."); } catch (e) { clog("Could not keep this sheet as the last one: " + (e && e.message)); }
}
// The read time or the reset day changed: pick what Change counts from again
const rebase = () => { if (prevMap) { prevMap = dayBase(prevMap.raw || prevMap.full || prevMap); showPrev(); } };
// Earlier sheet from a different clan (its file name starts with the clan): leave it out of this list so histories don't mix. It stays saved.
// Mostly the same players = the same clan, only its name was read differently or not at all: keep the history and the earlier name.
let prevOff = null;
function clanCheck(p, rows) {
  if (!prevMap && prevOff) { prevMap = dayBase(prevOff.m.raw || prevOff.m); prevName = prevOff.name; showPrev(); }
  prevOff = null;
  if (!prevMap || !p || !p.clan) return; const nm = prevName.replace(/\.xlsx$/i, ""), cut = nm.indexOf(" - "); if (cut < 1) return;
  const was = nm.slice(0, cut).trim(), now = String(p.clan).trim(); if (nm.toLowerCase().startsWith(now.toLowerCase() + " - ")) return;
  const full = prevMap.raw || prevMap.full || prevMap, same = rows.filter((r) => full.has(String(r.name).trim().toLowerCase())).length;
  if (same * 2 >= Math.min(rows.length, full.size)) {
    if (was !== "Clan" && !clean($("clanbox").value, 40)) p.clan = was;
    clog("Mostly the same players as your last sheet (" + was + "), so it counts as the same clan."); return;
  }
  prevOff = { m: prevMap, name: prevName, was }; prevMap = null; prevName = ""; showPrev();
  clog("Your last sheet is for " + was + ", not " + now + ": left out of this list, still saved.");
}
// The line above the list that says so, with a button to use it after all
function offNote() {
  const d = document.createElement("div"), b = document.createElement("button"); d.className = "pvd offnote";
  d.textContent = "Mostly different players from your last sheet (" + prevOff.was + "), so it's left out. It stays saved until you make this sheet.";
  b.type = "button"; b.className = "tab"; b.textContent = "Use it anyway";
  b.onclick = () => { prevMap = prevOff.m; prevName = prevOff.name; prevOff = null; showPrev(); pvDraw(); };
  d.appendChild(b); return d;
}
function adoptPending() { if (!pendingPrev) return; prevMap = pendingPrev.m; prevName = pendingPrev.name; pendingPrev = null; showPrev(); }
// Remember the last sheet on this device (names and points only), so it does not need picking again.
function fromSaved(d) {
  if (!d || !Array.isArray(d.entries) || !d.entries.every(e => typeof e[0] === "string" && typeof e[1] === "number")) return false;
  prevMap = new Map(d.entries); prevMap.hist = okHist(d.hist) ? d.hist : null; prevMap = dayBase(prevMap); prevName = String(d.name || "last sheet"); return true;
}
try { fromSaved(JSON.parse(localStorage.getItem("fcd_prev"))); } catch (e) {}
showPrev();
// The list you are checking, and the last sheet it is compared with, stay in this tab for a refresh. Gone when the tab closes.
function keepList() {
  if (!pv && running) return; // a new read is busy: keep the old list until it works
  try {
    if (!pv || lsGet("fcd_nosave") === "1") { sessionStorage.removeItem("fcd_list"); return; }
    sessionStorage.setItem("fcd_list", JSON.stringify({ rows: pv.rows, orig: pv.orig, p: pv.p, shown: pv.shown, at: readStamp, off: prevOff && prevOff.was, prev: prevMap && { name: prevName, entries: [...(prevMap.raw || prevMap.full || prevMap)], hist: prevMap.hist } }));
  } catch (e) {}
}
function backList() {
  let d = null; try { d = JSON.parse(sessionStorage.getItem("fcd_list")); } catch (e) {}
  const okRows = (a) => Array.isArray(a) && a.every((r) => r && typeof r === "object");
  if (!d || !okRows(d.rows) || !okRows(d.orig) || !d.p || typeof d.p.clan !== "string") return;
  const now = prevMap && { m: prevMap, name: prevName }; // what is saved now can already be this list's own sheet, so it waits for the next read
  readStamp = Number(d.at) || 0; prevMap = null; prevName = "";
  if (!fromSaved(d.prev) && d.off && now) prevOff = { ...now, was: String(d.off) }; else if (now && now.name !== prevName) pendingPrev = now;
  showPrev(); pv = { rows: d.rows, orig: d.orig, p: d.p, shown: d.shown }; pvDraw(); postThis();
  showTab("sheet"); setMsg("Your list is still here.");
}

// Saved history must have the right shape; a damaged copy is dropped, not used.
function okHist(h) {
  const num = (v) => typeof v === "number" && isFinite(v);
  return !!h && Array.isArray(h.dates) && h.dates.every(num) && Array.isArray(h.players) && h.players.every(p => Array.isArray(p) && typeof p[0] === "string" && p[1] && typeof p[1] === "object" && Array.isArray(p[1].vals) && p[1].vals.every(v => v === null || num(v)) && (p[1].start === undefined || (Array.isArray(p[1].start) && p[1].start.every(num))));
}
function toCsv(rows) {
  // A leading ' stops Excel treating a name like =SUM(...) as a formula.
  const esc = (v) => typeof v === "number" ? String(v) : '"' + String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const lines = ["Rank,Name,Role,Points"];
  rows.forEach(r => lines.push([r.rank, r.name, r.role, r.points].map(esc).join(",")));
  return lines.join("\n");
}

// Make one picture ready to send: at most 2000 px on the long side, saved as JPEG (much smaller than a PNG screenshot).
async function toPic(f) {
  try {
    const t0 = performance.now(), bmp = await createImageBitmap(f), bw = bmp.width, bh = bmp.height;
    const sc = Math.min(1, 2000 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const out = c.toDataURL("image/jpeg", 0.9).split(",")[1];
    try { clog("Photo: " + f.type + " " + Math.round(f.size / 1024) + " KB, " + bw + "x" + bh + " -> " + c.width + "x" + c.height + " JPEG " + Math.round(out.length * 0.75 / 1024) + " KB, " + Math.round(performance.now() - t0) + " ms"); } catch (e) {}
    return { type: "image/jpeg", data: out };
  } catch (e) { throw new Error('The picture "' + tidy(f.name, 40) + '" could not be opened. Tap Clear and add the others again.'); }
}
// Pictures made from each file are kept, so a file is only read once per run.
const picCache = new WeakMap();
// Developer mode: add ?dev to the address. Shows each still sent to the AI and the AI's raw reply.
const DEV = new URLSearchParams(location.search).has("dev");
function devPics(pics) {
  if (!DEV) return;
  let d = document.getElementById("devpics");
  if (!d) { d = document.createElement("details"); d.id = "devpics"; d.open = true; document.getElementById("logbox").after(d); }
  d.replaceChildren(Object.assign(document.createElement("summary"), { textContent: "Developer: " + pics.length + " stills sent" }));
  const cb = Object.assign(document.createElement("button"), { type: "button", textContent: "Copy bug report" });
  cb.onclick = () => bugCopy(cb, "Copy bug report"); d.appendChild(cb);
  pics.forEach((x, i) => { if (!x.type.startsWith("image/")) return; const im = new Image(); im.src = "data:" + x.type + ";base64," + x.data; im.alt = "Still " + (i + 1); im.className = "devpic"; d.appendChild(im); });
}
// Developer mode: a line at the top with this page's version, the live version, and a countdown to the next check (every 30 s, own site only).
if (DEV && location.protocol.startsWith("http")) {
  const bar = document.createElement("div"); bar.id = "devbar"; document.body.prepend(bar);
  const t0 = Date.now(); let fold = lsGet("fcd_devfold") === "1", next = 0, live = "?", lastAt = 0, ms = 0, fails = 0, checks = 0;
  const el = (t, c, tag) => Object.assign(document.createElement(tag || "span"), { textContent: t, className: c || "" });
  const ago = (s) => s < 60 ? s + " s ago" : s < 3600 ? Math.floor(s / 60) + " min ago" : Math.floor(s / 3600) + " h ago";
  const cell = (k, v) => { const d = el("", "dvc", "div"); d.append(el(k, "dvk"), el(v, "dvv")); return d; };
  const show = () => {
    const stale = live !== "?" && live !== BUILD, ok = live === BUILD;
    bar.className = (stale ? "dvnew" : ok ? "dvok" : "") + (fold ? " dvfold" : "");
    const head = el("", "dvh", "div"); head.tabIndex = 0; head.setAttribute("role", "button"); head.setAttribute("aria-expanded", fold ? "false" : "true"); const flip = () => { fold = !fold; lsSet("fcd_devfold", fold ? "1" : "0"); show(); }; head.onclick = flip; head.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    head.append(el("", "dvdot"), el(stale ? "New version ready" : ok ? "Up to date" : fails ? "Can't check right now" : "Checking\u2026", "dvs"), el("Developer " + BUILD, "dvm"));
    const kids = [head];
    if (stale) { const r = el("Refresh now", "", "button"); r.type = "button"; r.onclick = () => location.reload(); kids.push(el("This page " + BUILD + ", live " + live + ".", "dvm dvp"), r); }
    else {
      const sec = (s) => s < 60 ? s + " s" : Math.floor(s / 60) + " min";
      kids.push(el("Live " + (live === "?" ? "not recorded" : live) + "  \u00b7  Checked " + (lastAt ? sec(Math.round((Date.now() - lastAt) / 1000)) + " ago" : "not yet") + "  \u00b7  " + (ms ? ms + " ms" : "not recorded") + "  \u00b7  Open " + sec(Math.round((Date.now() - t0) / 1000)) + "  \u00b7  Next check " + next + " s", "dvp"));
    }
    bar.replaceChildren(...kids);
  };
  const look = async () => { const t = Date.now(); try { const r = await fetch("version.txt?t=" + t, { cache: "no-store", signal: AbortSignal.timeout(15000) }); const v = (await r.text()).trim(); if (r.ok && /^[\w.-]{1,40}$/.test(v)) { live = v; fails = 0; ms = Date.now() - t; lastAt = Date.now(); } else fails++; } catch (e) { fails++; } checks++; next = 30; show(); };
  setInterval(() => { if (--next <= 0) look(); else show(); }, 1000); look();
}
const devReply = (text) => { if (DEV) clog("Developer, raw AI reply:\n" + String(text).slice(0, 20000), true); };
let vidGap = 0;
async function collectPictures(images) {
  vidGap = 0; const pics = [], ft = Math.max(0, ...images.map((f) => Number(f.lastModified) || 0)); readStamp = ft > 0 && ft <= Date.now() ? ft : 0; rebase();
  for (const f of images) {
    if (!picCache.has(f)) picCache.set(f, f.type.startsWith("video/") ? await videoFrames(f) : [await toPic(f)]);
    const got = picCache.get(f); pics.push(...got); vidGap = Math.max(vidGap, got.gap || 0);
  }
  if (pics.length > 100) throw new Error("Too many pictures (" + pics.length + "). The most is 100. Use one video, or fewer screenshots.");
  try { const by = {}; pics.forEach((x) => { by[x.type] = by[x.type] || [0, 0]; by[x.type][0]++; by[x.type][1] += Math.round(x.data.length * 0.75 / 1024); }); clog("Ready to send: " + Object.keys(by).map((k) => by[k][0] + " x " + k + " (" + by[k][1] + " KB)").join(", ")); } catch (e) {}
  if (pics.reduce((t, x) => t + x.data.length, 0) > 18e6) throw new Error("These pictures are too big to send in one go. Use fewer pictures or a shorter video.");
  devPics(pics);
  return pics;
}

let aiWait = 180000, QUICK = false; // QUICK: the small first step asks Gemini for light thinking
const hdrs = (res) => { const o = []; try { res.headers.forEach((v, k) => { if (/^(content-length|content-encoding|retry-after|server-timing|x-envoy-upstream-service-time|request-id|x-request-id|x-ratelimit|anthropic-ratelimit)/i.test(k)) o.push(k + "=" + v); }); } catch (e) {} return o.length ? " [" + o.join(", ") + "]" : ""; };
function aiStats(d, secs) {
  const u = d.usageMetadata || d.usage || {}, nums = Object.keys(u).filter((k) => typeof u[k] === "number").map((k) => k + "=" + u[k]).join(" ");
  const c0 = (d.candidates || [])[0] || {}, ch0 = (d.choices || [])[0] || {};
  const out = (u.candidatesTokenCount || u.output_tokens || u.completion_tokens || 0) + (u.thoughtsTokenCount || 0);
  clog("AI says: model " + (d.modelVersion || d.model || "?") + ", finished: " + (c0.finishReason || d.stop_reason || ch0.finish_reason || "?") + ", tokens: " + (nums || "not reported") + (out ? ", about " + (out / Math.max(secs, 0.1)).toFixed(0) + " tokens a second" : "") + (d.promptFeedback && d.promptFeedback.blockReason ? ", BLOCKED: " + d.promptFeedback.blockReason : ""));
}
const GALT = ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite"]; const galt = (i) => GALT[i]; // 3.7 hung on free keys (18 Nov), so the backup is lite for every step
let gemSkip = 0, gemAt = 0; // backup model that last answered, remembered for 10 minutes
async function postJson(url, headers, body) {
  const payload = JSON.stringify(body), nap = (ms) => new Promise((r) => setTimeout(r, ms)), baseUrl = url;
  const LATE = "The AI took too long to answer. Try again, or use fewer pictures.", endBy = QUICK ? Date.now() + aiWait * 1.5 : Infinity; // the quick step has one deadline for all its tries together
  const off = Date.now() - gemAt < 6e5 && /generativelanguage/.test(url) && url.includes("/" + PROVIDERS.gemini.model + ":") ? (QUICK ? gemSkip : Math.min(gemSkip, 1)) : 0;
  if (off) { url = baseUrl.replace(PROVIDERS.gemini.model, GALT[off - 1]); setMsg("Gemini is busy. Using a backup model (" + GALT[off - 1] + ")."); clog("Starting on " + GALT[off - 1] + " because " + PROVIDERS.gemini.model + " was busy a minute ago."); }
  for (let attempt = 1; ; attempt++) { // up to 3 tries when the AI is busy or the connection drops
  let res;
  const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(1) + "s";
  const gAlt = galt(attempt - 1 + off) || (off && !QUICK ? (attempt % 2 ? PROVIDERS.gemini.model : GALT[0]) : undefined), gSwap = !!gAlt && /generativelanguage/.test(baseUrl) && baseUrl.includes("/" + PROVIDERS.gemini.model + ":") && attempt < 3;
  clog("Request: POST " + url.replace(/^https:\/\//, "").replace(/\?.*$/, "") + ", " + Math.round(payload.length / 1024) + " KB" + (body.generationConfig ? ", settings " + JSON.stringify(body.generationConfig) : "") + (body.max_tokens ? ", max_tokens " + body.max_tokens : "") + ", online " + navigator.onLine + ", gives up after " + Math.round(aiWait / 1000) + "s");
  const beat = setInterval(() => clog("Still waiting for the AI (" + sec() + ")"), 10000);
  if (attempt > 1 && endBy - Date.now() < 1000) throw new Error(LATE);
  try { res = await fetch(url, { method: "POST", headers, body: payload, signal: AbortSignal.timeout(Math.min(gSwap ? 75000 : aiWait, aiWait, Math.max(endBy - Date.now(), 1))) }); clearInterval(beat); clog("AI answered after " + sec() + ": HTTP " + res.status + " " + res.statusText + hdrs(res)); }
  catch (e) { clearInterval(beat); clog("Request failed after " + sec() + ": " + (e && e.name) + ": " + (e && e.message) + ", online " + navigator.onLine);
    if (e && e.name === "TimeoutError" && gSwap) { setMsg("Gemini is slow. Switching to a backup model (" + gAlt + ")."); clog("Too slow. Switching to " + gAlt + " for the next try (try " + (attempt + 1) + " of 3)."); url = baseUrl.replace(PROVIDERS.gemini.model, gAlt); continue; }
    if (!(e && e.name === "TimeoutError") && attempt < 3 && Date.now() + attempt * 3000 < endBy) { clog("Trying again in " + attempt * 3 + "s (try " + (attempt + 1) + " of 3)."); await nap(attempt * 3000); continue; }
    throw new Error(e && e.name === "TimeoutError" ? LATE : "Couldn't reach the AI. Check your internet and try again."); }
  if (!res.ok) {
    let raw = "", detail = "";
    try { raw = await res.text(); } catch (e) {}
    try { detail = JSON.parse(raw).error.message || ""; } catch (e) {}
    clog("AI error " + res.status + ": " + detail + "\nFull error reply: " + raw.slice(0, 1500));
    const daily = res.status === 429 && /PerDay|per day/i.test(raw), alt = galt(attempt - 1 + off) || (off && !QUICK ? (attempt % 2 ? PROVIDERS.gemini.model : GALT[0]) : undefined);
    const canSwap = !!alt && /generativelanguage/.test(baseUrl) && baseUrl.includes("/" + PROVIDERS.gemini.model + ":");
    if (([500, 502, 503, 504].includes(res.status) || (daily && canSwap) || (res.status === 404 && url !== baseUrl)) && attempt < 3) {
      clog((daily ? "Today's free limit for this model is used up (HTTP 429)." : "The AI is busy or the backup model is gone (HTTP " + res.status + ").") + " Trying again" + (daily ? "" : " in " + attempt * 4 + "s") + " (try " + (attempt + 1) + " of 3).");
      if (canSwap) { url = baseUrl.replace(PROVIDERS.gemini.model, alt); setMsg("Gemini is busy. Switching to a backup model (" + alt + ")."); clog("Switching to " + alt + " for the next try."); }
      await nap(daily ? 500 : attempt * 4000); continue; }
    if (daily) { const w = (raw.match(/retry in ([0-9hms]+)/i) || [])[1]; throw new Error("Google's free plan limit for today is used up (about 20 reads a day for each model)." + (w ? " It resets in about " + w + "." : "") + " Try again later, use a different model in Settings, or use a paid key."); }
    if (/credit|quota|billing/i.test(detail)) throw new Error("Your AI account is out of credit or over its limit.");
    if (res.status === 401 || res.status === 403 || /api key/i.test(detail)) throw new Error("The AI doesn't accept that key. Check it and paste it again.");
    if (res.status === 429) throw new Error("Too many requests right now. Wait a minute and try again.");
    if (res.status === 404) throw new Error("The AI model is gone or not open to your key. Change it in Settings under AI model (advanced).");
    if (res.status >= 500) throw new Error("The AI is busy or down. Try again in a few minutes.");
    if (res.status === 400 || res.status === 413) throw new Error("The AI turned the pictures down (" + res.status + "). They may be too big or too many. Try fewer pictures.");
    throw new Error("The AI said no (" + res.status + "). Check the key.");
  }
  let d = null;
  try { d = await res.json(); } catch (e) { clog("Reply was not readable JSON: " + (e && e.message)); }
  if (!d || typeof d !== "object") throw new Error("The AI sent back something unreadable. Try again.");
  clog("AI reply fully read after " + sec() + ".");
  if (/generativelanguage/.test(url)) { if (url === baseUrl) gemAt = 0; else { gemSkip = GALT.findIndex((m) => url.includes("/" + m + ":")) + 1; gemAt = Date.now(); } }
  try { aiStats(d, (Date.now() - t0) / 1000); } catch (e) {}
  return d;
  }
}

const ASKERS = {
  anthropic: async (key, model, pics) => {
    const content = pics.map(p => ({ type: "image", source: { type: "base64", media_type: p.type, data: p.data } }));
    content.push({ type: "text", text: PROMPT });
    const d = await postJson("https://api.anthropic.com/v1/messages", {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    }, { model, max_tokens: 16000, messages: [{ role: "user", content }] });
    return (d.content || []).filter(b => b && b.type === "text").map(b => b.text).join("\n");
  },
  gemini: async (key, model, pics) => {
    const parts = pics.map(p => ({ inline_data: { mime_type: p.type, data: p.data } }));
    parts.push({ text: PROMPT });
    const d = await postJson("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      { "content-type": "application/json", "x-goog-api-key": key }, { contents: [{ parts }], generationConfig: { thinkingConfig: { thinkingLevel: "low" } } });
    const first = (d.candidates || [])[0];
    return ((first && first.content && first.content.parts) || []).map(p => p.text || "").join("\n");
  }
};

async function readScreenshots(key, images) {
  const id = provider(), model = modelFor(id);
  clog("Using " + PROVIDERS[id].name + " (" + model + ").");
  const text = await ASKERS[id](key, model, await collectPictures(images));
  devReply(text);
  return text;
}

// The AI reads the game, clan and layout from your first picture.
const nameOf = (p) => { const d = new Date(); return p.clan + " - " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + " " + (d.getHours() % 12 || 12) + "." + String(d.getMinutes()).padStart(2, "0") + (d.getHours() < 12 ? "am" : "pm"); };
const clean = (t, n) => (typeof t === "string" ? t : "").replace(/[\r\n"\\<>\/:*?|]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const SETUP_PROMPT = `These images show the member list of a Roblox game clan screen.
Work out how the list is laid out. Do not copy the whole list. If several images are given, use the one that shows the member list best.
Answer with ONLY one JSON object, no other text:
{"clan_name": "name of the clan if it is clearly visible, otherwise empty", "game_name": "name of the Roblox game, read from the screen or recognised from how the screen looks, otherwise empty", "ranks_shown": true or false (is a rank number like #1 shown beside each member?), "extra_column": "the heading or label of any column besides rank, username, role and points (the heading of the points column itself, like THIS WEEK, is not extra), otherwise empty", "clan_points": "the clan's own season points total copied exactly as shown (e.g. 1.63M), otherwise empty", "clan_rank": "the clan's own rank number copied as shown, otherwise empty"}
Never guess the clan name or layout; use empty text if unsure.`;
function checkKey(key) { if (/[^\x21-\x7e]/.test(key)) throw new Error("That key has odd characters or spaces in it. Copy it again and paste it."); }
const todayText = () => readNow().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(/,/g, "");
function saveBlob(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
async function pickProfile(key) {
  checkKey(key);
  PROMPT = SETUP_PROMPT;
  const L = images.length, pick = [...new Set([images[0], images[L >> 1], images[L - 1]])];
  const all = await collectPictures(pick), pics = [...new Set([all[0], all[all.length >> 1], all[all.length - 1]])];
  // This step only finds the game and layout: 20 seconds at most, then carry on with the usual layout.
  let text = ""; const wait = aiWait; aiWait = Math.min(aiWait, 20000); QUICK = true;
  try { text = await ASKERS[provider()](key, modelFor(provider()), pics); }
  catch (e) { if (!/took too long|turned the pictures down/.test(e.message)) throw e; clog("Game not worked out in time. Carrying on with the usual layout."); }
  finally { aiWait = wait; QUICK = false; }
  let r = {};
  try { r = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) || {}; } catch (e) { clog("Layout not read; using the usual layout."); }
  const p = { clan: clean($("clanbox").value, 40) || clean(r.clan_name, 40) || "Clan", game: clean($("gamesel").value, 40) || clean($("gamebox").value, 40) || clean(r.game_name, 40) || lsGet("fcd_game") || "Game", ranks: r.ranks_shown !== false && r.ranks_shown !== "false", extra: $("gamesel").value === "Depth Incremental" ? "" : clean(r.extra_column, 30).replace(/^.*(week|point|score|total|today|daily).*$/i, ""), season: clean(r.clan_points, 20), crank: $("rankbox").value.replace(/\D/g, "").slice(0, 5) || clean(r.clan_rank, 10).replace(/^#/, "") };
  if (clean(r.game_name, 40)) lsSet("fcd_game", p.game);
  clog("Auto layout: " + nameOf(p) + ", ranks " + (p.ranks ? "shown" : "not shown") + ", extra column " + (p.extra || "none") + ".");
  return p;
}

$("testgo").onclick = async () => {
  const key = $("key").value.trim();
  running = true; refresh();
  setMsg("Test read: looking at the first file... about 20 seconds.");
  try {
    const p = await pickProfile(key);
    PROMPT = buildPrompt(p);
    const pics = await collectPictures([images[0]]); // a video: all its stills, or the scrolled rows are lost
    const text = await ASKERS[provider()](key, modelFor(provider()), pics);
    devReply(text);
    const rows = parseRows(text);
    if (!rows.length) throw new Error("Test read: no member rows found. The picture may not show the member list.");
    const bad = rows.filter(r => r.name === "?" || parsePoints(r.points) === null).length;
    if (p.ranks === false) rows.forEach((r, i) => { r.rank = i + 1; });
    const shown = (text.match(/"members_on_screen"\s*:\s*(\d+)/) || [])[1];
    newList(rows, p, shown);
    setMsg("Test OK: " + rows.length + " rows from the first file. Nothing was downloaded.");
  } catch (err) { clog("Test stopped: " + err.message); setMsg(plain(err), true); }
  finally { running = false; refresh(); }
};

// Excel-looking grid used by both previews (all text goes in with textContent or input values)
function xlTable(o) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const L = (i) => String.fromCharCode(65 + i);
  const frame = el("div", "xl"), bar = el("div", "xlbar");
  bar.appendChild(el("b", "", o.file)); bar.appendChild(el("span", "", "Preview")); frame.appendChild(bar);
  const fx = el("div", "xlfx"), nm = el("span", "xlnm", "A1"), fv = el("span", "xlfv", "");
  fx.appendChild(nm); fx.appendChild(el("i", "", "fx")); fx.appendChild(fv); frame.appendChild(fx);
  const wrap = el("div", "xlg"), tb = el("table"), hl = el("tr");
  hl.appendChild(el("th", "xlc", ""));
  o.header.forEach((h, i) => hl.appendChild(el("th", "xlc", L(i))));
  hl.appendChild(el("th", "xlc", "")); tb.appendChild(hl);
  let rn = 1;
  o.titles.forEach((t, k) => { const tr = el("tr"); tr.appendChild(el("td", "xlr", String(rn++))); const td = el("td", k === 0 ? "xlt1" : "xlt2", t); td.colSpan = o.header.length + 1; tr.appendChild(td); tb.appendChild(tr); });
  const hr = el("tr"); hr.appendChild(el("td", "xlr", String(rn++)));
  o.header.forEach(h => { const [a, b] = h.split(" ("), td = el("td", "xlh", a); if (b) td.appendChild(el("span", "xlw", " (" + b)); hr.appendChild(td); }); hr.appendChild(el("td", "xlh", "")); tb.appendChild(hr);
  o.rows.forEach((r) => {
    const tr = el("tr", r.bad ? "bad" : ""), row = rn++;
    tr.appendChild(el("td", "xlr", String(row)));
    r.cells.forEach((c, i) => {
      const td = el("td", c.cls || "");
      if (c.edit) {
        const inp = el("input");
        inp.value = c.edit.value; inp.style.setProperty("--w", c.edit.w); inp.setAttribute("aria-label", c.edit.label);
        const show = () => { nm.textContent = L(i) + row; fv.textContent = inp.value; };
        inp.onfocus = () => { td.classList.add("sel"); show(); };
        inp.onblur = () => td.classList.remove("sel");
        inp.oninput = () => { c.edit.input(inp.value); show(); };
        inp.onchange = () => o.redraw();
        td.appendChild(inp);
      } else td.textContent = c.t;
      tr.appendChild(td);
    });
    const x = el("td", "xlx"), b = el("button", "pvx", "×");
    b.type = "button"; b.setAttribute("aria-label", r.delLabel); b.onclick = r.del; x.appendChild(b); tr.appendChild(x); tb.appendChild(tr);
  });
  wrap.appendChild(tb); frame.appendChild(wrap);
  const tabs = el("div", "xltabs"); o.tabs.forEach((t, i) => tabs.appendChild(el("div", i === 0 ? "on" : "", t))); frame.appendChild(tabs);
  return frame;
}
// ---- Preview: check and fix the list before the sheet is made ----
let pv = null;
// A read worked: check it against the last sheet, then show it
function newList(rows, p, shown) {
  adoptPending(); clanCheck(p, rows);
  pv = { rows: rows.map((r) => ({ ...r })), orig: rows.map((r) => ({ ...r })), p, shown };
  pvDraw(); postThis();
}
const postThis = () => { document.querySelector("input[name=dcsrc][value=sheet]").checked = true; dcShow(); }; // the Discord tab posts this list
const pvBad = (r) => r.unsure || /\?/.test(String(r.name)) || !String(r.name).trim() || parsePoints(r.points) === null;
// Player text goes to Discord as plain words: no fake links, no broken code blocks
const dcMd = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").replace(/`/g, "'").replace(/[\\*_~|>#\[\]()<:@-]/g, "\\$&");
const dcCode = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").replace(/`/g, "'");
// Discord shows <t:...> in each reader's own time zone.
const resetLine = () => { const d = new Date(), R = resetDay(), H = resetHour(); if (R < 0) return ""; d.setHours(H, 0, 0, 0); for (let i = 0; i < 8 && (d.getDay() !== R || d.getTime() <= Date.now()); i++) { d.setDate(d.getDate() + 1); d.setHours(H, 0, 0, 0); } const u = Math.floor(d.getTime() / 1000); return "\n-# Points reset <t:" + u + ":F> \u00b7 <t:" + u + ":R>"; };
const dcHead = (clan, game, date, n, tot) => "## " + dcMd(clan) + " \u00b7 " + dcMd(game) + "\n-# " + date + "\n**" + n + "** members \u00b7 **" + tot + "** points" + resetLine();
// Colour picks for the Discord box: "gained,lost,jump" as ANSI numbers, or nothing = plain bullets
const dcBreakdown = (sh, f) => {
  const it = sh.items, n = it.length, tot = it.reduce((a, x) => a + x.n, 0), sg = (d) => (d >= 0 ? "+" : "-") + f(Math.abs(d)), pc = (d, b) => (b ? " (" + (d > 0 ? "+" : "") + (d / b * 100).toFixed(1) + "%)" : "");
  const dt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  let t = "## " + dcMd(sh.clan) + " \u00b7 " + dcMd(sh.game) + "\n-# " + dcMd(sh.date) + " \u00b7 " + n + " members \u00b7 " + f(tot) + " points" + resetLine();
  const roles = {}; it.forEach((x) => { const k = x.role || "No role"; roles[k] = (roles[k] || 0) + 1; });
  t += "\n### Clan Members" + Object.entries(roles).sort((x, y) => x[1] - y[1]).map(([k, c]) => "\n- " + c + " " + dcMd(k) + (c > 1 ? (/(s|x|ch|sh)$/i.test(k) ? "es" : "s") : "")).join("") + "\n- Average: " + f(tot / Math.max(n, 1)) + " points";
  if (sh.any) {
    const ret = it.filter((x) => x.b !== null), fresh = it.filter((x) => x.b === null), d = ret.reduce((a, x) => a + x.n - x.b, 0), b0 = ret.reduce((a, x) => a + x.b, 0);
    const up = ret.filter((x) => x.n > x.b).sort((x, y) => (y.n - y.b) - (x.n - x.b)), dn = ret.filter((x) => x.n < x.b).sort((x, y) => (x.n - x.b) - (y.n - y.b)), same = ret.length - up.length - dn.length;
    const L = ["+ Whole clan: " + sg(d) + " points" + pc(d, b0)];
    up.slice(0, 10).forEach((x) => L.push("+ " + dcCode(x.name) + ": " + (x.b ? f(x.b) + " \u2192 " + f(x.n) + " (" + sg(x.n - x.b) + ")" : f(x.n) + " (was 0)")));
    if (up.length > 10) L.push("+ and " + (up.length - 10) + " more went up");
    dn.slice(0, 5).forEach((x) => L.push("- " + dcCode(x.name) + ": " + f(x.b) + " \u2192 " + f(x.n) + " (" + sg(x.n - x.b) + ")"));
    if (dn.length > 5) L.push("- and " + (dn.length - 5) + " more went down");
    fresh.slice(0, 10).forEach((x) => L.push("+ " + dcCode(x.name) + ": " + f(x.n) + " points (new)"));
    if (fresh.length > 10) L.push("+ and " + (fresh.length - 10) + " more new");
    if (same) L.push("  " + same + " stayed the same");
    t += "\n### What changed\n```diff\n" + L.join("\n") + "\n```";
  } else if (n) {
    const top = it.slice().sort((a, b) => b.n - a.n).slice(0, 3);
    t += "\n### What changed\n**" + (resetDay() < 0 ? "" : "New week: ") + f(tot) + " points so far**\n```diff\n" + top.map((x, i) => "+ " + (i + 1) + ". " + dcCode(x.name) + ": " + f(x.n)).join("\n") + "\n```";
  }
  const h = sh.hist;
  if (h && h.dates.length > 1) {
    const K = h.dates.length, totals = h.dates.map((_, k) => h.list.reduce((a, e) => a + (e.vals[k] || 0), 0));
    t += "\n### Points history\n> " + K + " runs saved, " + dt(h.dates[0]) + " to " + dt(h.dates[K - 1]) + "\n> Clan total: **" + f(totals[0]) + " \u2192 " + f(totals[K - 1]) + "** (" + sg(totals[K - 1] - totals[0]) + ")";
    const hi = totals.reduce((m, v, k) => (v > totals[m] ? k : m), 0); if (totals[hi] > Math.max(totals[0], totals[K - 1])) t += "\n> Highest total: **" + f(totals[hi]) + "** (" + dt(h.dates[hi]) + ")";
    const sx = sh.sx || {}; if (sx.season) t += "\n> Season: **" + sx.season + "**" + (sx.crank ? " \u00b7 Rank **#" + sx.crank + "**" : "");
    const rk = (sx.rkAll || []).map((v, k) => [v, k]).filter((x) => typeof x[0] === "number" && x[0] > 0).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0];
    if (rk) t += "\n> Best rank: **#" + rk[0] + "** (" + dt(h.dates[rk[1]]) + ")";
    const gain = (e) => { const v = e.vals.filter((x) => x !== null); return v.length > 1 ? v[v.length - 1] - v[0] : null; };
    const best = h.list.map((e) => [e.name, gain(e)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])[0];
    if (best) t += "\n> Biggest climber: **" + dcMd(best[0]) + "** " + sg(best[1]);
    const steady = K > 2 ? h.list.filter((e) => e.vals.every((x, k) => x !== null && (k === 0 || x > e.vals[k - 1]))).map((e) => e.name) : [];
    if (steady.length) t += "\n> Up every run: **" + steady.slice(0, 5).map(dcMd).join(", ") + "**" + (steady.length > 5 ? " and " + (steady.length - 5) + " more" : "");
    const left = h.list.filter((e) => e.vals[K - 1] === null && e.vals.some((x) => x !== null)).map((e) => e.name);
  }
  return t;
};
const HOOK_RE = /^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/;
let hookAdd = false, hookRen = false;
const hooksGet = () => { try { const a = JSON.parse(lsGet("fcd_hooks") || "[]"); return Array.isArray(a) ? a.filter((h) => h && typeof h.n === "string" && HOOK_RE.test(h.u)) : []; } catch (e) { return []; } };
const hooksSave = (a) => { try { if (a.length) lsSet("fcd_hooks", JSON.stringify(a)); else localStorage.removeItem("fcd_hooks"); } catch (e) {} };
function hookUpsert(u) { const a = hooksGet(); if (!a.some((h) => h.u === u)) { a.push({ n: ($("hookname").value.trim() || "Channel " + (a.length + 1)).slice(0, 30), u }); hooksSave(a); } $("hookname").value = ""; hookAdd = false; hookDraw(); }
function hookDraw() {
  const a = hooksGet(), p = $("hookpick"), cur = hookGet(); p.textContent = "";
  a.forEach((h, i) => { const o = document.createElement("option"); o.value = String(i); o.textContent = h.n; p.appendChild(o); });
  const o = document.createElement("option"); o.value = "add"; o.textContent = "+ Add channel"; p.appendChild(o);
  const idx = a.findIndex((h) => h.u === cur); p.value = (hookAdd || idx < 0) ? "add" : String(idx);
  const picked = a.length > 0 && p.value !== "add";
  p.style.display = a.length ? "" : "none"; $("hookname").style.display = !picked || hookRen ? "" : "none"; $("hookren").style.display = picked && !hookRen ? "" : "none"; if (picked) $("hookname").value = a[idx].n;
  $("hookforget").style.display = picked ? "" : "none"; $("hookbox").previousElementSibling.style.display = $("hookbox").style.display = $("hookkeep").parentNode.style.display = picked ? "none" : "";
  if (a.length) $("hookkeep").checked = true; $("hookkeepnote").style.display = !picked && $("hookkeep").checked ? "" : "none"; try { dcLabel(); } catch (e) {}
}
$("hookname").onchange = () => { const a = hooksGet(), i = a.findIndex((h) => h.u === hookGet()); if (!a.length || $("hookpick").value === "add" || i < 0) return; a[i].n = $("hookname").value.trim().slice(0, 30) || a[i].n; hooksSave(a); hookRen = false; hookDraw(); };
$("hookname").onblur = () => { if (hookRen) { hookRen = false; hookDraw(); } };
$("hookren").onclick = () => { hookRen = true; hookDraw(); $("hookname").focus(); $("hookname").select(); };
const setHook = (v) => { hookNow = v; try { if (v && $("hookkeep").checked) { lsSet("fcd_hook", v); hookUpsert(v); } else localStorage.removeItem("fcd_hook"); } catch (e) {} };
$("newseason").onchange = () => { try { if (typeof pv !== "undefined" && pv && pv.rows) pvDraw(); } catch (e) {} };
$("hookbox").onchange = () => { const v = $("hookbox").value.trim(); if (v && !HOOK_RE.test(v)) { $("hookchk").textContent = "That doesn't look like a Discord webhook link. Copy it again."; return; } setHook(v); $("hookchk").textContent = v ? "Ready." : "Removed."; renderSaved(); if (pv) pvDraw(); };
if (lsGet("fcd_pingmode") !== "role") { try { localStorage.removeItem("fcd_pingmode"); } catch (e) {} } $("dcping").value = lsGet("fcd_pingmode") === "role" ? "role" : ""; $("dcrole").value = lsGet("fcd_pingrole") || ""; $("dcrolename").value = lsGet("fcd_pingname") || "";
const dcPingName = () => { const t = clean($("dcrolename").value, 30); $("dcping").options[1].textContent = t ? "Ping " + t : "Ping a role (you choose which)"; };
$("dcrolename").oninput = () => { lsSet("fcd_pingname", clean($("dcrolename").value, 30)); dcPingName(); dcPrev(); }; dcPingName();
const dcPingShow = () => { const on = $("dcping").value === "role"; $("dcrole").style.display = on ? "" : "none"; $("dcrolehelp").style.display = on ? "" : "none"; $("dcrolename").style.display = on ? "" : "none"; $("dcrolelbl").style.display = on ? "" : "none"; };
dcPingShow();
$("dcping").onchange = () => { dcPingShow(); setTimeout(dcPrev); const v = $("dcping").value; if (v === "role") lsSet("fcd_pingmode", v); else try { localStorage.removeItem("fcd_pingmode"); } catch (e) {} };
$("dcrole").onchange = () => { const id = (($("dcrole").value.match(/\d{15,25}/) || [])[0]) || ""; $("dcrole").value = id; if (id) lsSet("fcd_pingrole", id); else try { localStorage.removeItem("fcd_pingrole"); } catch (e) {} };
$("hookxlsx").checked = lsGet("fcd_hookxlsx") === "1";
$("hookxlsx").onchange = () => { lsSet("fcd_hookxlsx", $("hookxlsx").checked ? "1" : "0"); renderSaved(); listPrev = null; fileShow(); };
$("hookkeep").onchange = () => { $("hookchk").textContent = cantKeep("hookkeep") ? NOTKEPT : ""; if (!$("hookkeep").checked) { try { localStorage.removeItem("fcd_hooks"); } catch (e) {} } setHook(HOOK_RE.test(hookGet()) ? hookGet() : ""); hookDraw(); renderSaved(); };
$("hookpick").onchange = () => { hookRen = false; const v = $("hookpick").value, a = hooksGet(); if (v === "add") { hookAdd = true; hookNow = ""; try { localStorage.removeItem("fcd_hook"); } catch (e) {} $("hookbox").value = ""; hookDraw(); $("hookname").focus(); } else { hookAdd = false; setHook(a[+v].u); $("hookbox").value = a[+v].u; hookDraw(); } $("hookchk").textContent = ""; renderSaved(); dcGate(); if (pv) pvDraw(); };
$("hookforget").onclick = () => { const u = hookGet(); hooksSave(hooksGet().filter((h) => h.u !== u)); setHook(""); $("hookbox").value = ""; $("hookchk").textContent = "Removed."; const a = hooksGet(); if (a.length) { setHook(a[0].u); $("hookbox").value = a[0].u; } hookDraw(); renderSaved(); dcGate(); if (pv) pvDraw(); };
let postBusy = false;
async function shareFiles(files) {
  const pics = files.filter((f) => f && /\.png$/i.test(f.name)).map((f) => new File([f.blob], f.name, { type: "image/png" }));
  if (!pics.length) return "No picture to share.";
  if (navigator.canShare && navigator.canShare({ files: pics })) {
    try { await navigator.share({ files: pics }); return "Shared."; } catch (e) { return e && e.name === "AbortError" ? "Not shared." : "Couldn't share. Try again."; }
  }
  const a = document.createElement("a"), u = URL.createObjectURL(pics[0]); a.href = u; a.download = pics[0].name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  return "Picture saved. Share it from your files.";
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
// A post is two messages: the top part (with the picture), then the breakdown, cut to what Discord allows
function postParts(t) {
  const i = t.indexOf("\n### "); let body = i > 0 ? t.slice(i + 1) : "";
  if (body.length > 1900) { body = body.slice(0, Math.max(body.lastIndexOf("\n", 1850), 0) || 1850); body += ((body.match(/```/g) || []).length % 2 ? "\n```" : "") + "\n-# (cut short, the rest is in the file)"; }
  return [(i > 0 ? t.slice(0, i) : t).slice(0, 1900), body];
}
async function dcPost(t, files) {
  if (postBusy) throw new Error("Already posting. Wait a moment.");
  postBusy = true;
  try {
    const [head, body] = postParts(t);
    let sent; try { sent = await hookSend(head, files); } catch (e) { if (!/429/.test(String(e && e.message))) throw e; clog("Discord: slowing us down. Trying again in 4 seconds."); await nap(4000); sent = await hookSend(head, files); }
    if (body) {
      try { await hookSend(body, undefined, true); } catch (e) {
        if (/429/.test(String(e && e.message))) { clog("Discord: slowing us down. Trying the breakdown again in 4 seconds."); await nap(4000); try { await hookSend(body, undefined, true); return sent; } catch (e2) { e = e2; } }
        throw new Error("The picture posted, but the breakdown did not. Wait a minute, then post again.");
      }
    }
    return sent;
  } finally { postBusy = false; }
}
async function hookPost(text, file, quiet) {
  if (postBusy) throw new Error("Already posting. Wait a moment.");
  postBusy = true; try { return await hookSend(text, file, quiet); } finally { postBusy = false; }
}
async function hookSend(text, file, quiet) {
  const url = hookGet(), pg = quiet ? "" : $("dcping").value, rid = (($("dcrole").value.match(/\d{15,25}/) || [])[0]), body = { content: (pg === "role" && rid ? "<@&" + rid + ">\n" : "") + text, allowed_mentions: { parse: [], roles: pg === "role" && rid ? [rid] : [] } };
  if (pg === "role" && !rid) throw new Error("Enter the role ID first (or pick Don't ping anyone).");
  if (!HOOK_RE.test(url)) throw new Error("Add your Discord link in Settings first.");
  const send = (body) => fetch(url + "?wait=true", { method: "POST", body, signal: AbortSignal.timeout(30000) }).catch((e) => { clog("Discord: could not reach it (" + (e && e.name) + ": " + (e && e.message) + ")."); throw e; });
  let res, fileSent = false;
  clog("Discord: sending a message" + (file ? " with " + [].concat(file).map((x) => x.name + " " + Math.round(x.blob.size / 1024) + " KB").join(", ") : " (no files)") + ".");
  if (file) { try { const f = new FormData(); f.append("payload_json", JSON.stringify(body)); [].concat(file).forEach((x, i) => f.append("files[" + i + "]", x.blob, x.name)); res = await send(f); fileSent = res.ok; } catch (e) { clog("Discord: the file could not go with the message (" + (e && e.name) + "). Trying the message alone."); if (e && e.name === "TimeoutError") throw new Error("Discord was slow. Check the channel before posting again."); } }
  if (!res || !res.ok) { try { res = await send(new Blob([JSON.stringify(body)], { type: "application/json" })); } catch (e) { throw new Error("Could not reach Discord. An ad blocker or privacy shield may be blocking it. Turn it off for this site, or try a Private window."); } }
  clog("Discord answered: HTTP " + res.status + (fileSent ? " (files went)" : " (message only)"));
  if (!res.ok) { try { clog("Discord said: " + (await res.clone().text()).slice(0, 150)); } catch (e) {} }
  if (!res.ok) throw new Error(res.status === 404 ? "Discord says that link is gone. Make a new one in Discord." : "Discord said no (" + res.status + ").");
  return fileSent;
}
// ---- Table picture for Discord: drawn on a canvas here, no AI, no package ----
function artShow() { setTimeout(() => { artSample(); listPrev = null; dcPrev(); }, 0); const d = lsGet("fcd_art"), t = $("artthumb"); $("artforget").style.display = d ? "" : "none"; if (!d) $("artmsg").textContent = "No picture saved."; t.style.display = d ? "" : "none"; if (d) t.src = d; if (d && !$("artmsg").textContent) $("artmsg").textContent = "Picture saved on this device."; }
var artUrl = "";
async function artSample() { try { const r = [["Ann", "Leader", "223.8K", "+6,590"], ["Bo", "Officer", "207K", "+1,440"], ["Cat", "Member", "93.4K", "+410"], ["Dee", "Member", "5.7K", "new"]].map((x, i) => ({ rk: i + 1, name: x[0], role: x[1], points: x[2], ch: [x[3], x[3] === "new" ? "#7cc4ff" : "#57d17a"] })); const p = await rowsPic(r, "Your clan", "Example · 4 members", "x.png"); if (artUrl) URL.revokeObjectURL(artUrl); artUrl = URL.createObjectURL(p.blob); $("artsample").src = artUrl; } catch (e) {} }
const artLoad = () => new Promise((ok) => { const d = lsGet("fcd_art"); if (!d) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });
$("artfile").onchange = () => {
  const f = $("artfile").files[0]; if (!f) return; const u = URL.createObjectURL(f), i = new Image();
  i.onload = () => { try {
    const w = Math.min(900, i.naturalWidth), c = document.createElement("canvas"); c.width = w; c.height = Math.max(1, Math.round(i.naturalHeight * w / i.naturalWidth));
    c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); lsSet("fcd_art", c.toDataURL("image/jpeg", 0.85)); clog("Header picture saved (" + c.width + "x" + c.height + ")."); $("artmsg").textContent = "\u2713 File selected: " + f.name + ". Saved on this device."; renderSaved();
  } catch (e) { clog("Header picture not saved: " + (e && e.name)); $("artmsg").textContent = "Too big to keep. Try a smaller picture."; } URL.revokeObjectURL(u); $("artfile").value = ""; };
  i.onerror = () => { $("artmsg").textContent = "That picture would not open."; URL.revokeObjectURL(u); };
  i.src = u;
};
$("artforget").onclick = () => { try { localStorage.removeItem("fcd_art"); } catch (e) {} $("artmsg").textContent = "Removed."; renderSaved(); artShow(); $("artmsg").textContent = "Removed."; };
// rows: {c: [cell, ...], b: bold, bg: colour}; a cell is text or [text, colour]
async function tablePic(title, sub, cols, rows) {
  const W = 830, RH = 50, HD = 46, PAD = 28, AH = 400, art = await artLoad(), cv = document.createElement("canvas");
  clog("Table picture: " + (art ? "with your header picture" : "no header picture saved") + ", " + rows.length + " rows.");
  let bg = [30, 31, 34], dw = 0, dh = 0;
  if (art) {
    try { const t = document.createElement("canvas"); t.width = t.height = 1; const tc = t.getContext("2d"); tc.drawImage(art, 2, 2, 1, 1, 0, 0, 1, 1); const d = tc.getImageData(0, 0, 1, 1).data; bg = [d[0], d[1], d[2]]; } catch (e) {}
    const sc = Math.min((W - 2 * PAD) / art.naturalWidth, AH / art.naturalHeight); dw = Math.round(art.naturalWidth * sc); dh = Math.round(art.naturalHeight * sc);
  }
  const mix = (k) => "rgb(" + bg.map((v) => Math.round(v * k)).join(",") + ")", lift = (k) => "rgb(" + bg.map((v) => Math.round(v + (255 - v) * k)).join(",") + ")";
  const [sub1, sub2] = String(sub).split("\n"), top = art ? dh + 36 : 20, tableY = top + 100 + (sub2 ? 34 : 0), TH = HD + rows.length * RH, H = tableY + TH + 64;
  cv.width = W; cv.height = H; const g = cv.getContext("2d");
  g.fillStyle = "rgb(" + bg.join(",") + ")"; g.fillRect(0, 0, W, H);
  if (art) g.drawImage(art, Math.round((W - dw) / 2), 20, dw, dh);
  const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", fit = (t, w) => { t = String(t); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; };
  g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.font = "bold 36px " + FONT; g.fillText(fit(title, W - 60), W / 2, top + 30);
  g.fillStyle = lift(0.7); g.font = "20px " + FONT; g.fillText(fit(sub1, W - 60), W / 2, top + 72); if (sub2) { g.fillStyle = "#ffffff"; g.font = "bold 22px " + FONT; g.fillText(fit(sub2, W - 60), W / 2, top + 106); }
  g.save(); g.beginPath(); const x0 = PAD, w0 = W - 2 * PAD, r0 = 18; g.moveTo(x0 + r0, tableY); g.arcTo(x0 + w0, tableY, x0 + w0, tableY + TH, r0); g.arcTo(x0 + w0, tableY + TH, x0, tableY + TH, r0); g.arcTo(x0, tableY + TH, x0, tableY, r0); g.arcTo(x0, tableY, x0 + w0, tableY, r0); g.closePath(); g.clip();
  g.fillStyle = mix(0.4); g.fillRect(x0, tableY, w0, HD);
  const xs = []; let x = x0 + 22; cols.forEach((c) => { xs.push(x); x += c.w; });
  g.textAlign = "left";
  const put = (t, i, yy, col, bold, size) => { const c = cols[i]; g.font = (bold ? "bold " : "") + (size || 24) + "px " + FONT; g.fillStyle = col; if (c.a === "r") { let z = size || 24; while (z > 14 && g.measureText(t).width > c.w - 12) { z--; g.font = (bold ? "bold " : "") + z + "px " + FONT; } } t = fit(t, c.w - 12); g.textAlign = c.a === "r" ? "right" : "left"; g.fillText(t, c.a === "r" ? xs[i] + c.w - 12 : xs[i], yy); g.textAlign = "left"; };
  cols.forEach((c, i) => put(c.h, i, tableY + HD / 2, lift(0.55), true, 18));
  rows.forEach((r, k) => { const y = tableY + HD + k * RH; g.fillStyle = r.bg || (k % 2 ? mix(0.58) : mix(0.46)); g.fillRect(x0, y, w0, RH);
    r.c.forEach((cell, i) => { const a = Array.isArray(cell) ? cell : [cell, "#ffffff"]; put(a[0], i, y + RH / 2, a[1], a[2] || r.b, 24); }); });
  g.restore(); g.textAlign = "center"; g.fillStyle = lift(0.45); g.font = "16px " + FONT; g.fillText("Made with Roblox Clan Tracker", W / 2, H - 28);
  return await new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("The picture could not be drawn."))), "image/png"));
}
const chCell = (n, b) => { const sg = (v) => (v > 0 ? "+" : "-") + Math.round(Math.abs(v)).toLocaleString("en-US"); if (typeof b !== "number") return ["new", "#7fc4ff"]; return n - b > 0 ? [sg(n - b), "#6dd47e"] : n - b < 0 ? [sg(n - b), "#ff7a7a"] : ["-", "#b9b3c4"]; };
const seasonLine = (p) => [p.season ? "Season " + p.season : "", p.crank ? "Rank #" + p.crank : ""].filter(Boolean).join(" · ").replace(/^./, (m) => "\n" + m);
const subLine = (date, n, tot, d, any) => date + " · " + n + " members · " + Math.round(tot).toLocaleString("en-US") + " points" + (any ? " · " + (d >= 0 ? "+" : "-") + Math.round(Math.abs(d)).toLocaleString("en-US") + " since last run" : "");
async function rowsPic(items, clan, sub, name) {
  const MAX = 60, medal = ["#f5c518", "#c9c9d3", "#cd8a3c"];
  const out = items.slice(0, MAX).map((r) => { const m = r.rk >= 1 && r.rk <= 3 ? r.rk - 1 : -1, c = m >= 0 ? medal[m] : "#ffffff";
    return { c: [["#" + r.rk, c, true], [r.name, c, true], [r.role || "", "rgba(255,255,255,0.78)"], [String(r.points), "#ffffff"], r.ch] }; });
  if (items.length > MAX) out.push({ c: ["", "+" + (items.length - MAX) + " more in the sheet", "", "", ""] });
  return { blob: await tablePic((clan || "Clan") + " – Member Points", sub, [{ h: "#", w: 70 }, { h: "Username", w: 270 }, { h: "Role", w: 160 }, { h: "Points", w: 130, a: "r" }, { h: "Change", w: 100, a: "r" }], out), name };
}
async function clanPic(rows) {
  const pm = seasonFix(fixNames(prevMap, pv.rows), pv.rows); let tot = 0, d = 0, any = false;
  const items = rows.map((r, i) => { const n = parsePoints(r.points), b = pm ? pm.get(String(r.name).trim().toLowerCase()) : undefined; if (n !== null) tot += n; if (pm && n !== null && typeof b === "number") { d += n - b; any = true; }
    return { rk: Number(String(r.rank).replace(/\D/g, "")) || i + 1, name: String(r.name), role: r.role, points: r.points, ch: pm && n !== null ? chCell(n, b) : ["", "#b9b3c4"] }; });
  return rowsPic(items, pv.p.clan, subLine(todayText(), items.length, tot, d, any) + seasonLine(pv.p), nameOf(pv.p) + ".png");
}
// Read a sheet this page made (no AI): who is in it, their points, and the earlier points.
async function readSheet(buf) {
  if (buf && buf.byteLength > 5e6) throw new Error("That Excel file is too big to be one of ours.");
  await loadExcel(); if (!window.ExcelJS) throw new Error("The spreadsheet part did not load. Refresh the page.");
  const wb = new window.ExcelJS.Workbook(); zipCheck(buf); await wb.xlsx.load(buf);
  const ws = wb.getWorksheet("Clan Members") || wb.worksheets[0]; let head = 0;
  ws.eachRow((row, n) => { if (!head && String(row.getCell(2).value).trim() === "Username") head = n; });
  if (!head) throw new Error("That file is not a sheet made by this page.");
  const val = (c) => { let v = c.value; if (v && typeof v === "object" && "result" in v) v = v.result; return v; }, items = []; let any = false;
  for (let r = head + 1; r <= Math.min(ws.rowCount, 5000); r++) {
    const name = val(ws.getCell(r, 2)), n = val(ws.getCell(r, 5)), b = val(ws.getCell(r, 6)); if (!name || typeof n !== "number") continue;
    if (typeof b === "number") any = true;
    items.push({ rk: Number(val(ws.getCell(r, 1))) || items.length + 1, name: String(name), role: String(val(ws.getCell(r, 3)) || ""), points: String(val(ws.getCell(r, 4)) || n), n, b: typeof b === "number" ? b : null });
  }
  let hist = null; const sx = {}, hs = wb.getWorksheet("Points history");
  if (hs) { const dates = []; let c0 = 3; while (c0 < 8 && !(val(hs.getCell(3, c0)) instanceof Date)) c0++; for (let c = c0; c <= Math.min(hs.columnCount, 400); c++) { const v = val(hs.getCell(3, c)); if (v instanceof Date) dates.push(v); else break; }
    const nc = typeof val(hs.getCell(4, 1)) === "number" ? 2 : 1, step = nc === 2 ? 1 : 2; // new tab: #, Player, ..., dates; old tab: name rows two apart
    const list = []; for (let r = 4; r <= Math.min(hs.rowCount, 5000); r += step) { const nm = val(hs.getCell(r, nc)); if (/^(Season points|Clan rank)$/.test(String(nm))) { const raw = dates.map((_, k) => val(hs.getCell(r, c0 + k))), lv = raw.slice().reverse().find((x) => typeof x === "number"); if (/^Clan/.test(String(nm))) sx.rkAll = raw; if (lv !== undefined) (/S/.test(nm) ? (sx.season = Math.round(lv).toLocaleString("en-US")) : (sx.crank = String(lv))); continue; } if (!nm || nm === "Clan total") continue; list.push({ name: String(nm), vals: dates.map((_, k) => { const v = val(hs.getCell(r, c0 + k)); return typeof v === "number" ? v : null; }) }); }
    if (dates.length && list.length) hist = { dates, list }; }
  const t1 = String(val(ws.getCell(1, 1)) || ""), t2 = String(val(ws.getCell(2, 1)) || "");
  return { items, any, hist, sx, clan: t1.split(/\s[\u2013-]\s/)[0] || "Clan", game: clean($("gamebox").value, 40) || t2.split("\u00b7")[0].trim() || "Roblox", date: ((t2.match(/Recorded ([^\u00b7]+)/) || [])[1] || todayText()).trim() };
}
// Which of the chosen files go in the post: one Excel sheet, and as many pictures as Discord takes in one message (10 files, 25 MB).
function myFiles() {
  const all = [...$("shfile").files], xf = all.find((f) => /\.xlsx$/i.test(f.name)), isPic = (f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif)$/i.test(f.name), pics = [];
  let room = xf ? 9 : 10, size = xf ? xf.size : 0;
  all.forEach((f) => { if (isPic(f) && room > 0 && size + f.size <= 24e6) { pics.push(f); room--; size += f.size; } });
  return { all, xf, pics, left: all.filter((f) => f !== xf && !pics.includes(f)).map((f) => f.name) };
}
const dcPick = () => { const { all, xf, pics, left } = myFiles(); $("shsel").textContent = all.length ? (xf || pics.length ? "\u2713 " + [xf, ...pics].filter(Boolean).map((f) => f.name).join(", ") + ". " : "") + (left.length ? "Won't be posted: " + left.join(", ") + ". One post takes one Excel sheet and up to 10 pictures (25 MB)." : "") : "No files chosen."; $("shclear").style.display = all.length ? "" : "none"; fileShow(); };
$("shfile").onchange = dcPick; $("shclear").onclick = () => { $("shfile").value = ""; dcPick(); };
// Same points as last run (same screenshots twice)? Compare with the day before in Points history instead.
function sameDayFix(sh) {
  const h = sh.hist; if (!h || h.dates.length < 2 || sh.items.some((r) => r.b === null || r.b !== r.n)) return sh;
  const k = h.dates.length - 2, R = resetDay(); if (weekStart(h.dates[k], R) < weekStart(h.dates[k + 1], R)) return sh;
  const m = new Map(h.list.map((e) => [e.name.toLowerCase(), e.vals[k]]));
  clog("Same points as last run, so comparing with " + new Date(h.dates[k]).toUTCString().slice(0, 16) + ".");
  return { ...sh, any: true, items: sh.items.map((r) => { const v = m.get(r.name.toLowerCase()); return { ...r, b: typeof v === "number" ? v : null }; }) };
}
async function fileParts(xf, pics) {
  const files = []; let text = "Roblox Clan Tracker", clan = "";
  if (xf) {
    const sh0 = await readSheet(await xf.arrayBuffer()).catch(() => { throw new Error("That Excel file could not be read. Use a sheet this page made."); }), sh = sameDayFix(sh0), f = (n) => Math.round(n).toLocaleString("en-US"), tot = sh.items.reduce((t, r) => t + r.n, 0);
    text = dcBreakdown(sh, f); clan = sh.clan;
    if (!pics.length) files.push(await rowsPic(sh.items.map((r) => ({ ...r, ch: sh.any ? chCell(r.n, r.b === null ? undefined : r.b) : ["", "#b5bac1"] })), sh.clan, subLine(sh.date, sh.items.length, tot, sh.items.filter((r) => r.b !== null).reduce((t, r) => t + r.n - r.b, 0), sh.any) + seasonLine(sh.sx), sh.clan + ".png"));
  }
  pics.forEach((f) => files.push({ blob: f, name: f.name }));
  if (xf && $("hookxlsx").checked) files.push({ blob: xf, name: xf.name });
  return { text, files, clan };
}
let filePrev = null;
async function fileShow() {
  const { xf, pics } = myFiles();
  filePrev = null;
  if (xf || pics.length) try { filePrev = await fileParts(xf, pics); } catch (err) { filePrev = { text: plain(err), files: [] }; }
  dcPrev();
}
$("shpost").onclick = async () => {
  const { all, xf, pics, left } = myFiles(), say = (t) => { $("hookmsg").textContent = t; };
  if (!xf && !pics.length) { say(all.length ? "Those files are not an Excel sheet (.xlsx) or a picture, or they are too big." : "Pick an Excel sheet or a photo first."); return; }
  say("Posting...");
  try {
    const { text, files, clan } = await fileParts(xf, pics);
    if (xf) try { const gl = await window.fcdGoogleSync(clan, await xf.arrayBuffer(), xf.name); if (gl) { $("sheetlink").value = gl; $("sheetlink").oninput(); } } catch (e) { clog("Google sheet: " + why(e)); }
    const sent = await dcPost(withLink(text), files);
    say(files.length && !sent ? "Posted the message, but the files could not go." : "Posted." + (left.length ? " Not posted: " + left.join(", ") + "." : ""));
  } catch (err) { clog("Stopped: " + why(err)); say(plain(err)); }
};
const SHEET_RE = /^https:\/\/(docs\.google\.com\/spreadsheets\/|onedrive\.live\.com\/|1drv\.ms\/|[\w-]+\.sharepoint\.com\/)[\w\-.~/?#=&%+!$,;:]*$/;
// The sheet link goes in the first part of the message, which is never cut short.
function withLink(t, pv) { const l = linkLine(pv), i = t.indexOf("\n### "); return i > 0 ? t.slice(0, i) + l + t.slice(i) : t + l; }
function linkLine(pv) { const v = ($("sheetlink").value || "").trim(); return (SHEET_RE.test(v) ? "\n\ud83d\udcca [Full sheet](<" + v + ">)" : pv && !v && window.fcdGoogleToken && window.fcdGoogleToken() ? "\n\ud83d\udcca Full sheet (link made when you post)" : "") + ($("sitelink").checked ? "\nMade with [Roblox Clan Tracker](<https://roblox-clan-tracker.pages.dev>)\n[Code on GitHub](<https://github.com/Ginger-Hermit/Fishing-cat-data>)" : ""); }
try { $("sitelink").checked = lsGet("fcd_sitelink") !== "0"; } catch (e) { $("sitelink").checked = true; }
$("sitelink").onchange = () => { try { lsSet("fcd_sitelink", $("sitelink").checked ? "1" : "0"); } catch (e) {} dcPrev(); };
// The post of your list, made when you open the preview (and again after a change)
let listPrev = null, listNo = 0;
async function listShow() {
  const no = ++listNo; let p;
  try { p = await listPost(); } catch (e) { clog("Preview: " + why(e)); p = pv && { text: hookText(false), files: [] }; }
  if (no === listNo && pv) { listPrev = p; dcPrev(); }
}
$("dcprev").ontoggle = () => { if ($("dcprev").open) { listPrev = null; dcPrev(); } };
function dcPrev() {
  const box = $("dcprevbox"), r = document.querySelector("input[name=dcsrc]:checked"), v = r ? r.value : "", mine = v === "sheet" && pv;
  const fp = v === "files" ? filePrev : mine ? listPrev : null;
  $("dcprev").style.display = mine || fp ? "" : "none"; box.replaceChildren();
  if (mine && !fp) { box.textContent = "Making the preview..."; if ($("dcprev").open) listShow(); }
  if (!fp) return;
  { const hd = document.createElement("div"), av = document.createElement("span"), nm = document.createElement("b"), tg = document.createElement("span"), tm = document.createElement("span");
    hd.className = "dchead"; av.className = "dcav"; av.textContent = "\ud83d\udc31"; nm.textContent = "Roblox Clan Tracker"; tg.className = "dctag"; tg.textContent = "APP"; tm.className = "dctime"; tm.textContent = "Today at " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    hd.append(av, nm, tg, tm); box.appendChild(hd); }
  const pics = () => fp.files.forEach((x) => {
    if (!/^image\//.test(x.blob.type) && !/\.png$/i.test(x.name)) { const d = document.createElement("div"); d.className = "dcsm"; d.textContent = "\ud83d\udcce " + x.name; box.appendChild(d); return; }
    const im = document.createElement("img"); im.src = URL.createObjectURL(x.blob); im.onload = () => URL.revokeObjectURL(im.src); im.alt = "Table picture"; im.className = "dcpic"; box.appendChild(im); });
  // Discord turns <t:...> into a date in each reader's own time zone; do the same here
  const when = (t) => t.replace(/<t:(\d+):([FR])>/g, (_, u, k) => { const d = new Date(u * 1000), h = Math.max(1, Math.round((d - Date.now()) / 36e5)), n = h < 24 ? h : Math.round(h / 24);
    return k === "F" ? d.toLocaleString([], { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }) : "in " + n + (h < 24 ? " hour" : " day") + (n > 1 ? "s" : ""); });
  const [head, body] = postParts(withLink(fp.text, true)), ping = $("dcping").value === "role" ? ["**@" + (clean($("dcrolename").value, 30) || "your role") + "**"] : [];
  let code = null, diff = false;
  for (const ln of [...ping, ...head.split("\n"), null, ...(body ? body.split("\n") : [])]) {
    if (ln === null) { pics(); continue; } // the picture sits under the top part
    if (ln.startsWith("```")) { if (code) code = null; else { code = document.createElement("pre"); diff = /diff/.test(ln); box.appendChild(code); } continue; }
    if (code) { const sp = document.createElement("span"); sp.textContent = ln + "\n"; if (diff) sp.className = ln[0] === "+" ? "dcup" : ln[0] === "-" ? "dcdown" : ""; code.appendChild(sp); continue; }
    const q = /^> ?/.test(ln), sm = /^-# /.test(ln), d = document.createElement("div"), h = /^#{1,3} /.test(ln), t = when(ln).replace(/^-# /, "").replace(/\[([^\]]+)\]\(<?[^)>]+>?\)/g, "$1").replace(/^> ?/, "").replace(/^#{1,3} /, "").replace(/^- /, "\u2022 ").replace(/\\(.)/g, "$1");
    d.className = h ? "dch" : q ? "dcq" : sm ? "dcsm" : ""; t.split("**").forEach((p, i) => { if (i % 2) { const b = document.createElement("b"); b.textContent = p; d.appendChild(b); } else d.appendChild(document.createTextNode(p)); });
    box.appendChild(d);
  }
}
$("sheetlink").value = lsGet("fcd_sheetlink") || ""; $("sheetlinkkeep").checked = !!lsGet("fcd_sheetlink");
const keepLink = () => { const v = $("sheetlink").value.trim(); try { if ($("sheetlinkkeep").checked && SHEET_RE.test(v)) lsSet("fcd_sheetlink", v); else localStorage.removeItem("fcd_sheetlink"); } catch (e) {} renderSaved(); };
$("sheetlink").oninput = () => { const v = $("sheetlink").value.trim(); $("sheetlinkchk").textContent = v && !SHEET_RE.test(v) ? "That isn't a Google Sheets or OneDrive link, so it won't be posted." : (window.fcdGoogleToken && window.fcdGoogleToken() ? "Leave empty and we make a Google Sheet for you when you post, and replace it with your newest sheet each time you post. Anything you type in it is overwritten. Anyone with the link can view it." : "Paste a Google Sheets or OneDrive link, or connect Google below and we make one for you."); keepLink(); dcPrev(); };
$("sheetlinkkeep").onchange = () => { const no = cantKeep("sheetlinkkeep"); keepLink(); if (no) $("sheetlinkchk").textContent = NOTKEPT; };
function dcLabel() { const c = hooksGet().find((h) => h.u === hookGet()); $("dcgo").textContent = c ? "Post to " + c.n : "Post"; }
const dcShow = () => {
  $("dcosheet").style.display = pv ? "" : "none";
  $("dcsubsheet").textContent = pv ? "Made this visit, " + pv.rows.filter((r) => String(r.name).trim()).length + " members" : "";
  let r = document.querySelector("input[name=dcsrc]:checked"); if (!r || (r.value === "sheet" && !pv)) { r = document.querySelector("input[name=dcsrc][value=" + (pv ? "sheet" : "files") + "]"); r.checked = true; }
  $("dcfiles").style.display = r.value === "files" ? "" : "none"; dcLabel(); dcPrev();
};
document.querySelectorAll("input[name=dcsrc]").forEach((r) => { r.onchange = dcShow; }); try { dcShow(); } catch (e) {}
// Post to Discord buttons open the Discord tab with this sheet picked.
function goDiscord(src) { const r = document.querySelector("input[name=dcsrc][value=" + src + "]"); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } showTab("discord"); window.scrollTo(0, 0); }
const dcGate = () => { const ok = HOOK_RE.test($("hookbox").value.trim()) || HOOK_RE.test(hookGet()); $("dcgo").setAttribute("aria-disabled", ok ? "false" : "true"); $("hooktest").style.display = ok ? "" : "none"; $("dchint").textContent = ok ? "" : "Paste your channel link first."; };
["input", "change"].forEach((e) => $("hookbox").addEventListener(e, dcGate)); $("hookforget").addEventListener("click", dcGate); $("hookkeep").addEventListener("change", dcGate); dcGate();
{ const o = lsGet("fcd_hook"); if (o && HOOK_RE.test(o) && !hooksGet().length) { $("hookkeep").checked = true; hookUpsert(o); } if (!hookGet() && hooksGet().length) { $("hookkeep").checked = true; setHook(hooksGet()[0].u); $("hookbox").value = hookGet(); } hookDraw(); dcGate(); }
$("dcgo").onclick = () => {
  if ($("dcgo").getAttribute("aria-disabled") === "true") { $("hookmsg").textContent = "Paste your channel link first."; return; }
  const v = document.querySelector("input[name=dcsrc]:checked").value, say = (t) => { $("hookmsg").textContent = t; };
  say("");
  if (v === "files") { $("shpost").click(); return; }
  if (!pv) { say("No clan sheet since the page loaded. Make one, or pick My own files above and choose your saved sheet."); return; }
  pvPost();
};
$("hooktest").onclick = async () => {
  const v = $("hookbox").value.trim(); if (HOOK_RE.test(v)) setHook(v); renderSaved();
  $("hookchk").textContent = "Sending...";
  try { await hookPost("Roblox Clan Tracker test: this link works."); $("hookchk").textContent = "Worked. Check Discord."; } catch (e) { $("hookchk").textContent = plain(e); }
};
function hookText(compact) {
  const pm = seasonFix(fixNames(prevMap, pv.rows), pv.rows), rows = pv.rows.filter((r) => String(r.name).trim()), f = (n) => Math.round(n).toLocaleString("en-US"), sg = (n) => (n > 0 ? "+" : n < 0 ? "-" : "") + f(Math.abs(n));
  const tot = rows.reduce((t, r) => t + (parsePoints(r.points) || 0), 0), up = [], dn = [], fresh = [], here = new Set();
  let same = 0, before = 0, change = 0;
  rows.forEach((r) => { const k = String(r.name).trim().toLowerCase(), n = parsePoints(r.points), b = pm ? pm.get(k) : undefined; here.add(k); if (n === null || !pm) return;
    if (typeof b !== "number") { fresh.push(r.name); return; }
    const d = n - b; before += b; change += d; if (d > 0) up.push([r.name, d, b]); else if (d < 0) dn.push([r.name, d, b]); else same++; });
  up.sort((x, y) => y[1] - x[1]); dn.sort((x, y) => x[1] - y[1]);
  const pc = (d, b) => (b ? " (" + (d > 0 ? "+" : "") + (d / b * 100).toFixed(1) + "%)" : "");
  let t = dcHead(pv.p.clan, pv.p.game, todayText(), rows.length, f(tot));
  if (pm && (up.length || dn.length || same)) {
    t += "\n**" + sg(change) + pc(change, before) + "** since last run (returning members)\nUp " + up.length + " \u00b7 Down " + dn.length + " \u00b7 Same " + same + " \u00b7 New " + fresh.length;
    if (up.length && !compact) t += "\n**Top gains**\n" + up.slice(0, 5).map((g, i) => (i + 1) + ". " + dcMd(g[0]) + " " + sg(g[1]) + pc(g[1], g[2])).join("\n");
    if (dn.length && !compact) t += "\nBiggest drops: " + dn.slice(0, 3).map((g) => dcMd(g[0]) + " " + sg(g[1])).join(", ");
    if (fresh.length) t += "\nNew: " + fresh.slice(0, 10).map(dcMd).join(", ") + (fresh.length > 10 ? " and " + (fresh.length - 10) + " more" : "");
    const left = [...pm.keys()].filter((k) => !here.has(k));
    if (left.length) t += "\nNot in this list: " + left.slice(0, 10).map(dcMd).join(", ") + (left.length > 10 ? " and " + (left.length - 10) + " more" : "");
  }
  return t.slice(0, 1900);
}
const listRows = () => pv.rows.filter((r) => String(r.name).trim() || String(r.points).trim());
// What a post of your list holds: the message, the table picture, and the sheet if you attach it. Post sends this and the preview shows it.
async function listPost() {
  const rows = listRows(), fname = nameOf(pv.p) + ".xlsx"; let buf = null, text = hookText(false), file = null;
  await loadExcel();
  if (window.ExcelJS) {
    buf = await sheetBuf(rows, pv.p);
    if ($("hookxlsx").checked) file = { blob: new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name: fname };
    try { text = dcBreakdown(await readSheet(buf), (n) => Math.round(n).toLocaleString("en-US")); } catch (e) { clog("Breakdown skipped: " + why(e)); }
  }
  const pic = await clanPic(rows).catch((e) => { clog("Table picture skipped: " + why(e)); return null; });
  return { buf, fname, text, files: [pic, file].filter(Boolean) };
}
async function pvPost() {
  if (!listRows().length) { setMsg("The list is empty. Add a row or tap Reset.", true); return; }
  try {
    setMsg("Posting to Discord...");
    const clan = pv.p.clan, { buf, fname, text, files } = await listPost();
    if (buf) { await keepMade(buf, fname); try { const gl = await window.fcdGoogleSync(clan, buf, fname); if (gl) { $("sheetlink").value = gl; $("sheetlink").oninput(); } } catch (e) { clog("Google sheet: " + why(e)); } }
    const sent = await dcPost(withLink(text), files);
    setMsg(sent ? "Posted to Discord." + (window.fcdGoogleToken() || SHEET_RE.test($("sheetlink").value.trim()) ? "" : " Want a sheet link in the next one? Tap Connect Google.") : "Posted to Discord. The sheet file could not go, so use Download sheet.");
  } catch (err) { clog("Stopped: " + why(err)); setMsg(plain(err), true); }
}
// Share: only the picture leaves this page, and only to the app you pick. Nothing goes to Google or Discord.
let shareBusy = false;
async function pvShare() {
  const rows = listRows();
  if (!rows.length) { setMsg("The list is empty. Add a row or tap Reset.", true); return; }
  if (shareBusy) return; shareBusy = true;
  try {
    setMsg("Making the picture...");
    setMsg(await shareFiles([await clanPic(rows)]));
    await loadExcel(); if (window.ExcelJS) await keepMade(await sheetBuf(rows, pv.p), nameOf(pv.p) + ".xlsx"); // the shared list is your last sheet next time
  } catch (err) { clog("Stopped: " + why(err)); setMsg(plain(err), true); } finally { shareBusy = false; }
}
const sheetBuf = (rows, p) => buildWorkbook(window.ExcelJS, rows, prevMap, Object.assign({}, p, { reset: resetDay() }), todayText()).xlsx.writeBuffer();
async function makeSheet(rows, p) {
  let blob, ext = ".xlsx";
  await loadExcel();
  if (window.ExcelJS) {
    const buf = await sheetBuf(rows, p);
    blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    await keepMade(buf, nameOf(p) + ".xlsx");
  } else {
    ext = ".csv";
    blob = new Blob([toCsv(rows)], { type: "text/csv" });
    clog("The spreadsheet part did not load, so a CSV was made instead.");
  }
  saveBlob(blob, nameOf(p) + ext);
}
async function pvDownload() {
  const rows = pv.rows.filter(r => String(r.name).trim() || String(r.points).trim()).map(r => { const n = Number(r.rank); return { ...r, rank: String(r.rank).trim() !== "" && Number.isFinite(n) ? n : r.rank }; });
  if (!rows.length) { setMsg("The list is empty. Add a row or tap Reset.", true); return; }
  try {
    await makeSheet(rows, pv.p);
    clog("Sheet downloaded from the checked list (" + rows.length + " rows).");
    markUsedVids();
    setMsg("Done: " + rows.length + " rows. Your sheet was downloaded.");
  } catch (err) { clog("Stopped: " + why(err)); setMsg(plain(err), true); }
}
function pvDraw() {
  listPrev = null;
  const box = $("preview");
  box.replaceChildren();
  box.style.display = pv ? "" : "none";
  if (pv) pvFill(box);
  keepList();
}
// A cell was fixed: update the numbers, colours and notes in place. Drawing everything again would swallow the tap that ended the edit.
function pvTouch() {
  const box = $("preview"), fresh = document.createElement("div"); pvFill(fresh);
  const a = box.querySelectorAll(".xl tr"), b = fresh.querySelectorAll(".xl tr"), n = box.querySelector(".pvn"), m = fresh.querySelector(".pvn");
  if (a.length !== b.length) { pvDraw(); return; }
  if (n.textContent !== m.textContent) n.replaceWith(m);
  b.forEach((tr, i) => { a[i].className = tr.className; [...tr.children].forEach((td, j) => {
    const was = a[i].children[j], x = was.querySelector("input"), sel = was.classList.contains("sel");
    was.className = td.className; was.classList.toggle("sel", sel);
    if (x) { const v = td.querySelector("input").value; if (x.value !== v) x.value = v; } else if (!was.firstElementChild && was.textContent !== td.textContent) was.textContent = td.textContent;
  }); });
  listPrev = null; keepList();
}
function pvFill(box) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const pm = seasonFix(fixNames(prevMap, pv.rows), pv.rows); // same name matching as the sheet, so the preview agrees with it
  const bad = pv.rows.filter(pvBad).length, off = pv.shown && Number(pv.shown) !== pv.rows.length;
  box.appendChild(el("div", "pvt", "Roblox clan preview"));
  const notes = box.appendChild(el("div", "pvn"));
  notes.appendChild(el("div", "pvd", pv.rows.length + " rows." + (bad ? " " + bad + (bad === 1 ? " needs" : " need") + " a look (orange)." : "") + (off ? " The screen says " + pv.shown + " members." : "") + " Tap a cell to fix it."));
  const here = new Set(pv.rows.map((r) => String(r.name).trim().toLowerCase())), gone = pm ? [...(pm.hist ? pm.hist.players.map(([k]) => k) : pm.keys())].filter((k) => !here.has(k)).length : 0;
  if (gone) notes.appendChild(el("div", "pvd", gone + (gone === 1 ? " earlier member is" : " earlier members are") + " not in this list (kept in the history)."));
  if (prevOff) notes.appendChild(offNote());
  const rows = pv.rows.map((r, i) => {
    const n = parsePoints(r.points), b = pm ? pm.get(String(r.name).trim().toLowerCase()) : undefined, has = typeof b === "number" && n !== null, d = has ? n - b : null;
    const cl = d === null ? "" : d > 0 ? "up" : d < 0 ? "dn" : "";
    const ed = (k, w, label) => ({ edit: { value: r[k] === undefined || r[k] === null ? "" : String(r[k]), w, label: label + ", row " + (i + 1), input: (v) => { r[k] = v; if (k === "name") { r.unsure = false; r.typed = true; } } } });
    const role = String(r.role || "");
    return { bad: pvBad(r), delLabel: "Delete row " + (i + 1), del: () => { pv.rows.splice(i, 1); pvDraw(); }, cells: [
      Object.assign({ cls: "r" }, ed("rank", "36px", "Rank")), ed("name", "140px", "Username"),
      Object.assign({ cls: pv.p.extra ? "" : /owner/i.test(role) ? "own" : /coach/i.test(role) ? "coach" : "" }, ed("role", "84px", "Role")), Object.assign({ cls: "r" }, ed("points", "84px", "Points")),
      { t: n === null ? "" : String(n), cls: "r" }, { t: has ? String(b) : "", cls: "r" },
      { t: d === null ? "" : (d > 0 ? "+" : "") + d, cls: "r " + cl }, { t: d === null || !b ? "" : (d > 0 ? "+" : "") + (d / b * 100).toFixed(1) + "%", cls: "r " + cl },
      { t: d !== null ? (d > 0 ? "▲" : d < 0 ? "▼" : "–") : pm && n !== null ? "new" : "", cls: "r " + cl }] };
  });
  const top = box.appendChild(el("button", "", "Download sheet")); top.type = "button"; top.id = "pvgo2"; top.onclick = () => { listTap = true; return pvDownload(); };
  box.appendChild(el("div", "pvsay msg"));
  box.appendChild(xlTable({ file: nameOf(pv.p) + ".xlsx", titles: [pv.p.clan + " – Member Points", pv.p.game + "   ·   " + pv.rows.length + " members read"], header: ["Rank", "Username", pv.p.extra || "Role", "Points (as shown)", "Points (number)", "Previous Points", "Change", "% Change", "Trend"], rows, tabs: ["Clan Members", "Top 10", "Points history", "Help"], redraw: pvTouch }));
  const bt = el("div", "pvb"), mk = (id, text, fn) => { const b = el("button", "tab", text); b.type = "button"; if (id) b.id = id; b.onclick = () => { listTap = true; return fn(); }; bt.appendChild(b); return b; };
  const dl = mk("pvgo", "Download sheet", pvDownload); dl.classList.remove("tab");
  mk("pvadd", "Add row", () => { const last = Number(pv.rows.length ? pv.rows[pv.rows.length - 1].rank : 0); pv.rows.push({ rank: (Number.isFinite(last) ? last : pv.rows.length) + 1, name: "", role: "", points: "" }); pvDraw(); });
  const ask = el("div", "pvd"), inp = document.createElement("input"), sendBtn = el("button", "tab", "Send"); ask.style.display = "none"; sendBtn.type = "button";
  inp.type = "password"; inp.autocomplete = "off"; inp.placeholder = "Paste your Discord link"; inp.setAttribute("aria-label", "Discord link");
  sendBtn.onclick = () => { const v = inp.value.trim(); if (!HOOK_RE.test(v)) { setMsg("That doesn't look like a Discord webhook link. Copy it again.", true); return; } setHook(v); $("hookbox").value = v; pvPost(); };
  ask.append(inp, sendBtn, el("div", "", "Used for this visit only. Tick Remember my link in Settings to keep it."));
  mk("pvpost", "Post to Discord", () => goDiscord("sheet"));
  mk("pvshare", "Share", pvShare);
  mk("pvcopy", "Copy message", async () => { try { await navigator.clipboard.writeText(hookText() + linkLine()); setMsg("Message copied."); } catch (e) { setMsg("Couldn't copy. Select the message and copy it by hand.", true); } });
  mk("pvreset", "Reset", () => { pv.rows = pv.orig.map(r => ({ ...r })); pvDraw(); });
  box.appendChild(bt); box.appendChild(el("div", "pvsay msg")); box.appendChild(ask);
}
$("go").onclick = async () => {
  const key = $("key").value.trim(), oldAt = readStamp; held = pv;
  running = true; refresh();
  pv = null; pvDraw();
  clog("Run started with " + images.length + " file(s).");
  setMsg("Reading " + images.length + " screenshot(s)... this can take about 20-30 seconds.");
  prog.start("prog", ["Checking pictures", "Working out the game", "Waiting for the AI to read the list", "Getting your list ready"]);
  try {
    await collectPictures(images); // checks every file opens and the total is not too big, before any AI request
    prog.next();
    const p = await pickProfile(key);
    prog.next();
    PROMPT = buildPrompt(p);
    const text = await readScreenshots(key, images);
    prog.next();
    clog("AI replied (" + text.length + " characters).");
    const rows = parseRows(text);
    if (p.ranks === false) rows.forEach((r, i) => { r.rank = i + 1; });
    const shown = (text.match(/"members_on_screen"\s*:\s*(\d+)/) || [])[1];
    clog("Found " + rows.length + " unique row(s).");
    if (!rows.length) throw new Error("No member rows were found. The pictures may not show the member list.");
    newList(rows, p, shown);
    const bad = rows.filter(r => r.name === "?" || parsePoints(r.points) === null).length;
    let last = 0, order = false;
    for (const r of rows) { const n = Number(r.rank); if (!Number.isFinite(n) || n <= last) order = true; else last = n; }
    clog("Checks: " + bad + " unreadable row(s), ranks " + (order ? "out of order" : "in order") + ".");
    const countOff = shown && Number(shown) !== rows.length;
    if (countOff) clog("Count check: screen says " + shown + ", read " + rows.length + ".");
    if (rows.cut) clog("The AI reply was cut off or untidy; kept the complete rows.");
    prog.stop(true);
    setMsg("Check your Roblox clan preview below, then tap Download sheet." + (rows.cut ? " The AI's reply was cut short, so some members may be missing. Try fewer pictures." : "") + (countOff ? " The screen says " + shown + " members, but this list has " + rows.length + (rows.length > Number(shown) ? ". Someone may be in it twice: tap \u00d7 on the extra row." : ". Some may be missing: scroll slower and try again.") : "") + (bad ? " Check " + bad + " row(s) marked ?." : "") + (order ? " Some ranks look out of order, so check the list." : "") + (vidGap > 1.5 && !shown ? " Long video, so check nobody is missing. A recording of just the scroll works best." : ""));
  } catch (err) {
    clog("Stopped: " + why(err));
    prog.stop(false);
    const back = !pv && held; if (back) { readStamp = oldAt; rebase(); pv = held; pvDraw(); }
    setMsg(plain(err) + (back ? " Your earlier list is still below." : ""), true);
  } finally {
    running = false;
    refresh();
  }
};
$("keydet").open = !$("key").value.trim();
function keyOk() { const k = $("key").value.trim(), ok = KEY_LOOK[provider()].test(k); $("keyok").textContent = !k ? "" : ok ? "\u2713 ready" : "Looks wrong, check it"; $("keyok").className = "keyok" + (ok ? "" : " bad"); }
refresh(); // shows the key check and the hint under the button from the start
// Ask before opening any other website.
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.dataset.go) return;
  let u; try { u = new URL(a.href, location.href); } catch (x) { return; }
  if (!/^https?:$/.test(u.protocol) || u.host === location.host || u.host === REAL_HOST) return;
  e.preventDefault();
  askOpen(u);
});
function askOpen(u) {
  const d = document.createElement("dialog"); d.className = "askgo";
  const h = document.createElement("h3"); h.textContent = "Open " + u.host + "?";
  const p = document.createElement("p"); p.textContent = "It opens in a new tab. Nothing you typed here is sent.";
  const row = document.createElement("div"); row.className = "askrow";
  const no = document.createElement("button"); no.type = "button"; no.className = "askno"; no.textContent = "Stay";
  const yes = document.createElement("button"); yes.type = "button"; yes.className = "askyes"; yes.textContent = "Open";
  const close = () => { d.close(); d.remove(); };
  no.onclick = close;
  yes.onclick = () => { close(); window.open(u.href, "_blank", "noopener,noreferrer"); };
  d.addEventListener("click", (e) => { if (e.target === d) close(); });
  d.addEventListener("cancel", () => d.remove());
  row.append(no, yes); d.append(h, p, row); document.body.appendChild(d); d.showModal(); no.focus();
}

(function () { const b = document.getElementById("showlog"), l = document.getElementById("logbox"); if (!b || !l) return;
  b.checked = lsGet("fcd_showlog") === "1"; if (b.checked) l.hidden = false;
  b.onchange = () => { lsSet("fcd_showlog", b.checked ? "1" : "0"); l.hidden = !b.checked; }; })();

document.querySelectorAll(".xlimg").forEach(i => { i.title = "Tap to zoom"; i.onclick = () => { const z = document.createElement("div"); z.className = "zoombox"; const c = document.createElement("button"); c.type = "button"; c.className = "zoomx"; c.textContent = "Close"; const im = document.createElement("img"); im.src = i.src; im.alt = i.alt; z.append(c, im); const g = i.closest(".xlgal"), bs = g ? [...g.querySelectorAll("button")] : []; if (bs.length > 1) { const tb = document.createElement("div"); tb.className = "zoomtabs"; const mark = () => bs.forEach((x, k) => tb.children[k].classList.toggle("on", x.classList.contains("on"))); bs.forEach(x => { const t = document.createElement("button"); t.type = "button"; t.textContent = x.textContent; t.onclick = () => { x.click(); im.src = i.src; mark(); }; tb.appendChild(t); }); mark(); z.append(tb); } const shut = () => { z.remove(); document.removeEventListener("keydown", esc); }; const esc = (e) => { if (e.key === "Escape") shut(); }; c.onclick = shut; z.onclick = (e) => { if (e.target === z) shut(); }; document.addEventListener("keydown", esc); document.body.append(z); c.focus(); }; });
document.querySelectorAll(".xlgal button").forEach(b => { b.onclick = () => { const g = b.closest(".xlgal"); g.querySelector("img").src = b.dataset.src; g.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }; });


// ---- Google sign-in (batch 1): popup to Google, token kept in memory only, never saved or logged ----
(function () {
  const G_AUTH = "https://accounts.google.com/o/oauth2/v2/auth", G_SCOPE = "https://www.googleapis.com/auth/drive.file email";
  if (window.opener && /access_token=|error=/.test(location.hash)) { // we are the popup: hand the answer to the page that opened us
    try { window.opener.postMessage({ fcdGoogle: location.hash.slice(1) }, location.origin); } catch (e) {}
    history.replaceState(null, "", location.pathname); window.close(); return;
  }
  const G_CLIENT = "915536157827-4rts8p1ghdn990tfj4rns2biilrfga73.apps.googleusercontent.com", say = (t) => { $("gmsg2").textContent = t; };
  let tok = "", state = "", popup = null;
  const show = (email) => { $("gconnect2").textContent = tok ? "Reconnect" : "Connect Google"; say(tok ? "Connected" + (email ? " as " + email : "") + "." : "Not connected."); $("sheetlink").oninput(); };
  $("gconnect2").onclick = () => {
    const id = G_CLIENT;
    const a = new Uint8Array(16); crypto.getRandomValues(a); state = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
    const u = new URL(G_AUTH + "?" + new URLSearchParams({ client_id: id, redirect_uri: location.origin + "/", response_type: "token", scope: G_SCOPE, state, include_granted_scopes: "true" })); const he = lsGet("fcd_gemail"); if (he) u.searchParams.set("login_hint", he); else u.searchParams.set("prompt", "select_account");
    popup = window.open(u.href, "fcdgoogle", "width=480,height=640");
    say(popup ? "Connecting... the Google window may flash and close by itself. That's normal." : "The Google window was blocked. Allow pop-ups for this page and tap again.");
  };
  window.addEventListener("message", async (ev) => {
    if (ev.origin !== location.origin || !ev.data || typeof ev.data.fcdGoogle !== "string") return;
    const p = new URLSearchParams(ev.data.fcdGoogle);
    if (!state || p.get("state") !== state) { say("Sign-in was not accepted. Try again."); return; }
    state = "";
    if (p.get("error") || !p.get("access_token")) { say(p.get("error") === "access_denied" ? "You said no in the Google window." : "Google would not sign in. Try again."); return; }
    tok = p.get("access_token"); if (lsGet("fcd_nosave") !== "1") try { sessionStorage.setItem("fcd_gtok", JSON.stringify({ t: tok, e: Date.now() + (+p.get("expires_in") || 3000) * 1000 - 60000 })); } catch (e) {} show("");
    try { // show which account is connected (this page only; not logged)
      const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + tok }, signal: AbortSignal.timeout(15000) });
      const j = r.ok ? await r.json() : null; show(j && j.email ? j.email : ""); if (j && j.email) lsSet("fcd_gemail", j.email);
    } catch (e) { show(""); }
  });
  const signOut = async () => {
    const t = tok; tok = ""; try { sessionStorage.removeItem("fcd_gtok"); localStorage.removeItem("fcd_gemail"); } catch (e) {} show("");
    if (t) try { await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(t), { method: "POST", signal: AbortSignal.timeout(15000) }); } catch (e) {}
  };
  $("gout2").onclick = signOut; window.fcdGoogleOut = () => { made.clear(); signOut(); };
  try { const k = JSON.parse(sessionStorage.getItem("fcd_gtok") || "null"); if (k && k.t && k.e > Date.now()) { tok = k.t; show(lsGet("fcd_gemail") || ""); } } catch (e) {} // kept for this tab only, until it expires
  window.fcdGoogleToken = () => tok;
  // Batch 2: one Google Sheet for each clan, made once, then its contents are replaced each time. Returns the link, or "" if not connected.
  const made = new Map(), okId = (x) => /^[\w-]{10,}$/.test(x || ""); // sheet IDs made in this visit, so they are used again even when "Don't save anything" is on
  const sheetIds = () => { const m = new Map(); try { Object.keys(localStorage).filter((k) => k.startsWith("fcd_gsheet_")).forEach((k) => m.set(k, lsGet(k))); } catch (e) {} made.forEach((v, k) => m.set(k, v)); return m; };
  window.fcdGoogleSync = async (clan, buf, name) => {
    const key = "fcd_gsheet_c_" + (String(clan || "").trim().toLowerCase().slice(0, 40) || "clan"), ids = sheetIds(), box = $("sheetlink"), own = box.value.trim();
    const inBox = (own.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]{10,})/) || [])[1], from = [...ids.keys()].find((k) => ids.get(k) === inBox); // which of our sheets the link box holds
    const link = (x) => { made.set(key, x); lsSet(key, x); return "https://docs.google.com/spreadsheets/d/" + x + "/edit"; };
    if (!tok) {
      clog("Google sheet skipped: not connected. Tap Connect Google.");
      if (!from || from === key || from === "fcd_gsheet_clan") return "";
      if (okId(ids.get(key))) return link(ids.get(key)); // the box still held another clan's sheet
      box.value = ""; box.oninput(); return "";
    }
    if (own && !from) return ""; // your own link stays as it is; only a sheet this page made is filled again
    const XL = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", H = { Authorization: "Bearer " + tok };
    const send = async (url, method, meta) => {
      const bd = "fcd" + state.length + Math.random().toString(36).slice(2), enc = new TextEncoder();
      const body = new Blob([enc.encode("--" + bd + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + bd + "\r\nContent-Type: " + XL + "\r\n\r\n"), buf, enc.encode("\r\n--" + bd + "--")]);
      return fetch(url, { method, headers: Object.assign({ "Content-Type": "multipart/related; boundary=" + bd }, H), body, signal: AbortSignal.timeout(60000) });
    };
    const base = "https://www.googleapis.com/upload/drive/v3/files", old = ids.get("fcd_gsheet_clan");
    let id = ids.get(key), r = null;
    if (!okId(id) && okId(old)) { // from before 30 Dec, when all clans shared one sheet: keep using it only if its name says it is this clan's
      const g = await fetch("https://www.googleapis.com/drive/v3/files/" + old + "?fields=name", { headers: H, signal: AbortSignal.timeout(20000) }), nm = g.ok ? String((await g.json()).name || "") : "";
      if ("fcd_gsheet_c_" + nm.split(" - ")[0].trim().toLowerCase().slice(0, 40) === key) { id = old; link(old); try { localStorage.removeItem("fcd_gsheet_clan"); } catch (e) {} }
    }
    if (okId(id)) { r = await send(base + "/" + id + "?uploadType=multipart&fields=id", "PATCH", { name: String(name).replace(/\.xlsx$/i, "") }); if (r.status === 404) { r = null; made.delete(key); try { localStorage.removeItem(key); } catch (e) {} } }
    if (!r) {
      r = await send(base + "?uploadType=multipart&fields=id", "POST", { name: String(name).replace(/\.xlsx$/i, ""), mimeType: "application/vnd.google-apps.spreadsheet" });
      if (r.ok) { id = (await r.json()).id; // anyone with the link can view, so the channel can open it
        try { await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(id) + "/permissions", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, H), body: JSON.stringify({ role: "reader", type: "anyone" }), signal: AbortSignal.timeout(20000) }); } catch (e) {} }
    }
    if (!r.ok) throw new Error(r.status === 401 ? "Google sign-in ran out. Tap Reconnect." : r.status === 403 ? "Google said no. Tap Reconnect and allow Drive." : "Google sheet failed (" + r.status + ").");
    return link(id);
  };
})();
backList();
