// `zmdlogs gates` and measure's time gates (round 43, cast lengths and time gates): packages/logs gatesview.ts. Round 65
// (the suites' time, 60 s in premerge): the f879, 4e36, 79cc and 4e5e cases are tests/gates-view-locks.test.ts.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { startsNow } from "@efsim/engine";
import { cooldownStretches, earliestClass, earliestRows, earliestView, gateRows, gateSummary, gatesView, logBuffReplay, loggedOnHits, loggedStatusEvent, operatorWindows, pressOpeners, readLogFixture, windowsInCooldownView, windowStretches, type GateRow, type LogHit } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
/** The reading under which two presses of 1d91's Typhoeus find no window (round 99). */
const SIGNS_LOST = { "typhoeus-combo-kept": "shut" };

const row = (over: Partial<GateRow>): GateRow => ({ log: "aaaa", operator: "chr_0016_laevat", kind: "basic", skillId: "chr_0016_laevat_attack2", frame: 300, ...over });

describe("time gates", () => {
  it("summarises a fight's rows as counts: locks by kind, cooldowns, combo windows (measure's describing extra)", () => {
    const rows = [
      row({ lock: { frame: 310, slack: -10, words: "w" } }),
      row({ lock: { frame: 299, slack: 1, words: "w" } }),
      row({ lock: { frame: 301, slack: -1, words: "w" } }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", lock: { frame: 290, slack: 10, words: "w" }, cooldown: { ready: 320, slack: -20 }, window: false }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", cooldown: { ready: 200, slack: 100 }, window: true }),
    ];
    expect(gateSummary(rows)).toEqual({ lock: { basic: { n: 3, early: 1 }, combo: { n: 1, early: 0 } }, cooldown: { n: 2, early: 1 }, windowShut: { n: 2, shut: 1 }, older: { n: 0, pressed: 0, "slow-down": 0, cooldown: 0, other: 0, unknown: 0 } });
    // Round 60 (the round-59-combo-windows report point 1): the presses with an older icon up by the least explained one.
    const older = [
      row({ kind: "combo", window: true, icons: { older: ["a", "b"], newer: [], why: ["slow-down", "other"] } }),
      row({ kind: "combo", window: true, icons: { older: ["a"], newer: [], why: ["pressed"] } }),
      row({ kind: "combo", window: true, icons: { older: ["a"], newer: [] } }),
      row({ kind: "combo", window: true, icons: { older: [], newer: ["a"] } }),
    ];
    expect(gateSummary(older).older).toEqual({ n: 3, pressed: 1, "slow-down": 0, cooldown: 0, other: 1, unknown: 1 });
  });

  it("prints per operator the lock pairs by smallest slack, the cooldowns and the combo windows, then the early presses", () => {
    const rows = [
      row({ prev: { skillId: "chr_0016_laevat_attack1", kind: "basic", frame: 280 }, lock: { frame: 310, slack: -10, words: "w" }, chainFrom: 310 }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 400, cooldown: { ready: 420, slack: -20 }, window: false }),
    ];
    const text = gatesView(data, [{ rows, windows: [{ log: "aaaa", operator: "chr_0016_laevat", from: 10, until: 40, source: "fire infliction", used: false }] }]);
    expect(text).toContain("Laevatain: 2 cast(s), 1 with a lock, 1 early");
    expect(text).toContain("  lock attack1 → attack2: 1, 1 early; smallest -0.33");
    expect(text).toContain("  cooldown combo_skill: 1, 1 early; smallest -0.67");
    expect(text).toContain("  combo: 1 press(es), 1 with the window shut (aaaa 13.33); windows 1 (stretches; 1 openings and refreshes), used 0: fire infliction 0/1");
    expect(text).toContain("  aaaa 10.00 Laevatain attack2: lock -0.33 after attack1 at 9.33 (its chain window from 10.33)");
  });

  // Round 48 (the round-47-combo-windows report point 4): openings and refreshes with no press between are one window
  // (a stretch); a press starts the next; a window of the operator's own skills (GateWindow.key) is its own series.
  // Point 3: a skill that needs no window is judged at print time, so a row kept before that judgement reads right.
  it("counts windows per stretch between presses, and judges a skill needing no window at print time", () => {
    const op = "chr_0016_laevat";
    const w = (from: number, until: number, source: string, key?: string) => ({ log: "aaaa", operator: op, from, until, source, used: false, ...(key ? { key } : {}) });
    const rows = [row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 120, window: true })];
    const log = { rows, windows: [w(10, 100, "fire infliction"), w(50, 150, "heat infliction"), w(130, 300, "fire infliction"), w(400, 500, "fire infliction"), w(60, 90, "trigger x", `${op}>s`)] };
    expect(windowStretches(log).map((x) => [x.from, x.until, x.windows, x.used, x.source, x.key])).toEqual([
      [10, 150, 2, true, "fire infliction", op],
      [60, 90, 1, false, "trigger x", `${op}>s`],
      [130, 300, 1, false, "fire infliction", op],
      [400, 500, 1, false, "fire infliction", op],
    ]);
    const camille = "chr_0033_camille";
    const kept = [row({ operator: camille, kind: "combo", skillId: "chr_0033_camille_combo_skill_2", window: false }), row({ operator: camille, kind: "combo", skillId: "chr_0033_camille_combo_skill", window: true })];
    expect(gatesView(data, [{ rows: kept, windows: [] }])).toContain("  combo: 1 press(es), 0 with the window shut");
  });

  // Round 47 (open-problems "Time gates" item 6): a window whose event has no element source is named by the kit
  // trigger whose openCombo opened it (replayrecord.ts WindowTrace.fired; gatesview.ts windowOpener), not "?".
  it("names a combo window's opener by its kit trigger where the event has no source (4d60's Liino)", () => {
    const { windows } = gateRows(data, "4d60", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json")), { windows: true });
    const liino = windows.filter((w) => w.operator === "chr_0035_liino");
    expect(liino.filter((w) => w.source === "?")).toEqual([]);
    expect(new Set(liino.filter((w) => w.source !== "forced").map((w) => w.trigger))).toEqual(new Set(["combo_on_reaction", "combo_on_consumed"]));
    expect(liino.find((w) => w.trigger === "combo_on_consumed")?.source).toBe("trigger combo_on_consumed");
  });

  // Round 58 (the round-57-combo-windows report point 1): each opening keeps the ready frame of its window's combos
  // just before it (GateWindow.ready) and its stretch's press (`pressed`), so `gates --windows-in-cooldown` reads from
  // kept answers which presses combo-window-cooldown `shut` finds shut. 4d60's Arcane: the stretch from 85.33 s,
  // refreshed at 96.17 s, 1.87 s before her combo was ready at 98.03 s, pressed at 97.00 s (round 59: her 80.13 s combo's
  // cooldown runs from 0.10 s before its placed start, combo-press-in-stop; 98.13 s before).
  it("keeps each opening's ready frame and its stretch's press: 4d60's Arcane window opened inside her cooldown", () => {
    const log = gateRows(data, "4d60", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json")), { windows: true, assume: { "combo-window-cooldown": "trigger" } });
    const sec = (f: number | undefined) => (f === undefined ? undefined : Math.round((f / 30) * 100) / 100);
    const arcane = cooldownStretches(log).stretches.filter((x) => x.operator === "chr_0032_lizhiyan");
    const pressed = arcane.filter((x) => x.pressed !== undefined);
    expect(pressed.map((x) => [sec(x.from), sec(x.last), sec(x.ready), sec(x.pressed)])).toEqual([[85.33, 96.17, 98.03, 97]]);
    const text = windowsInCooldownView(data, [log], { operator: ["chr_0032_lizhiyan"] });
    expect(text).toContain("4d60 85.33: opened 96.17 (first 85.33) by pulse infliction (event: inflicted pulse by Zhuang Fangyi), ready 98.03 (1.87 s later), pressed 97.00 (-1.03 s against the ready frame)");
    // The per-operator stretches by their opening's battle event (the backlog-after-round-60 point 4).
    expect(gatesView(data, [log], { operator: ["chr_0032_lizhiyan"] })).toMatch(/^ {2}windows by opening event \(used\/stretches\): .*inflicted pulse by Zhuang Fangyi \d+\/\d+/m);
    // Every opening of a used stretch carries its press, the same frame.
    for (const w of log.windows) expect(w.used).toBe(w.pressed !== undefined);
  });

  it("counts a stretch as `shut`'s only where every opening up to its press came inside the cooldown", () => {
    const op = "chr_0016_laevat";
    const w = (stretch: number, from: number, ready: number | undefined, pressed?: number, source = "fire infliction") => ({ log: "aaaa", operator: op, from, until: from + 100, source, used: pressed !== undefined, stretch, ...(ready !== undefined ? { ready } : {}), ...(pressed !== undefined ? { pressed } : {}) });
    const log = {
      rows: [],
      windows: [
        // Inside, pressed before the ready frame; its refresh after the press doesn't count.
        w(100, 100, 200, 150), w(100, 160, 200, 150),
        // A refresh at the ready frame before the press: `shut` keeps it open.
        w(300, 300, 350, 380), w(300, 350, 350, 380),
        // Opened after the ready frame: not a cooldown stretch.
        w(500, 500, 400),
        // Inside, never pressed.
        w(700, 700, 760),
        // The log replay's window for a press that found it shut, and a record kept before round 58.
        w(900, 900, 950, 905, "forced"), w(1100, 1100, undefined, 1110),
        // An opening the log replay made ahead of its press (GateWindow.kind, round 71) is left out of its stretch: the
        // one at 1300 opened after the ready frame, and a stretch of one alone is none.
        w(1300, 1300, 1200, 1330), { ...w(1300, 1320, 1400, 1330), kind: "ahead" as const }, { ...w(1500, 1500, 1600, 1510), kind: "ahead" as const },
      ],
    };
    const { stretches, after, unread } = cooldownStretches(log);
    expect(stretches.map((x) => [x.from, x.last, x.ready, x.pressed])).toEqual([
      [100, 100, 200, 150],
      [700, 700, 760, undefined],
    ]);
    expect([after, unread]).toEqual([1, 1]);
    expect(windowsInCooldownView(data, [log])).toContain("All operators: 2 stretch(es), 1 pressed (1 before the ready frame), 1 never pressed");
  });

  // Round 54 (the backlog-after-round-52 point 2): the stretches are the window history's (BuffReplay.windowHistory),
  // one account with `replay --windows`, where window traces' un-held ends split some; a shut press's forced window is
  // named so. 1d91's Typhoeus: seven stretches, the two forced ones at 28.70 s and 70.20 s.
  it("takes its stretches from the window history, a forced window named so (1d91's Typhoeus)", () => {
    const T = "chr_0034_typhoea";
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-1d9198480e75.json"));
    const { replay } = logBuffReplay(data, fx, { assume: SIGNS_LOST });
    const log = gateRows(data, "1d91", fx, { windows: true, replay });
    const runs = windowStretches(log).filter((w) => w.operator === T);
    const history = operatorWindows(replay.windowHistory, T);
    expect(runs.map((w) => [w.from, w.windows])).toEqual(history.map((w) => [w.first.frame, 1 + w.refreshes.length]));
    expect(runs.filter((w) => w.source === "forced").map((w) => [w.from, w.used])).toEqual([
      [861, true],
      [2106, true],
    ]);
    // A record kept before round 54 (no `stretch`) is still judged from its windows and the presses.
    const kept = { rows: log.rows, windows: log.windows.map(({ stretch: _s, ...w }) => w) };
    expect(windowStretches(kept).length).toBeGreaterThan(0);
  });
});

