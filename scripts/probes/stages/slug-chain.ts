// Hard 33's stage unshielding chain against the shield breaks the replay counts, 2026-12-02 (round 33, stages; in-game
// test 119 decided by the data). The slug's own buffs (packages/data stageRules.ts loadNumberShieldRules): the stage
// unshields one slug for good at the start (buff_eny_0129_slwood_noshield_hdg033) and, at that slug's death only,
// another living slug picked at random, shielded or already broken; neither gives SP. Every other slug's first logged
// hit follows a break by the team's hits (3 qualifying hits, 20 SP). So a target first hit while the chain's slug
// lives was broken; one first hit after the chain's slug died may be its successor. Per development log against
// eny_0129_slwood_hdg033, each target of the check's assignment (targets.ts targetSpans) with what shieldBreaks calls
// it, and for a death without a capped hit the earliest ms it fits the logged damage: n deaths by a moment need n
// slugs of damage logged by then (1.2 Max HP each, the fights' totals: probes/targets/slugs.ts), then and at every
// capped kill after it. 2026-12-02: 6339's and f574's chains are their "stage" rows exactly (6339 T0 → T1 → T3 → T4 →
// T5 → T6 or T7, f574 T0 → T1 → T4 → T5 → T7); 7b54's first slug T0 (three hits 5.27–14.50 s, no capped hit) died no
// earlier than 37.19 s (5.00 slugs logged, four capped kills before it), after every other target's first hit: seven
// breaks while it lived, as shieldBreaks counts (its successor was a slug already broken).
//
//   node scripts/probes/stages/slug-chain.ts
//
// Development logs only (devFixtures). Writes nothing.
import { loadGameData } from "@efsim/data";
import { Attr } from "@efsim/engine";
import { devFixtures, logBuffReplay, shieldBreaks, targetSpans, type TargetAssignment } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const SLUG = "eny_0129_slwood_hdg033";
/** A slug's HP in the data's Max HP (probes/targets/slugs.ts: 9.6 Max HP = 8 × 1.2). */
const SLUG_HP = 1.2;
const data = loadGameData();
const s = (ms: number) => (ms / 1000).toFixed(2);

for (const { short, fx } of devFixtures({})) {
  if (fx.enemy.id !== SLUG) continue;
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp] ?? NaN;
  const slug = SLUG_HP * max;
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const upTo = (t: number) => hits.filter((h) => h.t <= t).reduce((x, h) => x + h.value, 0) / slug;
  const targets = logBuffReplay(data, fx).replay.targets as { assignment: Pick<TargetAssignment, "of"> } | undefined;
  if (!targets) {
    process.stdout.write(`${short}: not read per target\n`);
    continue;
  }
  const spans = targetSpans(targets.assignment);
  const broken = new Set(shieldBreaks(targets.assignment).map((b) => b.target));
  const kills = spans.map((x) => x.kill).filter((k): k is number => k !== null).sort((a, b) => a - b);
  process.stdout.write(`${short}: ${spans.length} targets, ${kills.length} capped kills, ${broken.size} breaks (shieldBreaks)\n`);
  for (const x of spans) {
    let death = x.kill !== null ? `kill ${s(x.kill)} (${upTo(x.kill).toFixed(2)} slugs logged)` : "no capped kill";
    if (x.kill === null) {
      // The earliest ms after its last hit where one more death fits the logged damage then and at every capped kill
      // after it (n deaths by a moment need n slugs of damage logged by then).
      const dead = (t: number) => kills.filter((k) => k <= t).length + 1;
      // Within 0.01 slug: the last kill's 8.00 is 7.9997 (the slugs' HP rounded in the log's capped values).
      const fits = (t: number) => upTo(t) >= dead(t) - 0.01 && kills.filter((k) => k >= t).every((k) => upTo(k) >= dead(k) - 0.01);
      const after = hits.find((h) => h.t > x.last && fits(h.t));
      death += after ? `: its death no earlier than ${s(after.t)} (${upTo(after.t).toFixed(2)} slugs logged, ${kills.filter((k) => k <= after.t).length} capped kills by then)` : ": no ms after its last hit where one more death fits";
    }
    process.stdout.write(`  T${x.target}\tfirst ${s(x.first)}\tlast ${s(x.last)}\t${broken.has(x.target) ? "broken" : "stage"}\t${death}\n`);
  }
}
