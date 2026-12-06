// scripts/measure-gate.ts (round 50): smoke and team-ab inside a measure's ticket, and the view gate a variant patch
// takes (the round-49-combo-gates report point 1, the round-49-statuses report point 4).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extraCommands, gatePlan, sideOutput, viewId, viewMovedLogs, viewWords } from "../scripts/measure-gate.ts";

describe("measure-gate", () => {
  it("names the extra jobs at the measured code", () => {
    expect(extraCommands({ smoke: true, teamAb: "b1", code: "c2" }, "/s").map((j) => j.argv.slice(1))).toEqual([
      ["/s/smoke.ts", "--at", "c2"],
      ["/s/team-ab.ts", "--base", "b1", "--now", "c2"],
    ]);
    expect(extraCommands({ smoke: false }, "/s")).toEqual([]);
  });
  it("reads a view's words and a log's id", () => {
    expect(viewWords("zmdlogs control --verbose")).toEqual(["control", "--verbose"]);
    expect(() => viewWords("  ")).toThrow(/names no zmdlogs view/);
    expect(viewId("pending/zmdlogs-0c14abcdef12.json")).toBe("0c14abcdef12");
    expect(sideOutput({ status: 0, stdout: "/t/a/fixtures/x\n", stderr: "" }, "/t/a")).toBe("<tree>/fixtures/x\n");
    expect(sideOutput({ status: 1, stdout: "", stderr: "efsim: no\n" }, "/t/a")).toBe("\n[exit 1] efsim: no");
  });
  it("plans none, a --logs run, or the queue", () => {
    expect(gatePlan([], 100, 0, "control", 3).next).toBe("none");
    const logs = gatePlan(["zmdlogs-aa.json", "pending/zmdlogs-bb.json"], 100, 1, "control", 3);
    expect(logs.next).toBe("logs");
    expect(logs.line).toMatch(/2 of 100 development log\(s\) print differently at the patched code \(aa, bb\); the view failed the same way at both codes on 1 log\(s\).*--logs aa,bb/);
    expect(gatePlan(["a", "b", "c", "d"], 100, 0, "control", 3).next).toBe("queue");
  });
  it("compares each log's view output at two trees", async () => {
    // Two fake trees whose CLI prints the log's id, and at the second one a different line for "bb".
    const root = mkdtempSync(join(tmpdir(), "efsim-gate-"));
    try {
      for (const [side, body] of [["a", "process.stdout.write(process.argv[4] + '\\n');"], ["b", "process.stdout.write((process.argv[4] === 'bb' ? 'moved ' : '') + process.argv[4] + '\\n');"]] as const) {
        mkdirSync(join(root, side, "packages/cli/src"), { recursive: true });
        writeFileSync(join(root, side, "packages/cli/src/main.ts"), body);
      }
      const r = await viewMovedLogs(join(root, "a"), join(root, "b"), ["zmdlogs-aa.json", "pending/zmdlogs-bb.json", "zmdlogs-cc.json"], "control", 2);
      expect(r).toEqual({ moved: ["pending/zmdlogs-bb.json"], failed: [] });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
