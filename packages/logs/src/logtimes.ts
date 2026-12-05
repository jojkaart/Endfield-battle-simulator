// The log's shape in time, from its hits alone (no replay, no check): the away stretches and the lives' ends at them.
// Round 46 (the round-45-resources report point 2): awayWindows lived in enginecheck.ts, which imports stage.ts, so a
// stage helper reading the away stretches (stage.ts fixtureRevivals) made an import cycle; stage rules, the check and
// the views read the log's gaps and lives here.

import { type LogFixture, type LogHit } from "./zmdlogs.ts";

/** A stretch with no logged hit at least this long is the enemy out of reach (engine assumption enemy-away). */
export const ENEMY_AWAY_MS = 6000;

/** The fight's stretches between consecutive logged hits of ENEMY_AWAY_MS or more (ms). */
export function awayWindows(fx: Pick<LogFixture, "hits">): { readonly from: number; readonly to: number }[] {
  const ts = [...new Set(fx.hits.map((h) => h.t))].sort((a, b) => a - b);
  const out: { from: number; to: number }[] = [];
  for (let i = 1; i < ts.length; i++) if ((ts[i] as number) - (ts[i - 1] as number) >= ENEMY_AWAY_MS) out.push({ from: ts[i - 1] as number, to: ts[i] as number });
  return out;
}

/** How far past a whole number of Max HPs the damage may be where the enemy goes away at a life's end (its last hits land as it goes). */
export const LIFE_END_OVER = 0.1;

/** A life's end in the log: an away stretch (ms) where the damage so far is `lives` whole Max HPs to LIFE_END_OVER more. */
export interface LifeEnd {
  readonly from: number;
  readonly to: number;
  /** The damage logged up to the stretch's start, its last hit included. */
  readonly dealt: number;
  /** The whole Max HPs in `dealt` (at least 1). */
  readonly lives: number;
}

/**
 * The away stretches (awayWindows) that end a life of an enemy of Max HP `max`: where the damage so far is a whole
 * number of Max HPs or up to LIFE_END_OVER of one more (enginecheck.ts lastLifeKilled: a fight's kill after its last
 * one; stage.ts fixtureRevivals: the Si boss's first, which it answers with a revival).
 */
export function lifeEnds(fx: Pick<LogFixture, "hits">, max: number): LifeEnd[] {
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const out: LifeEnd[] = [];
  let dealt = 0;
  let i = 0;
  for (const w of awayWindows(fx)) {
    while (i < hits.length && (hits[i] as LogHit).t <= w.from) dealt += (hits[i++] as LogHit).value;
    const lives = Math.floor(dealt / max + 1e-3);
    if (lives >= 1 && dealt - lives * max < LIFE_END_OVER * max) out.push({ from: w.from, to: w.to, dealt, lives });
  }
  return out;
}
