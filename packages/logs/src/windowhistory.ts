// A combo window's whole history as one record (round 52, the backlog-after-round-50 point 2 and the
// round-51-combo-queue report point 3): the engine records each window event (TimelineState.windowEvents: opened,
// refreshed, replaced, the cooldown's shut, pressed, used, the log replay's forced and ahead windows, closed, reset),
// and windowHistoryOf assembles them per window key into stretches: a stretch's first opening, the refreshes after it,
// its presses, the events the cooldown kept out while it ran, and its end (used, ran out, closed, reset, open at the
// fight's end). The views (windowsview.ts) and probes (scripts/probes/timing/combo-order.ts) read it instead of
// diffing window traces, which a new state field broke silently (round 49: the `pressed` mark).

import type { TimelineState, WindowEvent } from "@efsim/engine";
import { sourceWords } from "./replayrecord.ts";

/** How a window stretch ended. */
export type WindowEnd =
  /** Its last window ran out at `frame` (a press ran in it or not: `pressed`). */
  | "ran out"
  /** A press took it away (combo-window-press `used`). */
  | "used"
  /** A press ran in it and the next opening replaced it (combo-window-press `kept`). */
  | "replaced"
  /** Its buff ended (whileBuff). */
  | "closed"
  /** A level's revival cleared it. */
  | "reset"
  /** Still open at the fight's last state. */
  | "open";

/**
 * One stretch of a combo window (BuffReplay.windowHistory): from an opening with no window open, or one after a press,
 * through its refreshes and presses, to its end. The same stretch as gatesview.ts WindowStretch judges from the gate
 * rows (a new stretch at an opening after the one before ended, or after a press), here from the engine's own events.
 */
export interface WindowStretchRecord {
  /** The window's key (engine windowKey: the operator, or `operator>skillId` for a window of its own skills). */
  readonly key: string;
  readonly operator: string;
  /** Its first opening: `opened`, `replaced` (after a press), `forced` (a logged press found it shut) or `ahead` (replayrun.ts openerAhead). */
  readonly first: WindowEvent;
  /** The openings after the first with no press between (`refreshed`, or `replaced` of a window the cooldown kept). */
  readonly refreshes: readonly WindowEvent[];
  /** The presses that ran in it (`pressed`, `used`). */
  readonly presses: readonly WindowEvent[];
  /** The events its openCombo saw that the cooldown kept out while it ran (`shut`: combo-window-cooldown `shut`). */
  readonly shut: readonly WindowEvent[];
  /** Its end: the frame and how; `from`, its last window's start (its latest opening or refresh). */
  readonly end: { readonly frame: number; readonly how: WindowEnd; readonly from: number };
}

/** The operator of a window key. */
export const windowOperator = (key: string): string => key.split(">")[0] as string;

/** The window kinds that open a window (a new stretch, or a refresh of the running one). */
const OPENS: ReadonlySet<WindowEvent["kind"]> = new Set(["opened", "refreshed", "replaced", "forced", "ahead"]);

/**
 * The stretches of every combo window in a run's last state (its windowEvents in order; the window still open there
 * ends `open`, or `ran out` where its end came before the state's frame), sorted by first opening.
 */
