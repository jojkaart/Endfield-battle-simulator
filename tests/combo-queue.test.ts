// The shared combo key's order (engine assumption combo-queue; round 51, the owner 2026-12-05: "you trigger them by
// pressing the single shared combo key. You can only trigger them in the order they became available"): timing.ts
// windowsAhead and gatesFrom's wait, on two operators' windows set by hand.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, createContext, earliestStart, init, queueFrame, windowsAhead, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sc = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json"));
const SI = "chr_0036_jsspsi";
const ARCANE = "chr_0032_lizhiyan";
const combo = (op: string) => `${op}_combo_skill`;

/**
 * The fight at frame 300, Si's window open from 200 (or `siFrom`) and Arcane's from 240 (each 6 s), both combos ready.
 * The team's order: Estella, Si, Akekuri, Arcane.
 */
function setUp(reading?: string, opts: { siFrom?: number; comboPriority?: string[] } = {}) {
  const ctx = createContext(data, {
    ...sc,
    rotation: [],
    durationFrames: 30 * 60,
    ...(opts.comboPriority ? { comboPriority: opts.comboPriority } : {}),
    options: { ...sc.options, assume: { ...sc.options?.assume, ...(reading ? { "combo-queue": reading } : {}) } },
  });
  const at = advance(ctx, init(ctx), 300);
  const siFrom = opts.siFrom ?? 200;
  const st: TimelineState = { ...at, comboWindow: { ...at.comboWindow, [SI]: { from: siFrom, until: siFrom + 180, count: 1 }, [ARCANE]: { from: 240, until: 420, count: 1 } } };
  return { ctx, st };
}

describe("the shared combo key's order (combo-queue)", () => {
  // Round 55 (in-game test 126, the owner 2026-12-06): one press fires the oldest icon up; icons that came up together
  // go by team order, or by the game's combo priority setting (TimelineScenario.comboPriority).
  it("`queue` is the default: the older window goes first, the newer waits", () => {
    const { ctx, st } = setUp();
    expect(windowsAhead(ctx, st, ARCANE, combo(ARCANE), 300)).toEqual([SI]);
    expect(windowsAhead(ctx, st, SI, combo(SI), 300)).toEqual([]);
    expect(earliestStart(ctx, st, { operator: ARCANE, skill: combo(ARCANE) })).toEqual({ frame: 381 });
  });

  it("`queue`: behind a window that lasts with a buff, the newer waits for the buff's end (round 89: it had waited for good)", () => {
    const { ctx, st } = setUp();
    const lasts = { ...st, comboWindow: { ...st.comboWindow, [SI]: { from: 200, until: Infinity, count: 1, whileBuff: "test_ready" } }, buffs: [...st.buffs, { id: "test_ready", owner: SI, target: "self" as const, appliedAt: 200, expiresAt: 350, modifiers: [] }] };
    expect(windowsAhead(ctx, lasts, ARCANE, combo(ARCANE), 300)).toEqual([SI]);
    expect(earliestStart(ctx, lasts, { operator: ARCANE, skill: combo(ARCANE) })).toEqual({ frame: 350 });
  });

  it("`queue`: icons up from the same frame go by team order (Si, slot 2, before Arcane, slot 4)", () => {
    const { ctx, st } = setUp("queue", { siFrom: 240 });
    expect(windowsAhead(ctx, st, ARCANE, combo(ARCANE), 300)).toEqual([SI]);
    expect(windowsAhead(ctx, st, SI, combo(SI), 300)).toEqual([]);
    expect(earliestStart(ctx, st, { operator: SI, skill: combo(SI) })).toEqual({ frame: 300 });
    // Unpressed, Si's window runs out with Arcane's (both until 420): Arcane's closes behind it.
    expect(earliestStart(ctx, st, { operator: ARCANE, skill: combo(ARCANE) })).toHaveProperty("error");
  });

  it("`queue`: the scenario's combo priority replaces team order for a tie, not the oldest-first order", () => {
    const tie = setUp("queue", { siFrom: 240, comboPriority: [ARCANE] });
    expect(windowsAhead(tie.ctx, tie.st, SI, combo(SI), 300)).toEqual([ARCANE]);
    expect(windowsAhead(tie.ctx, tie.st, ARCANE, combo(ARCANE), 300)).toEqual([]);
    const older = setUp("queue", { comboPriority: [ARCANE] });
    expect(windowsAhead(older.ctx, older.st, ARCANE, combo(ARCANE), 300)).toEqual([SI]);
  });

  it("a combo priority naming an operator outside the team is refused", () => {
    expect(() => setUp("queue", { comboPriority: ["chr_9999_nobody"] })).toThrow(/combo priority: chr_9999_nobody isn't in the team/);
    expect(() => setUp("queue", { comboPriority: [SI, SI] })).toThrow(/appears twice/);
  });

  it("`free` and `stack` read no tie order", () => {
    for (const reading of ["free", "stack"]) {
      const { ctx, st } = setUp(reading, { siFrom: 240 });
      expect(windowsAhead(ctx, st, ARCANE, combo(ARCANE), 300)).toEqual([]);
      expect(windowsAhead(ctx, st, SI, combo(SI), 300)).toEqual([]);
    }
  });

  it("each window's place is its latest opening, or its combo's cooldown's end if later", () => {
    const { ctx, st } = setUp();
    expect(queueFrame(ctx, st, SI)).toBe(200);
    expect(queueFrame(ctx, { ...st, readyAt: { ...st.readyAt, [combo(SI)]: 260 } }, SI)).toBe(260);
  });

  it("`queue`: the later window waits until the earlier one runs out; the earlier one starts at once", () => {
    const { ctx, st } = setUp("queue");
    expect(windowsAhead(ctx, st, ARCANE, combo(ARCANE), 300)).toEqual([SI]);
    expect(earliestStart(ctx, st, { operator: SI, skill: combo(SI) })).toEqual({ frame: 300 });
    expect(earliestStart(ctx, st, { operator: ARCANE, skill: combo(ARCANE) })).toEqual({ frame: 381 });
    // Si's combo on cooldown past Arcane's opening: Arcane's icon came first.
    const cooling = { ...st, readyAt: { ...st.readyAt, [combo(SI)]: 290 } };
    expect(windowsAhead(ctx, cooling, ARCANE, combo(ARCANE), 300)).toEqual([]);
  });

  it("`stack`: the newer window goes first, the older one waits and closes behind it", () => {
    const { ctx, st } = setUp("stack");
    expect(windowsAhead(ctx, st, SI, combo(SI), 300)).toEqual([ARCANE]);
    expect(earliestStart(ctx, st, { operator: ARCANE, skill: combo(ARCANE) })).toEqual({ frame: 300 });
    expect(earliestStart(ctx, st, { operator: SI, skill: combo(SI) })).toHaveProperty("error");
  });

  it("`free`: either combo at once", () => {
    const { ctx, st } = setUp("free");
    expect(earliestStart(ctx, st, { operator: SI, skill: combo(SI) })).toEqual({ frame: 300 });
    expect(earliestStart(ctx, st, { operator: ARCANE, skill: combo(ARCANE) })).toEqual({ frame: 300 });
  });
});
