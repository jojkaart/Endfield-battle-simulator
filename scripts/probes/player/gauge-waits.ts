// Round 119 (docs/design/rules.md "Where the player looks"): how long the simulated player takes over a battle skill from
// the frame its button can be used, where that is the last thing its rules needed: beside the logs' "SP was the last
// gate" row of cue-causes.ts --from, its tenth, quarter, middle, three quarters and nine tenths in seconds, and the share
// over 5 s. The old engine's player, which presses as the core's does (tests/lean-comparison.test.ts), on the example
// teams and the owner's Gilberta team.
// Usage: node scripts/probes/player/gauge-waits.ts [--player logs] [--seeds 2]     (about a minute)

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { FPS, Noticing, playRules, resolveRuleList, rulesFight, type PolicyStep } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { RULES_SECONDS, readRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

const LISTS = ["examples/typhoeus-arcane-liino-perlica", "examples/si-mimino-rossi-akekuri", "examples/estella-si-akekuri-arcane", "examples/variants/si-gilberta-rossi-akekuri", "examples/ink-melt"];

function main(): void {
  const { values } = parseArgs({ options: { player: { type: "string", default: "logs" }, seeds: { type: "string", default: "2" } } });
  const player = readPlayer(values.player);
  const data = loadGameData();
  const waits: number[] = [];
  const pressed = Noticing.prototype.pressed;
  Noticing.prototype.pressed = function (this: Noticing, step: PolicyStep, frame: number, planned = false) {
    const press = this["presses"].find((p) => p.name === `${step.operator}:${step.cast}`);
    const changed = [...(press?.things ?? [])].map((k) => ({ isButton: this.things[k]?.thing.anew, at: this["since"][k] as number }));
    const button = changed.find((c) => c.isButton)?.at ?? 0;
    if (step.cast === "battle" && press?.draw != null && button > 0 && changed.every((c) => c.at <= button)) waits.push(frame - button);
    pressed.call(this, step, frame, planned);
  };
  for (const name of LISTS) {
    const scenario = readScenario(resolve(`${name}.scenario.json`));
    const list = resolveRuleList(data, scenario.team.map((b) => b.operator), readRuleList(resolve(`${name}.rules.json`)));
    for (let seed = 1001; seed < 1001 + Number(values.seeds); seed++) playRules(data, rulesFight(scenario, RULES_SECONDS), list, { seed, ...(player ? { player } : {}) });
  }
  Noticing.prototype.pressed = pressed;
  waits.sort((a, b) => a - b);
  const at = [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => ((waits[Math.floor(q * (waits.length - 1))] as number) / FPS).toFixed(2));
  console.log(`${values.player}: ${waits.length} presses, ${at.join("  ")} s, over 5 s ${Math.round((100 * waits.filter((w) => w > 5 * FPS).length) / waits.length)}%`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
