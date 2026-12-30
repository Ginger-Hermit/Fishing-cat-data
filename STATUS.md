# Status

Last updated: 30 Dec 2026. Page version 1.1.235 Live at roblox-clan-tracker.pages.dev.
`tools/release.py` keeps the version and date up to date. Keep this file under 50 lines.

## What the page does
- **Home** explains the page. **Roblox clan sheet:** screenshots or video of a clan list become an Excel sheet (two AI requests: layout, then rows). An earlier sheet adds history tabs (Leaderboard, Points history, How it's worked out), no extra AI.
- Gemini is the default (free key). Anthropic works. OpenAI removed 14 Nov. After a read, an Excel-style table lets you fix cells before Download. Settings has Privacy (see and delete what is saved). Update history is in CHANGELOG.md only.
- The Log and "Copy bug report" are detailed: timings, sizes, AI token counts, errors.

## Next
- **Gemini busy** (503 "high demand"): 3 tries, the backup is gemini-3.5-flash-lite, and the first step (which game) stops after 30 seconds in all. Not tried with real Gemini.
- **Post to Discord works** (Ginger posts to a real channel). Message, table picture (drawn here, no AI) and, if ticked, the .xlsx. The preview is made by the same code as the post (`listPost`). The link is not saved unless "Remember it"; never in Log or bug report; only `discord.com/api/webhooks/...`. My own files: one Excel sheet and up to 10 pictures.
- **Fix first:** nothing from the 12 Nov break report (items 1 to 5 fixed). `tests/check.py` now scans for risky code patterns on every push.
- **Break test:** 17 Nov one extra Discord batch (down, hangs, junk reply, broken header picture) in `tools/attack.py`, 79/79 pass; 2nd batch: 404, 401, 403, 413, slow reply; 3rd: header picture uploads; 4th: odd links in the link box (ptb/canary/discordapp links refused on purpose). Ginger: no more break-test rounds.
- **Google Sheet sync:** Connect Google works (Ginger, 19 Nov; project Default Gemini Project, PUBLISHED). Each clan gets its own sheet when you post (since 30 Dec); anyone with the link can view it; a link you paste yourself is left alone. Old unused client secret (ends 4mzj) still to delete. **Ginger to check:** tap Connect Google on roblox-clan-tracker.pages.dev. If Google shows `redirect_uri_mismatch`, add `https://roblox-clan-tracker.pages.dev/` in Google Cloud, Clients, Authorised redirect URIs.
- **Deep dive 30 Dec:** 41 things found on v1.1.201, all fixed by v1.1.234 except the Google check above and the old branches below.
- **The old address doesn't wait for the tests:** in Cloudflare the `fishing-cat-data` project publishes `main` straight away; `roblox-clan-tracker` publishes `live`. Ginger to change: set that project's Production branch to `live`.
- **Later (19 Nov):** tidy up. Remove ~40 unused CSS styles (`s11`, `s12`, `c30` to `c37`, etc.; class names made in `app.js`, like `sw-dark`, are used) and element `dccol`. Delete the old `developer/before-after/` pictures.
- **Old branches (33):** 27 hold nothing that isn't on `main`. 6 hold work that is not: `ccr-f1010289-dbjyxu`, `ccr-0a09d96e-9d2nbj`, `claude/sleepy-ritchie-89vl34`, `claude/zen-franklin-04huee`, `claude/eager-bardeen-agoiz7`, `claude/focused-ptolemy-6obrir`. Delete none without asking Ginger.
- Offered, not approved: one AI request per clan run (saves ~20s on Gemini); preview tabs for Leaderboard and Points history.

## Tested
GitHub runs `check.py`, row and fuzz tests, and the page in Chrome, Firefox and Safari's engine with a pretend AI after every push. Stress results: `developer/STRESS_TEST_LOG.md`.

## Not tested
- Real Excel by eye (new clan tabs): only LibreOffice.
- A real phone by eye: iPhones no longer zooming in on boxes, Share, long screen recordings. The live `_headers` security header. "Remember my key" beyond one sighting. Real Google sign-in on the new address.

## Known limits
- Earlier sheet must be the newest one for the same clan, or history mixes (tips on page; warns on a different clan name in the file name).
- Gemini free tier: only 20 requests a day per model (12 Nov, error 429). Every retry and every clan run (2 requests) counts. A busy-model retry or a daily-limit 429 now moves to the next backup model.
- Clan: all pictures go in one request; accuracy may drop past about 20.
- LICENSE is all rights reserved, not checked by a lawyer.
- 12 Nov: page split into index.html, app.js, style.css; CSP allows no inline code or styles. Screens compared before/after; not seen on a real phone.