describe("time gates: the combo icons up at a press (combo-queue)", () => {
  it("prints the order line: presses with an older icon up and with a newer one", () => {
    const rows = [
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 400, window: true, icons: { older: ["chr_0032_lizhiyan"], newer: [] } }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 900, window: true }),
    ];
    const text = gatesView(data, [{ rows, windows: [] }], { operator: ["chr_0016_laevat"] });
    expect(text).toContain("order: 1 press(es) with another operator's icon up; 1 with an older one up (out of order oldest-first: combo-queue `queue`) (aaaa 13.33 before Arcane); 0 with a newer one up (out of order newest-first: `stack`)");
  });

  // Round 68 (the round-67-world-hold report point 3): an operator with two combo skills read per skill.
  it("splits the presses with their window open by pressing skill (--by skill), each with an older icon up by its class", () => {
    const rows = [
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 400, window: true, icons: { older: ["chr_0032_lizhiyan"], newer: [], why: ["cooldown"] } }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 500, window: true, icons: { older: ["chr_0032_lizhiyan", "chr_0035_liino"], newer: [], why: ["slow-down", "other"] } }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill_b", frame: 900, window: true }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill_b", frame: 950, window: false, icons: { older: ["chr_0032_lizhiyan"], newer: [] } }),
    ];
    const text = gatesView(data, [{ rows, windows: [] }], { operator: ["chr_0016_laevat"], bySkill: true });
    expect(text).toContain("  order by skill: combo_skill: 2 press(es), 2 with an older icon up (cooldown 1, other 1)\n  order by skill: combo_skill_b: 1 press(es), 0 with an older icon up");
    expect(gatesView(data, [{ rows, windows: [] }], { operator: ["chr_0016_laevat"] })).not.toContain("order by skill");
  });
});

