// What the lean core refuses, and in which words (docs/design/lean-core.md, principle 9): a kit's feature the compiler
// doesn't know, a compiled fight the core reads otherwise than it was written, and a stop in the middle of a fight.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { LeanCore, USUAL_PLAYER, builtCore, compileFight, compileRules, energyAtStart } from "@efsim/lean";
import { Attr, FPS, type AttrType, type EnemyData, type FoodData, type GameData, type KitApplication, type KitBuff, type KitTrigger, type PolicyCue, type PolicyStep, type RuleList, type TimelineScenario, type ValueExpr } from "@efsim/engine";
import { census, everyKit, readFight, supported } from "../scripts/lean-fights.ts";
import { fightOf } from "../scripts/lean-kits.ts";
import { IDS, gives, hitOf, inflict, play, raises, strike, when, type Act } from "./helpers/lean-rules.ts";
import { objectsOf, placeOf, withLeaf } from "./helpers/lean.ts";
import { testTimeout } from "./helpers/timeout.ts";

builtCore();
const fight = readFight();
const { model, names } = compileFight(fight.data, fight.scenario);
const rules = compileRules(names, fight.list, USUAL_PLAYER);
const energy = energyAtStart(names, fight.scenario);
const load = (changed: object) => new LeanCore(changed).play([1], { rules }, { energy });
const changed = (path: (string | number)[], value: unknown) => withLeaf(model, path, value) as object;

/** An object of a kind that is refused nowhere is tried in so many kits. */
const TRIES = 10;
/** The objects the compiler never takes apart itself, so that a field nobody knows passes. */
const NOT_ITS_OWN: readonly (readonly [place: RegExp, whose: string])[] = [
  [/^equipment$/, "the engine puts the parts of a weapon's or set's kit into its wearer's"],
  [/^operator\.activeConditions/, "the engine puts them in place of the game's own conditions"],
  [/^operator\.assumptions/, "the engine has applied them"],
  [/^scenario\.(team|startEnergy|enemyActions)/, "the engine reads builds, energies and the enemy's attacks"],
  [/\.(if|recipients)\b/, "the engine answers what the build decides; the rest has its own test below"],

  [/\.followsControlled$/, "the engine knows whom such a hit follows, and says its share"],
  [/\.(amount|base|capScale|chance|cooldown|duration|every|fraction|initial|maxStacks|poise|scaleValue|seconds|sp|value)\b/, "the same of values"],
  [/\.fromPotential$/, "the engine looks up the potential of the build in it"],
  [/\.(cooldownFrom|reading|targetCheck|visible)\b/, "describes (gaps.ts)"],
  [/\.on$/, "the engine's own matcher reads it (listeners.ts)"],
];

describe("the core", () => {
  it("names the zone a damage class lacks", () => {
    const { start } = (model as { classes: { start: Record<string, number> }[] }).classes[0] as { start: Record<string, number> };
    expect(Object.keys(start)).toHaveLength(11);
    for (const zone of Object.keys(start)) {
      const others = Object.fromEntries(Object.entries(start).filter(([name]) => name !== zone));
      expect(() => load(changed(["classes", 0, "start"], others))).toThrow(new RegExp(`the zone ${zone} is missing`, "i"));
    }
  });
});

