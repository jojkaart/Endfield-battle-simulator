// The log's side of a kit trigger's event (round 54, the backlog-after-round-52 point 3: `gates --openers` listed the
// replay's window events and refusals before a shut press, not whether the log had the event at all). The log records a
// status event only as a status hit's key (engine status.ts statusEventKey: a burst, a reaction with the infliction it
// consumed, a physical status, a shatter, Combustion's tick); an infliction, Vulnerable, a status consumed by a hit, an
// enemy's attack have no key. loggedStatusEvent reads a key back into its event, onLogMatcher turns a trigger's `on`
// into a test of those events (null: the log can't show it), loggedOnHits gives the logged hits that show it in a span.

import { ARTS_ELEMENTS, PHYSICAL_KEYS, REACTION_OF, type ArtsElement, type PhysicalStatus, type TriggerOn } from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";

/** A status event as the log keys it (loggedStatusEvent). */
export type LoggedStatusEvent =
  | { readonly kind: "burst"; readonly element: ArtsElement }
  /** `consumed`: the infliction it landed on, where the key names it (newer logs' buff_common_<e>_triggered don't). */
  | { readonly kind: "reaction"; readonly element: ArtsElement; readonly consumed?: ArtsElement }
  | { readonly kind: "physical"; readonly status: PhysicalStatus }
  | { readonly kind: "shatter" };

const ELEMENTS = new Set<string>(ARTS_ELEMENTS);
const PHYSICAL_OF = new Map(Object.entries(PHYSICAL_KEYS).map(([status, key]) => [key, status as PhysicalStatus]));

/** A logged hit's key as the status event it records (statusEventKey's inverse), or null for any other key. */
export function loggedStatusEvent(key: string): LoggedStatusEvent | null {
  if (key === "buff_common_cryst_triggered_physical_break") return { kind: "shatter" };
  const physical = PHYSICAL_OF.get(key);
  if (physical) return { kind: "physical", status: physical };
  const m = /^buff_common_([a-z]+)(?:_([a-z]+))?_triggered$/.exec(key);
  if (!m || !ELEMENTS.has(m[1] as string) || (m[2] !== undefined && !ELEMENTS.has(m[2]))) return null;
  const element = m[1] as ArtsElement;
  const other = m[2] as ArtsElement | undefined;
  if (other === element) return { kind: "burst", element };
  return { kind: "reaction", element, ...(other ? { consumed: other } : {}) };
}

/**
 * A test of the logged status events for a kit trigger's `on` (its kind and its element, status or reaction filters;
 * neither `by` nor a count: the log names the hit's operator, the reader judges), or null where the log keys no such
 * event: an infliction applied without a reaction, Vulnerable, a status consumed by a hit, a hit, a cast, an attack.
 * An infliction consumed: a reaction's key naming it (a burst's or an absorption's consumption has none). A burst's key
 * is its damage, a triggerInterval (1 s on the enemy's clock) after the `applied` event a trigger may listen to.
 */
export function onLogMatcher(on: TriggerOn): ((e: LoggedStatusEvent) => boolean) | null {
  const has = <T>(list: readonly T[] | undefined, x: T | undefined) => !list?.length || (x !== undefined && list.includes(x));
  switch (on.event) {
    case "burst":
      return (e) => e.kind === "burst" && has(on.elements, e.element);
    case "reaction":
      return (e) => e.kind === "reaction" && has(on.statuses, REACTION_OF[e.element]);
    case "inflictionConsumed":
      return (e) => e.kind === "reaction" && e.consumed !== undefined && has(on.elements, e.consumed);
    case "inflictionApplied":
      // Only the application that forms a reaction at once shows (`reactions`), by the reaction's element.
      return on.reactions ? (e) => e.kind === "reaction" && has(on.elements, e.element) : null;
    case "physicalStatus":
      return (e) => e.kind === "physical" && has(on.statuses, e.status);
    case "shatter":
      return (e) => e.kind === "shatter";
    default:
      return null;
  }
}

/** The logged hits in [from, to) ms whose key shows `on`'s event (onLogMatcher), in time order; null where the log keys none. */
export function loggedOnHits(fx: Pick<LogFixture, "hits">, on: TriggerOn, from: number, to: number): LogHit[] | null {
  const test = onLogMatcher(on);
  if (!test) return null;
  return fx.hits
    .filter((h) => h.t >= from && h.t < to)
    .filter((h) => {
      const e = loggedStatusEvent(h.event);
      return e !== null && test(e);
    })
    .sort((a, b) => a.t - b.t);
}
