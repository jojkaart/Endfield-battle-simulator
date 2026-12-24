// scripts/profile.ts (round 56, the round-55-rule-driver report point 2): a .cpuprofile read as self and inclusive time
// per function, recursion counted once per stack, a function's callees, two trees side by side.
// scans: packages/cli/src/commands/
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allocations, allocCompareLines, allocLines, allocNote, allocPreload, allocWords, BASE_KEY_FILE, baseKey, childrenOf, commandOf, compareLines, fileOfUrl, heapProfileFiles, keptBase, lineTickLines, lineTicks, POOL_COMMANDS, readHeapProfile, readLines, summarize, type CpuProfile, type HeapProfile } from "../scripts/profile.ts";

const url = (f: string) => `file:///home/u/repo/.claude/worktrees/w/packages/engine/src/${f}`;
const node = (id: number, functionName: string, file: string, children: number[] = []) => ({ id, callFrame: { functionName, url: file ? url(file) : "", lineNumber: id * 10 }, children });

// root(1) → run(2) → earliest(3) → earliest(4) → leaf(5); run(2) → other(6).
const PROFILE: CpuProfile = {
  nodes: [node(1, "(root)", "", [2]), node(2, "run", "a.ts", [3, 6]), node(3, "earliest", "timing.ts", [4]), node(4, "earliest", "timing.ts", [5]), node(5, "leaf", "b.ts"), node(6, "other", "c.ts")],
  samples: [5, 5, 4, 6, 2],
  timeDeltas: [1000, 1000, 1000, 1000, 1000],
};

