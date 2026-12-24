// Would a test notice? Puts each fault of a file into a copy of the working tree by itself, runs the named tests, and
// says which failed. Tests that pass prove little until a wrong number fails one: in round 105 a review put 11 faults
// into the rule searches and all 53 tests passed. For the lean core's Rust: `node scripts/lean.ts break`.
//
// Usage: node scripts/faults.ts <faults file> -- <test file>… [vitest options]
//   e.g. node scripts/faults.ts scratch/faults.txt -- tests/noticing.test.ts tests/policy.test.ts
//        node scripts/faults.ts scratch/faults.txt -- --config vitest.logs.config.ts tests/slow/x.test.ts
//
// The faults file has scripts/edit.ts's format: each block is one fault, the line right above it its name (without
// one, the change itself is printed):
//
//   @@@ packages/engine/src/planning/noticing.ts
//   the player sees a cue at once
//   <<<<<<<
//   from + delay
//   =======
//   from
//   >>>>>>>
//
// Per fault one of:
//   noticed by n              the tests that failed, or that the run didn't end
//   NOTHING FAILS             no test failed: the rule isn't tested
//   THE TESTS COULDN'T RUN    the fault doesn't apply, or no test got as far as failing (a syntax error, a throw while
//                             a file loads), or a named file ran none: nothing is known, write the fault another way
// A fault that only the typecheck would refuse still runs. The tests run once without a fault first, and nothing else
// does when that fails. No lock: name the few test files that should notice. Exit 0 when every fault was noticed; the
// last line is `EFSIM-DONE faults pass|fail|killed`.

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pinCopy, removeAtCommit } from "./at-commit.ts";
import { doneJob, type Runner } from "./done-line.ts";
import { applyEdits, parseEdits, type FileEdits } from "./edit.ts";
import { failedTests, type Report } from "./lean-break.ts";
import { printHelp } from "./usage.ts";
import { RERUN_ARGS, RERUN_ENV } from "./vitest-progress.ts";

export interface Fault {
  readonly name: string;
  readonly edit: FileEdits;
}

/** Each block of a faults file by itself, with its name. */
export function faultsOf(text: string): Fault[] {
  const lines = text.split(/\r?\n/);
  return parseEdits(text).flatMap(({ path, create, blocks }) => {
    if (create) throw new Error(`"@@@ new ${path}": a fault changes a file that is there`);
    return blocks.map((block) => {
      const above = (lines[block.line - 2] ?? "").trim();
      const change = `${block.old.trim()}  ->  ${block.new.trim() || "(left out)"}`;
      return { name: `${path}: ${above === "" || /^(@@|>{7})/.test(above) ? change : above}`, edit: { path, create, blocks: [block] } };
    });
  });
}

export interface Outcome {
  readonly kind: "noticed" | "nothing" | "unrun";
  /** What failed, or why the tests couldn't run. */
  readonly why: readonly string[];
}

/** What a run of the tests says, by vitest's exit status, its report (none: it never wrote one) and the test files it was to run. */
export function outcomeOf(status: number, report: Report | undefined, files: readonly string[] = []): Outcome {
  const why = report ? failedTests(report) : [];
  if (report?.testResults.some(({ assertionResults }) => assertionResults.some((test) => test.status === "failed"))) return { kind: "noticed", why };
  // vitest leaves out a file it doesn't find or a filter empties, and still ends with 0 for the others.
  const unread = files.filter((file) => !report?.testResults.some(({ name, assertionResults }) => name.endsWith(`/${file}`) && assertionResults.some((test) => test.status === "passed")));
  if (unread.length > 0) return { kind: "unrun", why: [...why, ...unread.map((file) => `no test of ${file} ran`)] };
  if (status === 0) return { kind: "nothing", why: [] };
  return { kind: "unrun", why: why.length > 0 ? why : [`vitest ended with ${status} and no failed test`] };
}

