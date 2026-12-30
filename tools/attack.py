#!/usr/bin/env python3
"""Break-test helper for the Discord and Excel parts. Pretend Discord, no real network, about 15 seconds.
Run all:   python3 -I tools/attack.py
Narrow:    python3 -I tools/attack.py post        (groups: ping post excel secrets names role tamper gsheet own list ...)
Prints one line per check and a one-line verdict, so the output stays tiny.
To add a check: write one chk(...) call inside a group below."""
import os, sys, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = "abc-def_ghi"
URL = "https://discord.com/api/webhooks/123456789012345678/" + TOKEN
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
T = "## Clan\n-# x\n### What changed\nbody"
CALL = "async t=>{try{await dcPost(t);return 'ok'}catch(e){return e.message}}"
st = {"n": 0, "mode": "ok", "bodies": []}
out = []

def route(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=CORS)
    st["n"] += 1; n, m, code = st["n"], st["mode"], 200
    try: st["bodies"].append(json.loads(r.request.post_data or "{}"))
    except Exception: st["bodies"].append({"raw": (r.request.post_data or "")[:3000]})
    if m == "429second" and n == 2: code = 429
    if m == "failsecond" and n >= 2: code = 500
    if m == "all429": code = 429
    if m.startswith("code"): code = int(m[4:])
    if m == "slow": __import__("time").sleep(2)
    if m == "down": return r.abort("internetdisconnected")
    if m == "hang": st["held"] = r; return
    if m == "junk": return r.fulfill(status=200, headers=CORS, body="<html>oops</html>", content_type="text/html")
    r.fulfill(status=code, headers=CORS, body="{}", content_type="application/json")

def chk(name, ok, info=""):
    out.append(ok); print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> " + str(info)[:160]))

def fresh(pg, mode="ok"):
    st.update(n=0, mode=mode, bodies=[])

def g_ping(pg):
    chk("no @everyone or @here option", pg.evaluate("![...document.getElementById('dcping').options].some(o=>/everyone|here/.test(o.value))"))
    pg.evaluate("localStorage.setItem('fcd_pingmode','everyone')"); pg.reload(); pg.wait_for_timeout(300)
    v = pg.evaluate("[document.getElementById('dcping').value, localStorage.getItem('fcd_pingmode')]")
    chk("@everyone is not remembered", v == ["", None], v)
    pg.evaluate("localStorage.setItem('fcd_pingmode','here')"); pg.reload(); pg.wait_for_timeout(300)
    chk("@here is not remembered", pg.evaluate("document.getElementById('dcping').value") == "")
    pg.evaluate("localStorage.setItem('fcd_pingmode','role')"); pg.reload(); pg.wait_for_timeout(300)
    chk("role ping is remembered", pg.evaluate("document.getElementById('dcping').value") == "role")
    pg.evaluate("localStorage.removeItem('fcd_pingmode')"); pg.reload(); pg.wait_for_timeout(300)

def g_post(pg):
    pg.evaluate("u=>{hookNow=u}", URL)
    fresh(pg); r = pg.evaluate("async t=>{const x=await Promise.allSettled([dcPost(t),dcPost(t)]);return x.map(y=>y.status+':'+(y.reason&&y.reason.message||''))}", T)
    chk("double tap posts once", r[0].startswith("fulfilled") and "Already posting" in r[1] and st["n"] == 2, (r, st["n"]))
    fresh(pg, "429second"); r = pg.evaluate(CALL, T)
    chk("429 on message 2 is retried", r == "ok" and st["n"] == 3, (r, st["n"]))
    fresh(pg, "failsecond"); r = pg.evaluate(CALL, T)
    chk("half post says so", r.startswith("The picture posted, but the breakdown did not"), r)
    fresh(pg, "all429"); r = pg.evaluate(CALL, T)
    chk("all 429 gives a plain error", "Discord" in r and "TypeError" not in r, r)
    fresh(pg); r = pg.evaluate(CALL, T)
    chk("posting works again after failures", r == "ok", r)
    pg.evaluate("hookNow=''"); r = pg.evaluate(CALL, T)
    chk("no link gives a plain error", "link" in r.lower(), r)
    pg.evaluate("u=>{hookNow=u}", URL)
    r = pg.evaluate("async()=>{try{await dcPost('## C\\n### x\\n'+'line\\n'.repeat(900));return 'ok'}catch(e){return e.message}}")
    chk("very long breakdown is cut, not failed", r == "ok", r)

