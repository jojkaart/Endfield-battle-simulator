// A logged fight for the lean core (docs/design/lean-core-stage5.md, section 3): what was seen of it, as the core's
// `Watched` takes it. The casts, holds and the crits read from values are the old replay's, which settled them. Of its
// states only what it read off the log itself: how long a buff was listed, whose infliction a combo repeats. What the log
// says (choices, pickups, Staggers, the enemy's HP and lives) comes from packages/logs' readers.
import { COMBO_WINDOW_FRAMES, afterCantCast, allActions, breakHoldFrames, FPS, engineReading, windowKey, skillCosts, spStart, staggerFrames, type GameData, type KitHit, type TimelineScenario } from "@efsim/engine";
import { LeanCore, SHIELD_BROKEN, compileFight, energyAtStart, type CompiledFight, type Report, type Seen, type SeenHit, type Watched } from "@efsim/lean";
import {
  awayWindows, breakHoldStarts, fixtureData, fixtureRevivals, frameOf, logClockHolds, loggedBreaks, loggedChoices, loggedEnemyHp, loggedPickups, loggedReactionLevels, loggedStagger,
  primaryCritRead, unaidedScenario, valueFirings,
  type CheckComposition, type EngineCheck, type LogFixture, type LogHit,
} from "@efsim/logs";
import { pathOf } from "./castpath.ts";
import { buffClocks } from "./watchedbuffs.ts";

export interface WatchedLog {
  readonly compiled: CompiledFight;
  readonly seen: readonly Watched[];
  readonly energy: readonly number[];
  /** The frames of the fight before the log's first: what was pressed before it. */
  readonly lead: number;
  /** What the old replay is told of the log and the core isn't, and how often. */
  readonly notSaid: Readonly<Record<string, number>>;
}

type MadeCast = EngineCheck["replay"]["made"][number]["cast"];
type ReplayedCast = Pick<MadeCast, "operator" | "landings"> & Partial<MadeCast>;
type PlacedHit = ReplayedCast["landings"][number];
interface PlacedCast {
  readonly cast: ReplayedCast;
  readonly skillId: string;
  readonly frame: number;
}

/** On one frame: what ends or holds, then the casts in the order they were made, then the Stagger one of their hits made. */
const FIRST = 0;
const CASTS = 1;
const LAST = 2;

/** Frames after the last logged hit that are played too: a landing may come a little later in the core. */
const AFTER_THE_LOG = FPS;

