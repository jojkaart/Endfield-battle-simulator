// The proof while the core is being built up: the engine and the core play the same fight, by the same presses or each by
// the same rule list, and every landing, the state at the end and the run's own numbers are compared. Frames, hits and
// crits must be equal; damage may differ by the order in which sums are added.
import { ATK_SNAPSHOT_ZONES, FPS, PLAYER_PROFILES, advance, applyNow, comboReadyFrame, createContext, hitAt, hitCount, init, playRules, type GameData, type LandedHit, type PlayerProfile, type PolicyRun, type RotationAction, type RuleList, type TimelineContext, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { compileFight, energyAtStart, type CompiledFight, type Names } from "./compiler/compile.ts";
import { compileRules } from "./compiler/rules.ts";
import { CARRIED_LINK, LINK, isOnlyOurs } from "./compiler/team.ts";
import { Unsupported } from "./compiler/gaps.ts";
import { LeanCore, NEVER, begins, buffsOf, spAtEnd, type FightRecord, type Landing, type Presses, type Report, type Run, type Tally } from "./core.ts";

/** How far two sums of the same numbers may lie apart. */
const TOLERANCE = 1e-9;
const REACTIONS = ["combustion", "electrification", "solidification", "corrosion"] as const;

export interface Comparison {
  readonly landings: number;
  /** The last landing's frame: near the fight's end where the whole fight was compared. */
  readonly end: number;
  /** The largest relative difference of a landing's damage. */
  readonly worst: number;
  readonly problems: readonly string[];
}

/** The engine's fight by the rules, with what replays it. */
interface EngineRun {
  readonly run: PolicyRun;
  readonly seed: number;
  readonly ctx: TimelineContext;
}

/** Frames between the states looked at before halving. */
const STRIDE = 10 * FPS;

/** Who follows a list where nobody is named. */
export const USUAL_PLAYER = PLAYER_PROFILES["logs"] as PlayerProfile;

/** A team's fight compiled for the core, with the rule list both sides play it by. */
export class ComparedFight {
  readonly compiled: CompiledFight;
  private readonly data: GameData;
  private readonly scenario: TimelineScenario;
  private readonly list: RuleList;
  private readonly player: PlayerProfile | null;
  private readonly stepping: "events" | "frames";
  private readonly core: LeanCore;

  /**
   * Null: the player without a profile (`tight`). `frames`: the engine's player looks on every frame, for a kit whose ways
   * on he otherwise overlooks (docs/open-problems.md, "Known model errors").
   */
  constructor(data: GameData, scenario: TimelineScenario, list: RuleList, player: PlayerProfile | null = USUAL_PLAYER, stepping: "events" | "frames" = "events") {
    this.data = data;
    this.scenario = scenario;
    this.list = list;
    this.player = player;
    this.stepping = stepping;
    this.compiled = compileFight(data, scenario);
    this.core = new LeanCore(this.compiled.model, "checked");
  }

  /** The engine's run by the rules against the core's: by the engine's presses, and by the list itself, whose report comes along. */
  compare(seed: number): Comparison & { readonly report: Report } {
    const { names } = this.compiled;
    const { run, ctx } = this.engineRun(seed);
    const engine = engineReplay(ctx, run.rotation);
    const how = { energy: energyAtStart(names, this.scenario), record: true, looks: true, endState: true };
    const byPresses = compareFight(engine, this.core.playOne(seed, { presses: pressesOf(names, run.rotation) }, how), names);
    const own = this.core.playOne(seed, { rules: compileRules(names, this.list, this.player) }, how);
    const byRules = [...compareRun(run, own, names), ...compareFight(engine, own, names).problems];
    return { ...byPresses, problems: [...byPresses.problems, ...byRules.map((x) => `by its rules, ${x}`)], report: own };
  }

  /** What differs between the two states in the middle of a fight, at each of some frames. */
  compareAt(seed: number, frames: readonly number[]): string[] {
    const engine = this.engineRun(seed);
    return frames.flatMap((frame) => this.statesAt(engine, frame).problems);
  }

  /** The frame on which the two states come apart, what differs there, and what happened in the second before. */
  firstDifference(seed: number): string[] {
    const engine = this.engineRun(seed);
    const end = this.scenario.durationFrames;
    const differs = (frame: number) => this.statesAt(engine, frame).problems.length > 0;
    let equal = 0;
    while (equal + STRIDE < end && !differs(equal + STRIDE)) equal += STRIDE;
    let other = Math.min(equal + STRIDE, end);
    if (!differs(other)) return ["no state differs where it was looked at, only what landed or what the player did"];
    while (other - equal > 1) {
      const middle = (equal + other) >> 1;
      if (differs(middle)) other = middle;
      else equal = middle;
    }
    const { names } = this.compiled;
    const { state, problems } = this.statesAt(engine, other);
    const justBefore = (frame: number) => frame > other - FPS && frame <= other;
    const presses = engine.run.rotation.filter(({ at }) => justBefore(at as number)).map(({ at, skill }) => `pressed at ${at}: ${skill}`);
    const landings = Array.from({ length: hitCount(state) }, (_, i) => engineLanding(state, i, names)).filter(({ frame }) => justBefore(frame)).map(({ frame, what }) => `landed at ${frame}: ${what}`);
    return [`the states are equal at frame ${equal}`, ...problems, ...presses, ...landings];
  }

  private statesAt({ run, ctx, seed }: EngineRun, frame: number): { readonly state: TimelineState; readonly problems: string[] } {
    const { model, names } = this.compiled;
    const rotation = run.rotation.filter(({ at }) => (at as number) <= frame);
    const core = new LeanCore({ ...model, fightFrames: frame }, "checked");
    const report = core.playOne(seed, { presses: pressesOf(names, rotation) }, { energy: energyAtStart(names, this.scenario), record: true, endState: true });
    const state = engineReplay(ctx, rotation, frame);
    return { state, problems: compareStates(state, report, names) };
  }

  private engineRun(seed: number): EngineRun {
    const scenario = { ...this.scenario, options: { ...this.scenario.options, seed } };
    const run = playRules(this.data, scenario, this.list, { seed, stepping: this.stepping, ...(this.player && { player: this.player }) });
    return { run, seed, ctx: createContext(this.data, { ...scenario, rotation: [] }) };
  }
}

/** The engine playing a schedule of presses up to a frame and nothing else: no gate is judged. */
export function engineReplay(ctx: TimelineContext, rotation: readonly RotationAction[], until = ctx.scenario.durationFrames): TimelineState {
  let state = init(ctx);
  for (const press of rotation) state = applyNow(ctx, advance(ctx, state, press.at as number), press);
  return advance(ctx, state, until);
}

export function pressesOf(names: Names, rotation: readonly RotationAction[]): Presses {
  return rotation.map(({ at, skill, operator }) => {
    if (skill === "swap") {
      // The player only ever takes control back for the one he controls.
      if (operator !== names.operators[names.controlled]) throw new Unsupported([{ feature: "a swap to another operator", where: "the rotation" }]);
      return [at as number, null];
    }
    const number = names.skills.findIndex((x) => x.id === skill);
    if (number < 0) throw new Unsupported([{ feature: `a press of ${skill}`, where: "the rotation" }]);
    return [at as number, number];
  });
}

/** The parts of the core's state a comparison reads, as its structs write them. */
interface CoreState {
  readonly casts: number;
  readonly now: number;
  readonly schedule: { readonly entries: readonly { readonly due: { readonly frame: number; readonly what: unknown } }[] };
  readonly acts: { readonly controlled: number; readonly operators: readonly { readonly running: Acting | null; readonly chain: readonly NextStep[] }[] };
  readonly buffs: { readonly active: readonly ActiveBuff[] };
  readonly statuses: Statuses;
  readonly stagger: { readonly bar: number; readonly staggered_until: number | null };
  readonly sp: { readonly amount: number; readonly returned: number; readonly counted_at: number; readonly paused_until: number };
  readonly energy: readonly number[];
  readonly stacks: { readonly counts: readonly number[] };
  readonly cooldowns: { readonly over: readonly number[] };
  readonly limits: { readonly waiting: readonly { readonly trigger: number; readonly until: number; readonly on: "Anything" | { readonly By: number } | { readonly Of: number } }[] };
  readonly windows: { readonly open: readonly (OpenWindow | null)[] };
  readonly stops: { readonly running: readonly { readonly start: number; readonly length: number }[]; readonly show_over: number };
}

interface Acting {
  readonly skill: number;
  readonly cast: number;
  readonly started: number;
}

interface NextStep {
  readonly skill: number;
  readonly from: number;
  readonly until: number;
}

interface OpenWindow {
  readonly from: number;
  readonly until: number;
  readonly count: number;
  readonly while_buff: number | null;
}

interface ActiveBuff {
  readonly buff: number;
  readonly given: number;
  readonly ends: number;
  readonly next_tick: number;
  readonly recorded: number;
  readonly kept_by: number | null;
}

interface Statuses {
  readonly infliction: { readonly element: string; readonly stacks: number; readonly ends: number } | null;
  readonly vulnerable: { readonly stacks: number; readonly ends: number } | null;
  readonly reactions: readonly ({ readonly level: number; readonly ends: number; readonly next_tick: number } | null)[];
  readonly breach: { readonly level: number; readonly ends: number } | null;
  readonly frozen_until: readonly number[];
}

/** The engine's fight against the core's, which was asked for its record, its looks and its end state. */
export function compareFight(engine: TimelineState, report: Report, names: Names): Comparison {
  const { landings } = report.statistics.record as FightRecord;
  const problems: string[] = [];
  const count = hitCount(engine);
  if (count !== landings.length) problems.push(`${count} landings in the engine, ${landings.length} in the core`);
  let worst = 0;
  const compared = Array.from({ length: Math.min(count, landings.length) }, (_, i) => engineLanding(engine, i, names));
  // A fight of the mean (crit mode `expected`) doesn't say on the engine's side how likely a crit was, nor does a hit
  // that is sure to crit.
  const saysChance = compared.some(({ chance }) => chance > 0);
  for (const [i, theirs] of compared.entries()) {
    const landing = coreLanding(names, landings[i] as Landing);
    const ours = saysChance && landing.chance < 1 ? landing : { ...landing, chance: 0 };
    worst = Math.max(worst, Math.abs(ours.damage - theirs.damage) / Math.max(1, theirs.damage));
    if (!equal(theirs, ours)) problems.push(`landing ${i}: ${JSON.stringify(theirs)} in the engine, ${JSON.stringify(ours)} in the core`);
  }
  problems.push(...compareStates(engine, report, names));
  return { landings: landings.length, end: landings.at(-1)?.frame ?? 0, worst, problems };
}

/** The state each side's fight ended in: the core's and its record were asked for. */
export function compareStates(engine: TimelineState, report: Report, names: Names): string[] {
  const { now } = report.endState as CoreState;
  return differences(engineWords(engine, names), coreWords(report, names)).map((x) => `at frame ${now}, ${x}`);
}

/** What the engine says of a fight it played by a rule list against what the core says of its own. */
export function compareRun(engine: PolicyRun, report: Report, names: Names): string[] {
  const run = report.run as Run;
  const { damage } = report.statistics;
  const theirs = {
    presses: engine.rotation.map((press) => `${press.at} ${press.skill}`),
    damage: engine.total,
    openerEnd: engine.openerEnd,
    givenUp: engine.givenUp.map(({ frame, rule }) => [frame, rule]),
    ruleOfEach: engine.presses.map(({ rule }) => rule),
    followed: engine.fired,
    byOperator: names.operators.map((operator) => engine.perOperator[operator] ?? 0),
  };
  const ours = {
    presses: run.presses.map(([frame, skill]) => `${frame} ${skill === null ? "swap" : names.skills[skill]?.id}`),
    damage,
    openerEnd: run.openerEnd ?? 0,
    givenUp: run.givenUp.map(({ frame, rule }) => [frame, rule]),
    ruleOfEach: run.presses.map(([, , step]) => step?.[0] ?? null),
    followed: engine.fired.map((_, rule) => run.presses.filter((press) => begins(press, rule)).length),
    byOperator: damageByOperator(report, names),
  };
  return differences(theirs, ours).concat(firstOther(theirs.presses, ours.presses));
}

function firstOther(theirs: readonly string[], ours: readonly string[]): string[] {
  const at = theirs.findIndex((press, i) => press !== ours[i]);
  return at < 0 ? [] : [`press ${at}: ${theirs[at]} in the engine, ${ours[at]} in the core`];
}

function damageByOperator({ statistics }: Report, names: Names): number[] {
  const sum = (tallies: readonly Tally[], isOf: (index: number) => boolean) => tallies.reduce((all, x, i) => all + (isOf(i) ? x.damage : 0), 0);
  return names.operators.map((id, operator) => sum(statistics.hits, (i) => names.hits[i]?.operator === id) + sum(statistics.statuses, (i) => names.classes[i]?.operator === operator));
}

function differences<T extends object>(theirs: T, ours: T): string[] {
  return (Object.keys(theirs) as (keyof T)[]).flatMap((what) => {
    if (equal(theirs[what], ours[what])) return [];
    const [a, b] = [alone(theirs[what], ours[what]), alone(ours[what], theirs[what])].map((x) => JSON.stringify(x).slice(0, 1000));
    return [`${String(what)}: ${a} in the engine, ${b} in the core`];
  });
}

/** Of a list what the other doesn't have too. */
function alone(list: unknown, other: unknown): unknown {
  return Array.isArray(list) && Array.isArray(other) ? list.filter((x) => !other.some((y) => equal(x, y))) : list;
}

function equal(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(a));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return a === b;
  return equal(Object.entries(a), Object.entries(b));
}

