// What a report says of a rule list's fight on the lean core (packages/lean/src/rulefight.ts): the old engine's numbers,
// and which presses cut their operator's own ultimate short.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import {
  EngineError,
  FPS,
  apply,
  advance,
  createContext,
  init,
  onlyModifiersRead,
  playRules,
  resolveRuleList,
  rulesScenario,
  ultimateBuffs,
  type CutUltimate,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { operatorId } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { RuleFight, builtCore } from "@efsim/lean";
import { readFight } from "../scripts/lean-fights.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

// Built here, where no time limit of a test counts it.
builtCore("checked");
builtCore();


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
    const run = core.play(core.list(list, null, reactionSeconds), scenario, 2, { record: true });
    const near = (numbers: object) => JSON.parse(JSON.stringify(numbers), (_key, x: unknown) => (typeof x === "number" ? expect.closeTo(x, 3) : x)) as object;
    expect({ total: run.total, dps: run.dps, openerEnd: run.openerEnd, perOperator: run.perOperator, byKind: run.byKind }).toEqual(
      near({ total: old.total, dps: old.dps, openerEnd: old.openerEnd, perOperator: old.perOperator, byKind: old.byKind }),
    );
    expect(run.recorded).toMatchObject(near({ first60: old.first60, byMinute: old.byMinute, moments: { mean: old.moments.mean, min: old.moments.min, max: old.moments.max } }));
    expect((run.recorded?.moments.var as number) / old.moments.var).toBeCloseTo(1, 9);
    expect({ fired: run.fired, givenUp: run.givenUp, rules: run.presses.map(([, , step]) => step?.[0] ?? null) }).toEqual({ fired: old.fired, givenUp: old.givenUp, rules: old.presses.map(({ rule }) => rule) });
  });

  it("starts each run with its own energy, whatever the one before had", () => {
    const { data, scenario, list } = fight;
    const { operators, energyMax } = core.names;
    const played = core.list(list, null);
    const startingWith = (startEnergy: TimelineScenario["startEnergy"]) => core.play(played, { ...(startEnergy && { startEnergy }) }, 1);
    const all = (of: number | "full") => Object.fromEntries(operators.map((operator) => [operator, of]));
    const [empty, full, some, over] = [startingWith(undefined), startingWith(all("full")), startingWith({ [operators[1] as string]: 30 }), startingWith(all(9999))];
    expect([empty.energy, full.energy, some.energy]).toEqual([[0, 0, 0, 0], energyMax, [0, 30, 0, 0]]);
    expect(over).toEqual(full);
    const oldEngines = (startEnergy: TimelineScenario["startEnergy"]) => {
      const { startEnergy: _own, ...rest } = scenario;
      return playRules(data, { ...rest, ...(startEnergy && { startEnergy }), options: { ...rest.options, seed: 1 } }, list, { seed: 1 }).total;
    };
    expect([empty.total, full.total]).toEqual([oldEngines(undefined), oldEngines(all("full"))].map((total) => expect.closeTo(total, 3) as number));
    expect(empty.total).not.toBeCloseTo(full.total, 3);
  });

  it("leaves the record out unless it is asked for", () => {
    expect(core.play(core.list(fight.list, null), fight.scenario, 1).recorded).toBeUndefined();
  });
});

