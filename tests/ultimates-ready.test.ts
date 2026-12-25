// How a team's ultimates come ready beside each other: the diagnosis's line (docs/design/gear.md "Ultimates ready
// together") and the choices of the gear probes that asked whether it pays (scripts/probes/gear/).
import { describe, expect, it } from "vitest";
import { FPS, playRules, resolveRuleList, type PolicyDiagnosis } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { builtCore, RuleFight } from "@efsim/lean";
import { ultimatesReadyLine } from "../packages/cli/src/ultimateready.ts";
import { newPieces, slotPieces } from "../scripts/probes/gear/farm-order.ts";
import { bestOrder, swapsBetween } from "../scripts/probes/gear/piece-order.ts";
import { loadouts, undominated, type PricedPiece } from "../scripts/probes/gear/team-gear.ts";
import { targetOf } from "../scripts/probes/gear/ultimate-window.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

// Built here, where no time limit of a test counts it.
builtCore();
const data = loadGameData();

describe("the ultimates' coming ready in a diagnosis", () => {
  const fight = { ...readScenario("examples/si-mimino-rossi-akekuri.scenario.json"), durationFrames: 120 * FPS };
  const list = resolveRuleList(data, fight.team.map((b) => b.operator), fixedRules("akekuri"));
  const core = new RuleFight(data, fight);
  const { diagnosis } = core.play(core.list(list, null), fight, 3, { diagnose: true });
  if (!diagnosis) throw new Error("no diagnosis");
  const main = diagnosis.operators.find((o) => o.operator === diagnosis.main);

  it("is every so often as the ultimate is cast and waited for", () => {
    // Each comes ready once more or as often as it is cast; from ready to ready is a cast's gap and what it waits.
    const run = playRules(data, fight, list, { seed: 3 });
    for (const o of diagnosis.operators) {
      const casts = run.rotation.flatMap((a, i) => (a.operator === o.operator && run.presses[i]?.step?.cast === "ultimate" ? [(a.at as number) / FPS] : []));
      expect(casts.length).toBeGreaterThan(2);
      const gap = ((casts.at(-1) as number) - (casts[0] as number)) / (casts.length - 1);
      expect(Math.abs((o.ultimate?.readyEvery as number) - gap)).toBeLessThan(0.25 * gap);
    }
  });

  it("counts a teammate's distance from the main damage dealer's", () => {
    expect(main?.ultimate?.fromMain).toBe(0);
    for (const o of diagnosis.operators.filter((x) => x !== main)) expect(o.ultimate?.fromMain).toBeGreaterThan(0);
  });

  it("is one line, the main damage dealer first", () => {
    const line = ultimatesReadyLine(diagnosis, (op) => data.operators[op]?.name ?? op);
    expect(line).toMatch(/^Ultimates come ready: Rossi's \(the most damage\) every \d+ s; Si's every \d+ s, \d+ s from Rossi's nearest; /);
    expect(line).not.toContain("\n");
  });

  it("says when an ultimate comes ready once or never", () => {
    const never = { ...diagnosis, operators: diagnosis.operators.map((o) => ({ ...o, ultimate: null })) } as PolicyDiagnosis;
    expect(ultimatesReadyLine(never, String)).toBe("No ultimate comes ready in the fight.");
    const once = { ...diagnosis, operators: diagnosis.operators.map((o) => ({ ...o, ultimate: o.ultimate && { ...o.ultimate, readyEvery: null } })) } as PolicyDiagnosis;
    expect(ultimatesReadyLine(once, String)).toContain("at most once");
  });
});

describe("the gear probes' choices", () => {
  const piece = (id: string, part: number, setId: string | null, lines_: number, worth: number): PricedPiece => ({ id, name: id, part, setId, lines: [], lines_, worth });

  it("keep what no other beats in both efficiency and the other lines' worth", () => {
    expect(undominated([{ lines: 0, worth: 3 }, { lines: 1, worth: 2 }, { lines: 1, worth: 1 }, { lines: 0, worth: 1 }])).toEqual([{ lines: 1, worth: 2 }, { lines: 0, worth: 3 }]);
  });

  it("try in a slot a weaker piece that completes a set the other pieces are of", () => {
    const pieces = [piece("best", 2, null, 0, 5), piece("of-a", 2, "a", 0, 1), piece("of-b", 2, "b", 0, 2), piece("body", 0, "a", 0, 9)];
    expect(slotPieces(pieces, 2, ["a", "a", "b"]).map((p) => p.id)).toEqual(["best", "of-a"]);
  });

  it("make whole loadouts with one piece of any set", () => {
    const pieces = [piece("body-a", 0, "a", 0, 1), piece("hand-a", 1, "a", 0, 1), piece("kit-a", 2, "a", 0, 1), piece("kit-b", 2, "b", 0, 4)];
    const [only, ...rest] = loadouts(pieces, [{ id: "a", name: "A", piecesRequired: 3 }]);
    expect(rest).toEqual([]);
    expect(only).toEqual({ gear: ["body-a", "hand-a", "kit-a", "kit-b"], set: "A", lines: 0, worth: 7 });
  });

  it("count a piece worn twice as two to farm", () => {
    expect(newPieces(["x", "y", "k", "m"], ["x", "y", "k", "k"])).toEqual(["k"]);
  });

  it("read a want's words", () => {
    expect([targetOf("=", 30), targetOf("+1", 30), targetOf("x1.5", 30), targetOf("40", 30)]).toEqual([{ lines: 0 }, { lines: 1 }, { fill: 45 }, { fill: 40 }]);
  });
});

describe("the order of single pieces", () => {
  const part = (piece: string) => ["body", "hand", "kit"].findIndex((p) => piece.startsWith(p));

  it("puts each new piece against an old one of its part, twice where a piece is worn twice", () => {
    const from = [["body a", "hand a", "kit a", "kit a"], ["body b", "hand b", "kit b", "kit c"]];
    const to = [["body x", "hand a", "kit x", "kit y"], ["body b", "hand b", "kit c", "kit x"]];
    expect(swapsBetween(from, to, part)).toEqual([
      { operator: 0, off: "body a", on: "body x" },
      { operator: 0, off: "kit a", on: "kit x" },
      { operator: 0, off: "kit a", on: "kit y" },
      { operator: 1, off: "kit b", on: "kit x" },
    ]);
  });

  it("takes the order worth the most on the way, not the best first piece", () => {
    // Change 0 is the best first one, but 1 and 2 pay only together, and then far more.
    const worth = [0, 3, 0, 2, 2, 4, 10, 11];
    expect(bestOrder(3, (state) => worth[state] as number)).toEqual([2, 1, 0]);
    expect(bestOrder(2, (state) => [0, 3, 1, 4][state] as number)).toEqual([0, 1]);
  });
});