export function watchLog(raw: GameData, fx: LogFixture, composed: CheckComposition): WatchedLog {
  const data = fixtureData(raw, fx);
  if (fx.severalTargets) throw new Error("the lean core can't play several targets");
  const check = composed.check();
  const { replay } = check;
  const casts = placedCasts(check);
  const lead = Math.max(0, ...casts.map(({ frame }) => -frame));
  const controlled = casts.find(({ cast, frame }) => frame >= 0 && takesControl(cast))?.cast.operator;
  const { team, target, durationFrames, startEnergy, stageSp } = unaidedScenario(data, fx, controlled);
  const scenario: TimelineScenario = { team, target, durationFrames: durationFrames + lead + AFTER_THE_LOG, rotation: [], options: { crit: "distribution", teammateAttacks: true, reachShare: 1 }, ...(controlled && { controlled }), ...(startEnergy && { startEnergy }), ...(stageSp && { stageSp }) };
  const compiled = compileFight(data, scenario, { watched: true });
  const { names, ctx } = compiled;

  const said: { readonly frame: number; readonly rank: number; readonly what: Seen }[] = [];
  const say = (frame: number, rank: number, what: Seen) => said.push({ frame: Math.max(0, frame + lead), rank, what });
  const operator = (id: string) => names.operators.indexOf(id);
  const trigger = (owner: string, id: string) => names.triggers.findIndex((x) => x.owner === owner && x.id === id);

  for (const { trigger: number, frame, options } of choicesOf(loggedChoices(data, fx), trigger)) say(frame, FIRST, { chose: { trigger: number, options } });
  const atStart = energyAtStart(names, scenario);
  // What a press before the log cost nobody saw.
  if (lead > 0) {
    say(0, FIRST, { sp: spStart(ctx) });
    say(0, FIRST, { energy: atStart });
  }
  for (const { frame, operator: id, skillId } of replay.spTopUps) say(frame, FIRST, { sp: skillCosts(ctx, id, skillId, 0).spCost });
  const hits = new PlacedHits(compiled, fx, check, casts);
  const away = awayWindows(fx).map(({ from, to }) => ({ from: frameOf(from), to: frameOf(to) }));
  let inControl = controlled;
  for (const { cast, skillId, frame } of casts) {
    const skill = names.skills.findIndex((x) => x.id === skillId && names.operators[x.operator] === cast.operator);
    if (skill < 0) throw new Error(`the core has no skill ${skillId}`);
    if (takesControl(cast) && cast.operator !== inControl) {
      inControl = cast.operator;
      say(frame, CASTS, { control: operator(cast.operator) });
    }
    const lit = cast.kind !== "combo" ? undefined : litBy(replay, ctx, cast.operator, skillId, frame);
    const window = names.windows.findIndex((x) => names.operators[x.operator] === cast.operator && x.skills.includes(skillId));
    if (lit !== undefined && window >= 0) say(frame, CASTS, { lit: { window, element: lit } });
    const { jumps, landings } = pathOf(ctx, { operator: cast.operator, skillId, controlled: cast.operator === inControl, chance: cast.chanceJumps ?? {}, landings: cast.landings });
    for (const id of followUpsTo(ctx, cast)) say(frame - FOLLOW_UP_FRAMES, LAST, { undone: { trigger: trigger(cast.operator, id), until: frame + lead } });
    // The game wouldn't have let the one cut the other: they go on side by side.
    const before = frame > 0 ? replay.stateAt(frame - 1) : null;
    if (before && afterCantCast(ctx, before, cast.operator, frame, cast.kind ?? undefined) > frame) say(frame, CASTS, { goesOn: operator(cast.operator) });
    say(frame, CASTS, { cast: { skill, byItself: cast.teammate === true, jumps, hits: hits.of(skill, landings, frame + lead, lead) } });
    const misses: Seen = { misses: hits.all(skill) };
    // Of a hit that lands by chance the log shows each that did.
    const byChance = cast.landings.length > 0 ? hits.byChance(skill) : [];
    if (byChance.length > 0) say(frame, CASTS, { misses: byChance });
    if (cast.unlogged?.hits === "none") say(frame, CASTS, misses);
    // What was still under way as the enemy left, or began before they were back, found nobody.
    const goneAt = away.find(({ to }) => frame < to)?.from;
    if (goneAt !== undefined) say(Math.max(frame, goneAt), CASTS, misses);
    if (cast.cutAt === undefined) continue;
    // Nor does what the skill has left behind come any more.
    const over = cast.whiffs ? cast.cutAt : Math.max(frame + 1, cast.cutAt);
    say(over, FIRST, misses);
    const isLast = !casts.some((x) => x.cast.operator === cast.operator && frame < x.frame && x.frame <= over);
    if (!cast.whiffs && isLast) say(over, FIRST, { end: operator(cast.operator) });
  }
  for (const { frame, level } of loggedReactionLevels(data, fx, composed.placement, replay)) say(frame - 1, LAST, { stacks: level });
  const later = (at: number | null) => (at === null ? null : at + lead);
  for (const { frame, owner, buff, given = null, ends, ticks } of buffClocks(ctx.kits, replay, durationFrames)) {
    // What one operator alone is given is as many buffs of the core as there are operators.
    const all = names.buffs.flatMap((x, index) => (x.owner === owner && x.id === buff ? [index] : []));
    for (const one of all) say(frame, FIRST, { lasts: { buff: one, given: later(given), ends: later(ends), ticks: later(ticks) } });
  }
  const breakFrames = breakHoldFrames(undefined);
  // The log has some breaks a while after the clocks stood still for them; none do inside an ultimate's stop.
  const early = breakHoldStarts(fx, breakFrames, undefined).filter((x) => x.from < x.at);
  const inUltimate = (frame: number) => replay.appliedStops.some((x) => x.ultimate && frame >= x.start && frame < x.start + x.scales.length);
  for (const { frame, frames, clocks } of logClockHolds(fx, { hidden: replay.hiddenHolds?.holds ?? [], breaks: early.filter((x) => !inUltimate(x.from)), breakFrames })) say(frame, FIRST, { hold: { frames, all: clocks === "all" } });
  for (const { from, by, calm } of staggersOf(fx, staggerFrames(ctx))) {
    say(from, LAST, { staggered: { by: operator(by), stops: !early.some((x) => x.at === from) } });
    say(calm, FIRST, "calm");
  }
  for (const { owner, trigger: { id }, at } of loggedPickups(data, fx)) if (trigger(owner, id) >= 0) say(frameOf(at), FIRST, { touched: trigger(owner, id) });
  // A dive that hit nothing, which only what it set off shows.
  for (const { owner, trigger: { id }, fired } of valueFirings(data, fx)) if (trigger(owner, id) >= 0) say(frameOf(fired), FIRST, { touched: trigger(owner, id) });
  // The first hit the log has is the first the enemy's shield let through.
  const shield = names.triggers.findIndex(({ id }) => id === SHIELD_BROKEN);
  if (shield >= 0) say(frameOf(Math.min(...fx.hits.map(({ t }) => t))), FIRST, { touched: shield });
  for (const { from, fraction } of loggedEnemyHp(data, fx, engineReading(scenario, "enemy-hp")) ?? []) say(from, FIRST, { enemy: fraction });
  const { comboReset, sp } = ctx.enemy.revival?.level ?? {};
  for (const { lifeEnd, back } of fixtureRevivals(data, fx)) {
    if (comboReset) say(frameOf(lifeEnd) + 1, FIRST, "combosReady");
    if (sp !== undefined) say(frameOf(lifeEnd) + 1, FIRST, { sp: sp === "start" ? spStart(ctx) : sp });
    say(frameOf(back) - 1, FIRST, { energy: names.energyMax });
  }
  // The sort keeps what is said of one frame and rank in the order above.
  const seen = said.filter(({ frame }) => frame <= scenario.durationFrames).sort((a, b) => a.frame - b.frame || a.rank - b.rank);
  return { compiled, seen: seen.map(({ frame, what }) => [frame, what]), energy: atStart, lead, notSaid: notSaidOf(data, fx, composed, hits.notOfTheirCast) };
}

