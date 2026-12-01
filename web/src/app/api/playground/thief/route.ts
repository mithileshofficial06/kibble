// "Be the thief": a visitor holds Agent A's stolen key and picks a payment (who and how much). The server
// sends it from both of Agent A's drawers, the fixed one and the Kibble one, and returns each contract's
// answer with its transaction. The outcome comes from the drawers on chain, nothing is scripted.
//
// GET   both drawers as they are now (cached for a few seconds).
// POST  { action: "try", to: "thief" | "supplier" | <address>, amount: "0.05" }  one try with the key.
// POST  { action: "resume" }  the owner and guardian co-sign a resume of a paused drawer.
// Same switches as the runs (KIBBLE_PLAYGROUND, allowed origins); one key, so one try at a time and never
// during a run.
import { NextResponse, type NextRequest } from "next/server";
import { isAddress, type Address } from "viem";
import { clientIp, corsHeaders, enabled, foreign, json, loadBeats, rollDay, rpcUrl, state, THIEF_PER_DAY, THIEF_PER_IP_PER_DAY } from "../shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The most one try may ask for. Any amount is safe (the drawers decide), this only keeps the input sane. */
const MAX_AMOUNT = 1_000_000;
/** After this long with no tries, the next try starts by resuming a paused drawer. */
const FRESH_AFTER_MS = 10 * 60_000;
/** Upkeep lines (gas, refills) go to the server log. */
const log = (line: string) => console.log(`[thief] ${line}`);

type Look = Awaited<ReturnType<Awaited<ReturnType<typeof loadBeats>>["thiefLook"]>>;
const cache: { look?: Look; at: number; reading?: Promise<Look> } = { at: 0 };

async function look(fresh = false): Promise<Look> {
  if (!fresh && cache.look && Date.now() - cache.at < 8_000) return cache.look;
  const { thiefLook } = await loadBeats();
  // One read at a time; a slow testnet must not pile them up.
  cache.reading ??= thiefLook(rpcUrl())
    .then((l) => ((cache.look = l), (cache.at = Date.now()), l))
    .finally(() => (cache.reading = undefined));
  return cache.reading;
}

function triesLeft(ip: string) {
  rollDay();
  const mine = THIEF_PER_IP_PER_DAY - (state.thiefPerIp?.get(ip) ?? 0);
  const all = THIEF_PER_DAY - (state.thiefTries ?? 0);
  return Math.max(0, Math.min(mine, all));
}

function busy() {
  if (state.thiefBusy) return "Someone else is trying the stolen key right now. Try again in a few seconds.";
  if (state.job && state.job.finishedAt === undefined) return "A run is using Agent A's key right now. Try again when it finishes.";
  return null;
}

export function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

export async function GET(req: NextRequest) {
  if (!enabled()) return json(req, { enabled: false });
  try {
    return json(req, {
      enabled: true,
      ...(await look()),
      triesLeft: triesLeft(clientIp(req)),
      busy: Boolean(busy()),
    });
  } catch {
    return json(
      req,
      {
        enabled: true,
        error: "Couldn't read the drawers from the testnet just now.",
      },
      502,
    );
  }
}

/** "0.05" -> 50000n (tUSD8 has 6 decimals). Null for anything that isn't a positive amount. */
function parseAmount(x: unknown): bigint | null {
  const s = typeof x === "number" ? String(x) : typeof x === "string" ? x.trim() : "";
  const m = /^(\d{1,7})(?:\.(\d{1,6}))?$/.exec(s);
  if (!m) return null;
  const v = BigInt(m[1]) * 1_000_000n + BigInt((m[2] ?? "").padEnd(6, "0"));
  return v > 0n && v <= BigInt(MAX_AMOUNT) * 1_000_000n ? v : null;
}

export async function POST(req: NextRequest) {
  const res = await act(req);
  for (const [k, v] of Object.entries(corsHeaders(req))) res.headers.set(k, v);
  return res;
}

async function act(req: NextRequest) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  if (foreign(req)) return fail("Only the Kibble site can use the stolen key.", 403);
  if (!enabled()) return fail("The playground is switched off on this server.", 503);
  const body = (await req.json().catch(() => ({}))) as {
    action?: unknown;
    to?: unknown;
    amount?: unknown;
  };

  let run: () => Promise<unknown>;
  if (body.action === "try") {
    const amount = parseAmount(body.amount);
    if (amount === null) return fail(`Pick an amount between 0.000001 and ${MAX_AMOUNT.toLocaleString("en-US")} tUSD8.`, 400);
    const to =
      body.to === "thief" || body.to === "supplier" ? body.to : typeof body.to === "string" && isAddress(body.to.trim()) ? (body.to.trim() as Address) : null;
    if (!to) return fail("Pick who gets paid: the thief, the agent's supplier, or a valid 0x address.", 400);
    const { stealResume, stealTry } = await loadBeats();
    run = async () => {
      // A new visitor starts from a working agent: if a run or an earlier thief left a drawer paused, the
      // owner and guardian resume it first (one transaction carrying both signatures, reported back to the page).
      const fresh = !state.thiefLastAt || Date.now() - state.thiefLastAt > FRESH_AFTER_MS;
      const reset = fresh ? (await stealResume({ rpcUrl: rpcUrl(), log })).resumed : [];
      return { ...(await stealTry({ rpcUrl: rpcUrl(), to, amount, log })), reset };
    };
  } else if (body.action === "resume") {
    const { stealResume } = await loadBeats();
    run = () => stealResume({ rpcUrl: rpcUrl(), log });
  } else {
    return fail('Unknown action: use "try" or "resume".', 400);
  }

  const ip = clientIp(req);
  if (triesLeft(ip) <= 0) return fail("You've used today's tries with the stolen key. Come back tomorrow (UTC).", 429);
  const why = busy();
  if (why) return fail(why, 409);
  if (state.fuel && state.fuel.beats < 1) return fail("The demo wallets are out of testnet gas. The playground is paused until they're topped up.", 503);

  // No await between the checks above and taking the lock.
  state.thiefBusy = true;
  state.thiefTries = (state.thiefTries ?? 0) + 1;
  (state.thiefPerIp ??= new Map()).set(ip, (state.thiefPerIp.get(ip) ?? 0) + 1);
  try {
    const result = await run();
    if (body.action === "try") state.thiefLastAt = Date.now();
    const after = await look(true).catch(() => undefined);
    return NextResponse.json({
      ...(result as object),
      look: after,
      triesLeft: triesLeft(ip),
    });
  } catch (e) {
    const short = (e as { shortMessage?: string })?.shortMessage;
    return fail(`The testnet didn't take it: ${short ?? (e instanceof Error ? e.message : String(e))}`.slice(0, 300), 502);
  } finally {
    state.thiefBusy = false;
  }
}
