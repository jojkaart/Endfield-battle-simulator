// Typhoeus's icon at her combo cooldown's end (kit assumption typhoeus-combo-kept, round 99): with 8 Signs then, her
// combo's window opens there for the ordinary 6 s, through the event `comboCooldownEnded` (once per cooldown, wherever
// its end is moved); every other operator's trigger inside a cooldown stays lost (combo-window-cooldown `shut`). A Sign
// here is a Nature burst's, applied by hand at a frame.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, apply, COMBO_WINDOW_FRAMES, createContext, earliestStart, init, nextChangeAfter, queueFrame, stateKey, windowsAhead, type TimelineContext, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { withCastBeforeLog } from "@efsim/logs";
import { runTriggers } from "../packages/engine/src/timeline/actions.ts";
import { cloneState, windowOf } from "./helpers/state.ts";

const data = loadGameData();
const example = (name: string) => readScenario(join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), `examples/${name}.scenario.json`));
const sc = example("typhoeus-arcane-liino-kay");
const T = "chr_0034_typhoea";
const ARCANE = "chr_0032_lizhiyan";
const SI = "chr_0036_jsspsi";
const COMBO = `${T}_combo_skill`;
const combos = [COMBO, `${T}_combo_skillfloating`];
const AT = 300, READY = 420;

type State = TimelineState;
const signsOf = (st: State): unknown => st.stacks[T]?.["signs"];
const withSigns = (st: State, signs: number): State => ({ ...st, stacks: { ...st.stacks, [T]: { ...st.stacks[T], signs } } });
/** Both forms of her combo ready at a frame, the cooldown running. */
const readyFrom = (st: State, ready: number): State => ({ ...st, comboCooling: { [T]: true }, readyAt: { ...st.readyAt, ...Object.fromEntries(combos.map((c) => [c, ready])) } });
const context = (reading?: string, team = sc.team): TimelineContext =>
  createContext(data, { ...sc, team, rotation: [], durationFrames: 60 * 30, recordWindows: true, options: { ...sc.options, teammateAttacks: false, assume: { ...sc.options.assume, ...(reading ? { "typhoeus-combo-kept": reading } : {}) } } });

/** Frame 300 with nobody casting, her Signs at `signs`, her combo cooling until `ready`. */
function setUp({ signs = 8, ready = READY, reading }: { signs?: number; ready?: number; reading?: string } = {}) {
  const ctx = context(reading);
  const at = cloneState(advance(ctx, init(ctx), AT));
  return { ctx, st: readyFrom(withSigns({ ...at, comboWindow: {}, acting: {} }, signs), ready) };
}
/** A Nature burst's application: a Sign for her. */
const burst = (ctx: TimelineContext, st: State): State =>
  runTriggers(ctx, st, [{ type: "status", frame: st.frame, operator: ARCANE, fromKind: "none", event: { kind: "burstApplied", frame: st.frame, operator: ARCANE, element: "natural" } }], null);
/** Her window as opened at a frame, its 6 s from there. */
const from = (f: number) => ({ from: f, until: f + COMBO_WINDOW_FRAMES });
/** The frames her window was opened or refreshed at. */
const openings = (st: State): number[] => (st.windowEvents ?? []).filter((e) => e.key === T && (e.kind === "opened" || e.kind === "refreshed" || e.kind === "replaced")).map((e) => e.frame);

