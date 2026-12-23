// What a report says of a rule list's fight on the lean core (packages/lean/src/rulefight.ts): the old engine's numbers,
// and which presses cut their operator's own ultimate short.
// scans: packages/lean/
import { beforeAll, describe, expect, it } from "vitest";
import {
  EngineError,
  FPS,
  apply,
  advance,
  createContext,
  init,
  onlyModifiersRead,
  playRules,
  ultimateBuffs,
  type PolicyCue,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { RuleFight, builtCore, type CutUltimate, type RuleRun } from "@efsim/lean";
import { readFight, type Fight } from "../scripts/lean.ts";

// Built here, where no time limit of a test counts it.
builtCore("checked");
builtCore();

/** The list without what waits since an ultimate or for a buff to end, so that some presses cut an ultimate short. */
function unguarded(list: RuleList): RuleList {
  const strip = (cue: PolicyCue): PolicyCue[] => {
    if ("all" in cue) return [{ all: cue.all.flatMap(strip) }];
    return "since" in cue || ("not" in cue && JSON.stringify(cue).includes('"buff"')) ? [] : [cue];
  };
  return { ...list, rules: list.rules.map((rule) => ({ ...rule, when: { all: strip(rule.when) } })) };
}

describe("a rule list's fight in a report's words", () => {
  const fight = readFight("examples/si-mimino-rossi-akekuri");
  const core = new RuleFight(fight.data, fight.scenario);

  it.each([
    ["the usual player", undefined],
    ["a bot", 0],
    ["a slow player", 0.6],
  ])("has the old engine's numbers for %s", (_words, reactionSeconds) => {
    const { data, scenario, list } = fight;
    const old = playRules(data, { ...scenario, options: { ...scenario.options, seed: 2 } }, list, { seed: 2, ...(reactionSeconds !== undefined && { reactionSeconds }) });
    const run = core.play(core.list(list, null, reactionSeconds), 2, true);
    const near = (numbers: object) => JSON.parse(JSON.stringify(numbers), (_key, x: unknown) => (typeof x === "number" ? expect.closeTo(x, 3) : x)) as object;
    expect({ total: run.total, dps: run.sustainedDps, openerEnd: run.openerEnd, perOperator: run.perOperator, byKind: run.byKind }).toEqual(
      near({ total: old.total, dps: old.sustainedDps, openerEnd: old.openerEnd, perOperator: old.perOperator, byKind: old.byKind }),
    );
    expect(run.recorded).toMatchObject(near({ first60: old.first60, byMinute: old.byMinute, moments: { mean: old.sustainedMoments.mean, min: old.sustainedMoments.min, max: old.sustainedMoments.max } }));
    expect((run.recorded?.moments.var as number) / old.sustainedMoments.var).toBeCloseTo(1, 9);
    expect({ fired: run.fired, givenUp: run.givenUp, rules: run.presses.map(([, , rule]) => rule) }).toEqual({ fired: old.fired, givenUp: old.givenUp, rules: old.presses.map(({ rule }) => rule) });
  });

  it("leaves the record out unless it is asked for", () => {
    expect(core.play(core.list(fight.list, null), 1).recorded).toBeUndefined();
  });
});

describe("cutting one's own ultimate short", () => {
  let fight: Fight;
  let core: RuleFight;
  let run: RuleRun;
  let cuts: CutUltimate[];
  beforeAll(() => {
    fight = readFight("examples/estella-si-akekuri-arcane");
    core = new RuleFight(fight.data, fight.scenario);
    run = core.play(core.list(unguarded(fight.list), null), 1);
    cuts = core.cutsOwnUltimate(run);
  });

  it("finds none in the example's list, and some without its guards", () => {
    expect(core.cutsOwnUltimate(core.play(core.list(fight.list, null), 1))).toEqual([]);
    expect(cuts.length).toBeGreaterThan(0);
  });

  it("names a buff that is gone with the press, and on without it for as long as it says", () => {
    const { data, scenario } = fight;
    const seeded: TimelineScenario = { ...scenario, options: { ...scenario.options, seed: 1 }, rotation: [] };
    const rotation = run.presses.flatMap(([at, skill]) => (skill === null ? [] : [{ at, operator: core.names.operators[core.names.skills[skill]?.operator as number] as string, skill: core.names.skills[skill]?.id as string }]));
    const ctx = createContext(data, seeded);
    /** The old engine, which presses what can start on its frame and leaves out the rest. */
    const isOn = (cut: CutUltimate, presses: typeof rotation, frame: number) => {
      let state = init(ctx);
      for (const press of presses.filter(({ at }) => at <= frame)) {
        try {
          const next = apply(ctx, state, press);
          if (next.frame === press.at) state = next;
        } catch (error) {
          if (!(error instanceof EngineError)) throw error;
        }
      }
      return advance(ctx, state, frame).buffs.some((buff) => buff.id === cut.buff && buff.owner === cut.operator && buff.expiresAt > frame);
    };
    for (const cut of cuts.filter(({ frame }) => frame < 60 * FPS)) {
      const without = rotation.filter(({ at, skill }) => at !== cut.frame || skill !== cut.skill);
      const last = Math.min(cut.ends - 1, cut.frame + 2 * FPS);
      expect([cut.buff, isOn(cut, rotation, cut.frame - 1), isOn(cut, rotation, cut.frame + 2 * FPS), isOn(cut, without, last)]).toEqual([cut.buff, true, false, true]);
      expect([cut.buff, isOn(cut, without, cut.ends)]).toEqual([cut.buff, false]);
    }
  });

  it("holds for the buffs only damage reads because none of them has a condition of its own", () => {
    // A buff that raises a class of damage raises every hit of it (RuleFight.isRaised); one with a condition wouldn't.
    const conditional = Object.values(fight.data.kits.operators).flatMap((kit) =>
      kit.skills.filter(({ kind }) => kind === "ultimate").flatMap(({ skillId }) =>
        [...ultimateBuffs(kit, skillId)]
          .filter((id) => onlyModifiersRead(kit, id) && kit.buffs.find((buff) => buff.id === id)?.modifiers.some((modifier) => "if" in modifier))
          .map((id) => `${kit.operator} ${id}`),
      ),
    );
    expect(conditional).toEqual([]);
  });
});
