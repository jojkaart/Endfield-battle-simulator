// scripts/holdout-paths.ts: a git command over the tree takes the hold-out exclusions from one module (round 68, the
// round-66-tests-reach report point 3: eight scripts spelled them out again, and nothing checked a new one).
// scans: scripts/
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { HOLDOUT_EXCLUDE_ARG, HOLDOUT_PATHS, HOLDOUT_PATHSPECS, unexcludedGitLines } from "../scripts/holdout-paths.ts";

const ROOT = resolve(import.meta.dirname, "..");

describe("the hold-out pathspecs", () => {
  it("exclude the hold-out logs, their verdicts and the pending costs", () => {
    expect(HOLDOUT_PATHS).toEqual(["fixtures/holdout", ["tests/snapshots/log-verdicts", "holdout.json"].join("-"), "tests/slow/pending-costs.json"]);
    expect(HOLDOUT_PATHSPECS.every((p) => p.startsWith(":!"))).toBe(true);
    expect(HOLDOUT_EXCLUDE_ARG.startsWith("-- . ':!fixtures/holdout' ")).toBe(true);
  });

  it("finds a listing git call over the tree without them, directly or through a constant", () => {
    const text = [
      'const SKIPS = [":!docs/journal", ...HOLDOUT_PATHSPECS] as const;',
      'const BARE = [".", ":!docs/journal"] as const;',
      'const GOOD = [".", ...HOLDOUT_PATHSPECS] as const;',
      'git(["grep", "-l", "x", "--", ".", ":!fixtures/holdout"]);',
      'git(["grep", "-l", "x", "--", ".", ...HOLDOUT_PATHSPECS]);',
      'spawnSync("git", ["status", "--short", "--", ".", ...SKIPS]);',
      'spawnSync("git", ["log", "--name-only", "--", ...BARE]);',
      'spawnSync("git", ["log", "--name-only", "--", ...GOOD]);',
      'git(["diff", "--name-only", base, "--", "docs"]);',
      '// git(["grep", "x", "--", "."]) in a comment',
    ].join("\n");
    expect(unexcludedGitLines(text).map((l) => l.line)).toEqual([4, 7]);
  });

  it("is spread by every script's listing git call over the tree", () => {
    const dir = join(ROOT, "scripts");
    const files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"));
    const found = files.flatMap((f) => unexcludedGitLines(readFileSync(join(dir, f), "utf8")).map((l) => `scripts/${f}:${l.line}: ${l.text}`));
    expect(found, "a git grep/status/diff/log/ls-files/show over \".\" without the hold-out exclusions: spread HOLDOUT_PATHSPECS (scripts/holdout-paths.ts) after its \".\"").toEqual([]);
    expect(files.length).toBeGreaterThan(50);
  });
});