interface ComparedLanding {
  readonly frame: number;
  readonly what: string;
  readonly crit: boolean;
  readonly chance: number;
  readonly damage: number;
  /** The buffs that had a part in it; without Links, which the engine doesn't name as one. */
  readonly raisedBy: readonly string[];
}

function engineLanding(state: TimelineState, index: number, names: Names): ComparedLanding {
  const hit = hitAt(state, index) as NonNullable<ReturnType<typeof hitAt>>;
  const status = hit.skillId.startsWith("reaction:");
  const what = status ? `${hit.operator} ${hit.skillId.slice("reaction:".length)}` : `${hit.operator} ${hit.skillId} ${hit.hitId} of cast ${hit.cast ?? "none"}`;
  return { frame: hit.frame, what, crit: hit.crit === true, chance: hit.critSpread?.chance ?? 0, damage: hit.exact, raisedBy: eachOnce(raisesOf(hit, names)) };
}

/** Of a hit that isn't of the ATK the engine names what raises that all the same. */
function raisesOf(hit: LandedHit, names: Names): string[] {
  const { withoutAtk = false } = names.hits.find((x) => x.hitId === hit.hitId && x.skillId === hit.skillId && x.operator === hit.operator) ?? {};
  return hit.modifiers.flatMap(({ kitBuff, zone }) => (kitBuff && !(withoutAtk && ATK_SNAPSHOT_ZONES.has(zone)) ? [`${kitBuff.owner} ${kitBuff.id}`] : []));
}

