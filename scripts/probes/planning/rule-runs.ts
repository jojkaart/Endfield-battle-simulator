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
//   --check  also the example checks of the same list, start and seeds, the lean core's: their cuts in the digest, their
//            time and that of the core's own play in the CPU (a base from round 103 on: before it no core had them)
//   --guide  each run played with the guided search's analysis (engine guideRules): its record in the digest (the same
//            under both steppings since round 84: a change to how states are copied or reused leaves it), its time in
//            the CPU
//
// The CPU by phase (round 84, the round-78-b-rule-run-speed report point 4: a speed lead into one phase wrote its own
// timer each round): with --check or --guide each list's line and the total's say how much of the CPU was `play` (a
// plain playRules), `check` (the example checks) and `guide` (guideRules' run less a plain one's: a plain play beside it, not
// in the total). --base ends with each phase's seconds on both sides. The first list's first fight is played once
// untimed before all of it, so no phase holds the compiler's warm-up (it had put the guide's own cost below zero).
//
// "µs per landing" (round 84, the round-81-a-buffs-per-hit report point 3: two rounds' numbers couldn't be compared,
// one the play alone, one a command with its start-up and checks): each list's line and the total's give the runs'
// landings (PolicyRun.landings) and the CPU of `play` for each, with --check the checks' beside it, on the same
// landings: playRules alone, no start-up, no warm-up. A speed round quotes the total's, or --base's two sides.
//
// With --check or --guide a list's line ends with a digest of each part (play, check, guide), so --base names what
// moved where a list DIFFERS: a change to the checks' verdicts on purpose is told from a play that moved (round 84, the
// round-78-b-rule-run-speed report point 1: `npm run measure -- --with-rule-runs <ref>` runs both flags).
//   --rules <file>  this list in place of the team's (one --team): a list whose checks fail (a guard taken out)
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { framesOf, guideRules, playRules, rulesScenario, simulate } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
// By namespace: this script runs in a base copy too, whose @efsim/lean may predate RuleFight and at-commit.ts pinCopy (a
// named import would fail to link).
import * as lean from "@efsim/lean";
import * as atc from "../../at-commit.ts";
import { printHelp } from "../../usage.ts";

/** The phases a run's CPU is told apart by (the module comment). */
const PHASES = ["play", "check", "guide"] as const;
/** CPU seconds per phase. */
export type PhaseCpu = Readonly<Partial<Record<(typeof PHASES)[number], number>>>;

/** One list's runs: its digest, its CPU seconds and those by phase. */
export interface ListRuns {
  readonly digest: string;
  readonly cpu: number;
  readonly phases: PhaseCpu;
  /** The runs' landings together (absent: an output from before round 84). */
  readonly landings?: number;
  /** A digest of each part, with --check or --guide. */
  readonly parts?: Readonly<Partial<Record<(typeof PHASES)[number], string>>>;
}

/** A list's "all" line, and its phases' words: "x: all 0123456789ab, cpu 2.00 s (play 1.50, check 0.50); 5000 landings: play 300 µs each, check 100"; a play alone names no phase. */
export const allLine = (list: string, r: ListRuns): string => `${list}: all ${r.digest}, cpu ${r.cpu.toFixed(2)} s${phaseWords(r.phases)}${landingWords(r)}${r.parts ? `; parts ${PHASES.flatMap((k) => (r.parts?.[k] ? [`${k} ${r.parts[k]}`] : [])).join(", ")}` : ""}`;
/** A phase's CPU for each landing, in µs. */
const perLanding = (seconds: number, landings: number) => Math.round((seconds * 1e6) / landings);
const landingWords = (r: Pick<ListRuns, "phases" | "landings">): string =>
  r.landings ? `; ${r.landings} landings: play ${perLanding(r.phases.play ?? 0, r.landings)} µs each${r.phases.check === undefined ? "" : `, check ${perLanding(r.phases.check, r.landings)}`}` : "";
