// A combo window's whole history as the engine's record (round 52, the backlog-after-round-50 point 2 and the
// round-51-combo-queue report points 2 and 3): TimelineState.windowEvents, assembled per window into stretches by
// windowhistory.ts windowHistoryOf (BuffReplay.windowHistory), and the run's own context on BuffReplay.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, openerWords, queueContextOf, readLogFixture, windowHistoryOf, windowOpenings, operatorWindows } from "@efsim/logs";
import type { WindowEvent } from "@efsim/engine";

const data = loadGameData();
const fixture = (name: string) => readLogFixture(new URL(`../fixtures/${name}`, import.meta.url).pathname);
const ARCANE = "chr_0032_lizhiyan";

describe("windowHistoryOf: stretches from window events", () => {
  const ev = (e: Partial<WindowEvent> & Pick<WindowEvent, "frame" | "kind">): WindowEvent => ({ key: "a", ...e });
  it("a refresh joins the running stretch, a press ends it, the opening after it starts a new one", () => {
    const h = windowHistoryOf({
      frame: 1000,
      comboWindow: { a: { from: 300, until: 480, count: 1 } },
      windowEvents: [
        ev({ frame: 10, kind: "opened", until: 190, count: 1, by: "t" }),
        ev({ frame: 40, kind: "refreshed", until: 220, count: 1, by: "t", before: { from: 10, until: 190 } }),
        ev({ frame: 60, kind: "shut", ready: 70, before: { from: 40, until: 220 } }),
        ev({ frame: 80, kind: "used", skillId: "s", cast: 3, before: { from: 40, until: 220 } }),
        ev({ frame: 100, kind: "opened", until: 280, count: 1, by: "t" }),
        ev({ frame: 300, kind: "opened", until: 480, count: 1, by: "t", before: { from: 100, until: 290 } }),
      ],
    });
    expect(h.map((w) => [w.first.frame, w.refreshes.map((e) => e.frame), w.press?.frame, w.shut.length, w.end])).toEqual([
      [10, [40], 80, 1, { frame: 80, how: "used", from: 40 }],
      [100, [], undefined, 0, { frame: 290, how: "ran out", from: 100 }],
      [300, [], undefined, 0, { frame: 480, how: "ran out", from: 300 }],
    ]);
  });

  it("a used press, a buff's end and a revival's reset end their stretches; a forced window is its own", () => {
    const h = windowHistoryOf({
      frame: 1000,
      comboWindow: {},
      windowEvents: [
        ev({ frame: 10, kind: "opened", until: 190, count: 1 }),
        ev({ frame: 20, kind: "used", skillId: "s", cast: 1, before: { from: 10, until: 190 } }),
        ev({ frame: 30, kind: "opened", until: Infinity, count: 1, whileBuff: "b" }),
        ev({ frame: 50, kind: "closed", before: { from: 30, until: Infinity } }),
        ev({ frame: 60, kind: "forced", until: 61, count: 1, skillId: "s", cast: 2 }),
        ev({ frame: 60, kind: "used", skillId: "s", cast: 2, before: { from: 60, until: 61 } }),
        ev({ frame: 70, kind: "opened", until: 250, count: 1 }),
        ev({ frame: 90, kind: "reset", before: { from: 70, until: 250 } }),
      ],
    });
    expect(h.map((w) => `${w.first.kind} ${w.first.frame}: ${w.end.how} ${w.end.frame}`)).toEqual(["opened 10: used 20", "opened 30: closed 50", "forced 60: used 60", "opened 70: reset 90"]);
  });
});

describe("a replay's window history (3f78, Arcane)", () => {
  const fx = fixture("pending/zmdlogs-3f78ceb15bc3.json");
  const { replay } = logBuffReplay(data, fx);

  it("needs no trace: the first window opened at 0.93 s, refreshed at 1.33 s, used up by the press at 2.13 s", () => {
    const [first] = operatorWindows(replay.windowHistory, ARCANE);
    expect(first).toMatchObject({ key: ARCANE, first: { kind: "opened", frame: 28, by: "combo_window_2" }, press: { kind: "used", frame: 64 }, end: { how: "used", frame: 64, from: 40 } });
    expect(first?.refreshes.map((e) => e.frame)).toEqual([40]);

    expect(windowOpenings(first ? [first] : []).map((o) => `${o.how} ${o.frame} ${o.source}`)).toEqual(["opened 28 cryst infliction", "refreshed 40 natural infliction"]);
  });

  // Round 60 (the round-59-combo-windows report point 4): each kit opening names the battle event behind it.
  it("records the battle event that ran each openCombo, on the window and its events", () => {
    const team = new Set(fx.team.map((b) => b.operator));
    const opens = (replay.windowHistory ?? []).flatMap((w) => [w.first, ...w.refreshes, ...w.shut]).filter((e) => e.by !== undefined);
    expect(opens.length).toBeGreaterThan(0);
    for (const e of opens) expect(team.has(e.event?.operator ?? "")).toBe(true);
    const [first] = operatorWindows(replay.windowHistory, ARCANE);
    expect(first?.first.event).toMatchObject({ type: "status", kind: "inflicted", what: "cryst" });
    expect(openerWords(first?.first ?? {}, (o) => (o === ARCANE ? "Arcane" : "other"), "x")).toMatch(/^inflicted cryst by (Arcane|other)$/);
    expect(replay.stateAt(29)?.comboWindow[ARCANE]?.event).toEqual(first?.first.event);
  });

  it("exposes the run's own context: its kits and own windows are what queueContextOf rebuilds from the data", () => {
    const ctx = replay.context?.();
    const team = fx.team.map((b) => b.operator);
    const rebuilt = queueContextOf(data, team);
    expect(ctx).toBeDefined();
    for (const op of team) expect([...(ctx?.ownWindows.get(op) ?? [])].sort()).toEqual([...(rebuilt.ownWindows.get(op) ?? [])].sort());
    expect([...(ctx?.kits.keys() ?? [])].sort()).toEqual([...team].sort());
  });
});

// The window the log replay opens for a logged press that found it shut: a stretch of its own, gone with that press, so no
// state and no trace shows it. 1d91: Typhoeus at 28.70 s and 70.20 s.
describe("a forced window (1d91, Typhoeus)", () => {
  const TYPH = "chr_0034_typhoea";
  // The reading under which two of her presses find no window (round 99).
  const { replay } = logBuffReplay(data, fixture("pending/zmdlogs-1d9198480e75.json"), { trace: [`window:${TYPH}`], assume: { "typhoeus-combo-kept": "shut" } });
  it("is used up by its press, on its frame", () => {
    const forced = operatorWindows(replay.windowHistory, TYPH).filter((w) => w.first.kind === "forced");
    expect(forced.map((w) => [w.first.frame, w.end.how, w.end.frame])).toEqual([[861, "used", 861], [2106, "used", 2106]]);
    for (const { first } of forced) expect(replay.stateAt(first.frame)?.comboWindow[TYPH]).toBeUndefined();
  });
});