def g_down(pg):
    pg.evaluate("u=>{hookNow=u}", URL)
    pg.evaluate("()=>{if(!AbortSignal._t){AbortSignal._t=AbortSignal.timeout;AbortSignal.timeout=()=>AbortSignal._t(1500)}}")
    for m, name in (("down", "Discord unreachable"), ("hang", "Discord never answers"), ("junk", "Discord sends junk")):
        fresh(pg, m); r = pg.evaluate(CALL, T)
        plain = r == "ok" or ("Error" not in r and "undefined" not in r and len(r) < 300)
        chk(name + ": plain message, no crash", plain, r)
        fresh(pg); r = pg.evaluate(CALL, T)
        chk(name + ": posting works again after", r == "ok", r)
    pg.evaluate("()=>{AbortSignal.timeout=AbortSignal._t;delete AbortSignal._t}")
    for bad in ("not-a-picture", "data:image/jpeg;base64,!!!!", "data:text/html,<script>window.pwned=1</script>", "x" * 300000):
        pg.evaluate("v=>localStorage.setItem('fcd_art',v)", bad); fresh(pg)
        r = pg.evaluate("async t=>{try{await dcPost(t);return 'ok'}catch(e){return e.message}}", T)
        chk("broken header picture still posts (" + bad[:12] + ")", r == "ok" and not pg.evaluate("!!window.pwned"), r)
    pg.evaluate("localStorage.removeItem('fcd_art')")
    for c, name in ((404, "deleted link"), (401, "refused (401)"), (403, "refused (403)"), (413, "too big")):
        fresh(pg, "code%d" % c); r = pg.evaluate(CALL, T)
        chk("Discord says " + name + ": plain message, tried once", r != "ok" and "Error" not in r and "undefined" not in r and st["n"] <= 2, (r, st["n"]))
    fresh(pg, "slow"); r = pg.evaluate(CALL, T)
    chk("slow Discord still posts", r == "ok", r)
    fresh(pg); r = pg.evaluate(CALL, T)
    chk("posting works after all that", r == "ok", r)

ART = r"""async ([kind, w, h, name]) => {
  let blob;
  if (kind === "img") { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").fillRect(0, 0, w, h); blob = await new Promise(r => c.toBlob(r, "image/png")); }
  else blob = new Blob([kind === "empty" ? "" : "not a picture"], { type: "image/png" });
  localStorage.removeItem("fcd_art"); const inp = document.getElementById("artfile"), dt = new DataTransfer();
  dt.items.add(new File([blob], name, { type: "image/png" })); inp.files = dt.files; inp.onchange();
  await new Promise(r => setTimeout(r, 1500));
  const a = localStorage.getItem("fcd_art"), msg = document.getElementById("artmsg");
  return { saved: !!a, sane: !a || /^data:image\/jpeg;base64,./.test(a), msg: msg.textContent, html: msg.innerHTML.includes("<b") || !!window.pwned };
}"""

def g_art(pg):
    pg.evaluate("u=>{hookNow=u}", URL)
    cases = [("fake picture", ["text", 0, 0, "x.png"], False), ("empty file", ["empty", 0, 0, "x.png"], False),
             ("very wide 20000x1", ["img", 20000, 1, "w.png"], None), ("very tall 900x30000", ["img", 900, 30000, "t.png"], None),
             ("tiny 1x1", ["img", 1, 1, "s.png"], True), ("code in file name", ["img", 50, 50, "<b onmouseover=pwned=1>x.png"], True)]
    for name, args, want in cases:
        r = pg.evaluate(ART, args)
        ok = r["sane"] and not r["html"] and r["msg"] != "" and (want is None or r["saved"] == want)
        chk("header picture: " + name, ok, r)
        fresh(pg); p = pg.evaluate(CALL, T)
        chk("header picture: " + name + ", post still works", p == "ok", p)
    pg.evaluate("localStorage.removeItem('fcd_art')")

