// The young generation every long replay or rule run gets (packages/data/src/heap.ts, round 78): the test forks
// (vitest configs' execArgv), the CLI (package.json's efsim script and main.ts's shebang) and every worker that replays
// (resourceLimits: WORKER_RESOURCE_LIMITS) take it from one constant, and these checks keep the copies
// that can't import it (the script line, the shebang) in step with it. A probe's own worker (scripts/probes/) is left
// out: a one-off's speed is its own.
// scans: packages/, scripts/
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SEMI_SPACE_MB, WORKER_RESOURCE_LIMITS, YOUNG_GENERATION_FLAG } from "../packages/data/src/heap.ts";
import { youngGenerationEnv } from "../scripts/young-generation.ts";

const ROOT = join(import.meta.dirname, "..");

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .map((f) => `${dir}/${f.split("\\").join("/")}`)
    .filter((f) => f.endsWith(".ts") && !f.includes("node_modules/") && !f.startsWith("scripts/probes/"));
}

describe("the young generation", () => {
  it("is one constant's", () => {
    expect(YOUNG_GENERATION_FLAG).toBe(`--max-semi-space-size=${SEMI_SPACE_MB}`);
    expect(WORKER_RESOURCE_LIMITS.maxYoungGenerationSizeMb).toBe(3 * SEMI_SPACE_MB);
  });

  it("reaches the test forks", () => {
    expect(process.execArgv).toContain(YOUNG_GENERATION_FLAG);
  });

  it("reaches the CLI, by its npm script and its shebang", () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["efsim"]).toBe(`node ${YOUNG_GENERATION_FLAG} packages/cli/src/main.ts`);
    const first = readFileSync(join(ROOT, "packages/cli/src/main.ts"), "utf8").split("\n", 1)[0];
    expect(first).toBe(`#!/usr/bin/env -S node ${YOUNG_GENERATION_FLAG}`);
  });

  // Round 84 (the round-78-c-per-landing-core report point 1, the round-79-state-sharing report point 3): profile.ts's
  // GC share was a process no user runs.
  it("reaches the CLI where a script starts it, through NODE_OPTIONS", () => {
    expect(youngGenerationEnv({ A: "1" })).toEqual({ A: "1", NODE_OPTIONS: YOUNG_GENERATION_FLAG });
    expect(youngGenerationEnv({ NODE_OPTIONS: "--trace-warnings" })["NODE_OPTIONS"]).toBe(`--trace-warnings ${YOUNG_GENERATION_FLAG}`);
    expect(youngGenerationEnv({ NODE_OPTIONS: "--max-semi-space-size=32" })["NODE_OPTIONS"]).toBe("--max-semi-space-size=32");
    // V8 reports a heap limit of the old generation and three semi-spaces.
    const limit = (options: string) => Number(spawnSync(process.execPath, ["-p", 'require("v8").getHeapStatistics().heap_size_limit / 2 ** 20'], { encoding: "utf8", env: youngGenerationEnv({ ...process.env, NODE_OPTIONS: options }) }).stdout);
    expect(limit("--max-old-space-size=1000") - limit("--max-old-space-size=1000 --max-semi-space-size=16")).toBe(3 * (SEMI_SPACE_MB - 16));
    // Each script that spawns the CLI's main.ts, bench's and with-lock's commands and at-commit's scripts. lint-changed's
    // `kit --chooses` replays nothing.
    const spawners = sources("scripts").filter((f) => /spawn(?:Sync)?\(process\.execPath, \[(?:join\([^\]]*"main\.ts"|join\([^\]]*packages\/cli\/src\/main\.ts)/.test(readFileSync(join(ROOT, f), "utf8")));
    expect(spawners).toEqual(expect.arrayContaining(["scripts/cli-ab.ts", "scripts/team-ab.ts", "scripts/tried.ts", "scripts/unaided-at.ts", "scripts/measure-gate.ts"]));
    const without = [...new Set([...spawners, "scripts/bench.ts", "scripts/profile.ts", "scripts/with-lock.ts", "scripts/at-commit.ts"])].filter((f) => f !== "scripts/lint-changed.ts" && !/youngGenerationEnv\(/.test(readFileSync(join(ROOT, f), "utf8")));
    expect(without).toEqual([]);
  });

  it("reaches every worker the packages and scripts start", () => {
    const without: string[] = [];
    for (const f of [...sources("packages"), ...sources("scripts")]) {
      const text = readFileSync(join(ROOT, f), "utf8");
      text.split("\n").forEach((line, i) => {
        // packages/lean's threads play in the Rust core, which has its own memory, and may import the engine alone.
        if (/\bnew Worker\(/.test(line) && !line.includes("WORKER_RESOURCE_LIMITS") && f !== "packages/lean/src/pool.ts") without.push(`${f}:${i + 1}`);
      });
    }
    expect(without).toEqual([]);
  });
});
