// Solemn Phalanx's INT buffs (buff_wpn_funnel_0016_wisd_natureup / _atkup) in the INT logs whose export lists them
// once (round 33, docs/open-problems.md "Arcane's remaining error" item 1): the damage has them at every later skill,
// so the kit's triggers fire every time (no once-per-fight cap: docs/tried/2026-12-02-solemn-int-once.diff). The
// a7a7 case is in tests/arcane-int-logs.test.ts.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, readLogFixture, type HitVerdict } from "@efsim/logs";

const data = loadGameData();
const A = "chr_0032_lizhiyan";
const verdicts = (id: string) => checkLog(data, readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname));
const at = (vs: readonly HitVerdict[], t: number, event: string) => vs.filter((v) => v.hit.operator === A && v.hit.t === t && v.hit.event === event);
const unlisted = (v: HitVerdict | undefined) => v !== undefined && !v.hit.effects.some((e) => e.buff.startsWith("buff_wpn_funnel_0016_wisd"));

describe("Solemn Phalanx's INT buffs past their one listed run", () => {
  it.each([
    ["00ae0a364ad4", 64837, "the listing's last at 26.69 s"],
    ["d7fb7be24cbe", 40390, "the listing's last at 36.63 s"],
  ])("%s: her battle skill at %i ms is plain with both, unlisted (%s)", (id, t) => {
    const [v] = at(verdicts(id), t, `${A}_normal_skill_abilityrange2`);
    expect(v && "class" in v ? v.class : null).toBe("plain");
    expect(unlisted(v)).toBe(true);
  });
});
