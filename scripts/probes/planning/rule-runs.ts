// Probe (scripts/probes/README.md): round 55 (2026-12-06, the rule driver's speed): the rule driver's runs over the
// example teams' rule lists, each as a digest (a hash of the rotation, the rules fired, the presses given up, the totals
// and the sustained-DPS moments) and the CPU seconds of playRules alone (the data loaded once, outside the timing). A
// behaviour-preserving change to the driver or the timeline leaves every digest as it was: run it at the base with
// `node scripts/at-commit.ts <base> --run scripts/probes/planning/rule-runs.ts -- <args>` and on the tree, and compare
// the "all" lines (round 55: the four lists, full energy and from zero, seeds 1001-1004, 300 s). Heavy (about a
// minute for the four lists): under `node scripts/with-lock.ts --kind single`. Round 57 (the simulation's speed) added
// `--all`: every example list, the owner's Kay team's among them.
//
// Usage: node scripts/probes/planning/rule-runs.ts [--team <name>… | --all] [--seeds n] [--first-seed n] [--seconds s]
//          [--stepping events|frames] [--zero] [--quiet]   (writes nothing)
//   --team   an examples/<name>.rules.json beside <name>.scenario.json (and <name>-zero.scenario.json with --zero);
//            default the team pages' estella-si-akekuri-arcane and typhoeus-arcane-liino-perlica
//   --all    every examples/<name>.rules.json with its <name>.scenario.json, in name order
//   --zero   also from zero energy (the -zero companion, where the list has one)
//   --quiet  only each list's "all" line and the CPU total, not a line per seed
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { framesOf, playRules } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const { values } = parseArgs({
  options: {
    team: { type: "string", multiple: true },
    seeds: { type: "string", default: "4" },
    "first-seed": { type: "string", default: "1001" },
    seconds: { type: "string", default: "300" },
    stepping: { type: "string", default: "events" },
    all: { type: "boolean", default: false },
    zero: { type: "boolean", default: false },
    quiet: { type: "boolean", default: false },
  },
});
if (values.stepping !== "events" && values.stepping !== "frames") throw new Error("--stepping events|frames");
const stepping = values.stepping;
const root = process.cwd();
const listed = (name: string) => existsSync(join(root, "examples", `${name}.scenario.json`));
const teams = values.all
  ? readdirSync(join(root, "examples"))
      .filter((f) => f.endsWith(".rules.json"))
      .map((f) => f.slice(0, -".rules.json".length))
      .filter(listed)
      .sort()
  : (values.team ?? ["estella-si-akekuri-arcane", "typhoeus-arcane-liino-perlica"]);
const data = loadGameData();
let cpu = 0;
for (const t of teams) {
  for (const zero of values.zero && listed(`${t}-zero`) ? [false, true] : [false]) {
    const sc = readScenario(join(root, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
    const list = readRules(join(root, "examples", `${t}.rules.json`), data, sc.team);
    const fight = { ...sc, durationFrames: framesOf(Number(values.seconds)) };
    const all = createHash("sha256");
    let listCpu = 0;
    for (let i = 0; i < Number(values.seeds); i++) {
      const seed = Number(values["first-seed"]) + i;
      const c0 = process.cpuUsage();
      const r = playRules(data, fight, list, { seed, stepping });
      const c = process.cpuUsage(c0);
      listCpu += (c.user + c.system) / 1e6;
      const digest = createHash("sha256")
        .update(JSON.stringify({ rotation: r.rotation, fired: r.fired, givenUp: r.givenUp, total: r.total, perOperator: r.perOperator, moments: r.sustainedMoments }))
        .digest("hex")
        .slice(0, 12);
      all.update(digest);
      if (!values.quiet) process.stdout.write(`${t}${zero ? " zero" : ""} seed ${seed}: total ${r.total.toFixed(3)}, ${r.rotation.length} presses, ${digest}\n`);
    }
    cpu += listCpu;
    process.stdout.write(`${t}${zero ? " zero" : ""}: all ${all.digest("hex").slice(0, 12)}, cpu ${listCpu.toFixed(2)} s\n`);
  }
}
process.stdout.write(`cpu ${cpu.toFixed(2)} s\n`);
