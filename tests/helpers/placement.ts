// A placement state for the twin rules' tests (round 36 of the friction rounds, the round-35-friction-b report point
// 3: tests/twins.test.ts built TwinContexts by hand, and the batch rule's case took three tries against the rules'
// order). twinContext's defaults make no rule hold: one kit hit of one multiplier in every slot (a twin value can't
// tell from the next slot), the running cast's last landing at 1.00 s worth 500 in its first slot (not used up), its
// landings known in number, one target, no stops, nothing placed, no newer cast, no cast event, a batch of one. A test
// names only the conditions of the rule it is about.
import type { KitHit } from "@efsim/engine";
import type { LoggedCast, LogHit, PlacedHit, Slot, TimeStop, TwinCast, TwinContext } from "@efsim/logs";

/** A logged hit of the key `key` by `op` (not a crit). */
export const logHit = (t: number, value: number, more: Partial<LogHit> = {}): LogHit => ({ t, operator: "op", event: "key", value, crit: false, ...more }) as LogHit;

/** The one kit hit every default slot holds (multiplier scale 1). */
export const KIT = { id: "k" } as unknown as KitHit;

/** A slot at `frame` holding `hits` (KIT alone by default). */
export const kitSlot = (frame: number, hits: readonly KitHit[] = [KIT]): Slot => ({ frame, hits }) as unknown as Slot;

export interface TwinContextSpec {
  /** The hit being placed. */
  readonly hit: LogHit;
  /** The running cast's slots (default: KIT at frames 0 and 3: the next slot due within ON_TIME_MS, so the time rule fails). */
  readonly slots?: readonly Slot[] | null;
  /** The fight read per target (default false: the several-targets rules off). */
  readonly several?: boolean;
  /** This pass's placed hits so far (default none). */
  readonly placed?: ReadonlyMap<LogHit, PlacedHit>;
  /** The running cast's other fields (its cast, last landing, slot index, exact, scales, ranges). */
  readonly cur?: Partial<Omit<TwinCast, "slots">>;
  readonly critFactor?: number;
  readonly stops?: readonly TimeStop[];
  readonly newerCast?: TwinContext["newerCast"];
  readonly castEvents?: TwinContext["castEvents"];
  readonly inBatch?: TwinContext["inBatch"];
}

/** A TwinContext from the spec, every field it doesn't name at the defaults above. */
export function twinContext(spec: TwinContextSpec): TwinContext {
  const cur: TwinCast = {
    cast: { kind: "combo" } as LoggedCast,
    last: logHit(1000, 500),
    index: 0,
    exact: true,
    scales: new Map([[KIT, 1]]),
    ranges: new Map(),
    ...spec.cur,
    slots: spec.slots !== undefined ? spec.slots : [kitSlot(0), kitSlot(3)],
  };
  return {
    h: spec.hit,
    cur,
    several: spec.several ?? false,
    critFactor: spec.critFactor ?? 1.5,
    stops: spec.stops ?? [],
    placed: spec.placed ?? new Map(),
    newerCast: spec.newerCast ?? (() => false),
    castEvents: spec.castEvents ?? (() => []),
    inBatch: spec.inBatch ?? (() => ({ twin: false, targets: 1, size: 1, by: "one" })),
  };
}
