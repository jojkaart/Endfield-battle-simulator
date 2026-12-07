// scripts/profile.ts (round 56, the round-55-rule-driver report point 2): a .cpuprofile read as self and inclusive time
// per function, recursion counted once per stack, a function's callees, two trees side by side.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BASE_KEY_FILE, baseKey, childrenOf, commandOf, compareLines, fileOfUrl, keptBase, summarize, type CpuProfile } from "../scripts/profile.ts";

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
