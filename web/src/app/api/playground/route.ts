// Public playground: the three no-wallet runs. Shared state, limits and CORS are in ./shared.
import { NextResponse, type NextRequest } from "next/server";
import { clientIp, corsHeaders, COOLDOWN_MS, enabled, estimate, foreign, json, loadBeats, MAX_EVENTS, MAX_LINES, PER_IP_PER_DAY, publicBeats, refreshFuel, rollDay, rpcUrl, RUNS_PER_DAY, state, view, type Job } from "./shared";
import type { StoryEvent } from "@kibble/sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

export async function GET(req: NextRequest) {
  const { BEATS } = await loadBeats();
  // Only the first read waits; after that the page gets an answer at once and the gas figure catches up
  // (a busy testnet during a run made status checks time out).
  if (state.fuel) void refreshFuel();
  else await refreshFuel();
  const since = Math.max(0, Math.floor(Number(req.nextUrl.searchParams.get("since")) || 0));
  return json(req, { ...view(since), beats: publicBeats(BEATS) });
}

export async function POST(req: NextRequest) {
  const res = await start(req);
  for (const [k, v] of Object.entries(corsHeaders(req))) res.headers.set(k, v);
  return res;
}

async function start(req: NextRequest) {
  if (foreign(req)) return NextResponse.json({ error: "Runs can only be started from the Kibble site." }, { status: 403 });
  if (!enabled()) return NextResponse.json({ error: "The playground is switched off on this server." }, { status: 503 });
  const { BEATS, isBeat, runBeat } = await loadBeats();
  const body = (await req.json().catch(() => ({}))) as { beat?: unknown };
  if (!isBeat(body.beat)) return NextResponse.json({ error: `Pick one of: ${Object.keys(BEATS).join(", ")}` }, { status: 400 });

  rollDay();
  const now = Date.now();
  if (state.job && state.job.finishedAt === undefined) return NextResponse.json({ error: "Another run is in progress. Watch it below." }, { status: 409 });
  if (state.thiefBusy) return NextResponse.json({ error: "Someone is trying the stolen key right now. Try again in a few seconds." }, { status: 409 });
  if (now < state.lastEnd + COOLDOWN_MS) {
    return NextResponse.json({ error: `Cooling down: try again in ${Math.ceil((state.lastEnd + COOLDOWN_MS - now) / 1000)} s.` }, { status: 429 });
  }
  if (state.runs >= RUNS_PER_DAY) return NextResponse.json({ error: "Today's runs are used up. Come back tomorrow (UTC)." }, { status: 429 });
  const ip = clientIp(req);
  if ((state.perIp.get(ip) ?? 0) >= PER_IP_PER_DAY) {
    return NextResponse.json({ error: `You've used your ${PER_IP_PER_DAY} runs for today.` }, { status: 429 });
  }

  if (state.fuel && state.fuel.beats < 1) {
    return NextResponse.json({ error: "The demo wallets are out of testnet gas. The playground is paused until they're topped up." }, { status: 503 });
  }

  const beat = body.beat;
  const job: Job = { id: state.nextId++, beat, startedAt: now, expectedSeconds: estimate(BEATS, beat), lines: [], events: [] };
  state.job = job;
  state.runs++;
  state.perIp.set(ip, (state.perIp.get(ip) ?? 0) + 1);
  const log = (line: string) => {
    job.lines.push(line);
    if (job.lines.length > MAX_LINES) job.lines.splice(0, job.lines.length - MAX_LINES);
  };
  // Runs in the background; the page polls GET for the log.
  const event = (e: StoryEvent) => {
    if (job.events.length < MAX_EVENTS) job.events.push(e);
  };
  void runBeat(beat, { rpcUrl: rpcUrl(), log, event })
    .then(() => {
      job.ok = true;
      state.took[beat] = Math.round((Date.now() - job.startedAt) / 1000);
    })
    .catch((e: unknown) => {
      job.ok = false;
      // viem errors carry the call and its arguments; the short message is enough for visitors.
      const short = (e as { shortMessage?: string })?.shortMessage;
      log(`Stopped: ${short ?? (e instanceof Error ? e.message : String(e))}`);
    })
    .finally(() => {
      job.finishedAt = Date.now();
      state.lastEnd = job.finishedAt;
      void refreshFuel(true);
    });
  return NextResponse.json({ ...view(), beats: publicBeats(BEATS) }, { status: 202 });
}
