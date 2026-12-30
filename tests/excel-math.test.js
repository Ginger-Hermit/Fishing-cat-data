// Patch note: checks the Excel maths (points parsing, Change, % Change, Summary box). Run: npm install exceljs@4.4.0, then node tests/excel-math.test.js
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process"), assert = require("assert");
let EJ; try { EJ = require("exceljs"); } catch (e) { console.error("Run once: npm install exceljs@4.4.0 (test tool only, not used by the page)"); process.exit(1); }
const html = "<script>" + fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8") + "</script>";
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const grab = (name) => { const i = js.indexOf(name); let d = 0, j = js.indexOf("{", i); for (; j < js.length; j++) { if (js[j] === "{") d++; if (js[j] === "}" && !--d) break; } return js.slice(i, j + 1); };
const { parsePoints, buildWorkbook, readPrevious, nameClose, dayBase, seasonFix, fixNames } = new Function("const readNow = () => new Date(globalThis.testNow || Date.now()); const resetHour = () => globalThis.testHour || 0; const resetDay = () => (globalThis.testDay === undefined ? 5 : globalThis.testDay); const clog = () => {};\n" + js.match(/^const okName = .*$/m)[0] + "\n" + ["function parsePoints", "function buildWorkbook", "function readPrevious", "function zipCheck", "function readHistory", "function colL", "function weekStart", "function mergeHist", "function sameRunBase", "function nameFar", "function nameNear", "function fixNames", "function fixNames", "function dayBase", "function weekBase", "function seasonFix"].map(grab).join("\n").replace("function readPrevious", "async function readPrevious") + "\nconst nameClose = (a, b) => nameNear(a, b) || nameFar(a, b);\nreturn {parsePoints, buildWorkbook, readPrevious, nameClose, dayBase, seasonFix, fixNames};")();

for (const [t, n] of [["52.51K", 52510], ["1K", 1000], ["507", 507], ["1.2M", 1200000], ["16.6k", 16600]]) assert.strictEqual(parsePoints(t), n, t);
assert.strictEqual(parsePoints("?"), null);

