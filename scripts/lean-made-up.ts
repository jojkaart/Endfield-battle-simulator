// Fights of kits made up at random, for the lean core against the engine (`node scripts/lean.ts random --made-up`): what a
// hit does to the enemy, and what kits give: buffs of every form, stacks, attributes, SP, ultimate energy, cooldowns.
// Real kits seldom meet in the ways these do. One that differs is made as small as it can be, which is then nearly the
// test to write. What skills and triggers do to when things happen has fights of its own (lean-made-up-paths.ts); what
// kits seldom ask of a trigger is added to some of either (lean-made-up-options.ts).
//
// Left out, as the two differ there or may (docs/design/lean-core.md, "Meant differences"):
// - triggers that apply something to the enemy; `--applying` puts them in;
// - a condition on what a buff adds to ATK or Arts Intensity;
// - what acts before the damage of a hit with a Lift, Knock Down or Crush that Shatters: the hit's own buff, a trigger on
//   the Shatter; and a debuff conditional on the Solidification it ends;
// - stops that overlap;
// - a buff worth more by what another trigger on its event changes, and a trigger that takes from a stack others wait for.
// Known, but rare: what a trigger takes from the Arts Intensity as a Breach is made (the same section). `MEANT` has the
// seeds found so far.
import { Attr, type ArtsElement, type KitApplication, type KitBuff, type KitBuffModifier, type KitHit, type KitTrigger, type PhysicalStatus, type ValueExpr } from "@efsim/engine";
import { ComparedFight, USUAL_PLAYER, Unsupported, type Run } from "@efsim/lean";
import { IDS, fightOf, gives, inflict, never, onCast, playBoth, raises, when, type Act, type Kit, type Name, type Presses } from "./lean-kits.ts";
import { controlFight } from "./lean-made-up-control.ts";
import { withOptions } from "./lean-made-up-options.ts";
import { pathsFight } from "./lean-made-up-paths.ts";
import { drawsFrom, oneOf, playSeeds, type Draw, type Meant, type PlayedFight } from "./lean-random.ts";

export interface MadeUp {
  readonly kits: Readonly<Record<Name, Kit>>;
  readonly presses: Presses;
  readonly frames: number;
  readonly controlImmune: boolean;
  /** Each press comes as soon as it can after the one before, whatever its frame here; its button decides the skill. */
  readonly inTurn: boolean;
}

/** What the fights are about: `applying`, also with triggers that apply something to the enemy; `paths`, casts' paths; `control`, whom the player controls. */
export const ABOUTS = ["hits", "applying", "paths", "control"] as const;
export type About = (typeof ABOUTS)[number];

type Hit = NonNullable<Act["hits"]>[number];
type Condition = NonNullable<KitHit["if"]>;

const ELEMENTS: readonly ArtsElement[] = ["fire", "pulse", "cryst", "natural"];
const REACTIONS = ["combustion", "electrification", "solidification", "corrosion"] as const;
const PHYSICAL: readonly PhysicalStatus[] = ["crush", "breach", "lift", "knockdown"];
const LEVELS = [1, 2, 3, 4] as const;
const BUFFS = ["b0", "b1", "b2", "b3", "b4"] as const;
/** The team's, for one operator at a time. */
const FOR_ONE = "one's";
const STACK = "stack";
const PRESSES = 26;
/** Frames after a combo's or an ultimate's press in which its stop runs. */
const STOP = 30;

/** Draws the parts of kits. */
class Maker {
  private readonly draw: Draw;
  private readonly applying: boolean;

  constructor(draw: Draw, applying: boolean) {
    this.draw = draw;
    this.applying = applying;
  }

  fight(): MadeUp {
    const kits = this.kits();
    let at = 0;
    const presses = Array.from({ length: PRESSES }, () => {
      const skill = this.one(["x", "x", "y", "y", "y", "z", "u"]);
      at += this.one([4, 10, 16, 22, 40]);
      const press = [at, `${this.one(["a", "b"])}.${skill}`] as const;
      if (skill === "z" || skill === "u") at += STOP;
      return press;
    });
    return { kits, presses, frames: at + 60, controlImmune: this.often(30), inTurn: false };
  }

