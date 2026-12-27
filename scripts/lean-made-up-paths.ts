// What a made-up fight of who acts, when, and what a cast's path is, is made of (`node scripts/lean.ts random --made-up
// --paths`; played by lean-made-up.ts): jumps under conditions, ends, channels, launched hits, stops that overlap,
// triggers that wait, end or move their operator's skill, cooldown groups, combo windows and chains. Every other fight
// presses at given frames, whatever a press would wait for; in the others each press comes as soon as it can. Nothing is
// on the enemy but debuffs: that is what lean-made-up.ts's own fights are about.
//
// Refused, one in some forty: a trigger that waits for SP where nothing in the fight gives any, a skill of more than three
// jumps.
import type { KitBuff, KitHit, KitTrigger, ValueExpr } from "@efsim/engine";
import { gives, hitOf, never, raises, when, type Act, type Kit, type Name } from "./lean-kits.ts";
import type { MadeUp } from "./lean-made-up.ts";
import { oneOf, type Draw } from "./lean-random.ts";

type Condition = NonNullable<KitHit["if"]>;
type Action = KitTrigger["do"][number];

const BUFFS = ["b0", "b1", "b2"] as const;
const STACK = "stack";
const PRESSES = 16;
/** The game's number for the combos' slow-downs. */
const COMBOS = -593023102;
/** As the one skill that resets them has it: its own slow-down lasts until then. */
const RESETS = { slowdowns: [{ from: 0, scales: new Array<number>(18).fill(0.01), priority: COMBOS }], resets: [{ at: 9, priority: COMBOS }] };
const SKILLS = ["x", "y", "z", "u", "one"] as const;

/** Whom such an event is about is always who has the trigger. */
const isOfItsOwner = ({ event }: KitTrigger["on"]) => event === "stackAtLeast" || event === "buffApplied" || event === "buffEnded" || event === "comboCooldownEnded";