/** What of the log the old replay is told and the core isn't. */
function notSaidOf(data: GameData, fx: LogFixture, { placement, replay: { replay } }: CheckComposition, notOfTheirCast: number): Readonly<Record<string, number>> {
  const counts = {
    "hits of a cast's triggers": notOfTheirCast,
    "crits the log shows of what no cast lands": fx.hits.filter((hit) => hit.crit && (placement.hits.get(hit)?.cast.group ?? "trigger:").startsWith("trigger:")).length,
    "layers the stage gives the team": data.enemies[fx.enemy.id]?.teamBuff?.onCast?.layer ? 1 : 0,
    "casts the old replay couldn't make": replay.failed.length,
  };
  return Object.fromEntries(Object.entries(counts).filter(([, count]) => count > 0));
}

/** The core's fight, whole or up to a frame of the log. */
export function playWatched({ compiled, seen, energy, lead }: WatchedLog, until?: number): Report {
  const model = until === undefined ? compiled.model : { ...compiled.model, fightFrames: until + lead };
  const watched = until === undefined ? seen : seen.filter(([frame]) => frame <= until + lead);
  // Chance decides a crit nobody could tell and nothing else the log shows: any seed is as good.
  return new LeanCore(model).playOne(1, { watched }, { energy, record: true, looks: true, endState: true });
}

const FOLLOW_UP_FRAMES = 10;

const takesControl = (cast: ReplayedCast) => cast.kind === "basic" && !cast.teammate;

/** What was cast, by frame. Not what a kit's triggers cast by themselves: that a buff ran out, or what follows a skill. */
function placedCasts({ data, fx, replay }: EngineCheck): PlacedCast[] {
  const followsAnother = new Set(fx.team.flatMap(({ operator }) => (data.kits.operators[operator]?.skills ?? []).filter((x) => x.followUpOnly).map((x) => x.skillId)));
  const before = (replay.beforeLog ?? []).map((cast) => ({ cast: { ...cast, landings: [] }, skillId: cast.skillId, frame: frameOf(cast.start) }));
  const made = replay.made.filter(({ cast, skillId }) => !cast.expires && !followsAnother.has(skillId)).map(({ cast, skillId, frame }) => ({ cast, skillId, frame: Math.max(0, frame) }));
  return [...before, ...made];
}

/**
 * The infliction a combo repeats that was pressed with no icon lit in the core, as the old replay has it: that of what
 * lit it there, else of what last would have but for its cooldown, else the one the enemy has when it hits. The log
 * shows the press, so the icon was lit; what by, no hit says.
 */
