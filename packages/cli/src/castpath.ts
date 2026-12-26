// The way a logged cast took through its skill: the jumps, and which of the hits logged alike each of its hits is
// (docs/design/lean-core-stage5.md, section 3).
import { chanceJumpsOf, timingOf, type Predicate, type TimelineContext } from "@efsim/engine";

/** A hit of a cast as the placement names it. */
export interface NamedHit {
  readonly hitId: string;
  readonly nth: number;
}

/** A way through a skill: the jumps taken, and which of its frames are played. */
interface Way {
  readonly taken: readonly { readonly from: number; readonly to: number }[];
  readonly plays: (frame: number) => boolean;
}

/** A landing of a kit's hit: the `nth` it has. */
interface KitLanding {
  readonly hitId: string;
  readonly nth: number;
  readonly frame: number;
  readonly events: readonly string[];
}

/** What a cast was seen to do, and whether the player controlled its operator then. */
interface SeenCast<Hit extends NamedHit> {
  readonly operator: string;
  readonly skillId: string;
  readonly controlled: boolean;
  /** The jumps its triggers leave to chance that were seen to come, or not. */
  readonly chance: Readonly<Record<string, boolean>>;
  readonly landings: readonly Hit[];
}

/**
 * The jumps a cast took, if who was controlled and the hits seen of it leave one way to land them; null where they fit
 * several as well, or none was seen: the core judges those. A jump without a condition is taken wherever the cast comes
 * to it. The log names several hits alike, so a hit seen may be another than the placement took it for: on frames a way
 * skips it is the one logged alike that comes in its turn after the jump, and is named so.
 */
export function pathOf<Hit extends NamedHit>(ctx: TimelineContext, { operator, skillId, controlled, chance, landings }: SeenCast<Hit>): { readonly jumps: Way["taken"] | null; readonly landings: readonly Hit[] } {
  const kit = ctx.kits.get(operator)?.skills.find((x) => x.skillId === skillId);
  const byChance = chanceJumpsOf(ctx.kits.get(operator)?.triggers ?? [], skillId).filter(({ trigger }) => chance[trigger] !== undefined);
  const { ends, jumps: ofTimeline } = timingOf(ctx, skillId);
  const ofSkill = ofTimeline.flatMap(({ at, to, conditional }) => {
    const ofKit = kit?.jumps?.find((x) => x.at === at && (x.to ?? to) === to);
    return to > at && (!conditional || ofKit) ? [{ at, to, conditional, taken: conditional ? byControl(ofKit?.if, controlled) : true }] : [];
  });
  const jumps = [...byChance.map(({ trigger, at, to }) => ({ at, to, conditional: true, taken: chance[trigger] === true })), ...ofSkill];
  if (!kit || !jumps.some(({ conditional }) => conditional)) return { jumps: null, landings };
  const all = kit.hits.flatMap(({ id, frames, events }): KitLanding[] => (frames ?? []).map((frame, nth) => ({ hitId: id, nth, frame, events })));
  const open = jumps.filter(({ taken }) => taken === null);
  const ways = Array.from({ length: 1 << open.length }, (_, set) => wayOf(jumps.filter((jump) => jump.taken ?? set & (1 << open.indexOf(jump))), ends));
  const onWays = ways.map((way) => {
    const named = landings.map((landing) => ({ landing, on: onWay(way, all, landing) }));
    const renamed = named.filter(({ landing, on }) => on && (on.hitId !== landing.hitId || on.nth !== landing.nth)).length;
    // The time of its hits tells a press inside its ring from one outside, and the placement went by it. Of two ways a
    // buff or a stack chooses it knows no more than the core.
    const against = named.filter(({ on }) => !on).length * (landings.length + 1) + (kit.pressRing === undefined ? 0 : renamed);
    return { way, against, landings: named.map(({ landing, on }) => ({ ...landing, ...(on && { hitId: on.hitId, nth: on.nth }) })) };
  });
  const least = onWays.filter(({ against }) => against === Math.min(...onWays.map((x) => x.against)));
  const [first, ...others] = least as [(typeof onWays)[number], ...typeof onWays];
  const isTheSame = (other: Way) => all.every(({ frame }) => other.plays(frame) === first.way.plays(frame));
  const isTold = open.length === 0 || least.length < ways.length;
  return isTold && others.every(({ way }) => isTheSame(way)) ? { jumps: first.way.taken, landings: first.landings } : { jumps: null, landings };
}

/** Whether a jump is taken that only asks who is controlled; null for another. */
function byControl(condition: Predicate | undefined, controlled: boolean): boolean | null {
  if (condition === undefined) return null;
  if ("not" in condition) return ((not) => (not === null ? null : !not))(byControl(condition.not, controlled));
  return "controlled" in condition && Object.keys(condition).length === 1 ? condition.controlled === controlled : null;
}

/** The landing a way has for one the placement named: itself, or the one logged alike in its turn among those after the jump that skips it. */
function onWay({ taken, plays }: Way, all: readonly KitLanding[], { hitId, nth }: NamedHit): KitLanding | undefined {
  const named = all.find((x) => x.hitId === hitId && x.nth === nth);
  if (!named || plays(named.frame)) return named;
  const jump = taken.find(({ from, to }) => named.frame >= from && named.frame < to);
  const alike = all.filter((x) => x.events.some((event) => named.events.includes(event))).sort((a, b) => a.frame - b.frame);
  const turn = alike.filter(({ frame }) => jump && frame >= jump.from && frame < jump.to).indexOf(named);
  return alike.filter(({ frame }) => jump && frame >= jump.to && plays(frame))[turn];
}

function wayOf(jumps: readonly { readonly at: number; readonly to: number }[], ends: readonly number[]): Way {
  const taken: { from: number; to: number }[] = [];
  let at = 0;
  for (const jump of [...jumps].sort((a, b) => a.at - b.at)) {
    if (jump.at < at) continue;
    taken.push({ from: jump.at, to: jump.to });
    at = jump.to;
  }
  const skips = (frame: number) => taken.some(({ from, to }) => frame >= from && frame < to);
  const over = Math.min(...ends.filter((end) => !skips(end)));
  return { taken, plays: (frame) => !skips(frame) && frame <= over };
}