  /** Two operators with buffs and triggers alike and skills of their own. */
  private kits(): Record<Name, Kit> {
    const buffs = BUFFS.map((id) => this.buff(id));

    const links = [
      when("links", { event: "cast" }, { kind: "link", count: this.one([1, 2]), seconds: this.one([1, 20]) }, { cooldown: 3 }),
      when("linked", { event: "linkGained" }, gives(this.one(BUFFS))),
    ];
    const triggers = [...BUFFS.map((id) => this.trigger(id)), ...BUFFS.map((_, i) => this.giving(`gives ${i}`)), ...(this.often(50) ? links : []), ...BUFFS.map((id) => never(id, gives(id)))];
    const slowed = (scale: number, frames: number) => ({ slowdowns: [{ from: 0, scales: new Array<number>(frames).fill(scale) }] });
    const kit = (): Kit => ({
      skills: {
        x: { kind: "battle", hits: [this.hit(), this.hit()] },
        y: { kind: "battle", hits: [this.hit()] },
        z: { kind: "combo", hits: [this.hit()], timing: slowed(0.1, 20), cooldown: 4 },
        u: { kind: "ultimate", hits: [this.hit(), this.hit()], timing: slowed(0, 25), energy: 50 },
      },
      buffs: [...buffs, raises(FOR_ONE, 0.2, { target: "team", maxStacks: 2 })],
      stacks: [{ id: STACK, label: STACK, max: 4, initial: this.one([0, 0, 2]) }],
      triggers,
      panel: { [Attr.PhysicalAndSpellInflictionEnhance]: this.one([0, 50]), [Attr.CriticalRate]: 0.5 },
    });
    return { a: kit(), b: kit() };
  }

  private one<T>(from: readonly T[]): T {
    return oneOf(from, this.draw);
  }

  private often(percent: number): boolean {
    return this.draw(100) < percent;
  }

  /** So often this part, else none. */
  private maybe(percent: number, part: () => Hit): Hit {
    return this.often(percent) ? part() : {};
  }

  private condition(...more: Condition[]): Condition {
    return this.one<Condition>([
      { enemyStatus: this.one(REACTIONS) },
      { enemyInfliction: this.one(ELEMENTS) },
      { enemyVulnerable: this.one([1, 2, 3]) },
      { not: { enemyVulnerable: 1 } },
      { enemyPhysical: "breach" },
      { enemyStaggered: true },
      { buffActive: this.one(BUFFS) },
      { buffLayers: this.one(BUFFS), atLeast: 2 },
      { controlled: true },
      ...more,
    ]);
  }

  private number(): ValueExpr {
    return this.one<ValueExpr>([{ stackCount: STACK }, { buffLayers: this.one(BUFFS) }, this.ofTheEnemy()]);
  }

  private ofTheEnemy(): ValueExpr {
    return this.one<ValueExpr>([{ enemyInflictionStacks: this.one(ELEMENTS) }, { enemyVulnerableStacks: true }]);
  }

  /** So much, or more by what the fight counts, or something else under a condition. */
  private value(plain: number): ValueExpr {
    return this.one<ValueExpr>([plain, plain, { sum: [plain, { product: [plain, this.number()] }] }, { if: this.condition({ stack: STACK, atLeast: 2 }), then: plain, else: 2 * plain }]);
  }

  private buff(id: string): KitBuff {
    const target = this.one(["self", "self", "team", "enemy"] as const);
    const ofTheEnemy = ["damageTaken", "susceptibility"] as const;
    const zone = this.one(target === "enemy" ? ofTheEnemy : (["damageBonus", "atk", "artsIntensity", "amp", "critRate", "critDamage", ...ofTheEnemy] as const));
    const under = target === "enemy" || zone === "atk" || zone === "artsIntensity" || this.often(60) ? undefined : this.condition();
    const worth = this.often(70) ? 0.3 : { sum: [0.3, { product: [0.1, this.ofTheEnemy()] }] };
    const modifier = { zone, value: zone === "artsIntensity" ? 60 : worth, ...(under ? { if: under } : {}) };
    // Of several that are one the strongest counts, by what it is worth.
    const one = { instances: 2, stackGroup: id, priority: { from: "kit", value: modifier.value } } as const;
    const layers = this.one<Partial<KitBuff>>([{}, {}, { maxStacks: 3 }, { maxStacks: 3, sharedTimer: true }, one]);
    return raises(id, 0, {
      duration: this.one([0.5, 1, 3]),
      target,
      ...layers,
      modifiers: [target !== "enemy" && layers !== one && this.often(30) ? this.attribute(target, layers) : modifier],
      ...(this.often(20) ? { every: this.one([0.3, 1]), ...(this.often(50) ? { tickOnApply: true } : {}), ...(this.often(50) ? { noTickAtEnd: true } : {}) } : {}),
      ...(this.often(10) ? { blocksEnergy: true } : {}),
      ...(target === "self" && this.often(15) ? { endsWithCast: true } : {}),
    });
  }