function litBy(replay: EngineCheck["replay"], ctx: CompiledFight["ctx"], operator: string, skillId: string, frame: number): string | undefined {
  const key = windowKey(ctx, operator, skillId);
  const touched = replay.hits.find((hit) => hit.operator === operator && hit.skillId === skillId && hit.frame >= frame)?.frame;
  const state = touched === undefined ? null : replay.stateAt(touched - 1);
  const [lit] = (state?.scheduled ?? []).flatMap((x) => (x.kind === "hit" && x.operator === operator && x.skillId === skillId && x.eventSource ? [x.eventSource] : []));
  const latest = state?.comboTrigger[key];
  const source = lit ?? (latest !== undefined && frame - latest.frame <= COMBO_WINDOW_FRAMES ? latest.source : state?.enemy.infliction);
  return source && "element" in source ? source.element : undefined;
}

/**
 * Its operator's triggers that cast a skill logged alike a while after another: a cast the log shows within
 * FOLLOW_UP_FRAMES of when they would is theirs, a little later.
 */
function followUpsTo(ctx: CompiledFight["ctx"], { operator, key, slot, landings }: ReplayedCast): string[] {
  const kit = ctx.kits.get(operator);
  if (!kit || slot || key === undefined || landings.length === 0) return [];
  const isLoggedAlike = (skill: string) => kit.skills.find((x) => x.skillId === skill)?.hits.some(({ events }) => events.includes(key)) ?? false;
  return kit.triggers.filter((x) => x.delay && allActions(x.do).some((action) => action.kind === "cast" && isLoggedAlike(action.skill))).map(({ id }) => id);
}

/** What a trigger was seen to choose, as one list a cast: the choices it makes there one after the other. */
function choicesOf(choices: ReturnType<typeof loggedChoices>, trigger: (owner: string, id: string) => number): { readonly trigger: number; readonly frame: number; readonly options: readonly number[] }[] {
  const lists = new Map<string, { trigger: number; frame: number; options: number[] }>();
  for (const { owner, trigger: id, from, option } of choices) {
    const number = trigger(owner, id);
    if (number < 0) continue;
    const key = `${number} ${from}`;
    const list = lists.get(key) ?? { trigger: number, frame: from, options: [] };
    list.options.push(option);
    lists.set(key, list);
  }
  return [...lists.values()];
}

interface HitsOfModel {
  readonly skills: readonly { readonly hits: readonly number[] }[];
  readonly hits: readonly { readonly otherwise: number | null; readonly damage: { readonly later?: { readonly after: number } } | null }[];
}

/** The hits a cast was seen to land, on the frames the core lands them. */
class PlacedHits {
  private readonly compiled: CompiledFight;
  private readonly fx: LogFixture;
  private readonly check: EngineCheck;
  private readonly places: ReadonlyMap<string, number>;
  /** How many landings were of what a skill's triggers deal, which the core deals by itself. */
  notOfTheirCast = 0;

  constructor(compiled: CompiledFight, fx: LogFixture, check: EngineCheck, casts: readonly PlacedCast[]) {
    this.compiled = compiled;
    this.fx = fx;
    this.check = check;
    this.places = placesOf(casts);
  }

  of(skill: number, landings: readonly PlacedHit[], start: number, lead: number): SeenHit[] {
    const { hits, skills } = this.compiled.model as HitsOfModel;
    return landings.flatMap(({ hitId, nth, frame, ref }) => {
      const hit = skills[skill]?.hits.find((first) => this.canBe(first, hitId));
      // The placement has some of what a skill's triggers deal as hits of the skill.
      if (hit === undefined) {
        this.notOfTheirCast++;
        return [];
      }
      // The log has the frame its damage came. Where a stop lay in between, what the cast had leave it on the same
      // frame shows when it landed.
      const after = hits[hit]?.damage?.later?.after;
      const beside = after === undefined ? undefined : landings.find((x) => x.hitId !== hitId && x.nth === nth && x.frame <= frame - after && this.leaves(skill, x.hitId) === this.leaves(skill, hitId))?.frame;
      const landed = lead + (beside ?? frame - (after ?? 0));
      return [{ hit, nth, frame: Math.max(start, landed), seen: { crit: this.critOf(this.fx.hits[Number(ref)]), place: after === undefined ? (this.places.get(ref) ?? null) : null, damage: after === undefined ? null : frame + lead } }];
    });
  }

