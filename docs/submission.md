# DoraHacks submission: Aevum Builder Challenge #1

Text to paste into the BUIDL form. Nothing here is submitted automatically. Deadline: **11 Dec 2026, 08:00 UTC** (16:00 HKT).

## Fields

**Project name**
Kibble

**Tagline** (one line)
The earned spending limit for AI agents: a wallet contract that makes an agent earn its budget, and brakes it on its own.

**Short description** (the card line on the build list, about 200 characters)
The spending limit an AI agent earns: it grows only from cleared sales, shrinks with losses, and brakes the agent by itself. On Aevum testnet a fixed cap lost 0.153 tUSD8; Kibble paused itself in 70 s.

**Links** (in this order: the fastest proof first)
- Be the thief, an answer in seconds, no wallet needed: https://kibble-two-pi.vercel.app/playground#thief (pick what Agent A's stolen key pays; the fixed wallet and Kibble each answer with a real testnet transaction)
- Demo video: https://youtu.be/87PI4CCjGYQ (3:05)
- Recorded and live runs: https://kibble-two-pi.vercel.app/playground (a recording plays at once; a real run on the testnet takes 6 to 12 minutes)
- Live app: https://kibble-two-pi.vercel.app
- GitHub: https://github.com/mithileshofficial06/kibble
- Contracts on the explorer (verified): https://explorer-test.qday.info/address/0x296a2e00c0b934dfea4384572972cd4e46322afe
- Transactions to check: https://github.com/mithileshofficial06/kibble/blob/main/EVIDENCE.md#transactions-to-check-on-the-explorer

**Tags**
AI agents, agentic payments, stablecoin, spending limits, smart contracts, security, ERC-4337, ERC-8004, Aevum, tUSD8

**Team**
Solo: Mithilesh

## Description (paste as the main project description)

### The problem

AI agents now pay for model calls, data and other agents' work on their own. Owners protect them with a fixed limit, say $50 a day. A fixed limit is a guess, and it fails three ways:

- a **good agent** hits the cap and turns customers away;
- a **losing agent** spends the full limit every day until someone reads an alert;
- a **hijacked agent** (stolen key, or a prompt injection) hands the attacker the whole limit, every day.

A prompt that says "stay within budget" is not a guard. The limit has to live in the wallet, and it has to follow how the agent actually performs.

### The solution

Kibble is a wallet contract that makes the agent **earn** its spending limit.

1. **A locked box per agent.** All the agent's money sits in its drawer contract. The agent's key holds nothing: it can only ask the drawer to pay, and only suppliers the owner allowed, within caps.
2. **An earned limit.** The agent spends from a small allowance capped at a limit T. The allowance refills only from verified value: sales that cleared, or work an approved client signed off. Profit grows T; a loss shrinks it.
3. **Profit goes home.** Everything above the allowance is swept to the owner's vault, which the agent can never reach.
4. **The wallet brakes the agent by itself.** Spending more than it earned walks the agent Healthy → Watch → Braked → Paused. No human has to be watching.
5. **One number.** The owner sets only the most they'll lose in a week; everything else is derived or learned in the first windows.

The worst case is never a guess: `maxLossNow()` returns, on chain at any moment, the most a stolen key could take.

### Tested on Aevum testnet

Two agents with the same code and the same customers, one with a fixed limit and one with Kibble, all on Aevum testnet in tUSD8 (26 Nov 2026):

| Run | Fixed limit | Kibble |
|---|---|---|
| A busy day | same limit every round (0.050) | the limit grew 0.279 → 0.291; 0.080 swept to the owner's vault |
| A losing day | lost 0.153, still paying | stopped itself 70 s after the price jump |
| A stolen key | the thief overbought 0.150, still Healthy | the thief got 0.000; the drawer locked in 2 s |

