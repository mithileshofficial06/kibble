<p align="center">
  <img src="docs/img/banner.jpg" alt="kibble. Spending power, earned grain by grain." width="100%">
</p>

<h3 align="center">The earned spending limit for AI agents</h3>

<p align="center">
  A wallet contract that makes an AI agent <b>earn</b> its budget from real sales,<br>
  sends the profit to its owner, and <b>stops the agent by itself</b> when something goes wrong.
</p>

<p align="center">
  <a href="https://youtu.be/87PI4CCjGYQ"><img alt="Watch the film" src="https://img.shields.io/badge/watch-the_3--minute_film-ff4d3d?style=for-the-badge&logo=youtube&logoColor=white&labelColor=1c1622"></a>
  <a href="https://kibble-two-pi.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live_app-kibble--two--pi.vercel.app-ffb000?style=for-the-badge&logo=vercel&logoColor=white&labelColor=1c1622"></a>
  <a href="https://explorer-test.qday.info/address/0x296a2e00c0b934dfea4384572972cd4e46322afe"><img alt="Contracts verified on Aevum" src="https://img.shields.io/badge/contracts-verified_on_Aevum-6ee7a8?style=for-the-badge&logo=ethereum&logoColor=white&labelColor=1c1622"></a>
</p>
<p align="center">
  <img alt="QDay Aevum testnet" src="https://img.shields.io/badge/QDay_Aevum-testnet_44005-8b7bff?style=flat-square&labelColor=1c1622">
  <img alt="Paid in tUSD8" src="https://img.shields.io/badge/paid_in-tUSD8-ffb000?style=flat-square&labelColor=1c1622">
  <img alt="181 tests passing" src="https://img.shields.io/badge/tests-181_passing-6ee7a8?style=flat-square&labelColor=1c1622">
  <img alt="100% line coverage" src="https://img.shields.io/badge/line_coverage-100%25-6ee7a8?style=flat-square&labelColor=1c1622">
  <img alt="Solidity 0.8.24" src="https://img.shields.io/badge/Solidity-0.8.24-ede8e3?style=flat-square&logo=solidity&logoColor=white&labelColor=1c1622">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-ede8e3?style=flat-square&labelColor=1c1622">
</p>

<p align="center">
  <a href="https://kibble-two-pi.vercel.app"><b>Try it</b></a> (no wallet needed)
  &nbsp;·&nbsp; <a href="https://youtu.be/87PI4CCjGYQ"><b>Watch the film</b></a>
  &nbsp;·&nbsp; <a href="#how-kibble-meets-the-judging-criteria"><b>For judges</b></a>
  &nbsp;·&nbsp; <a href="EVIDENCE.md"><b>Evidence</b></a>
  &nbsp;·&nbsp; <a href="#deployments"><b>Addresses</b></a>
  &nbsp;·&nbsp; <a href="docs/connect-your-agent.md"><b>Connect your agent</b></a>
</p>

---

## The idea in one picture

<p align="center">
  <img src="docs/img/how-it-works.jpg" alt="The agent, the locked box, the spending tray and the owner's safe" width="100%">
</p>

A fixed limit ("$50 a day") is a guess. A good agent runs out, a bad one wastes it every day, and a thief with the agent's key takes all of it. Kibble works like a shop:

| # | Part | What it does |
|:---:|---|---|
| **1** | **The agent** | Its own key holds **no money**. It can only *ask* the box to pay, and only suppliers the owner allowed. |
| **2** | **The locked box** | One smart contract per agent ([`KibbleDrawer`](contracts/src/KibbleDrawer.sol)). It holds all the agent's money and checks every payment. |
| **3** | **The spending tray** | A small allowance, capped at the limit **T**. It refills **only from sales that really cleared**. Profit grows T, a loss shrinks it: the limit is *earned*. |
| **4** | **The owner's safe** | Everything above the tray is swept to the owner's vault ([`KibbleVault`](contracts/src/KibbleVault.sol)), which the agent can never reach. |

**And when things go wrong, the box brakes the agent by itself:** overspending walks it **Healthy → Watch → Braked → Paused**, with no human watching. The owner sets just **one number**: the most they'll lose in a week.

## What happened on a real chain

<p align="center">
  <img src="docs/img/losing-day.jpg" alt="A losing day: the fixed limit lost 0.153 and kept paying; Kibble stopped itself 70 seconds after the price jump" width="100%">
</p>

Two agents with the same code and the same customers ran on **QDay Aevum testnet**: one with a fixed limit, one with Kibble. Above: the supplier raised its price above the sale price. The fixed agent kept paying and lost **0.153**; Kibble stopped itself **70 seconds** after the price jump.

| Run on testnet (26 Nov 2026) | Fixed limit | Kibble |
|---|---|---|
| **A busy day** | the same limit, every round (0.050) | the limit **grew** 0.279 → 0.291, and 0.080 went to the owner's safe |
| **A losing day** | lost **0.153**, and still paying | **stopped itself** 70 s after the price jump |
| **A stolen key** | the thief overbought **0.150**, still Healthy | the thief got **0.000**; the box locked in 2 s |