export function pathsFight(draw: Draw): MadeUp {
  const one = <T>(from: readonly T[]): T => oneOf(from, draw);
  const often = (percent: number) => draw(100) < percent;
  const maybe = <T extends object>(percent: number, part: () => T): Partial<T> => (often(percent) ? part() : {});

  const inTurn = often(50);
  /** In seconds. A press at a given frame can come in the middle of one, which none does in a fight. */
  const cooldown = (...from: number[]) => (inTurn ? one(from) : 0);

  const condition = (): Condition =>
    one<Condition>([
      { buffActive: one(BUFFS) },
      { not: { buffActive: one(BUFFS) } },
      { stack: STACK, atLeast: one([1, 2]) },
      { stack: STACK, below: 2 },
      { controlled: true },
      { enemyStaggered: true },
    ]);
  const number = (): ValueExpr => one<ValueExpr>([1, 2, { stackCount: STACK }, { if: condition(), then: 2, else: 0 }]);

  const hit = (): NonNullable<Act["hits"]>[number] => {
    const at = one([0, 3, 5, 9, 14, 22, 31]);
    return {
      at,
      ...maybe(20, () => ({ launch: one([0, Math.min(3, at), at]) })),
      ...maybe(10, () => ({ launch: 0 })),
      ...maybe(25, () => ({ launch: 0, thrown: true as const })),
      ...maybe(15, () => ({ if: condition() })),
      ...maybe(8, () => ({ count: number() })),
      ...maybe(8, () => ({ frames: [at, at + 3], count: 2, launch: [one([0, at]), one([at, at + 3])] })),
      ...maybe(20, () => ({ gains: [{ stack: STACK, amount: one([1, 2, -1]) }] })),
      ...maybe(20, () => ({ buffs: [{ buff: one(BUFFS), beforeDamage: often(50) }] })),
      ...maybe(15, () => ({ sp: 5 })),
      ...maybe(15, () => ({ poise: 20 })),
      ...maybe(15, () => ({ energy: 10 })),
    };
  };

  /** Where a skill goes on instead, at a frame of it; a basic attack over on the frame it starts would be pressed for ever. */
  const path = (kind: Act["kind"]): Partial<Act> => {
    const jump = { at: kind === "basic" ? 4 : one([0, 4, 5, 12]), to: one([8, 15, 24]) };
    if (jump.at >= jump.to) return {};
    if (often(30)) return { timing: { jumps: [{ ...jump, conditional: false }] } };
    return { timing: { jumps: [{ ...jump, conditional: true }] }, jumps: [{ ...jump, if: condition() }] };
  };
  const act = (kind: Act["kind"], stop: readonly number[], more: Partial<Act> = {}): Act => {
    const { timing: jumps, ...way } = often(40) ? path(kind) : {};
    const exclusiveFrames = one([8, 15, 25]);
    const slowdowns = stop.length > 0 ? [{ from: 0, scales: stop, ...(kind === "combo" ? { priority: COMBOS } : {}) }] : [];
    const channel = () => ({ from: one([0, 4, 10]), to: one([14, 20, 28]), cantCastSkill: true, cantSwitch: false, ...maybe(30, () => ({ finisher: true as const })), ...maybe(25, () => ({ cantCastSkill: false, forbids: one([["combo"], ["battle"], ["battle", "combo"]] as const) })), ...maybe(20, () => ({ whileControlled: true as const })) });
    const timing = { exclusiveFrames, durationFrames: exclusiveFrames + one([0, 10, 30]), slowdowns, ...maybe(10, () => ({ ends: [one([10, 20])] })), ...maybe(25, () => ({ channels: [channel()] })), ...jumps, ...more.timing };
    return { hits: [hit(), hit()].slice(draw(2)), ...way, ...more, kind, timing };
  };
  const stop = (scale: number, frames: number) => new Array<number>(frames).fill(scale);

  const buff = (id: string): KitBuff =>
    raises(id, 0.3, { duration: one([0.3, 1, 3]), target: one(["self", "self", "team", "enemy"] as const), maxStacks: one([1, 1, 3]), ...maybe(15, () => ({ endsWithCast: true })) });

  const skills = (name: Name): NonNullable<Kit["skills"]> => {
    const shared = often(30) ? { cooldownGroup: "both", ...maybe(40, () => ({ cooldownGroupSets: false })) } : {};
    const isOther = condition();
    const window = { from: one([4, 9]), to: 30, skills: [`${name}.two`] };
    // Not a basic attack's alone: a combo goes over into the battle skills on the same frames.
    const intoBattle = { windows: [{ ...window, skills: [`${name}.x`, `${name}.y`] }] };
    return {
      x: act("battle", [], { ...maybe(40, () => ({ available: { not: isOther } })), ...maybe(30, () => ({ sp: 40 })), cooldown: cooldown(0, 0, 2), ...shared }),
      y: act("battle", [], { available: isOther, cooldown: cooldown(0, 3), ...shared }),
      z: act("combo", stop(one([0, 0.1, 0.5]), one([6, 20])), { cooldown: cooldown(1, 4), timing: { ...maybe(20, () => RESETS), ...intoBattle } }),
      u: act("ultimate", stop(0, one([10, 25])), { cooldown: cooldown(0, 3), energy: 30 }),
      one: act("basic", [], { timing: { inputMap: [`${name}.two`], windows: [window] } }),
      two: act("basic", [], { chainStep: true }),
    };
  };

  const on = (): KitTrigger["on"] =>
    one<KitTrigger["on"]>([
      { event: "hit", kinds: ["battle"] },
      { event: "hit", kinds: ["combo", "ultimate"] },
      { event: "hit", kinds: ["basic"] },
      { event: "cast", kinds: ["battle"] },
      { event: "cast", kinds: ["combo"] },
      { event: "comboCooldownEnded" },
      { event: "buffApplied", buff: one(BUFFS) },
      { event: "buffEnded", buff: one(BUFFS) },
      { event: "stackAtLeast", stack: STACK, atLeast: 2 },
      { event: "sp" },
      { event: "staggered" },
    ]);
  /**
   * No trigger on a stack takes from it: the engine judges the next one on it by what is left, the core all of them before
   * any acts, as other conditions.
   */
  const action = (name: Name, id: string, heard: KitTrigger["on"]["event"]): Action =>
    one<() => Action>([
      () => gives(one(BUFFS)),
      () => gives(one(BUFFS)),
      () => ({ kind: "gain", gains: [{ stack: STACK, amount: heard === "stackAtLeast" ? 1 : one([1, -1]) }] }),
      () => ({ kind: "openCombo", ...maybe(50, () => ({ seconds: one([1, 4]) })) }),
      () => ({ kind: "openCombo" }),
      () => ({ kind: "endAction" }),
      () => ({ kind: "jump", skill: `${name}.${one(SKILLS)}`, from: 0, until: one([6, 20]), to: one([20, 28]) }),
      () => ({ kind: "cooldown", who: "self", skills: one(["battle", "combo"] as const), seconds: one([-1, 1]) }),
      () => ({ kind: "extendBuff", buff: one(BUFFS), seconds: one([-0.2, 0.5]) }),
      () => ({ kind: "endBuff", buff: one(BUFFS) }),
      () => ({ kind: "sp", value: 5 }),
      () => ({ kind: "hits", hits: [hitOf(id, { frames: one([[0], [4], [3, 9]]), damageType: "none" })], ...maybe(20, () => ({ world: true })) }),
      () => ({ kind: "timeDilation", skill: `${name}.x`, frame: 5, scales: stop(one([0, 0.5]), one([3, 8])), operator: true, target: often(50) }),
    ])();
  const trigger = (name: Name, id: string): KitTrigger => {
    const heard = on();
    const delay = maybe(30, () => ({ delay: one([1, 5, 12]) }));
    return when(id, heard, action(name, id, heard.event), {
      by: isOfItsOwner(heard) ? "self" : one(["self", "self", "anyone", "controlled"] as const),
      skill: `${name}.x`,
      // Less often than what one trigger sets off in another could go on.
      cooldown: one([0.2, 0.5, 2]),
      ...delay,
      ...maybe(20, () => ({ afterHits: true })),
      ...maybe(20, () => ({ if: condition() })),
      ...maybe(10, () => ({ maxCount: 1 })),
      ...(delay.delay !== undefined && heard.event === "cast" ? maybe(30, () => ({ launch: one([0, 1, delay.delay as number]) })) : {}),
    });
  };

  const kit = (name: Name): Kit => {
    const triggers = ["t0", "t1", "t2", "t3"].map((id) => trigger(name, id));
    // Nor is an operator whose combo's cooldown is waited for without a window for it.
    const waits = triggers.some(({ on: { event } }) => event === "comboCooldownEnded");

    return {
      skills: skills(name),
      buffs: BUFFS.map(buff),
      stacks: [{ id: STACK, label: STACK, max: 4 }],

      triggers: [...BUFFS.map((id) => never(id, gives(id))), ...(waits ? [never("light", { kind: "openCombo" })] : []), ...triggers],
    };
  };

  const kits = { a: kit("a"), b: kit("b") };
  let at = 0;
  const presses = Array.from({ length: PRESSES }, () => {
    at += one([0, 1, 4, 10, 16, 22, 40]);
    const operator = one(["a", "a", "b"] as const);
    return [at, `${operator}.${one(operator === "a" ? SKILLS : SKILLS.slice(0, 4))}`] as const;
  });
  // No fight has a second reset before the first has come: the combo that has one is on its cooldown.
  const isTooSoon = (frame: number, i: number) => presses.slice(0, i).some(([before, skill]) => skill.endsWith(".z") && frame < before + 9);
  const possible = presses.filter(([frame, skill], i) => !skill.endsWith(".z") || !isTooSoon(frame, i));
  return { kits, presses: possible, frames: inTurn ? 900 : at + 90, controlImmune: false, inTurn };
}
