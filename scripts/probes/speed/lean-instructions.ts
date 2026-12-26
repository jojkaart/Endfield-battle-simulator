// How many instructions the lean core takes for a landing, at some commits or in this tree, and which functions differ:
// an exact count, the same on a loaded machine, where `node scripts/lean.ts speed --against` measures CPU time in Node.
// Each core is built for this machine, not as WebAssembly, and plays the rule runs of five seeds under valgrind; the
// first seed's are taken off, and with them what loading costs. Every count is of a fight, a function's with its share.
//
// Usage: node scripts/probes/speed/lean-instructions.ts [--team <scenario>] [--presses] [<ref>…]   (without a ref: this
//            tree alone)
//   --team   a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri)
//   --presses   the fight without its player: every core plays what this tree's pressed with the first seed
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { atCommit, atDir } from "../../at-commit.ts";
import type { Presses, Report } from "@efsim/lean";
import { landingsOf } from "../../lean-speed.ts";
import { TEAM, readFight, type Fight } from "../../lean-fights.ts";
import { printHelp } from "../../usage.ts";

const SEEDS = [1001, 1002, 1003, 1004, 1005];
const DIFFERING = 15;

/** What Node does by the border, as a program: loads the model, plays the order and prints the report. */
const MAIN = `
fn put(file: &str) {
    let text = std::fs::read(file).unwrap();
    let at = border::reserve(text.len());
    #[allow(unsafe_code)]
    unsafe { std::ptr::copy_nonoverlapping(text.as_ptr(), at, text.len()) };
}

fn main() {
    let files: Vec<String> = std::env::args().skip(1).collect();
    put(&files[0]);
    border::load();
    put(&files[1]);
    border::play();
    #[allow(unsafe_code)]
    let text = unsafe { std::slice::from_raw_parts(border::address(), border::length()) };
    println!("{}", std::str::from_utf8(text).unwrap());
}
`;

/** The instructions of a fight, all and by function. */
interface Counted {
  readonly aLanding: number;
  readonly landings: number;
  readonly aFight: number;
  readonly byFunction: ReadonlyMap<string, number>;
}

function run(command: string, args: readonly string[], cwd?: string): { stdout: string; stderr: string } {
  const { error, status, stdout, stderr } = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  if (error) throw error;
  if (status !== 0) throw new Error(`${command} ${args.join(" ")}:\n${stderr.slice(-2000)}`);
  return { stdout, stderr };
}

/** The core of a tree as a program of its own, under `at`. */
function build(tree: string, at: string): string {
  mkdirSync(at, { recursive: true });
  cpSync(join(tree, "packages/lean/core"), at, { recursive: true, filter: (file) => !file.includes("/target") });
  const rewrite = (file: string, to: (text: string) => string, as = file) => writeFileSync(join(at, as), to(readFileSync(join(at, file), "utf8")));
  rewrite("src/lib.rs", (text) => text + MAIN, "src/main.rs");
  rewrite("src/border.rs", (text) => text.replaceAll('extern "C" fn', 'pub extern "C" fn'));
  rewrite("Cargo.toml", (text) => `${text.replace("[profile.release]", "[profile.release]\ndebug = 1")}\n[workspace]\n`);
  run("cargo", ["build", "--release", "--bin", "lean-core"], at);
  return join(at, "target/release/lean-core");
}

async function pressesOf({ data, scenario, list }: Fight): Promise<Presses> {
  const { LeanCore, USUAL_PLAYER, compileFight, compileRules, energyAtStart } = await import("@efsim/lean");
  const { model, names } = compileFight(data, scenario);
  return new LeanCore(model).playOne(SEEDS[0] as number, { rules: compileRules(names, list, USUAL_PLAYER) }, { energy: energyAtStart(names, scenario) }).run?.presses.map(([frame, skill]) => [frame, skill]) as Presses;
}