describe("profile.ts summarize", () => {
  it("counts a recursive function once per stack, and self time at the leaf", () => {
    const s = summarize([PROFILE]);
    expect(s.totalMs).toBe(5);
    const incl = new Map(s.inclusive.map((e) => [e.name, e.ms]));
    // earliest is on three of the five stacks (twice on two of them): 3 ms, not 5.
    expect(incl.get("earliest")).toBe(3);
    expect(incl.get("run")).toBe(5);
    expect(incl.has("(root)")).toBe(false);
    const self = new Map(s.self.map((e) => [e.name, e.ms]));
    expect(self.get("leaf")).toBe(2);
    expect(self.get("earliest")).toBe(1);
    expect(s.inclusive.find((e) => e.name === "leaf")?.file).toBe("packages/engine/src/b.ts");
  });

  it("splits the time under a function by its callees, from its outermost call", () => {
    const r = childrenOf([PROFILE], "earliest", 1);
    expect(r.totalMs).toBe(3);
    expect(r.chains).toEqual([{ chain: "earliest timing.ts:41", ms: 3 }]);
    expect(childrenOf([PROFILE], "run", 1).chains.map((c) => c.chain)).toEqual(["earliest timing.ts:31", "other c.ts:61", "(self)"]);
  });

  it("compares two trees by function and file, lines aside", () => {
    const base: CpuProfile = { ...PROFILE, timeDeltas: [2000, 2000, 2000, 2000, 2000] };
    const lines = compareLines(summarize([PROFILE]), summarize([base]), 3, "base");
    expect(lines[0]).toMatch(/tree 0\.01, base 0\.01 sampled/);
    expect(lines.find((l) => l.includes("earliest"))).toMatch(/0\.00\s+0\.01\s+-0\.00\s+earliest packages\/engine\/src\/timing\.ts/);
  });

  it("reads a checkout's file as a repository path, and runs efsim or a script", () => {
    expect(fileOfUrl("file:///x/scratch/at/abc/packages/logs/src/r.ts")).toBe("packages/logs/src/r.ts");
    expect(fileOfUrl("node:internal/x")).toBe("node:internal/x");
    expect(fileOfUrl("")).toBe("(native)");
    expect(commandOf(["rules", "a.json"], "/r")).toEqual(["/r/packages/cli/src/main.ts", "rules", "a.json"]);
    expect(commandOf(["scripts/probes/p.ts", "--x"], "/r")).toEqual(["/r/scripts/probes/p.ts", "--x"]);
  });

  // Round 58 (the round-57-speed report point 2): --base profiled the base again at every call.
  it("keeps a base profile by the base's tree and the command, the newest kept folder first", () => {
    const k = baseKey("tree1", ["rules", "a.json"]);
    expect(k).toMatch(/^[0-9a-f]{16}$/);
    expect(baseKey("tree1", ["rules", "a.json"])).toBe(k);
    expect(baseKey("tree2", ["rules", "a.json"])).not.toBe(k);
    expect(baseKey("tree1", ["rules", "b.json"])).not.toBe(k);
    const root = mkdtempSync(join(tmpdir(), "efsim-profile-"));
    try {
      const keep = (stamp: string, key: string, profile = true) => {
        const d = join(root, stamp, "base");
        mkdirSync(d, { recursive: true });
        writeFileSync(join(d, BASE_KEY_FILE), key + "\n");
        if (profile) writeFileSync(join(d, "x.cpuprofile"), JSON.stringify(PROFILE));
      };
      keep("2026-12-01T00-00-00", k);
      keep("2026-12-02T00-00-00", k);
      keep("2026-12-03T00-00-00", "other");
      keep("2026-12-04T00-00-00", k, false);
      expect(keptBase(root, k)).toBe(join(root, "2026-12-02T00-00-00", "base"));
      expect(keptBase(root, "none")).toBeUndefined();
      expect(keptBase(join(root, "missing"), k)).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Round 66 (the round-65-speed-friction report point 2): GC's feeders and a hot function's lines.
describe("profile.ts --alloc and --lines", () => {
  it("sums one function's self ticks by source line over its nodes", () => {
    const withTicks: CpuProfile = {
      ...PROFILE,
      nodes: PROFILE.nodes.map((n) => (n.callFrame.functionName === "earliest" ? { ...n, positionTicks: [{ line: 7, ticks: 2 }, { line: 9, ticks: n.id === 4 ? 3 : 1 }] } : n)),
    };
    const r = lineTicks([withTicks], "earliest");
    expect(r.ticks).toBe(8);
    expect(r.rows).toEqual([{ line: "packages/engine/src/timing.ts:7", ticks: 4 }, { line: "packages/engine/src/timing.ts:9", ticks: 4 }]);
    expect(lineTickLines([withTicks], "nothing", 5)[0]).toMatch(/no self ticks/);
  });

  // Round 84 (the round-78-c-per-landing-core report point 5).
  it("prints only the table asked for of a kept profile, and ends a run with its done line", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-profile-read-"));
    try {
      const file = join(dir, "x.cpuprofile");
      writeFileSync(file, JSON.stringify(PROFILE));
      const heads = (o: Omit<Parameters<typeof readLines>[2], "top">) => readLines([file], [], { top: 5, ...o }).filter((l) => /:$/.test(l)).map((l) => l.replace(/ \(.*/, ""));
      expect(heads({})).toEqual(["Self time", "Inclusive time"]);
      expect(heads({ children: { fn: "run", depth: 1 } })).toEqual(["Under run"]);
      expect(heads({ children: { fn: "run", depth: 1 }, tables: true })).toEqual(["Self time", "Inclusive time", "Under run"]);
      expect(readLines([file], [], { top: 5, fnLines: "run" })).toHaveLength(1);
      expect(readLines([file], [], { top: 5, alloc: true })[0]).toMatch(/no \.heapprofile/);
      const work = join(dir, "work.mjs");
      writeFileSync(work, "process.exitCode = Number(process.argv[2]);\n");
      const run = (code: string) => {
        const r = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/profile.ts"), "--no-lock", "--top", "1", "--", work, code], { encoding: "utf8" });
        const kept = /in (scratch\/profile\/[\w-]+)\/tree\)/.exec(r.stdout)?.[1];
        if (kept) rmSync(join(import.meta.dirname, "..", kept), { recursive: true, force: true });
        return r;
      };
      expect(run("0").stdout.trim().split("\n").at(-1)).toBe("EFSIM-DONE profile pass");
      const failed = run("3");
      expect([failed.status, failed.stdout.trim().split("\n").at(-1)]).toEqual([1, "EFSIM-DONE profile fail"]);
      const read = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/profile.ts"), "--read", file], { encoding: "utf8" });
      expect([read.status, read.stdout.includes("EFSIM-DONE")]).toEqual([0, false]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("sums a heap profile's own bytes per allocating function, and compares two trees", () => {
    const h = (functionName: string, file: string, selfSize: number, children: HeapProfile["head"][] = []) => ({ callFrame: { functionName, url: url(file), lineNumber: 0 }, selfSize, children });
    const tree: HeapProfile = { head: h("(root)", "", 0, [h("addHits", "landing.ts", 3e6, [h("copy", "a.ts", 1e6)]), h("addHits", "landing.ts", 2e6)]) };
    const a = allocations([tree]);
    expect(a.totalBytes).toBe(6e6);
    expect(a.rows.map((r) => [r.name, r.file, r.bytes])).toEqual([["addHits", "packages/engine/src/landing.ts", 5e6], ["copy", "packages/engine/src/a.ts", 1e6]]);
    expect(allocLines(a, 5)[1]).toMatch(/5\.0 MB\s+83\.3%\s+addHits packages\/engine\/src\/landing\.ts:1/);
    const base = allocations([{ head: h("(root)", "", 0, [h("addHits", "landing.ts", 9e6)]) }]);
    expect(allocCompareLines(a, base, 5, "base").find((l) => l.includes("addHits"))).toMatch(/5\.0\s+9\.0\s+-4\.0\s+addHits/);
  });

  // Round 84 (the round-78-c-per-landing-core report point 2): a rules command's table was the main thread's module loading.
  it("runs a pool command's allocations on one thread, and says when threads are missing", () => {
    expect(allocWords(["rules", "a.json", "b.json"])).toEqual(["rules", "a.json", "b.json", "--workers", "1"]);
    for (const words of [["rules", "a.json", "--workers", "2"], ["rules", "--workers=2"], ["gear", "a.json"], ["zmdlogs", "totals", "c77c"], ["scripts/probes/p.ts"]]) expect(allocWords(words)).toBe(words);
    expect(allocNote(["rules", "a.json"], 4, 1)).toMatch(/with --workers 1/);
    expect(allocNote(["rules", "a.json", "--workers", "3"], 4, 1)).toMatch(/1 heap profile\(s\) against 4 thread\(s\)/);
    expect(allocNote(["zmdlogs", "totals", "c77c"], 1, 1)).toBeUndefined();
    for (const c of POOL_COMMANDS) expect(readFileSync(join(import.meta.dirname, `../packages/cli/src/commands/${c}.ts`), "utf8"), c).toMatch(/\bworkers: \{ type: "string" \}/);
  });

  it("samples a command's allocations in its own process through the preload, collected objects included", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-alloc-"));
    try {
      const work = join(dir, "work.mjs");
      writeFileSync(work, "let a = []; for (let i = 0; i < 1e5; i++) a = [...a.slice(-20), { i }]; process.stdout.write(String(a.length));\n");
      const r = spawnSync(process.execPath, [allocPreload(dir, 4096), work], { encoding: "utf8" });
      expect(r.stdout).toBe("21");
      const files = heapProfileFiles(dir);
      expect(files).toHaveLength(1);
      // Most of what the loop made was collected before the exit: a live-only profile would hold a few KB.
      expect(allocations(files.map(readHeapProfile)).totalBytes).toBeGreaterThan(1e6);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