const phaseWords = (p: PhaseCpu): string => (p.check === undefined && p.guide === undefined ? "" : ` (${PHASES.flatMap((k) => (p[k] === undefined ? [] : [`${k} ${p[k].toFixed(2)}`])).join(", ")})`);

/** Each list's "all" line of a run's output (allLine): list → digest, CPU seconds and phases (a play alone: its CPU). */
export function allLines(out: string): Map<string, ListRuns> {
  const m = new Map<string, ListRuns>();
  for (const l of out.split("\n")) {
    const r = /^(.+): all ([0-9a-f]{12}), cpu ([\d.]+) s(?: \(([^)]*)\))?(?:; (\d+) landings: [^;]*)?(?:; parts (.*))?$/.exec(l);
    if (!r) continue;
    const pairs = (x: string) => x.split(", ").map((y) => y.split(" ") as [string, string]);
    const phases = r[4] === undefined ? { play: Number(r[3]) } : (Object.fromEntries(pairs(r[4]).map(([k, v]) => [k, Number(v)])) as PhaseCpu);
    m.set(r[1] as string, { digest: r[2] as string, cpu: Number(r[3]), phases, ...(r[5] === undefined ? {} : { landings: Number(r[5]) }), ...(r[6] === undefined ? {} : { parts: Object.fromEntries(pairs(r[6])) }) });
  }
  return m;
}