Every step is a transaction you can open on the explorer: drawer created, sale, gasless buy, payment with receipt, refusal, pause, sweep to the vault, two-key resume ([list](https://github.com/mithileshofficial06/kibble/blob/main/EVIDENCE.md#transactions-to-check-on-the-explorer)). Anyone can run the three demos from the [Playground](https://kibble-two-pi.vercel.app/playground), or [be the thief](https://kibble-two-pi.vercel.app/playground#thief): pick who the stolen key pays and how much, and each wallet answers with a real transaction.

### How it uses Aevum

- **tUSD8** for all money. Its EIP-2612 `permit` and EIP-3009 support power a pay-per-request API: a buyer with no gas pays a seller's drawer with one signature, bound to the bill so it can't be reused.
- **Smart contracts on Aevum** (Shanghai EVM): a factory, one drawer per agent (EIP-1167 clones), an admin module and the owner's vault, **verified on the Aevum explorer**.
- **Spending limits and a scoped agent key**: the drawer is the limit; the key can only ask its own drawer to pay.
- **ERC-4337 through QDay's bundler**: the agent can be a smart account with no contract change. On testnet a Kernel v3.1 agent paid through `bundler.qday.info` (EntryPoint v0.7): its purchase backed by a sale was paid, and a thief's UserOperations were refused until the drawer paused itself (0.000 taken). Kibble refuses with an event, not a revert, so the thief's attempts land on chain and the strikes stay.
- **ERC-8004 identity**: the demo agents hold ids in QDay's identity registry (#1881, #1882, #1883), each pointing at its drawer; every window close emits a `TrackRecord` event, the agent's earned history.
- Built from the **Aevum Starter Kit**. Post-quantum on the roadmap: an ML-DSA guardian for the vault once QDay's precompile ships.

### Safety, trust and controls

Least privilege (the agent key holds nothing; allowed suppliers only, capped per payment and per window; at most 1 tUSD8 for life to anyone else), owner approval above a threshold (EIP-712), instant freeze and revoke by the owner or a guardian, raises wait 24 hours and the guardian can cancel, two-key resume, pay-once per bill. Prompt injection was tested with real models. Every payment leaves a receipt and every refusal an event.

### Quality

181 tests (unit, fuzz, attack, invariant and fork tests on the real tUSD8), 10 invariants checked over 128,000 random calls, 100% line coverage of the Kibble contracts, Slither. A TypeScript SDK (`KibbleAgent.pay`, `paidFetch`), a command-line tool (`pnpm kibble new | try | status | freeze | resume`), Discord alerts and an owner's assistant.

### Who it's for, and what's next

Teams whose agents buy model calls, data and services, and sellers who want agents as paying customers. One buyer, concretely: a paid-API seller whose agent buys the model call behind every answer it sells (the HTTP 402 summary API in the repo does this). A fixed cap turns customers away on a busy day, burns the whole cap at a loss when the model's price jumps, and hands it all to a thief; with Kibble the budget grows with cleared sales, a losing streak brakes the agent, and a stolen key gets at most the small allowance.

It isn't a credit line: no lender, no underwriter, no repayment schedule. The limit comes from the agent's own cleared profit, and losses brake the agent instead of becoming a debt.

Plan: the contracts stay open source; revenue from a hosted control room for teams with many agents (alerts, approvals, reports) and a small fee on sweeps to the owner's vault, taken only from profit. Before mainnet (February): an external audit, many agents per owner with one total loss budget, signed attestations for off-chain revenue, the SDK on npm, and ERC-8004 history.

### Technologies

Solidity 0.8.24, Foundry, OpenZeppelin, Slither; QDay Aevum testnet and tUSD8; ERC-4337 (Kernel v3.1, QDay's bundler) and ERC-8004 (QDay's identity registry); TypeScript, viem, permissionless, pnpm; Next.js 16, React 19, RainbowKit and wagmi, React Three Fiber; Vercel. Demo film made with Remotion.

## Checklist against "How to submit"

| Requirement | Where |
|---|---|
| Open-source codebase | https://github.com/mithileshofficial06/kibble (MIT) |
| Aevum integration evidence | Verified contracts and the transaction list above |
| Live deployment | https://kibble-two-pi.vercel.app |
| Short demo | https://youtu.be/87PI4CCjGYQ |
| Project documentation (problem, architecture, workflows, technologies) | The README, with flowcharts, environment variables, addresses, code examples and the judging-criteria map |
| No malicious code | Test keys only; no keys in the repository |

## If Kibble is in the top 5 (Demo Day, 15 Dec 2026, 06:00 UTC)

A 3 to 5 minute live call. "Run it for real" works on the hosted site (the live-run server on Railway, see [deploy.md](deploy.md#the-live-run-server-railway)), but a run takes 6 to 12 minutes: start "A stolen key" a few minutes before the call. **Be the thief** answers in seconds, so it works live on the call: steal 0.05 from the supplier twice (the fixed wallet pays, then hits its window cap; Kibble refuses), then play the owner and resume it. Keep the film ready as a backup.
