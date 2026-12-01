"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { Story, StoryEvent } from "@kibble/sdk";
import { Arrow, PageHead, Reveal, SecHead } from "@/components/ui";
import { FOCUS, type Focus } from "@/components/story/plan";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { Thief } from "@/components/playground/Thief";
import { STORIES } from "@/stories";

type Beat = { title: string; about: string; drawers: string[]; estSeconds: number };
type Job = { id: number; beat: string; startedAt: number; expectedSeconds?: number; finishedAt?: number; ok?: boolean; lines: string[]; events: StoryEvent[]; eventCount: number };
type Status = {
  enabled: boolean;
  running: boolean;
  job?: Job;
  cooldownEndsAt: number | null;
  runsLeftToday: number;
  fuelRuns?: number | null;
  fuelLow?: boolean;
  beats: Record<string, Beat>;
  /** The live-run server didn't answer: only the recordings are offered. */
  offline?: boolean;
};

/**
 * Where "Run it for real" is served. The hosted site holds no keys, so NEXT_PUBLIC_PLAYGROUND_URL points
 * it at a separate server that does (see docs/deploy.md). Unset: this server's own API.
 */
const API = `${(process.env.NEXT_PUBLIC_PLAYGROUND_URL ?? "").trim().replace(/\/$/, "")}/api/playground`;
const OFFLINE: Status = { enabled: false, running: false, cooldownEndsAt: null, runsLeftToday: 0, beats: {}, offline: true };

/** The last answer, and how many checks in a row have failed since. */
const last: { good?: Status; misses: number } = { misses: 0 };

