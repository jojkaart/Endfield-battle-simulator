// What a made-up fight's triggers can have beside what they are drawn with (lean-made-up.ts, -paths.ts): limits, chances,
// whose events and which of them, other events, a condition or a second deed for what they do. Each option has its own
// draws, from the seed and its name, and is in one fight of ten: a new one leaves the other nine as they were, and the
// seeds that are meant to differ (lean-made-up.ts `MEANT`) but for those it is in.
//
// Not drawn: what a kit's data has and no simulation (a dead target, what is picked up), what only the enemy does
// (attacks, charges, a dodge: tests/lean-enemy.test.ts), skills cast by a trigger or beside another and their events
// (tests/lean-acting.test.ts), and combo windows of their own; what the compiler refuses here, a control ended by a
// trigger and a cooldown changed for whoever caused the event; and `cooldownPer` with `maxCount`, which the two engines
// count otherwise and no kit has (docs/design/lean-core.md "Meant differences").
import { createHash } from "node:crypto";
import type { KitTrigger, SkillType, TriggerOn } from "@efsim/engine";
import { gives, hitOf, type Kit } from "./lean-kits.ts";
import type { MadeUp } from "./lean-made-up.ts";
import { drawsFrom, oneOf, type Draw } from "./lean-random.ts";

type Action = KitTrigger["do"][number];
type Condition = NonNullable<KitTrigger["if"]>;
/** Undefined: nothing for this trigger. */
type Option = (trigger: KitTrigger, one: <T>(from: readonly T[]) => T) => Partial<KitTrigger> | undefined;

/** An option is in one fight of so many. */
const RARE = 10;
const KINDS: readonly (SkillType | "none")[] = ["battle", "combo", "ultimate", "none"];
const ARTS = ["fire", "pulse", "cryst", "natural"] as const;
/** In the fights of either kind. */
const BUFFS = ["b0", "b1", "b2"] as const;
const STACK = "stack";

const OF_A_CAST: readonly TriggerOn["event"][] = ["hit", "inflictionApplied", "physicalStatus"];
const OF_THE_ENEMY: readonly TriggerOn["event"][] = ["reaction", "inflictionApplied", "inflictionConsumed", "burst", "physicalStatus", "vulnerable", "control", "statusConsumed"];
/** What only a trigger's owner has. */
const isOwn = ({ on }: KitTrigger) => "buff" in on || on.event === "stackAtLeast" || on.event === "comboCooldownEnded";

/** The same event with something more asked of it. */
const only = (on: TriggerOn, asked: object) => ({ on: { ...on, ...asked } as TriggerOn });

/** Whom a Link comes to no condition can ask: the compiler refuses it. */
const condition = ({ on }: KitTrigger, one: <T>(from: readonly T[]) => T): Condition =>
  one<Condition>([
    { enemyVulnerable: 1 },
    { enemyInfliction: one(ARTS), minStacks: 2 },
    { enemyStaggered: true },
    { controlled: true },
    { buffActive: one(BUFFS) },
    { stack: STACK, below: 2 },
    ...(on.event === "linkGained" ? [] : [{ eventOperator: { controlled: true } } as const]),
  ]);

/** A second deed. It takes from no stack: a trigger on the stack may be next (docs/design/lean-core.md "Meant differences"). */
const another = (id: string, one: <T>(from: readonly T[]) => T): Action =>
  one<Action>([
    gives(one(BUFFS)),
    { kind: "endBuff", buff: one(BUFFS) },
    { kind: "gain", gains: [{ stack: STACK, amount: 1 }] },
    { kind: "clearEnergy" },
    { kind: "energy", value: 0.1, percentOfMax: true },
    { kind: "sp", value: 4, spKind: "natural" },
    { kind: "cooldown", who: { slot: one([0, 1]) }, skills: one(["battle", "combo"]), seconds: one([-1, 1]) },
    { kind: "hits", hits: [hitOf(`${id} too`, { frames: [one([0, 4])], damageType: "none", scaleValue: 1, element: one(["physical", "fire"]), poise: 5 })], now: one([true, false]) },
  ]);

