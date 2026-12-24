// Is there a test that holds a rule of the lean core? One place of it broken on a copy of the working tree, and the tests
// that notice (`node scripts/lean.ts break`, whose header has the options).
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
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

/** The failed tests of vitest's report, each with its file; a file that failed as a whole with the first line of why. */
export function failedTests({ testResults }: Report): string[] {
  return testResults.flatMap(({ name, message, assertionResults }) => {
    const failed = assertionResults.filter(({ status }) => status === "failed").map(({ fullName }) => fullName);
    const whole = failed.length === 0 && message ? [message.split("\n")[0] as string] : [];
    return [...failed, ...whole].map((title) => `${basename(name)}: ${title}`);
  });
}

/** What notices the break in this copy, in words; empty: nothing. */
function noticing(dir: string): string[] {
  const run = (command: string, args: readonly string[]) => spawnSync(command, args, { cwd: dir, encoding: "utf8", timeout: LIMIT_MS });
  const built = run("node", ["scripts/lean.ts", "build"]);
  if (built.status !== 0) return [`Rust's compiler: ${/^error.*$/m.exec(built.stderr)?.[0] ?? built.stderr.trim()}`];
  // The principles' file holds names and sizes, no rule.
  const tests = readdirSync(join(dir, "tests")).filter((file) => /^lean-.*\.test\.ts$/.test(file) && file !== "lean-principles.test.ts");
  const report = join(dir, "scratch/lean-break.json");
  const { signal } = run("npx", ["vitest", "run", ...tests.map((file) => `tests/${file}`), "--reporter=json", `--outputFile=${report}`]);
  if (signal) return [`no end after ${LIMIT_MS / 60_000} minutes`];
  return failedTests(JSON.parse(readFileSync(report, "utf8")) as Report);
}

/** Breaks each place (<file.rs>:<line or text>) by itself; whether a test noticed every one. */
export function breakRules(places: readonly string[], replacement: string, say: (line: string) => void): boolean {
  if (places.length === 0) throw new Error("break takes <file.rs>:<a line's number or a text of it>");
  const { dir } = pinCopy("worktree", [], "lean-break");
  try {
    const noticed = places.map((at) => {
      const file = join(dir, "packages/lean/core/src", at.slice(0, at.indexOf(":")));
      const text = readFileSync(file, "utf8");
      const broken = brokenAt(text, at.slice(at.indexOf(":") + 1), replacement);
      writeFileSync(file, broken.text);
      const by = noticing(dir);
      writeFileSync(file, text);
      say(`${basename(file)}:${broken.line}  ${broken.was}  ->  ${replacement || "(left out)"}`);
      say(by.length > 0 ? `  noticed by ${by.length}:\n    ${by.join("\n    ")}` : "  NO TEST NOTICES");
      return by.length > 0;
    });
    return noticed.every(Boolean);
  } finally {
    removeAtCommit(dir);
  }
}
