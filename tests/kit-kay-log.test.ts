// Kay (game 1.7) against her logs, round 32: her touch salvages from the log (choices.ts loggedPickups), 543f's bash
// with no enemy there (replayrun.ts tailCuts), af7c's first battle skill placed by its bash's Stagger (logcasts.ts).
// Split from tests/kit-kay.test.ts (each block replays a log).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, loggedPickups, placeHits, readLogFixture } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();
const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-543f9273c31e.json"));

// Round 32. A thrown weapon the controlled operator walks onto is salvaged (G1, the touch: the weapon's aura skill,
// combo_skill_weapon_leave_abilityrange): no log records the touch but by the Bottomless Arsenal layer it starts, so the
// replay fires her touch_salvage trigger where a layer starts with no battle skill of hers within 1.5 s.
describe("Kay's touch salvages from the log (G1)", () => {
  const KAY = "chr_0040_sweetpie";
  const at = (id: string) => readLogFixture(join(ROOT, `fixtures/pending/zmdlogs-${id}.json`));
  it("2495 at 9.95 s, 2ca3 at 37.69 and 50.09 s; none in 543f, whose salvages are its battle skills'", () => {
    expect(loggedPickups(data, at("24956b97f14e")).map((p) => [p.owner, p.trigger.id, p.at])).toEqual([[KAY, "touch_salvage", 9948]]);
    expect(loggedPickups(data, at("2ca3fd1b7041")).map((p) => p.at)).toEqual([37693, 50094]);
    expect(loggedPickups(data, fx)).toEqual([]);
  });
  it("2495's replay starts the layer there and takes the weapon back (its 27.48 s combo has one to throw)", () => {
    const { replay } = logBuffReplay(data, at("24956b97f14e"));
    const frame = Math.round((9948 * 30) / 1000);
    expect(replay.stateAt(frame - 2)?.stacks[KAY]?.["weapons"]).toBe(2);
    expect(replay.stateAt(frame + 2)?.stacks[KAY]?.["weapons"]).toBe(3);
    expect(replay.stateAt(frame + 2)?.buffs.some((b) => b.owner === KAY && b.id === "arsenal" && b.appliedAt >= frame - 1)).toBe(true);
  });
});

// Round 32. 543f's 22.53 s battle skill: its leap hit and salvages logged, then no logged hit of anyone 23.19–28.04 s:
// its bash (frame 48, 24.13 s) found no enemy and kept the three Hot Edgy Naives the 30.02 s bash used (its 60954, its
// Corrosion at 56329, the Combustion ticks from 32.08 s). The tail is cut before its first landing (replayrun.ts tailCuts).
describe("543f: a bash with no enemy there keeps her naives", () => {
  const KAY = "chr_0040_sweetpie";
  it("the 22.53 s cast is cut before its bash, and the 30.02 s bash forms the Corrosion and Combustion", () => {
    const { replay } = logBuffReplay(data, fx);
    expect(replay.tailCuts.some((x) => x.cast.operator === KAY && x.cast.skillId === `${KAY}_normal_skill` && Math.abs(x.cast.start - 22530) < 100)).toBe(true);
    const bash = (s: number) => replay.hits.filter((h) => h.operator === KAY && h.skillId === `${KAY}_normal_skill` && h.hitId === "bash" && Math.abs(h.frame / 30 - s) < 0.2);
    expect(bash(24.13)).toEqual([]);
    expect(bash(30.03)).toHaveLength(1);
    const at30 = replay.reactions.filter((r) => r.operator === KAY && Math.abs(r.frame / 30 - 30.03) < 0.1 && r.kind === "reaction").map((r) => (r.kind === "reaction" ? r.status : ""));
    expect(at30.sort()).toEqual(["combustion", "corrosion"]);
  });
});

// Round 32. af7c's first battle skill, before the log's first hit: its logged hit at 1.72 s carries Stagger 10 and the
// bash's value (×4 the leap's 0.6), so it is the frame-48 bash, the cast at 0.12 s (logcasts.ts: a new cast's first
// landing with the log's Stagger takes the first slot that deals it), and its Nature Infliction is there for Arcane's
// 4.28 s battle skill to burst at 5.27 s.
describe("af7c: a battle skill placed by its bash's Stagger", () => {
  const KAY = "chr_0040_sweetpie";
  const af7c = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-af7ca2c6337c.json"));
  it("starts at 0.12 s, and Arcane's 5.27 s Nature burst has its landing", () => {
    const first = [...placeHits(data, af7c).hits].find(([h]) => h.operator === KAY && h.t === 1718)?.[1];
    expect(first?.frame).toBe(48);
    expect(Math.round(first?.cast.start ?? 0)).toBe(118);
    const { replay } = logBuffReplay(data, af7c);
    expect(replay.reactions.some((r) => r.kind === "burst" && r.element === "natural" && r.operator === "chr_0032_lizhiyan" && Math.abs(r.frame / 30 - 5.27) < 0.1)).toBe(true);
  });
});

// Round 47 (open-problems "Time gates" item 5): a Nature Infliction that forms a reaction at once opens her combo window
// (combo_window_infliction `reactions`, as Arcane's and Wulfgard's infliction windows). 2495's 19.10 s press follows
// Arcane's Nature application that formed Corrosion at 17.99 s, with no other opener in the 6 s before.
describe("2495: a Nature application that forms a reaction opens her window", () => {
  const KAY = "chr_0040_sweetpie";
  it("her window is open at the 19.10 s press, opened at the 17.99 s Corrosion", () => {
    const { replay } = logBuffReplay(data, readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-24956b97f14e.json")));
    const w = replay.stateAt(Math.round(19.1 * 30))?.comboWindow[KAY];
    expect(w).toBeDefined();
    expect(Math.abs((w?.from ?? 0) - Math.round(17.99 * 30))).toBeLessThanOrEqual(2);
    expect(w?.until).toBeGreaterThanOrEqual(Math.round(19.1 * 30));
  });
});