/** In turn: a later one sees what the ones before it made. */
const OPTIONS: Readonly<Record<string, Option>> = {
  "on another event": (trigger, one) => ({
    on: one<TriggerOn>([
      { event: "fightStart" },
      { event: "staggered" },
      { event: "sp", kinds: ["battle", "none"] },
      { event: "buffApplied", categories: ["susceptibility", "amp"], fromKinds: ["battle", "none"] },
      { event: "buffApplied", categories: ["susceptibility", "amp"], received: true },
      { event: "buffApplied", categories: ["amp"], toOthers: true },
      { event: "cast", finisher: false },
    ]),
    by: one(["self", "anyone"]),
    beforeDamage: false,
    cooldown: trigger.cooldown ?? 0.5,
  }),
  "once a cast": ({ on }) => (OF_A_CAST.includes(on.event) ? { maxPerCast: 1 } : undefined),
  "once a fight": () => ({ maxCount: 1 }),
  "a cooldown for each operator": ({ on, cooldown = 0.5, maxCount }) => (on.event === "linkGained" || maxCount !== undefined ? undefined : { cooldown, cooldownPer: "eventSubject" }),
  "a cooldown on the world's clock": ({ cooldown = 0.5 }) => ({ cooldown, cooldownClock: "world" }),
  "by chance": (_, one) => ({ chance: one([0.3, 0.7]) }),
  "a teammate's": (trigger) => (isOwn(trigger) ? undefined : { by: "teammate" }),
  "anyone's Link": ({ on }) => (on.event === "linkGained" ? { by: "anyone" } : undefined),
  "a Link of one's own": ({ on }) => (on.event === "linkGained" ? only(on, { fromSelf: true }) : undefined),
  "from kinds": ({ on }, one) => (OF_THE_ENEMY.includes(on.event) ? only(on, { fromKinds: [one(KINDS), one(KINDS)] }) : undefined),
  "of elements": ({ on }, one) => (on.event === "inflictionApplied" || on.event === "inflictionConsumed" || on.event === "burst" ? only(on, { elements: [one(ARTS), one(ARTS)] }) : undefined),
  "of statuses": ({ on }, one) => {
    if (on.event === "physicalStatus") return only(on, { statuses: [one(["lift", "knockdown", "crush", "breach"])] });
    if (on.event === "control") return only(on, { statuses: ["stare"] });
    return on.event === "statusConsumed" ? only(on, { statuses: [one(["combustion", "solidification"]), "corrosion"] }) : undefined;
  },
  "of so many": ({ on }, one) => {
    if (on.event === "vulnerable") return only(on, { fromNone: one([true, false]) });
    return on.event === "inflictionApplied" && !on.reactions ? only(on, { minStacks: 2 }) : undefined;
  },
  "of such hits": ({ on }, one) => (on.event === "hit" ? only(on, one([{ elements: ["fire"] }, { reaction: false }, { reaction: true }, { finalStrike: false }])) : undefined),
  "of such heals": ({ on }, one) => (on.event === "heal" ? only(on, one([{ toOthers: true }, { toOwner: true }, { kinds: [one(KINDS)] }])) : undefined),
  "of such SP": ({ on }, one) => (on.event === "sp" ? only(on, one([{ kinds: [one(KINDS)] }, { natural: true }])) : undefined),
  "under a condition": (trigger, one) => (trigger.if ? undefined : { if: condition(trigger, one) }),
  "a deed under a condition": (trigger, one) => {
    const [first, ...others] = trigger.do;
    return first && { do: [{ ...first, if: condition(trigger, one) }, ...others] };
  },
  "two deeds": ({ id, do: first, cooldown = 0.5 }, one) => ({ do: [...first, another(id, one)], cooldown }),
  "one deed of two": ({ id, do: first, cooldown = 0.5 }, one) =>
    first.some(({ kind }) => kind === "link") ? undefined : { do: [{ kind: "choose", options: [{ weight: one([1, 2, { stackCount: STACK }]), do: first }, { weight: 1, do: [another(id, one)] }] }], cooldown },
  "a buff to a frame": ({ do: [first, ...others] }, one) => (first?.kind === "buff" && first.to === undefined ? { do: [{ ...first, untilFrame: one([8, 18]) }, ...others] } : undefined),
  "a window while a buff lasts": ({ do: [first, ...others] }, one) => {
    const buff = one(BUFFS);
    return first?.kind === "openCombo" ? { do: [gives(buff), { ...first, whileBuff: buff }, ...others] } : undefined;
  },
  "waited for": ({ on, delay }) => (on.event === "cast" && delay ? { awaited: true } : undefined),
};

function drawsOf(seed: number, name: string): Draw {
  return drawsFrom(createHash("sha256").update(`${seed} ${name}`).digest().readUInt32LE());
}

/** The kit with an option on every other of its triggers that it fits. */
function withOption(kit: Kit, option: Option, draw: Draw): Kit {
  const add = (trigger: KitTrigger): KitTrigger => {
    const isIn = !trigger.id.startsWith("never ") && draw(2) === 0;
    return { ...trigger, ...(isIn ? option(trigger, (from) => oneOf(from, draw)) : {}) };
  };
  return { ...kit, triggers: (kit.triggers ?? []).map(add) };
}

/** The fight with the options its seed has. Operators of the same triggers have the same options. */
export function withOptions(made: MadeUp, seed: number): MadeUp {
  const having = Object.entries(OPTIONS).filter(([name]) => drawsOf(seed, name)(RARE) === 0);
  const withAll = (kit: Kit) => having.reduce((so, [name, option]) => withOption(so, option, drawsOf(seed, `${name}, where`)), kit);
  return { ...made, kits: { a: withAll(made.kits.a), b: withAll(made.kits.b) } };
}
