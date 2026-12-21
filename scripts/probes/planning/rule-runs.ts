// Probe (scripts/probes/README.md): round 55 (2026-12-06, the rule driver's speed): the rule driver's runs over the
// example teams' rule lists, each as a digest (a hash of the rotation, the rules fired, the presses given up, the totals
// and the sustained-DPS moments) and the CPU seconds of playRules alone (the data loaded once, outside the timing). A
// behaviour-preserving change to the driver or the timeline leaves every digest as it was: run it at the base with
// `node scripts/at-commit.ts <base> --run scripts/probes/planning/rule-runs.ts -- <args>` and on the tree, and compare
// the "all" lines (round 55: the four lists, full energy and from zero, seeds 1001-1004, 300 s). Heavy (about a
// minute for the four lists): under `node scripts/with-lock.ts --kind single`. Round 57 (the simulation's speed) added
// `--all`: every example list, the owner's Kay team's among them. Round 58 (the round-57-speed report point 1: the two
// sides were built by hand with at-commit, and a with-lock ticket ran the tree's edits as "the base") added `--base`.
//
// The quick check per step (round 66, the round-65-speed report point 5: each speed agent wrote its own playRules
// sum): `node scripts/probes/planning/rule-runs.ts --team <name> --seeds 4 --quiet`, outside the lock, a few seconds
// per team (estella-si-akekuri-arcane: 2.5 s, 3.9 s CPU, at 62742bc): note each "all" digest at the base once, then
// compare after each edit. A digest catches a reordering a totals sum hides. The locked `--base` form below is the
// final proof.
//
// Usage: node scripts/probes/planning/rule-runs.ts [--team <name>… | --all] [--seeds n] [--first-seed n] [--seconds s]
//          [--stepping events|frames] [--zero] [--quiet] [--check] [--guide] [--rules <file>] [--base <ref>]
//          (writes nothing)
//   --base   both sides in one run: the same lists at an at-commit copy of <ref> (this script copied there, at-commit.ts
//            pinCopy, removed after) and here, then each list's "all" digest side by side, "same" or DIFFERS, and the
//            CPU seconds per side; exit 1 when one differs. The tree side is the code this script runs in: queue it as
//            `node scripts/with-lock.ts --kind single --at worktree node scripts/probes/planning/rule-runs.ts --base
//            <ref> --all --zero --quiet` so edits made while it waits don't reach it (or `npm run measure -- …
//            --with-rule-runs <ref>`: in a measure's ticket, at its code)
//   --team   an examples/<name>.rules.json beside <name>.scenario.json (and <name>-zero.scenario.json with --zero);
//            default the team pages' estella-si-akekuri-arcane and typhoeus-arcane-liino-perlica
//   --all    every examples/<name>.rules.json with its <name>.scenario.json, in name order
//   --zero   also from zero energy (the -zero companion, where the list has one)
//   --quiet  only each list's "all" line and the CPU total, not a line per seed
//   --check  also engine checkRuleRun on each run: its verdicts in the digest, its time in the CPU (round 78: the
//            example checks cost more than the play, and no digest held their verdicts)
//   --guide  each run played with the guided search's analysis (engine guideRules): its record in the digest (the same
//            under both steppings since round 84: a change to how states are copied or reused leaves it), its time in
//            the CPU
//   --rules <file>  this list in place of the team's (one --team): a list whose checks fail (a guard taken out)
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { checkRuleRun, framesOf, guideRules, playRules } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
// By namespace: this script runs in a base copy too, whose at-commit.ts may predate pinCopy (a named import would fail to link).
import * as atc from "../../at-commit.ts";
import { printHelp } from "../../usage.ts";

/** Each list's "all" line of a run's output: list → digest and CPU seconds. */
export function allLines(out: string): Map<string, { readonly digest: string; readonly cpu: number }> {
  const m = new Map<string, { digest: string; cpu: number }>();
  for (const l of out.split("\n")) {
    const r = /^(.+): all ([0-9a-f]{12}), cpu ([\d.]+) s$/.exec(l);
    if (r) m.set(r[1] as string, { digest: r[2] as string, cpu: Number(r[3]) });
  }
  return m;
}

/** --base's table: per list the two digests, "same" or DIFFERS, and each side's CPU; a list on one side only DIFFERS. */
export function compareLines(base: string, baseRuns: ReturnType<typeof allLines>, tree: ReturnType<typeof allLines>): { readonly lines: string[]; readonly differ: number } {
  const lines: string[] = [];
  let differ = 0;
  let cpuBase = 0;
  let cpuTree = 0;
  for (const list of [...new Set([...baseRuns.keys(), ...tree.keys()])]) {
    const a = baseRuns.get(list);
    const b = tree.get(list);
    const same = a !== undefined && b !== undefined && a.digest === b.digest;
    if (!same) differ++;
    cpuBase += a?.cpu ?? 0;
    cpuTree += b?.cpu ?? 0;
    lines.push(`  ${list}: ${a?.digest ?? "(none)"} → ${b?.digest ?? "(none)"} ${same ? "same" : "DIFFERS"}, cpu ${a?.cpu.toFixed(2) ?? "-"} → ${b?.cpu.toFixed(2) ?? "-"} s`);
  }
  const ratio = cpuBase > 0 ? ` (×${(cpuTree / cpuBase).toFixed(2)})` : "";
  return { lines: [`rule-runs at ${base} → here: ${differ ? `${differ} list(s) DIFFER` : "every list the same"}; cpu ${cpuBase.toFixed(2)} → ${cpuTree.toFixed(2)} s${ratio}`, ...lines], differ };
}

