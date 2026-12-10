# Progress

## Overnight run (26 Nov 2026)

The user's go-ahead: everything except the demo video, YouTube, the submission and deploying. Vercel is prepared only.

- [x] KibbleAdmin tests (22)
- [x] Live "A stolen key" on testnet through the page, 3D view (Kibble 0.000, paused after 2 s; fixed 0.150)
- [x] Discord webhook (private server "Kibble alerts", link only in the wallets file) and test message delivered
- [x] Live "A busy day" on testnet (limit 0.279 to 0.291, 8 of 8 served)
- [x] Paid API on testnet: 15 of 15
- [x] Live "A losing day" on testnet (fixed B' kept paying and lost 0.153; Kibble B paused itself 70 s after the price jump)
- [x] More tests: KibbleCore, KibbleDrawer, KibbleVault (14)
- [x] Every page, desktop and phone (no errors, no sideways scroll, 0 axe violations, custom 404); the 3D labels no longer overlap
- [x] Focused code check (API routes, CLI exits on Windows)
- [x] Vercel preparation, not deployed: [docs/deploy.md](docs/deploy.md)
- [x] Fresh-clone test (26 Nov, 07:30 IST): clone --recursive, pnpm install --frozen-lockfile, forge build, Shanghai check (12 blobs), 175/175 local tests, typecheck, web build; README and EVIDENCE updated

Deployed by the user on 26 Nov: https://kibble-two-pi.vercel.app (checked: every page, desktop and phone). Left: YouTube and the DoraHacks submission.

## Website polish (26 Nov 2026)

- [x] Square corners everywhere, polish layer (contrast, type, buttons, cards, grid), story-card pictures from the 3D replays; every page checked on desktop and phone (0 axe violations)

## The 3D demo film (26 Nov 2026)

- [x] New plain-language script, voice, original 3D world, score and sound (`video/src/film`, `video/README.md`)
- [x] Real recordings of the app on testnet on the in-film screens
- [x] Full render `video/out/kibble-film.mp4` (3:05, 1080p60, RTX 3050 about 25 min)
- [ ] The user's review (voice, music, pacing)
- [x] Uploaded to YouTube, public (since 26 Nov): https://youtu.be/87PI4CCjGYQ (linked in the README and docs/submission.md)

## Current state (26 Nov 2026)

Done, committed and pushed:
- **Contracts** (all v5.1 must-ship and should-ship items): drawer in both modes, vault, factory, earned T, cost ceiling, strikes with cooldown, brake ladder, rolling drawdown, learning period + `maxWeeklyLoss`, work credits (V1), `maxLossNow` (V3), income on fulfilment + refunds (V4), runway grants (V5), `TrackRecord` events (V6), approval, receipts, pay-once, freeze/revoke, tighten/queue/cancel, two-key `resumeNow`, gasless EIP-3009 buying.
- **Tests:** 97 Kibble tests (unit, 10 invariants over 128k calls, fuzz, hijack, 3 fork tests on real tUSD8), plus the kit's 8. All green.
- **Aevum testnet:** deployed (factory `0xea5993b2…06d2`, block 3,847,745). One Discord faucet claim (1 tQDAY + 5 tUSD8) funds everything at 0.1 scale. Two full scenario runs on chain: run 1 (20 s windows) showed windows must be longer on a real chain; run 2 (2-minute windows) shows every beat: T earned 0.200 → 0.260, bad strategy paused in 65 s, hijack paused in 4 s with 0 overbought.
- **SDK** (`@kibble/sdk`) and **agents** (`@kibble/agents`): setup with testnet share-out and `--fresh` reclaim, five scenarios, playground beats, injection page with a Claude summarizer.
- **Web app** (new design: plum/saffron/coral, Geist + Instrument Serif, Motion): dashboard with scoreboard, split screen and time-lapse; drawer pages with receipts, track record, event feed and owner/guardian controls; playground with server-side limits; How it works page. Builds clean on Next.js 16.4.5.
- **Docs:** README (judges box, deployments, web app, platform findings, limits), EVIDENCE.md (feature → test, fork run, testnet runs).

- **End-to-end test (23 Nov, local fork, no testnet gas, scripted model):** 105/105 unit+fuzz+invariant, 6/6 fork tests, all 4 packages typecheck, `setup-demo --redeploy` + `scenario all` clean (time-lapse T 2.00 → 10.00; B paused 17 s after the price jump; hijack: 0.00 overbought, paused in 12 s; W earned via work; controls incl. replayed-signature refusal and two-key resume), web production build 40/40 browser checks (desktop + phone, no errors, no sideways scroll) and all three Playground demos run through the page. Fixed: `cooldownEndsAt` reported a 1970 time before the first run.

- **Playground made judge-ready (24 Nov):** before each run it moves tUSD8 back from the supplier to the buyer and vault (EIP-3009, relayer pays the gas; tested on the fork with the supplier at 0 gas) and the owner shares its idle gas with the senders. Per-beat gas checks from fork measurements (sales rush ~11, bad strategy ~15, hijack ~6.4 milli-tQDAY at 1 gwei). Gas-left estimate on the page (34 runs on testnet balances, 24 Nov), 10 runs/day default, expected time per demo + live progress bar (learned from the last real run). Hover: grain-pour colour fill on all buttons, nothing moves. Phone header no longer sticky.

- **Demo video (24 Nov), `video/`:** 3:37, 1080p60, made in Remotion with WebGL grain fields on the GPU (ANGLE). It has four chapters (problem, idea, live on Aevum, proof), captions on every word, and an original score and sound design synthesized in Python, ducked under the narration (edge-tts, Ava) and loudness-normalised to −14 LUFS. The footage is real: a fresh testnet run of all three Playground demos on 24 Nov through the app (sales rush 4:14; bad strategy 7:27, Kibble B paused 66 s after the price jump; hijack 3:40, Kibble A overbought 0.000 and paused after 2 s, exposure 0.219 → 0.000, fixed A′ overbought 0.150 and stayed Healthy), plus the live desk and the drawer page. Scripted model, no API credits. Pipeline in `video/README.md`; raw footage and renders are not in git.

- **Real-model hijack (25 Nov):** NVIDIA-hosted models supported in `agents/src/injection.ts`. Nemotron 3 Ultra and Bolt E4B obeyed the injection in 10/10 trials; fork runs with both and one testnet run with Ultra (Kibble A overbought 0.000, paused after 2 s; fixed A′ 0.200, still Healthy). See EVIDENCE.md. The Playground is now always scripted, in code.
- **Gas topped up (25 Nov):** the owner holds 6.29 tQDAY, about 359 Playground runs.

- **Five must-do upgrades (25 Nov), all local so far:**
  1. Real AI agent (`scenario ai`): 3/3 fork shifts, 4 jobs delivered, the below-cost job refused, the poisoned page ignored.
  2. Refund loophole and two related gaps found and fixed; 12 new tests (123 pass: 117 local, 6 fork).
  3. Owner's assistant (`/assistant`), tested on live testnet data.
  4. Outside agents: guide, issue form and `/agents` list are ready. **No outside agent has run yet.**
  5. Connect: SDK helpers, `pnpm kibble`, `/connect`, docs/connect-your-agent.md.

- **Redeployed (25 Nov):** fixed contracts on testnet, factory `0x296a2e00…2afe`; old drawers revoked. Every scenario and the AI shift ran (docs/runs/testnet-v2-2026-11-26.txt). T stayed at 0.200 over 10 windows because windows fell under the activity floor; after lowering A's floor to 0.016, five more windows took T to **0.272** (setup now uses a lower floor on testnet; only A's live floor was changed).
- **Improvements 6-14 (26 Nov):** stronger fixed opponent and attack table (`make attacks`), 120-agent simulation (`make sim`), who-paid panel on drawer pages (`buyerStats`), pay-per-request API (`paid-api`), worked example, alerts (`alerts`; Discord webhook, or the console), security notes (Slither, coverage, threat model), error-path tests, accessibility pass.
- **Tests:** 181 pass (175 local, 6 fork); 167 are Kibble's. Every Kibble contract has 100% line coverage; branches 89-100%.

