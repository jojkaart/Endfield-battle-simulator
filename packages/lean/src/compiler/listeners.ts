// Who hears each event: the engine's own matcher answers once for every event a fight can have, so nothing is left to
// match while it plays. The nesting is the core's (model.rs Listeners).
import type { Applications } from "./applies.ts";
import {
  buffReach,
  causeMatches,
  eventMatches,
  onEventTypes,
  type BattleEvent,
  type BuffCategory,
  type Element,
  type StatusEvent,
  type TriggerOn,
} from "@efsim/engine";
import type { Buffs } from "./buffs.ts";
import type { Classes, DamageClass } from "./classes.ts";
import { FINISHER, type Hits } from "./hits.ts";
import { LINK, type Team } from "./team.ts";
import { LEVELS, byElement, byPhysical, byReaction, bySkillKind } from "./words.ts";

interface Parts {
  readonly applications: Applications;
  readonly buffs: Buffs;
  readonly classes: Classes;
  readonly hits: Hits;
}

export function compileListeners(team: Team, { applications, buffs, classes, hits }: Parts): object {
  const asked: BattleEvent[] = [];
  const waiting = team.triggers.map(({ operator, part }, number) => {
    // Which kind of skill is behind an event, and whether its operator is the controlled one, the fight knows
    // (triggers.rs hear_one).
    const on = { ...part.on, fromKinds: undefined } as TriggerOn;
    return { number, owner: team.id(operator), on, by: part.by, types: onEventTypes(on) };
  });
  const byType = new Map<BattleEvent["type"], typeof waiting>();
  const waitingFor = (type: BattleEvent["type"]) => {
    const known = byType.get(type) ?? waiting.filter(({ types }) => types.includes(type));
    byType.set(type, known);
    return known;
  };
  const hear = (event: BattleEvent, stacks: Readonly<Record<string, number>> = {}): number[] => {
    asked.push(event);
    const heard = waitingFor(event.type).filter(({ on, by, owner }) => eventMatches(on, event, owner, stacks) && causeMatches(by, event, owner, on));
    return heard.map(({ number }) => number);
  };
  const byOperator = (event: (operator: string) => BattleEvent) => team.builds.map((build) => hear(event(build.operator)));
  const ofStatus = (event: (operator: string) => StatusEvent) =>
    byOperator((operator) => ({ type: "status", frame: 0, operator, event: event(operator), fromKind: "none" }));
  const ofCrit = ({ operator, element }: DamageClass): BattleEvent => {
    const who = { frame: 0, operator: team.id(operator) };
    return { type: "status", ...who, event: { kind: "shatter", ...who, level: 1 }, fromKind: "none", crit: { element: element as Element } };
  };
  // In a fight of the mean nothing is rolled, so nothing crits.
  const rolled = team.ctx.scenario.options.crit !== "expected";
  const listeners = {
    hit: hits.events.map((event) => [hear(event(false)), hear(event(true))]),
    // Which status it is no trigger on crits asks; those on the status itself hear of that apart. A tick of Combustion can't crit.
    statusCrit: classes.list.map((of) => (of.ofStatus && of.kind !== "combustionTick" && rolled ? hear(ofCrit(of)).filter((number) => waiting[number]?.on.event === "hit") : [])),
    sp: hits.spSources.map(({ operator, kind, natural, sourceType }) =>
      hear({ type: "sp", frame: 0, operator: team.id(operator), amount: 1, kind, natural, ...(sourceType !== undefined ? { sourceType } : {}) }),
    ),
    // How many of it a trigger waits for is part of its condition (triggers.ts).
    stackChanged: team.stacks.map(({ operator, part }) => hear({ type: "stacks", frame: 0, operator: team.id(operator), changed: [part.id] }, { [part.id]: Infinity })),
    ...castAndBuffs(team, buffs, hear),
    ...statuses(applications.controls, ofStatus),
    comboCooldownEnded: byOperator((operator) => ({ type: "comboCooldownEnded", frame: 0, operator })),
    fightStart: hear({ type: "fightStart", frame: 0, operator: team.id(team.controlled) }),
    enemyCharge: hear({ type: "enemyCharge", frame: 0, operator: team.id(team.controlled) }),
    attackedWithArts: byElement((element) => byOperator((operator) => ({ type: "attacked", frame: 0, operator, element, controlled: true }))),
    attackedPhysically: byOperator((operator) => ({ type: "attacked", frame: 0, operator, element: "physical", controlled: true })),
    heal: bySkillKind((kind) => team.builds.map((healer) => byOperator((target) => ({ type: "heal", frame: 0, operator: healer.operator, target, kind })))),
    staggerNode: byOperator((operator) => ({ type: "staggerNode", frame: 0, operator, node: 0 })),
    staggered: byOperator((operator) => ({ type: "staggered", frame: 0, operator })),
  };
  checkTriggers(team, asked);
  return listeners;
}