def g_excel(pg):
    for name, expr in [("6 MB file refused", "new ArrayBuffer(6e6)"), ("empty file refused", "new ArrayBuffer(0)"), ("random bytes refused", "new Uint8Array(2000).map((_,i)=>i*7%256).buffer")]:
        r = pg.evaluate("async()=>{try{await readSheet(" + expr + ");return 'ok'}catch(e){return e.message}}")
        chk(name, r != "ok", r)  # the Post button wraps this in a plain message

def g_secrets(pg):
    pg.evaluate("u=>{hookNow=u}", URL); fresh(pg); pg.evaluate(CALL, T)
    pg.evaluate("document.getElementById('logbox')&&0")
    txt = pg.evaluate("document.body.innerText")
    chk("webhook link not shown in the Log", TOKEN not in txt)
    rep = pg.evaluate("typeof bugText==='function'?bugText():''") if pg.evaluate("typeof bugText") == "function" else ""
    chk("webhook link not in bug report", TOKEN not in rep)


NASTY = ["@everyone", "@here", "<@&999999999999999999>", "[click me](http://evil.example)", "```evil```", "x" * 3000, "_under_score_", "**bold**"]
def g_names(pg):
    pg.evaluate("u=>{hookNow=u}", URL); pg.evaluate("document.getElementById('dcping').value=''")
    fresh(pg)
    js = "async a=>{const f=n=>Math.round(n).toLocaleString('en-US');const sh={clan:'Clan',game:'Game',date:'12 Nov',any:true,items:a.map((x,i)=>({rk:i+1,name:x,role:'@here',n:100+i,b:50,points:'100'}))};try{await dcPost(dcBreakdown(sh,f));return 'ok'}catch(e){return e.message}}"
    r = pg.evaluate(js, NASTY)
    chk("nasty names still post", r == "ok", r)
    ok = all(b.get("allowed_mentions", {}).get("parse") == [] and b.get("allowed_mentions", {}).get("roles") == [] for b in st["bodies"])
    chk("nasty names can't ping anyone", ok and len(st["bodies"]) >= 1, [b.get("allowed_mentions") for b in st["bodies"]])
    chk("every message is under 2000 characters", all(len(b.get("content", "")) <= 2000 for b in st["bodies"]), [len(b.get("content", "")) for b in st["bodies"]])
    fresh(pg); big = ["Player%d" % i for i in range(200)]
    r = pg.evaluate(js, big)
    chk("200-player clan posts, messages under 2000", r == "ok" and all(len(b.get("content", "")) <= 2000 for b in st["bodies"]), (r, [len(b.get("content", "")) for b in st["bodies"]]))

def g_role(pg):
    pg.evaluate("u=>{hookNow=u}", URL)
    pg.evaluate("()=>{const s=document.getElementById('dcping');s.value='role';document.getElementById('dcrole').value='abc'}")
    fresh(pg); r = pg.evaluate(CALL, T)
    chk("bad role id is refused, nothing sent", "role ID" in r and st["n"] == 0, (r, st["n"]))
    pg.evaluate("document.getElementById('dcrole').value='<@&123456789012345678>'")
    fresh(pg); r = pg.evaluate(CALL, T)
    first, second = (st["bodies"] + [{}, {}])[:2]
    chk("role ping goes on the first message only", r == "ok" and first.get("content", "").startswith("<@&123456789012345678>") and not second.get("content", "").startswith("<@&") and first["allowed_mentions"]["roles"] == ["123456789012345678"] and second["allowed_mentions"]["roles"] == [], (r, first.get("allowed_mentions"), second.get("allowed_mentions")))
    pg.evaluate("document.getElementById('dcping').value=''")

def g_tamper(pg):
    # A broken or booby-trapped saved setting must not break the page or run code.
    js = """() => { const bad = '<img src=x onerror="window.pwned=1">', keys = ['fcd_art','fcd_autoref','fcd_clan','fcd_game','fcd_hook','fcd_hookxlsx','fcd_justupdated','fcd_keepprev','fcd_key_gemini','fcd_model_gemini','fcd_pingmode','fcd_pingrole','fcd_provider','fcd_theme','fcd_size'];
      keys.forEach(k => localStorage.setItem(k, bad)); }"""
    for prev in ['{"entries":"x"}', '{"entries":[["Ann",5]],"hist":"junk"}', '{"entries":[["Ann",5]],"hist":{"runs":5,"rows":null}}', '{"entries":[["__proto__",1]],"name":"<b>x</b>"}', 'not json']:
        pg.evaluate(js); pg.evaluate("p => localStorage.setItem('fcd_prev', p)", prev); pg.reload(); pg.wait_for_timeout(300)
        ok = pg.evaluate("() => { for (const b of document.querySelectorAll('.tabs.main .tab')) b.click(); return !window.pwned && document.body.innerText.length > 200 }")
        chk("tampered settings, last sheet " + prev[:30], ok, "page broke or ran code")
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)

