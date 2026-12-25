// A stage's own Stagger on its enemy (EnemyData.stageStagger; packages/data stageRules.ts STAGE_STAGGER_BUFFS; the
// timeline's hook stagerules.ts withStageStagger). Tower 22's Codex File stages (round 128): "For every instance of Skill DMG
// taken by Maned Measure, it suffers 5 additional Stagger. Effect only triggers once every 0.05s", and, which only the buff
// says, a Stagger 2.5 times as long. Its evidence, the two development logs on the stage: a skill's one hit takes exactly 5
// more off the bar than its own Stagger, three hits 15, a basic attack nothing; the enemy lies 24.8 to 26.9 s where the
// data give 9 s × 2.5 and the 2 s every Stagger lasts longer.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { advance, apply, Attr, createContext, init, staggerFrames, withStageStagger, type TimelineScenario } from "@efsim/engine";
import { loadGameData, readTable, STAGE_STAGGER_BUFFS } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { enemyView } from "../packages/cli/src/enemyview.ts";

const data = loadGameData();
const ENEMY = "eny_0133_inklion_tower022";
const ROOT = new URL("..", import.meta.url).pathname;

describe("the stage's Stagger in the data", () => {
  it("is Tower 22's enemy's alone, with the stages' numbers and its longer Stagger; the same enemy elsewhere has neither", () => {
    expect(Object.values(data.enemies).filter((e) => e.stageStagger).map((e) => e.id)).toEqual([ENEMY]);
    expect(data.enemies[ENEMY]?.stageStagger).toEqual({ buff: "buff_tower_022_extra_poise_on_skill_dmg_hit", skillTypes: ["battle", "combo", "ultimate"], poise: 5, cooldownFrames: 2 });
    expect(data.enemies[ENEMY]?.staticAttrs[Attr.PoiseRecTimeScalar]).toBe(2.5);
    expect(data.enemies.eny_0133_inklion?.staticAttrs[Attr.PoiseRecTimeScalar]).toBeUndefined();
  });

  it("is said by every stage's feature text it stands for, and only those list its enemy", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { enemyIds: string[]; featureDesc: { id: number } }>;
    const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
    const tower22 = ["indie_battletower022", "indie_battletower022_ex", "indie_battletower022_s"];
    for (const [buff, spec] of Object.entries(STAGE_STAGGER_BUFFS)) {
      const own = Object.entries(stages).filter(([id]) => id.startsWith(spec.stages));
      expect(own.map(([id]) => id).sort(), buff).toEqual(tower22);
      for (const [id, s] of own) {
        const text = String(i18n[String(s.featureDesc.id)] ?? "").replace(/<@[^>]*>|<\/>/g, "");
        for (const line of spec.text) expect(text, id).toContain(line);
      }
    }
    expect(Object.entries(stages).filter(([, s]) => s.enemyIds.includes(ENEMY)).map(([id]) => id).sort()).toEqual(tower22);
  });

  it("is told by `gamedata enemy`, with its numbers", () => {
    expect(enemyView(data, ENEMY)).toContain("stage Stagger (modelled: packages/data stageRules.ts loadStageStagger): buff_tower_022_extra_poise_on_skill_dmg_hit: 5 Stagger per hit of battle, combo, ultimate damage, at most one in 2 frames");
  });
});

describe("a simulation against the stage's enemy", () => {
  const base = readScenario(join(ROOT, "examples/si-laevatain-liino-gilberta.scenario.json"));
  const scenario: TimelineScenario = { ...base, target: { ...base.target, enemy: ENEMY } };
  const ctx = createContext(data, scenario);
  const op = scenario.team[0]?.operator as string;
  /** The Stagger the bar lost to hits of these kinds at these frames. */
  const taken = (hits: readonly (readonly [frame: number, kind: string | null])[]) => {
    let st = init(ctx);
    const full = st.stagger.poise;
    for (const [frame, kind] of hits) st = withStageStagger(ctx, st, frame, op, kind).state;
    return full - st.stagger.poise;
  };

  it("takes 5 for a skill's hit, nothing for a basic attack's or a status's", () => {
    expect(["battle", "combo", "ultimate", "basic", null].map((kind) => taken([[10, kind]]))).toEqual([5, 5, 5, 0, 0]);
  });

  it("takes them at most every second frame, whoever's hit it is", () => {
    expect(taken([[10, "battle"], [10, "combo"], [11, "battle"], [12, "battle"], [14, "ultimate"]])).toBe(15);
  });

  it("lies 22.5 s and what every Stagger lasts longer, not 9", () => {
    const plain = createContext(data, { ...scenario, target: { ...scenario.target, enemy: "eny_0133_inklion" } });
    expect(staggerFrames(ctx) - staggerFrames(plain)).toBe(13.5 * 30);
  });

  it("comes with the hits of a played skill: its bar is a whole number of 5s lower than without the rule", () => {
    const { stageStagger: _, ...plain } = data.enemies[ENEMY] as (typeof data.enemies)[string];
    const without: typeof data = { ...data, enemies: { ...data.enemies, [ENEMY]: plain } };
    const battle = ctx.kits.get(op)?.skills.find((s) => s.kind === "battle")?.skillId as string;
    const barAfter = (d: typeof data) => {
      const c = createContext(d, { ...scenario, options: { ...scenario.options, teammateAttacks: false } });
      return advance(c, apply(c, init(c), { operator: op, skill: battle }), 150).stagger.poise;
    };
    const more = barAfter(without) - barAfter(data);
    expect(more).toBeGreaterThan(0);
    expect(more % 5).toBe(0);
  });
});
