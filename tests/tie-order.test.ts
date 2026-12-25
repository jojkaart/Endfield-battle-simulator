// scripts/probes/timing/tie-order.ts: icons lit on one frame, classed by --by's keys (round 70, the
// round-69-team-chains report point 2: the slot and kind probes merged), from kept combo windows.
import { describe, expect, it } from "vitest";
import type { GateRow, GateWindow } from "@efsim/logs";
import { pressesFromKept, tieAgreement, tieLabel, tieLines, tiePairs, type TiePress } from "../scripts/probes/timing/tie-order.ts";

const win = (operator: string, from: number, stretch: number, pressed: number | undefined, kind: string, forced = false): GateWindow => ({
  log: "x",
  operator,
  from,
  until: from + 100,
  source: forced ? "forced" : "e",
  used: pressed !== undefined,
  stretch,
  ...(pressed !== undefined ? { pressed } : {}),
  event: { type: "status", kind, operator: "c" },
});
const row = (operator: string, frame: number): GateRow => ({ log: "x", operator, kind: "combo", skillId: `${operator}_combo`, frame });

describe("tie-order", () => {
  it("leaves out an opening the log replay made ahead of its press (GateWindow.kind)", () => {
    const ps = pressesFromKept([win("a", 10, 10, 40, "inflicted"), { ...win("a", 30, 10, 40, "reaction"), kind: "ahead" }], [row("a", 40)]);
    expect(ps.map((p) => [p.open, p.kind])).toEqual([[10, "inflicted"]]);
  });

  it("takes each pressed stretch's latest opening before its press, a forced one left out", () => {
    const ps = pressesFromKept([win("a", 10, 10, 40, "inflicted"), win("a", 30, 10, 40, "reaction"), win("a", 39, 10, 40, "x", true), win("b", 30, 30, undefined, "reaction")], [row("a", 40)]);
    expect(ps).toEqual([{ op: "a", open: 30, press: 40, order: 0, kind: "reaction", by: "c" }]);
  });

  it("pairs presses from one opening frame and counts the first label's wins, one press frame by cast order", () => {
    const p = (op: string, press: number, order: number, kind: string): TiePress => ({ op, open: 30, press, order, kind, by: "c" });
    const presses = [p("a", 40, 1, "reaction forced"), p("b", 40, 0, "inflicted"), p("c", 100, 2, "inflicted")];
    const { counts } = tiePairs(presses, (x) => x.kind);
    // a and b at one frame by cast order (b first), a and c 2 s apart (a first), b and c both inflicted.
    expect(counts.get("inflicted vs reaction forced")).toEqual({ n: 2, first: 1, far: 1, farFirst: 0 });
    expect(counts.get("inflicted = inflicted")).toEqual({ n: 1, first: 0, far: 1, farFirst: 0 });
    const lines = tieLines(counts, ["kind"]);
    expect(lines[0]).toMatch(/by kind: 3 \(beyond 1 s 2\); of the 2 between two labels, the alphabetically first label's first 1 \(beyond 1 s 0 of 1\)/);
    expect(tieLabel("slot", presses[1] as TiePress, ["a", "b"], (o) => o)).toBe("slot 1");
    expect(tieLabel("controlled", presses[1] as TiePress, ["a", "b"], (o) => o)).toBe("controlled ?");
  });
});

describe("tieAgreement (--agree)", () => {
  const pair = (log: string, a: string, b: string) => ({ log, a, b });
  it("counts the pairs that go their group's way, by fight and over all fights", () => {
    const pairs = [pair("one", "x", "y"), pair("one", "x", "y"), pair("one", "y", "x"), pair("two", "y", "x"), pair("two", "y", "x"), pair("three", "x", "z")];
    expect(tieAgreement(pairs, "fight")).toEqual({ groups: 2, pairs: 5, same: 4 });
    expect(tieAgreement(pairs, "all")).toEqual({ groups: 1, pairs: 5, same: 3 });
  });
});
