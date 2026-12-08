// TimelineState.hits: every landing so far, in order, as a persistent append-only list (round 66, the
// round-65-speed-friction report point 3). An array copied at each landing cost O(n²) over a fight (2420 hits a 300 s
// fight, 16% of a rule run's allocations: landing.ts addHits); a HitLog shares one buffer between the states of a run.
//
// A log is a prefix of its buffer: appending to the log that ends the buffer (the run's newest state) pushes onto it
// and returns a longer log over the same buffer, so the states before keep their own counts and never see the new
// landings; appending to an older log (a search's branch, a driver re-reading an earlier state) copies its prefix
// first. A slot replaced after its landing (landing.ts withOtherTargets) goes into a small override map, never into the
// shared buffer. States are never changed in place (TimelineContext.advanceMemo), and a log isn't either: its visible
// landings are fixed once it is made.
//
// Readers go through this module's functions: `landedHits(st)` (the array, made once per log), `hitCount`, `hitAt`,
// `hitsExact` (or a `for … of`: a log is iterable, so a test's toEqual of two states compares their landings). A HitLog
// is no array, so an array reader (an index, `.filter`, `.length`) fails the typecheck, and its own methods have names
// a text scan finds (tests/hit-log-readers.test.ts lists the files that call them). The buffer and the
// memoised array are private fields: a deep freeze (packages/logs replaymemo.ts) or a fingerprint walks only `count`,
// and a frozen log still appends and memoises.
import type { LandedHit } from "./state.ts";

export class HitLog {
  readonly #buf: LandedHit[];
  readonly #over: ReadonlyMap<number, LandedHit> | undefined;
  #array: readonly LandedHit[] | undefined;
  /** The landings this log holds (a prefix of its buffer). */
  readonly count: number;

  private constructor(buf: LandedHit[], count: number, over?: ReadonlyMap<number, LandedHit>) {
    this.#buf = buf;
    this.count = count;
    this.#over = over;
  }

  /** No landing yet (a run's start: drivers.ts init). */
  static empty(): HitLog {
    return new HitLog([], 0);
  }

  /** A log of these landings (copied: the log never shares a caller's array). */
  static of(hits: readonly LandedHit[]): HitLog {
    const buf = hits.slice();
    return new HitLog(buf, buf.length);
  }

  /** The landing at `i` (0 the first), undefined outside the log. */
  landingAt(i: number): LandedHit | undefined {
    if (i < 0 || i >= this.count) return undefined;
    return this.#over?.get(i) ?? this.#buf[i];
  }

  /** This log with `landed` after its landings: O(landed) when this log ends its buffer, else a copy of its prefix first. */
  append(landed: readonly LandedHit[]): HitLog {
    if (landed.length === 0) return this;
    let buf = this.#buf;
    if (buf.length !== this.count) buf = buf.slice(0, this.count);
    for (const h of landed) buf.push(h);
    return new HitLog(buf, buf.length, this.#over);
  }

  /** This log with the landing at `slot` replaced (its buffer shared; the replacement kept beside it). */
  withAt(slot: number, hit: LandedHit): HitLog {
    if (slot < 0 || slot >= this.count) throw new RangeError(`HitLog.withAt: no landing at ${slot} of ${this.count}`);
    const over = new Map(this.#over ?? []);
    over.set(slot, hit);
    return new HitLog(this.#buf, this.count, over);
  }

  /** The landings as an array, made once per log (a caller never changes it). */
  toArray(): readonly LandedHit[] {
    if (this.#array) return this.#array;
    const out = this.#buf.slice(0, this.count);
    if (this.#over) for (const [i, h] of this.#over) out[i] = h;
    this.#array = out;
    return out;
  }

  /** Its landings in order, without making the array (and so a test's toEqual of two states compares their landings). */
  *[Symbol.iterator](): Iterator<LandedHit> {
    for (let i = 0; i < this.count; i++) yield (this.#over?.get(i) ?? this.#buf[i]) as LandedHit;
  }

  /** The array, so JSON.stringify of a state writes its landings. */
  toJSON(): readonly LandedHit[] {
    return this.toArray();
  }
}

/** A state's landings so far as an array (HitLog.toArray: made once per state's log, so a reader never changes it). */
export function landedHits(st: { readonly hits: HitLog }): readonly LandedHit[] {
  return st.hits.toArray();
}

/** How many landings a state has: landedHits(st).length without making the array. */
export function hitCount(st: { readonly hits: HitLog }): number {
  return st.hits.count;
}

/** A state's landing at `i` (0 the first), undefined outside its landings, without making the array. */
export function hitAt(st: { readonly hits: HitLog }, i: number): LandedHit | undefined {
  return st.hits.landingAt(i);
}

/** The sum of `exact` over a state's landings (those `keep` keeps), without making their array. */
export function hitsExact(st: { readonly hits: HitLog }, keep?: (h: LandedHit) => boolean): number {
  const log = st.hits;
  let total = 0;
  for (let i = 0; i < log.count; i++) {
    const h = log.landingAt(i) as LandedHit;
    if (!keep || keep(h)) total += h.exact;
  }
  return total;
}

/** A state with these landings in place of its own (a search's root cut at a frame: search.ts). */
export function withHits<S extends { readonly hits: HitLog }>(st: S, hits: readonly LandedHit[]): S {
  return { ...st, hits: HitLog.of(hits) };
}
