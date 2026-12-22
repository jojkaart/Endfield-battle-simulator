// The proof while the core is being built up: the engine plays a schedule of presses, the core plays the same, and every
// landing and the state at the end are compared. Frames, hits and crits must be equal; damage may differ by the order in
// which sums are added.
import { FPS, SP, advance, applyNow, hitAt, hitCount, init, type RotationAction, type TimelineContext, type TimelineState } from "@efsim/engine";
import type { Names } from "./compiler/compile.ts";
import type { Landing, LeanCore, OrderedFight } from "./core.ts";

/** How far two sums of the same numbers may lie apart. */
const TOLERANCE = 1e-9;
const REACTIONS = ["combustion", "electrification", "solidification", "corrosion"] as const;

export interface Comparison {
  readonly landings: number;
  /** The largest relative difference of a landing's damage. */
  readonly worst: number;
  readonly problems: readonly string[];
}

/** The engine playing a schedule of presses and nothing else: no gate is judged. */
export function engineReplay(ctx: TimelineContext, rotation: readonly RotationAction[]): TimelineState {
  let state = init(ctx);
  for (const press of rotation) state = applyNow(ctx, advance(ctx, state, press.at as number), press);
  return advance(ctx, state, ctx.scenario.durationFrames);
}

export function pressesOf(names: Names, rotation: readonly RotationAction[]): OrderedFight["presses"] {
  return rotation.map(({ at, skill }) => {
    const number = names.skills.indexOf(skill);
    if (number < 0) throw new Error(`the core's team has no skill ${skill}`);
    return [at as number, number];
  });
}

/** The parts of the core's state a comparison reads, as its structs write them. */
interface EndState {
  readonly casts: number;
  readonly now: number;
  readonly schedule: { readonly entries: readonly { readonly due: { readonly frame: number } }[] };
  readonly buffs: { readonly active: readonly ActiveBuff[] };
  readonly statuses: Statuses;
  readonly stagger: { readonly bar: number; readonly staggered_until: number | null };
  readonly sp: { readonly amount: number; readonly returned: number; readonly counted_at: number; readonly paused_until: number };
  readonly energy: { readonly amounts: readonly number[] };
  readonly cooldowns: { readonly over: readonly number[] };
  readonly windows: { readonly open: readonly ({ readonly from: number; readonly until: number; readonly count: number } | null)[] };
}

interface ActiveBuff {
  readonly buff: number;
  readonly given: number;
  readonly ends: number;
  readonly recorded: number;
}

interface Statuses {
  readonly infliction: { readonly element: string; readonly stacks: number; readonly ends: number } | null;
  readonly vulnerable: { readonly stacks: number; readonly ends: number } | null;
  readonly reactions: readonly ({ readonly level: number; readonly ends: number } | null)[];
}

/** The engine's fight against the core's. */
export function compare(engine: TimelineState, core: LeanCore, names: Names, fight: OrderedFight): Comparison {
  const report = core.play([fight], { landings: true, endState: true });
  const landings = report.statistics.landings ?? [];
  const problems: string[] = [];
  const count = hitCount(engine);
  if (count !== landings.length) problems.push(`${count} landings in the engine, ${landings.length} in the core`);
  let worst = 0;
  for (let i = 0; i < Math.min(count, landings.length); i++) {
    const [theirs, ours] = [engineLanding(engine, i), coreLanding(names, landings[i] as Landing)];
    worst = Math.max(worst, Math.abs(ours.damage / theirs.damage - 1));
    if (!equal(theirs, ours)) problems.push(`landing ${i}: ${JSON.stringify(theirs)} in the engine, ${JSON.stringify(ours)} in the core`);
  }
  const theirs = engineEnd(engine, names);
  const ours = coreEnd(report.endState as EndState, names);
  for (const what of Object.keys(theirs) as (keyof End)[]) {
    if (!equal(theirs[what], ours[what])) problems.push(`${what} at the end: ${JSON.stringify(theirs[what])} in the engine, ${JSON.stringify(ours[what])} in the core`);
  }
  return { landings: landings.length, worst, problems };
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
}

function engineLanding(state: TimelineState, index: number): ComparedLanding {
  const hit = hitAt(state, index) as NonNullable<ReturnType<typeof hitAt>>;
  const status = hit.skillId.startsWith("reaction:");
  const what = status ? `${hit.operator} ${hit.skillId.slice("reaction:".length)}` : `${hit.operator} ${hit.skillId} ${hit.hitId} of cast ${hit.cast ?? "none"}`;
  return { frame: hit.frame, what, crit: hit.crit === true, chance: hit.critSpread?.chance ?? 0, damage: hit.exact };
}

