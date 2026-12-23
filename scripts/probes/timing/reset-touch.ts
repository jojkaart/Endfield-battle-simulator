// Does Arcane's combo come sooner when she presses it inside a teammate's combo slow-down (her frame 9 ends that one:
// SkillTiming.resets, engine timeline/clock.ts resetSlowdowns)? Per logged combo of hers with one target, the frames
// from her cast event to her touch (15 frames after her press on her own clock), inside a teammate's slow-down and not:
// the placed start is worked out from the touch, the event isn't. Log and placement only, no replay. Never a hold-out
// (devFixtures).
//
//   node scripts/probes/timing/reset-touch.ts [--list]
//
// `left`: the frames the teammate's slow-down still had after her reset, which the engine gave her touch back until
// round 97. Ends with `EFSIM-DONE reset-touch pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { devFixtures, loggedSkillInstances, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const ARCANE = "chr_0032_lizhiyan";
const TOUCH = "buff_chr_0032_lizhiyan_combo_skill_seal_total";
const RESET = 9;

interface Row { readonly log: string; readonly t: number; readonly lag: number; readonly left: number; readonly by: string }

function rows(): Row[] {
  const data = loadGameData();
  const isCombo = (operator: string, skill: string) => data.kits.operators[operator]?.skills.some((s) => s.skillId === skill && s.kind === "combo") === true;
  const length = (skill: string) => Math.max(0, ...(data.skills[skill]?.timing?.slowdowns ?? []).filter((d) => d.from === 0).map((d) => d.scales.length));
  const out: Row[] = [];
  for (const { short, fx } of devFixtures()) {
    if (!fx.team.some((b) => b.operator === ARCANE)) continue;
    const combos = loggedSkillInstances(data, fx, { placement: placeHits(data, fx) }).filter((c) => isCombo(c.operator, c.skillId));
    for (const c of combos.filter((x) => x.operator === ARCANE)) {
      const near = (t: number) => Math.abs(t - c.start) < 1500;
      const touch = fx.hits.find((h) => near(h.t) && JSON.stringify(h).includes(TOUCH));
      const event = (fx.casts ?? []).find((e) => e.operator === ARCANE && /combo/.test(e.skill) && near(e.t));
      if (!touch || !event) continue;
      let left = 0;
      let by = "";
      for (const o of combos) {
        const pressedAt = ((c.start - o.start) * FPS) / 1000;
        const rest = length(o.skillId) - pressedAt - RESET;
        if (o.operator !== ARCANE && pressedAt > 0.5 && rest > left) [left, by] = [rest, data.operators[o.operator]?.name ?? o.operator];
      }
      out.push({ log: short, t: c.start / 1000, lag: ((touch.t - event.t) * FPS) / 1000, left, by });
    }
  }
  return out;
}

function main(argv: readonly string[]): void {
  const all = rows();
  for (const [name, list] of [["alone", all.filter((r) => r.left === 0)], ["inside a teammate's", all.filter((r) => r.left > 0)]] as const) {
    const lags = list.map((r) => r.lag).sort((a, b) => a - b);
    const at = (p: number) => (lags[Math.min(lags.length - 1, Math.floor(p * lags.length))] ?? NaN).toFixed(1);
    console.log(`${name}: ${lags.length} combos, frames from her cast event to her touch: 5% ${at(0.05)}, 10% ${at(0.1)}, quarter ${at(0.25)}, median ${at(0.5)}, three quarters ${at(0.75)}`);
  }
  if (argv.includes("--list")) for (const r of all.filter((x) => x.left > 0)) console.log(`  ${r.log} ${r.t.toFixed(2)} s: ${r.lag.toFixed(1)} frames, left ${r.left.toFixed(1)} of ${r.by}'s`);
  console.log("EFSIM-DONE reset-touch pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
