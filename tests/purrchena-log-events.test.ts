// Purrchena's logs (round 27): her second cast events are her entities' starts (packages/logs/src/entityevents.ts), and
// her giftbox items and Prezzies are read from the log for the replay (packages/logs/src/choices.ts,
// TimelineScenario.loggedChoices) instead of seed 1's rolls.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { entityEvent, logBuffReplay, loggedChoices, readLogFixture, rollDecisions } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const fixture = (id: string) => readLogFixture(join(ROOT, `fixtures/pending/zmdlogs-${id}.json`));
const op = "chr_0038_purrche";

describe("Purrchena's entity events", () => {
  const fx = fixture("99fb3c35fda2");
  const at = (t: number) => (fx.casts ?? []).find((c) => c.operator === op && c.t === t);

  it("reads her second combo and ultimate events (at the giftbox's and the black hole's first landings) as no press", () => {
    expect(entityEvent(data, fx, at(40085) as NonNullable<ReturnType<typeof at>>)).toBe(true);
    expect(entityEvent(data, fx, at(46540) as NonNullable<ReturnType<typeof at>>)).toBe(true);
  });

  it("leaves her presses alone", () => {
    for (const t of [10266, 36248, 43529]) expect(entityEvent(data, fx, at(t) as NonNullable<ReturnType<typeof at>>)).toBe(false);
  });

  it("finds 04d4's at 51.47 s", () => {
    const f = fixture("04d401ad257e");
    const lc = (f.casts ?? []).find((c) => c.operator === op && c.t === 51465);
    expect(lc && entityEvent(data, f, lc)).toBe(true);
  });
});

describe("Purrchena's logged chance outcomes", () => {
  it("reads 99fb's giftbox items, ultimate rolls and Prezzies from her hits", () => {
    const choices = loggedChoices(data, fixture("99fb3c35fda2")).filter((c) => c.owner === op);
    const of = (trigger: string, s: number) => choices.filter((c) => c.trigger === trigger && c.from <= s * 30 && s * 30 <= c.to).map((c) => `${c.place.join(",")}:${c.option}`);
    // 10.27 s: no landing (Yummy Dessert, the heal); 36.25 s: Handicraft.
    expect(of("giftbox", 10.27)).toEqual(["2:2"]);
    expect(of("giftbox", 36.25)).toEqual(["2:0"]);
    // 43.53 s: one Ambassador's Special (one red of three rolls), then a Handicraft and a bomb for the other two.
    expect(of("ult_rolls", 43.53)).toEqual(["0:0", "1:1", "2:1"]);
    expect(of("ult_prezzies", 43.53)).toEqual(["3:1", "5:0"]);
    // The 40.09 s event is no press: no firing of its own.
    expect(choices.filter((c) => c.trigger === "giftbox").length).toBe(2);
  });

  // Round 26 (the Purrchena report point 1): the replay records its draws on the chance stream, the log's marked.
  it("records 99fb's draws in the replay, every one decided by the log (no ROLL line)", () => {
    const fx = fixture("99fb3c35fda2");
    const { replay } = logBuffReplay(data, fx);
    expect((replay.rolls ?? []).length).toBeGreaterThan(0);
    expect((replay.rolls ?? []).every((r) => r.owner === op && r.kind === "choose" && r.logged)).toBe(true);
    expect(rollDecisions(data, replay)).toEqual([]);
  });

  it("writes a ROLL line for each draw the log doesn't decide", () => {
    const lines = rollDecisions(data, { rolls: [{ frame: 300, owner: op, trigger: "giftbox", kind: "choose", outcome: 1 }, { frame: 330, owner: op, trigger: "x", kind: "chance", outcome: 0 }, { frame: 360, owner: op, trigger: "giftbox", kind: "choose", outcome: 2, logged: true }] });
    expect(lines.map((l) => [l.kind, l.t, l.detail])).toEqual([["ROLL", 10000, "choose"], ["ROLL", 11000, "chance"]]);
    expect(lines[0]?.text).toContain("choose took option 1");
    expect(lines[1]?.text).toContain("its chance failed");
  });

  it("gives every 04d4 combo an item, consecutive ones never the same (the kit's combo_last)", () => {
    const items = loggedChoices(data, fixture("04d401ad257e")).filter((c) => c.trigger === "giftbox").sort((a, b) => a.from - b.from).map((c) => c.option);
    expect(items.length).toBe(12);
    for (let i = 1; i < items.length; i++) expect(items[i]).not.toBe(items[i - 1]);
  });
});