const one = (name, points) => [{ rank: 1, name, role: "", points }];
const sheetOf = async (list, last) => Buffer.from(await buildWorkbook(EJ, list, last, { clan: "T", game: "G", reset: globalThis.testDay === undefined ? 5 : globalThis.testDay }, "t").xlsx.writeBuffer());
const cellsOf = async (buf) => { const w = new EJ.Workbook(); await w.xlsx.load(buf); return (tab, a) => { const x = w.getWorksheet(tab).getCell(a).value; return x && typeof x === "object" && "result" in x ? x.result : x; }; };
const rows = [["Ann", "100K"], ["Bob", "50K"], ["Cy", "20K"], ["New", "5K"]].map(([name, points], i) => ({ rank: i + 1, name, role: "", points }));
const prev = new Map([["ann", 80000], ["bob", 50000], ["cy", 25000]]);
(async () => {
  { // Reset on Friday at 5pm: Thursday is last week, Friday 6pm and Saturday are the new week
    globalThis.testHour = 17; const at = (d, h) => { globalThis.testNow = new Date(2026, 11, d, h, 30).getTime(); };
    at(17, 10); const s1 = await sheetOf(one("Ann", "9,000"), null);
    at(18, 18); const p1 = await readPrevious(EJ, s1); assert.strictEqual(p1.get("ann"), 0, "after the reset everyone starts from 0");
    const s2 = await sheetOf(one("Ann", "100"), p1), h2 = await cellsOf(s2);
    assert.deepStrictEqual([h2("Points history", "E4"), h2("Points history", "F4")], [9000, 100], "a read after the reset keeps last week's score");
    at(18, 20); const s2b = await cellsOf(await sheetOf(one("Ann", "150"), await readPrevious(EJ, s2)));
    assert.deepStrictEqual([s2b("Points history", "F4"), s2b("Points history", "G4")], [150, null], "same day, same week = one column");
    at(19, 12); const p2 = await readPrevious(EJ, s2); assert.strictEqual(p2.get("ann"), 100, "the next read counts from Friday evening");
    const h3 = await cellsOf(await sheetOf(one("Ann", "300"), p2));
    assert.deepStrictEqual([h3("Points history", "E4"), h3("Points history", "F4"), h3("Points history", "G4"), h3("Points history", "D4")], [9000, 100, 300, 200], "Change is 200, not 300");
    assert.strictEqual(h3("Top 10", "G6"), 300); assert.strictEqual(h3("Top 10", "K6"), 9000, "last week's score is still in Top 10");
    globalThis.testHour = 0; globalThis.testNow = 0; }
  { // Points that never reset: 12,000 in late November, then 14,000 and 15,000 in December
    globalThis.testDay = -1; const at = (m, d) => { globalThis.testNow = new Date(2026, m, d, 12).getTime(); };
    at(10, 27); const s1 = await sheetOf(one("Ann", "12,000"), null), c1 = await cellsOf(s1); assert.strictEqual(c1("Top 10", "C6"), 12000);
    at(11, 12); const p1 = await readPrevious(EJ, s1); assert.strictEqual(p1.get("ann"), 12000, "no weekly restart");
    const s2 = await sheetOf(one("Ann", "14,000"), p1);
    at(11, 26); const c3 = await cellsOf(await sheetOf(one("Ann", "15,000"), await readPrevious(EJ, s2)));
    assert.deepStrictEqual([c3("Points history", "E4"), c3("Points history", "F4"), c3("Points history", "G4"), c3("Points history", "D4")], [12000, 14000, 15000, 1000], "every week kept, Change is the real gain");
    assert.deepStrictEqual([c3("Top 10", "A4"), c3("Top 10", "C6"), c3("Top 10", "E4"), c3("Top 10", "G6")], ["Points now", 15000, "This month: December 2026", 3000], "month = points gained in it");
    let help = ""; const w = new EJ.Workbook(); await w.xlsx.load(await sheetOf(one("Ann", "15,000"), null)); w.getWorksheet("Help").eachRow((r) => r.eachCell((c) => { help += JSON.stringify(c.value) + "\n"; }));
    assert.ok(/never reset/.test(help) && !/undefined|Week score|every week/i.test(help), "Help fits points that never reset");
    globalThis.testDay = undefined; globalThis.testNow = 0; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fcd-"));
  await buildWorkbook(EJ, rows, prev, { clan: "T", game: "G" }, "today").xlsx.writeFile(path.join(dir, "t.xlsx"));
  try { cp.execSync(`soffice --headless --convert-to xlsx:"Calc MS Excel 2007 XML" --outdir "${dir}/rc" "${dir}/t.xlsx"`, { stdio: "ignore" }); }
  catch (e) { console.log("SKIP formulas: LibreOffice not installed. Points parsing OK."); return; }
  const wb = new EJ.Workbook(); await wb.xlsx.readFile(path.join(dir, "rc", "t.xlsx"));
  const ws = wb.getWorksheet("Clan Members"), v = (a) => { const x = ws.getCell(a).value; return x && typeof x === "object" && "result" in x ? x.result : x; };
  assert.strictEqual(v("G4"), 20000); assert.ok(Math.abs(v("H4") - 0.25) < 1e-9);
  assert.strictEqual(v("I4"), "▲"); assert.strictEqual(v("I5"), "–"); assert.strictEqual(v("I6"), "▼"); assert.strictEqual(v("I7"), "new");
  assert.strictEqual(v("L4"), 4); assert.strictEqual(v("L5"), 175000); assert.strictEqual(v("L7"), 15000);
  assert.ok(Math.abs(v("L8") - 15000 / 155000) < 1e-9);
  assert.strictEqual(v("L9"), 1); assert.strictEqual(v("L10"), 1); assert.strictEqual(v("L11"), "Ann"); assert.strictEqual(v("L12"), "Cy");
  // History: run 1 (a week ago, with Old who then leaves) carried into run 2
  const recalc = (f) => cp.execSync(`soffice --headless --convert-to xlsx:"Calc MS Excel 2007 XML" --outdir "${dir}/rc" "${dir}/${f}"`, { stdio: "ignore" });
  const r1 = [["Ann", "80K"], ["Bob", "50K"], ["Old", "9K"]].map(([name, points], i) => ({ rank: i + 1, name, role: "", points }));
  await buildWorkbook(EJ, r1, null, { clan: "T", game: "G" }, "then").xlsx.writeFile(path.join(dir, "h1.xlsx")); recalc("h1.xlsx");
  const pm = await readPrevious(EJ, fs.readFileSync(path.join(dir, "rc", "h1.xlsx")));
  assert.strictEqual(pm.get("ann"), 80000); assert.strictEqual(pm.hist.dates.length, 1);
  pm.hist.dates[0] -= 7 * 864e5;
  await buildWorkbook(EJ, rows, pm, { clan: "T", game: "G" }, "today").xlsx.writeFile(path.join(dir, "h2.xlsx")); recalc("h2.xlsx");
  const w2 = new EJ.Workbook(); await w2.xlsx.readFile(path.join(dir, "rc", "h2.xlsx"));
  assert.deepStrictEqual(w2.worksheets.map((x) => x.name), ["Clan Members", "Top 10", "Points history", "Help"]);
  const Hs = w2.getWorksheet("Points history"), hv = (r, c) => { const x = Hs.getCell(r, c).value; return x && typeof x === "object" && "result" in x ? x.result : x; };
  assert.strictEqual(hv(3, 2), "Player"); assert.strictEqual(hv(4, 2), "Ann"); assert.strictEqual(hv(4, 3), 100000); assert.strictEqual(hv(4, 4), 100000);
  assert.strictEqual(hv(4, 5), 80000); assert.strictEqual(hv(4, 6), 100000); assert.strictEqual(hv(7, 4), 5000); assert.strictEqual(hv(8, 2), "Old");
  assert.strictEqual(hv(9, 2), "Clan total"); assert.strictEqual(hv(9, 5), 139000); assert.strictEqual(hv(9, 6), 175000);
  const T = w2.getWorksheet("Top 10"), tv = (a) => T.getCell(a).value;
  assert.strictEqual(tv("F6"), "Ann"); assert.strictEqual(tv("G6"), 100000); assert.strictEqual(tv("G16"), 175000);
  const again = await readPrevious(EJ, fs.readFileSync(path.join(dir, "rc", "h2.xlsx")));
  assert.strictEqual(again.hist.dates.length, 2); assert.strictEqual(again.hist.players.length, 5); assert.strictEqual(new Map(again.hist.players).get("old").vals[0], 9000);
  const Hp = w2.getWorksheet("Help"); let seen = false; Hp.eachRow((row) => row.eachCell((c) => { if (String(c.value).includes("Ann")) seen = true; }));
  assert.ok(seen, "Help example uses the top player");
  // Fold: two reads in one earlier week become one column (the week score)
  const t0 = new Date(), m1 = Date.UTC(t0.getFullYear(), t0.getMonth(), t0.getDate()) - 21 * 864e5, fri = m1 - ((new Date(m1).getUTCDay() - 5 + 7) % 7) * 864e5, rv = (c) => { const x = c.value; return x && typeof x === "object" && "result" in x ? x.result : x; };
  const fm = new Map([["ann", 80000]]);
  fm.hist = { dates: [fri, fri + 864e5], players: [["ann", { name: "Ann", vals: [70000, 80000] }], ["bob", { name: "Bob", vals: [50000, null] }], ["zed", { name: "Zed", vals: [1000, 1000] }]] };
  await buildWorkbook(EJ, rows, fm, { clan: "T", game: "G" }, "today").xlsx.writeFile(path.join(dir, "h3.xlsx")); recalc("h3.xlsx");
  const w3 = new EJ.Workbook(); await w3.xlsx.readFile(path.join(dir, "rc", "h3.xlsx"));
  const H3 = w3.getWorksheet("Points history");
  assert.ok(rv(H3.getCell(3, 6)) instanceof Date); assert.ok(!(rv(H3.getCell(3, 7)) instanceof Date), "earlier week folded");
  assert.strictEqual(rv(H3.getCell(4, 5)), 80000);
  { let bob = false; H3.eachRow((row) => { if (rv(row.getCell(2)) === "Zed") bob = true; }); assert.ok(!bob, "member who left 3 weeks ago is dropped"); }
  assert.ok(rv(wb.getWorksheet("Points history").getCell(3, 5)) instanceof Date, "earlier sheet without history becomes the first column");
  // After the weekly reset the earlier sheet counts as 0 (no fake drops)
  const wm = new Map([["ann", 90000]]); wm.hist = { dates: [Date.UTC(t0.getFullYear(), t0.getMonth(), t0.getDate()) - 8 * 864e5], players: [] };
  assert.strictEqual(dayBase(wm).get("ann"), 0, "last week counts as 0 after the reset");
  // One misread letter = same player
  { const pm = new Map([["player6_a", 1], ["player7_a", 2], ["player13x", 3]]), rr = [{ name: "P1ayer6_a" }, { name: "Player7_a" }, { name: "Player13x" }];
  fixNames(pm, rr); assert.strictEqual(rr[0].name.toLowerCase(), "player6_a", "misread fixed even when similar names exist"); }
  // A name you type wins over the last sheet's spelling, and its history moves along; the last sheet itself is left as it was
  { const lm = new Map([["healthles", 30000]]); lm.hist = { dates: [1], players: [["healthles", { name: "healthles", vals: [30000] }]] };
  const rr = [{ name: "Healthies", points: "31K", typed: true }], fx = fixNames(lm, rr);
  assert.deepStrictEqual([rr[0].name, fx.get("healthies"), fx.hist.players[0][1].name], ["Healthies", 30000, "Healthies"], "typed name kept, history moved");
  assert.deepStrictEqual([lm.get("healthles"), lm.hist.players[0][1].name], [30000, "healthles"], "Reset can still go back");
  const r2 = [{ name: "Healthies", points: "31K" }]; fixNames(lm, r2); assert.strictEqual(r2[0].name, "healthles", "a name the AI read still takes the earlier spelling"); }
  { const old = new Map(["a1","b2","c3","d4","e5","f6"].map((k) => [k, 5000])), mk = (v) => ["a1","b2","c3","d4","e5","f6"].map((n, i) => ({ name: n, points: String(v[i]) }));
  assert.ok(seasonFix(old, mk([10, 20, 30, 40, 50, 60])).seasonReset, "most went down = new season");
  assert.ok(!seasonFix(old, mk([6000, 7000, 5000, 5100, 9000, 4000])).seasonReset, "normal week: not a reset");
  global.document = { getElementById: () => ({ checked: true }) };
  assert.ok(seasonFix(old, mk([6000, 7000, 5000, 5100, 9000, 4000])).seasonReset, "ticked = new season");
  delete global.document; }
  assert.ok(nameClose("healthles", "hedthlos") && !nameClose("speedyfastfeet", "midnyte749"));
  assert.ok(nameClose("healthles", "healthies") && nameClose("xxxluffyxcx", "xxkluffyxcx") && !nameClose("kiviix", "kiviiy2x") && !nameClose("abcde", "abcdf"));
  const nm = new Map([["healthles", 65690]]);
  await buildWorkbook(EJ, [{ rank: 1, name: "Healthies", role: "", points: "83.73K" }], nm, { clan: "T", game: "G" }, "t").xlsx.writeFile(path.join(dir, "n.xlsx"));
  const wn = new EJ.Workbook(); await wn.xlsx.readFile(path.join(dir, "n.xlsx"));
  assert.strictEqual(wn.getWorksheet("Clan Members").getCell("F4").value, 65690, "misread name matched to earlier name");
  assert.strictEqual(wn.getWorksheet("Clan Members").getCell("B4").value, "healthles", "misread name keeps the earlier spelling");
  { const w1 = buildWorkbook(EJ, rows, null, { clan: "S", game: "G", season: "1.63M", crank: "21" }, "today"); const b1 = await w1.xlsx.writeBuffer();
    const pv = await readPrevious(EJ, b1); assert.deepStrictEqual([pv.hist.season.slice(-1)[0], pv.hist.crank.slice(-1)[0]], [1630000, 21], "season points and clan rank saved in Points history"); }
  console.log("All Excel maths checks passed.");
})().catch((e) => { console.error("FAIL:", e.message); process.exit(1); });
