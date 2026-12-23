// runTriggers asks only the triggers whose `on` can match an event's type (round 57, the simulation's speed: events.ts
// onEventTypes, actions.ts triggersOn). The index is exact only while eventMatches refuses every event of another type:
// checked here for every kit trigger of the data, against an event of each type (eventMatches tests the type first).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { type BattleEvent, eventMatches, onEventTypes } from "@efsim/engine";

const data = loadGameData();

/** Every BattleEvent type (events.ts BattleEvent's union). */
const TYPES: readonly BattleEvent["type"][] = ["attacked", "buffApplied", "buffEnded", "buffTick", "cast", "comboCooldownEnded", "enemyCharge", "fightStart", "heal", "hit", "linkGained", "perfectDodge", "pickup", "sp", "stacks", "staggerNode", "staggered", "status", "targetDeath"];

/** An event of a type with no field a matcher could accept beyond its type (a matcher reads the type first). */
const bare = (type: BattleEvent["type"]) => ({ type, frame: 0, operator: "nobody" }) as unknown as BattleEvent;

describe("the trigger index (events.ts onEventTypes)", () => {
  const triggers = [...Object.values(data.kits.operators), ...Object.values(data.kits.equipment)].flatMap((k) => k.triggers);

  it("names only BattleEvent types", () => {
    for (const t of triggers) for (const x of onEventTypes(t.on)) expect(TYPES).toContain(x);
  });

  it("leaves out only types eventMatches refuses", () => {
    expect(triggers.length).toBeGreaterThan(100);
    const wrong: string[] = [];
    for (const t of triggers) {
      const types = onEventTypes(t.on);
      for (const type of TYPES) if (!types.includes(type) && eventMatches(t.on, bare(type), "nobody", {})) wrong.push(`${t.id} (${t.on.event}) matched a ${type} event`);
    }
    expect(wrong).toEqual([]);
  });
});