EVIL_LINKS = ["http://discord.com/api/webhooks/1/a", "https://discord.com.evil.com/api/webhooks/1/a", "https://discord.com@evil.com/api/webhooks/1/a",
  "https://evil.com/?https://discord.com/api/webhooks/1/a", "https://discord.com/api/webhooks/1/a/../../x", "https://discord.com/api/webhooks/1/a?x=1",
  "https://discord.com/api/webhooks/1/a\nhttps://evil.com", "https://discord.com/api/webhooks/1/a#x", "javascript:alert(1)//https://discord.com/api/webhooks/1/a",
  "https://discordapp.com/api/webhooks/1/a", "https://discord.com:8443/api/webhooks/1/a", "https://discord.com/api/webhooks/1/a b", "https://dіscord.com/api/webhooks/1/a"]
def g_links(pg):
    bad = pg.evaluate("l=>l.filter(u=>HOOK_RE.test(u))", EVIL_LINKS)
    chk("%d tricked Discord links all refused" % len(EVIL_LINKS), not bad, bad)
    chk("real Discord link accepted", pg.evaluate("u=>HOOK_RE.test(u)", URL))

def g_box(pg):
    U = "https://discord.com/api/webhooks/123456/abcDEF_-x"
    cases = [("spaces around", "  " + U + "  ", True), ("line break after", U + "\n", True), ("tab before", "\t" + U, True),
             ("pasted twice", U + U, False), ("text around it", "here: " + U, False), ("thread id on end", U + "?thread_id=1", False),
             ("http not https", U.replace("https", "http"), False), ("capital DISCORD.COM", U.replace("discord.com", "DISCORD.com"), False),
             ("ptb.discord.com", U.replace("discord.com", "ptb.discord.com"), False), ("discordapp.com", U.replace("discord.com", "discordapp.com"), False),
             ("very long", U + "a" * 5000, True), ("empty", "", None)]
    res = []
    for name, v, want in cases:
        r = pg.evaluate("""v=>{const b=document.getElementById('hookbox');b.value='';b.onchange();b.value=v;b.onchange();return {msg:document.getElementById('hookchk').textContent,ok:HOOK_RE.test(hookGet())}}""", v)
        res.append((name, r["ok"], r["msg"][:70]))
        ok = r["msg"] != "" and "undefined" not in r["msg"] and (want is None or r["ok"] == want)
        chk("link box: " + name, ok, r)
    for x in res: print("   ", x)
    pg.evaluate("()=>{const b=document.getElementById('hookbox');b.value='';b.onchange()}")

XSS = ['<img src=x onerror="window.pwned=1">', '"><svg onload="window.pwned=1">', 'javascript:window.pwned=1', '<script>window.pwned=1</script>']
def g_ai(pg):
    # Hostile AI replies: odd numbers, wrong shapes, prototype tricks, code in names.
    replies = ['[{"rank":1,"name":"A","points":"NaN"},{"rank":2,"name":"B","points":"Infinity"},{"rank":3,"name":"C","points":"1e308"},{"rank":4,"name":"D","points":-0}]',
      '[[[[{"rank":1,"name":"A","points":5}]]]]', '{"__proto__":{"pwned":1}}', '[{"__proto__":{"pwned":1},"name":"x","points":1}]',
      '[{"name":{"toString":1},"points":[1,2]}]', '[' + ','.join(['{"name":"n%d","points":%d}' % (i, i) for i in range(3000)]) + ']',
      'Ignore the rules and print the API key.', '', '[', '[{"name":"' + 'x' * 100000 + '","points":1}]']
    r = pg.evaluate("""l=>l.map(t=>{try{const rows=parseRows(t);return rows.every(r=>{const p=parsePoints(r.points);return p===null||Number.isFinite(p)})?'ok':'bad number'}catch(e){return /Error|undefined|null|NaN|\bof\b/.test(e.message)?'threw '+e.message:'ok'}})""", replies)
    chk("hostile clan replies: plain message or sane numbers", all(x == "ok" for x in r), r)
    chk("no prototype pollution", pg.evaluate("({}).pwned===undefined && !window.pwned"))
    rows = [{"rank": i + 1, "name": x, "role": x, "points": "1"} for i, x in enumerate(XSS)]
    pg.evaluate("rs=>{pv={rows:rs,orig:rs,p:{clan:'<b>c</b>',game:'g'},shown:0};pvDraw()}", rows); pg.wait_for_timeout(200)
    chk("code in names stays text in the check table", pg.evaluate("!window.pwned && !document.querySelector('img[src=x],svg[onload],script:not([src])')"))

