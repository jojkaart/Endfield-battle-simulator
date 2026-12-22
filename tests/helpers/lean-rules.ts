// Made-up kits for a rule's test (tests/lean-rules.test.ts, tests/lean-player.test.ts): two operators without weapon,
// gear or potentials, "a" whom the player controls and "b" beside them, whose skills, buffs and triggers a test writes.
// Played by the lean core and by the engine; both must come to the same landings and state.
import { createContext, playRules, type ArtsElement, type GameData, type KitApplication, type KitBuff, type KitHit, type KitSkill, type KitTrigger, type OperatorKit, type PolicyRule, type PolicyStep, type RuleList, type SkillData, type SkillTiming, type SkillType, type StackDef, type TimelineScenario } from "@efsim/engine";
import { ComparedFight, LeanCore, compareFight, compileFight, compileRules, engineReplay, pressesOf, type Player } from "@efsim/lean";
import { expect } from "vitest";
import { readFight } from "../../scripts/lean.ts";

type Name = "a" | "b";

/** A skill as a test writes it: what it leaves out is `plain`'s. */
export interface Act extends Omit<Partial<KitSkill>, "hits" | "skillId"> {
  readonly kind: SkillType;
  /** Each with the frame it lands on (default 5); 100% ATK of Physical unless it says otherwise. */
  readonly hits?: readonly (Partial<KitHit> & { readonly at?: number })[];
  /** Its skill group (default its kind). */
  readonly group?: SkillType;
  readonly timing?: Partial<SkillTiming>;
  /** The numbers its keys name. */
  readonly values?: Readonly<Record<string, number>>;
  readonly sp?: number;
  readonly energy?: number;
  /** In seconds. */
  readonly cooldown?: number;
}

export interface Kit {
  /** By name: a skill's id is the operator's and its name ("a.strike"). */
  readonly skills?: Readonly<Record<string, Act>>;
  readonly buffs?: readonly KitBuff[];
  readonly stacks?: readonly StackDef[];
  readonly triggers?: readonly KitTrigger[];
  readonly statusTweaks?: OperatorKit["statusTweaks"];
  /** More of an attribute in its panel, by the attribute's number. */
  readonly panel?: Readonly<Record<number, number>>;
}

export const strike: Act = { kind: "battle" };
/** An operator's own buff of 2 s that raises their damage. */
export const raises = (id: string, value: number, more: Partial<KitBuff> = {}): KitBuff => ({ id, label: id, target: "self", duration: 2, modifiers: [{ zone: "damageBonus", value }], ...more });
/** A trigger on what its operator does. */
export const when = (id: string, on: KitTrigger["on"], action: KitTrigger["do"][number], more: Partial<KitTrigger> = {}): KitTrigger => ({ id, on, by: "self", do: [action], ...more });
export const gives = (buff: string) => ({ kind: "buff", buff }) as const;
export const inflict = (element: ArtsElement, stacks = 1): KitApplication => ({ kind: "infliction", element, stacks });
export const onCast = (kind: "battle" | "combo" | "ultimate"): KitTrigger["on"] => ({ event: "cast", kinds: [kind] });

/** What a test's fight has of its own beside the example's enemy and options. */
type More = Partial<Omit<TimelineScenario, "options" | "target">> & { readonly options?: Partial<TimelineScenario["options"]>; readonly target?: Partial<TimelineScenario["target"]> };

/** Its frame; the hit by its skill or trigger and its place ("a.strike 1"), or the status whose damage it is; what it does against a hit of 100% ATK without a modifier. */
export type Landed = readonly [frame: number, what: string, damage: number];

/** The parts of the core's state a rule's test looks at. */
export interface EndState {
  readonly buffs: { readonly active: readonly { readonly ends: number }[] };
  readonly sp: { readonly amount: number; readonly returned: number };
  readonly energy: { readonly amounts: readonly number[] };
  readonly stacks: { readonly counts: readonly number[] };
  readonly stagger: { readonly bar: number; readonly staggered_until: number | null };
  readonly statuses: {
    readonly infliction: { readonly element: string; readonly stacks: number; readonly ends: number } | null;
    readonly vulnerable: { readonly stacks: number; readonly ends: number } | null;
    readonly reactions: readonly ({ readonly level: number; readonly ends: number } | null)[];
    readonly breach: { readonly level: number; readonly ends: number } | null;
  };
}

