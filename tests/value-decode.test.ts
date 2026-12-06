// A listed value decoded back into the state count its formula read (round 52, the backlog-after-round-50 point 4:
// engine expr.ts valueInputOf and decodeValue; packages/logs enginecheck.ts LogDifference.decoded, which `zmdlogs hits
// --json` carries). Gilberta's field rate is 0.30 × (1 + 0.1 n) below P2 and 0.30 × (1 + 0.2 min(n + 1, 4)) from P2, n
// the enemy's Vulnerable stacks: scripts/probes/statuses/vulnerable-reads.ts inverted it by hand. On 9847 the check's
// "other values 0.30 against 0.36" decodes to the replay's 0 stacks against the log's 2.
import { describe, expect, it } from "vitest";
import { createContext, decodeValue, evalContext, valueInputOf, type KitBuff, type ValueExpr } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { plainBuild } from "./helpers/zmdlogs.ts";

const data = loadGameData();
const G = "chr_0013_aglina";
const field = data.kits.operators[G]?.buffs.find((b) => b.id === "arts_susceptibility") as KitBuff;
const rate = field.modifiers?.[0]?.value as ValueExpr;

/** The field's rate formula in Gilberta's context at a potential: the counts a value fits. */
function counts(potential: number, value: number): number[] {
  const build = { ...plainBuild(G), potential };
  const ctx = createContext(data, { team: [build], target: { enemy: "eny_0051_rodin", level: 90 }, durationFrames: 30, rotation: [], options: { crit: "never" } });
  const ec = evalContext(data, build, ctx.panels.get(G) as NonNullable<ReturnType<typeof ctx.panels.get>>, "");
  return decodeValue(rate, ec, { kind: "enemyVulnerableStacks" }, value, { max: 4 });
}

describe("decoding a listed value into the count it read", () => {
  it("finds the one state count a value reads (the enemy's Vulnerable stacks), and none where it reads another state too", () => {
    expect(valueInputOf(rate)).toEqual({ kind: "enemyVulnerableStacks" });
    expect(valueInputOf({ product: [{ stackCount: "a" }, { key: "k", skill: "s" }] })).toEqual({ kind: "stackCount", stack: "a" });
    expect(valueInputOf({ product: [{ stackCount: "a" }, { enemyVulnerableStacks: true }] })).toBeNull();
    expect(valueInputOf({ product: [{ stackCount: "a" }, { attr: 42 }] })).toBeNull();
    expect(valueInputOf({ key: "k", skill: "s" })).toBeNull();
  });

  it("turns Gilberta's field rate back into the Vulnerable count: one below P2, 3 or 4 from P2 for 0.54", () => {
    expect(counts(0, 0.3)).toEqual([0]);
    expect(counts(0, 0.36)).toEqual([2]);
    expect(counts(2, 0.54)).toEqual([3, 4]);
    expect(counts(0, 0.5)).toEqual([]);
  });
});
