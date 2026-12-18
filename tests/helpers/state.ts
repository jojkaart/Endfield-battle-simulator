// Comparing a state record's fields that the fight reads, not its descriptive ones (round 62, the
// round-60-records-paperwork report point 2: adding `event` to a combo window failed an exact `toEqual` in
// tests/kit-arclight.test.ts, found only by smoke). A test that pins a window's timing compares windowOf(state, key)
// with `toEqual`; a test about the record itself (its `by`, `event`, `forced`) reads that field alone or uses
// `toMatchObject`, so the next record field costs no test edit.
//
// A state's copy and its landings (round 68, the round-66-engine report point 5): a test forks a state with
// cloneState, never a bare `structuredClone(st)`, which keeps a class instance's data but not its prototype (the
// HitLog of TimelineState.hits: "st.hits.append is not a function"); and it reads the landings through landedHits,
// hitCount, hitAt or hitsExact (re-exported here), never `st.hits` itself (tests/hit-log-readers.test.ts lists a
// log's direct uses), so the next state field that becomes a class costs one line here.
//
// A clock or hold test (holdWorld, pauseHold, TimelineScenario.clockHolds) asserts that the hold changed something,
// and picks a kit with something on the clock it holds (round 70, the round-68-engine report point 3: a world hold on
// Laevatain's battle skill passed vacuously): `efsim kit-census`'s "Kit timers by clock" (kit-census.ts kitTimers).

import { landedHits, withHits, windowKeyPart, type TimelineState } from "@efsim/engine";

export { hitAt, hitCount, hitsExact, landedHits } from "@efsim/engine";

/**
 * A deep copy of a state that continues exactly as the state does: structuredClone, then each class field rebuilt
 * (TimelineState.hits, a HitLog, through withHits). A state field that becomes a class adds its rebuild here.
 */
export function cloneState<S extends TimelineState>(st: S): S {
  return withHits(structuredClone(st), landedHits(st));
}

/** A combo window's entry without its record fields (engine statekey.ts windowKeyPart: what the state key compares), or undefined. */
export function windowOf(st: Pick<TimelineState, "comboWindow">, key: string): ReturnType<typeof windowKeyPart<TimelineState["comboWindow"][string]>> | undefined {
  const w = st.comboWindow[key];
  return w ? windowKeyPart(w) : undefined;
}
