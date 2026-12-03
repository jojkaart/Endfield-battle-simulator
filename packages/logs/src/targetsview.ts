// `efsim zmdlogs targets <fixture>` (round 31, the round-32-stages report point 3): a fight read per target (fixture
// severalTargets) as each target's span in time: its first and last logged hit, its kill or none, its hit count, the
// operators that hit it, and against number-shielded targets (Hard 33's slugs: EnemyData.numberShield) whether
// shieldBreaks counts its first hit as a shield the team's hits broke (each 20 team SP in the replay). The check's
// assignment (BuffReplay.targets.assignment: the hits' targets as the check reads them), not `replay --targets`'
// landing labels, which can differ (6339's T2 had a kill and no LAND line). Round 35 (the round-34 several-targets
// report point 3): each target's logged damage, and against the fixture's HP (severalTargets.hp) how far off it is (a
// killed target's hits sum to its HP where the assignment is right: scripts/probes/targets/target-hp.ts).

import type { GameData } from "@efsim/engine";
import { logBuffReplay } from "./logcheck.ts";
import { shieldBreaks, targetSpans } from "./targets.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { secondsText as s } from "./labels.ts";
import { fixtureData } from "./fixturedata.ts";

/** The lines of `zmdlogs targets` for one log. */
export function targetsView(data: GameData, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>> } = {}): string {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, Object.keys(opts.assume ?? {}).length ? { assume: opts.assume ?? {} } : undefined);
  const assignment = replay.targets?.assignment;
  if (!assignment) return `${fx.id}: the fight isn't read per target (no severalTargets mark, or a reading that reads one target): one target, the whole log`;
  const shielded = data.enemies[fx.enemy.id]?.numberShield !== undefined;
  const broke = new Map(shieldBreaks(assignment).map((b) => [b.target, b.t]));
  const name = (op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");
  const ops = new Map<number, Map<string, number>>();
  const dealt = new Map<number, number>();
  for (const [h, x] of assignment.of) {
    const m = ops.get(x.target) ?? new Map<string, number>();
    m.set(h.operator, (m.get(h.operator) ?? 0) + 1);
    ops.set(x.target, m);
    dealt.set(x.target, (dealt.get(x.target) ?? 0) + h.value);
  }
  const hp = fx.severalTargets?.hp;
  const out = [
    `${fx.id}: the check's targets (its assignment of the logged hits, in order of first hit: ${assignment.count} target(s)), each as a span: first and last logged hit (s), its kill (a capped hit) or none logged, its hits, their logged damage${hp !== undefined ? ` and its difference from the fixture's HP (severalTargets.hp ${hp}: a killed target's hits sum to it)` : " (no severalTargets.hp in the fixture: no HP to hold it to)"} and who dealt them${shielded ? "; a number shield its first hit broke (targets.ts shieldBreaks: another target the log hit still alive then; each 20 team SP in the replay), else the stage's unshielding" : ""}`,
    `  target  first     last      kill              hits  damage  ${hp !== undefined ? " ± HP     " : ""}${shielded ? "shield    " : ""}operators`,
  ];
  for (const t of targetSpans(assignment)) {
    const kill = t.kill !== null ? s(t.kill) : "no logged kill";
    const shield = shielded ? (broke.has(t.target) ? "broken    " : "stage     ") : "";
    const who = [...(ops.get(t.target) ?? new Map<string, number>())].sort((a, b) => b[1] - a[1]).map(([op, n]) => `${name(op)} ${n}`).join(", ");
    const sum = Math.round(dealt.get(t.target) ?? 0);
    const off = hp !== undefined ? `${`${sum - hp >= 0 ? "+" : ""}${Math.round(sum - hp)}`.padStart(8)}  ` : "";
    out.push(`  T${String(t.target).padEnd(5)}  ${s(t.first).padEnd(8)}  ${s(t.last).padEnd(8)}  ${kill.padEnd(16)}  ${String(t.hits).padStart(4)}  ${String(sum).padStart(6)}  ${off}${shield}${who}`);
  }
  return out.join("\n");
}
