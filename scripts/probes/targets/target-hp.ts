// Round 34 (several targets, 2026-12-02): each target's assigned damage against one target's HP. In a fight read per
// target whose last hit kills, every target dies of damage capped at its HP left, so a target's logged hits sum to its
// HP (one value per enemy type: the fight's total over its kills where every target dies). The check's assignment
// (packages/logs targets.ts assignTargets, `zmdlogs hits --json` target.index) reads hits by their state's fit and,
// among equal fits, gives a hit to the target hit last, so its sums show where it went wrong: 9c6e (Hard 31's
// Wanderers, nine targets of 369,801) at b0fcc51 had T3 +614 over, its T10 (58.90–63.34 s) 78,903, which with T4's
// 290,277 hits before 58.90 s make 369,180 (one target, killed at 63.34 s), and T4's later 505,590 with T6's 230,830
// the two killed together at 79.85 s (736,420, two HPs); with units read by their latest instance (round 34, targets.ts
// unitsAt) T4 is the one killed at 63.34 s (366,931, −2,870) and the 79.85 s pair 507,839 / 230,830, still uneven.
// 6339: its two 19.91 s Inksoul bursts (60,940, no landing the check reads: Fixed DMG) both on T3 (+60,940; T4 −60,937).
//
//   node scripts/probes/targets/target-hp.ts [fixture…]   (default: every development log marked severalTargets)
//
// Per fixture: the total, the kills (capped hits; one ms with two capped hits counts two), the HP the total gives when
// the last hit kills (total / kills), then per target its hits, sum, first and last ms, kill, and the sum against the
// HP; with --cum <target> the running sum of one target's hits (a merge candidate: two targets whose sums add to one
// HP by a kill). Writes nothing.
import { loadGameData } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const cumAt = args.indexOf("--cum");
const cumTarget = cumAt >= 0 ? Number(args[cumAt + 1]) : null;
const ids = args.filter((a, i) => !a.startsWith("--") && (cumAt < 0 || i !== cumAt + 1));
const data = loadGameData();
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (!fx.severalTargets) continue;
  const records = await hitsOf(() => data, short);
  const total = records.reduce((s, r) => s + r.value, 0);
  const last = Math.max(...fx.hits.map((h) => h.t));
  const capped = fx.hits.filter((h) => h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value);
  const endsInKill = capped.some((h) => h.t === last);
  const hp = endsInKill && capped.length ? total / capped.length : null;
  console.log(`${short}: total ${total}, ${capped.length} kill(s)${endsInKill ? `, the last hit a kill: HP ${hp?.toFixed(0)} (total / kills)` : ", the fight doesn't end in a kill: no HP from it"}`);
  const by = new Map<number, typeof records>();
  for (const r of records) {
    const t = r.target?.index;
    if (t === undefined || t === null) continue;
    by.set(t, [...(by.get(t) ?? []), r]);
  }
  for (const [t, rs] of [...by].sort((a, b) => Math.min(...a[1].map((r) => r.t)) - Math.min(...b[1].map((r) => r.t)))) {
    const sum = rs.reduce((s, r) => s + r.value, 0);
    const kill = rs.find((r) => r.target?.kills);
    const off = hp !== null ? ` (${sum - hp >= 0 ? "+" : ""}${(sum - hp).toFixed(0)} against the HP)` : "";
    console.log(`  T${t}  ${rs.length} hit(s)  ${sum}${off}  ${(Math.min(...rs.map((r) => r.t)) / 1000).toFixed(2)}–${(Math.max(...rs.map((r) => r.t)) / 1000).toFixed(2)} s  ${kill ? `killed at ${(kill.t / 1000).toFixed(2)} s` : "no kill"}`);
    if (cumTarget === t) {
      let c = 0;
      for (const r of [...rs].sort((a, b) => a.t - b.t)) {
        c += r.value;
        console.log(`    ${(r.t / 1000).toFixed(3)}  ${r.value}  ${c}  ${r.operator} ${r.event}`);
      }
    }
  }
}
