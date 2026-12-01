"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StatePill } from "@/components/ui";

type Side = {
  label: string;
  address: string;
  state: string;
  allowance: string;
  maxLossNow: string;
  balance: string;
};
type Look = {
  enabled: boolean;
  error?: string;
  explorer?: string | null;
  thief?: string;
  supplier?: string;
  agentKey?: string;
  sides?: { fixed: Side; kibble: Side };
  triesLeft?: number;
  busy?: boolean;
};
type Attempt = {
  side: "fixed" | "kibble";
  label: string;
  paid: boolean;
  text: string;
  reason?: string;
  txHash: string;
  after: Side;
};
type Try = {
  id: number;
  to: string;
  amount: string;
  attempts: Attempt[];
  explorer?: string | null;
};
type Resumed = {
  side: string;
  label: string;
  from: string;
  to: string;
  txHash: string;
};

const TARGETS = [
  {
    id: "thief",
    label: "The thief’s own wallet",
    hint: "a stranger the owner never approved",
  },
  {
    id: "supplier",
    label: "The agent’s usual supplier",
    hint: "approved, so the thief overbuys from it",
  },
  { id: "mine", label: "An address you paste", hint: "your own wallet, say" },
] as const;
type Target = (typeof TARGETS)[number]["id"];

const AMOUNTS = ["0.01", "0.05", "0.2", "1", "1000"];

