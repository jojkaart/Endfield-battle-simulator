// Kay's pickups (2026-12-01, the pickups branch): what a pickup's SP is worth in the rule driver's runs against what a
// second of the controlled operator's basic attacks deals: the break-even detour. kay-pickups all (each pickup eaten as
// it lands, free) against none, the same seeds, 300 s; per SP is the robust figure (a firing count mixes an ultimate's
// three snacks with a waffle). Minutes of CPU at 32 seeds: under scripts/with-lock.ts.
// Usage: node scripts/probes/kay/pickup-value.ts [scenario] [rules] [seeds] [first seed] (prints; writes nothing)
import { loadGameData } from "@efsim/data";
import { advance, apply, createContext, init, memoised, playRules, resolveRuleList, withSeconds, FPS, type TimelineState, landedHits } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const [scenarioFile = "examples/typhoeus-arcane-liino-kay.scenario.json", rulesFile = "examples/typhoeus-arcane-liino-kay.rules.json", seedsArg = "5", firstArg = "1001"] = process.argv.slice(2);
const seeds = Number(seedsArg);
const first = Number(firstArg);
const base = withSeconds(readScenario(scenarioFile), 300);
const list = resolveRuleList(data, base.team.map((b) => b.operator), readRuleList(rulesFile));
const under = (r: string) => ({ ...base, options: { ...base.options, assume: { "kay-pickups": r } } });

let dAll = 0;
let dNone = 0;
let pickups = 0;
let pickupSp = 0;
let basicDmg = 0;
let basicSec = 0;
for (let seed = first; seed < first + seeds; seed++) {
  const a = playRules(data, under("all"), list, { seed });
  const n = playRules(data, under("none"), list, { seed });
  dAll += a.total;
  dNone += n.total;
  const sc = { ...under("all"), rotation: a.rotation };
  const rctx = memoised(createContext(data, sc));
  let rs: TimelineState = init(rctx);
  for (const x of a.rotation) rs = apply(rctx, rs, x);
  const st = advance(rctx, rs, base.durationFrames);
  for (const by of Object.values(st.spGained)) for (const [k, v] of Object.entries(by)) if (/^kit:(snacks|waffle_)/.test(k)) pickupSp += v;
  pickups += Object.values(st.triggerState).length ? Object.entries(st.triggerState).filter(([k]) => /chr_0040_sweetpie:(snacks|waffle_)/.test(k)).reduce((t, [, v]) => t + v.count, 0) : 0;
  // The controlled operator's basic attacks: their damage and the time from each to the operator's next action.
  const ctx = createContext(data, sc);
  const ctl = st.casts.filter((c) => !c.teammate && c.operator === (base.controlled ?? base.team[0]?.operator));
  for (const [i, c] of ctl.entries()) {
    const kind = ctx.kits.get(c.operator)?.skills.find((k) => k.skillId === c.skill)?.kind;
    if (kind !== "basic") continue;
    const next = ctl[i + 1]?.frame ?? base.durationFrames;
    basicSec += Math.min(next - c.frame, 3 * FPS) / FPS;
    const idx = st.casts.indexOf(c);
    basicDmg += landedHits(st).filter((h) => h.cast === idx).reduce((t, h) => t + h.exact * h.count, 0);
  }
}
const perPickup = (dAll - dNone) / pickups;
const basicDps = basicDmg / basicSec;
process.stdout.write(`${scenarioFile}, 300 s, seeds ${first}–${first + seeds - 1}\n`);
process.stdout.write(`  total all ${Math.round(dAll / seeds)}, none ${Math.round(dNone / seeds)} (${(((dAll - dNone) / dNone) * 100).toFixed(2)}%)\n`);
process.stdout.write(`  pickups per run ${(pickups / seeds).toFixed(1)} (trigger firings: an ultimate's snacks count once), their SP ${(pickupSp / seeds).toFixed(0)}\n`);
process.stdout.write(`  damage per pickup firing ${Math.round(perPickup)}; the controlled operator's basic attacks ${Math.round(basicDps)} a second (${(basicSec / seeds).toFixed(0)} s of them per run)\n`);
process.stdout.write(`  break-even detour ${(perPickup / basicDps).toFixed(2)} s per firing (per SP: ${(((dAll - dNone) / pickupSp) / basicDps).toFixed(3)} s)\n`);