- **UI made understandable (26 Nov):** animated two-lane story (live runs, instant replays, guided `/tour`), a plain “why” for every agent, plain names and hints, three-card owner controls with a guided two-key restart (signatures survive account switches and reloads), corrected landing claims. Checked: nine wallet checks on the fork with a simulated wallet, a live Playground run on the fork, 0 axe violations on desktop and phone. Replays are recorded on the fork and say so.

- **3D film (26 Nov):** `/tour` plays by itself in real-time 3D with narration, score, captions and chapters (2:16), and “Try it” plays the three stories in 3D one after another. Comparisons use the recorded fork runs and say so; the explaining parts are marked “How it works”. 31-68 fps on Intel integrated graphics. Browsers block sound until a visitor clicks, so a direct visit starts silent with captions and a “Turn on the voice” button.

Not done:
- `/connect` was tested with a real wallet on testnet by the author on 26 Nov (vault, drawer, approve, fund: all fine; not an outside tester).
- Outside testers: none yet.
- **Video (#15), last:** re-record on the new drawers, finish or revert the uncommitted real-model scene, update "97 tests" and every number and address. Don't render until then.
- **Hosting**, YouTube upload, DoraHacks submission.

## Hero backdrop (29 Nov 2026)
- [x] New favicon (pellets stacked into a rising limit)
- [x] Hero background redone as a technical drawing: purple glow removed (flat plum + grain), edge rulers, wide grid, registration marks, a dimension line with Agent A's earned limit T and a bracket with its max weekly loss (both read from the chain), and an "On chain" strip with the demo drawers' latest receipts and states (`Drawing.tsx`, `ChainStrip.tsx`). Checked on desktop and phone, live on Vercel.

## Live runs on the hosted site (1 Dec 2026)
- [x] Live-run server on Railway (`kibble-live`, trial credit, https://kibble-live-production.up.railway.app): a second copy of the app with the seven demo keys (testnet only; no model key or webhook). Vercel still holds no keys; its Playground calls this server (`web/next.config.ts`, `PLAYGROUND_ALLOWED_ORIGINS`). Redeploys only when the run code changes (`railway.json`).
- [x] Three runs started from the Vercel page as a judge would: busy day 8 min, losing day 11.5 min (Kibble B paused 235 s after the price jump), stolen key 6 min (Kibble 0.000, fixed 0.150). EVIDENCE.md has the transaction links.
- [x] Page fixes found on the way: the run buttons come back after the cooldown, a short server blip no longer hides a run, a background tab keeps following the run, real run lengths on the buttons.
- [ ] Check Railway's credit use after a day (expected about $0.15/day). After the hackathon: delete the `kibble-live` project.

## Be the thief (2 Dec 2026)

Judges asked "is the demo scripted?": the three runs follow a fixed plan, so the Playground now has a part that isn't. **Be the thief** (`/playground#thief`): the visitor holds Agent A's key, picks the payee (the thief, the approved supplier, or any address) and the amount, and the server sends that payment from both A_FIXED and A. Each answer is the contract's, with its transaction link; seconds per try.
- Checked on the testnet from the hosted site (2 Dec): the automatic two-key resume ran first (Kibble was left braked by a run), then 0.05 to the supplier twice: the fixed wallet paid once, then "over this supplier's cap for the window"; Kibble refused both ("over the cost ceiling").
- Found and fixed while testing: A_FIXED had only 0.018 tUSD8 left (drained by earlier hijack runs), so it refused too and the contrast was lost. The owner now tops its reserve up to 0.3 when it falls under 0.1 (`topUpFixed` in `agents/src/upkeep.ts`, `fundAllowance`, no contract change).
- My network here (2 Dec) intercepts TLS (Fortinet), so local tools can't reach the testnet RPC; test against Railway or a local anvil instead.

## Next steps (as of 27 Nov)
Done: hosted on Vercel, contracts verified, film public on YouTube, submission text in `docs/submission.md`.
1. The user submits on DoraHacks from `docs/submission.md` (by 10 Dec; deadline 11 Dec 08:00 UTC).
2. Optional: verify a phone on YouTube, then upload the three thumbnails (custom thumbnails need it).
3. Optional: two or three outside testers on testnet, listed honestly in EVIDENCE.md.
4. Demo Day (15 Dec 06:00 UTC, if top 5): rehearse.

## Field check and upgrades (10-11 Dec 2026)
- 152 builds were in at 18:53 UTC on 10 Dec; **Kibble was not yet submitted** (deadline 11 Dec 08:00 UTC). Review kept outside this public repo: `D:\Projects\3-Ideas-and-Research\qday-ideas\field-review-2026-12-11.md`.
- [x] Submission text: card line, fastest proof first, one concrete buyer, "not a credit line".
- [x] Smart-account agent through QDay's bundler on testnet (`smart-agent`): Kernel v3.1 account, own drawer `0x497f…865A`; a purchase with no sale behind it refused, one backed by a sale paid, a thief's UserOperations refused until the drawer paused (0.000 taken). EVIDENCE.md has every transaction.
- [x] Demo agents registered in QDay's ERC-8004 registry: #1881 A, #1882 B, #1883 smart account (`register-8004`).
- [x] Agents and SDK typecheck; web production build passes.
- [ ] **Submit on DoraHacks** from `docs/submission.md` before 08:00 UTC.
- Keep Vercel and Railway up until results (Demo Day 15 Dec).

## Testnet notes
- Gas per full run: ~0.05 tQDAY (agent A), ~0.07 (buyer), ~0.03 (agent B). The Discord faucet allows one claim per account and per address (don't use a second account); the web faucet gives 5 tQDAY per 24 h to addresses holding mainnet ETH, USDT or USDC.
- After `setup-demo --fresh`, rebuild the web app: it imports `deployments/44005.json` at build time.

## Owner test and last fixes (11 Dec 2026, ~00:10-01:15 IST)
- The author ran `/connect` and the drawer controls from a browser wallet on testnet (not an outside tester): vault + cash box `0xe62efAd694aBF8a60fF12F42202dDB4677f06190` created and funded 0.200 tUSD8, stopped (block 5,360,399), two-key restart (block 5,360,431). Test funds: 0.2 tQDAY from the demo owner, 0.3 tUSD8 from the demo supplier.
- Four page bugs it found, fixed in `f2865a5` and live on Vercel: supplier field filled in instead of a grey placeholder; a warning (and disabled buttons) when the connected account has no tQDAY for fees; a wallet request dropped on an account switch no longer leaves a button stuck (plus "Stop waiting"); odometer numbers copy and read as plain text.
- Field review items done: card line and link order in `docs/submission.md`, README bundler and ERC-8004 lines reworded.
- Next: the user submits on DoraHacks from `docs/submission.md` before 13:30 IST.
