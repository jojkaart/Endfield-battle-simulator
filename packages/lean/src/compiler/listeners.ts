// Who hears each event: the engine's own matcher answers once for every event a fight can have, so nothing is left to
// match while it plays. The nesting is the core's (model.rs Listeners).
import {
  buffReach,
  causeMatches,
  eventMatches,
  type ArtsElement,
  type BattleEvent,
  type BuffCategory,
  type ReactionStatus,
  type StatusEvent,
} from "@efsim/engine";
import { FINISHER, type Hits } from "./hits.ts";
import type { Team } from "./team.ts";

const ELEMENTS: readonly ArtsElement[] = ["fire", "pulse", "cryst", "natural"];
/** The reaction each element makes of another's infliction, in the core's order. */
const REACTIONS: readonly (readonly [ReactionStatus, ArtsElement])[] = [
  ["combustion", "fire"],
  ["electrification", "pulse"],
  ["solidification", "cryst"],
  ["corrosion", "natural"],
];
const STACKS = [1, 2, 3, 4] as const;
/** The events above; a trigger on any other is a gap. */
const HEARD: ReadonlySet<string> = new Set([
  "hit",
  "cast",
  "buffApplied",
  "buffEnded",
  "buffTick",
  "sp",
  "inflictionApplied",
  "burst",
  "inflictionConsumed",
  "reaction",
  "vulnerable",
  "physicalStatus",
  "shatter",
  "control",
  "staggerNode",
  "staggered",
]);

export function compileListeners(team: Team, hits: Hits): object {
  for (const { operator, part } of team.triggers) {
    const where = `${team.id(operator)} trigger ${part.id}`;
    team.gaps.lackIf(!HEARD.has(part.on.event), where, `event ${part.on.event}`);
    team.gaps.lackIf("fromKinds" in part.on && part.on.fromKinds, where, "event fromKinds");
  }
  const hear = (event: BattleEvent): number[] =>
    team.triggers.flatMap(({ operator, part }, number) => {
      const owner = team.id(operator);
      return eventMatches(part.on, event, owner, {}) && causeMatches(part.by, event, owner, part.on) ? [number] : [];
    });
  const byOperator = (event: (operator: string) => BattleEvent) => team.builds.map((build) => hear(event(build.operator)));
  const ofStatus = (event: (operator: string) => StatusEvent) =>
    byOperator((operator) => ({ type: "status", frame: 0, operator, event: event(operator), fromKind: "none" }));
  return {
    hit: hits.events.map((event) => [hear(event(false)), hear(event(true))]),
    sp: hits.spSources.map(({ operator, kind, natural, sourceType }) =>
      hear({ type: "sp", frame: 0, operator: team.id(operator), amount: 1, kind, natural, ...(sourceType !== undefined ? { sourceType } : {}) }),
    ),
    ...castAndBuffs(team, hear),
    ...statuses(hits.controls, ofStatus),
    staggerNode: byOperator((operator) => ({ type: "staggerNode", frame: 0, operator, node: 0 })),
    staggered: byOperator((operator) => ({ type: "staggered", frame: 0, operator })),
  };
}

function castAndBuffs(team: Team, hear: (event: BattleEvent) => number[]): object {
  const isFinisher = (skillId: string) => team.data.skills[skillId]?.timing?.specification === FINISHER;
  const cast = team.skills.map(({ operator, part: { skillId, kind, beside } }) =>
    hear({ type: "cast", frame: 0, operator: team.id(operator), skillId, kind, finisher: isFinisher(skillId), controlled: false, ...(beside ? { beside: true } : {}) }),
  );
  const buffs = team.buffs.map(({ operator, part }) => {
    const named = { frame: 0, operator: team.id(operator), buff: part.id, ...(part.gameBuff ? { gameBuff: part.gameBuff } : {}) };
    const recipients = part.target === "enemy" ? [] : team.builds.map((build) => build.operator);
    const given: BattleEvent = { type: "buffApplied", ...named, categories: Object.keys(buffReach(part)) as BuffCategory[], recipients, fromKind: "none" };
    return {
      given: hear(given),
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
  const byElement = (kind: "burst" | "burstApplied") => ELEMENTS.map((element) => hear((operator) => ({ kind, frame, operator, element })));
  return {
    inflicted: ELEMENTS.map((element) => STACKS.map((stacks) => hear((operator) => ({ kind: "inflicted", frame, operator, element, stacks })))),
    burstApplied: byElement("burstApplied"),
    burst: byElement("burst"),
    consumed: ELEMENTS.map((element) => hear((operator) => ({ kind: "consumed", frame, operator, element, stacks: 1 }))),
    reaction: REACTIONS.map(([status, element]) =>
      ELEMENTS.map((consumed) => hear((operator) => ({ kind: "reaction", frame, operator, status, element, level: 1, consumed, initialHit: true }))),
    ),
    vulnerable: [0, ...STACKS].map((before) => [0, ...STACKS].map((stacks) => hear((operator) => ({ kind: "vulnerable", frame, operator, stacks, before })))),
    lift: [false, true].map((forced) => hear((operator) => ({ kind: "physical", frame, operator, status: "lift", level: 1, forced }))),
    shatter: hear((operator) => ({ kind: "shatter", frame, operator, level: 1 })),
    control: controls.map((status) => hear((operator) => ({ kind: "control", frame, operator, status, frames: 1, freezes: false }))),
  };
}