  /** What no zone of damage is named after; what multiplies ATK by whole points only for its owner. */
  private attribute(target: KitBuff["target"], layers: Partial<KitBuff>): KitBuffModifier {
    const forAnyone: KitBuffModifier[] = [{ attr: Attr.PoiseDamageOutputScalar, value: 0.5 }, { attr: Attr.UltimateSpGainScalar, value: 0.5 }];
    const forItsOwner: KitBuffModifier[] = [{ attr: Attr.Wisd, value: 37.3 }, { attr: Attr.Will, value: 0.13, percent: true }];
    return this.one(target === "self" && Object.keys(layers).length === 0 ? [...forAnyone, ...forItsOwner] : forAnyone);
  }

  /** What gives and takes, on what a kit does itself. */
  private giving(id: string): KitTrigger {
    const buff = this.one(BUFFS);
    const on = this.one<KitTrigger["on"]>([
      onCast("battle"),
      onCast("combo"),
      onCast("ultimate"),
      { event: "buffApplied", buff },
      { event: "buffEnded", buff },
      { event: "buffTick", buff },
      { event: "stackAtLeast", stack: STACK, atLeast: this.one([1, 2, 3]) },
      { event: "heal" },
    ]);
    const more: Partial<KitTrigger> = { ...(this.often(25) ? { if: this.condition({ stack: STACK, atLeast: 2 }) } : {}), ...(this.often(15) ? { delay: 4 } : {}) };
    return when(id, on, this.gift(), { by: this.one(["self", "self", "anyone"]), cooldown: 0.3, ...more });
  }

  private gift(): KitTrigger["do"][number] {
    const buff = this.one(BUFFS);
    return this.one<KitTrigger["do"][number]>([
      { ...gives(buff), layers: this.value(1) },
      { ...gives(buff), duration: this.one([0.4, 2]) },
      { ...gives(FOR_ONE), to: "eventSubject" },
      { kind: "endBuff", buff, ...(this.often(50) ? { layers: 1 } : {}) },
      { kind: "extendBuff", buff, seconds: this.value(this.one([1, -0.5])), ...(this.often(30) ? { atLeast: true } : {}) },
      { kind: "gain", gains: [{ stack: STACK, amount: this.one([1, 2]) }] },
      { kind: "energy", value: this.value(9), ...(this.often(30) ? { ignoreEfficiency: true } : {}), ...(this.often(30) ? { ignoreBlock: true } : {}) },
      { kind: "sp", value: this.value(9) },
      { kind: "heal", target: this.one(["self", "team", "controlled"] as const) },

      { kind: "cooldown", who: "self", skills: "combo", ...this.one([{ seconds: this.value(-1) }, { fraction: -0.3 }, { set: 1 }, { setFraction: 0.5 }]) },
    ]);
  }

  private trigger(buff: string): KitTrigger {
    const on = this.one<KitTrigger["on"]>([
      { event: "reaction" },
      { event: "reaction", statuses: [this.one(REACTIONS)] },
      { event: "inflictionApplied" },
      { event: "inflictionApplied", reactions: true },
      { event: "inflictionConsumed" },
      { event: "burst" },
      { event: "burst", applied: true },
      { event: "physicalStatus" },
      { event: "vulnerable" },
      { event: "vulnerable", minStacks: 2, rising: true },
      { event: "shatter" },
      { event: "control" },
      { event: "statusConsumed" },
      { event: "hit", crit: true },
    ]);
    const by = this.one(["self", "self", "anyone"] as const);
    if (this.applying && this.often(40)) return when(buff, on, { kind: "apply", applies: this.arts() }, { by, cooldown: 0.5 });
    const gains = { kind: "gain", gains: [{ stack: STACK, amount: 1 }] } as const;
    return when(buff, on, this.often(20) ? gains : gives(buff), { by, ...(on.event !== "shatter" && on.event !== "hit" && !this.applying && this.often(50) ? { beforeDamage: true } : {}) });
  }

