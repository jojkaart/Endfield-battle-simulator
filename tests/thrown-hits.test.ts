// What is thrown (KitHit.thrown: a projectile, an ability entity or a buff on the enemy deals it) and what is on its
// operator's body, read from the skills' files (packages/data skillData.ts thrownFrom) on the kits there are. An operator's
// own ultimate holds the first and not the second (docs/design/timeline.md "What an operator has thrown under their own
// stop"; the rule on made-up kits: tests/lean-rules.test.ts).
import { describe, expect, it } from "vitest";
import { apply, createContext, init, replayCast, type KitHit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();

/** A hit by its skill or trigger and its id. */
const hitOf = (operator: string, where: string, id: string): KitHit => {
  const kit = data.kits.operators[operator];
  const ofSkill = kit?.skills.find((s) => s.skillId === `${operator}_${where}`)?.hits;
  const ofTrigger = kit?.triggers?.find((t) => t.id === where)?.do.flatMap((a) => (a.kind === "hits" ? a.hits : []));
  const hit = (ofSkill ?? ofTrigger)?.find((h) => h.id === id);
  if (!hit) throw new Error(`${operator} has no hit ${id} at ${where}`);
  return hit;
};
const [TYPHOEUS, TANGTANG, SI, ARCANE, CAMILLE, LAST_RITE] = ["chr_0034_typhoea", "chr_0027_tangtang", "chr_0036_jsspsi", "chr_0032_lizhiyan", "chr_0033_camille", "chr_0026_lastrite"] as const;

describe("what an operator has thrown", () => {
  it.each([
    ["a projectile", TYPHOEUS, "combo_skill", "arrow"],
    ["an ability entity", TYPHOEUS, "combo_skill", "area"],
    ["an ability entity", TANGTANG, "normal_skill", "spout1"],
    ["an ability entity", SI, "combo_skill", "slash"],
    ["a projectile a buff on the enemy launches", SI, "artful_intent_end", "burst_mark"],
    ["a skill a buff on the enemy casts", SI, "artful_intent_end", "burst_inksoul"],
    ["a skill a buff on the enemy casts", ARCANE, "explosion", "boom"],
    ["a buff on the enemy", LAST_RITE, "mirage", "mirage_1"],
    ["what an entity's own passive does, which only the kit says", CAMILLE, "combo_f47_explosion", "explosion"],
  ])("is dealt by %s: %s %s %s", (_, operator, where, id) => {
    expect(hitOf(operator, where, id).thrown).toBe(true);
  });

  it.each([
    ["a buff on her", ARCANE, "combo_skill", "touch"],
    ["the skill itself", ARCANE, "attack4", "hit"],
    ["the skill itself", TANGTANG, "normal_skill", "shot"],
    ["the skill itself", CAMILLE, "combo_skill", "hit"],
    ["the skill itself", LAST_RITE, "ultimate_skill", "slash"],
  ])("isn't dealt by %s: %s %s %s", (_, operator, where, id) => {
    expect(hitOf(operator, where, id).thrown).toBeUndefined();
  });

  it("waits out its operator's own ultimate where a trigger has sent it out: Purrchena's box, which her combo leaves behind", () => {
    const [C, P] = ["chr_0038_purrche", "chr_0038_purrche_"];
    const example = readScenario(new URL("../examples/purrchena-shield.scenario.json", import.meta.url).pathname);
    const ctx = createContext(data, { ...example, enemyActions: [], startEnergy: { [C]: 1000 } });
    const opensAfter = (ultimate: number) => {
      const thrown = replayCast(ctx, init(ctx), C, P + "combo_skill", 0);
      const st = apply(ctx, thrown, { operator: C, skill: P + "ultimate_skill", at: ultimate });
      return { cast: st.casts.at(-1)?.frame as number, opens: st.scheduled.find((x) => x.kind === "action" && x.trigger === "giftbox")?.frame };
    };
    const stop = data.skills[P + "ultimate_skill"]?.timing?.slowdowns[0]?.scales.length as number;
    expect(opensAfter(35)).toEqual({ cast: 35, opens: 61 + stop });
  });
});
