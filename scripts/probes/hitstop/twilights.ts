// Round 91: how many of Laevatain's enhanced chains fit in one Twilight (her ultimate's 15 s, longer by her enhanced
// battle skill and her combos): per run of enhanced attacks at most 9 s apart, each attack's count, in every development
// log with her, or in a rule run of Ink Melt. The logs' fullest Twilights end 4 chains and never 5; without her
// hit-stops the engine ended 5.
// Run: node scripts/probes/hitstop/twilights.ts logs | rules [seeds]
// At another commit: node scripts/at-commit.ts <ref> --run scripts/probes/hitstop/twilights.ts -- rules
import { loadGameData } from "@efsim/data";
import { FPS, playRules, resolveRuleList, rulesScenario } from "@efsim/engine";
import { devFixtures, distinctCasts, placeHits } from "@efsim/logs";
import { readScenario } from "@efsim/cli";
import { readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

const LAEVATAIN = "chr_0016_laevat";
const TEAM = "examples/ink-melt";

interface Cast { readonly skill: string; readonly t: number }

/** The enhanced attacks and battle skills in runs with no more than 9 s between two. */
function twilightsOf(casts: readonly Cast[]): Cast[][] {
  const runs: Cast[][] = [];
  for (const cast of casts.filter((x) => x.skill.includes("ult_attack") || x.skill.endsWith("during_ult")).sort((a, b) => a.t - b.t)) {
    const run = runs.at(-1);
    if (run && cast.t - run.at(-1)!.t < 9) run.push(cast);
    else runs.push([cast]);
  }
  return runs;
}

function main(): void {
  const [what, seeds = "4", ...rest] = process.argv.slice(2);
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  if ((what !== "logs" && what !== "rules") || rest.length > 0) throw new Error("twilights.ts logs | rules [seeds]");
  const data = loadGameData();
  const say = (label: string, casts: readonly Cast[]) => {
    for (const run of twilightsOf(casts)) {
      const n = (skill: string) => run.filter((x) => x.skill.endsWith(skill)).length;
      const attacks = [1, 2, 3, 4].map((i) => n(`ult_attack${i}`)).join(" ");
      console.log(`${label} ${run[0]!.t.toFixed(1).padStart(6)} s, ${(run.at(-1)!.t - run[0]!.t).toFixed(1).padStart(5)} s long: enhanced attacks 1-4 ${attacks}, battle skills ${n("during_ult")}`);
    }
  };
  if (what === "logs") {
    for (const { file, fx } of devFixtures()) {
      if (!fx.team.some((x) => x.operator === LAEVATAIN)) continue;
      const mine = distinctCasts(placeHits(data, fx)).filter((c) => c.operator === LAEVATAIN);
      say(/zmdlogs-(\w{4})/.exec(file)?.[1] ?? file, mine.map((c) => ({ skill: c.skillId ?? "", t: c.start / 1000 })));
    }
    return;
  }
  const scenario = rulesScenario(data, readScenario(`${TEAM}.scenario.json`));
  const list = resolveRuleList(data, scenario.team.map((b) => b.operator), readRuleList(`${TEAM}.rules.json`));
  for (let seed = 1001; seed < 1001 + Number(seeds); seed++) {
    const mine = playRules(data, scenario, list, { seed }).rotation.filter((a) => a.operator === LAEVATAIN);
    say(`seed ${seed}`, mine.map((a) => ({ skill: a.skill, t: (a.at ?? 0) / FPS })));
  }
}

if (import.meta.main) main();
