// Probe (scripts/probes/README.md): the stage-SP round (2026-11-28): the Glaiver File logs (indie_battletower016_ex)
// under variants of the stage's SP settings (its start, max and scales): per log the SP short
// (spTopUps), the least SP left after a spend, the SP lost at the cap, and the grants' total. The data's reading short of
// nothing (least left 68 SP, 1d91 52.27 s); a 200 start under the halved gains 219–400 SP short in each.
//
//   node scripts/probes/sp/stage-variants.ts [ids…]      (writes nothing; a minute)
import { loadGameData } from "@efsim/data";
import { FPS, secondsOf, type GameData, type StageSp } from "@efsim/engine";
import { devFixtures, fixtureStage, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const base = loadGameData();
const variants: { name: string; sp: StageSp | null }[] = [
  { name: "none (ordinary)", sp: null },
  { name: "as read (700/700, ×0.5 both)", sp: { start: 700, max: 700, regenScale: 0.5, gainScale: 0.5 } },
  { name: "700/700, regen ×0.5 only", sp: { start: 700, max: 700, regenScale: 0.5 } },
  { name: "700/700, grants ×0.5 only", sp: { start: 700, max: 700, gainScale: 0.5 } },
  { name: "700/700, no scale", sp: { start: 700, max: 700 } },
  { name: "200 start, 700 max, ×0.5 both", sp: { start: 200, max: 700, regenScale: 0.5, gainScale: 0.5 } },
];
const ids = process.argv.slice(2);
const fxs = devFixtures({ dirs: ["verified", "pending"], ...(ids.length ? { ids } : {}) }).filter(({ fx }) => fixtureStage(base, fx) === "indie_battletower016_ex");
for (const v of variants) {
  const stageSp = { ...base.stageSp };
  if (v.sp) stageSp["indie_battletower016_ex"] = v.sp;
  else delete stageSp["indie_battletower016_ex"];
  const data: GameData = { ...base, stageSp };
  process.stdout.write(`${v.name}\n`);
  for (const { short, fx } of fxs) {
    const r = logBuffReplay(data, fx).replay;
    const lack = r.spTopUps.reduce((t, x) => t + x.sp, 0);
    const end = r.stateAt(Math.round(((fx.hits.at(-1)?.t ?? 0) * FPS) / 1000));
    const spends = (end?.casts ?? []).filter((c, i, all) => i > 0 && c.spAfter < (all[i - 1]?.spAfter ?? Infinity) - 1);
    const least = spends.reduce((m, c) => (c.spAfter < m.sp ? { sp: c.spAfter, at: secondsOf(c.frame) } : m), { sp: Infinity, at: 0 });
    const granted = Object.values(end?.spGained ?? {}).reduce((t, o) => t + Object.values(o).reduce((a, b) => a + b, 0), 0);
    process.stdout.write(`  ${short}: short ${lack.toFixed(0)} (${r.spTopUps.length} casts${r.spTopUps.length ? `: ${r.spTopUps.map((x) => `${secondsOf(x.frame).toFixed(2)} ${x.sp.toFixed(0)}`).join(", ")}` : ""}); least after a spend ${least.sp.toFixed(0)} at ${least.at.toFixed(2)} s; lost at the cap ${(end?.spOverflow ?? 0).toFixed(0)}; granted ${granted.toFixed(0)}\n`);
  }
}
process.stdout.write("EFSIM-DONE stagesp pass\n");
