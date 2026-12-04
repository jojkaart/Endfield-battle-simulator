// The Gloomwald's Rage (eny_0127_bigents*) fights' openings (round 37, the stage agent: Tower 19's `shieldstack` 3, read
// by nothing): per development log against a bigents, the log's first damage hit, the replay's landings before it (each
// unlogged: the game's hit dealt nothing, or there was nothing to hit) and the enemy-side buffs the log lists with a
// `since` before it (a teammate's hit that reached the enemy and applied its effects while dealing nothing).
//
//   node scripts/probes/stages/bigents-opening.ts [fixture…]
//
// Read with `efsim gamedata enemy <fixture>` (the stage's text) and docs/open-problems.md "Tower 19's shield stacks
// (round 37)". Prints the log's ids, never a hold-out (devFixtures).

import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/stages/bigents-opening.ts [fixture…]: each bigents log's first logged hit, the replay's landings before it, the enemy-side buffs listed with an earlier start\n");
  process.exit(0);
}
const data = loadGameData();
const ids = process.argv.slice(2);
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (!fx.enemy?.id.startsWith("eny_0127_bigents")) continue;
  const first = Math.min(...fx.hits.filter((h) => h.value > 0).map((h) => h.t));
  const replay = logBuffReplay(data, fx).replay;
  const before = replay.hits.filter((h) => secondsOf(h.frame) * 1000 < first - 50);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const groups = new Map<string, { n: number; from: number; to: number; dmg: number }>();
  for (const h of before) {
    const k = `${name(h.operator)} ${h.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${h.hitId}`;
    const t = secondsOf(h.frame);
    const g = groups.get(k) ?? { n: 0, from: t, to: t, dmg: 0 };
    groups.set(k, { n: g.n + 1, from: Math.min(g.from, t), to: Math.max(g.to, t), dmg: g.dmg + (h.exact ?? 0) });
  }
  const total = fx.hits.reduce((a, h) => a + h.value, 0);
  const early = new Map<string, number>();
  for (const h of fx.hits) for (const e of [...(h.effects ?? []), ...(h.boundaryEffects ?? [])]) {
    if (typeof e.since !== "number" || e.since >= first) continue;
    if (["damageTaken", "susceptibility", "resistance", "defense"].includes(e.zone) || /eny|enemy|vul/.test(e.buff)) {
      const k = `${e.buff} from ${name(e.source ?? "?")}`;
      early.set(k, Math.min(early.get(k) ?? Infinity, e.since));
    }
  }
  process.stdout.write(`${short} (${fx.stage ?? fx.enemy.id}): first logged hit ${(first / 1000).toFixed(2)} s; the replay's landings before it ${before.length} (${((100 * [...groups.values()].reduce((a, g) => a + g.dmg, 0)) / total).toFixed(2)}% of the logged total)\n`);
  for (const [k, g] of groups) process.stdout.write(`    ${g.from.toFixed(2)}–${g.to.toFixed(2)} s  ${k} ×${g.n}\n`);
  for (const [k, since] of early) process.stdout.write(`    listed on the enemy since ${(since / 1000).toFixed(2)} s: ${k}\n`);
}
