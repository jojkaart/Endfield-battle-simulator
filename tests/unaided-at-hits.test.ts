// The unaided view's per-landing questions (round 71, the round-70-unaided-views report point 6; packages/logs
// unaidedstate.ts): a kit stack's value the frame before each matching landing on both sides (`zmdlogs unaided
// --stack <owner:stack> --at-hits <regex>`, unaidedHitStateRows, through unaidedRun `afterPress`) and both sides'
// status events of one element (`--element`, unaidedElementRows): round 69's unaided-stack.ts probe options as the view's.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, unaidedElementLines, unaidedElementRows, unaidedHitStateLines, unaidedHitStateRows, type UnaidedHitStateRow } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const LAEVATAIN = "chr_0016_laevat";

describe("a stack at each matching landing (unaidedHitStateRows)", () => {
  // 40d9: Laevatain's ultimate attacks, her Melting Flame at 3 through her ultimate on both sides.
  const fx = devFixture("40d9");
  const replay = logBuffReplay(data, { ...fx });

  it("reads the value the frame before each landing, the check's and the simulation's, in time order", () => {
    const rows = unaidedHitStateRows(data, "40d9", { ...fx }, { stack: `${LAEVATAIN}:melting_flame` }, /ult_attack/, { replay });
    const [check, sim] = [rows.filter((r) => r.side === "check"), rows.filter((r) => r.side === "sim")];
    expect(check.length).toBeGreaterThan(5);
    expect(sim.length).toBeGreaterThan(5);
    for (const r of rows) expect([r.operator, /ult_attack/.test(r.skillId)]).toEqual([LAEVATAIN, true]);
    expect(rows.map((r) => r.frame)).toEqual([...rows.map((r) => r.frame)].sort((a, b) => a - b));
    // Both sides read 3 at most of the ultimate's hits.
    expect(check.filter((r) => r.value === 3).length).toBeGreaterThan(check.length / 2);
    expect(sim.filter((r) => r.value === 3).length).toBeGreaterThan(sim.length / 2);
    expect(unaidedHitStateLines(data, rows).at(-1)).toMatch(/^ {2}by value: check 3 ×\d+.*; sim 3 ×\d+/);
  });

  it("sets each status event of the element on both sides (fire)", () => {
    const rows = unaidedElementRows(data, "40d9", { ...fx }, "fire", { replay });
    expect(rows.some((r) => r.side === "check")).toBe(true);
    expect(rows.some((r) => r.side === "sim")).toBe(true);
    expect(rows.map((r) => r.frame)).toEqual([...rows.map((r) => r.frame)].sort((a, b) => a - b));
    expect(unaidedElementLines(data, rows, "fire")[0]).toMatch(/^40d9: fire status events, the log check's replay \(.+\) and the simulation \(.+\):$/);
    expect(unaidedElementLines(data, [], "ice")).toEqual(["no ice status event on either side"]);
  });
});

describe("unaidedHitStateLines", () => {
  it("lists each landing and tallies each side by value; a kit buff by its layers", () => {
    const row = (side: "check" | "sim", frame: number, value: UnaidedHitStateRow["value"], kitBuff = false): UnaidedHitStateRow => ({ log: "aaaa", ...(kitBuff ? { kitBuff: "a:b" } : { stack: "a:b" }), side, frame, operator: LAEVATAIN, skillId: `${LAEVATAIN}_normal_skill`, hitId: "extra", ...(value !== undefined ? { value } : {}) });
    const lines = unaidedHitStateLines(data, [row("check", 30, 4), row("sim", 33, 2), row("check", 60, 4), row("sim", 63, undefined)]);
    expect(lines[0]).toBe("aaaa: 2 landing(s) in the log check's replay, 2 in the simulation (the value the frame before each landed)");
    expect(lines[1]).toBe("     1.00 check  Laevatain normal_skill:extra  4");
    expect(lines.at(-1)).toBe("  by value: check 4 ×2; sim - ×1, 2 ×1");
    expect(unaidedHitStateLines(data, [row("sim", 30, { layers: 2, left: 45 }, true)]).at(-1)).toBe("  by value: check none; sim 2 layers ×1");
    expect(unaidedHitStateLines(data, [])).toEqual(["no landing matched --at-hits on either side"]);
  });
});

describe("the view's --at-hits and --element", () => {
  const efsim = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../packages/cli/src/main.ts"), "zmdlogs", "unaided", ...args], { cwd: join(import.meta.dirname, ".."), encoding: "utf8" });

  it("refuses --at-hits without a stack or a kit buff, and --element beside another question", () => {
    expect(efsim("40d9", "--at-hits", "extra").stderr).toMatch(/--at-hits goes with --stack or --kit-buff/);
    expect(efsim("40d9", "--element", "fire", "--locks").stderr).toMatch(/one of --locks, --element/);
  });
});