function coreLanding(names: Names, landing: Landing): ComparedLanding {
  const { frame, source, cast, crit, crit_chance: chance, damage } = landing;
  const buffs = buffsOf(landing).map((buff) => names.buffs[buff] as Names["buffs"][number]).filter(({ id }) => id !== CARRIED_LINK);
  const told = { crit, chance, damage, raisedBy: eachOnce(buffs.map(({ owner, id }) => `${owner} ${id}`)) };
  if ("hit" in source) {
    const { operator, skillId, hitId } = names.hits[source.hit] as Names["hits"][number];
    return { frame, what: `${operator} ${skillId} ${hitId} of cast ${cast ?? "none"}`, ...told };
  }
  const { operator, kind } = names.classes[source.status] as Names["classes"][number];
  return { frame, what: `${names.operators[operator]} ${kind}`, ...told };
}

const eachOnce = (names: readonly string[]) => [...new Set(names)].sort();

/** What the two states are compared by, in numbers and words a reader knows. */
export interface State {
  /** By operator. */
  readonly acting: readonly string[];
  readonly buffs: readonly string[];
  readonly casts: number;
  readonly controlled: number;
  readonly cooldowns: readonly number[];
  readonly energy: readonly number[];
  readonly breach: unknown;
  /** By operator and what gave it, so far: the SP the team spent, a hit, or a trigger; and what full gauges didn't take. */
  readonly energyGiven: readonly (readonly [from: string, amount: number])[];
  readonly energyLost: readonly (readonly [operator: string, amount: number])[];
  readonly frozenUntil: number;
  readonly infliction: unknown;
  /** The triggers that can't act again yet, or for a cast. */
  readonly limits: readonly string[];
  /** The frames the team's Links end on. */
  readonly links: readonly number[];
  readonly nextAttacks: readonly string[];
  readonly reactions: readonly string[];
  /** The frames of what is still to come. */
  readonly scheduled: readonly number[];
  readonly sp: readonly number[];
  /** By operator and the skill or trigger that gave it, so far. */
  readonly spGiven: readonly (readonly [from: string, amount: number])[];
  readonly spLost: number;
  /** The frame the last ultimate's cinematic is over. */
  readonly show: number | null;
  /** What the kits count. */
  readonly stacks: readonly number[];
  readonly stagger: readonly (number | null)[];
  /** The frames what slows the clocks starts and ends on. */
  readonly stops: readonly string[];
  readonly vulnerable: unknown;
  readonly windows: readonly string[];
}

