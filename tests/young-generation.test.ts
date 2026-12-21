// The young generation every long replay or rule run gets (packages/data/src/heap.ts, round 78): the test forks
// (vitest configs' execArgv), the CLI (package.json's efsim script and main.ts's shebang) and every worker that replays
// or plays rules (resourceLimits: WORKER_RESOURCE_LIMITS) take it from one constant, and these checks keep the copies
// that can't import it (the script line, the shebang) in step with it. A probe's own worker (scripts/probes/) is left
// out: a one-off's speed is its own.
// scans: packages/, scripts/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SEMI_SPACE_MB, WORKER_RESOURCE_LIMITS, YOUNG_GENERATION_FLAG } from "../packages/data/src/heap.ts";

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

  it("reaches every worker the packages and scripts start", () => {
    const without: string[] = [];
    for (const f of [...sources("packages"), ...sources("scripts")]) {
      const text = readFileSync(join(ROOT, f), "utf8");
      text.split("\n").forEach((line, i) => {
        if (/\bnew Worker\(/.test(line) && !line.includes("WORKER_RESOURCE_LIMITS")) without.push(`${f}:${i + 1}`);
      });
    }
    expect(without).toEqual([]);
  });
});
