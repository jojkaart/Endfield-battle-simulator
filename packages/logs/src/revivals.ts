// A boss's revivals in a logged fight (EnemyData.revival, round 45: the Si boss's life's end, which the level answers
// with full ultimate bars): where the log's enemy goes away as the damage reaches its Max HP. The log check's replay
// casts them as enemy actions `revival` (replayrun.ts).

import { Attr, type GameData } from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { awayWindows } from "./enginecheck.ts";
import type { ReplayEventStep } from "./replaysteps.ts";

/** How far past a whole number of Max HPs the damage may be where the enemy goes away at a life's end (its last hits land as it goes). */
const LIFE_END_OVER = 0.1;

/**
 * The ms of each life's end the fight's enemy answers with a revival (EnemyData.revival, round 45: the Si boss), from
 * the log: the first away stretch (enginecheck.ts awayWindows) that starts where the damage so far is the enemy's Max
 * HP or up to LIFE_END_OVER of one more: `lifeEnd` its start (the life's last logged hit, which sends the level its
 * signal), `back` its end (the boss's first logged hit after it). None for an enemy without a revival, or one of
 * several targets. Every development Si-boss fight has one, at 50–52% of its total (0c14 87.40–107.27 s, 3f78
 * 22.69–43.46 s, 4a64 29.15–51.31 s).
 */
export function fixtureRevivals(data: GameData, fx: LogFixture): { readonly lifeEnd: number; readonly back: number }[] {
  data = fixtureData(data, fx);
  if (fx.severalTargets || !data.enemies[fx.enemy.id]?.revival) return [];
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  if (!max) return [];
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  let dealt = 0;
  let i = 0;
  for (const w of awayWindows(fx)) {
    while (i < hits.length && (hits[i] as LogHit).t <= w.from) dealt += (hits[i++] as LogHit).value;
    const lives = Math.floor(dealt / max + 1e-3);
    // The first life's end only: the boss revives once (the second's end is its death: d774's and de6a's stretch at
    // 100% of their totals, 124.50 and 142.45 s).
    if (lives === 1 && dealt - max < LIFE_END_OVER * max) return [{ lifeEnd: w.from, back: w.to }];
  }
  return [];
}

/** A boss's revival as a replay event (replaysteps.ts runEventStep: engine reviveTeam), no trigger run. */
export function revivalEvent(frame: number): { readonly frame: number; readonly event: ReplayEventStep } {
  return { frame, event: { words: "the boss's revival (its life's end: every operator's ultimate bar full)", make: () => {
        throw new Error("a revival step makes no battle event (runEventStep refills the bars)");
      }, landings: [], revival: true } };
}