/** The arguments without `--base <ref>`, and the ref. */
export function splitBase(argv: readonly string[]): { readonly base: string | undefined; readonly own: string[] } {
  const at = argv.indexOf("--base");
  if (at < 0) return { base: undefined, own: [...argv] };
  const base = argv[at + 1];
  if (!base || base.startsWith("--")) throw new Error("--base takes a ref");
  return { base, own: [...argv.slice(0, at), ...argv.slice(at + 2)] };
}

/** The lists' runs here (the code this script runs in), printed as they go; the output. */
function runHere(args: readonly string[]): string {
  const { values } = parseArgs({
    args: [...args],
    options: {
      team: { type: "string", multiple: true },
      seeds: { type: "string", default: "4" },
      "first-seed": { type: "string", default: "1001" },
      seconds: { type: "string", default: "300" },
      stepping: { type: "string", default: "events" },
      all: { type: "boolean", default: false },
      zero: { type: "boolean", default: false },
      quiet: { type: "boolean", default: false },
      check: { type: "boolean", default: false },
      guide: { type: "boolean", default: false },
      rules: { type: "string" },
    },
  });
  if (values.rules !== undefined && (values.all || (values.team?.length ?? 0) !== 1)) throw new Error("--rules takes one --team");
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
  const printed: string[] = [];
  const write = (l: string) => {
    printed.push(l);
    process.stdout.write(l);
  };
  for (const t of teams) {
    for (const zero of values.zero && listed(`${t}-zero`) ? [false, true] : [false]) {
      const sc = readScenario(join(root, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
      const list = readRules(values.rules ?? join(root, "examples", `${t}.rules.json`), data, sc.team);
      const fight = { ...sc, durationFrames: framesOf(Number(values.seconds)) };
      const all = createHash("sha256");
      let listCpu = 0;
      for (let i = 0; i < Number(values.seeds); i++) {
        const seed = Number(values["first-seed"]) + i;
        const c0 = process.cpuUsage();
        // --guide: the run with the guided search's analysis (guideRules: the same run, watched); --check: checkRuleRun on it.
        const guided = values.guide ? guideRules(data, fight, list, { seed, stepping }) : undefined;
        const r = guided?.run ?? playRules(data, fight, list, { seed, stepping });
        const checks = values.check ? checkRuleRun(data, fight, r) : undefined;
        const c = process.cpuUsage(c0);
        listCpu += (c.user + c.system) / 1e6;
        const digest = createHash("sha256")
          .update(JSON.stringify({ rotation: r.rotation, fired: r.fired, givenUp: r.givenUp, total: r.total, perOperator: r.perOperator, moments: r.sustainedMoments, ...(guided ? { guide: guided.guide } : {}), ...(checks ? { checks } : {}) }))
          .digest("hex")
          .slice(0, 12);
        all.update(digest);
        const failed = checks ? `, checks ${checks.wrongSkill.length} wrong skill, ${checks.cutsOwnUltimate.length} cuts, ${checks.replays ? "replays" : "DOESN'T REPLAY"}` : "";
        if (!values.quiet) write(`${t}${zero ? " zero" : ""} seed ${seed}: total ${r.total.toFixed(3)}, ${r.rotation.length} presses${failed}, ${digest}\n`);
      }
      cpu += listCpu;
      write(`${t}${zero ? " zero" : ""}: all ${all.digest("hex").slice(0, 12)}, cpu ${listCpu.toFixed(2)} s\n`);
    }
  }
  write(`cpu ${cpu.toFixed(2)} s\n`);
  return printed.join("");
}

function main(argv: readonly string[]): number {
  const { base, own } = splitBase(argv);
  if (base === undefined) {
    runHere(own);
    return 0;
  }
  // The base side first, in its own copy (this script copied there: its imports are that commit's packages).
  const copy = atc.pinCopy(base, [], "rule-runs");
  for (const l of copy.lines) process.stderr.write(`rule-runs: base: ${l}\n`);
  let baseOut: string;
  try {
    process.stderr.write(`rule-runs: the base side at ${base} (${copy.commit.slice(0, 9)})\n`);
    baseOut = atc.outputInTree(copy.dir, fileURLToPath(import.meta.url), own);
  } finally {
    atc.removeAtCommit(copy.dir);
  }
  process.stderr.write("rule-runs: the tree side, here\n");
  const here = runHere(own);
  const { lines, differ } = compareLines(`${base} (${copy.commit.slice(0, 9)})`, allLines(baseOut), allLines(here));
  for (const l of lines) process.stdout.write(l + "\n");
  return differ ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
