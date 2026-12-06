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

/** The fight at frame 300, Si's window open from 200 and Arcane's from 240 (each 6 s), both combos ready. */
function setUp(reading?: string) {
  const ctx = createContext(data, { ...sc, rotation: [], durationFrames: 30 * 60, options: { ...sc.options, assume: { ...sc.options?.assume, ...(reading ? { "combo-queue": reading } : {}) } } });
  const at = advance(ctx, init(ctx), 300);
  const st: TimelineState = { ...at, comboWindow: { ...at.comboWindow, [SI]: { from: 200, until: 380, count: 1 }, [ARCANE]: { from: 240, until: 420, count: 1 } } };
  return { ctx, st };
}

describe("the shared combo key's order (combo-queue)", () => {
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