describe("the kit compiler", () => {
  const playing = (act: Partial<Act>) => () => play({ a: { skills: { strike: { kind: "battle", ...act } } } }, []);

  it("refuses a field it doesn't know by the kit's part and the field's name", () => {
    expect(playing({ madeUp: 1 } as object)).toThrow("skill a.strike: skill.madeUp isn't supported");
    expect(playing({ hits: [{ madeUp: 1 } as object] })).toThrow("skill a.strike hit 1: hit.madeUp isn't supported");
  });

  it("refuses a field it doesn't know in every kind of object of a kit, a scenario and a rule list", () => {
    const { data, scenario, list } = fight;
    /** By place, how often such an object passed, until one is refused. */
    const passed = new Map<string, number>();
    const refused = new Set<string>();
    const tryAll = (what: string, whole: object, compile: (changed: object) => void) => {
      for (const path of objectsOf(whole)) {
        const place = what + placeOf(path);
        if (refused.has(place) || passed.get(place) === TRIES) continue;
        try {
          compile(withLeaf(whole, [...path, "madeUp"], 1) as object);
          passed.set(place, (passed.get(place) ?? 0) + 1);
        } catch (error) {
          expect(String(error)).toContain("madeUp");
          refused.add(place);
        }
      }
    };
    const withKit = (part: "operators" | "equipment", id: string, kit: object) => ({ ...data, kits: { ...data.kits, [part]: { ...data.kits[part], [id]: kit } } }) as GameData;
    for (const kit of everyKit(fight).filter((x) => supported(data, x.scenario))) {
      const [{ operator, weapon }] = kit.scenario.team as [TimelineScenario["team"][number]];
      tryAll("operator", data.kits.operators[operator] as object, (changed) => compileFight(withKit("operators", operator, changed), kit.scenario));
      const id = weapon?.id ?? "";
      if (data.kits.equipment[id]) tryAll("equipment", data.kits.equipment[id], (changed) => compileFight(withKit("equipment", id, changed), kit.scenario));
    }
    tryAll("scenario", scenario, (changed) => compileFight(data, changed as TimelineScenario));
    tryAll("list", list, (changed) => compileRules(names, changed as RuleList, USUAL_PLAYER));
    const never = [...passed.keys()].filter((place) => !refused.has(place));
    expect(never.filter((place) => !NOT_ITS_OWN.some(([known]) => known.test(place)))).toEqual([]);
    expect(NOT_ITS_OWN.filter(([known]) => !never.some((place) => known.test(place)))).toEqual([]);
  }, testTimeout(240_000));

  it("refuses a field it doesn't know in a condition or a value the fight decides", () => {
    const buffs: KitBuff[] = [{ id: "own", label: "own", target: "self", modifiers: [] }];
    const under = (condition: object) => () => play({ a: { buffs, skills: { strike: { kind: "battle", hits: [{ applies: [{ kind: "vulnerable", if: condition as { controlled: true } }] }] } } } }, []);
    expect(under({ enemyVulnerable: 2, madeUp: 1 })).toThrow("condition enemyVulnerable.madeUp isn't supported");
    expect(under({ all: [{ atLeast: 2, buffLayers: "own", madeUp: 3 }] })).toThrow("condition buffLayers.madeUp isn't supported");
    expect(playing({ hits: [{ scaleValue: { consumed: true, madeUp: 1 } as { consumed: true } }] })).toThrow("value consumed.madeUp isn't supported");
    const raised = { ...raises("own", 0), modifiers: [{ attr: Attr.Def, value: 9 }] };
    const strikes: Act = { kind: "battle", hits: [{ base: { attr: Attr.Def, madeUp: 1 } as { attr: AttrType } }] };
    expect(() => play({ a: { buffs: [raised], skills: { strikes }, triggers: [when("own", { event: "cast" }, gives("own"))] } }, [])).toThrow("value attr.madeUp isn't supported");
    const left = { ...raises("left", 0), modifiers: [{ zone: "damageBonus", value: { eventRemaining: true, madeUp: 1 } as { eventRemaining: true } }] } as const;
    const ended = when("left", { event: "buffEnded", buff: "own" }, gives("left"));
    expect(() => play({ a: { buffs: [raises("own", 1), left], triggers: [when("own", { event: "cast" }, gives("own")), ended] } }, [])).toThrow("value eventRemaining.madeUp isn't supported");
    const takes: Act = { kind: "ultimate", takesControl: true };
    const whoever = { controlled: true, madeUp: 1 } as { controlled: true };
    expect(() => play({ b: { skills: { takes, strike: { kind: "battle", hits: [{ if: whoever }] } } } }, [])).toThrow("condition controlled.madeUp isn't supported");
  });

  it("refuses what a rule of the core would be needed for", () => {
    expect(playing({ hits: [{ applies: [{ kind: "physicalStatus", status: "crush", forced: true }] }] })).toThrow("a forced crush isn't supported");
    const both = { value: 2, if: { all: [{ consumedAtLeast: 1 }, { enemyVulnerable: 1 }] } };
    expect(playing({ hits: [{ extraScale: [both] }] })).toThrow("condition enemyVulnerable read as the event happens isn't supported");
    const push: Act = { kind: "battle", hits: [{ poiseOnly: true, poise: 1, gains: [{ stack: "own", amount: 1 }] }] };
    expect(() => play({ a: { skills: { push }, stacks: [{ id: "own", label: "own", max: 1 }] } }, [])).toThrow("a hit that only staggers and gives something isn't supported");
    expect(playing({ hits: [{ applies: (["fire", "cryst", "fire"] as const).map((element) => inflict(element)) }] })).toThrow("three inflictions of one hit isn't supported");
    const jumps = [{ at: 10, to: 20 }, { at: 10, to: 30 }].map((jump) => ({ ...jump, conditional: false }));
    expect(playing({ timing: { jumps } })).toThrow("two jumps on one frame without a condition isn't supported");
  });

  it("refuses a status of a level there isn't, and one whose level the fight says stops the fight by its name", () => {
    const noLevel = "a status of no level or stacks, or more than 4 isn't supported";
    const ofLevel = (level: number): KitApplication[] => [inflict("fire", level), { kind: "vulnerable", stacks: level }, { kind: "forcedReaction", status: "combustion", level }];
    for (const what of [0, 5].flatMap(ofLevel)) expect(playing({ hits: [{ applies: [what] }] })).toThrow(noLevel);
    const counting = (stacks: number) => (application: (level: ValueExpr) => KitApplication) => () =>
      play({ a: { skills: { strike: { kind: "battle", hits: [{ applies: [application({ stackCount: "own" })] }] } }, stacks: [{ id: "own", label: "own", max: 9, initial: stacks }] } }, [[0, "a.strike"]]);
    const inflicts = (stacks: ValueExpr): KitApplication => ({ kind: "infliction", element: "fire", stacks });
    const forces = (level: ValueExpr): KitApplication => ({ kind: "forcedReaction", status: "combustion", level });
    expect(counting(0)(inflicts)).toThrow("operator 0 applies a status of 0 stacks or levels on frame 5");
    expect(counting(5)(forces)).toThrow("operator 0 applies a status of 5 stacks or levels on frame 5");
    expect(counting(0)(forces)).not.toThrow();
  });

  it("refuses buffs in a stack group that the core has no rule for", () => {
    const giving = (more: Partial<KitBuff>) => () => {
      const own: KitBuff = { ...raises("own", 0, { modifiers: [{ zone: "damageBonus", value: { stackCount: "n" } }] }), stackGroup: "group", priority: { from: "kit", value: { stackCount: "n" } }, ...more };
      const ticks = when("ticks", { event: "buffTick", buff: "own" }, { kind: "hits", hits: [hitOf("ticks", { frames: [0] })] }, { skill: "a.none" });
      return play({ a: { skills: { strike, none: { kind: "battle", hits: [] } }, stacks: [{ id: "n", label: "n", max: 3 }], buffs: [own], triggers: [when("own", { event: "cast" }, gives("own")), ticks] } }, []);
    };
    expect(giving({ instances: 2 })).not.toThrow();
    expect(giving({ maxStacks: 2 })).toThrow("layers in a stack group whose value the fight says isn't supported");
    expect(giving({ instances: 2, consumedBy: ["battle"] })).toThrow("a stack group or instances a cast uses up isn't supported");
    expect(giving({ instances: 1, every: 1, tickOnApply: true })).not.toThrow();
    expect(giving({ instances: 2, every: 1, tickOnApply: true })).toThrow("a hit at the start of one of several in a stack group isn't supported");
  });

  it("refuses to repeat what opened a combo's window where that can be what it doesn't repeat", () => {
    const again: Act = { kind: "combo", hits: [{ applies: [{ kind: "infliction", element: "window" }] }] };
    const openedOn = (on: KitTrigger["on"]) => () => play({ a: { skills: { again }, triggers: [when("light", on, { kind: "openCombo" })] } }, []);
    expect(openedOn({ event: "inflictionApplied" })).not.toThrow();
    expect(openedOn({ event: "burst" })).toThrow("a repeated event that is no infliction or physical status isn't supported");
  });

  it("refuses the end of a combo's cooldown where the core couldn't tell it", () => {
    const again: Act = { kind: "combo", cooldown: 1 };
    const [ended, lights] = [when("ended", { event: "comboCooldownEnded" }, gives("own")), when("light", { event: "cast" }, { kind: "openCombo" })];
    const faster = raises("own", 0, { modifiers: [{ attr: Attr.ComboSkillCooldownRecoveryScalar, value: 1 }] });
    const waits = (triggers: readonly KitTrigger[], own: KitBuff = raises("own", 0.5)) => () => play({ a: { skills: { again }, buffs: [own], triggers: [ended, ...triggers] } }, []);
    expect(waits([lights])).not.toThrow();
    expect(waits([])).toThrow("the end of a combo's cooldown without its operator's own window alone isn't supported");
    expect(waits([when("light", { event: "cast" }, { kind: "openCombo", skills: ["a.again"] })])).toThrow("the end of a combo's cooldown without its operator's own window alone isn't supported");
    expect(waits([lights], faster)).toThrow("the end of a cooldown that a buff of its operator's makes faster isn't supported");
  });

  it("refuses a food that ends before the fight", () => {
    const { data, scenario } = fight;
    const [eaten] = Object.values(data.foods ?? {}) as [FoodData];
    const team = scenario.team.map((build, i) => (i === 0 ? { ...build, food: eaten.id } : build));
    const lasting = (duration: number) => () => compileFight({ ...data, foods: { [eaten.id]: { ...eaten, duration } } }, { ...scenario, team, durationFrames: 60 * FPS });
    expect(lasting(60)).not.toThrow();
    expect(lasting(59)).toThrow("the scenario: food that ends before the fight isn't supported");
  });

  it("refuses an enemy without a Stagger bar, and one without attributes at its level", () => {
    const { data, scenario } = fight;
    const id = scenario.target.enemy;
    const against = (change: object, level = 90) => () => compileFight({ ...data, enemies: { ...data.enemies, [id]: { ...(data.enemies[id] as EnemyData), ...change } } }, { ...scenario, target: { ...scenario.target, level } });
    expect(against({})).not.toThrow();
    expect(against({ staticAttrs: { ...data.enemies[id]?.staticAttrs, 20: 0 } })).toThrow(`${id}: an enemy without a Stagger bar isn't supported`);
    expect(against({ levels: [] })).toThrow(`${id}: an enemy without attributes at level 90 isn't supported`);
  });

  it("says whose buff changes an attribute that a buff's own numbers read", () => {
    const reading: KitBuff = { ...raises("own", 0), modifiers: [{ zone: "amp", value: { attr: Attr.Def } }] };
    const raising = raises("theirs", 0, { target: "team", modifiers: [{ attr: Attr.Def, value: 1 }] });
    const acts = (id: string) => [when(id, { event: "cast" }, gives(id))];
    const both = { a: { buffs: [reading], triggers: acts("own"), skills: { strike: { kind: "battle" } } }, b: { buffs: [raising], triggers: acts("theirs"), skills: { strike: { kind: "battle" } } } } as const;
    expect(() => play(both, [])).toThrow(/^ {2}(\w+) buff own: a value of an attribute changed by (?!\1)\w+ buff theirs isn't supported$/m);
  });

  it("refuses by its name each thing of a fight it has no rule for", () => {
    const { data, scenario } = fight;
    const { options, target } = scenario;
    const refused: readonly (readonly [change: object, lacks: string])[] = [
      ...([
        ["eny_0048_hvybow_tower025", "the stage's buff on the team"],
        ["eny_0075_lbroshan_tower024", "the stage's own rules on statuses"],
        ["eny_0133_inklion_tower022", "the stage's own Stagger on the enemy"],
        ["eny_0082_hsbear_hdg018", "the enemy's shield that halves damage"],
        ["eny_0090_wgabyss_hdg011", "the enemy's break phase"],
        ["eny_0127_bigents", "the enemy's shield that lets no damage through"],
        ["eny_0129_slwood_hdg033", "the enemy's shield that lets no damage through"],
      ] as const).map(([enemy, lacks]) => [{ target: { ...target, enemy } }, `${enemy}: ${lacks}`] as const),
      [{ options: { ...options, dodge: { chance: 1 } } }, "the scenario: option.dodge"],
      [{ options: { ...options, landedCounts: "most" } }, "the scenario: option.landedCounts"],
      [{ options: { ...options, crit: "rolled" } }, "the scenario: crit mode rolled"],
      [{ options: { ...options, teammateAttacks: false } }, "the scenario: teammates that don't attack"],
      [{ options: { ...options, modifiers: [{ zone: "amp", value: 1, source: "test" }] } }, "the scenario: fight-wide modifiers"],
      [{ options: { ...options, assume: { "sp-start": "full" } } }, "the scenario: engine reading sp-start=full"],
      ...["attack", "charge", "enrage", "revival", "breakPhase", "recover"].map((kind) => [{ enemyActions: [{ kind, at: [30] }] }, `the scenario: an enemy action ${kind} at a time of its own`] as const),
      ...["startStacks", "enemyHp", "enemyAway", "clockHolds", "damageFactors", "stageSp", "keepInputs"].map((field) => [{ [field]: [] }, `the scenario: scenario.${field}`] as const),
    ];
    for (const [change, lacks] of refused) expect(() => compileFight(data, { ...scenario, ...change })).toThrow(`${lacks} isn't supported`);
  });

  it("refuses what it doesn't know of a rule list, in the list, a rule or a step", () => {
    const [si] = names.operators as [string];
    const other = names.operators.find((_, i) => i !== names.controlled) as string;
    const list = (when: PolicyCue, step: PolicyStep, more: object = {}) => () => compileRules(names, { opener: [], rules: [{ when, do: step }], ...more }, USUAL_PLAYER);
    const press: PolicyStep = { operator: si, cast: "battle" };
    expect(list({ staggered: true }, press)).not.toThrow();
    expect(list({ staggered: true }, press, { filler: "dive" })).toThrow("the rule list: filler dive");
    expect(list({ staggered: true }, press, { madeUp: 1 })).toThrow("the rule list: list.madeUp");
    expect(list({ staggered: true }, { ...press, madeUp: 1 } as PolicyStep)).toThrow("rule 1: step.madeUp");
    expect(list({ staggered: true }, { operator: other, cast: "basic" })).toThrow(`rule 1: a basic attack of ${other}, whom the player doesn't control`);
    expect(list({ staggered: true }, { ...press, shows: "Made up" })).toThrow("that shows Made up, no skill of theirs");
    expect(list({ staggered: true }, { operator: names.operators[names.controlled] as string, cast: "dive" })).toThrow("rule 1: a dive press isn't supported");
    expect(list({ attack: { within: 1 } }, press)).toThrow("rule 1: cue attack isn't supported");
    expect(list({ rhythm: { within: 1 } }, press)).toThrow("rule 1: cue rhythm isn't supported");
    for (const status of ["lift", "knockdown", "crush"] as const) expect(list({ status }, press)).toThrow(`rule 1: cue status ${status} isn't supported`);
    expect(list({ statusLevel: { status: "breach", atLeast: 2 } }, press)).toThrow("rule 1: cue status breach isn't supported");
    expect(list({ buff: { operator: si, buff: "made_up" } }, press)).toThrow("rule 1: buff made_up of");
    expect(list({ stacks: { operator: si, stack: "made_up", atLeast: 1 } }, press)).toThrow("rule 1: stacks made_up of");
    const either: PolicyCue = { any: [{ staggered: true }, { sp: { atLeast: 100 } }] };
    expect(list({ all: Array.from({ length: 5 }, () => either) }, press)).not.toThrow();
    expect(list({ all: Array.from({ length: 6 }, () => either) }, press)).toThrow("rule 1: a cue with more than 32 ways to meet it");
  });

  it("takes every kit there is or says what it lacks for it", () => {
    const kits = [...census(fight)];
    expect(kits.length).toBeGreaterThan(140);
    expect(kits.filter(([, lacks]) => lacks.size === 0).length).toBeGreaterThan(60);
  });
});

describe("the border", () => {
  it("refuses a field the core doesn't have, one it misses and a word it doesn't know, each by its place", () => {
    const { controlled: _controlled, ...without } = model as Record<string, unknown>;
    expect(() => load(changed(["enemy", "madeUp"], 1))).toThrow(/the lean core stopped: .*enemy.*madeUp/s);
    expect(() => load(without)).toThrow(/the lean core stopped: .*controlled/s);
    expect(() => load(changed(["skills", 0, "kind"], "madeUp"))).toThrow(/the lean core stopped: .*skills\[0\]\.kind.*madeUp/s);
  });

  it("refuses a number that is none before it crosses", () => {
    expect(() => load(changed(["sp", "max"], Number.NaN))).toThrow("the compiled fight has NaN at max");
    expect(() => load(changed(["sp", "max"], undefined))).toThrow("the compiled fight has undefined at max");
  });

  it("refuses a start of too few or too many operators before the fight begins", () => {
    const core = new LeanCore(model);
    for (const wrong of [energy.slice(1), [...energy, 0], []]) {
      const refused = /the lean core stopped: .*the energy at the start isn't one number for each operator/s;
      expect(() => core.play([1], { presses: [] }, { energy: wrong })).toThrow(refused);
      expect(() => core.branch({ seed: 1, energy: wrong, list: rules, cues: rules, moments: [], horizons: [] })).toThrow(refused);
    }
  });

  it("says why a fight stopped, and plays the next one as if nothing had happened", () => {
    const core = new LeanCore(model);
    const before = core.play([1], { rules }, { energy });
    expect(() => core.play([1], { presses: [[0, 9999]] }, { energy })).toThrow(/the lean core stopped: .*out of bounds/s);
    expect(core.play([1], { rules }, { energy })).toEqual(before);
    expect(() => core.play([1], { presses: [[9, 0], [3, 0]] }, { energy })).toThrow("a press at frame 3 comes after frame 9 or the fight's end");
  });
});

describe("the numbers an operator's hits start from", () => {
  it("have nothing of a teammate's in them, for the whole fight either: that raises the hits, by its name", () => {
    const zones = ["damageBonus", "amp", "critRate", "critDamage", "damageTaken", "ignoreResistance", "multiplicative", "atk"] as const;
    const { duration: _, ...lasting } = raises("lasting", 0, { target: "team", modifiers: zones.map((zone) => ({ zone, value: 0.2 })) });
    const played = (buffs: readonly KitBuff[]) => {
      const { data, scenario } = fightOf({ a: { skills: { strike } }, b: { buffs, triggers: buffs.map(({ id }) => when(id, { event: "fightStart" }, gives(id))) } }, { durationFrames: 89 });
      const compiled = compileFight(data, scenario);
      const { classes, hits } = compiled.model as { readonly classes: readonly { readonly operator: number; readonly start: object; readonly againstStaggered: number }[]; readonly hits: readonly { readonly operator: number; readonly damage: object }[] };
      const starts = { classes: classes.filter((x) => x.operator === 0).map((x) => [x.start, x.againstStaggered]), hits: hits.filter((x) => x.operator === 0).map((x) => x.damage) };
      const { landings = [] } = new LeanCore(compiled.model).playOne(1, { presses: [[0, 0]] }, { energy: energyAtStart(compiled.names, scenario), record: true, looks: true }).statistics.record ?? {};
      return { starts, givers: landings.map(({ raises: of }) => [...new Set(of.map(({ by }) => (typeof by === "object" ? `${compiled.names.buffs[by.buff]?.owner} ${compiled.names.buffs[by.buff]?.id}, ${of.length} raises` : by)))]) };
    };
    const [without, under] = [played([]), played([lasting])];
    expect(without.starts.classes.length * without.starts.hits.length).toBeGreaterThan(0);
    expect(under.starts).toEqual(without.starts);
    expect(without.givers).toEqual([[]]);
    expect(under.givers).toEqual([[`${IDS.b} lasting, ${zones.length} raises`]]);
  });
});
