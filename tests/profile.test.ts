// scripts/profile.ts (round 56, the round-55-rule-driver report point 2): a .cpuprofile read as self and inclusive time
// per function, recursion counted once per stack, a function's callees, two trees side by side.
import { describe, expect, it } from "vitest";
import { childrenOf, commandOf, compareLines, fileOfUrl, summarize, type CpuProfile } from "../scripts/profile.ts";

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
});
