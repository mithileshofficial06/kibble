"use client";

import Link from "next/link";
import { amt, useDeployment, useDrawers, useReceipts, type AgentName, type Receipt } from "@/lib/kibble";

const SHOWN: AgentName[] = ["A", "A_FIXED", "B", "B_FIXED"];
const LABEL: Record<AgentName, string> = { A: "A", A_FIXED: "A′ fixed", B: "B", B_FIXED: "B′ fixed", W: "W" };

function ago(t: bigint) {
  const s = Math.max(0, Math.floor(Date.now() / 1000) - Number(t));
  if (s < 90) return `${s}s ago`;
  if (s < 5400) return `${Math.round(s / 60)}m ago`;
  if (s < 129600) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

/** The latest receipts of the demo drawers, read from the contracts, scrolling under the hero. */
export function ChainStrip() {
  const dep = useDeployment();
  const live = useDrawers(dep.data);
  const d = live.data?.drawers;
  const r0 = useReceipts(dep.data?.drawers.A, d?.A?.receiptCount, 4);
  const r1 = useReceipts(dep.data?.drawers.A_FIXED, d?.A_FIXED?.receiptCount, 4);
  const r2 = useReceipts(dep.data?.drawers.B, d?.B?.receiptCount, 4);
  const r3 = useReceipts(dep.data?.drawers.B_FIXED, d?.B_FIXED?.receiptCount, 4);

  // Take turns between the drawers (newest first in each), so no single agent fills the strip.
  const rows: { who: AgentName; r: Receipt }[] = [];
  const lists = [r0, r1, r2, r3].map((q) => q.data ?? []);
  for (let k = 0; k < 4; k++) lists.forEach((l, i) => l[k] && rows.push({ who: SHOWN[i], r: l[k] }));

  const states = SHOWN.filter((n) => d?.[n]).map((n) => ({ who: n, state: d![n]!.state, t: d![n]!.limitT }));

  const items = (
    <>
      {states.map((s) => (
        <span key={`s-${s.who}`} className="k-strip-item">
          {LABEL[s.who]} <b data-state={s.state}>{s.state}</b> limit <em>{amt(s.t)}</em>
        </span>
      ))}
      {rows.map(({ who, r }) => (
        <span key={`${who}-${r.id}`} className="k-strip-item">
          {LABEL[who]} receipt #{r.id} paid <b>{amt(r.amount)}</b> limit <em>{amt(r.limitT)}</em> <i>{ago(r.time)}</i>
        </span>
      ))}
    </>
  );

  return (
    <div className="k-strip k-rv" style={{ "--d": "1.2s" } as React.CSSProperties}>
      <span className="k-strip-tag">
        <span className="k-dot" aria-hidden="true" /> On chain
      </span>
      <div className="k-strip-run" aria-label="Latest receipts of the demo agents, read from the Aevum testnet">
        {rows.length || states.length ? (
          <div className="k-strip-track">
            <div>{items}</div>
            <div aria-hidden="true">{items}</div>
          </div>
        ) : (
          <span className="k-strip-item">Reading the Aevum testnet…</span>
        )}
      </div>
      <Link href="/live" className="k-strip-go">
        Live view →
      </Link>
    </div>
  );
}