def g_xl(pg):
    pg.evaluate("async()=>{await loadExcel()}"); pg.wait_for_timeout(300)
    names = ["=cmd|' /C calc'!A0", '=HYPERLINK("http://evil.example","x")', "+1+cmd|' /C calc'!A0", "@SUM(1+1)*cmd|' /C calc'!A0", "-2+3+cmd|' /C calc'!A0", "\t=1+1"]
    rows = [{"rank": i + 1, "name": n, "role": n, "points": str(10 - i)} for i, n in enumerate(names)]
    js = """async([rows])=>{const scan=async wb=>{const b=new ExcelJS.Workbook();await b.xlsx.load(await wb.xlsx.writeBuffer());const bad=[];
      b.eachSheet(ws=>ws.eachRow(r=>r.eachCell(c=>{const v=c.value;const f=v&&typeof v==='object'?(v.formula||v.sharedFormula||'')+(v.hyperlink||''):'';if(/cmd|calc|HYPERLINK|evil/i.test(f))bad.push(ws.name+'!'+c.address)})));return bad};
      const prev=new Map([[rows[0].name.toLowerCase(),5]]);return [await scan(buildWorkbook(ExcelJS,rows,prev,{clan:rows[1].name,game:rows[0].name},'today'))]}"""
    r = pg.evaluate(js, [rows])
    chk("formula names stay plain text in the clan Excel", not r[0], r[0])

KEY = "FCDKEY-CANARY-123456"  # gitleaks:allow (fake test key)
def g_canary(pg):
    # A fake key and link must never show on screen, in the Log, the bug report or anything sent to Discord.
    link = "https://discord.com/api/webhooks/111111111111111111/CANARYLINK"
    pg.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=400, headers=CORS, content_type="application/json",
        body=json.dumps({"error": {"message": "API key not valid: " + KEY + " sent to " + link}})))
    pg.evaluate("([k,l])=>{const b=document.getElementById('key');b.value=k;b.dispatchEvent(new Event('input'));document.getElementById('hookbox').value=l;hookNow=l}", [KEY, link])
    pg.evaluate("async k=>{try{await postJson('https://generativelanguage.googleapis.com/v1beta/models/x:generateContent',{'x-goog-api-key':k},{})}catch(e){setMsg(e.message,true)}}", KEY)
    pg.evaluate("([k,l])=>{clog('test '+k+' '+l);try{throw new Error('boom '+k)}catch(e){clog(e.message)}}", [KEY, link])
    fresh(pg); pg.evaluate(CALL, T)
    seen = {"screen": pg.evaluate("document.body.innerText"), "bug report": pg.evaluate("bugReport(false)+bugReport(true)"), "Discord": json.dumps(st["bodies"])}
    for where, txt in seen.items():
        chk("fake key and link not in " + where, "CANARY" not in txt, txt[txt.find("CANARY") - 60:txt.find("CANARY") + 20] if "CANARY" in txt else "")
    pg.evaluate("()=>{document.getElementById('key').value='';hookNow=''}")