  private hit(): Hit {
    const applies = this.applications();
    const lands = applies.some(({ kind }) => kind === "physicalStatus");
    return {
      at: this.one([0, 3, 5, 9, 14]),
      applies,
      element: this.one(["physical", "fire", "natural"] as const),
      ...this.maybe(30, () => ({ poise: this.one([5, 20]) })),
      ...this.maybe(25, () => ({ buffs: [{ buff: this.one(BUFFS), beforeDamage: !lands && this.often(50) }] })),
      ...this.maybe(10, () => ({ energy: this.value(9) })),
      ...this.maybe(10, () => ({ heals: this.one(["self", "team", "controlled"] as const) })),
      ...this.maybe(15, () => ({ if: this.condition({ stack: STACK, atLeast: 2 }) })),
      ...this.maybe(10, () => ({ extraScale: [{ value: 2, if: this.condition({ stack: STACK, atLeast: 2 }) }] })),
      ...this.maybe(10, () => ({ scaleValue: { sum: [1, this.often(30) ? { consumed: true } : this.number()] } })),
      ...this.maybe(15, () => ({ gains: [{ stack: STACK, amount: this.one([1, 2, -1]) }] })),
      ...this.maybe(10, () => ({ sp: this.value(5), ...(!lands && this.often(50) ? { spBeforeDamage: true } : {}) })),
      ...this.maybe(8, () => ({ reaction: { kind: "burst", element: this.one(ELEMENTS) } })),
    };
  }

  /** What a hit applies: nothing, before its damage or after it. */
  private applications(): KitApplication[] {
    const usesUp = (): KitApplication => ({ kind: "consumeInfliction", stacks: this.one<ValueExpr>([1, 2, 4, { stackCount: STACK }]) });
    return this.one<() => KitApplication[]>([
      () => [],
      () => [this.physical()],
      () => [this.physical()],
      () => [...this.arts(), this.physical()],
      () => [this.one<KitApplication>([{ kind: "consumeInfliction" }, { kind: "consumeStatus", statuses: [this.one(REACTIONS)] }, this.forced()])].map((x) => ({ ...x, afterDamage: true })),
      () => [usesUp(), { ...this.forced(), level: { consumed: true } }],
      () => [...this.arts(), ...this.arts()],
      () => this.arts(),
      () => this.arts(),
      () => this.arts(),
    ])();
  }

  private physical(): KitApplication {
    const status = this.one(PHYSICAL);
    return { kind: "physicalStatus", status, ...((status === "lift" || status === "knockdown") && this.often(60) ? { forced: true } : {}) };
  }

  private forced(): Extract<KitApplication, { kind: "forcedReaction" }> {
    return { kind: "forcedReaction", status: this.one(REACTIONS), level: this.one(LEVELS) };
  }

  private arts(): KitApplication[] {
    const infliction = () => inflict(this.one(ELEMENTS), this.one([1, 1, 1, 2, 3, 4]));
    return [this.one<KitApplication>([
      infliction(),
      infliction(),
      infliction(),
      { kind: "infliction", element: "enemy" },
      { kind: "forcedBurst", element: this.one(ELEMENTS) },
      { kind: "vulnerable", stacks: this.one([1, 2]) },
      this.forced(),
      { kind: "control", status: "stare", seconds: this.one([0.5, 1, 2]), freezes: true },
    ])];
  }
}

const moreOf = ({ frames, controlImmune }: MadeUp) => ({ durationFrames: frames, target: { controlImmune } });
export const fightIn = (made: MadeUp) => fightOf(made.kits, moreOf(made));
/** Its presses as a rule list's opener, for those that come in turn. */
export const openerOf = ({ kits, presses }: MadeUp) => presses.map(([, skill]) => ({ operator: IDS[skill.slice(0, 1) as Name], cast: buttonOf(kits, skill) }));

