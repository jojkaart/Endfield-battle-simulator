// A logged fight for the lean core (docs/design/lean-core-stage5.md, section 3): what was seen of it, as the core's
// `Watched` takes it. The casts, holds and the crits read from values are the old replay's, which settled them; its
// landings and states are not read here. What the log itself says (choices, pickups, Staggers, the enemy's HP and lives)
// comes from packages/logs' readers.
import { FPS, engineReading, staggerFrames, timingOf, type GameData, type TimelineContext, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compileFight, energyAtStart, type CompiledFight, type Report, type Seen, type SeenHit, type Watched } from "@efsim/lean";
import { fixtureData, fixtureRevivals, frameOf, logClockHolds, loggedChoices, loggedEnemyHp, loggedPickups, loggedStagger, primaryCritRead, unaidedScenario, type EngineCheck, type LogFixture, type LogHit } from "@efsim/logs";

export interface WatchedLog {
  readonly compiled: CompiledFight;
  readonly seen: readonly Watched[];
  readonly energy: readonly number[];
  /** The frames of the fight before the log's first: what was pressed before it. */
  readonly lead: number;
  /** When there was no enemy, in the log's frames. */
  readonly away: readonly { readonly from: number; readonly to: number }[];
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

export function watchLog(raw: GameData, fx: LogFixture, check: EngineCheck): WatchedLog {
  const data = fixtureData(raw, fx);
  if (fx.severalTargets) throw new Error("the lean core can't play several targets");
  const { replay } = check;
  const casts = placedCasts(check);
  const lead = Math.max(0, ...casts.map(({ frame }) => -frame));
  const controlled = casts.find(({ cast, frame }) => frame >= 0 && takesControl(cast))?.cast.operator;
  const { team, target, durationFrames, startEnergy, enemyAway = [] } = unaidedScenario(data, fx, controlled);
  const scenario: TimelineScenario = { team, target, durationFrames: durationFrames + lead + AFTER_THE_LOG, rotation: [], options: { crit: "distribution", teammateAttacks: true }, ...(controlled && { controlled }), ...(startEnergy && { startEnergy }) };
  const compiled = compileFight(data, scenario, { watched: true });
  const { names, ctx } = compiled;

  const said: { readonly frame: number; readonly rank: number; readonly what: Seen }[] = [];
  const say = (frame: number, rank: number, what: Seen) => said.push({ frame: Math.max(0, frame + lead), rank, what });
  const operator = (id: string) => names.operators.indexOf(id);
  const trigger = (owner: string, id: string) => names.triggers.findIndex((x) => x.owner === owner && x.id === id);

  for (const { trigger: number, frame, options } of choicesOf(loggedChoices(data, fx), trigger)) say(frame, FIRST, { chose: { trigger: number, options } });
  const hits = new PlacedHits(compiled, fx, check, casts);
  let inControl = controlled;
  for (const { cast, skillId, frame } of casts) {
    const skill = names.skills.findIndex((x) => x.id === skillId && names.operators[x.operator] === cast.operator);
    if (skill < 0) throw new Error(`the core has no skill ${skillId}`);
    if (takesControl(cast) && cast.operator !== inControl) {
      inControl = cast.operator;
      say(frame, CASTS, { control: operator(cast.operator) });
    }
    say(frame, CASTS, { cast: { skill, byItself: cast.teammate === true, jumps: jumpsTaken(ctx, cast.operator, skillId, cast.landings), hits: hits.of(cast, skillId, frame + lead, lead) } });
    if (cast.cutAt !== undefined) say(Math.max(frame + 1, cast.cutAt), FIRST, { end: operator(cast.operator) });
  }
  for (const { frame, frames, clocks } of logClockHolds(fx, { hidden: replay.hiddenHolds?.holds ?? [] })) say(frame, FIRST, { hold: { frames, all: clocks === "all" } });
  for (const { from, by, calm } of staggersOf(fx, staggerFrames(ctx))) {
    say(from, LAST, { staggered: operator(by) });
    say(calm, FIRST, "calm");
  }
  for (const { owner, trigger: { id }, at } of loggedPickups(data, fx)) if (trigger(owner, id) >= 0) say(frameOf(at), FIRST, { touched: trigger(owner, id) });
  for (const { from, fraction } of loggedEnemyHp(data, fx, engineReading(scenario, "enemy-hp")) ?? []) say(from, FIRST, { enemy: fraction });
  for (const { lifeEnd, back } of fixtureRevivals(data, fx)) {
    if (ctx.enemy.revival?.level) say(frameOf(lifeEnd) + 1, FIRST, { newLife: "begins" });
    say(frameOf(back) - 1, FIRST, { newLife: "back" });
  }
  // The sort keeps what is said of one frame and rank in the order above.
  const seen = said.filter(({ frame }) => frame <= scenario.durationFrames).sort((a, b) => a.frame - b.frame || a.rank - b.rank);
  return { compiled, seen: seen.map(({ frame, what }) => [frame, what]), energy: energyAtStart(names, scenario), lead, away: enemyAway };
}

/** The core's fight, whole or up to a frame of the log. */
export function playWatched({ compiled, seen, energy, lead }: WatchedLog, until?: number): Report {
  const model = until === undefined ? compiled.model : { ...compiled.model, fightFrames: until + lead };
  const watched = until === undefined ? seen : seen.filter(([frame]) => frame <= until + lead);
  // Chance decides a crit nobody could tell and nothing else the log shows: any seed is as good.
  return new LeanCore(model).playOne(1, { watched }, { energy, record: true, looks: true, endState: true });
}

const takesControl = (cast: ReplayedCast) => cast.kind === "basic" && !cast.teammate;

/** What was cast, by frame. Not what a kit's triggers cast by themselves: that a buff ran out, or what follows a skill. */
function placedCasts({ data, fx, replay }: EngineCheck): PlacedCast[] {
  const followsAnother = new Set(fx.team.flatMap(({ operator }) => (data.kits.operators[operator]?.skills ?? []).filter((x) => x.followUpOnly).map((x) => x.skillId)));
  const before = (replay.beforeLog ?? []).map((cast) => ({ cast: { ...cast, landings: [] }, skillId: cast.skillId, frame: frameOf(cast.start) }));
  const made = replay.made.filter(({ cast, skillId }) => !cast.expires && !followsAnother.has(skillId)).map(({ cast, skillId, frame }) => ({ cast, skillId, frame: Math.max(0, frame) }));
  return [...before, ...made];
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

/** The hits a cast was seen to land, on the frames the core lands them. */
class PlacedHits {
  private readonly compiled: CompiledFight;
  private readonly fx: LogFixture;
  private readonly check: EngineCheck;
  private readonly places: ReadonlyMap<string, number>;

  constructor(compiled: CompiledFight, fx: LogFixture, check: EngineCheck, casts: readonly PlacedCast[]) {
    this.compiled = compiled;
    this.fx = fx;
    this.check = check;
    this.places = placesOf(casts);
  }

  of(cast: ReplayedCast, skillId: string, start: number, lead: number): SeenHit[] {
    const { names, model } = this.compiled;
    const { hits } = model as { readonly hits: readonly { readonly damage: { readonly later?: { readonly after: number } } | null }[] };
    return cast.landings.flatMap(({ hitId, nth, frame, ref }) =>
      names.hits.flatMap((x, hit): SeenHit[] => {
        if (x.operator !== cast.operator || x.skillId !== skillId || x.hitId !== hitId) return [];
        // The log has the frame its damage came.
        const landed = frame + lead - (hits[hit]?.damage?.later?.after ?? 0);
        return [{ hit, nth, frame: Math.max(start, landed), seen: { crit: this.critOf(this.fx.hits[Number(ref)]), place: this.places.get(ref) ?? null } }];
      }),
    );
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

/** Two ways through a skill land the same hit so close to the same moment (frames), as the core has it (seen.rs). */
const ALIKE = 2;

/** A way through a skill: the jumps taken, and which of its frames are played. */
interface Way {
  readonly taken: readonly { readonly from: number; readonly to: number }[];
  readonly plays: (frame: number) => boolean;
}

/**
 * The jumps a cast took, if the hits seen of it leave one way to land them; null where they fit several as well, or none
 * was seen: the core judges those. A jump without a condition is taken wherever the cast comes to it. A hit seen on
 * frames a way skips fits it only where that way has a hit at the same moment after the jump.
 */
export function jumpsTaken(ctx: TimelineContext, operator: string, skillId: string, landings: readonly Pick<PlacedHit, "hitId" | "nth">[]): Way["taken"] | null {
  const kit = ctx.kits.get(operator)?.skills.find((x) => x.skillId === skillId);
  const jumps = timingOf(ctx, skillId).jumps.filter((jump) => jump.to > jump.at && (!jump.conditional || kit?.jumps?.some((x) => x.at === jump.at && (x.to ?? jump.to) === jump.to)));
  if (!kit || !jumps.some((jump) => jump.conditional)) return null;
  const all = kit.hits.flatMap((hit) => hit.frames ?? []);
  const named = landings.flatMap(({ hitId, nth }) => kit.hits.find((x) => x.id === hitId)?.frames?.[nth] ?? []);
  const ways = Array.from({ length: 1 << jumps.length }, (_, set) => wayOf(jumps.filter((jump, i) => !jump.conditional || set & (1 << i))));
  const landsAt = ({ plays }: Way, frame: number) => all.some((x) => Math.abs(x - frame) <= ALIKE && plays(x));
  const missed = ways.map((way) => named.filter((frame) => !way.plays(frame) && !way.taken.some(({ from, to }) => frame >= from && frame < to && landsAt(way, frame + to - from))).length);
  const least = ways.filter((_, i) => missed[i] === Math.min(...missed));
  const [way, ...others] = least as [Way, ...Way[]];
  const isTheSame = (other: Way) => all.every((frame) => other.plays(frame) === way.plays(frame));
  return least.length < ways.length && others.every(isTheSame) ? way.taken : null;
}

function wayOf(jumps: readonly { readonly at: number; readonly to: number }[]): Way {
  const taken: { from: number; to: number }[] = [];
  let at = 0;
  for (const jump of [...jumps].sort((a, b) => a.at - b.at)) {
    if (jump.at < at) continue;
    taken.push({ from: jump.at, to: jump.to });
    at = jump.to;
  }
  return { taken, plays: (frame) => !taken.some(({ from, to }) => frame >= from && frame < to) };
}

/** How long before the first hit on a Staggered enemy the hit that broke the bar may lie (frames). */
const BREAK_BEFORE = 4 * FPS;

/**
 * The enemy's Staggers, from the hit that emptied the bar to the first moment nothing was Staggered any more. One the log
 * shows no end of takes its usual time.
 */
export function staggersOf(fx: LogFixture, usual: number): { readonly from: number; readonly by: string; readonly calm: number }[] {
  const breaks = fx.hits.filter((hit) => hit.poise?.bar === 0).map(({ t, operator }) => ({ frame: frameOf(t), operator }));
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
      running = { from: breaking?.frame ?? frame, by: breaking?.operator ?? (fx.hits.find(({ t }) => frameOf(t) >= frame) as LogHit).operator, to: through };
    }
  }
  if (running) staggers.push({ from: running.from, by: running.by, calm: Math.max(running.to + 1, running.from + usual) });
  return staggers;
}
