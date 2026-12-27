// Is there a test that holds a rule of the lean core? One place of it broken on a copy of the working tree, and the tests
// that notice (`node scripts/lean.ts break`, whose header has the options).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pinCopy, removeAtCommit } from "./at-commit.ts";

/** A broken rule may leave a fight without an end. */
const LIMIT_MS = 300_000;

export interface Broken {
  readonly text: string;
  readonly line: number;
  readonly was: string;
}

/** A file with one place changed: a line by its number, the whole of it, or a text that is there once. */
export function brokenAt(text: string, place: string, replacement: string): Broken {
  const lines = text.split("\n");
  if (/^\d+$/.test(place)) {
    const was = lines[Number(place) - 1];
    if (was === undefined || was.trim() === "") throw new Error(`line ${place} is empty or not there`);
    return { text: lines.with(Number(place) - 1, replacement).join("\n"), line: Number(place), was: was.trim() };
  }
  const [before, ...after] = text.split(place) as [string, ...string[]];
  if (place === "" || after.length !== 1) throw new Error(`"${place}" is there ${after.length} times, not once: its line's number says which`);
  return { text: `${before}${replacement}${after[0]}`, line: before.split("\n").length, was: place };
}

export interface Report {
  readonly testResults: readonly { readonly name: string; readonly message: string; readonly assertionResults: readonly { readonly status: string; readonly fullName: string }[] }[];
}

/** The failed tests of vitest's report, each with its file; a file that didn't load with the first line of why. */
export function failedTests({ testResults }: Report): string[] {
  return testResults.flatMap(({ name, message, assertionResults }) => {
    const failed = assertionResults.filter(({ status }) => status === "failed").map(({ fullName }) => fullName);
    if (failed.length === 0 && message) return [`${basename(name)} didn't load: ${message.split("\n")[0]}`];
    return failed.map((title) => `${basename(name)}: ${title}`);
  });
}

/**
 * Tests that play whole teams: what they notice hangs on what the example lists happen to do, which the searches change; and
 * the slow suite's, on what a seed happens to draw.
 */
const COMPARISONS = /^lean-(comparison|rulefight|tools|builds|same|mutations|random-lists)\.test\.ts: |^lean-contribution\.test\.ts: on a real team |^lean-tries\.test\.ts: (a branch of |.* know every cue )/;

/** What holds a broken place, by the failed tests or whatever else stopped it. */
export function heldBy(noticed: readonly string[]): "a rule's test" | "a comparison only" | "nothing" | "no test: it didn't run to its end" {
  if (noticed.length === 0) return "nothing";
  const tests = noticed.filter((by) => /^[\w-]+\.test\.ts: /.test(by));
  if (tests.length === 0) return "no test: it didn't run to its end";
  return tests.every((by) => COMPARISONS.test(by)) ? "a comparison only" : "a rule's test";
}

/** The vitest runs that test files take: the slow suite's have a config of their own. */
export function runsOf(tests: readonly string[]): { readonly config: string; readonly files: readonly string[] }[] {
  const isSlow = (file: string) => file.startsWith("tests/slow/");
  return [
    { config: "vitest.config.ts", files: tests.filter((file) => !isSlow(file)) },
    { config: "vitest.logs.config.ts", files: tests.filter(isSlow) },
  ].filter(({ files }) => files.length > 0);
}

/** The rules' tests and the comparisons; the principles' file holds names and sizes, no rule. */
function allTests(dir: string): string[] {
  const files = readdirSync(join(dir, "tests")).filter((file) => /^lean-.*\.test\.ts$/.test(file) && file !== "lean-principles.test.ts");
  return files.map((file) => `tests/${file}`);
}

/** What notices the break in this copy, in words; empty: nothing. */
function noticing(dir: string, tests: readonly string[]): string[] {
  const run = (command: string, args: readonly string[]) => spawnSync(command, args, { cwd: dir, encoding: "utf8", timeout: LIMIT_MS });
  // The other build comes with the test files that load it.
  const built = run("node", ["scripts/lean.ts", "build", "--checked"]);
  if (built.status !== 0) return [`Rust's compiler: ${/^error.*$/m.exec(built.stderr)?.[0] ?? built.stderr.trim()}`];
  return runsOf(tests).flatMap(({ config, files }) => {
    const report = join(dir, "scratch/lean-break.json");
    const { signal } = run("npx", ["vitest", "run", "--config", config, ...files, "--reporter=json", `--outputFile=${report}`]);
    if (signal) return [`no end after ${LIMIT_MS / 60_000} minutes`];
    const played = JSON.parse(readFileSync(report, "utf8")) as Report;
    if (played.testResults.length !== files.length) throw new Error(`vitest ran ${played.testResults.length} of ${files.join(", ")}`);
    return failedTests(played);
  });
}

/** Breaks each place (<file.rs>:<line or text>) by itself and runs the tests named, or all; whether a rule's test holds every one. */
export function breakRules(places: readonly string[], replacement: string, named: readonly string[], say: (line: string) => void): boolean {
  if (places.length === 0) throw new Error("break takes <file.rs>:<a line's number or a text of it>");
  const missing = named.filter((file) => !existsSync(file));
  if (missing.length > 0) throw new Error(`no such test file: ${missing.join(", ")}`);
  const { dir } = pinCopy("worktree", [], "lean-break");
  const tests = named.length > 0 ? named : allTests(dir);
  try {
    const red = noticing(dir, tests);
    if (red.length > 0) throw new Error(`with nothing broken yet:\n  ${red.join("\n  ")}`);
    const held = places.map((at) => {
      const file = join(dir, "packages/lean/core/src", at.slice(0, at.indexOf(":")));
      const text = readFileSync(file, "utf8");
      const broken = brokenAt(text, at.slice(at.indexOf(":") + 1), replacement);
      writeFileSync(file, broken.text);
      const by = noticing(dir, tests);
      writeFileSync(file, text);
      say([`${basename(file)}:${broken.line}  ${broken.was}  ->  ${replacement || "(left out)"}`, ...by].join("\n    "));
      say(`  held by ${heldBy(by)}`);
      return heldBy(by) === "a rule's test";
    });
    return held.every(Boolean);
  } finally {
    removeAtCommit(dir);
  }
}