/** Both engines' fight; undefined: the compiler refuses the kits. */
function playedOf(made: MadeUp): PlayedFight | undefined {
  try {
    if (!made.inTurn) {
      const both = playBoth(made.kits, made.presses, moreOf(made));
      return { ...both, presses: both.by.presses };
    }
    const { data, scenario } = fightIn(made);
    const fight = new ComparedFight(data, scenario, { opener: openerOf(made), rules: [] }, USUAL_PLAYER, "frames");
    const { report, problems } = fight.compare(1);
    return { data, names: fight.compiled.names, presses: (report.run as Run).presses, report, problems };
  } catch (error) {
    if (error instanceof Unsupported) return undefined;
    throw error;
  }
}

function buttonOf(kits: MadeUp["kits"], skill: string): Act["kind"] {
  return kits[skill.slice(0, 1) as Name].skills?.[skill.slice(2)]?.kind ?? "battle";
}

/** The same without one press, or without one of the parts a kit's skills, buffs and triggers can do without. */
function* smaller(from: MadeUp): Generator<MadeUp> {
  for (let i = from.presses.length - 1; i >= 0; i--) yield { ...from, presses: from.presses.filter((_, j) => j !== i) };
  for (const path of partsOf(from.kits, [])) yield { ...from, kits: without(from.kits, path) };
}

/** The same but for the part at a path. */
function without<T extends object>(of: T, [key, ...rest]: readonly string[]): T {
  const parts = Object.entries(of).flatMap(([name, part]) => (name !== key ? [[name, part] as const] : rest.length > 0 ? [[name, without(part as object, rest)] as const] : []));
  return (Array.isArray(of) ? parts.map(([, part]) => part as unknown) : Object.fromEntries(parts)) as T;
}

/** Members nothing works without. */
const NEEDED = /^(id|label|sp|kind|on|by|target|event|zone|value|status|element|stack|buff|scales|from|max|skill)$/;

function partsOf(of: object, path: readonly string[]): string[][] {
  const keys = Object.keys(of).reverse().filter((key) => !NEEDED.test(key));
  const own = path.length < 2 ? [] : keys.map((key) => [...path, key]);
  const inside = keys.flatMap((key) => {
    const part = (of as Record<string, unknown>)[key];
    return typeof part === "object" && part !== null ? partsOf(part, [...path, key]) : [];
  });
  return [...own, ...inside];
}

/** The least that still differs, and first in the same: another difference would lead away from the fight's own. */
function smallest(from: MadeUp, kind: string): MadeUp {
  for (const less of smaller(from)) if (firstKind(less) === kind) return smallest(less, kind);
  return from;
}

/** What a fight differs in first; undefined: in nothing, or a part left out made a kit that no longer is one. */
function firstKind(made: MadeUp): string | undefined {
  try {
    const first = playedOf(made)?.problems[0];
    return first && kindOf(first);
  } catch {
    return undefined;
  }
}

/** A difference without its numbers: "landing", "at frame, buffs", "by its rules, press". */
export function kindOf(problem: string): string {
  return (problem.split(":")[0] as string).replace(/ ?\d+/g, "");
}

/** The kits and presses of a seed. */
export function madeUp(seed: number, about: About): MadeUp {
  const draw = drawsFrom(seed);
  if (about === "control") return controlFight(draw);
  return withOptions(about === "paths" ? pathsFight(draw) : new Maker(draw, about === "applying").fight(), seed);
}

const WORTH = "what a buff is worth is read as it is given, after what the triggers before it on the same event did";
const EACH_ELEMENT = "an infliction of the enemy's element is tried for each element in turn, after what the one before set off";
const BEHIND = "not judged yet: which skill is behind what a teammate's trigger set off";
const TOO_SOON = "a combo pressed before its cooldown is over";
const OVER_ALREADY = "a combo window for as long as a buff that is over already";
const BREAKING = "not judged yet: whether the hit that empties the Stagger bar has its reaction meet a Staggered enemy";
/**
 * The fights of seeds 1 to 2000 that differ by something of docs/design/lean-core.md's "Meant differences" (the ones not
 * judged yet are at its end) or "Changes on their way", each with `keyOf` its differences: any other is an error. A change
 * of what draws the fights deals the seeds anew, but for a new option (lean-made-up-options.ts), which changes one in ten.
 * `random` names the known difference of a new one (`TAKEN_OUT`) and its key; another seed is a finding until it is judged.
 */