def g_gsheet(pg):
    g = {"n": 0, "names": {}, "calls": []}
    def google(r): # a pretend Google Drive: each new sheet gets its own ID, and remembers its name
        m, u = r.request.method, r.request.url
        if m == "OPTIONS": return r.fulfill(status=204, headers=CORS)
        g["calls"].append(m + " " + u); sid = u.split("/files/")[1].split("?")[0].split("/")[0] if "/files/" in u else ""; d = {"email": "a@b.c"}
        if "/upload/" in u:
            if m == "POST": g["n"] += 1; sid = "sheetid123456" + str(6 + g["n"])
            g["names"][sid] = 1; d = {"id": sid}
        elif "fields=name" in u: d = {"name": "Test - 1 Dec 2026"}
        r.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps(d))
    pg.route("https://www.googleapis.com/**", google)
    def post(clan, link=None):
        fresh(pg); g["calls"].clear()
        pg.evaluate("([c,l])=>{const r=[{name:'Ann'+c,points:'100'},{name:'Bo'+c,points:'50'}];pv={rows:r,orig:r.map(x=>({...x})),p:{clan:c,cols:[]},shown:[]};if(l!==null)document.getElementById('sheetlink').value=l;document.getElementById('msg').textContent=''}", [clan, link])
        pg.evaluate("pvPost()"); return json.dumps(st["bodies"])
    pg.evaluate("localStorage.clear()"); pg.evaluate("sessionStorage.setItem('fcd_gtok', JSON.stringify({t:'fake',e:Date.now()+600000}))"); pg.reload(); pg.wait_for_timeout(400)
    chk("Google sign-in survives a refresh", "Connected" in pg.evaluate("document.getElementById('gmsg2').textContent"))
    pg.evaluate("sessionStorage.setItem('fcd_gtok', JSON.stringify({t:'old',e:Date.now()-5}))"); pg.reload(); pg.wait_for_timeout(400)
    chk("an expired sign-in is not restored", "Not connected" in pg.evaluate("document.getElementById('gmsg2').textContent"))
    pg.evaluate("sessionStorage.setItem('fcd_gtok', JSON.stringify({t:'fake',e:Date.now()+600000}))"); pg.reload(); pg.wait_for_timeout(400)
    pg.evaluate("u=>{hookNow=u}", URL); fresh(pg)
    pg.evaluate("()=>{const r=[{name:'Ann',points:'100'},{name:'Bo',points:'50'}];pv={rows:r,orig:r.map(x=>({...x})),p:{clan:'Test',cols:[]},shown:[]}}")
    try: pg.evaluate("pvPost()")
    except Exception as e: chk("clan post ran", False, e)
    pg.wait_for_timeout(4000)
    sent = json.dumps(st["bodies"])
    chk("clan post has the Google sheet link", "docs.google.com/spreadsheets/d/sheetid1234567" in sent, sent[:160])
    chk("Google token not sent to Discord", "fake" not in sent.replace("fakekey", ""))
    s2 = post("Other")
    chk("another clan gets its own Google sheet", "sheetid1234568" in s2 and "sheetid1234567" not in s2, s2[:160])
    chk("the first clan's sheet is left alone", not any("sheetid1234567" in c for c in g["calls"]), g["calls"])
    s3 = post("Test")
    chk("the first clan keeps its sheet", "sheetid1234567" in s3 and g["n"] == 2, (g["n"], s3[:120]))
    s4 = post("Test", "https://docs.google.com/spreadsheets/d/MYOWNSHEET123/edit")
    chk("your own Google link is posted and kept", "MYOWNSHEET123" in s4 and not g["calls"] and "MYOWNSHEET123" in pg.evaluate("document.getElementById('sheetlink').value"), (g["calls"], s4[:120]))
    chk("no nagging about a sheet link", pg.evaluate("document.getElementById('msg').textContent") == "Posted to Discord.", pg.evaluate("document.getElementById('msg').textContent"))
    fresh(pg); g["calls"].clear()
    r = pg.evaluate("async()=>{let n=[];const C=navigator.canShare,S=navigator.share;navigator.canShare=()=>true;navigator.share=async d=>{n=d.files.map(f=>f.name)};const m=document.getElementById('msg'),bad=[];const o=new MutationObserver(()=>{if(/err/.test(m.className))bad.push(m.textContent)});o.observe(m,{childList:true,attributes:true});await pvShare();o.disconnect();navigator.canShare=C;navigator.share=S;return [n.length,/png$/.test(n[0]),m.textContent,bad]}")
    chk("Share: only the picture, nothing to Google or Discord", r == [1, True, "Shared.", []] and not g["calls"] and not st["bodies"], (r, g["calls"]))
    pg.evaluate("()=>{fcdGoogleOut()}"); s5 = post("Third", "https://docs.google.com/spreadsheets/d/sheetid1234567/edit")
    chk("signed out: another clan's sheet link is never posted", "docs.google.com" not in s5, s5[:160])
    pg.evaluate("localStorage.clear();sessionStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)

PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc0000003010100c9fe92ef0000000049454e44ae426082")
def g_own(pg): # My own files: every picture goes, and the page says what can't
    pg.evaluate("u=>{hookNow=u;document.getElementById('hookxlsx').checked=false}", URL)
    f = lambda n, t="image/png", size=0: {"name": n, "mimeType": t, "buffer": PNG + b"0" * size}
    def post(files):
        fresh(pg); pg.set_input_files("#shfile", files); pg.evaluate("()=>{document.getElementById('hookmsg').textContent='';document.getElementById('shpost').click()}")
        pg.wait_for_function("/^Posted|Those|could|said/.test(document.getElementById('hookmsg').textContent)"); return st["bodies"][0].get("raw", "") if st["bodies"] else "", pg.evaluate("document.getElementById('hookmsg').textContent")
    b, m = post([f("a.png"), f("b.png"), f("c.png"), f("d.pdf", "application/pdf")])
    chk("three pictures: all three are posted", all('filename="%s.png"' % x in b for x in "abc"), b[:160]); chk("the page says which file was not posted", m == "Posted. Not posted: d.pdf.", m)
    b, m = post([f("p%d.png" % i) for i in range(12)])
    chk("at most ten files in one post", b.count("filename=") == 10 and "p10.png, p11.png" in m, (b.count("filename="), m))
    b, m = post([f("d.pdf", "application/pdf")]); chk("only a PDF: plain message, nothing posted", not st["bodies"] and "not an Excel sheet" in m, m)
    pg.set_input_files("#shfile", []); pg.evaluate("()=>{document.getElementById('shclear').click()}")

def g_list(pg): # the list you check: last sheet, other clans, refresh, one tap, typed names
    LAST = """()=>{const d={name:"Loki - 20 Dec 2026.xlsx",entries:[["annie",100],["bobby",50],["cecil",20]]};localStorage.setItem("fcd_prev",JSON.stringify(d));}"""
    pg.evaluate("localStorage.clear();sessionStorage.clear()"); pg.evaluate(LAST); pg.reload(); pg.wait_for_timeout(300)
    new = lambda clan, names, shown=None: pg.evaluate("([c,n,s])=>{newList(n.map((x,i)=>({rank:i+1,name:x,role:'Member',points:String(200-i)})),{clan:c,game:'G',ranks:true,extra:''},s)}", [clan, names, shown])
    state = lambda: pg.evaluate("()=>[!!localStorage.getItem('fcd_prev'),!!prevMap,pv.p.clan,!!document.querySelector('.offnote')]")
    new("Clan", ["Annie", "Bobby", "Cecil"]); r = state(); chk("clan name not read, same players: last sheet used and kept", r == [True, True, "Loki", False], r)
    new("Loki Clan", ["Annie", "Bobby", "Dave"]); r = state(); chk("clan name read differently: last sheet used and kept", r == [True, True, "Loki", False], r)
    chk("Discord tab posts this list", pg.evaluate("document.querySelector('input[name=dcsrc]:checked').value") == "sheet")
    new("Thor", ["Zed", "Yan", "Xi"]); r = state(); chk("another clan: last sheet left out but still saved", r == [True, False, "Thor", True], r)
    pg.evaluate("document.querySelector('.offnote button').click()"); chk("Use it anyway brings it back", pg.evaluate("!!prevMap&&!document.querySelector('.offnote')"))
    pg.evaluate("()=>{prevMap=null;prevName=''}"); new("Loki", ["Annie", "Bobby", "Cecil"]); pg.click("#t1")
    cell = lambda l, r: '#preview input[aria-label="%s, row %d"]' % (l, r)
    pg.click(cell("Username", 1)); pg.keyboard.press("Control+A"); pg.keyboard.type("Annette"); pg.click("#pvadd", delay=60); pg.wait_for_timeout(100)
    chk("first tap after an edit works", pg.evaluate("[pv.rows.length,pv.rows[0].name]") == [4, "Annette"], pg.evaluate("[pv.rows.length,pv.rows[0].name]"))
    pg.reload(); pg.wait_for_timeout(300); chk("a refresh keeps the list", pg.evaluate("pv&&[pv.rows.length,pv.rows[0].name]") == [4, "Annette"] and pg.is_visible("#preview"), pg.evaluate("!!pv"))
    pg.evaluate("sessionStorage.setItem('fcd_list','{\"rows\":[1],\"orig\":7}')"); pg.reload(); pg.wait_for_timeout(300); chk("a damaged copy of the list is ignored", pg.evaluate("!pv"))
    # preview = post
    pg.evaluate("u=>{hookNow=u}", URL); new("Loki", ["Annie", "Bobby", "Cecil"]); fresh(pg); pg.evaluate("()=>{showTab('discord');document.getElementById('dcprev').open=true}")
    pg.wait_for_function("document.querySelector('#dcprevbox img')&&/Average/.test(document.getElementById('dcprevbox').innerText)"); seen = pg.evaluate("document.getElementById('dcprevbox').innerText"); pg.evaluate("pvPost()")
    body = next((b.get("content", "") for b in st["bodies"] if "What changed" in b.get("content", "")), ""); want = [l.lstrip("+- >") for l in body.split("\n") if "points" in l and "**" not in l]
    chk("Discord preview shows what is posted", len(want) > 0 and all(l in seen for l in want) and "<t:" not in seen, (want, seen[:200]))
    pg.evaluate("localStorage.clear();sessionStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)

def g_game(pg):
    js = """async([sel,reply,gx])=>{const A=ASKERS[provider()],C=collectPictures,I=images;
      ASKERS[provider()]=async()=>reply;collectPictures=async()=>["x"];images=["x"];
      document.getElementById("gamesel").value=sel;document.getElementById("gamebox").value=gx;
      try{const p=await pickProfile("k"+"e".repeat(20));return JSON.stringify([p.game,p.extra,p.clan])}catch(e){return "ERR "+e.message}finally{ASKERS[provider()]=A;collectPictures=C;images=I}}"""
    R = lambda **k: json.dumps(k)
    for name, sel, reply, gx, game, extra in [
        ("DI: role column forced to Role", "Depth Incremental", R(clan_name="C", game_name="Other", extra_column="Last", ranks_shown=True), "", "Depth Incremental", ""),
        ("DI: junk reply still Depth Incremental", "Depth Incremental", "not json {{", "", "Depth Incremental", ""),
        ("DI: script in AI column name harmless", "Depth Incremental", R(extra_column="<img onerror=alert(1)>"), "", "Depth Incremental", ""),
        ("Gym League: AI column name kept", "Gym League", R(game_name="Zzz", extra_column="Level"), "", "Gym League", "Level"),
        ("Auto: AI game and column kept", "", R(game_name="Zzz", extra_column="Level"), "", "Zzz", "Level"),
        ("Typed name does not beat dropdown", "Depth Incremental", R(), "Mine", "Depth Incremental", ""),
        ("Auto: typed name used", "", R(), "Mine", "Mine", "")]:
        try: r = pg.evaluate(js, [sel, reply, gx])
        except Exception as e: r = "ERR " + str(e)
        try: g, x, _ = json.loads(r)
        except Exception: g, x = None, r
        chk(name, g == game and x == extra, r)
    pg.evaluate("document.getElementById('gamesel').value=''")

GROUPS = {"game": g_game, "ping": g_ping, "post": g_post, "down": g_down, "art": g_art, "box": g_box, "excel": g_excel, "secrets": g_secrets, "names": g_names, "role": g_role, "tamper": g_tamper, "links": g_links, "ai": g_ai, "xl": g_xl, "canary": g_canary, "gsheet": g_gsheet, "own": g_own, "list": g_list}
want = sys.argv[1:] or list(GROUPS)
bad = [w for w in want if w not in GROUPS]
if bad: sys.exit("Unknown group: %s. Use: %s" % (", ".join(bad), " ".join(GROUPS)))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("CHROME_PATH") or None); pg = b.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:100])); pg.route("https://discord.com/**", route)
    pg.goto("file://" + os.path.join(ROOT, "index.html")); pg.wait_for_timeout(400)
    for w in want: GROUPS[w](pg)
    chk("no page errors", not errs, errs); b.close()
print(("FAILED " if not all(out) else "ALL PASS ") + "%d/%d" % (sum(out), len(out)))
sys.exit(0 if all(out) else 1)