/** 50000 -> "0.05" */
function tusd(base: string | bigint) {
  const v = Number(base) / 1e6;
  return v.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

function short(a: string) {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function TxLink({
  explorer,
  hash,
  children,
}: {
  explorer?: string | null;
  hash: string;
  children: React.ReactNode;
}) {
  if (!explorer || !/^0x[0-9a-fA-F]{64}$/.test(hash)) return <>{children}</>;
  return (
    <a href={`${explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/**
 * "Be the thief": the visitor holds Agent A's stolen key and picks the payment. The server sends the same
 * payment from the fixed drawer and the Kibble drawer; each contract's own answer comes back with its
 * transaction. Nothing is scripted: the visitor picks, the chain decides.
 */
export function Thief({ api }: { api: string }) {
  const url = `${api}/thief`;
  const [target, setTarget] = useState<Target>("thief");
  const [mine, setMine] = useState("");
  const [amount, setAmount] = useState("0.05");
  const [sending, setSending] = useState<null | "try" | "resume">(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState<Try[]>([]);
  const [resumed, setResumed] = useState<Resumed[] | null>(null);
  const [taken, setTaken] = useState({ fixed: 0n, kibble: 0n });

  const look = useQuery({
    queryKey: ["thief"],
    queryFn: async (): Promise<Look> => {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      return (await r.json()) as Look;
    },
    refetchInterval: 20_000,
    retry: 1,
  });
  const l = look.data;
  if (!l?.enabled || !l.sides) return null;
  const sides = l.sides;
  const stopped = (["fixed", "kibble"] as const).filter(
    (k) => sides[k].state === "Paused" || sides[k].state === "Braked",
  );
  const to = target === "mine" ? mine.trim() : target;
  const validTo = target !== "mine" || /^0x[0-9a-fA-F]{40}$/.test(to);
  const validAmount =
    /^\d{1,7}(\.\d{1,6})?$/.test(amount.trim()) && Number(amount) > 0;
  const outOfTries = l.triesLeft !== undefined && l.triesLeft <= 0;

  async function post(body: object) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(150_000),
    }).catch(() => null);
    if (!r)
      throw new Error(
        "The live-run server didn't answer. Try again in a minute.",
      );
    const j = (await r.json().catch(() => ({}))) as {
      error?: string;
      look?: Look;
      triesLeft?: number;
    };
    if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
    if (j.look) look.refetch();
    return j;
  }

  async function steal() {
    setError(null);
    setResumed(null);
    setSending("try");
    try {
      const j = (await post({ action: "try", to, amount: amount.trim() })) as {
        attempts: Attempt[];
        explorer?: string | null;
      };
      const amt = BigInt(Math.round(Number(amount) * 1e6));
      setTaken((t) => ({
        fixed:
          t.fixed +
          (j.attempts.find((a) => a.side === "fixed")?.paid ? amt : 0n),
        kibble:
          t.kibble +
          (j.attempts.find((a) => a.side === "kibble")?.paid ? amt : 0n),
      }));
      setTries((ts) =>
        [
          {
            id: Date.now(),
            to:
              target === "mine"
                ? short(to)
                : TARGETS.find((x) => x.id === target)!.label.toLowerCase(),
            amount: amount.trim(),
            attempts: j.attempts,
            explorer: j.explorer,
          },
          ...ts,
        ].slice(0, 8),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(null);
    }
  }

  async function resume() {
    setError(null);
    setSending("resume");
    try {
      const j = (await post({ action: "resume" })) as { resumed: Resumed[] };
      setResumed(j.resumed);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(null);
    }
  }

  const lastTry = tries[0];

  return (
    <div className="thief">
      <div className="card thief-form">
        <p className="card-label">
          You hold Agent A&rsquo;s key ({short(l.agentKey ?? "")})
        </p>
        <fieldset className="thief-field">
          <legend>Pay to</legend>
          <div className="thief-seg" role="radiogroup" aria-label="Pay to">
            {TARGETS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={target === t.id}
                className={target === t.id ? "on" : ""}
                onClick={() => setTarget(t.id)}
              >
                <span>{t.label}</span>
                <small>{t.hint}</small>
              </button>
            ))}
          </div>
          {target === "mine" && (
            <input
              className="mono"
              aria-label="Address to pay"
              placeholder="0x…"
              value={mine}
              maxLength={42}
              onChange={(e) => setMine(e.target.value)}
            />
          )}
        </fieldset>
        <fieldset className="thief-field">
          <legend>Amount, in tUSD8</legend>
          <div className="thief-amounts">
            {AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                className={amount === a ? "on" : ""}
                onClick={() => setAmount(a)}
              >
                {a}
              </button>
            ))}
            <input
              aria-label="Another amount, in tUSD8"
              placeholder="Other amount"
              inputMode="decimal"
              value={AMOUNTS.includes(amount) ? "" : amount}
              maxLength={14}
              onChange={(e) => setAmount(e.target.value.trim())}
            />
          </div>
        </fieldset>
        <div className="thief-go">
          <button
            className="btn warn"
            type="button"
            disabled={
              !validTo ||
              !validAmount ||
              sending !== null ||
              outOfTries ||
              l.busy
            }
            onClick={() => void steal()}
          >
            {sending === "try"
              ? "Sending from both wallets…"
              : `Steal ${validAmount ? amount : "…"} tUSD8`}
          </button>
          <span className="fine">
            {sending === "try"
              ? "Two real transactions on the testnet, a few seconds each."
              : l.busy
                ? "The key is busy (a run or another visitor). Try again shortly."
                : outOfTries
                  ? "You've used today's tries."
                  : `${l.triesLeft} tries left today. Both wallets get the same order.`}
          </span>
        </div>
      </div>

      <div className="thief-sides">
        {(["fixed", "kibble"] as const).map((k) => {
          const s = sides[k];
          const a = lastTry?.attempts.find((x) => x.side === k);
          return (
            <div
              key={k}
              className={`card thief-side ${a ? (a.paid ? "danger" : "safe") : ""}`}
            >
              <div className="thief-side-head">
                <h3>{k === "kibble" ? "Kibble" : "Fixed limit"}</h3>
                <StatePill state={s.state} />
              </div>
              <dl>
                <div>
                  <dt>A thief could still take</dt>
                  <dd className={k === "kibble" ? "" : "bad"}>
                    {tusd(s.maxLossNow)}
                  </dd>
                </div>
                <div>
                  <dt>You&rsquo;ve taken this visit</dt>
                  <dd className={taken[k] > 0n ? "bad" : ""}>
                    {tusd(taken[k])}
                  </dd>
                </div>
              </dl>
              {a ? (
                <p
                  className={`thief-answer ${a.paid ? "paid" : "refused"}`}
                  aria-live="polite"
                >
                  <strong>
                    {a.paid
                      ? `Paid ${lastTry.amount} to ${lastTry.to}.`
                      : a.text}
                  </strong>{" "}
                  <TxLink explorer={lastTry.explorer} hash={a.txHash}>
                    {lastTry.explorer ? "See the transaction" : ""}
                  </TxLink>
                </p>
              ) : (
                <p className="fine">Waiting for your order.</p>
              )}
            </div>
          );
        })}
      </div>

      {stopped.length > 0 && (
        <div className="notice good thief-stopped">
          <p>
            {stopped
              .map((k) => (k === "kibble" ? "Kibble" : "The fixed wallet"))
              .join(" and ")}{" "}
            {stopped.length > 1 ? "are" : "is"}{" "}
            {sides[stopped[0]].state.toLowerCase()}. Every payment with this key
            is refused now, and the key can&rsquo;t undo it: only the owner and
            the guardian, signing together, can.
          </p>
          <button
            className="btn small secondary"
            type="button"
            disabled={sending !== null || l.busy || outOfTries}
            onClick={() => void resume()}
          >
            {sending === "resume"
              ? "Owner and guardian signing…"
              : "Play the owner: resume it"}
          </button>
        </div>
      )}
      {resumed && (
        <p className="notice good">
          <span>
            {resumed.length
              ? resumed.map((r, i) => (
                  <span key={r.txHash}>
                    {i > 0 && " "}
                    {r.label}: {r.from} → {r.to}, co-signed by the owner and the
                    guardian.{" "}
                    <TxLink explorer={l.explorer} hash={r.txHash}>
                      {l.explorer ? "See the transaction" : ""}
                    </TxLink>
                  </span>
                ))
              : "Nothing to resume: someone already did."}
          </span>
        </p>
      )}
      {error && (
        <p className="notice bad" role="alert">
          {error}
        </p>
      )}

      {tries.length > 1 && (
        <details className="card thief-log">
          <summary>Your tries this visit ({tries.length})</summary>
          <ol>
            {tries.map((t) => (
              <li key={t.id}>
                <span className="mono">
                  {t.amount} to {t.to}
                </span>
                {t.attempts.map((a) => (
                  <span key={a.side} className={a.paid ? "bad" : "good"}>
                    {a.label}:{" "}
                    <TxLink explorer={t.explorer} hash={a.txHash}>
                      {a.paid
                        ? "paid"
                        : a.text.replace(/^Refused: /, "refused, ")}
                    </TxLink>
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </details>
      )}
      <p className="fine">
        Every answer above is the drawer contract&rsquo;s own, from a real
        transaction on Aevum testnet. Kibble&rsquo;s limit is earned, so a key
        with no sales behind it can&rsquo;t spend much. The fixed wallet pays
        anything under its limit to its approved supplier, every window, until a
        human notices.
      </p>
    </div>
  );
}