describe("gates --openers (round 52, the round-50-signs report point 2)", () => {
  it("lists, per shut press, the window history and the openCombo triggers' refusals in the span before it: 1d91's Typhoeus", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-1d9198480e75.json"));
    const lines = pressOpeners(data, "1d91", fx, ["chr_0034_typhoea"], { assume: SIGNS_LOST });
    expect(lines).toContain("  1d91 70.20 Typhoeus combo_skill: window shut; in the 6.00 s before (its openCombo triggers talent_sign, talent_sign_own, talent_sign_team, sign_window, cooldown_end):");

    expect(lines.some((l) => l.includes("no candidate"))).toBe(true);
    // Round 54 (the backlog-after-round-52 point 3): the log's side per openCombo trigger, here none on either side.
    expect(lines).toContain("      log: trigger sign_window (inflictionConsumed): none in the log");
    expect(lines.filter((l) => l.startsWith("      log: trigger talent_sign (burst)"))).toEqual(["      log: trigger talent_sign (burst): none in the log", "      log: trigger talent_sign (burst): none in the log"]);
    // Further back: the press before, and the Sign its cooldown kept out.
    expect(pressOpeners(data, "1d91", fx, ["chr_0034_typhoea"], { seconds: 20, assume: SIGNS_LOST })).toContain("      window: an event at 50.60 kept shut by the cooldown (ready at 69.30; trigger talent_sign_team, event: burstApplied natural by Arcane)");
  });
});

