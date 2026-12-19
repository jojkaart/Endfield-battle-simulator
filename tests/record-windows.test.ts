// A simulation records its combo windows' events where its scenario asks (TimelineScenario.recordWindows; round 70, the
// round-68-unaided report point 6): state.ts withWindowEvent records them in a replayed fight or under the flag, and
// nothing else in the simulation changes (the icon queue, the landings: TimelineContext.replayed's other effects stay a
// replayed fight's). The unaided run's `--windows` reads every opening and refresh from them.
import { describe, expect, it } from "vitest";
import { landedHits, landedTotal, replayStates, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { unaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();

describe("TimelineScenario.recordWindows", () => {
  const example = readScenario(new URL("../examples/estella-si-akekuri-arcane.scenario.json", import.meta.url).pathname) as TimelineScenario;
  const plain = replayStates(data, example).final;
  const recorded = replayStates(data, { ...example, recordWindows: true }).final;

  it("records the window events a replayed fight would, and only under the flag", () => {
    expect(plain.windowEvents).toBeUndefined();
    const kinds = new Set((recorded.windowEvents ?? []).map((e) => e.kind));
    expect(kinds.has("opened")).toBe(true);
    expect(kinds.has("pressed")).toBe(true);
  });

  it("changes nothing else: the same casts and landings", () => {
    expect(recorded.casts.map((c) => [c.operator, c.skill, c.frame])).toEqual(plain.casts.map((c) => [c.operator, c.skill, c.frame]));
    expect(landedTotal(landedHits(recorded))).toBe(landedTotal(landedHits(plain)));
  });
});

describe("unaidedRun `watch`", () => {
  it("takes the watched operator's openings and refreshes from the simulation's window events (1d91 Liino)", () => {
    const r = unaidedRun(data, "1d91", { ...devFixture("1d91") }, { watch: "chr_0035_liino" });
    const openings = r.windows?.openings ?? [];
    expect(openings.length).toBeGreaterThan(0);
    expect(openings.every((o) => o.kind !== undefined && o.key.startsWith("chr_0035_liino"))).toBe(true);
    expect(openings.map((o) => o.frame)).toEqual([...openings.map((o) => o.frame)].sort((a, b) => a - b));
  });
});