describe("cutting one's own ultimate short", () => {
  const fight = readFight("examples/si-mimino-rossi-akekuri");
  const { data, scenario } = fight;
  const unguarded = fixedRules("akekuri-unguarded");
  const AKEKURI = operatorId(data, "Akekuri");
  const play = (list: RuleList, seed: number, { scenario: own, core: playing } = { scenario, core }) =>
    playing.play(playing.list(resolveRuleList(data, own.team.map((x) => x.operator), list), null), own, seed);
  const core = new RuleFight(data, scenario);
  const fromZero = readFight("examples/si-mimino-rossi-akekuri-zero");
  const run = play(unguarded, 1);
  const cuts = core.cutsOwnUltimate(run);
  /** The frames are this data's: a kit change may move them, and the test after this one says whether a cut is one. */
  const cutsOf = (buff: string, xs: readonly CutUltimate[]) => xs.filter((x) => x.buff === buff).map(({ frame, rule, ultimate, ends }) => ({ frame, rule, ultimate, ends }));

  it("names the press, the rule it followed, the ultimate and when the buff would have ended", () => {
    expect(cutsOf("squad_atk", cuts)).toContainEqual({ frame: 305, rule: 10, ultimate: 116, ends: 435 });
    expect(cuts.find((x) => x.frame === 305)).toMatchObject({ operator: AKEKURI, skill: `${AKEKURI}_normal_skill` });
    expect(core.cutsOwnUltimate(play(fixedRules("akekuri"), 1))).toEqual([]);
  });

  it("names a combo whose operator's battle skill follows, which would have ended the buff as well", () => {
    const pair = (["combo", "battle"] as const).map((cast) => ({ operator: "Akekuri", cast }));
    const during = { buff: { operator: "Akekuri", buff: "zone_hold" } };
    const paired = { ...unguarded, rules: unguarded.rules.map((rule, i) => (i === 7 ? { when: { all: [rule.when, during] }, do: pair } : rule)) };
    // Which fights have the rule fire so near an ultimate is chance: one of these does.
    const ofRule = [1, 2, 3, 4, 5].flatMap((seed) => cutsOf("squad_atk", core.cutsOwnUltimate(play(paired, seed)))).filter((x) => x.rule === 7);
    expect(ofRule).not.toEqual([]);
    for (const { frame, ultimate, ends } of ofRule) expect([ultimate < frame, frame < ends]).toEqual([true, true]);
  });

  it("names no press after which nothing would have read the buff, though it ends it", () => {
    const rossi = operatorId(data, "Rossi");
    const zero = { scenario: fromZero.scenario, core: new RuleFight(data, fromZero.scenario) };
    const seen = play(unguarded, 1, zero);
    const pressed = seen.presses.find(([frame, skill]) => frame === 1372 && skill !== null && zero.core.names.skills[skill]?.id === `${rossi}_normal_skill`);
    expect(pressed).toBeDefined();
    expect(cutsOf("ult_crit_damage", zero.core.cutsOwnUltimate(seen))).toEqual([]);
  });

  it.each([
    ["Zhuang Fangyi", "examples/zhuangfy-solo", "normal_skill_ult"],
    ["Avywenna", "examples/avywenna-thunderlances", "normal_skill"],
  ])("names no press that is there to spend the buff: %s's battle skill", (operator, file, skill) => {
    const given = readScenario(`${file}.scenario.json`);
    const full = { ...rulesScenario(data, given, 20), startEnergy: { [operatorId(data, operator)]: "full" as const } };
    const alone = { scenario: full, core: new RuleFight(data, full) };
    const casts = (["ultimate", "battle"] as const).map((cast) => ({ when: cast === "ultimate" ? { ultimate: operator } : { sp: { atLeast: 100 } }, do: { operator, cast } }));
    const seen = play({ opener: [], rules: casts }, 1, alone);
    expect(seen.presses.map(([, x]) => alone.core.names.skills[x as number]?.id)).toEqual(expect.arrayContaining([`${operatorId(data, operator)}_ultimate_skill`, `${operatorId(data, operator)}_${skill}`]));
    expect(alone.core.cutsOwnUltimate(seen)).toEqual([]);
  });

  it("names no press before the one that is there to spend the buff: Avywenna's combo, her battle skill right after it", () => {
    const avywenna = operatorId(data, "Avywenna");
    // Perlica's Electric Infliction lights the combo.
    const perlica = operatorId(data, "Perlica");
    const given = readScenario("examples/avywenna-thunderlances.scenario.json");
    const build = readScenario("examples/typhoeus-arcane-liino-perlica.scenario.json").team.find((x) => x.operator === perlica) as TimelineScenario["team"][number];
    const full = { ...rulesScenario(data, { ...given, team: [...given.team, build] }, 30), startEnergy: { [avywenna]: "full" as const } };
    const two = { scenario: full, core: new RuleFight(data, full) };
    const press = (operator: string, cast: "ultimate" | "combo" | "battle", when: RuleList["rules"][number]["when"]) => ({ when, do: { operator, cast } });
    const seen = play(
      {
        opener: [],
        rules: [
          press("Avywenna", "ultimate", { all: [{ ultimate: "Avywenna" }, { combo: "Avywenna" }] }),
          press("Avywenna", "battle", { not: { since: { operator: "Avywenna", cast: "combo", atLeast: 5 } } }),
          press("Avywenna", "combo", { combo: "Avywenna" }),
          press("Perlica", "battle", { since: { operator: "Perlica", cast: "battle", atLeast: 60 } }),
        ],
      },
      1,
      two,
    );
    const at = (skill: string) => seen.presses.find(([, x]) => x !== null && two.core.names.skills[x]?.id === `${avywenna}_${skill}`)?.[0] as number;
    expect(at("ultimate_skill")).toBeLessThan(at("combo_skill"));
    expect(at("normal_skill")).toBeGreaterThan(at("combo_skill"));
    expect(at("normal_skill") - at("combo_skill")).toBeLessThan(2 * FPS);
    expect(two.core.cutsOwnUltimate(seen)).toEqual([]);
  });

  it("names a buff that is gone 2 s after the press, and without it is on then, to end when it says", () => {
    const seeded: TimelineScenario = { ...scenario, options: { ...scenario.options, seed: 1 }, rotation: [] };
    const rotation = run.presses.flatMap(([at, skill]) => (skill === null ? [] : [{ at, operator: core.names.operators[core.names.skills[skill]?.operator as number] as string, skill: core.names.skills[skill]?.id as string }]));
    const ctx = createContext(data, seeded);
    /** The old engine, which presses what can start on its frame and leaves out the rest. */
    const endOf = (cut: CutUltimate, presses: typeof rotation, frame: number) => {
      let state = init(ctx);
      for (const press of presses.filter(({ at }) => at <= frame)) {
        try {
          const next = apply(ctx, state, press);
          if (next.frame === press.at) state = next;
        } catch (error) {
          if (!(error instanceof EngineError)) throw error;
        }
      }
      return advance(ctx, state, frame).buffs.find((buff) => buff.id === cut.buff && buff.owner === cut.operator && buff.expiresAt > frame)?.expiresAt;
    };
    for (const cut of cuts.filter(({ frame }) => frame < 60 * FPS)) {
      const without = rotation.filter(({ at, operator, skill }) => at < cut.frame || operator !== cut.operator || skill.includes("ultimate"));
      const then = cut.frame + 2 * FPS;
      expect(endOf(cut, rotation, cut.frame - 1)).toBeDefined();
      expect([cut.buff, endOf(cut, rotation, then), endOf(cut, without, then)]).toEqual([cut.buff, undefined, cut.ends]);
    }
  });

  it("holds for the buffs only damage reads because none of them has a condition of its own", () => {
    // A buff that raises a class of damage raises every hit of it (RuleFight.isRaised); one with a condition wouldn't.
    const conditional = Object.values(data.kits.operators).flatMap((kit) =>
      kit.skills.filter(({ kind }) => kind === "ultimate").flatMap(({ skillId }) =>
        [...ultimateBuffs(kit, skillId)]
          .filter((id) => onlyModifiersRead(kit, id) && kit.buffs.find((buff) => buff.id === id)?.modifiers.some((modifier) => "if" in modifier))
          .map((id) => `${kit.operator} ${id}`),
      ),
    );
    expect(conditional).toEqual([]);
  });
});