function coreLanding(names: Names, { frame, source, cast, crit, crit_chance: chance, damage }: Landing): ComparedLanding {
  if ("hit" in source) {
    const { operator, skillId, hitId } = names.hits[source.hit] as Names["hits"][number];
    return { frame, what: `${operator} ${skillId} ${hitId} of cast ${cast ?? "none"}`, crit, chance, damage };
  }
  const { operator, kind } = names.classes[source.status] as Names["classes"][number];
  return { frame, what: `${names.operators[operator]} ${kind}`, crit, chance, damage };
}

/** What the two states are compared by, in numbers and words a reader knows. */
interface End {
  readonly sp: readonly number[];
  readonly energy: readonly number[];
  readonly cooldowns: readonly number[];
  readonly stagger: readonly (number | null)[];
  readonly infliction: unknown;
  readonly vulnerable: unknown;
  readonly reactions: unknown;
  readonly buffs: readonly string[];
  readonly windows: readonly string[];
  /** The frames of what is still to come. */
  readonly scheduled: readonly number[];
  readonly casts: number;
}

const buffWords = (owner: string, id: string, given: number, recorded: number) => `${owner} ${id} from ${given}, recorded ${recorded.toPrecision(8)}`;

function engineEnd(state: TimelineState, names: Names): End {
  const { infliction, vulnerable, statuses } = state.enemy;
  const windowOf = (window: Names["windows"][number]) => {
    const operator = names.operators[window.operator] as string;
    return state.comboWindow[window.skill === undefined ? operator : `${operator}>${names.skills[window.skill]}`];
  };
  return {
    sp: [state.sp, state.spReturned],
    energy: names.operators.map((operator) => state.energy[operator] ?? 0),
    cooldowns: names.skills.map((skill) => state.readyAt[skill] ?? 0),
    stagger: [state.stagger.poise, state.stagger.until ?? null],
    infliction: infliction ? [infliction.element, infliction.stacks, infliction.expiresAt] : null,
    vulnerable: vulnerable ? [vulnerable.stacks, vulnerable.expiresAt] : null,
    reactions: statuses.map((x) => `${x.status} ${x.level} to ${x.expiresAt}`).sort(),
    buffs: state.buffs.map((x) => buffWords(x.owner, x.id, x.appliedAt, x.records?.total ?? 0)).sort(),
    windows: names.windows.map(windowOf).map((x) => (x ? `${x.from} ×${x.count}` : "shut")),
    // The enemy's attacks by the clock do nothing a supported kit hears; the core has none.
    scheduled: state.scheduled.flatMap((x) => (x.kind === "enemyAction" ? [] : [x.frame])).sort((a, b) => a - b),
    casts: state.casts.length,
  };
}

/** The core counts what regenerated only when something asks for it. */
function spNow({ now, sp }: EndState): number {
  const frames = Math.max(0, now - Math.max(sp.counted_at, sp.paused_until));
  return Math.min(SP.max, sp.amount + (frames * SP.perSecond) / FPS);
}

function coreEnd(state: EndState, names: Names): End {
  const { infliction, vulnerable, reactions } = state.statuses;
  return {
    sp: [spNow(state), state.sp.returned],
    energy: state.energy.amounts,
    cooldowns: state.cooldowns.over,
    stagger: [state.stagger.bar, state.stagger.staggered_until],
    infliction: infliction ? [infliction.element, infliction.stacks, infliction.ends] : null,
    vulnerable: vulnerable ? [vulnerable.stacks, vulnerable.ends] : null,
    reactions: reactions.flatMap((x, i) => (x && x.ends > state.now ? [`${REACTIONS[i]} ${x.level} to ${x.ends}`] : [])).sort(),
    buffs: state.buffs.active.map((x) => {
      const { owner, id } = names.buffs[x.buff] as Names["buffs"][number];
      return buffWords(owner, id, x.given, x.recorded);
    }).sort(),
    windows: state.windows.open.map((x) => (x ? `${x.from} ×${x.count}` : "shut")),
    scheduled: state.schedule.entries.map((x) => x.due.frame).sort((a, b) => a - b),
    casts: state.casts,
  };
}