// Round 54 (the backlog-after-round-52 point 3): a logged key read back into its status event, and a trigger's `on` as a
// test of those events (null: the log keys no such event).
describe("the log's side of a trigger's event (loggedevents.ts)", () => {
  const hit = (t: number, event: string) => ({ t, event, operator: "chr_0032_lizhiyan" }) as unknown as LogHit;
  it("reads a burst, a reaction with and without its consumed infliction, a physical status and a shatter", () => {
    expect(loggedStatusEvent("buff_common_natural_natural_triggered")).toEqual({ kind: "burst", element: "natural" });
    expect(loggedStatusEvent("buff_common_fire_natural_triggered")).toEqual({ kind: "reaction", element: "fire", consumed: "natural" });
    expect(loggedStatusEvent("buff_common_pulse_triggered")).toEqual({ kind: "reaction", element: "pulse" });
    expect(loggedStatusEvent("buff_physical_do_crushed")).toEqual({ kind: "physical", status: "crush" });
    expect(loggedStatusEvent("buff_common_cryst_triggered_physical_break")).toEqual({ kind: "shatter" });
    expect(loggedStatusEvent("chr_0032_lizhiyan_attack1")).toBeNull();
    expect(loggedStatusEvent("buff_common_burning_status")).toBeNull();
  });
  it("matches a trigger's filters, and has no test for an event the log never keys", () => {
    const fx = { hits: [hit(1000, "buff_common_natural_natural_triggered"), hit(2000, "buff_common_fire_natural_triggered"), hit(3000, "buff_common_cryst_triggered"), hit(4000, "buff_physical_airborne")] };
    const at = (on: Parameters<typeof loggedOnHits>[1], from = 0, to = 10000) => loggedOnHits(fx, on, from, to)?.map((h) => h.t) ?? null;
    expect(at({ event: "burst", elements: ["natural"] })).toEqual([1000]);
    expect(at({ event: "burst", elements: ["fire"] })).toEqual([]);
    expect(at({ event: "reaction", statuses: ["combustion"] })).toEqual([2000]);
    expect(at({ event: "reaction" })).toEqual([2000, 3000]);
    expect(at({ event: "inflictionConsumed", elements: ["natural"] })).toEqual([2000]);
    expect(at({ event: "inflictionApplied", reactions: true, elements: ["cryst"] })).toEqual([3000]);
    expect(at({ event: "inflictionApplied", elements: ["cryst"], minStacks: 2 })).toBeNull();
    expect(at({ event: "physicalStatus", statuses: ["lift"] })).toEqual([4000]);
    expect(at({ event: "vulnerable" })).toBeNull();
    expect(at({ event: "statusConsumed" })).toBeNull();
    expect(at({ event: "reaction" }, 2500, 3000)).toEqual([]);
  });
});