const frameOf = (frame: number | undefined) => (frame === undefined || frame >= NEVER ? "never" : frame);

/** `kept`: a cast used it up and keeps it for its hits; once they have landed the engine may end it too early (lean-core.md, "Changes on their way"). */
function buffWords(name: string, buff: { readonly given: number; readonly ends: number; readonly nextTick: number | undefined; readonly recorded: number; readonly kept: boolean }): string[] {
  if (buff.kept) return buff.ends >= NEVER ? [`${name} kept by a cast`] : [];
  return [`${name} from ${buff.given} to ${frameOf(buff.ends)}, next tick ${frameOf(buff.nextTick)}, recorded ${buff.recorded.toPrecision(8)}`];
}

export function engineWords(state: TimelineState, names: Names): State {
  const { infliction, vulnerable, statuses, physical } = state.enemy;
  const windowOf = (window: Names["windows"][number]) => {
    const operator = names.operators[window.operator] as string;
    return state.comboWindow[window.skill === undefined ? operator : `${operator}>${names.skills[window.skill]?.id}`];
  };
  const step = (operator: string) => {
    const next = state.chainNext[operator];
    return next && next.until >= state.frame ? `${next.skill} from ${next.from} to ${next.until}` : "none";
  };
  // Nothing reads how long the enemy lies there after another physical status.
  const breach = physical.find((x) => x.status === "breach" && x.expiresAt > state.frame);
  return {
    acting: names.operators.map((operator) => state.acting[operator]).map((x) => (x ? `${x.skill} of cast ${x.cast} from ${x.frame}` : "nothing")),
    breach: breach ? [breach.level, breach.expiresAt] : null,
    buffs: state.buffs.flatMap((x) => buffWords(`${x.owner} ${x.id}`, { given: x.appliedAt, ends: x.expiresAt, nextTick: x.nextTick, recorded: x.records?.total ?? 0, kept: x.cast !== undefined })).sort(),
    casts: state.casts.length,
    controlled: names.operators.indexOf(state.controlled),
    cooldowns: names.skills.map((skill) => Math.ceil(state.readyAt[skill.id] ?? 0)),
    energy: names.operators.map((operator) => state.energy[operator] ?? 0),
    energyGiven: together(Object.entries(state.energyGained).flatMap(([operator, given]) => Object.entries(given).map(([source, amount]) => [`${operator} ${source}`, amount] as const))),
    energyLost: together(Object.entries(state.energyOverflow)),
    frozenUntil: Math.max(state.enemyFrozenUntil, ...Object.values(state.enemyFrozenBy), state.frame),
    infliction: infliction && infliction.expiresAt > state.frame ? [infliction.element, infliction.stacks, infliction.expiresAt] : null,
    // By "operator:trigger", ":whom" for each operator and "@cast" for each cast; once a fight is only a count.
    limits: Object.entries(state.triggerState).flatMap(([key, x]) => (key.includes("@") ? [key] : x.readyAt > state.frame ? [`${key} until ${x.readyAt}`] : [])).sort(),
    links: state.link.filter((ends) => ends > state.frame).sort((a, b) => a - b),
    nextAttacks: names.operators.map(step),
    reactions: statuses.map((x) => `${x.status} ${x.level} to ${x.expiresAt}, next tick ${frameOf(x.nextTickAt)}`).sort(),
    // The enemy's attacks show in what they set off; of a branch the core schedules one. A cooldown's end that a trigger waits for is a mark in the engine.
    scheduled: [
      ...state.scheduled.flatMap((x) => (x.kind === "enemyAction" || isInPlace(x, state.scheduled) || lacksLink(x, state, names) ? [] : [x.frame])),
      ...Object.keys(state.comboCooling ?? {}).map((operator) => comboReadyFrame(state, names.windows[names.operators.indexOf(operator)]?.skills ?? [])),
    ].sort((a, b) => a - b),
    sp: [state.sp, state.spReturned],
    // Its sources are "hit <skill> <hit>" and "kit:<trigger>".
    spGiven: together(Object.entries(state.spGained).flatMap(([operator, given]) => Object.entries(given).map(([source, sp]) => [`${operator} ${/^hit (\S+)|^kit:(.*)/.exec(source)?.slice(1).join("")}`, sp] as const))),
    spLost: state.spOverflow,
    show: state.showUntil > state.frame ? state.showUntil : null,
    stacks: names.stacks.map(({ owner, id }) => state.stacks[owner]?.[id] ?? 0),
    stagger: [state.stagger.poise, state.stagger.until ?? null],
    stops: state.slowdowns.map((x) => ({ start: x.start, end: x.start + x.scales.length })).filter((x) => x.end > state.frame).map((x) => `${x.start} to ${x.end}`).sort(),
    vulnerable: vulnerable && vulnerable.expiresAt > state.frame ? [vulnerable.stacks, vulnerable.expiresAt] : null,
    windows: names.windows.map(windowOf).map((x) => (x && x.until >= state.frame ? `${x.from} to ${frameOf(x.until)} ×${x.count}` : "shut")),
  };
}