/** A trigger on an event that isn't among those above would never act. */
function checkTriggers(team: Team, asked: readonly BattleEvent[]): void {
  // Only the controls the team applies were asked for: a trigger on another never acts either. Who watches a fight names
  // the trigger of what was picked up.
  const known = new Set<TriggerOn["event"]>(["control", "pickup", "stackAtLeast"]);
  const isAsked = (kind: TriggerOn["event"]) => {
    const anyOfItsKind = { event: kind } as TriggerOn;
    if (!known.has(kind) && asked.some((event) => event.type === kind || eventMatches(anyOfItsKind, event, "", {}))) known.add(kind);
    return known.has(kind);
  };
  for (const { operator, part } of team.triggers) {
    const where = `${team.id(operator)} trigger ${part.id}`;
    const { on } = part;
    team.gaps.lackIf(!isAsked(on.event), where, `event ${on.event}`);
    team.gaps.lackIf(on.event === "physicalStatus" && on.forced !== undefined, where, "event physicalStatus.forced");
  }
}

function castAndBuffs(team: Team, compiled: Buffs, hear: (event: BattleEvent) => number[]): object {
  const isFinisher = (skillId: string) => team.data.skills[skillId]?.timing?.specification === FINISHER;
  const cast = team.skills.map(({ operator, part: { skillId, kind, followUpOnly } }) => {
    const event: BattleEvent = { type: "cast", frame: 0, operator: team.id(operator), skillId, kind, finisher: isFinisher(skillId), controlled: true, ...(followUpOnly ? { followUp: true } : {}) };
    return [hear(event), hear({ ...event, beside: true })];
  });
  const buffs = team.buffs.map(({ operator, part }, number) => {
    const named = { frame: 0, operator: team.id(operator), buff: part.id, ...(part.gameBuff ? { gameBuff: part.gameBuff } : {}) };
    const recipients = part.target === "enemy" ? [] : team.builds.flatMap((build, i) => (compiled.list[number]?.reaches[i] ? [build.operator] : []));
    const reach = buffReach(part);
    const given: BattleEvent = { type: "buffApplied", ...named, categories: Object.keys(reach) as BuffCategory[], reach, recipients, fromKind: "none" };
    // Links are the team's: everyone gains them.
    const gained = team.builds.map((build): BattleEvent => ({ type: "linkGained", frame: 0, operator: build.operator, from: team.id(operator), count: 1 }));
    return {
      given: part.id === LINK ? gained.flatMap((event) => hear(event)) : hear(given),
      ended: [hear({ type: "buffEnded", ...named, remaining: 0 }), hear({ type: "buffEnded", ...named, remaining: 0, consumed: true })],
      tick: hear({ type: "buffTick", ...named }),
    };
  });
  // What carries a cast's Links is no buff of a kit's.
  const links = team.builds.map(() => ({ given: [], ended: [[], []], tick: [] }));
  const all = [...buffs, ...links];
  return { cast, buffGiven: all.map((x) => x.given), buffEnded: all.map((x) => x.ended), buffTick: all.map((x) => x.tick) };
}

function statuses(controls: readonly string[], hear: (event: (operator: string) => StatusEvent) => number[][]): object {
  const frame = 0;
  const ofBurst = (kind: "burst" | "burstApplied") => byElement((element) => hear((operator) => ({ kind, frame, operator, element })));
  return {
    inflicted: byElement((element) => LEVELS.map((stacks) => hear((operator) => ({ kind: "inflicted", frame, operator, element, stacks })))),
    burstApplied: ofBurst("burstApplied"),
    burst: ofBurst("burst"),
    consumed: byElement((element) => hear((operator) => ({ kind: "consumed", frame, operator, element, stacks: 1 }))),
    reactionMade: byReaction((status, element) =>
      byElement((consumed) => hear((operator) => ({ kind: "reaction", frame, operator, status, element, level: 1, consumed, initialHit: true }))),
    ),
    reactionForced: byReaction((status, element) => hear((operator) => ({ kind: "reaction", frame, operator, status, element, level: 1, consumed: null, initialHit: false }))),
    reactionConsumed: byReaction((status) => hear((operator) => ({ kind: "statusConsumed", frame, operator, status, level: 1 }))),
    vulnerable: [0, ...LEVELS].map((before) => LEVELS.map((stacks) => hear((operator) => ({ kind: "vulnerable", frame, operator, stacks, before })))),
    physical: byPhysical((status) => hear((operator) => ({ kind: "physical", frame, operator, status, level: 1, forced: false }))),
    shatter: hear((operator) => ({ kind: "shatter", frame, operator, level: 1 })),
    control: controls.map((status) => hear((operator) => ({ kind: "control", frame, operator, status, frames: 1, freezes: false }))),
  };
}
