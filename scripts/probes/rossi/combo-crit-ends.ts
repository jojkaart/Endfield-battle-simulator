// Round 28 (the 1.7 builds branch, 2026-12-01): Rossi's combo_crit (Moment of Blazing Shadow's Crit Rate and Crit DMG,
// buff_chr_0028_wulfa_combo_criticalrate, which no log lists) — each replay window's end against her crit hits in the
// 1.5 s before and after it (logged ÷ predicted): ×0.750 just before an end is the game's buff gone already (the
// replay's end late), ×1.333 / ×1.208 just after one is the game's still on (the replay's end early). 802e 59.02 s:
// the ultimate's slash2 (1,608,042) 50 ms after the replay's end at 58.97 s.
//
//   node scripts/probes/rossi/combo-crit-ends.ts
//
// Development logs with Rossi (devFixtures), through the replay view (one CLI run per log) and hitsOf. Writes nothing.
import { spawnSync } from "node:child_process";
import { loadGameData } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
for (const { short } of devFixtures({ withAllOperators: ["chr_0028_wulfa"] })) {
  const r = spawnSync("npm", ["run", "-s", "efsim", "--", "zmdlogs", "replay", short, "--kit-buff", "chr_0028_wulfa:combo_crit", "--against-lanes"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const ends = [...r.stdout.matchAll(/ends: replay to ([\d.]+) \(([^)]*)\)/g)].map((m) => ({ t: Number(m[1]), why: m[2] }));
  const recs = (await hitsOf(() => data, short)).filter((x) => x.operator === "chr_0028_wulfa" && x.predicted);
  for (const e of ends) {
    const after = recs.filter((x) => x.t / 1000 > e.t && x.t / 1000 <= e.t + 1.5 && x.replayCrit === true);
    const before = recs.filter((x) => x.t / 1000 <= e.t && x.t / 1000 > e.t - 1.5 && x.replayCrit === true);
    const fmt = (xs: typeof recs) => xs.map((x) => `${(x.t / 1000).toFixed(2)} ${x.event.replace(/^(buff_)?chr_0028_wulfa_/, "")} ×${(x.value / (x.predicted as number)).toFixed(3)} ${x.class}`).join("; ");
    process.stdout.write(`${short} end ${e.t} (${e.why}) before: ${fmt(before) || "-"} | after: ${fmt(after) || "-"}\n`);
  }
}
