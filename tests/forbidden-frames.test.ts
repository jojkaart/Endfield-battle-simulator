// The frames on which a skill's own tag keeps its operator from casting some kinds of skill (SkillTiming channels'
// `forbids`, round 149; packages/data skillData.ts forbiddingChannels): what of an AddTagAction the compiler reads, what
// it refuses to guess, and Typhoeus's attacks in the air, whose fifth has them only while she is controlled. Rossi's
// are in tests/kit-rossi.test.ts, the rule on a made-up kit in tests/lean-rules.test.ts.
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, earliestStart, init, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { forbiddingChannels, tagsAnyOf } from "../packages/data/src/skillData.ts";

const data = loadGameData();

describe("a tag that forbids a kind of skill", () => {
  const COMBO_TAG = -496376350;
  const action = (type: string, more: object = {}) => ({ $type: `Beyond.Gameplay.Actions.${type}+Data, Gameplay.Beyond`, isEnable: true, ...more });
  const tag = (more: object = {}) => action("AddTagAction", { tagOwner: { targetSource: 4 }, tags: [{ tagId: COMBO_TAG }], tag: { useBlackboardKey: false }, ...more });
  const channels = (...sequence: object[]) => forbiddingChannels([{ _startFrame: 8, _endFrame: 18, _sequenceActionData: { actionData: sequence } }], "chr_test");
  const channel = { from: 8, to: 18, cantCastSkill: false, cantSwitch: false, forbids: ["combo"] };

  it("holds off that kind on the action's frames, behind a check of who is controlled only while they are", () => {
    expect(channels(tag())).toEqual([channel]);
    expect(channels(action("CheckMainCharacterCondition"), tag())).toEqual([{ ...channel, whileControlled: true }]);
    expect(channels(tag({ tags: [{ tagId: 1 }] }))).toEqual([]);
    expect(channels(tag({ isEnable: false }), action("IfElseAction", { isEnable: false, succeedActions: { actionData: [tag()] } }))).toEqual([]);
  });

  it("is refused where the compiler can't tell when or on whom it is", () => {
    expect(() => channels(action("CheckEntityNum"), tag())).toThrow("chr_test frame 8: a tag that forbids a combo skill behind a check that isn't read (CheckEntityNum)");
    expect(() => channels(action("IfElseAction", { succeedActions: { actionData: [tag()] } }))).toThrow("chr_test frame 8: a tag that forbids a combo skill inside a IfElseAction");
    expect(() => channels(tag({ tagOwner: { targetSource: 2 } }))).toThrow("to another than the skill's owner (targetSource 2)");
    expect(() => channels(tag({ tag: { useBlackboardKey: true, blackboardKey: "which" } }))).toThrow("whose tag is the blackboard's (which)");
    expect(channels(action("CheckEntityNum"), tag({ tags: [{ tagId: 1 }] }))).toEqual([]);
  });

  it("is looked for in a query of any of its tags; another kind of query is refused", () => {
    const where = { source: "test", path: "query" } as unknown as Parameters<typeof tagsAnyOf>[1];
    expect(tagsAnyOf({ queryType: 0, tags: [{ tagId: 3 }, { tagId: 5 }] }, where)).toEqual([3, 5]);
    expect(() => tagsAnyOf({ queryType: 2, tags: [{ tagId: 3 }] }, where)).toThrow("queryType 2");
    expect(() => tagsAnyOf({ queryType: 0, tags: [], subQueries: [{ tags: [{ tagId: 3 }] }] }, where)).toThrow("with subQueries");
  });
});

describe("Typhoeus in the air", () => {
  const T = "chr_0034_typhoea";
  const example = readScenario("examples/typhoeus-arcane-liino-kay.scenario.json");
  /** Her whole hover, the state as each of her five attacks begins, with who the player controls. */
  const hover = (controlled: string) => {
    const ctx = createContext(data, { ...example, controlled, rotation: [], durationFrames: 900, options: { ...example.options, assume: { ...example.options.assume, "combo-queue": "free" } } });
    let st = apply(ctx, init(ctx), { operator: T, skill: `${T}_normal_skill_floating_start` });
    const attacks: TimelineState[] = [];
    if (controlled === T) for (const n of [1, 2, 3, 4, 5]) attacks.push((st = apply(ctx, st, { operator: T, skill: `${T}_floating_attack${n}` })));
    // Not controlled she shoots on her own.
    else while (attacks.length < 5) {
      st = advance(ctx, st, st.frame + 1);
      const { skill, frame } = st.acting[T] ?? {};
      if (skill?.endsWith(`floating_attack${attacks.length + 1}`) && frame === st.frame) attacks.push(st);
    }
    return { ctx, attacks };
  };
  /** When her combo starts, in frames of attack `n`, pressed on its frame `at` with its window open. */
  const combo = ({ ctx, attacks }: ReturnType<typeof hover>, n: number, at: number) => {
    const begun = attacks[n - 1] as TimelineState;
    const st = { ...advance(ctx, begun, begun.frame + at), comboWindow: { [T]: { from: begun.frame, until: begun.frame + 300, count: 1 } } } as TimelineState;
    const has = (buff: string) => st.buffs.some((b) => b.id === buff);
    const r = earliestStart(ctx, st, { operator: T, skill: `${T}_${has("hovering") && has("combo_swap") ? "combo_skillfloating" : "combo_skill"}`, at: st.frame });
    return "frame" in r ? r.frame - begun.frame : r.error;
  };

  it("she can't take off again before she lands, and not on her fourth attack's frames 45 to 57, where an idle hover ends", () => {
    const { ctx, attacks } = hover(T);
    const from = (n: number, at: number) => {
      const begun = attacks[n - 1] as TimelineState;
      const r = earliestStart(ctx, { ...advance(ctx, begun, begun.frame + at), sp: 300 }, { operator: T, skill: `${T}_normal_skill_floating_start`, at: begun.frame + at });
      return "frame" in r ? r.frame - begun.frame : r.error.replace(/: .*/, "");
    };
    // Left alone she comes down: the landing begins 49 or 50 frames after an attack and lets go of her 25 later.
    expect([from(1, 10), from(2, 10), from(3, 10)]).toEqual([74, 74, 75]);
    expect([from(4, 46), from(4, 60)]).toEqual([57, 60]);
    expect(from(5, 20)).toMatch(/isn't available/);
    expect(from(5, 24)).toBe(24);
  });

  it("her fourth attack lets no combo start on its frames 45 to 57; her fifth none on its first 20, only while she is controlled", () => {
    expect(data.skills[`${T}_floating_attack5`]?.timing?.channels).toEqual([{ from: 0, to: 20, cantCastSkill: false, cantSwitch: false, forbids: ["combo"], whileControlled: true }]);
    const own = hover(T);
    expect([combo(own, 4, 40), combo(own, 4, 46)]).toEqual([40, 57]);
    // The hit-stop of its arrow holds her 8 frames, and she hovers no longer from frame 23.
    expect([combo(own, 5, 24), combo(own, 5, 30)]).toEqual([28, 30]);
    const other = hover("chr_0035_liino");
    expect([combo(other, 5, 1), combo(other, 5, 16)]).toEqual([1, 16]);
  });
});