const fight = readFight();
const [first, second] = fight.scenario.team.map((build) => build.operator).sort() as [string, string];
export const IDS: Readonly<Record<Name, string>> = { a: first, b: second };
/** The game's numbers for a skill's kind (SkillTiming.specification). */
const SPECIFICATION: Readonly<Record<SkillType, number>> = { basic: 1, battle: 3, combo: 4, ultimate: 5 };

/** The game's number for a modifier that adds to an attribute. */
const ADDS = 0;

function plain(kind: SkillType): SkillTiming {
  return { durationFrames: 30, exclusiveFrames: 20, windows: [], channels: [], specification: SPECIFICATION[kind], keepsChain: false, slowdowns: [], jumps: [], ends: [] };
}

function skillData(id: string, act: Act): SkillData {
  const [costType, costValue] = act.energy === undefined ? [1, act.sp ?? 0] : [0, act.energy];
  const levels = [{ level: 1, blackboard: { atk_scale: 1, ...act.values }, coolDown: act.cooldown ?? 0, costType, costValue }];
  return { id, levels, fileLoaded: true, timing: { ...plain(act.kind), ...act.timing }, defaults: {}, spKinds: {}, spSources: {}, statModifiers: [] };
}

/** A hit as a test writes it, for a skill's own or a trigger's. */
export function hitOf(id: string, { at, ...hit }: Partial<KitHit> & { readonly at?: number } = {}): KitHit {
  return { id, label: id, scale: hit.scaleValue === undefined ? ["atk_scale"] : [], count: 1, events: [], damageType: "battle", element: "physical", frames: [at ?? 5], ...hit };
}

function kitOf(data: GameData, name: Name, { skills = {}, buffs = [], stacks = [], triggers = [], statusTweaks = [] }: Kit): { readonly kit: OperatorKit; readonly skills: Readonly<Record<string, SkillData>> } {
  const compiled = Object.entries(skills).map(([skill, act]) => {
    const { hits = [{}], group: _group, timing: _timing, sp: _sp, energy: _energy, cooldown: _cooldown, values: _values, ...rest } = act;
    const id = `${name}.${skill}`;
    return { ...rest, skillId: id, label: id, hits: hits.map((hit, i) => hitOf(String(i + 1), { damageType: act.kind, ...hit })) };
  });
  const byId = Object.fromEntries(Object.entries(skills).map(([skill, act]) => [`${name}.${skill}`, skillData(`${name}.${skill}`, act)]));
  const { [`${IDS[name]}.numbers`]: _none, ...known } = data.skills;
  return { kit: { operator: IDS[name], stacks, buffs, triggers, statusTweaks, skills: compiled }, skills: { ...known, ...byId } };
}

/** A fight with these kits, as the engine and the kit compiler take it. */
function fightOf(kits: Partial<Record<Name, Kit>>, more: More): { readonly data: GameData; readonly scenario: TimelineScenario } {
  const { data, scenario } = fight;
  const made = (["a", "b"] as const).map((name) => ({ name, id: IDS[name], ...kitOf(data, name, kits[name] ?? {}) }));
  const kinds = (name: Name) => Object.fromEntries(Object.entries(kits[name]?.skills ?? {}).map(([skill, act]) => [`${name}.${skill}`, act.group ?? act.kind]));
  const node = (panel: Kit["panel"] = {}) => ({ nodeId: "panel", breakStage: 0, modifiers: Object.entries(panel).map(([attr, value]) => ({ attr: Number(attr), slot: ADDS, target: 0, value })) });
  // Both of the same stats, so that one unit measures the damage of either.
  const operators = made.map(({ id, name }) => [id, { ...data.operators[IDS.a], id, talentNodes: [], attributeNodes: [node(kits[name]?.panel)], skillGroups: kinds(name) }]);
  const team = made.map(({ id }) => ({ operator: id, level: 90, promotion: 4, potential: 0, skillLevels: { basic: 1, battle: 1, combo: 1, ultimate: 1 }, gear: [] }));
  const written = {
    ...data,
    skills: Object.assign({}, ...made.map((x) => x.skills)) as GameData["skills"],
    operators: { ...data.operators, ...Object.fromEntries(operators) } as GameData["operators"],
    kits: { ...data.kits, operators: { ...data.kits.operators, ...Object.fromEntries(made.map(({ id, kit }) => [id, kit])) } },
  };
  const { target, options } = scenario;
  return { data: written, scenario: { durationFrames: 600, rotation: [], team, controlled: IDS.a, ...more, target: { ...target, ...more.target }, options: { ...options, ...more.options } } as unknown as TimelineScenario };
}