/** Each phase's seconds over the lists. */
const phaseSum = (runs: ReadonlyMap<string, ListRuns>, k: (typeof PHASES)[number]): number | undefined =>
  [...runs.values()].some((r) => r.phases[k] !== undefined) ? [...runs.values()].reduce((a, r) => a + (r.phases[k] ?? 0), 0) : undefined;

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
    const moved = a?.parts && b?.parts ? PHASES.filter((k) => a.parts?.[k] !== b.parts?.[k]) : [];
    lines.push(`  ${list}: ${a?.digest ?? "(none)"} → ${b?.digest ?? "(none)"} ${same ? "same" : `DIFFERS${moved.length ? ` (${moved.join(", ")}${moved.length === 1 ? " alone" : ""})` : ""}`}, cpu ${a?.cpu.toFixed(2) ?? "-"} → ${b?.cpu.toFixed(2) ?? "-"} s`);
  }
  const ratio = cpuBase > 0 ? ` (×${(cpuTree / cpuBase).toFixed(2)})` : "";
  // The play's CPU for each landing, over the lists; the landings are the runs', the same on both sides where they are.
  const landed = (runs: ReturnType<typeof allLines>) => ([...runs.values()].every((r) => r.landings) ? [...runs.values()].reduce((a, r) => a + (r.landings ?? 0), 0) : 0);
  const [la, lb] = [landed(baseRuns), landed(tree)];
  if (la && lb) {
    const [pa, pb] = [phaseSum(baseRuns, "play") ?? 0, phaseSum(tree, "play") ?? 0];
    lines.push(`  play per landing: ${perLanding(pa, la)} → ${perLanding(pb, lb)} µs (×${(pb / lb / (pa / la)).toFixed(2)}; ${la === lb ? `${la} landings` : `${la} → ${lb} landings`})`);
  }
  // By phase, where either side ran more than the play.
  if ([baseRuns, tree].some((r) => phaseSum(r, "check") !== undefined || phaseSum(r, "guide") !== undefined)) {
    const words = PHASES.flatMap((k) => {
      const [a, b] = [phaseSum(baseRuns, k), phaseSum(tree, k)];
      return a === undefined && b === undefined ? [] : [`${k} ${a?.toFixed(2) ?? "-"} → ${b?.toFixed(2) ?? "-"} s${a && b && a > 0 && b > 0 ? ` (×${(b / a).toFixed(2)})` : ""}`];
    });
    lines.push(`  cpu by phase: ${words.join(", ")}`);
  }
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
  const lists = new Map<string, ListRuns>();
  let warm = false;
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
      if (!warm) {
        playRules(data, fight, list, { seed: Number(values["first-seed"]), stepping });
        warm = true;
      }
      const core = values.check ? new lean.RuleFight(data, rulesScenario(data, sc, Number(values.seconds))) : undefined;
      const onCore = core?.list(list, null);
      const all = createHash("sha256");
      const hashes = { play: createHash("sha256"), check: createHash("sha256"), guide: createHash("sha256") };
      let landings = 0;
      const cpu = { play: 0, check: 0, guide: 0 };
      /** f's result, its CPU seconds added to a phase (`less` taken off: the plain play a guided run holds). */
      const timed = <T>(phase: keyof typeof cpu, f: () => T, less = 0): { readonly r: T; readonly seconds: number } => {
        const c0 = process.cpuUsage();
        const r = f();
        const c = process.cpuUsage(c0);
        const seconds = (c.user + c.system) / 1e6;
        cpu[phase] += seconds - less;
        return { r, seconds };
      };
      for (let i = 0; i < Number(values.seeds); i++) {
        const seed = Number(values["first-seed"]) + i;
        // --guide: the run with the guided search's analysis (guideRules: the same run, watched); --check: the core's run of it.
        const plain = timed("play", () => playRules(data, fight, list, { seed, stepping }));
        const guided = values.guide ? timed("guide", () => guideRules(data, fight, list, { seed, stepping }), plain.seconds).r : undefined;
        const r = guided?.run ?? plain.r;
        // A base older than PolicyRun.landings: its rotation simulated, untimed, for the count.
        landings += (r as Partial<typeof r>).landings ?? simulate(data, { ...fight, rotation: r.rotation }).hits.length;
        const checks = core && onCore ? timed("check", () => core.cutsOwnUltimate(core.play(onCore, sc, seed))).r : undefined;
        const play = { rotation: r.rotation, fired: r.fired, givenUp: r.givenUp, total: r.total, perOperator: r.perOperator, moments: r.sustainedMoments };
        const digest = createHash("sha256")
          .update(JSON.stringify({ ...play, ...(guided ? { guide: guided.guide } : {}), ...(checks ? { checks } : {}) }))
          .digest("hex")
          .slice(0, 12);
        hashes.play.update(JSON.stringify(play));
        if (checks) hashes.check.update(JSON.stringify(checks));
        if (guided) hashes.guide.update(JSON.stringify(guided.guide));
        all.update(digest);
        const failed = checks ? `, ${checks.length} cuts` : "";
        if (!values.quiet) write(`${t}${zero ? " zero" : ""} seed ${seed}: total ${r.total.toFixed(3)}, ${r.rotation.length} presses${failed}, ${digest}\n`);
      }
      const name = `${t}${zero ? " zero" : ""}`;
      const phases: PhaseCpu = { play: cpu.play, ...(values.check ? { check: cpu.check } : {}), ...(values.guide ? { guide: cpu.guide } : {}) };
      const parts = values.check || values.guide ? { parts: Object.fromEntries((["play", ...(values.check ? ["check" as const] : []), ...(values.guide ? ["guide" as const] : [])] as const).map((k) => [k, hashes[k].digest("hex").slice(0, 8)])) } : {};
      lists.set(name, { ...parts, digest: all.digest("hex").slice(0, 12), cpu: cpu.play + cpu.check + cpu.guide, phases, landings });
      write(`${allLine(name, lists.get(name) as ListRuns)}\n`);
    }
  }
  const phases = Object.fromEntries(PHASES.flatMap((k) => (phaseSum(lists, k) === undefined ? [] : [[k, phaseSum(lists, k)]]))) as PhaseCpu;
  write(`cpu ${[...lists.values()].reduce((a, r) => a + r.cpu, 0).toFixed(2)} s${phaseWords(phases)}${landingWords({ phases, landings: [...lists.values()].reduce((a, r) => a + (r.landings ?? 0), 0) })}\n`);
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
