// Typhoeus's Signs inside her combo's cooldown (kit assumption typhoeus-combo-kept, round 99): a Sign added at 8 is
// kept and her icon comes up when the cooldown ends, 6 s from there; every other operator's trigger there is lost
// (engine assumption combo-window-cooldown `shut`). The Sign comes from a Nature burst applied by hand at a frame.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, COMBO_WINDOW_FRAMES, createContext, earliestStart, init, queueFrame, windowsAhead, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { runTriggers } from "../packages/engine/src/timeline/actions.ts";
import { cloneState, windowOf } from "./helpers/state.ts";

const data = loadGameData();
const sc = readScenario(join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "examples/typhoeus-arcane-liino-kay.scenario.json"));
const T = "chr_0034_typhoea";
const ARCANE = "chr_0032_lizhiyan";
const COMBO = `${T}_combo_skill`;
const combos = [COMBO, `${T}_combo_skillfloating`];
const AT = 300, READY = 420;

/** Frame 300 with nobody casting, her Signs at `signs`, both forms of her combo ready at `ready`. */
function setUp({ signs = 8, ready = READY, reading }: { signs?: number; ready?: number; reading?: string } = {}) {
  const ctx = createContext(data, { ...sc, rotation: [], durationFrames: 30 * 60, options: { ...sc.options, assume: { ...sc.options?.assume, ...(reading ? { "typhoeus-combo-kept": reading } : {}) } } });
  const at = cloneState(advance(ctx, init(ctx), AT));
  const st: TimelineState = { ...at, comboWindow: {}, acting: {}, stacks: { ...at.stacks, [T]: { ...at.stacks[T], signs } }, readyAt: { ...at.readyAt, ...Object.fromEntries(combos.map((c) => [c, ready])) } };
  return { ctx, st };
}
/** A Nature burst's application: a Sign for her. */
const burst = (ctx: ReturnType<typeof createContext>, st: TimelineState, frame = st.frame): TimelineState =>
  runTriggers(ctx, st, [{ type: "status", frame, operator: ARCANE, fromKind: "none", event: { kind: "burstApplied", frame, operator: ARCANE, element: "natural" } }], null);
const signsOf = (st: TimelineState): unknown => st.stacks[T]?.["signs"];

describe("a Sign at 8 inside Typhoeus's combo cooldown (typhoeus-combo-kept)", () => {
  it("is kept: her window opens at the cooldown's end and lasts 6 s from there", () => {
    const { ctx, st } = setUp();
    const kept = burst(ctx, st);
    expect(windowOf(kept, T)).toMatchObject({ until: READY + COMBO_WINDOW_FRAMES });
    expect(earliestStart(ctx, kept, { operator: T, skill: COMBO })).toEqual({ frame: READY });
    // Nobody presses it: after its 6 s her 8 Signs alone bring nothing.
    const late = advance(ctx, kept, READY + COMBO_WINDOW_FRAMES + 1);
    expect(signsOf(late)).toBe(8);
    expect(late.comboWindow[T]?.until ?? 0).toBeLessThan(late.frame);
    expect(earliestStart(ctx, late, { operator: T, skill: COMBO })).toHaveProperty("error");
  });

  it("the 8th Sign counts, the 7th doesn't", () => {
    const seven = setUp({ signs: 6 });
    expect(burst(seven.ctx, seven.st).comboWindow[T]).toBeUndefined();
    const eight = setUp({ signs: 7 });
    expect(windowOf(burst(eight.ctx, eight.st), T)).toMatchObject({ until: READY + COMBO_WINDOW_FRAMES });
  });

  it("off cooldown the window runs 6 s from the Sign, a kept one replaced", () => {
    const { ctx, st } = setUp({ ready: 0 });
    expect(windowOf(burst(ctx, st), T)).toMatchObject({ from: AT, until: AT + COMBO_WINDOW_FRAMES });
    const cooling = setUp();
    const later = advance(cooling.ctx, burst(cooling.ctx, cooling.st), READY + 60);
    expect(windowOf(burst(cooling.ctx, later), T)).toMatchObject({ from: READY + 60, until: READY + 60 + COMBO_WINDOW_FRAMES });
  });

  it("isn't kept while her combo still plays: the combo takes her Signs (c77c: newer combos pressed past such an icon)", () => {
    const { ctx, st } = setUp();
    const playing: TimelineState = { ...st, acting: { [T]: { skill: COMBO, frame: AT - 10 } } };
    expect(burst(ctx, playing).comboWindow[T]).toBeUndefined();
  });

  it("her icon's place in the shared key's queue is the cooldown's end, not the Sign", () => {
    const { ctx, st } = setUp();
    const kept = advance(ctx, burst(ctx, st), READY + 30);
    expect(queueFrame(ctx, kept, T)).toBe(READY);
    const arcane = (from: number): TimelineState => ({ ...kept, comboWindow: { ...kept.comboWindow, [ARCANE]: { from, until: from + COMBO_WINDOW_FRAMES, count: 1 } } });
    // Arcane's icon came after the Sign and before the cooldown's end: hers is the newer.
    expect(windowsAhead(ctx, arcane(READY - 30), T, COMBO, READY + 30)).toEqual([ARCANE]);
    expect(windowsAhead(ctx, arcane(READY + 10), T, COMBO, READY + 30)).toEqual([]);
  });

  it("`shut`: lost, as every other operator's trigger, which stays lost under `ready`", () => {
    const shut = setUp({ reading: "shut" });
    expect(burst(shut.ctx, shut.st).comboWindow[T]).toBeUndefined();
    // Arcane's own trigger (a Nature infliction) inside her combo's cooldown, the kit at its default.
    const { ctx, st } = setUp();
    const inflicted = (ready: number): TimelineState => {
      const cooling = { ...st, readyAt: { ...st.readyAt, [`${ARCANE}_combo_skill`]: ready } };
      return runTriggers(ctx, cooling, [{ type: "status", frame: AT, operator: T, fromKind: "battle", event: { kind: "inflicted", frame: AT, operator: T, element: "natural", stacks: 1 } }], null);
    };
    expect(inflicted(0).comboWindow[ARCANE]).toBeDefined();
    expect(inflicted(READY).comboWindow[ARCANE]).toBeUndefined();
  });
});