  all(skill: number): readonly number[] {
    return (this.compiled.model as HitsOfModel).skills[skill]?.hits ?? [];
  }

  byChance(skill: number): readonly number[] {
    return this.all(skill).filter((hit) => this.kitHit(skill, this.compiled.names.hits[hit]?.hitId)?.landedCount);
  }

  private leaves(skill: number, hitId: string): number | undefined {
    return this.kitHit(skill, hitId)?.frames?.[0];
  }

  private kitHit(skill: number, hitId: string | undefined): KitHit | undefined {
    const { ctx, names } = this.compiled;
    const { operator = 0, id } = names.skills[skill] ?? {};
    return ctx.kits.get(names.operators[operator] as string)?.skills.find((x) => x.skillId === id)?.hits.find((x) => x.id === hitId);
  }

  /** Whether a hit, or one that lands in its place where its condition doesn't hold, is the kit's. */
  private canBe(first: number, hitId: string): boolean {
    const { compiled } = this;
    for (let hit: number | null = first; hit !== null; hit = (compiled.model as HitsOfModel).hits[hit]?.otherwise ?? null) if (compiled.names.hits[hit]?.hitId === hitId) return true;
    return false;
  }

  /** Where neither the log nor what a crit sets off shows one, there was none. */
  private critOf(hit: LogHit | undefined): boolean | null {
    return hit === undefined ? null : (hit.crit ?? primaryCritRead(this.check, hit));
  }
}

/**
 * The place of a hit among those of its frame, where the log gives them an order: by their ms, then by what the hits
 * left of the Stagger bar (the placed landing's `order`). Of those it doesn't tell apart the core's own order would be
 * as good; by operator they keep one.
 */
function placesOf(casts: readonly PlacedCast[]): Map<string, number> {
  const frames = new Map<number, (PlacedHit & { readonly operator: string })[]>();
  for (const { cast } of casts) for (const hit of cast.landings) frames.set(hit.frame, [...(frames.get(hit.frame) ?? []), { ...hit, operator: cast.operator }]);
  const places = new Map<string, number>();
  for (const hits of frames.values()) {
    const byLog = (a: PlacedHit, b: PlacedHit) => a.ms - b.ms || (a.order ?? Infinity) - (b.order ?? Infinity) || 0;
    if (hits.every((hit) => byLog(hit, hits[0] as PlacedHit) === 0)) continue;
    hits.sort((a, b) => byLog(a, b) || (a.operator < b.operator ? -1 : a.operator > b.operator ? 1 : 0)).forEach(({ ref }, place) => places.set(ref, place));
  }
  return places;
}

/** How long before the first hit on a Staggered enemy the hit that broke the bar may lie (frames). */
const BREAK_BEFORE = 4 * FPS;

/**
 * The enemy's Staggers, each from the frame whose hits emptied the bar to the first moment nothing was Staggered any
 * more. One the log shows no end of takes its usual time.
 */
export function staggersOf(fx: LogFixture, usual: number): { readonly from: number; readonly by: string; readonly calm: number }[] {
  const breaks = loggedBreaks(fx).map((t) => ({ frame: frameOf(t), operator: fx.hits.find((hit) => hit.t === t && hit.poise?.bar === 0)?.operator }));
  const staggers: { from: number; by: string; calm: number }[] = [];
  let running: { from: number; by: string; to: number } | null = null;
  let calmSince = -Infinity;
  for (const { frame, through } of loggedStagger(fx).staggerState) {
    if (through === undefined) {
      if (running) staggers.push({ from: running.from, by: running.by, calm: Math.max(running.from + 1, frame) });
      running = null;
      calmSince = frame;
    } else if (running) running.to = Math.max(running.to, through);
    else {
      const breaking = breaks.findLast((x) => x.frame <= frame + 1 && x.frame > calmSince && x.frame >= frame - BREAK_BEFORE);
      // Where the log has the first hits it shows Staggered at the break itself, the bar was empty before them.
      running = { from: Math.min(breaking?.frame ?? frame, frame - 1), by: breaking?.operator ?? (fx.hits.find(({ t }) => frameOf(t) >= frame) as LogHit).operator, to: through };
    }
  }
  if (running) staggers.push({ from: running.from, by: running.by, calm: Math.max(running.to + 1, running.from + usual) });
  return staggers;
}