/** By these presses, or by the rules. */
async function count({ data, scenario, list }: Fight, tree: string, at: string, presses: Presses | undefined): Promise<Counted> {
  const program = build(tree, at);
  const { energyAtStart } = await import("@efsim/lean");
  const { USUAL_PLAYER, compileFight, compileRules, orderOf } = (await import(join(tree, "packages/lean/src/index.ts"))) as typeof import("@efsim/lean");
  const { model, names } = compileFight(data, scenario);
  const [modelFile, orderFile] = [join(at, "model.json"), join(at, "order.json")];
  writeFileSync(modelFile, JSON.stringify(model));
  const by = presses ? { presses } : { rules: compileRules(names, list, USUAL_PLAYER) };
  const play = (seeds: readonly number[]) => {
    // Before round 103 a core took the presses alone, and answered with all its fights together. One whose compiled
    // fight still has the energy leaves it out of its order.
    const order = (orderOf as typeof orderOf | undefined)?.(seeds, by, { energy: energyAtStart(names, scenario) }) ?? { seeds, by, landings: false, endState: false };
    writeFileSync(orderFile, JSON.stringify(order));
    const counts = join(at, `callgrind.${seeds.length}`);
    const { stdout, stderr } = run("valgrind", ["--tool=callgrind", `--callgrind-out-file=${counts}`, program, modelFile, orderFile]);
    const reports = [JSON.parse(stdout) as Report | Report[]].flat();
    return { counts, instructions: Number(/Collected : (\d+)/.exec(stderr)?.[1]), landings: reports.reduce((sum, { statistics }) => sum + landingsOf(statistics), 0) };
  };
  const [first, all] = [play(SEEDS.slice(0, 1)), play(SEEDS)];
  const [landings, instructions, fights] = [all.landings - first.landings, all.instructions - first.instructions, SEEDS.length - 1];
  const [ofFirst, ofAll] = [byFunction(first.counts), byFunction(all.counts)];
  return { landings, aLanding: instructions / landings, aFight: instructions / fights, byFunction: new Map([...ofAll].map(([name, count]) => [name, (count - (ofFirst.get(name) ?? 0)) / fights])) };
}

/** callgrind_annotate has a line for each function and source file, a recursive call's own too. */
function byFunction(counts: string): Map<string, number> {
  const by = new Map<string, number>();
  for (const line of run("callgrind_annotate", ["--auto=no", "--threshold=100", counts]).stdout.split("\n")) {
    const [, instructions, name] = /^\s*([\d,]+) \([^)]*\)\s+\S+?:(.*?)(?:'\d+)?(?: \[.*)?$/.exec(line) ?? [];
    if (instructions && name) by.set(name, (by.get(name) ?? 0) + Number(instructions.replaceAll(",", "")));
  }
  return by;
}

function tellDifference(then: Counted, now: Counted): void {
  const names = [...new Set([...then.byFunction.keys(), ...now.byFunction.keys()])];
  const rows = names.map((name) => ({ name, was: then.byFunction.get(name) ?? 0, is: now.byFunction.get(name) ?? 0 }));
  const told = (count: number, of: Counted) => `${(count / 1e6).toFixed(2).padStart(6)} (${((100 * count) / of.aFight).toFixed(1).padStart(4)}%)`;
  for (const { name, was, is } of rows.sort((a, b) => Math.abs(b.is - b.was) - Math.abs(a.is - a.was)).slice(0, DIFFERING)) {
    process.stdout.write(`  ${((is - was) / 1e6).toFixed(2).padStart(6)} M a fight  ${told(was, then)} → ${told(is, now)}  ${name}\n`);
  }
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { team: { type: "string", default: TEAM }, presses: { type: "boolean", default: false } } });
  const fight = readFight(values.team);
  const presses = values.presses ? await pressesOf(fight) : undefined;
  let before: Counted | undefined;
  for (const ref of [...positionals, undefined]) {
    const commit = ref && run("git", ["rev-parse", "--verify", `${ref}^{commit}`]).stdout.trim();
    const tree = commit ? atDir(commit.slice(0, 9)) : resolve(".");
    if (commit) atCommit(commit, tree);
    const counted = await count(fight, tree, resolve("scratch/lean-instructions", commit ?? "tree"), presses);
    process.stdout.write(`${ref ?? "this tree"}: ${counted.aLanding.toFixed(0)} instructions a landing, over ${counted.landings} landings; ${(counted.aFight / 1e6).toFixed(1)} M a fight\n`);
    if (before) tellDifference(before, counted);
    before = counted;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