/** Whether another hit of its branch comes before it. */
function isInPlace(coming: TimelineState["scheduled"][number], all: TimelineState["scheduled"]): boolean {
  const ofBranch = all.find((x) => coming.kind === "hit" && coming.branch !== undefined && x.kind === "hit" && x.branch === coming.branch);
  return ofBranch !== undefined && ofBranch !== coming;
}

/** Whether it is a hit that won't land for want of a Link its cast took, which the core knows as the cast starts. */
function lacksLink(coming: TimelineState["scheduled"][number], { casts }: TimelineState, names: Names): boolean {
  if (coming.kind !== "hit" || coming.cast === undefined || casts[coming.cast.index]?.link) return false;
  return names.hits.some((x) => x.needsLink && x.hitId === coming.hitId && x.skillId === coming.skillId && x.operator === coming.operator);
}


/** When a cooldown is over as things are. While a buff makes it faster the engine says so, the core as if the buff had gone. */
function cooldownOver(names: Names, { now, buffs }: CoreState, over: number, skill: number): number {
  const faster = names.fasterCooldowns.find((x) => x.skills.includes(skill) && buffs.active.some(({ buff, ends }) => buff === x.buff && ends > now));
  if (!faster || over <= now) return over;
  const ends = buffs.active.find(({ buff }) => buff === faster.buff)?.ends as number;
  const atThisSpeed = now + Math.ceil((over - now) / (1 + faster.by));
  return atThisSpeed <= ends ? atThisSpeed : over - faster.by * (ends - now);
}