export function windowHistoryOf(st: Pick<TimelineState, "windowEvents" | "comboWindow" | "frame">): WindowStretchRecord[] {
  type Building = { key: string; first: WindowEvent; refreshes: WindowEvent[]; presses: WindowEvent[]; shut: WindowEvent[]; from: number; pressed: boolean };
  const out: WindowStretchRecord[] = [];
  const running = new Map<string, Building>();
  const finish = (b: Building, frame: number, how: WindowEnd) => {
    out.push({ key: b.key, operator: windowOperator(b.key), first: b.first, refreshes: b.refreshes, presses: b.presses, shut: b.shut, end: { frame, how, from: b.from } });
    running.delete(b.key);
  };
  for (const e of st.windowEvents ?? []) {
    const cur = running.get(e.key);
    // A window that ran out before this event: its stretch ended at its end (held by the stops since: `before`).
    if (cur && e.before && e.before.until < e.frame) finish(cur, e.before.until, "ran out");
    const open = running.get(e.key);
    if (OPENS.has(e.kind)) {
      // A refresh of the running stretch: an opening that merged with it, or replaced a window the cooldown kept.
      const refresh = open && !open.pressed && (e.kind === "refreshed" || (e.kind === "replaced" && !e.before?.pressed));
      if (open && refresh) {
        // A second opener on its start's frame is no refresh (it stays in windowEvents).
        if (e.frame !== open.from) open.refreshes.push(e);
        open.from = e.frame;
        continue;
      }
      if (open) finish(open, e.frame, open.pressed ? "replaced" : "ran out");
      running.set(e.key, { key: e.key, first: e, refreshes: [], presses: [], shut: [], from: e.frame, pressed: false });
      continue;
    }
    if (e.kind === "shut") {
      open?.shut.push(e);
      continue;
    }
    if (!open) continue;
    if (e.kind === "pressed") {
      open.presses.push(e);
      open.pressed = true;
    } else if (e.kind === "used") {
      open.presses.push(e);
      finish(open, e.frame, "used");
    } else if (e.kind === "closed" || e.kind === "reset") finish(open, e.frame, e.kind);
  }
  for (const b of [...running.values()]) {
    const w = st.comboWindow[b.key];
    const until = w && w.from === b.from ? w.until : undefined;
    if (until !== undefined && until < st.frame) finish(b, until, "ran out");
    else finish(b, until ?? st.frame, "open");
  }
  return out.sort((a, b) => a.first.frame - b.first.frame || a.key.localeCompare(b.key));
}

/** A window's opening or refresh (windowOpenings): its key, frame, what made it, and which it was. */
export interface WindowOpening {
  readonly key: string;
  readonly frame: number;
  /** The event's element source in words, else (a refresh) the window's source before, else `trigger <id>`, else `no source`. */
  readonly source: string;
  readonly how: "opened" | "refreshed";
  readonly event: WindowEvent;
}

/**
 * The battle event behind an opening in words (WindowEvent.event, WindowOpener; round 60, the round-59-combo-windows
 * report point 4): its kind and what ("reaction corrosion", "inflicted heat", "burst nature", "hit combo <skill>"),
 * " forced" for a forced one, and with `name` whose ("by Arcane", "by self" for `self`'s own). Undefined for an event
 * the engine recorded none for (a forced or ahead window, a run older than the record).
 */
export function openerWords(e: Pick<WindowEvent, "event">, name?: (operator: string) => string, self?: string): string | undefined {
  const ev = e.event;
  if (!ev) return undefined;
  const what = [ev.type === "status" ? undefined : ev.type, ev.kind, ev.what].filter((x) => x !== undefined).join(" ");
  return `${what}${ev.forced ? " forced" : ""}${name ? ` by ${ev.operator === self ? "self" : name(ev.operator)}` : ""}`;
}

/** Every opening and refresh in a history (each stretch's first and refreshes), in frame order. */
export function windowOpenings(history: readonly WindowStretchRecord[] | undefined): WindowOpening[] {
  const out: WindowOpening[] = [];
  for (const w of history ?? []) {
    let source: string | undefined;
    for (const [i, e] of [w.first, ...w.refreshes].entries()) {
      source = e.source ? sourceWords(e.source) : (source ?? (e.by !== undefined ? `trigger ${e.by}` : undefined));
      out.push({ key: w.key, frame: e.frame, source: source ?? "no source", how: i === 0 ? "opened" : "refreshed", event: e });
    }
  }
  return out.sort((a, b) => a.frame - b.frame);
}

/** An operator's stretches (its own window and its skills' windows), from a replay's history. */
export function operatorWindows(history: readonly WindowStretchRecord[] | undefined, operator: string): WindowStretchRecord[] {
  return (history ?? []).filter((w) => w.operator === operator);
}

/** The stretch of `key` open at `frame` (first opening at or before it, end at or after it), if any. */
export function stretchAt(history: readonly WindowStretchRecord[] | undefined, key: string, frame: number): WindowStretchRecord | undefined {
  return (history ?? []).find((w) => w.key === key && w.first.frame <= frame && w.end.frame >= frame);
}
