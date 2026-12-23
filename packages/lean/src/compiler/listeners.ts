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
  type KitTrigger,
  type StatusEvent,
  type TriggerOn,
} from "@efsim/engine";
import type { Buffs } from "./buffs.ts";
import { FINISHER, type Hits } from "./hits.ts";
import { LINK, type Team } from "./team.ts";
import { LEVELS, byElement, byPhysical, byReaction, bySkillKind } from "./words.ts";

/** The triggers by what their kits say they are about, so that an event asks only those it can concern. */
export class Hearing {
  readonly team: Team;
  /** The types of the events so far, of a status event its kind. */
  readonly heard = new Set<string>();
  /** By their event's type, then a name some of them are about: those, and with them the ones that name nothing. */
  private readonly about = new Map<BattleEvent["type"], Map<string, Waiting[]>>();

  constructor(team: Team) {
    this.team = team;
    const waiting = team.triggers.map(({ operator, part }, number): Waiting => {
      // Which kind of skill is behind an event, and whether its operator is the controlled one, the fight knows
      // (triggers.rs hear_one).
      const on = { ...part.on, fromKinds: undefined } as TriggerOn;
      return { number, owner: team.id(operator), on, by: part.by, names: namesOf(on) };
    });
    for (const { on, names } of waiting) {
      for (const type of onEventTypes(on)) {
        const ofType = this.about.get(type) ?? new Map<string, Waiting[]>([[ANY, []]]);
        this.about.set(type, ofType);
        for (const name of names) ofType.set(name, []);
      }
    }
    for (const trigger of waiting) {
      for (const type of onEventTypes(trigger.on)) {
        for (const [name, theirs] of this.about.get(type) ?? []) if (trigger.names.includes(ANY) || trigger.names.includes(name)) theirs.push(trigger);
      }
    }
  }

  /** The numbers of the triggers that hear an event, in the team's order. */
  hear(event: BattleEvent, stacks: Readonly<Record<string, number>> = {}): number[] {
    const name = nameOf(event);
    this.heard.add(event.type === "status" ? name : event.type);
    const ofType = this.about.get(event.type);
    const concerned = ofType?.get(name) ?? ofType?.get(ANY) ?? [];
    return concerned.filter(({ on, by, owner }) => eventMatches(on, event, owner, stacks) && causeMatches(by, event, owner, on)).map(({ number }) => number);
  }
}

/** A trigger with what its kit says it is about. */
interface Waiting {
  readonly number: number;
  readonly owner: string;
  readonly on: TriggerOn;
  readonly by: KitTrigger["by"];
  readonly names: readonly string[];
}

/** The name of a trigger that names nothing, and of an event that is about nothing with a name. */
const ANY = "any";
/** The kinds of status event a trigger's event can be, where they aren't its own name. */
const STATUS_KINDS: { readonly [event: string]: readonly StatusEvent["kind"][] } = {
  inflictionApplied: ["inflicted", "reaction"],
  inflictionConsumed: ["consumed", "reaction"],
  burst: ["burst", "burstApplied"],
  physicalStatus: ["physical"],
};

/** The skills, buff, stack or kinds of status a trigger is about, of which `nameOf` gives an event's. */
function namesOf(on: TriggerOn): readonly string[] {
  if (on.event === "hit" || on.event === "cast") return on.skills ?? [ANY];
  if (on.event === "stackAtLeast") return [on.stack];
  if ("buff" in on) return [on.buff];
  return onEventTypes(on).includes("status") ? (STATUS_KINDS[on.event] ?? [on.event]) : [ANY];
}

function nameOf(event: BattleEvent): string {
  if (event.type === "status") return event.event.kind;
  if (event.type === "hit" || event.type === "cast") return event.skillId;
  if (event.type === "stacks") return event.changed?.[0] ?? ANY;
  return event.type === "buffApplied" || event.type === "buffEnded" || event.type === "buffTick" ? event.buff : ANY;
}

export function compileListeners(team: Team, { applications, buffs, hits }: { readonly applications: Applications; readonly buffs: Buffs; readonly hits: Hits }): object {
  const hearing = new Hearing(team);
  const hear = (event: BattleEvent, stacks?: Readonly<Record<string, number>>) => hearing.hear(event, stacks);
  const byOperator = (event: (operator: string) => BattleEvent) => team.builds.map((build) => hear(event(build.operator)));
  const ofStatus = (event: (operator: string) => StatusEvent) =>
    byOperator((operator) => ({ type: "status", frame: 0, operator, event: event(operator), fromKind: "none" }));
  const listeners = {
    hit: hits.events.map((event) => [hear(event(false)), hear(event(true))]),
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
  checkTriggers(team, hearing.heard);
  return listeners;
}

/** A trigger on an event that isn't among those above would never act. */
function checkTriggers(team: Team, heard: ReadonlySet<string>): void {
  // Only the controls the team applies were asked for: a trigger on another never acts either.
  const isAsked = (on: TriggerOn) => on.event === "control" || on.event === "stackAtLeast" || heard.has(on.event) || namesOf(on).some((name) => heard.has(name));
  for (const { operator, part } of team.triggers) {
    const where = `${team.id(operator)} trigger ${part.id}`;
    const { on } = part;
    team.gaps.lackIf(!isAsked(on), where, `event ${on.event}`);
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
    const gained = () => team.builds.flatMap((build) => hear({ type: "linkGained", frame: 0, operator: build.operator, from: team.id(operator), count: 1 }));
    return {
      given: part.id === LINK ? gained() : hear(given),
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