describe("Typhoeus's icon at her combo cooldown's end (typhoeus-combo-kept)", () => {
  it("a Sign at 8 inside the cooldown: no window until its end, then the ordinary 6 s", () => {
    const { ctx, st } = setUp();
    const signed = burst(ctx, st);
    expect(windowOf(signed, T)).toBeUndefined();
    expect(earliestStart(ctx, signed, { operator: T, skill: COMBO })).toEqual({ frame: READY });
    expect(windowOf(advance(ctx, signed, READY - 1), T)).toBeUndefined();
    expect(windowOf(advance(ctx, signed, READY), T)).toMatchObject(from(READY));
    // Nobody presses it: after its 6 s her 8 Signs alone bring nothing.
    const late = advance(ctx, signed, READY + COMBO_WINDOW_FRAMES + 200);
    expect(signsOf(late)).toBe(8);
    expect(openings(late)).toEqual([READY]);
    expect(earliestStart(ctx, late, { operator: T, skill: COMBO })).toHaveProperty("error");
  });

  it("a stop between the Sign and the cooldown's end adds nothing to the window", () => {
    const { ctx, st } = setUp({ ready: 700 });
    const stopped = apply(ctx, burst(ctx, st), { operator: ARCANE, skill: `${ARCANE}_ultimate_skill`, at: AT + 10 });
    // Its stop is over by the cooldown's end, and it did hold the clocks.
    expect(stopped.slowdowns.length).toBeGreaterThan(0);
    expect(windowOf(advance(ctx, stopped, 700), T)).toMatchObject(from(700));
  });

  it("a cooldown moved either way takes the window with it", () => {
    const { ctx, st } = setUp({ ready: 700 });
    const signed = burst(ctx, st);
    for (const ready of [330, 900]) {
      const end = advance(ctx, readyFrom(signed, ready), 1000);
      expect(openings(end), `ready at ${ready}`).toEqual([ready]);
      expect(windowOf(end, T)).toMatchObject(from(ready));
    }
  });

  it("Si's ultimate cuts her cooldown: her icon comes up at the new end, and only there", () => {
    const si = example("si-laevatain-liino-gilberta").team.find((b) => b.operator === SI);
    if (!si) throw new Error("no Si in the example");
    const ctx = context(undefined, sc.team.map((b) => (b.operator === "chr_0040_sweetpie" ? si : b)));
    const start = withSigns(advance(ctx, init(ctx), AT), 8);
    const cast = apply(ctx, burst(ctx, start), { operator: T, skill: COMBO, at: AT });
    const full = withSigns(advance(ctx, cast, AT + 60), 8);
    const ready = (st: State): number => Math.ceil(st.readyAt[COMBO] ?? 0);
    const end = advance(ctx, apply(ctx, { ...full, energy: { ...full.energy, [SI]: 80 } }, { operator: SI, skill: `${SI}_ultimate_skill`, at: AT + 70 }), ready(cast) + 400);
    expect(ready(end)).toBeLessThan(ready(cast));
    expect(openings(end)).toEqual([AT, ready(end)]);
    // Without it, at the cooldown's own end.
    expect(openings(advance(ctx, full, ready(cast) + 400))).toEqual([AT, ready(cast)]);
  });

  it("her combo made before the log keeps its cooldown's end inside it (withCastBeforeLog)", () => {
    const ctx = context();
    const st = withCastBeforeLog(ctx, init(ctx), { operator: T, skillId: COMBO, start: -1000 });
    const ready = Math.ceil(st.readyAt[COMBO] ?? 0);
    expect(ready).toBeGreaterThan(0);
    expect(st.comboCooling?.[T]).toBe(true);
    expect(windowOf(advance(ctx, withSigns(advance(ctx, st, 60), 8), ready), T)).toMatchObject(from(ready));
    // Its cooldown over before the log: nothing left to end.
    expect(withCastBeforeLog(ctx, init(ctx), { operator: T, skillId: COMBO, start: -40000 }).comboCooling?.[T]).toBeUndefined();
  });

  it("a reset at the state's own frame: the event is due there, the driver looks at the next frame, the key tells it from a cooldown long over", () => {
    const { ctx, st } = setUp();
    const reset = readyFrom(st, AT);
    expect(nextChangeAfter(ctx, reset, AT, 2000)).toBe(AT + 1);
    expect(windowOf(advance(ctx, reset, AT), T)).toMatchObject(from(AT));
    expect(windowOf(advance(ctx, reset, AT + 1), T)).toMatchObject(from(AT));
    expect(stateKey(ctx, reset)).not.toBe(stateKey(ctx, { ...reset, comboCooling: {} }));
  });

  it("one event a cooldown, from the cast itself; none for the combo ready at the fight's start", () => {
    const ctx = context();
    const start = advance(ctx, init(ctx), AT);
    expect(start.comboCooling?.[T]).toBeUndefined();
    expect(openings(advance(ctx, withSigns(start, 8), AT + 200))).toEqual([]);
    const cast = apply(ctx, burst(ctx, withSigns(start, 8)), { operator: T, skill: COMBO, at: AT });
    expect(cast.comboCooling?.[T]).toBe(true);
    const ready = Math.ceil(cast.readyAt[COMBO] ?? 0);
    expect(ready).toBeGreaterThan(AT + 300);
    const filled = withSigns(advance(ctx, cast, AT + 100), 8);
    expect(openings(advance(ctx, filled, ready + 400))).toEqual([AT, ready]);
  });

  it("a Sign after the combo's action but before the combo takes them is gone with the others: no icon at the end (c77c 112.53 s)", () => {
    const ctx = context();
    const start = withSigns(advance(ctx, init(ctx), AT), 8);
    const cast = apply(ctx, burst(ctx, start), { operator: T, skill: COMBO, at: AT });
    // Her combo takes the Signs 35 frames in; her action is ended by hand before the Sign, so only the taking tells.
    const signed = burst(ctx, { ...advance(ctx, cast, AT + 30), acting: {} });
    expect(signsOf(signed)).toBe(8);
    const after = advance(ctx, signed, Math.ceil(cast.readyAt[COMBO] ?? 0) + 10);
    expect(signsOf(after)).toBeLessThan(8);
    expect(openings(after)).toEqual([AT]);
  });

  it("below 8 at the cooldown's end nothing opens; the 8th Sign then does, 6 s from itself", () => {
    const { ctx, st } = setUp({ signs: 7 });
    const end = advance(ctx, st, READY + 60);
    expect(windowOf(end, T)).toBeUndefined();
    expect(windowOf(burst(ctx, end), T)).toMatchObject(from(READY + 60));
  });

  it("her icon's place in the shared key's queue is the cooldown's end, not the Sign", () => {
    const { ctx, st } = setUp();
    const up = advance(ctx, burst(ctx, st), READY + 30);
    expect(queueFrame(ctx, up, T)).toBe(READY);
    const arcane = (f: number): State => ({ ...up, comboWindow: { ...up.comboWindow, [ARCANE]: { ...from(f), count: 1 } } });
    // Arcane's icon came after the Sign and before the cooldown's end: hers is the newer.
    expect(windowsAhead(ctx, arcane(READY - 30), T, COMBO, READY + 30)).toEqual([ARCANE]);
    expect(windowsAhead(ctx, arcane(READY + 10), T, COMBO, READY + 30)).toEqual([]);
  });

  it("`shut`: the Sign is lost, and no cooldown is watched", () => {
    const { ctx, st } = setUp({ reading: "shut" });
    expect(openings(advance(ctx, burst(ctx, { ...st, comboCooling: {} }), READY + 200))).toEqual([]);
    const cast = apply(ctx, burst(ctx, withSigns(advance(ctx, init(ctx), AT), 8)), { operator: T, skill: COMBO, at: AT });
    expect(cast.comboCooling).toBeUndefined();
  });

  it("a teammate's trigger inside its own cooldown stays lost (Arcane's Nature infliction)", () => {
    const { ctx, st } = setUp();
    const inflicted = (ready: number): State => {
      const cooling = { ...st, readyAt: { ...st.readyAt, [`${ARCANE}_combo_skill`]: ready } };
      return advance(ctx, runTriggers(ctx, cooling, [{ type: "status", frame: AT, operator: T, fromKind: "battle", event: { kind: "inflicted", frame: AT, operator: T, element: "natural", stacks: 1 } }], null), READY + 1);
    };
    expect(inflicted(0).comboWindow[ARCANE]).toBeDefined();
    expect(inflicted(READY).comboWindow[ARCANE]).toBeUndefined();
  });
});