// Round 72 (the round-71-player-model report point 3): `zmdlogs gates --earliest`, round 71's calibration probe's walk
// back (scripts/probes/player/reaction-delays.ts) made a view.
describe("earliest starts", () => {
  it("classes a press by the gate that held it last, as the player model's cue classes", () => {
    const at = (kind: "battle" | "combo" | "ultimate" | "finisher", gates: string[]) => earliestClass({ kind, gates });
    expect(at("combo", ["window"])).toBe("icon");
    expect(at("combo", ["cooldown", "sp"])).toBe("icon");
    expect(at("ultimate", ["energy"])).toBe("ultimate");
    expect(at("battle", ["sp", "lock"])).toBe("gauge");
    expect(at("finisher", ["stagger"])).toBe("stagger");
    expect(at("battle", ["available"])).toBe("condition");
    expect(at("battle", ["lock"])).toBe("lock");
    expect(at("combo", ["forced"])).toBe("forced");
  });

  it("finds each press's run of frames startsNow allowed, its first frame the earliest (4d60)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json"));
    const { replay } = logBuffReplay(data, fx);
    const ctx = replay.context?.();
    if (!ctx) throw new Error("the replay has its context");
    const rows = earliestRows(data, "4d60", fx, { replay });
    expect(rows.length).toBeGreaterThan(10);
    const can = (operator: string, skill: string, f: number) => {
      const st = replay.stateAt(f);
      return st ? startsNow(ctx, st, { operator, skill }) : false;
    };
    const plain = rows.filter((r) => !r.censored && !r.gates.includes("forced") && !r.gates.includes("start"));
    expect(plain.length).toBeGreaterThan(5);
    for (const r of plain.slice(0, 8)) {
      const from = r.frame - r.delay;
      expect(can(r.operator, r.skillId, from), `${r.skillId} at ${from}`).toBe(true);
      expect(can(r.operator, r.skillId, from - 1), `${r.skillId} at ${from - 1}`).toBe(false);
    }
    const view = earliestView(data, rows, { list: 3 });
    expect(view).toContain("Earliest starts over 1 log(s)");
    expect(view).toContain("Presses by delay (the first 3):");
  });
});