/** The tests of a copy, run once; without an end after `limitMs`, stopped with everything they started. */
async function runTests(dir: string, args: readonly string[], run: Runner, limitMs = Infinity): Promise<Outcome> {
  mkdirSync(join(dir, "scratch"), { recursive: true });
  const report = join(dir, "scratch/faults.json");
  rmSync(report, { force: true });
  const command = ["npx", "vitest", "run", ...args, ...RERUN_ARGS, "--reporter=json", `--outputFile=${report}`];
  const log = openSync(join(dir, "scratch/faults.log"), "w");
  const from = performance.now();
  try {
    // A worker or a script in an endless loop outlives vitest: timeout(1) kills the whole process group.
    const status = await run(limitMs === Infinity ? command : ["timeout", "--signal=KILL", String(Math.ceil(limitMs / 1000)), ...command], { cwd: dir, stdio: ["ignore", log, log], env: { ...process.env, ...RERUN_ENV } });
    if (performance.now() - from >= limitMs) return { kind: "noticed", why: [`no end after ${Math.round(limitMs / 1000)} s`] };
    return outcomeOf(status, existsSync(report) ? (JSON.parse(readFileSync(report, "utf8")) as Report) : undefined, args.filter((arg) => arg.startsWith("tests/")));
  } finally {
    closeSync(log);
  }
}

/** Every fault by itself in the copy `dir`; whether each was noticed. */
async function tryFaults(dir: string, faults: readonly Fault[], args: readonly string[], run: Runner): Promise<boolean> {
  const say = (line: string) => process.stdout.write(line + "\n");
  const from = performance.now();
  const sound = await runTests(dir, args, run);
  if (sound.kind !== "nothing") {
    say(`The tests don't pass without a fault:\n    ${sound.why.join("\n    ")}`);
    return false;
  }
  const limitMs = 60_000 + 4 * (performance.now() - from);
  const count = { noticed: 0, nothing: 0, unrun: 0 };
  for (const { name, edit } of faults) {
    const file = join(dir, edit.path);
    const { texts, errors } = applyEdits([edit], () => (existsSync(file) ? readFileSync(file, "utf8") : undefined));
    let outcome: Outcome = { kind: "unrun", why: errors };
    if (errors.length === 0) {
      const text = readFileSync(file, "utf8");
      writeFileSync(file, texts.get(edit.path) as string);
      outcome = await runTests(dir, args, run, limitMs);
      writeFileSync(file, text);
    }
    count[outcome.kind]++;
    say(name);
    say(`  ${{ noticed: `noticed by ${outcome.why.length}`, nothing: "NOTHING FAILS", unrun: "THE TESTS COULDN'T RUN" }[outcome.kind]}${outcome.why.map((line) => `\n    ${line}`).join("")}`);
  }
  say(`${faults.length} fault(s): ${count.noticed} noticed, ${count.nothing} that no test notices, ${count.unrun} whose tests couldn't run`);
  return count.noticed === faults.length;
}

async function main(argv: readonly string[]): Promise<number> {
  const [file, dashes, ...args] = argv;
  if (file === undefined || dashes !== "--" || args.length === 0) {
    process.stderr.write("usage: node scripts/faults.ts <faults file> -- <test file>… [vitest options]   (the format: --help)\n");
    return 2;
  }
  const faults = faultsOf(readFileSync(file, "utf8"));
  if (faults.length === 0) throw new Error(`${file} holds no fault (the format: --help)`);
  return doneJob("faults", undefined, async (run, onKill) => {
    const { dir, lines } = pinCopy("worktree", [], "faults");
    onKill(() => removeAtCommit(dir));
    process.stderr.write(`faults: ${lines[0]}\n`);
    try {
      return (await tryFaults(dir, faults, args, run)) ? 0 : 1;
    } finally {
      removeAtCommit(dir);
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = await main(process.argv.slice(2));
}
