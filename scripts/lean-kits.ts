// Made-up kits for the lean core beside the engine: two operators without weapon, gear or potentials, "a" whom the player
// controls and "b" beside them, whose skills, buffs and triggers whoever makes them writes: a rule's test
// (tests/helpers/lean-rules.ts) or chance (lean-made-up.ts).
//
// A skill whose test says nothing else lasts 30 frames, lets the next press in after 20 and hits on 5 (`plain`); a combo's
// icon is up for 6 s. The kit compiler refuses a buff nothing gives and a stack nothing gains, here too: `never` gives it.
import { createContext, type ArtsElement, type GameData, type KitApplication, type KitBuff, type KitHit, type KitSkill, type KitTrigger, type OperatorKit, type SkillData, type SkillTiming, type SkillType, type StackDef, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compareFight, compileFight, energyAtStart, engineReplay, pressesOf, type Names, type Presses as CorePresses, type Report } from "@efsim/lean";
import { readFight } from "./lean-fights.ts";

export type Name = "a" | "b";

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
/** A trigger that is there and never acts. */
export const never = (id: string, action: KitTrigger["do"][number]): KitTrigger => when(`never ${id}`, { event: "fightStart" }, action, { if: { enemyVulnerable: 4 } });
export const gives = (buff: string) => ({ kind: "buff", buff }) as const;
export const inflict = (element: ArtsElement, stacks = 1): KitApplication => ({ kind: "infliction", element, stacks });
export const onCast = (kind: "battle" | "combo" | "ultimate"): KitTrigger["on"] => ({ event: "cast", kinds: [kind] });

/** What a test's fight has of its own beside the example's enemy and options. */
export type More = Partial<Omit<TimelineScenario, "options" | "target">> & { readonly options?: Partial<TimelineScenario["options"]>; readonly target?: Partial<TimelineScenario["target"]> };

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
export function fightOf(kits: Partial<Record<Name, Kit>>, more: More): { readonly data: GameData; readonly scenario: TimelineScenario } {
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

/** Skills by the frame each is pressed on ("a.strike"). */
export type Presses = readonly (readonly [frame: number, skill: string])[];

export const rotationOf = (presses: Presses) => presses.map(([at, skill]) => ({ at, skill, operator: IDS[skill.slice(0, 1) as Name] }));

export interface PlayedByBoth {
  readonly data: GameData;
  readonly model: object;
  readonly by: { readonly presses: CorePresses };
  /** What the operators start with. */
  readonly energy: readonly number[];
  readonly names: Names;
  readonly report: Report;
  /** Where the engine and the core come to something else. */
  readonly problems: readonly string[];
}

/** Both engines play the presses, whatever a press would wait for. */
export function playBoth(kits: Partial<Record<Name, Kit>>, presses: Presses, more: More = {}): PlayedByBoth {
  const { data, scenario } = fightOf(kits, more);
  const { model, names } = compileFight(data, scenario);
  const rotation = rotationOf(presses);
  const by = { presses: pressesOf(names, rotation) };
  const energy = energyAtStart(names, scenario);
  const report = new LeanCore(model, "checked").playOne(1, by, { energy, record: true, looks: true, endState: true });
  return { data, model, by, energy, names, report, problems: compareFight(engineReplay(createContext(data, scenario), rotation), report, names).problems };
}
