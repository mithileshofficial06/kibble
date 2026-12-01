// Public playground (report section 13.3): state and helpers shared by its routes (the three runs, and
// "be the thief"). The demo keys stay on the server.
//
// Off unless KIBBLE_PLAYGROUND=on. Needs the demo keys (KIBBLE_WALLETS=<path to .env>, or
// OWNER_/GUARDIAN_/AGENT_A_/AGENT_B_/SUPPLIER_/BUYER_/RELAYER_PRIVATE_KEY) and PLAYGROUND_RPC_URL.
// Limits: one run at a time, a global cooldown, a per-IP daily limit and a global daily limit.
// PLAYGROUND_ALLOWED_ORIGINS lets another site (the hosted one, which holds no keys) call it.
// State lives in this server process, so run it with `next start` (a long-running server), not
// short-lived serverless functions.
import { resolve } from "node:path";
import { NextResponse, type NextRequest } from "next/server";

export const COOLDOWN_MS = Number(process.env.PLAYGROUND_COOLDOWN_S ?? 60) * 1000;
export const PER_IP_PER_DAY = Number(process.env.PLAYGROUND_PER_IP_PER_DAY ?? 3);
// About 40 beats fit in the demo wallets' testnet gas (0.6 tQDAY at ~0.015 a beat), so 10 a day spreads it over judging.
export const RUNS_PER_DAY = Number(process.env.PLAYGROUND_RUNS_PER_DAY ?? 10);
/** Below this many beats of gas left, the page says so. */
export const FUEL_LOW = 5;
export const MAX_LINES = 400;
export const MAX_EVENTS = 800;
/** "Be the thief": each try is two payments (about 0.0005 tQDAY of gas), so these are generous. */
export const THIEF_PER_IP_PER_DAY = Number(process.env.PLAYGROUND_THIEF_PER_IP_PER_DAY ?? 20);
export const THIEF_PER_DAY = Number(process.env.PLAYGROUND_THIEF_PER_DAY ?? 150);

import type { StoryEvent } from "@kibble/sdk";

export type Job = { id: number; beat: string; startedAt: number; expectedSeconds: number; finishedAt?: number; ok?: boolean; lines: string[]; events: StoryEvent[] };
export type State = {
  job?: Job;
  nextId: number;
  lastEnd: number;
  day: string;
  runs: number;
  perIp: Map<string, number>;
  /** How long each beat really took last time it finished OK, in seconds. */
  took: Record<string, number>;
  /** Beats the demo wallets' gas still pays for, and when that was read. */
  fuel?: { beats: number; at: number };
  /** A "be the thief" try is sending transactions with Agent A's key (runs wait for it, and it for them). */
  thiefBusy?: boolean;
  /** "Be the thief" tries today, in total and per visitor (the day rolls with the runs'). */
  thiefTries?: number;
  thiefPerIp?: Map<string, number>;
  /** When the last "be the thief" try ran (a new visitor's first try starts from a resumed drawer). */
  thiefLastAt?: number;
};

// Survives hot reloads in `next dev`.
const g = globalThis as unknown as { __kibblePlayground?: State };
export const state: State = (g.__kibblePlayground ??= { nextId: 1, lastEnd: 0, day: "", runs: 0, perIp: new Map(), took: {} });
state.took ??= {};

export function enabled() {
  return process.env.KIBBLE_PLAYGROUND === "on";
}

export function clientIp(req: NextRequest) {
  const trusted = process.env.TRUSTED_IP_HEADER;
  if (trusted) return req.headers.get(trusted)?.split(",")[0].trim() || "unknown";
  const xff = req.headers.get("x-forwarded-for");
  return xff ? xff.split(",").at(-1)!.trim() : "local";
}

export function rollDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.day !== today) {
    state.day = today;
    state.runs = 0;
    state.perIp.clear();
    state.thiefTries = 0;
    state.thiefPerIp?.clear();
  }
}

export type Beats = Awaited<ReturnType<typeof loadBeats>>["BEATS"];

/** What the page needs about each beat (the gas table holds bigints, which JSON can't carry). */
export function publicBeats(BEATS: Beats) {
  return Object.fromEntries(
    Object.entries(BEATS).map(([key, b]) => [key, { title: b.title, about: b.about, drawers: b.drawers, estSeconds: estimate(BEATS, key) }]),
  );
}

export function estimate(BEATS: Beats, key: string) {
  return state.took[key] ?? BEATS[key as keyof Beats].estSeconds;
}

export function rpcUrl() {
  return process.env.PLAYGROUND_RPC_URL?.trim() || "https://rpc-test.qday.info";
}

let fuelReading: Promise<void> | undefined;

/** Re-read the gas left at most once a minute (and after every run). A read error leaves it unknown. */
export function refreshFuel(force = false): Promise<void> {
  if (!enabled() || (!force && state.fuel && Date.now() - state.fuel.at < 60_000)) return Promise.resolve();
  // One read at a time; a slow testnet must not pile up reads.
  return (fuelReading ??= readFuel().finally(() => (fuelReading = undefined)));
}

export async function readFuel() {
  try {
    const { fuel } = await loadBeats();
    const beats = await fuel(rpcUrl());
    state.fuel = { beats: Number.isFinite(beats) ? beats : 9999, at: Date.now() };
  } catch {
    // Keep the last figure (and try again in a minute) rather than making the next visitor wait.
    if (state.fuel) state.fuel.at = Date.now();
  }
}

/** The job as sent to the page: only the events after `since`, so polling stays light. */
export function jobView(since: number) {
  if (!state.job) return undefined;
  const { events, ...rest } = state.job;
  return { ...rest, events: events.slice(since), eventCount: events.length };
}

export function view(since = 0) {
  rollDay();
  const running = Boolean(state.job && state.job.finishedAt === undefined);
  const fuel = state.fuel?.beats;
  return {
    enabled: enabled(),
    running,
    job: jobView(since),
    cooldownEndsAt: running || !state.lastEnd ? null : state.lastEnd + COOLDOWN_MS,
    runsLeftToday: Math.max(0, RUNS_PER_DAY - state.runs),
    /** Roughly how many more runs the demo wallets' testnet gas pays for; null if unknown. */
    fuelRuns: fuel ?? null,
    fuelLow: fuel !== undefined && fuel < FUEL_LOW,
  };
}

export async function loadBeats() {
  // The agents package resolves deployments/<chainId>.json from the repo root.
  process.env.KIBBLE_ROOT ??= resolve(process.cwd(), "..");
  return import("@kibble/agents/playground");
}

/**
 * Other sites allowed to call this API from the browser (comma-separated origins), so the hosted site
 * (no keys) can use a separate server that holds the demo keys. Same-origin calls always work.
 */
export function allowedOrigins() {
  return (process.env.PLAYGROUND_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().includes(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}

/** A browser call from a site that is neither this one nor an allowed one. */
export function foreign(req: NextRequest) {
  const origin = req.headers.get("origin");
  return Boolean(origin && origin !== req.nextUrl.origin && !allowedOrigins().includes(origin));
}

export function json(req: NextRequest, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders(req) });
}