/** Amounts with a name each, those of one name added up; none of 0, nor of what rounding leaves of one (an energy cost paid back to the bar). */
function together(amounts: readonly (readonly [from: string, amount: number])[]): [string, number][] {
  const sums = new Map<string, number>();
  for (const [from, amount] of amounts) if (Math.abs(amount) > 1e-9) sums.set(from, (sums.get(from) ?? 0) + amount);
  return [...sums].sort(([a], [b]) => (a < b ? -1 : 1));
}

/** Its record and end state were asked for. */
export function coreWords({ endState, statistics }: Report, names: Names): State {
  const state = endState as CoreState;
  const { now, statuses } = state;
  const { sp, energy } = statistics.record as FightRecord;
  const energySource = (from: FightRecord["energy"][number]["from"]) => (from === "spentSp" ? "sp" : from === "hit" ? "hits" : `kit:${names.triggers[from.trigger.id]?.id}`);
  const { infliction, vulnerable, reactions, breach } = statuses;
  const skill = (number: number) => names.skills[number]?.id;
  const { active } = state.buffs;
  const runs = (buff: number, since: number) => active.some((x) => x.buff === buff && x.kept_by === null && x.given <= since && x.ends > now);
  const isOpen = (x: OpenWindow | null): x is OpenWindow => x !== null && x.until >= now && (x.while_buff === null || runs(x.while_buff, x.from));
  const step = ([next]: readonly (NextStep | null)[]) => (next && next.until >= now ? `${skill(next.skill)} from ${next.from} to ${next.until}` : "none");
  return {
    acting: state.acts.operators.map(({ running }) => (running ? `${skill(running.skill)} of cast ${running.cast} from ${running.started}` : "nothing")),
    breach: breach && breach.ends > now ? [breach.level, breach.ends] : null,
    buffs: active.flatMap((x) => {
      const { owner, id } = names.buffs[x.buff] as Names["buffs"][number];
      if (isOnlyOurs(id)) return [];
      return buffWords(`${owner} ${id}`, { given: x.given, ends: x.ends, nextTick: x.next_tick, recorded: x.recorded, kept: x.kept_by !== null });
    }).sort(),
    casts: state.casts,
    controlled: state.acts.controlled,
    cooldowns: state.cooldowns.over.map((over, skill) => cooldownOver(names, state, over, skill)),
    energy: state.energy,
    energyGiven: together(energy.map(({ to, from, amount }) => [`${names.operators[to]} ${energySource(from)}`, amount])),
    energyLost: together(energy.map(({ to, lost }) => [names.operators[to] as string, lost])),
    frozenUntil: Math.max(...statuses.frozen_until, now),
    infliction: infliction && infliction.ends > now ? [infliction.element, infliction.stacks, infliction.ends] : null,
    limits: state.limits.waiting.flatMap(({ trigger, until, on }) => {
      const { owner, id } = names.triggers[trigger] as Names["triggers"][number];
      if (on !== "Anything" && "Of" in on) return [`${owner}:${id}@${on.Of}`];
      return until > now && until < NEVER ? [`${owner}:${id}${on === "Anything" ? "" : `:${names.operators[on.By]}`} until ${until}`] : [];
    }).sort(),
    links: active.filter((x) => names.buffs[x.buff]?.id === LINK && x.ends > now).map((x) => x.ends).sort((a, b) => a - b),
    nextAttacks: state.acts.operators.map(({ chain }) => step(chain)),
    reactions: reactions.flatMap((x, i) => (x && x.ends > now ? [`${REACTIONS[i]} ${x.level} to ${x.ends}, next tick ${frameOf(i === 0 ? x.next_tick : undefined)}`] : [])).sort(),
    scheduled: state.schedule.entries.map(({ due }) => due.frame).sort((a, b) => a - b),
    sp: [spAtEnd(state), state.sp.returned],
    spGiven: together(sp.map(({ source, amount }) => [`${names.operators[names.spSources[source]?.operator ?? -1]} ${names.spSources[source]?.from}`, amount])),
    spLost: sp.reduce((sum, { lost }) => sum + lost, 0),
    show: state.stops.show_over > now ? state.stops.show_over : null,
    stacks: state.stacks.counts,
    stagger: [state.stagger.bar, state.stagger.staggered_until],
    stops: state.stops.running.map((x) => ({ start: x.start, end: x.start + x.length })).filter((x) => x.end > now).map((x) => `${x.start} to ${x.end}`).sort(),
    vulnerable: vulnerable && vulnerable.ends > now ? [vulnerable.stacks, vulnerable.ends] : null,
    windows: state.windows.open.map((x) => (isOpen(x) ? `${x.from} to ${frameOf(x.until)} ×${x.count}` : "shut")),
  };
}
