// A combo's window and cooldown as the replay's own record (round 24, the combo-windows report point 1 and the
// combo-openers report point 2): `zmdlogs replay --windows <operator>` (ReplayOptions.trace `window:<operator>`,
// replayrecord.ts WindowTrace, windowsview.ts windowLines) and the COOLDOWN record (replayrun.ts cooldownEarly,
// MadeCast.early).
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { logBuffReplay, pressLogged, readLogFixture, windowLines, windowPresses, windowPressesJson } from "@efsim/logs";

const data = loadGameData();
const fixture = (name: string) => readLogFixture(new URL(`../fixtures/${name}`, import.meta.url).pathname);
const ARCANE = "chr_0032_lizhiyan";

describe("an operator's combo windows and cooldowns in the replay", () => {
  const fx = fixture("pending/zmdlogs-3f78ceb15bc3.json");
  const { replay } = logBuffReplay(data, fx, undefined, { trace: [`window:${ARCANE}`] });
  const lines = windowLines(data, replay, ARCANE, [`${ARCANE}_combo_skill`]).map((l) => l.text);

  it("3f78's first Arcane combo: the window a Cryst infliction opened, refreshed, used by the press at 2.13 s, the cooldown it set", () => {
    expect(lines.slice(0, 5)).toEqual([
      // Its battle event too (the backlog-after-round-60 point 4: WindowEvent.event in words, by whom).
      expect.stringMatching(/^WINDOW Arcane: opened at 0\.93 s \(count 1, cryst infliction, until 6\.93 s\), by cryst infliction.*; event: inflicted cryst by Si$/),
      expect.stringMatching(/^WINDOW Arcane: refreshed \(the one from 0\.93 s still open\) at 1\.33 s/),
      "WINDOW combo_skill ready at 20.13 s: its cast at 2.13 s set its cooldown (18.00 s)",
      "WINDOW Arcane: the window from 1.33 s used by combo_skill made at 2.13 s",
      // Round 35 (the round-37-stage report point 4): the opening's distance from the press and its event (under
      // `window-reaction` `press`, the default from round 38, a reaction's window source is the element it applied).
      "WINDOW combo_skill pressed at 2.13 s: its window open, count 1; opened 24 frames before the press by natural infliction (a corrosion reaction there consumed cryst infliction, its own element natural) (event: reaction corrosion by self)",
    ]);
  });

  it("names the element a reaction consumed where a reaction opened the press's window (e30b 11.40 s: a Corrosion, 5 frames before)", () => {
    const e30b = fixture("pending/zmdlogs-e30ba5d3b63a.json");
    const r = logBuffReplay(data, e30b, undefined, { trace: [`window:${ARCANE}`] }).replay;
    const text = windowLines(data, r, ARCANE, [`${ARCANE}_combo_skill`]).map((l) => l.text);
    expect(text).toContain("WINDOW combo_skill pressed at 11.40 s: its window open, count 1; opened 5 frames before the press by natural infliction (a corrosion reaction there consumed cryst infliction, its own element natural) (event: reaction corrosion by self)");
  });

  it("3f78's Arcane combo at 19.30 s: the 19.17 s event the cooldown kept out and the press inside a shut window, 0.83 s early (a live lead: fails when it is fixed)", () => {
    // docs/open-problems.md "Combo windows" (3f78 19.30 s): the cooldown's 0.83 s is the lead. When a fix moves this
    // cast, take another early one from `zmdlogs decisions --all` (COOLDOWN lines) or
    // scripts/probes/placement/combo-cooldowns.ts.
    expect(lines).toContain("WINDOW Arcane: an event at 19.17 s (natural infliction) kept shut by the cooldown (combo_skill ready at 20.13 s); event: inflicted natural by Gilberta");
    expect(lines).toContainEqual(expect.stringMatching(/^WINDOW combo_skill pressed at 19\.30 s: its window shut at the press .*; 0\.83 s before its cooldown \(COOLDOWN\)$/));
    const early = replay.made.filter((m) => m.early && m.cast.kind === "combo" && Math.abs(m.cast.start - 19300) < 300);
    expect(early.map((m) => [m.cast.operator, m.early ? m.early.readyAt - m.frame : null, m.early?.last])).toEqual([[ARCANE, 25, { frame: 64, cooldownFrames: 540, readyAfter: 604 }]]);
  });


  // Round 36 of the friction rounds (the round-38-window-element report point 1): each press as a record
  // (`replay --windows <op> --json`, `--all`), and its logged press (LoggedCast.pressedAt, point 2 of that report).
  it("gives each press as a record: 3f78's 2.13 s press, its window refreshed 24 frames before by a Corrosion that consumed Cryst", () => {
    const presses = windowPresses(replay, fx, ARCANE);
    const first = presses.find((p) => p.pressFrame === 64);
    expect(first).toMatchObject({ operator: ARCANE, skillId: `${ARCANE}_combo_skill`, window: 1, windowFrom: 40, opened: "refreshed", sourceKind: "reaction", source: "natural infliction", framesSinceSource: 24, openerEvent: { type: "status", kind: "reaction", operator: ARCANE }, consumedSource: "cryst infliction" });
    expect(first?.loggedPress).toBeTypeOf("number");
    expect(Math.abs(first?.placedFromPress ?? Infinity)).toBeLessThanOrEqual(1500);
    expect(presses.find((p) => Math.abs(p.pressFrame - 579) <= 1)?.earlyFrames).toBe(25);
    const json = windowPressesJson(data, [{ short: "3f78", fx }], ARCANE).split("\n").map((l) => JSON.parse(l) as { log: string; pressFrame: number });
    expect(json.length).toBe(presses.length);
    expect(json[0]?.log).toBe("3f78");
  });

  // Round 150 (the round-146-three-replays-for-one-question report point 2): two later Staggers of the fight the
  // replay's own bar reaches, and they light her icon.
  it("458b's Akekuri combo at 87.47 s without an icon: the Stagger at 85.67 s is set from the log, which her trigger doesn't hear", () => {
    const [akekuri, si] = [operatorId(data, "Akekuri"), operatorId(data, "Si")];
    const r = logBuffReplay(data, fixture("pending/zmdlogs-458b03609665.json")).replay;
    const [first, ...others] = r.staggerHolds;
    expect(first).toEqual({ frame: 2570, engineUntil: null });
    expect(others.filter((h) => h.engineUntil === null)).toEqual([]);
    const text = (operator: string) => windowLines(data, r, operator, [`${operator}_combo_skill`]).map((l) => l.text).filter((l) => l.includes("Stagger"));
    expect(text(akekuri)).toEqual(["WINDOW Akekuri: the log's Stagger begins at 85.67 s with the replay's own bar not yet empty: set from the log's hits, it is no event, so trigger combo_window_staggered doesn't hear it"]);
    expect(text(si)).toEqual([]);
  });

  // Round 30 (the round-31 Arcane report point 3): with the log, a press line names the logged press, how far the cast
  // was placed from it, the window's last opening against it and the logged hits at its ms.
  it("a press line's logged side: the logged press, the placed cast, the opening and the hits at its ms", () => {
    const withLog = windowLines(data, replay, ARCANE, [`${ARCANE}_combo_skill`], {}, (m, openers) => pressLogged(data, fx, ARCANE, m, openers)).map((l) => l.text);
    const first = withLog.find((l) => l.startsWith("WINDOW combo_skill pressed at 2.13 s"));
    expect(first).toMatch(/; logged press \d+\.\d\d s, the cast placed [+−]\d+\.\d\d s from it; the window's last opening at 1\.33 s \(natural infliction\), [+−]\d+\.\d\d s from the logged press/);
    const ev = { t: 1000, operator: ARCANE, skill: `${ARCANE}_combo_skill` };
    const words = pressLogged(data, { provenance: fx.provenance, casts: [ev], hits: [{ t: 1000, operator: ARCANE, event: "x_hit" } as never, { t: 1040, operator: ARCANE, event: "y_hit" } as never] }, ARCANE, { frame: 35, skillId: ev.skill, cast: { start: 1140, skillId: ev.skill } }, [{ frame: 29, source: "cryst infliction" }]);
    expect(words).toBe("; logged press 1.00 s, the cast placed +0.14 s from it; the window's last opening at 0.97 s (cryst infliction), −0.03 s from the logged press; logged within 50 ms of it: Arcane x_hit 1.00 (same ms), Arcane y_hit 1.04");
  });
});
