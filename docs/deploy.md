# Deploying the web app

## Vercel (no keys)

Live at [kibble-two-pi.vercel.app](https://kibble-two-pi.vercel.app) since 26 Nov 2026, with these settings. Checked after deploy: every page on desktop and phone, no errors, 0 axe violations; the Playground API answers "switched off" and the assistant answers without a model key.

The film, the replays, the live dashboard, drawer pages, Connect and the assistant's built-in answers all work without a server key. This is the set-up to put online.

1. **New Project → Import** the GitHub repo.
2. **Root Directory:** `web`. Leave "Include files outside the root directory" on: the app imports `deployments/44005.json` and the workspace packages (`packages/kibble`, `agents`) from the repo.
3. Framework: Next.js (detected). Install and build commands: the defaults (pnpm is picked up from `pnpm-lock.yaml`). Node.js 22 or later.
4. **Environment variables:** none are required. Optional: `NEXT_PUBLIC_WC_PROJECT_ID` (WalletConnect for phone wallets).
5. Deploy, then check it logged out: `/`, `/tour` (with sound), `/playground` (replays), `/live`, a drawer page, `/connect`, `/assistant`.

**Don't** set `KIBBLE_PLAYGROUND`, `KIBBLE_WALLETS` or any private key there. “Run it for real” keeps its state (the run in progress, the daily limits) in the server's memory, so it needs one long-running server, not serverless functions. Vercel builds send the Playground's live runs to that server (`LIVE_RUN_SERVER` in `web/next.config.ts`; `NEXT_PUBLIC_PLAYGROUND_URL` overrides it). If it doesn't answer, the page offers the recorded runs only.

`KIBBLE_ASSISTANT` stays unset unless the model provider's terms allow a public demo on your key; the limits in `/api/assistant` are kept per server instance.

Checked locally (26 Nov 2026) the way Vercel runs it: `next start` with no keys and no wallet file; every page loads on desktop and phone, no errors, no sideways scroll, 0 axe violations; the playground API answers “switched off” and the assistant answers from the chain.

## The live-run server (Railway)

Since 1 Dec 2026 the hosted Playground's “Run it for real” buttons are served by a second copy of the app on Railway, [kibble-live-production.up.railway.app](https://kibble-live-production.up.railway.app/api/playground), which holds the demo keys. Vercel still holds none.

- **Project** `kibble-live`, one service built from this repo's `main` branch. `railway.json` sets the build (`pnpm --filter web build`), the start (`pnpm --filter web start`), a health check on `/api/playground`, and redeploys only when the run code changes (`watchPatterns`), so editing a page never cuts a run short.
- **Variables:** the seven demo keys (`OWNER_`, `GUARDIAN_`, `AGENT_A_`, `AGENT_B_`, `SUPPLIER_`, `BUYER_`, `RELAYER_PRIVATE_KEY`; test wallets only, set from the wallets file with `railway variable set NAME --stdin`, never typed or printed), `KIBBLE_PLAYGROUND=on`, `PLAYGROUND_RPC_URL=https://rpc-test.qday.info`, `PLAYGROUND_ALLOWED_ORIGINS=https://kibble-two-pi.vercel.app,https://kibble-live-production.up.railway.app`, `TRUSTED_IP_HEADER=x-real-ip`. The model key and the Discord webhook are not there: the Playground's model is always scripted.
- **Who may start a run:** a browser on an allowed site; any other site gets a 403. The usual limits apply: one run at a time, 60 s between runs, 3 per visitor and 10 per day.
- **Be the thief** (`/api/playground/thief`) runs on the same server with the same keys and origins: one try at a time, never during a run, 20 tries per visitor and 150 a day (`PLAYGROUND_THIEF_PER_IP_PER_DAY`, `PLAYGROUND_THIEF_PER_DAY`). A try is two payments (about 0.0005 tQDAY of gas). Its upkeep lines (gas, fixed-drawer refills) are in the Railway log with a `[thief]` prefix.
- **Cost:** Railway's trial credit; about $0.15 a day for the memory. When it runs out, only live runs stop: the page falls back to the recordings.
- **Turning it off:** delete the `kibble-live` project on Railway. Nothing else changes.

## Any long-running server (live runs)

For “Run it for real” on your own machine, run `next start` with the demo keys (test wallets only):

```bash
pnpm install && pnpm --filter web build
cd web && KIBBLE_PLAYGROUND=on KIBBLE_WALLETS=/path/outside/the/repo/.env npx next start -p 3000
```

Limits default to 60 s between runs, 3 per visitor and 10 per day; one run costs about 0.015 tQDAY of testnet gas. Behind a proxy, set `TRUSTED_IP_HEADER` to the header it sets with the client's IP.
