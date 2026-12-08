// Kay in the rule driver's runs (2026-12-01, the pickups branch; the owner: her combo needs a weapon, her battle skill
// is strongest after three combos): her combos, the weapons each battle skill salvages, the time her combo is off
// cooldown with no weapon, the team's battle skills per operator (the SP split), and her battle skill's damage (its
// hits and the forced Combustion after) by weapons salvaged. 300 s.
// Usage: node scripts/probes/kay/kay-weapons.ts [scenario] [rules] [seeds] [first seed] [--assume=id=r] (prints)
import { loadGameData } from "@efsim/data";
import { advance, apply, createContext, init, memoised, playRules, resolveRuleList, withSeconds, FPS, type TimelineState, landedHits } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const assumeArg = process.argv.find((a) => a.startsWith("--assume="));
const scenarioFile = args[0] ?? "examples/typhoeus-arcane-liino-kay.scenario.json";
const rulesFile = args[1] ?? "examples/typhoeus-arcane-liino-kay.rules.json";
const seeds = Number(args[2] ?? 5);
const first = Number(args[3] ?? 1001);
const KAY = "chr_0040_sweetpie";
const name = (op: string) => data.operators[op]?.name ?? op;
const base = withSeconds(readScenario(scenarioFile), 300);
const assume = assumeArg ? Object.fromEntries([assumeArg.slice("--assume=".length).split("=")]) : undefined;
const scenario = assume ? { ...base, options: { ...base.options, assume } } : base;
const list = resolveRuleList(data, scenario.team.map((b) => b.operator), readRuleList(rulesFile));

const salvHist: Record<number, number> = {};
const dmgBySalv: Record<number, number[]> = {};
const battlesBy: Record<string, number> = {};
let combos = 0;
let blocked = 0;
let dps = 0;
const notes: string[] = [];
for (let seed = first; seed < first + seeds; seed++) {
  const run = playRules(data, scenario, list, { seed });
  dps += run.sustainedDps;
  const ctx = memoised(createContext(data, { ...scenario, rotation: run.rotation }));
  let st: TimelineState = init(ctx);
  // Salvaged: the naives the cast's salvage windows (frames 3, 9, 15) added, read just before its bash (frame 48) reads
  // them: weapons in hand at the press miss a combo's weapon still in flight (its hit takes it as it lands).
  const castInfo: { index: number; frame: number; weaponsBefore: number; naivesBefore: number; salvaged: number }[] = [];
  // Sample every 6 frames between presses: weapons 0 while the combo is off cooldown and its window shut.
  let sampleFrom = 0;
  const sample = (to: number) => {
    for (let f = sampleFrom; f < to; f += 6) {
      const s = advance(ctx, st, Math.max(st.frame, f));
      const w = s.stacks[KAY]?.["weapons"] ?? 0;
      const ready = (s.readyAt[`${KAY}_combo_skill`] ?? 0) <= f;
      if (w === 0 && ready) blocked += 6;
    }
    sampleFrom = Math.max(sampleFrom, to);
  };
  for (const a of run.rotation) {
    const at = a.at ?? st.frame;
    sample(at);
    if (a.operator === KAY && a.skill === `${KAY}_normal_skill`) {
      const s = advance(ctx, st, Math.max(st.frame, at));
      const naivesBefore = s.stacks[KAY]?.["naives"] ?? 0;
      const after = apply(ctx, st, a);
      const cast = after.casts.at(-1);
      const atBash = advance(ctx, after, (cast?.frame ?? at) + 40);
      castInfo.push({ index: s.casts.length, frame: at, weaponsBefore: s.stacks[KAY]?.["weapons"] ?? 0, naivesBefore, salvaged: (atBash.stacks[KAY]?.["naives"] ?? 0) - naivesBefore });
    }
    st = apply(ctx, st, a);
  }
  sample(scenario.durationFrames);
  st = advance(ctx, st, scenario.durationFrames);
  for (const c of st.casts) {
    if (c.teammate) continue;
    const kind = ctx.kits.get(c.operator)?.skills.find((k) => k.skillId === c.skill)?.kind;
    if (kind === "battle") battlesBy[name(c.operator)] = (battlesBy[name(c.operator)] ?? 0) + 1;
    if (c.operator === KAY && kind === "combo") combos++;
  }
  for (const ci of castInfo) {
    // The cast's index in the final state: the Kay battle cast at that frame.
    const idx = st.casts.findIndex((c) => c.operator === KAY && c.skill === `${KAY}_normal_skill` && c.frame >= ci.frame && c.frame <= ci.frame + 90);
    const salv = ci.salvaged;
    salvHist[salv] = (salvHist[salv] ?? 0) + 1;
    const own = landedHits(st).filter((h) => h.cast === idx).reduce((t, h) => t + h.exact * h.count, 0);
    const burn = landedHits(st).filter((h) => h.operator === KAY && h.cast === undefined && /combust|burning|fire/i.test(h.skillId + h.hitId + h.label) && h.frame >= (st.casts[idx]?.frame ?? 0) + 40 && h.frame <= (st.casts[idx]?.frame ?? 0) + 48 + 6 * FPS).reduce((t, h) => t + h.exact * h.count, 0);
    (dmgBySalv[salv] ??= []).push(own + burn);
    if (seed === first) notes.push(`  seed ${seed}: battle skill at ${(ci.frame / FPS).toFixed(1)} s: weapons ${ci.weaponsBefore}, naives ${ci.naivesBefore} before, ${ci.salvaged} salvaged; its hits ${Math.round(own)}, Combustion after ${Math.round(burn)}`);
  }
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
process.stdout.write(`${scenarioFile} with ${rulesFile}${assume ? ` (${JSON.stringify(assume)})` : ""}, 300 s, seeds ${first}–${first + seeds - 1}: sustained DPS ${Math.round(dps / seeds)}\n`);
process.stdout.write(`Kay's combos per run ${(combos / seeds).toFixed(1)}; her combo off cooldown with no weapon ${(blocked / FPS / seeds).toFixed(1)} s per run\n`);
process.stdout.write(`battle skills per run: ${Object.entries(battlesBy).map(([k, v]) => `${k} ${(v / seeds).toFixed(1)}`).join(", ")}\n`);
process.stdout.write(`Kay's battle skills by weapons salvaged: ${Object.entries(salvHist).map(([k, v]) => `${k}: ${v}`).join(", ")}\n`);
for (const [k, v] of Object.entries(dmgBySalv)) process.stdout.write(`  ${k} salvaged: mean damage (its hits + Combustion) ${Math.round(mean(v))} (n ${v.length})\n`);
process.stdout.write(notes.join("\n") + "\n");