/** Every fight played here so far, for whoever changes them (tests/slow/lean-mutations.test.ts). */
export const madeUpFights: { readonly model: object; readonly by: Player }[] = [];

/** Both engines play the presses, whatever a press would wait for; they must agree on every landing and the end state. */
export function play(kits: Partial<Record<Name, Kit>>, presses: readonly (readonly [frame: number, skill: string])[], more: More = {}): { readonly landed: Landed[]; readonly state: EndState } {
  const { data, scenario } = fightOf(kits, more);
  const { model, names } = compileFight(data, scenario);
  const rotation = presses.map(([at, skill]) => ({ at, skill, operator: IDS[skill.slice(0, 1) as Name] }));
  const by = { presses: pressesOf(names, rotation) };
  madeUpFights.push({ model, by });
  const report = new LeanCore(model).play([1], by, { landings: true, endState: true });
  expect(compareFight(engineReplay(createContext(data, scenario), rotation), report, names).problems).toEqual([]);
  const landed = (report.statistics.landings ?? []).map(({ frame, source, damage }): Landed => {
    const what = "hit" in source ? hitName(names.hits[source.hit]) : statusName(names.classes[source.status]);
    return [frame, what, Number((damage / UNIT).toFixed(4))];
  });
  return { landed, state: report.endState as EndState };
}

/** Both engines press each step as soon as it can start; the frames it did, which they must agree on. */
export function press(kits: Partial<Record<Name, Kit>>, steps: readonly (readonly [Name, PolicyStep["cast"]])[], more: More = {}): string[] {
  return follow(kits, { opener: steps.map(([operator, cast]) => ({ operator, cast })) }, more).presses;
}

/** A rule list for made-up kits: its operators are "a" and "b", a skill's label is its id. */
export interface Rules {
  readonly opener?: readonly PolicyStep[];
  readonly rules?: readonly PolicyRule[];
}

/** Both engines follow a rule list; what was pressed and when ("15 a.strike"), and how often the player gave up. */
export function follow(kits: Partial<Record<Name, Kit>>, { opener = [], rules = [] }: Rules, more: More = {}): { readonly presses: string[]; readonly givenUp: number } {
  const { data, scenario } = fightOf(kits, more);
  // Operators are the only values of a list that are a name alone.
  const named = (key: string, value: unknown) => (key !== "shows" && (value === "a" || value === "b") ? IDS[value] : value);
  const list = JSON.parse(JSON.stringify({ opener, rules }), named) as RuleList;
  const fight = new ComparedFight(data, scenario, list);
  madeUpFights.push({ model: fight.compiled.model, by: { rules: compileRules(fight.compiled.names, list) } });
  expect(fight.compare(1).problems).toEqual([]);
  const run = playRules(data, scenario, list, { seed: 1 });
  return { presses: run.rotation.map(({ at, skill }) => `${at} ${skill}`), givenUp: run.givenUp.length };
}

/** What a hit of 100% ATK does without a modifier. */
const UNIT = 312.58810258171377;

function hitName(hit: { readonly operator: string; readonly skillId: string; readonly hitId: string } | undefined): string {
  if (!hit) return "nothing";
  return `${hit.skillId.replace(IDS.a, "a").replace(IDS.b, "b")} ${hit.hitId}`;
}

function statusName(status: { readonly operator: number; readonly kind: string; readonly element: string } | undefined): string {
  return status ? `${"ab"[status.operator]} ${status.kind} ${status.element}` : "nothing";
}
