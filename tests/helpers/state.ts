// Comparing a state record's fields that the fight reads, not its descriptive ones (round 62, the
// round-60-records-paperwork report point 2: adding `event` to a combo window failed an exact `toEqual` in
// tests/kit-arclight.test.ts, found only by smoke). A test that pins a window's timing compares windowOf(state, key)
// with `toEqual`; a test about the record itself (its `by`, `event`, `forced`) reads that field alone or uses
// `toMatchObject`, so the next record field costs no test edit.

import { windowKeyPart, type TimelineState } from "@efsim/engine";

/** A combo window's entry without its record fields (engine statekey.ts windowKeyPart: what the state key compares), or undefined. */
export function windowOf(st: Pick<TimelineState, "comboWindow">, key: string): ReturnType<typeof windowKeyPart<TimelineState["comboWindow"][string]>> | undefined {
  const w = st.comboWindow[key];
  return w ? windowKeyPart(w) : undefined;
}