/** A short blip (a busy testnet during a run) keeps the last answer; only a few misses in a row mean offline. */
async function getStatus(since: number): Promise<Status> {
  try {
    const r = await fetch(`${API}?since=${since}`, { signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(String(r.status));
    const s = (await r.json()) as Status;
    last.good = s;
    last.misses = 0;
    return s;
  } catch {
    last.misses++;
    // the same events again would be appended twice, so a kept answer carries none
    if (last.good && last.misses < 4) return { ...last.good, job: last.good.job && { ...last.good.job, events: [] } };
    return OFFLINE;
  }
}

/** "about 5 min" / "about 40 s" */
function about(seconds: number) {
  return seconds >= 90 ? `about ${Math.round(seconds / 60)} min` : `about ${Math.max(5, Math.round(seconds / 5) * 5)} s`;
}

/** 1:05 */
function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Time-based progress for a run: elapsed against the expected length (the last real run of that demo). */
function RunProgress({ job }: { job: Job }) {
  const done = job.finishedAt !== undefined;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [done]);
  const elapsed = ((done ? job.finishedAt! : now) - job.startedAt) / 1000;
  const expected = job.expectedSeconds ?? 0;
  const over = !done && expected > 0 && elapsed > expected;
  // Never shows full until it is: a run that takes longer than usual parks at 95%.
  const frac = done ? 1 : expected > 0 ? Math.min(0.95, elapsed / expected) : 0.05;
  const label = done
    ? `${job.ok ? "Finished" : "Stopped"} in ${clock(elapsed)}`
    : over
      ? `${clock(elapsed)} elapsed · taking a little longer than last time`
      : `${clock(elapsed)} elapsed · ${expected > 0 ? `${about(expected - elapsed)} left` : "running"}`;
  return (
    <div className={`run-progress ${done ? (job.ok ? "done" : "bad") : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(frac * 100)} aria-valuetext={label}>
      <div className="run-progress-bar">
        <span style={{ transform: `scaleX(${frac})` }} />
      </div>
      <span className="run-progress-label">{label}</span>
    </div>
  );
}

const CARDS: { id: keyof typeof STORIES; title: string; about: string; icon: React.ReactNode }[] = [
  {
    id: "sales-rush",
    title: "A busy day",
    about: "Customers keep coming. Which agent can serve them all, and whose limit grows?",
    icon: <path d="M4 26l8-9 6 5 10-14M21 8h7v7" />,
  },
  {
    id: "bad-strategy",
    title: "A losing day",
    about: "Every sale starts losing money. One agent keeps paying. The other is stopped by its wallet.",
    icon: <path d="M4 8l8 9 6-5 10 14M21 26h7v-7" />,
  },
  {
    id: "hijack",
    title: "A stolen key",
    about: "A page tricks the AI, then a thief uses its key. How much does each wallet give away?",
    icon: (
      <>
        <circle cx="11" cy="16" r="6" />
        <path d="M17 16h12M25 16v5M21 16v3" />
      </>
    ),
  },
];

/** Watch a recorded run at once, or run it for real on the testnet and watch it as it happens. */
export default function PlaygroundPage() {
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<{ mode: "replay"; id: keyof typeof STORIES; key: number } | { mode: "live" } | null>(null);
  const events = useRef<{ job: number; list: StoryEvent[] }>({ job: -1, list: [] });
  const stage = useRef<HTMLDivElement>(null);

  const status = useQuery({
    queryKey: ["playground"],
    queryFn: async (): Promise<Status> => {
      const since = events.current.list.length;
      const s = await getStatus(since);
      if (s.job) {
        if (s.job.id !== events.current.job) {
          // a different run: fetch its events from the start
          events.current = { job: s.job.id, list: [] };
          if (since > 0) {
            const again = await getStatus(0);
            if (again.job) events.current = { job: again.job.id, list: again.job.events };
            return again;
          }
        }
        events.current = { job: s.job.id, list: [...events.current.list, ...s.job.events] };
      }
      return s;
    },
    refetchInterval: (q) => (q.state.data?.running ? 1_500 : 10_000),
    // A run takes minutes, so people switch tabs; keep following it (and the cooldown) while hidden.
    refetchIntervalInBackground: true,
  });
  const s = status.data;
  const running = Boolean(s?.job && s.job.finishedAt === undefined);
  const coolingFor = s?.cooldownEndsAt ? Math.max(0, Math.ceil((s.cooldownEndsAt - Date.now()) / 1000)) : 0;
  const canRun = Boolean(s?.enabled && !s.running && coolingFor <= 0 && s.runsLeftToday > 0 && s.fuelRuns !== 0);
  // The server's answer doesn't change during a cooldown, so count it down here or the buttons stay off.
  const cooling = coolingFor > 0;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!cooling) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [cooling]);

  function show() {
    setTimeout(() => stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  function watch(id: keyof typeof STORIES) {
    auto.current = false;
    clearTimeout(next.current);
    setView({ mode: "replay", id, key: Date.now() });
    show();
  }
  async function start(beat: string) {
    auto.current = false;
    clearTimeout(next.current);
    setError(null);
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ beat }) }).catch(() => null);
    if (!r) {
      setError("The live-run server didn't answer. Try again in a minute; the recordings below always work.");
      return;
    }
    if (!r.ok) {
      setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `Error ${r.status}`);
      return;
    }
    setView({ mode: "live" });
    await status.refetch();
    show();
  }

  // a run already going on when you arrive; otherwise the first story starts by itself
  useEffect(() => {
    if (view || !s) return;
    setView(running ? { mode: "live" } : { mode: "replay", id: CARDS[0].id, key: 1 });
  }, [running, view, s]);
  const auto = useRef(true);
  const next = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(next.current), []);
  /** When a story ends, the next one begins (until you choose for yourself). */
  function ended(id: keyof typeof STORIES) {
    if (!auto.current) return;
    clearTimeout(next.current);
    next.current = setTimeout(() => {
      const i = CARDS.findIndex((c) => c.id === id);
      setView({ mode: "replay", id: CARDS[(i + 1) % CARDS.length].id, key: Date.now() });
    }, 5200);
  }

  const story: Story | undefined = view?.mode === "replay" ? STORIES[view.id] : undefined;

  return (
    <main className="shell">
      <PageHead
        n="K—04"
        rail="Try it · no wallet needed"
        eyebrow="No wallet needed"
        title="Press a button. Watch the wallet *decide.*"
        lede="Watch two agents go through the same day. One has a fixed limit, the other has Kibble. Pick a story, and see the money move."
        aside={
          <Link href="/tour" className="btn ghost">
            New here? Take the tour
          </Link>
        }
      />

      <section className="stack">
        <SecHead n="01" title="Pick a *story.*" note="They play by themselves below. Pick one to jump to it." />
        <div className="beats">
          {CARDS.map((c, i) => {
            const b = s?.beats[c.id];
            return (
              <Reveal key={c.id} className={`card beat ${view?.mode === "replay" && view.id === c.id ? "on" : ""}`} delay={i * 0.1}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="beat-shot" src={`/shots/${c.id}.webp`} alt="" width={1280} height={720} loading="lazy" decoding="async" />
                <h2 className="beat-title">
                  <svg className="beat-icon" viewBox="0 0 32 32" aria-hidden="true">
                    {c.icon}
                  </svg>
                  {c.title}
                </h2>
                <p className="fine" style={{ fontSize: 15, lineHeight: 1.6 }}>
                  {c.about}
                </p>
                <div className="beat-acts">
                  <button className="btn" type="button" onClick={() => watch(c.id)}>
                    Watch it <Arrow />
                  </button>
                  {s?.enabled && b && (
                    <button className="beat-live" type="button" disabled={!canRun} onClick={() => void start(c.id)}>
                      Run it for real, {about(b.estSeconds)}
                    </button>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
        {s?.enabled && (
          <p className="fine">
            “Run it for real” sends real transactions on Aevum testnet with demo agents.{" "}
            {s.running ? "A run is going on now." : coolingFor > 0 ? `Ready again in ${coolingFor} s.` : `${s.runsLeftToday} runs left today.`}{" "}
            {s.running && view?.mode !== "live" && (
              <button type="button" className="linklike" onClick={() => (setView({ mode: "live" }), show())}>
                Watch it live
              </button>
            )}
          </p>
        )}
        {s?.enabled && (
          <p className="fine">
            Or skip the script:{" "}
            <a href="#thief" className="linklike">
              be the thief yourself
            </a>{" "}
            and pick what the stolen key pays, and to whom.
          </p>
        )}
        {s?.offline && process.env.NEXT_PUBLIC_PLAYGROUND_URL && (
          <p className="fine">The live-run server isn&rsquo;t answering right now, so only the recordings are on. Try again in a few minutes.</p>
        )}
      </section>

      {s?.enabled && s.fuelLow && (
        <p className="notice bad">
          The demo wallets are low on testnet gas: about {s.fuelRuns} {s.fuelRuns === 1 ? "run" : "runs"} left. Replays always work.
        </p>
      )}
      {error && (
        <p className="notice bad" role="alert">
          {error}
        </p>
      )}

      <div ref={stage} className="story-anchor">
        {story && view?.mode === "replay" && (
          <section className="stack">
            <SecHead n="02" title={story.title.replace(/(\w+)$/, "*$1.*")} note="Same customers, same attack, two kinds of wallet." />
            <StoryPlayer
              run={view.key}
              events={story.events}
              focus={FOCUS[story.id] as Focus}
              onDone={() => ended(view.id)}
              source={`${story.source}, ${story.recorded}. Run it for real above to see it happen on the testnet.`}
            />
          </section>
        )}
        {view?.mode === "live" && s?.job && (
          <section className="stack">
            <SecHead n="02" title="The run, *live.*" note={`${s.beats[s.job.beat]?.title ?? s.job.beat}, on Aevum testnet.`} />
            <RunProgress job={s.job} />
            {s.job.finishedAt !== undefined && !s.job.ok && <p className="notice bad">This run stopped early. The details are in the technical log below.</p>}
            <StoryPlayer key={s.job.id} live events={events.current.job === s.job.id ? events.current.list : []} focus={(FOCUS[s.job.beat] ?? "sales") as Focus} />
            <details className="card terminal tech">
              <summary>Technical log</summary>
              <pre tabIndex={0}>{s.job.lines.length ? s.job.lines.join("\n") : "Starting…"}</pre>
            </details>
          </section>
        )}
      </div>
      {s?.enabled && (
        <section className="stack" id="thief">
          <SecHead n="03" title="Be the *thief.*" note="You stole Agent A’s key. Pick the payment; both wallets get the same order, and each contract answers on chain." />
          <Thief api={API} />
        </section>
      )}
      {!s && status.error && <p className="fine">Couldn&apos;t reach the server. Replays still work.</p>}
    </main>
  );
}