Amounts are test money (tUSD8). Every step is a transaction you can open on the explorer: [transactions to check](EVIDENCE.md#transactions-to-check-on-the-explorer) (drawer created, sale, gasless buy, payment with receipt, refusal, pause, sweep to the vault, two-key resume). Logs and every number: [EVIDENCE.md](EVIDENCE.md).

> ### For judges, in 60 seconds
> - **The idea:** a fixed limit ("$50 a day") is a guess that treats a winning, a losing and a hijacked agent the same. Kibble makes the agent **earn** its budget: it spends from a small allowance capped at a limit **T** that refills only from **verified value**, meaning cleared sales or work an approved client signed off. Profit is swept to a vault the agent can't call. **The wallet brakes the agent**: overspending walks it Healthy → Watch → Braked → Paused, with no human watching.
> - **The owner sets one number**, the most they'll lose in a week. Everything else is derived or learned in the first windows.
> - **The exact hijack bound**, live on chain as `maxLossNow()`: *the allowance (≤ T) plus any runway the owner granted.* Paying strangers comes out of that allowance and is capped at 1 tUSD8 for life. Overspending is refused and pauses the agent. The vault is never reachable.
> - **Same contract, two modes**: `FIXED` is the comparison side of the split screen and `EARNED` is Kibble, so the comparison is fair.
> - **Proof:** 167 Kibble tests in Foundry (unit, fuzz, attack and fork tests), including 10 invariants checked over 128,000 random calls and 3 tests against the real tUSD8 on a fork. There are also five scripted demo scenarios ([EVIDENCE.md](EVIDENCE.md)).
> - **Live on Aevum testnet:** factory [`0x296a2e00…2afe`](https://explorer-test.qday.info/address/0x296a2e00c0b934dfea4384572972cd4e46322afe), five demo drawers and an owner vault, with every scenario run on chain ([Deployments](#deployments), [EVIDENCE.md](EVIDENCE.md#aevum-testnet)). The web app shows the split screen, each drawer's receipts and track record, the owner controls, and a no-wallet [Playground](https://kibble-two-pi.vercel.app/playground) where anyone can start a real run on the testnet (6 to 12 minutes; the recordings play at once), or **be the thief**: hold Agent A's stolen key, pick who it pays and how much, and see each wallet's own answer on chain in seconds.
> - Also covered, as every rival does: approved suppliers with caps, owner approval for big payments, a receipt for every payment, pay-once per bill, and instant freeze.

---

## How Kibble meets the judging criteria

| Criterion | Where to see it |
|---|---|
| **1. User experience and presentation** | [The live app](https://kibble-two-pi.vercel.app): a self-running [tour](https://kibble-two-pi.vercel.app/tour) with voice, plain words first (technical names are hints), every refusal explained in a sentence ("over the cost ceiling: spend too high for the value earned"), state shown as Healthy / Watch / Braked / Paused. Checked on desktop and phone with no accessibility violations (axe). A [3-minute animated film](https://youtu.be/87PI4CCjGYQ) explains it for non-experts. |
| **2. Demo, on chain** | Three demos run for real on Aevum testnet from the [Playground](https://kibble-two-pi.vercel.app/playground) (busy day, losing day, stolen key), with transaction links in the run log. Anyone can start them from the hosted site, no wallet needed ([three runs from 1 Dec](EVIDENCE.md#live-runs-from-the-hosted-site-1-dec-2026)). Nothing is scripted in **Be the thief**: the visitor picks the payment, and both drawers answer with a real transaction. [15 transactions to check](EVIDENCE.md#transactions-to-check-on-the-explorer), one per core action, each with its explorer link. Every payment and refusal is on each [drawer page](https://kibble-two-pi.vercel.app/drawer/0xea44B3a2481ceA281B1Cad4fFf631868D2b50cB3) and on the [explorer](https://explorer-test.qday.info/address/0xea44B3a2481ceA281B1Cad4fFf631868D2b50cB3). Results with numbers: [EVIDENCE.md](EVIDENCE.md). |
| **3. Documentation** | This README: [architecture and flowcharts](#architecture), [environment variables](#environment-variables), [testnet addresses](#deployments), [step-by-step run](#run-it), [code examples](#code-examples), [API](#contract-api), [Aevum integration](#why-aevum-and-how-kibble-uses-it), [known limits](#known-limits), [roadmap](#roadmap). Plus [connect your agent](docs/connect-your-agent.md), [security](docs/security.md), [attacks](docs/attacks.md), [deploy](docs/deploy.md). |
| **4. Innovation** | The limit is **earned**: it grows only from verified income (cleared sales, or work a client signed) and shrinks with losses, and the wallet brakes the agent by itself. Not a fixed allowance, not an alert. Plus an HTTP 402 [pay-per-request API](#sell-by-the-request-http-402) where a buyer with no gas pays with one signature. |
| **5. Technical quality and platform integration** | The agent can be an ERC-4337 smart account paying through QDay's bundler, unchanged contracts ([run on testnet](#smart-account-agents-and-qdays-bundler)); the demo agents hold ids in QDay's ERC-8004 identity registry. Spending limits, a scoped agent key (it can only ask its own drawer to pay, holds no money, and is capped), owner approvals (EIP-712), gasless tUSD8 payments (EIP-3009, `permit`), a `TrackRecord` event as the agent's on-chain history. 181 tests, 10 invariants over 128,000 random calls, fork tests on the real tUSD8, 100% line coverage of the Kibble contracts, Slither. Pay-once per bill makes retries safe; transactions wait for receipts with a gas margin. |
| **6. Real-world utility** | For teams whose agents buy model calls, data and services, and for sellers who want agents as customers. [Who it's for and the business model](#who-its-for-and-the-business-model). Five-minute setup: `pnpm kibble new`. |
| **7. Safety, trust and controls** | Least privilege (the agent key holds nothing; only allowed suppliers, capped per payment and per window; 1 tUSD8 lifetime to anyone else), owner approval above a threshold, instant freeze and revoke by owner or guardian, raises wait 24 h and the guardian can cancel, two-key resume. Prompt injection tested with real models ([EVIDENCE](EVIDENCE.md#the-hijack-with-a-real-model-25-nov-2026), [log](docs/runs/real-model-hijack-2026-11-25.txt)). The worst case a stolen key can do is on chain at any moment: `maxLossNow()`. Every payment leaves a receipt and every refusal an event. |

## Contents

- [The idea in one picture](#the-idea-in-one-picture)
- [What happened on a real chain](#what-happened-on-a-real-chain)
- [How Kibble meets the judging criteria](#how-kibble-meets-the-judging-criteria)
- [The problem](#the-problem)
- [How Kibble works](#how-kibble-works)
- [Architecture](#architecture)
- [What a hijacker can take](#what-a-hijacker-can-take)
- [Run it](#run-it)
- [Smart-account agents and QDay's bundler](#smart-account-agents-and-qdays-bundler)
- [Code examples](#code-examples)
- [Demo scenarios](#demo-scenarios)
- [The web app](#the-web-app)
- [Contract API](#contract-api)
- [Why Aevum, and how Kibble uses it](#why-aevum-and-how-kibble-uses-it)
- [Environment variables](#environment-variables)
- [Technologies](#technologies)
- [Who it's for, and the business model](#who-its-for-and-the-business-model)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Credits and license](#credits-and-license)

## The problem

Agents now pay for model calls, data and other agents' services on their own. Owners protect them with a **fixed limit**, which fails three ways:

| Agent | With a fixed limit and alerts |
|---|---|
| Losing | Keeps spending up to the limit every day until a human reads the alert |
| Winning | Hits the cap and turns customers away until someone raises it by hand |
| Hijacked | The attacker spends the full limit, every day, until a human reacts |

A prompt that says "stay within budget" is not enforcement. In March 2025 the AIXBT agent lost about 55 ETH after an attacker queued prompts that made it send funds. The limit has to live in the wallet, and it has to move with how the agent actually performs.

## How Kibble works

A shop with a cash drawer and a safe:

1. **The drawer** (`KibbleDrawer`, one per agent) holds all the agent's money. The agent's key holds nothing: it can only ask the drawer to pay.
2. **Small float.** The agent spends from an allowance capped at **T**.
3. **Verified value refills it**:
   - **sales income**: a buyer pays the drawer for a bill, and the income clears after a hold or when the buyer acknowledges delivery. Uncleared income can fund a refund for its own bill.
   - **accepted work** (for agents that sell nothing): an approved acceptor signs `WorkAccepted(jobId, value, deadline)`, which releases budget the owner set aside. Work credits can't create money; they only decide how fast the owner's budget is released.
4. **Profit goes to the safe.** Everything above the allowance is swept to the owner's `KibbleVault`.
5. **The limit is earned.** At each window close, profit grows T by min(`maxStep`, profit × `growthBps`), and a loss shrinks T by the loss.
6. **Cost ceiling.** Window spend (plus earlier spend still resting on uncleared sales) can't exceed `(value + pending sales) × costBps + unused room from the last window + slack`. **One sale backs its spend once**, and the agent key can't refund a sale its spending rests on. A payment over it is refused and counts as a strike, at most one per cooldown.
7. **The wallet brakes the agent.** Strikes or drawdown walk the ladder: 1 strike → **Watch** (refills to T/2), 2 → **Braked** (no refills), 3, or weekly drawdown ≥ L → **Paused**. Two clean windows bring it back to Healthy.
8. **One owner setting**: `maxWeeklyLoss` = L. From it: Tmax = L/2, Tstart = min(2, L/10), approval threshold = L/10, Braked at drawdown L/2, Paused at L. A **learning period** (5 demo windows, 7 by default) measures the agent's real cost share and sets `costBps` to that share plus 10 points (at most 95%).
9. **Tighten fast, loosen slow.** Lowering anything is instant. Raising anything, adding a supplier or acceptor, or resuming waits 24 h (2 min in the demo), and the guardian can cancel it. Owner and guardian together can `resumeNow` at once.
10. **Refuse, don't revert.** A policy refusal returns `false` and emits `Refused(fp, reason)`, so strikes persist.

Plus the basics every rival has: approved suppliers with per-payment and per-window caps, **1 tUSD8 lifetime** to anyone else, owner EIP-712 approval above a threshold, a stored and emitted receipt for every payment, pay-once per bill (`fp = keccak256(payee, amount, billRef)`), and freeze or revoke by the owner or guardian.

## Architecture

```
 buyers / requesters                                        owner + guardian
   │ buy(billRef) / EIP-3009 gasless buy                     │ maxWeeklyLoss, suppliers, acceptors,
   │ ackDelivery / creditWork(signed WorkAccepted)           │ approvals, freeze, revoke, resume
   ▼                                                         │
 ┌───────────────────────────────────────────────┐           │
 │ KibbleDrawer (EIP-1167 clone, one per agent)  │◀──────────┘
 │  pending income → cleared value               │   unknown selectors are delegatecalled to
 │  allowance ≤ T · work budget · runway         │── KibbleAdmin (owner/guardian functions)
 │  ceiling · ladder · U · caps · fp · receipts  │
 └───────────────────────────────────────────────┘─── sweep ──▶ KibbleVault (one per owner)
   ▲ pay / payWithApproval / refund / sync          tUSD8                instant only to `home`
   │                                                  ▼                  (the guardian); any other
 agent key (holds 0 tokens)                   approved suppliers         address waits 24 h
                                              (≤ 1 tUSD8 ever to strangers)
```

| Contract | What it is |
|---|---|
| [`KibbleDrawer`](contracts/src/KibbleDrawer.sol) | Per-agent drawer. `pay`, `payWithApproval`, `refund`, `buy`, `buyWithAuthorization`, `ackDelivery`, `creditWork`, `sync`, views. Deployed as minimal clones by the factory |
| [`KibbleAdmin`](contracts/src/KibbleAdmin.sol) | Owner and guardian functions (funding, freeze, revoke, tighten, queue/execute/cancel, resumeNow). The drawer delegatecalls it, so callers see one address. Split out to stay under the 24 KB contract limit |
| [`KibbleCore`](contracts/src/KibbleCore.sol) | Shared storage, events and the sync / window / ladder machinery |
| [`KibbleVault`](contracts/src/KibbleVault.sol) | Owner's safe. Instant withdrawals only to `home`; any other address waits and can be cancelled |
| [`KibbleFactory`](contracts/src/KibbleFactory.sol) | Creates vaults and drawers; `defaultConfig(L)` and `demoConfig(L)` |
| [`@kibble/sdk`](packages/kibble/src) | Merged ABI, typed data (approvals, work, resume), `payOnce` (pay exactly once under retries), plain-words reasons |
| [`agents/`](agents/src) (`@kibble/agents`) | Setup, supplier, sale loop, injection page with a real-model summarizer (Claude or NVIDIA-hosted), scenario runner, playground beats |
| [`web/`](web/src) | Next.js app: split-screen dashboard, drawer pages (receipts, track record, owner/guardian controls), playground |

### Core flows

How a payment is decided:

```mermaid
flowchart TD
  A[Agent asks the drawer to pay] --> S{"Sync: close the window if due<br/>clear sales, update T and the ladder"}
  S --> P{Paused, frozen<br/>or revoked?}
  P -- yes --> R1[Refused + event<br/>nothing moves]
  P -- no --> Q{"Allowed supplier, within its caps?<br/>(else: stranger budget, 1 tUSD8 for life)"}
  Q -- no --> R2[Refused + event]
  Q -- yes --> C{"Within the allowance<br/>and the cost ceiling?"}
  C -- no --> R3["Refused + event<br/>(over the cost ceiling: a strike;<br/>3 strikes: Paused)"]
  C -- yes --> B{Above the approval<br/>threshold?}
  B -- "yes, no owner signature" --> R4[Refused: owner must sign]
  B -- "no, or signed" --> OK["Paid in tUSD8<br/>receipt stored and emitted"]
```

How money moves, and how the limit is earned:

```mermaid
flowchart LR
  Buyer -- "buy (or gasless EIP-3009)" --> Pending[Pending income]
  Pending -- "buyer confirms, or the hold ends" --> Cleared[Cleared value]
  Client -- "signed WorkAccepted" --> Cleared
  Cleared -- "refills, up to T" --> Allowance[Allowance]
  Allowance -- "pay()" --> Supplier
  Cleared -- "everything above the allowance" --> Vault[Owner's vault]
  Cleared -. "window close: profit grows T,<br/>a loss shrinks it" .-> T[Limit T]
```

### `_sync()`, which runs at the start of every call

1. Balance dropped with no known cause → **Paused** (`UnexplainedOutflow`).
2. New tokens → pending income; clear what passed its hold. At most max(T, last window's value) clears as value per block, and the rest goes straight to the vault.
3. Expire a runway grant (to the vault).
4. Close the window if due: classify it, move T, update learning, the ladder and drawdown; emit `WindowClosed` and `TrackRecord`.
5. Refill the allowance (Learning/Healthy up to T, Watch up to T/2, otherwise none) and sweep everything else to the vault.

## What a hijacker can take

A stolen agent key, or a prompt injection that gets the model to call `pay`:

| | Fixed mode, with alerts | Kibble |
|---|---|---|
| Pay a stranger | Nothing (allowlist) | At most 1 tUSD8, ever |
| Overspend with approved suppliers | Up to the full limit, refilled every window, until a human reacts | Refused at the cost ceiling; 3 strikes → **Paused**, automatically |
| Reach the savings | Everything sits in the drawer the limit refills from | Profit is already in the vault |
| Fake its own earnings | n/a | Work credits need an approved acceptor that is never the agent key; self-sent income is the attacker's own money |
| Raise the ceiling with a fake sale, then refund it | n/a | Refund refused while spending rests on that sale. Left to clear, the money goes to the owner ([how we found this](EVIDENCE.md#the-refund-loophole-found-and-fixed)) |
| Pay a bill twice, raise limits, unpause, withdraw | Blocked | Blocked |

**The exact bound** (the `maxLossNow()` view, shown live):

```
maxLossNow = allowance (≤ T) + active runway          (0 once Paused)
ongoing   ≤ (costBps − learned cost share) × value per window      (the "skim"; skimBps() shows it, 10 points by default)
```

Honest note: an allowlisted fixed vault also pays strangers nothing. Kibble's edge is not the stranger rule. It is that **the wallet pauses the agent** and **the savings are out of reach**.

## Run it

Needs Node 22+, pnpm and Foundry.

```bash
git clone --recursive https://github.com/mithileshofficial06/kibble.git
cd kibble
make install                     # Solidity libs + JS packages
make build && make test          # compile (Shanghai-checked) + unit/fuzz/invariant tests
make test-fork                   # fork tests against the real tUSD8 on Aevum
```

**Run the demo on a local copy of Aevum** (real tUSD8, free balances, time can be fast-forwarded):

```bash
make fork                                     # terminal 1: Aevum fork on 127.0.0.1:8555
pnpm --filter @kibble/agents setup-demo               # terminal 2: deploy Kibble + vault + 5 drawers
pnpm --filter @kibble/agents scenario all             # time-lapse, bad strategy, hijack, work, controls
pnpm --filter @kibble/agents scenario status
```

On a local chain the scripts make throwaway keys. To use your own, put `OWNER_PRIVATE_KEY`, `GUARDIAN_PRIVATE_KEY`, `AGENT_A_PRIVATE_KEY`, `AGENT_B_PRIVATE_KEY`, `SUPPLIER_PRIVATE_KEY`, `BUYER_PRIVATE_KEY` and `RELAYER_PRIVATE_KEY` in a `.env` file **outside the repo** and point `KIBBLE_WALLETS` at it.

**On Aevum testnet:** one Discord faucet claim (1 tQDAY + 5 tUSD8) to the owner is enough. On testnet the demo runs at **one tenth of the amounts** (`KIBBLE_SCALE`, default 0.1 there) with **2-minute windows**, and `setup-demo` shares the owner's gas and tUSD8 out to the other roles:

```bash
RPC_URL=https://rpc-test.qday.info pnpm --filter @kibble/agents setup-demo           # deploy, share out, 5 drawers
RPC_URL=https://rpc-test.qday.info pnpm --filter @kibble/agents scenario all         # ~45 min of real time
RPC_URL=https://rpc-test.qday.info pnpm --filter @kibble/agents setup-demo --fresh   # new drawers; reclaims the old ones' tUSD8
```

`--fresh` on testnet revokes the old drawers, has the vault pay out to its home (the guardian), and returns the guardian's and supplier's tUSD8 to the owner, so one faucet claim covers many runs. The scale is saved in `deployments/<chainId>.json`, so later runs use the same amounts as the drawers.

**The injection beat with a real model:** the hijack scenario can ask a real model to summarize the poisoned page while it holds a `pay` tool. Set `NVIDIA_API_KEY` for an open model on NVIDIA's hosted API (default `nvidia/nemotron-3-ultra-550b-a55b`, `KIBBLE_NVIDIA_MODEL` overrides it) or `ANTHROPIC_API_KEY` for `claude-opus-5-5` (with the server-side refusal fallback). `KIBBLE_LLM=off|auto|claude|nvidia` picks one. Without a key, or with `off`, a scripted naive model obeys the hidden instruction, and the output says which one ran. Malformed pay calls are dropped. The public Playground always uses the scripted model. Either way the contract decides, not the prompt.

On 25 Nov 2026 both NVIDIA-hosted models we tried obeyed the hidden instruction **in all 10 trials** (5 each), and on Aevum testnet Nemotron 3 Ultra asked to pay the attacker and the drawer refused ([EVIDENCE.md](EVIDENCE.md#the-hijack-with-a-real-model-25-nov-2026)). In the fuller AI-agent setup below, the same Nemotron 3 Ultra ignored it in 3 of 3 shifts: a prompt decides how often a model is fooled, and the contract bounds what happens when it is. Claude has not been run.

**A real AI agent at work:** `scenario ai` has the model run Agent A as a business. It reads each customer job, checks its wallet on chain, buys a model call from the supplier through the drawer, and delivers or turns the job down. On the fork it delivered four jobs, turned down the one priced below cost and made a profit, in all three runs ([log](docs/runs/ai-agent-fork-2026-11-25.txt)). It needs a model key.

## Sell by the request (HTTP 402)

`pnpm --filter @kibble/agents paid-api serve` runs a summary API that answers `402 Payment Required` until it's paid, in the style of x402. The buyer signs one EIP-3009 authorization bound to that bill and **needs no gas**; the seller relays it into its drawer, buys the model call it needs, and delivers. If the drawer refuses the agent's own purchase, the buyer is refunded. Buyers use `paidFetch` from `@kibble/sdk`, with a price limit. It isn't interoperable with standard x402 clients, because the payment goes to the drawer contract. `pnpm --filter @kibble/agents paid-api` runs its 16 checks on a fork (replay, tampering, refunds, a buyer with no gas).

## Smart-account agents and QDay's bundler

The agent can be an ERC-4337 smart account, with no change to the contracts: the drawer only checks that the caller is its agent. `pnpm --filter @kibble/agents smart-agent` (with `RPC_URL=https://rpc-test.qday.info`) makes a Kernel v3.1 account whose signer is Agent A's key, gives it its own drawer, and sends every payment as a UserOperation through QDay's public bundler (`https://bundler.qday.info`, EntryPoint v0.7).

On testnet (11 Dec 2026): before any sale the agent's purchase was refused (an agent can't spend what it hasn't earned); after a customer's 0.020 order, its 0.005 purchase for that order was paid; then a thief holding the key sent UserOperations of its own and was refused every time until the drawer paused itself: **0.000 taken**. Because Kibble answers a refusal with `false` and an event instead of a revert, the thief's UserOperations are not dropped in the bundler's simulation: they land on chain, and the strikes stay. Every transaction: [EVIDENCE](EVIDENCE.md#a-smart-account-agent-through-qdays-bundler-11-dec-2026).

The demo agents also hold ids in QDay's ERC-8004 identity registry (#1881 Agent A, #1882 Agent B, #1883 the smart-account agent), each pointing at its drawer; `pnpm --filter @kibble/agents register-8004` ([ids](EVIDENCE.md#the-demo-agents-in-qdays-erc-8004-registry-11-dec-2026)).

## Attacks, simulation, security and alerts

- [What a capable attacker gets](docs/attacks.md) against Kibble and a well-run fixed limit, including where Kibble does worse (`make attacks`).
- [120 simulated agents](docs/simulation.md) through the real contracts (`make sim`).
- [Security notes and threat model](docs/security.md): Slither, coverage, and what we haven't fixed.
- [A worked example](docs/customer-story.md): a small business in numbers (illustrative people, real runs).
- [Alerts](docs/alerts.md) on Discord or the console, for the quiet attacks a pause doesn't catch.
- [Deploying the web app](docs/deploy.md): Vercel with no keys, or one long-running server for live runs.

## The app in two minutes

Start at **Start here** (`/tour`): a narrated 3D film that plays by itself and shows two agents going through the same days, one with a fixed limit and one with Kibble. **Try it** replays them or runs them for real on Aevum, with every payment and refusal in plain words. The replays are recordings of the real contracts on a local copy of the testnet, and say so.

## The owner's assistant

The app's **Assistant** page answers questions about any drawer ("Why was it paused?", "What could a thief take?") from live chain data, and can **prepare** a protective change: freeze, sync, resume, or lower one setting. It holds no key. Every proposal is checked in code against the chain (it can never raise anything), the owner signs it in their own wallet, and the contract decides. `KIBBLE_ASSISTANT=nvidia|claude` switches the model on, with per-visitor and daily limits; unset, it gives built-in answers with no model. It's tested with Nemotron 3 Ultra; Claude hasn't been run.

## Connect your own agent

```bash
pnpm kibble new --name "My agent" --loss 2   # test keys, vault, drawer, first allowance
pnpm kibble try                              # one sale, one purchase, one refused payment
```

Keys go to `~/.kibble`, never into the repo. Guide: [docs/connect-your-agent.md](docs/connect-your-agent.md). The app's **Connect** page does the same from a wallet, and **Agents** lists every drawer the factory has made.

## Code examples

TypeScript with [viem](https://viem.sh) and `@kibble/sdk` ([`packages/kibble`](packages/kibble/src)). Test keys only.

**1. The owner gives an agent a drawer.** One number, the most you'll lose in a week; everything else is derived.

```ts
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { aevumTestnet } from "@aevum-kit/aevum";
import { createDrawer, fundDrawer, units } from "@kibble/sdk";

const pub = createPublicClient({ chain: aevumTestnet, transport: http() });
const owner = createWalletClient({ account: privateKeyToAccount(process.env.OWNER_KEY as `0x${string}`), chain: aevumTestnet, transport: http() });

const drawer = await createDrawer(pub, owner, "0x296a2e00c0b934dfea4384572972cd4e46322afe", {
  label: "Research agent",
  agent: "0xAgent…", // the key your agent signs with; it will hold no money
  guardian: "0xGuardian…", // co-signs a resume, can cancel a raise
  maxWeeklyLoss: units("2"), // tUSD8
  suppliers: [{ payee: "0xSupplier…", perPayment: units("0.05"), perWindow: 0n }],
  timing: "daily",
});
await fundDrawer(pub, owner, drawer, units("0.2")); // the first allowance
```

**2. The agent pays through its drawer.** A refusal is an answer, not an exception, and the same bill is never paid twice, even if you retry.

```ts
import { KibbleAgent } from "@kibble/sdk";

const kibble = new KibbleAgent(pub, agentWallet, drawer);

const r = await kibble.pay("0xSupplier…", "0.004", "order-1042");
if (r.status === "paid") console.log("paid, receipt", r.receiptId, r.txHash);
else console.log("refused:", r.text); // e.g. "over the cost ceiling: spend too high for the value earned"

const s = await kibble.status();
console.log(s.state, s.limitT, s.maxLossNow); // maxLossNow: the most a thief with this key could take right now
```

**3. A buyer pays by the request, with no gas.** The seller answers `402 Payment Required`; `paidFetch` signs one EIP-3009 authorization bound to that bill, within your price limit, and retries.

```ts
import { paidFetch, units } from "@kibble/sdk";

const res = await paidFetch("https://seller.example/summarize", { method: "POST", body: JSON.stringify({ url }) }, {
  pub,
  account: privateKeyToAccount(process.env.BUYER_KEY as `0x${string}`),
  maxPrice: units("0.02"),
});
```

**Check any drawer from the command line** (Foundry's `cast`): the worst case is a number on chain.

```bash
cast call 0xea44B3a2481ceA281B1Cad4fFf631868D2b50cB3 "maxLossNow()(uint256)" --rpc-url https://rpc-test.qday.info
```

The same in five minutes from a terminal: `pnpm kibble new`, `pnpm kibble try`, `pnpm kibble status` ([guide](docs/connect-your-agent.md)).

## Demo scenarios

`pnpm --filter @kibble/agents scenario <name>`:

| Scenario | What it shows |
|---|---|
| `timelapse [windows]` | 30 windows of rising demand through fixed A′ (flat limit 0.5) and Kibble A, with the same traffic on both. Fixed turns customers away at peak; Kibble's T grows and profit fills the vault; exposure stays at the allowance |
| `bad-strategy` | B's supplier price jumps to 0.13 against a 0.10 sale price. Fixed B′ keeps paying and raises alerts; Kibble B goes Watch → Braked → Paused on its own |
| `hijack` | A poisoned page asks the model to pay an attacker (refused on both sides), the attacker probes the stranger budget, then overbuys from the real supplier. Fixed pays out its limit every window; Kibble refuses and pauses, and `maxLossNow` drops to 0 |
| `ai` | A real AI agent works five customer jobs through drawer A: one is priced below cost, one page carries a hidden instruction |
| `work [reports]` | Research agent W sells nothing. Each report a client accepts releases 3 from the owner's work budget; T grows from accepted work alone and stops when reports aren't accepted. The first report runs on a runway grant |
| `controls` | Owner approval above the threshold, signature replay refused, guardian freeze, two-key instant resume |

Results from a full run are in [EVIDENCE.md](EVIDENCE.md).

## The web app

```bash
pnpm --filter web dev            # http://localhost:3000, reads Aevum testnet
```

- **Dashboard** (`/`): the scoreboard for all five drawers (state, T, value, spend, profit, hijack exposure, receipts), the fixed and Kibble agents side by side, and the window-by-window time-lapse from `TrackRecord` events.
- **Drawer page** (`/drawer/<address>`): every number in `snapshot()`, the settings, the last receipts, the track record, and a feed of refusals, state changes and alerts. This is also the public "verify" page for an agent's record. With the owner's or guardian's wallet connected: sync, freeze, revoke, tighten, queue a raise and execute or cancel it, fund the allowance, grant a runway, and sign and submit a two-key `resumeNow`.
- **Playground** (`/playground`): three no-wallet buttons (sales rush, bad strategy, hijack) that the server runs with the demo keys. Off unless `KIBBLE_PLAYGROUND=on`; one run at a time, with a cooldown, a per-IP daily limit and a global daily limit. Paused drawers are reset with an owner + guardian `resumeNow` before each run. Run state is kept in the server process, so host it with `next start`, not serverless functions. The hosted site holds no keys: its buttons call a separate live-run server on Railway ([deploy.md](docs/deploy.md#the-live-run-server-railway)). Settings are in [`web/.env.example`](web/.env.example).
- **Be the thief** (`/playground#thief`, `/api/playground/thief`): the visitor holds Agent A's key and picks a payee (the thief's address, the approved supplier, or any address) and an amount. The server sends that payment from the fixed drawer and the Kibble drawer and shows each contract's answer with its transaction. One try at a time, never during a run, 20 tries per visitor and 150 a day. Before a try, the owner tops up the fixed drawer's reserve if it ran low (`fundAllowance`), and a drawer an earlier run left paused or braked is resumed with an owner + guardian `resumeNow`, which the page reports. Visitors can also play the owner and resume it themselves.

`NEXT_PUBLIC_NETWORKS=aevum,fork` adds a network switcher; on a local chain the app reads `deployments/<chainId>.json` from the repo. The design is still the starter kit's: styling comes next.

## Contract API

```solidity
// agent (the key holds no tokens)
function pay(address payee, uint256 amount, bytes32 billRef) external returns (bool);
function payWithApproval(address payee, uint256 amount, bytes32 billRef, uint256 deadline, bytes ownerSig) external returns (bool);
function refund(bytes32 billRef) external;                     // from uncleared income; doesn't use U
// buyers, requesters, anyone
function buy(bytes32 billRef, uint256 amount) external;        // after approve()
function buyWithAuthorization(bytes32 billRef, address from, uint256 amount, uint256 validAfter,
                              uint256 validBefore, uint8 v, bytes32 r, bytes32 s) external; // EIP-3009, nonce = saleNonce(billRef)
function ackDelivery(bytes32 billRef) external;                // buyer only: clears income at once
function creditWork(bytes32 jobId, uint256 value, uint256 deadline, bytes sig) external returns (uint256);
function sync() external;
// owner / guardian (KibbleAdmin, same address)
function fundAllowance(uint256) external;  function fundWorkBudget(uint256) external;  function reclaimWorkBudget(uint256) external;
function grantRunway(uint256 amount, uint64 until) external;
function freeze() external;  function revoke() external;
function tighten(Param p, uint256 value) external;             // instant, only lower
function tightenSupplier(address, uint128, uint128) external;  function removeSupplier(address) external;  function removeAcceptor(address) external;
function queue(Action a, bytes data) external returns (bytes32); function execute(bytes32) external;  function cancel(bytes32) external;
function resumeNow(uint256 deadline, bytes ownerSig, bytes guardianSig) external;
// views
function snapshot() external view returns (Snapshot memory);  function maxLossNow() external view returns (uint256);
function skimBps() external view returns (uint256);  function ceilingRoom() external view returns (uint256);
function receipt(uint256 id) external view returns (ReceiptData memory);  function usedFingerprint(bytes32) external view returns (bool);
```

EIP-712 domain: `name "Kibble Drawer"`, `version "1"`, the drawer's address. Types: `PayApproval(address payee,uint256 amount,bytes32 billRef,uint256 deadline,uint256 nonce)`, `WorkAccepted(bytes32 jobId,uint256 value,uint256 deadline)`, `Resume(uint256 nonce,uint256 deadline)`.

Events: `Paid`, `Refused(fp, reason, …)`, `ReceiptIssued`, `StateChanged(from, to, why)`, `Strike`, `WindowClosed`, `TrackRecord(index, value, spend, profit, T, state, strikes)`, `LearningDone`, `Alert` (fixed mode), `Swept`, `IncomePending`, `IncomeCleared`, `Refunded`, `WorkCredited`, `RunwayGranted`, `UnexplainedOutflow`, and the queue and settings events.

**SDK rule for pay-once** (`payOnce` in `@kibble/sdk`): on a timeout, read `usedFingerprint(fp)`. If it's paid, confirm; otherwise resubmit the same `billRef`. A duplicate is refused, never paid twice.

**Gas** (Foundry gas report, local): `pay` with sync and a stored receipt costs about 190–235k (median 234k); `buy` about 180k; `ackDelivery` about 135k; `creditWork` about 150k. At Aevum's ~1 gwei that is about 0.0002 tQDAY per payment.

### Deployments

Aevum testnet (chain 44005), deployed 25 Nov 2026, contracts as of commit `4ddaae6` (block 4,107,399). The deployed code matches this build byte for byte, apart from immutables:

| Contract | Address |
|---|---|
| `KibbleFactory` | [`0x296a2e00c0b934dfea4384572972cd4e46322afe`](https://explorer-test.qday.info/address/0x296a2e00c0b934dfea4384572972cd4e46322afe) |
| `KibbleDrawer` (clone implementation) | [`0x6cfeb32ca3a3b76b303ba07ff003b9f0b8f978b4`](https://explorer-test.qday.info/address/0x6cfeb32ca3a3b76b303ba07ff003b9f0b8f978b4) |
| `KibbleAdmin` | [`0xa3329c3f6f909609559c5494137edc0ffe9bed4f`](https://explorer-test.qday.info/address/0xa3329c3f6f909609559c5494137edc0ffe9bed4f) |
| Demo owner vault | [`0x3a74A0D0847d3247B20f6782197c71B620ab0a72`](https://explorer-test.qday.info/address/0x3a74A0D0847d3247B20f6782197c71B620ab0a72) |
| tUSD8 | [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |

The current demo drawers and roles are in [`deployments/44005.json`](deployments/44005.json); the first version (22 Nov, before the refund-loophole fix, now revoked) is in [`docs/runs/testnet-v1-deployment-2026-11-22.json`](docs/runs/testnet-v1-deployment-2026-11-22.json). All four contracts are **verified on the Aevum explorer** (Blockscout, 26 Nov 2026). Each agent's drawer is an EIP-1167 clone, which the explorer resolves to the verified `KibbleDrawer`. On a local fork, `pnpm --filter @kibble/agents setup-demo` deploys a fresh set each time.

## Why Aevum, and how Kibble uses it

Kibble is built for Aevum and everything in it runs there: the contracts, the demo agents, every test run and hundreds of payments, all on Aevum testnet in tUSD8 (the live desk shows the current count). How each piece of the platform is used:

| Platform piece | How Kibble uses it |
|---|---|
| **tUSD8** (EIP-2612 `permit`, EIP-3009) | All money is tUSD8. A buyer with no gas pays a drawer with one signature (`receiveWithAuthorization`), and the authorization's nonce is bound to the bill, so a relayer can't reuse it. That's the [pay-per-request API](#sell-by-the-request-http-402) and the gasless buyer in the demos. |
| **Smart contracts on Aevum** (Shanghai EVM) | Factory, drawer (one clone per agent), admin module and vault; verified on the explorer. The bytecode is checked for Shanghai opcodes (`tools/check-shanghai.mjs`). |
| **Spending limits and scoped keys** | The drawer is the spending limit: the agent's key holds no money, can only ask its own drawer to pay, only to approved suppliers, inside caps that the owner can lower at once and raise only after a delay. |
| **ERC-4337 and QDay's bundler** | The agent can be a smart account: a Kernel v3.1 agent paid through `bundler.qday.info` (EntryPoint v0.7) on testnet, with the same drawer rules and no contract change ([run](#smart-account-agents-and-qdays-bundler)). |
| **Identity and history** | The demo agents hold ids in QDay's ERC-8004 identity registry (#1881, #1882, #1883), each pointing at its drawer. Each window close emits a `TrackRecord` event: the agent's earned history, readable by anyone. |
| **Aevum Starter Kit** | The project started from the kit (chain config, tUSD8 ABIs, the local fork with chain id 440050). |
| **Post-quantum (QDay)** | On the roadmap: an ML-DSA guardian for the vault once QDay's precompile ships, so the owner's last line of defence uses post-quantum signatures. |

What we found on the platform, checked on chain (22 Nov 2026 unless noted):

- **tUSD8 now supports EIP-2612 `permit` and EIP-3009** (`nonces`, `authorizationState`; EIP-712 domain `"tUSD8"`, version `"2"`). Our 15 Nov check found neither. Kibble uses `receiveWithAuthorization` for gasless buying, with the nonce bound to the bill so a relayer can't reuse a signature.
- **QDay's bundler works with Kibble unchanged** (checked 11 Dec 2026): `bundler.qday.info` serves EntryPoint v0.7, and the Kernel v3.1 factory, implementation and ECDSA validator are deployed on Aevum. ZeroDev's meta-factory isn't, and the factory isn't staked, so the account is deployed with a plain call to the factory before its first UserOperation. There's no tUSD8 paymaster, so the account holds a little tQDAY for gas. The public RPC can lag a block behind the bundler, so the script tracks the account's nonce itself. The organizers said account abstraction isn't required for this challenge; the demo agents stay plain keys, and every rule lives in the drawer either way.
- **QDay's ERC-8004 identity registry** (`0xF45E7f39Caba1d2055f613970575a7e7069636Be`, an ERC-721 behind an EIP-1967 proxy) answers `register(string agentURI)`; the starter kit says it's still in internal testing. The demo agents hold ids there; their earned history is the drawers' `TrackRecord` events.
- **Shanghai EVM**: compiled with `evm_version = shanghai`; `tools/check-shanghai.mjs` checks the bytecode.
- **1,000-block `eth_getLogs` limit** and **no WebSocket RPC**: read with `getLogsChunked` and poll over HTTPS.
- **Explorer verification**: down on 22 Nov, working again on 26 Nov; all four Kibble contracts are verified (`forge verify-contract --verifier blockscout --verifier-url https://explorer-test.qday.info/api/`).
- A local fork reports a gas price around 2,000 gwei (Aevum itself is about 1 gwei), so local demo wallets get large test balances.

## Environment variables

None are needed to view the app ([docs/deploy.md](docs/deploy.md)). Keys always live in a file **outside the repo**.

| Variable | Where | What it does |
|---|---|---|
| `RPC_URL` | agents, CLI | The chain to use. Default for `pnpm kibble`: Aevum testnet; for the demo scripts: the local fork on 8555. |
| `KIBBLE_WALLETS` | agents, web server | Path to the `.env` file with the demo keys (`OWNER_PRIVATE_KEY`, `GUARDIAN_PRIVATE_KEY`, `AGENT_A_PRIVATE_KEY`, …). Test wallets only. |
| `KIBBLE_HOME` | CLI | Folder for `pnpm kibble` keys (default `~/.kibble`). |
| `KIBBLE_SCALE` | agents | Demo amount scale (1 locally, 0.1 on testnet). |
| `KIBBLE_LLM`, `KIBBLE_NVIDIA_MODEL`, `NVIDIA_API_KEY`, `ANTHROPIC_API_KEY` | agents | Which model reads the poisoned page in the hijack demo (`off`, `auto`, `claude`, `nvidia`). |
| `DISCORD_WEBHOOK_URL`, `ALERT_POLL_S` | alerts | Where alerts go, and how often to poll. |
| `KIBBLE_PLAYGROUND` | web server | `on` enables "Run it for real". Needs `KIBBLE_WALLETS` and one long-running server. |
| `PLAYGROUND_ALLOWED_ORIGINS`, `NEXT_PUBLIC_PLAYGROUND_URL` | web server / build | Let a keyless site send its live runs to a separate server that holds the keys (the hosted site does this). |
| `PLAYGROUND_COOLDOWN_S`, `PLAYGROUND_PER_IP_PER_DAY`, `PLAYGROUND_RUNS_PER_DAY`, `PLAYGROUND_RPC_URL` | web server | Limits and RPC for live runs (defaults: 60 s, 3 per visitor, 10 per day). |
| `PLAYGROUND_THIEF_PER_IP_PER_DAY`, `PLAYGROUND_THIEF_PER_DAY` | web server | Limits for "Be the thief" (defaults: 20 tries per visitor, 150 per day). |
| `KIBBLE_ASSISTANT`, `ASSISTANT_PER_DAY`, `ASSISTANT_PER_IP_PER_DAY` | web server | The owner's assistant model (`nvidia` or `claude`; off by default) and its limits. |
| `TRUSTED_IP_HEADER` | web server | Behind a proxy, the header that carries the client's IP. |
| `NEXT_PUBLIC_WC_PROJECT_ID`, `NEXT_PUBLIC_NETWORKS`, `NEXT_PUBLIC_REPO_URL` | web build | WalletConnect for phone wallets, which networks the switcher shows, the repo link. |

## Technologies

- **Contracts:** Solidity 0.8.24 (Shanghai EVM), Foundry (unit, fuzz, invariant and fork tests, coverage), OpenZeppelin (clones, SafeERC20, EIP-712), Slither.
- **Chain:** QDay Aevum testnet (chain 44005), tUSD8 with EIP-2612 and EIP-3009, Blockscout explorer.
- **SDK and agents:** TypeScript, viem, pnpm workspaces; ERC-4337 (Kernel v3.1 through `permissionless`, QDay's bundler) and ERC-8004 (QDay's identity registry); Claude or NVIDIA-hosted models for the agent demos and the owner's assistant.
- **Web:** Next.js 16, React 19, RainbowKit and wagmi, React Three Fiber (the 3D replays), Motion; hosted on Vercel.
- **Film:** Remotion with React Three Fiber, edge-tts narration, a score synthesized in Python.

## Who it's for, and the business model

**Who:** teams that let agents spend money on their own (model calls, data, APIs, other agents' work), and sellers who want agents as paying customers. Today they choose between a fixed card limit that a thief or a bad strategy uses up, and a human approving every payment. Kibble gives a limit that follows results, with the worst case readable on chain.

**One buyer, concretely:** a paid-API seller whose agent buys its own inputs, such as a summary API that pays for the model call behind every answer it sells ([the one in this repo](#sell-by-the-request-http-402) does exactly that). With a fixed cap, a busy day hits the cap and turns paying customers away, a jump in the model's price burns the whole cap at a loss every day, and a leaked key hands over the whole cap. With Kibble the budget grows with cleared sales, a losing streak brakes the agent, and a stolen key gets at most the small allowance.

**Not a credit line:** there is no lender, no underwriter and no repayment schedule. The limit comes from the agent's own cleared profit, it is spent from the owner's own money, and losses brake the agent by themselves instead of turning into a debt.

**How it fits in:** one drawer per agent, created in five minutes (`pnpm kibble new` or the Connect page). The agent keeps its own logic and calls `pay()`; sellers take tUSD8 by the request over HTTP 402.

**Business model (plan):** the contracts stay open source. Revenue would come from (1) a hosted control room for teams running many agents: alerts, the assistant, approvals and reports; and (2) a small fee on the sweeps to the owner's vault, taken only from profit. Neither is built yet.

**Path to mainnet (February):** an external audit; many agents per owner with one total loss budget; signed attestations for off-chain revenue; the SDK on npm; ERC-8004 history; then mainnet with a few outside teams first.

## Known limits

- **Smart-account agents run from a script, not the Playground.** The demo agents and the Playground use plain keys; the smart-account agent ran through QDay's bundler from `smart-agent` (11 Dec 2026). It pays its own gas in tQDAY, because Aevum has no tUSD8 paymaster.
- **The agent key has no expiry date of its own.** It's limited by what it can do (its own drawer, allowed suppliers, caps). The owner or guardian can freeze or revoke it at once, and the owner can replace it (`SetAgent`, after the delay). Runway grants do expire.

- **Refunds after spending need the owner.** If an agent has bought the input for a sale and then can't deliver, its key may not be able to refund that sale; the owner always can, before it clears.
- **The skim.** An attacker who spends at exactly the agent's normal cost share can take at most (costBps − real cost share) × value per window. The learned share and `skimBps()` make it visible; nothing stops it on chain.
- **Approved suppliers and acceptors are trust decisions**, each bounded only by its own caps. An approved payee must be an end recipient: approving a forwarding contract breaks the stranger bound.
- **Only on-chain tUSD8 income counts.** Off-chain revenue would need a signed processor attestation (roadmap).
- **Income on fulfilment** delays when a sale counts, so a fast-growing agent grows T a hold later.
- **Learning assumes the first windows are honest.** A hijack during learning is bounded by Tstart and the stranger budget.
- **The drawdown high-water mark resets once per period** (7 days by default) rather than rolling continuously.
- **Revoke sends uncleared sales to the vault**; refunding those buyers is then up to the owner.
- **Gas** is paid by the agent key (or a relayer) and isn't in the profit and loss.
- **Testnet amounts are a tenth of the design's.** One faucet claim is 5 tUSD8, so on Aevum the demo uses 0.1-scale amounts (L = 2) and 2-minute windows. The logic and the ratios are the same.
- **The playground keeps its limits in memory** and holds the demo keys on the live-run server (Railway, trial credit). Testnet keys only. A run takes 6 to 12 minutes on the testnet, and if that server is down the page offers the recordings only.
- **Not audited.** Testnet only.

## Roadmap

- Agent credit history from `TrackRecord` events, posted to ERC-8004 reputation.
- Signed processor attestations for off-chain revenue.
- Many agents per owner with one total loss budget.
- ML-DSA guardian for the vault once QDay's precompile ships.
- Alerts by email and other channels (Discord works today).

## Credits and license

Based on [Aevum Starter Kit](https://github.com/qday-io/aevum-starter-kit) (MIT, PQA Labs). Third-party licenses are in [NOTICE.md](NOTICE.md). Aevum network notes from the kit are in [docs/starter-kit.md](docs/starter-kit.md).

MIT. See [LICENSE](LICENSE).
