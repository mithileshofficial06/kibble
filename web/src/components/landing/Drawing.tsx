"use client";

import { amt, useDeployment, useDrawerConfig, useDrawers } from "@/lib/kibble";

/*
 * The hero's backdrop, drawn like a technical sheet: edge rulers, a wide grid, registration marks,
 * and two dimension lines on the wordmark that carry real numbers read from the chain:
 * Agent A's earned limit (T) and the owner's one setting, the most it may lose in a week.
 */
export function Drawing() {
  const dep = useDeployment();
  const live = useDrawers(dep.data);
  const a = live.data?.drawers.A;
  const cfg = useDrawerConfig(dep.data?.drawers.A);
  const t = a ? amt(a.limitT) : "…";
  const loss = cfg.data ? amt(cfg.data.maxWeeklyLoss) : "…";

  return (
    <>
      <div className="k-sheet" aria-hidden="true">
        <i className="k-ruler l" />
        <i className="k-ruler r" />
        <i className="k-reg tl" />
        <i className="k-reg tr" />
        <i className="k-reg bl" />
        <i className="k-reg br" />
      </div>
      <div className="k-dim k-dim-t" title="Agent A's spending limit, earned from its sales (read from the chain)">
        <span>
          T = {t} <em>earned</em>
        </span>
      </div>
      <div className="k-dim k-dim-w" title="The owner's one setting: the most Agent A may lose in a week">
        <span>
          max weekly loss
          <b>{loss}</b>
        </span>
      </div>
    </>
  );
}