const MEANT: Partial<Record<About, Meant>> = {
  hits: { 1929: [BREAKING, "ea8984eb"] },
  applying: {
    58: [WORTH, "d4b1b7ff"],
    72: [WORTH, "3b325869"],
    109: [`${WORTH}; ${EACH_ELEMENT}`, "344e2db4"],
    291: [WORTH, "29b46d7c"],
    436: [WORTH, "2a04af42"],
    545: [WORTH, "62f05356"],
    1132: [TOO_SOON, "0e3ce9d6"],
    1242: [WORTH, "1d4180c2"],
    1247: [BEHIND, "cd42dcf4"],
    1504: [WORTH, "12b3a740"],
    1523: [EACH_ELEMENT, "35c305da"],
    1716: [WORTH, "5f1d68b4"],
    1717: [EACH_ELEMENT, "ac034f6d"],
    1929: [BREAKING, "ea8984eb"],
  },
  paths: {
    749: [OVER_ALREADY, "2fe6e173"],
    1751: ["SP below nothing", "ef7115ea"],
  },
};

/**
 * What a known difference can't be met without, for each a kit's member as it is without that. Two engines that play a
 * fight's whole kits alike once it is taken out differed by nothing else.
 */
const TAKEN_OUT: readonly (readonly [why: string, member: (key: string, value: unknown) => unknown])[] = [
  [WORTH, (key, value) => (key === "value" && isObject(value) && Array.isArray(value["sum"]) && JSON.stringify(value).includes("enemy") ? (value["sum"][0] as unknown) : value)],
  [EACH_ELEMENT, (key, value) => (key === "element" && value === "enemy" ? "fire" : value)],
  [BEHIND, (key, value) => (key === "fromKinds" ? undefined : value)],
  [OVER_ALREADY, (key, value) => (key === "whileBuff" ? undefined : value)],
  [TOO_SOON, (_key, value) => (isObject(value) && value["kind"] === "cooldown" ? { kind: "clearEnergy" } : value)],
];
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** The known difference, or the two, by which alone the engines differ over a seed's fight; undefined: another. */
export function knownDifference(seed: number, about: About): string | undefined {
  const made = madeUp(seed, about);
  const sets = [...TAKEN_OUT.map((one) => [one]), ...TAKEN_OUT.flatMap((one, i) => TAKEN_OUT.slice(i + 1).map((other) => [one, other]))];
  const whole = JSON.stringify(made.kits);
  const found = sets.find((taken) => {
    const texts = taken.map(([, member]) => JSON.stringify(made.kits, member));
    // One that the kits don't have explains nothing, alone or in a pair.
    if (texts.includes(whole)) return false;
    const kits = taken.reduce((left, [, member]) => JSON.parse(JSON.stringify(left, member)) as MadeUp["kits"], made.kits);
    return playedOf({ ...made, kits })?.problems.length === 0;
  });
  return found?.map(([why]) => why).join("; ");
}

/** Plays the fight of each seed; one that differs otherwise than known is shown as small as it can be. */
export function playMadeUp(seeds: readonly number[], about: About, say: (line: string) => void): boolean {
  const show = (seed: number) => {
    const made = madeUp(seed, about);
    const small = smallest(made, firstKind(made) as string);
    const { kits, presses, controlImmune, inTurn } = small;
    say(`  as small as it can be: presses ${JSON.stringify(presses)}${inTurn ? ", each as soon as it can" : ""}${controlImmune ? ", the enemy immune to controls" : ""}`);
    for (const [name, kit] of Object.entries(kits)) for (const [part, what] of Object.entries(kit)) if (Object.keys(what as object).length > 0) say(`  ${name} ${part}: ${JSON.stringify(what)}`);
    for (const problem of (playedOf(small)?.problems ?? []).slice(0, 3)) say(`  ${problem}`);
  };
  return playSeeds(seeds, { play: (seed) => playedOf(madeUp(seed, about)), show, known: (seed) => knownDifference(seed, about), meant: MEANT[about] }, say);
}
