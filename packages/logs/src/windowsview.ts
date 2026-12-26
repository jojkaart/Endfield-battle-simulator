// An operator's combo windows in the replay (`zmdlogs replay <fixture> --windows <operator>`; round 24, the
// combo-windows report point 1: the opener of each of 18 INSIDE lines was pieced together from three views, a trigger
// trace by id and a scratch script for the cooldown, about an hour). WINDOW lines from the replay's own record
// (ReplayOptions.trace `window:<operator>`: replayrecord.ts WindowTrace, a change per step) and its made casts
// (BuffReplay.made: each combo's window at its press, MadeCast.window; its COOLDOWN record, MadeCast.early): what opened
// or refreshed each window and when (the event's source), where the latest event left it shut and the cooldown that
// did, each window's end (used by a cast, ran out, its buff's end), and each combo skill's ready frame as casts and
// holds set it.

import { allActions, FPS, type GameData, onEventTypes, type QueueContext, type WindowEvent, type WindowOpener } from "@efsim/engine";
import type { BuffReplay, ReplayOptions } from "./buffreplay.ts";
import { operatorLabel, shortSkill, secondsText as s } from "./labels.ts";
import { sourceWords } from "./replayrecord.ts";
import { openerWords, operatorWindows, windowOpenings, windowOperator } from "./windowhistory.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { logBuffReplay } from "./logcheck.ts";
import { pressIcons, queueContextOf, type PressIcons } from "./gatesview.ts";

/** How far (ms) from a placed combo's start its logged cast event may be and stand for its press. */
const PRESS_EVENT_MS = 3000;
/** How far (ms) from the logged press a logged hit is printed beside it on a press line. */
const PRESS_NEAR_MS = 50;

const msOf = (frames: number) => (frames * 1000) / FPS;
const at = (frame: number) => (Number.isFinite(frame) ? `${s(msOf(frame))} s` : "never");

/** A WINDOW line: its time (ms) and text. */
export interface WindowLine {
  readonly t: number;
  readonly text: string;
}

/**
 * A press line's logged side (round 30, the round-31 Arcane report point 3: e30b's first touch hung on whether her combo
 * press came before a Corrosion at the same ms, and it took three views to put the logged press, the opener and the
 * placed cast side by side): the logged cast event nearest the placed cast's start, how far the cast was placed from
 * it, the window's last opening or refresh before the press against it, and the logged hits within PRESS_NEAR_MS of
 * it ("same ms" where they tie). "" where no event of the skill is near.
 */
export function pressLogged(data: GameData, fx: Pick<LogFixture, "casts" | "hits" | "provenance">, operator: string, m: PressedCast, openers: readonly PressOpener[]): string {
  data = fixtureData(data, fx);
  const start = m.cast.start;
  const ev = (fx.casts ?? []).filter((c) => c.operator === operator && (c.skill === m.cast.skillId || c.skill === m.skillId) && Math.abs(c.t - start) <= PRESS_EVENT_MS).sort((a, b) => Math.abs(a.t - start) - Math.abs(b.t - start))[0];
  if (!ev) return "";
  const signed = (ms: number) => `${ms >= 0 ? "+" : "−"}${s(Math.abs(ms))} s`;
  const opener = openers.filter((o) => o.frame <= m.frame).at(-1);
  const openerText = opener ? `; the window's last opening at ${at(opener.frame)} (${opener.source}), ${signed(msOf(opener.frame) - ev.t)} from the logged press` : "";
  const near = fx.hits.filter((h) => Math.abs(h.t - ev.t) <= PRESS_NEAR_MS).sort((a, b) => a.t - b.t);
  const nearText = near.length ? `; logged within ${PRESS_NEAR_MS} ms of it: ${near.slice(0, 5).map((h) => `${operatorLabel(data, h.operator)} ${shortSkill(h.event)} ${s(h.t)}${h.t === ev.t ? " (same ms)" : ""}`).join(", ")}${near.length > 5 ? `, … ${near.length - 5} more` : ""}` : "";
  return `; logged press ${s(ev.t)} s, the cast placed ${signed(start - ev.t)} from it${openerText}${nearText}`;
}

/** A press as a press line's note reads it: its frame, skill and placed cast. */
export interface PressedCast {
  readonly frame: number;
  readonly skillId: string;
  readonly cast: { readonly start: number; readonly skillId: string };
}
/** A window's opening or refresh (frame) and what made it. */
export interface PressOpener {
  readonly frame: number;
  readonly source: string;
}
/** A press line's added words (windowLines' last argument: pressLogged with the log). */
export type PressNote = (m: PressedCast, openers: readonly PressOpener[]) => string;

/** A window's opening or refresh as the traces show it (windowOpeners): its frame, what made it and which it was. */
export interface TracedOpener {
  readonly frame: number;
  readonly source: string;
  readonly how: "opened" | "refreshed";
  /** The battle event behind it (WindowEvent.event, round 60), where the engine recorded one. */
  readonly event?: WindowOpener;
}

/**
 * Every opening or refresh of `operator`'s windows (its own and its skills'), in frame order, from the replay's window
 * history (BuffReplay.windowHistory: windowhistory.ts windowOpenings; round 52, the backlog-after-round-50 point 2:
 * this read the window traces' state diffs before): a stretch's first opening is `opened`, a later one `refreshed`,
 * with the event that made it, else the window's source before, else the kit trigger that opened it.
 */
export function windowOpeners(replay: Pick<BuffReplay, "windowHistory">, operator: string): TracedOpener[] {
  return windowOpenings(operatorWindows(replay.windowHistory, operator)).map((o) => ({ frame: o.frame, source: o.source, how: o.how, ...(o.event.event ? { event: o.event.event } : {}) }));
}

/**
 * One combo press with the window it found (`zmdlogs replay --windows <op> --json`, `--all`; round 36 of the friction
 * rounds, the round-38-window-element report point 1: the tolerance question, a press's distance from its window's
 * last opener over every log, took a scratch parser of the view's prose). Frames at 30 a second, times in ms.
 */
export interface WindowPress {
  readonly operator: string;
  readonly skillId: string;
  readonly pressFrame: number;
  /** The window's count at the press; null where it was shut (the replay opens one counting 1). */
  readonly window: number | null;
  /** Its window's last opening or refresh at or before the press, as windowOpeners gives it. */
  readonly windowFrom?: number;
  readonly opened?: "opened" | "refreshed";
  /** What made it: `reaction` (a reaction at its frame consumed an infliction), `infliction`, `status` (else). */
  readonly sourceKind?: "reaction" | "infliction" | "status";
  readonly source?: string;
  readonly framesSinceSource?: number;
  /** The battle event behind that opening (WindowEvent.event: type, kind, what, operator, forced), where recorded. */
  readonly openerEvent?: WindowOpener;
  /** The infliction a reaction there consumed (sourceKind `reaction`). */
  readonly consumedSource?: string;
  /** The element the replay's press applied: its first infliction or reaction record at one of the cast's landings. */
  readonly elementTaken?: string;
  /** The cast's first landing's element in the replay, and the logged hit's that stands for it. */
  readonly landingElement?: string;
  readonly loggedElement?: string | null;
  /** The logged press (LoggedCast.pressedAt, ms) and the placed cast's start against it (ms). */
  readonly loggedPress?: number;
  readonly placedFromPress?: number;
  /** A COOLDOWN record: the frames before its cooldown had it ready. */
  readonly earlyFrames?: number;
  /** The other operators' combo icons up just before it, older and newer than its own (gatesview.ts pressIcons; engine assumption combo-queue). */
  readonly icons?: PressIcons;
}

/**
 * Each of `operator`'s combo presses in a replay, with the window it found (WindowPress; its openings from the window
 * history, BuffReplay.windowHistory); with a QueueContext (`qc`, else the run's own: BuffReplay.context) and the
 * replay's states, the icons up at each (WindowPress.icons).
 */
export function windowPresses(replay: Pick<BuffReplay, "windowHistory" | "made" | "hits" | "reactions" | "landing"> & Partial<Pick<BuffReplay, "stateAt" | "context">>, fx: Pick<LogFixture, "hits">, operator: string, qc: QueueContext | undefined = replay.context?.()): WindowPress[] {
  const openers = windowOpeners(replay, operator);
  const logged = new Map<object, LogHit>();
  for (const h of fx.hits) {
    if (h.operator !== operator) continue;
    const l = replay.landing(h);
    if (!("unknown" in l)) logged.set(l, h);
  }
  return replay.made
    .filter((m) => m.cast.operator === operator && !m.cast.unlogged && m.window !== undefined)
    .map((m): WindowPress => {
      const o = openers.filter((x) => x.frame <= m.frame).at(-1);
      const reaction = o ? replay.reactions.find((r) => r.kind === "reaction" && r.frame === o.frame && r.consumed !== null) : undefined;
      const landings = replay.hits.filter((l) => l.cast === m.index).sort((a, b) => a.frame - b.frame);
      const frames = new Set(landings.map((l) => l.frame));
      const took = replay.reactions.find((r) => (r.kind === "inflicted" || r.kind === "reaction") && r.operator === operator && frames.has(r.frame));
      const first = landings[0];
      const hit = first ? logged.get(first) : undefined;
      const press = m.cast.pressedAt;
      const stateAt = replay.stateAt;
      const icons = qc && stateAt && m.window !== null ? pressIcons(qc, { stateAt }, operator, m.skillId, m.frame) : undefined;
      return {
        operator,
        skillId: m.skillId,
        pressFrame: m.frame,
        window: m.window ?? null,
        ...(o ? { windowFrom: o.frame, opened: o.how, sourceKind: reaction ? ("reaction" as const) : /infliction/.test(o.source) ? ("infliction" as const) : ("status" as const), source: o.source, framesSinceSource: m.frame - o.frame, ...(o.event ? { openerEvent: o.event } : {}) } : {}),
        ...(reaction && reaction.kind === "reaction" && reaction.consumed !== null ? { consumedSource: `${reaction.consumed} infliction` } : {}),
        ...(took && "element" in took ? { elementTaken: took.element } : {}),
        ...(first ? { landingElement: first.element, loggedElement: hit ? hit.element : null } : {}),
        ...(press !== undefined ? { loggedPress: press, placedFromPress: Math.round(m.cast.start - press) } : {}),
        ...(m.early ? { earlyFrames: m.early.readyAt - m.frame } : {}),
        ...(icons ? { icons } : {}),
      };
    });
}

/**
 * `zmdlogs replay <fixture…|--all> --windows <operator> --json`: every press of the operator's combos in each log whose
 * team has it, a JSON line each (WindowPress, with its log's id), development logs only (the selection never holds a
 * hold-out). `assume`: the replays' readings; `progress`: a line per log.
 */
export function windowPressesJson(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], operator: string, opts: Pick<ReplayOptions, "assume"> & { readonly progress?: (line: string) => void } = {}): string {
  const { progress } = opts;
  const out: string[] = [];
  for (const { short, fx } of logs) {
    if (!fx.team.some((b) => b.operator === operator)) continue;
    progress?.(`windows ${short}`);
    const { replay } = logBuffReplay(fixtureData(data, fx), fx, undefined, opts.assume ? { assume: opts.assume } : {});
    for (const p of windowPresses(replay, fx, operator)) out.push(JSON.stringify({ log: short, ...p }));
  }
  return out.join("\n");
}

/**
 * The WINDOW lines of `operator` from the replay's window history (BuffReplay.windowHistory and windowEvents: the
 * engine's own record, round 52; the window traces' state diffs before) and its made combos: openings, refreshes, an
 * event the cooldown kept out, a Stagger set from the log that no trigger hears, presses, ends (used, ran out, its buff's
 * end, a revival's reset); the combo skills'
 * ready frames from a replay traced with `window:<operator>` (replayrecord.ts WindowTrace `ready`); and each press with
 * the window it found: an open one with how many frames before the press its last opening or refresh came and by what,
 * and where a reaction made that event (BuffReplay.reactions at its frame), the element it consumed beside its own
 * (round 35, the round-37-stage report point 4: a "same instant" tolerance for the window-reaction rule took a trace
 * per log, the replay placing a combo from its touch 5–34 frames after the Corrosion it should read). `combos`: the
 * operator's combo skill IDs (the ready frames shown). Within `f`'s window (ms).
 */
export function windowLines(data: GameData, replay: Pick<BuffReplay, "windowTraces" | "made"> & Partial<Pick<BuffReplay, "reactions" | "stateAt" | "windowHistory" | "windowEvents" | "context" | "staggerHolds">>, operator: string, combos: readonly string[], f: { readonly from?: number; readonly to?: number } = {}, pressNote?: PressNote): WindowLine[] {
  const out: WindowLine[] = [];
  const name = data.operators[operator]?.name ?? operator;
  const keyWords = (key: string) => (key === operator ? name : `${name}'s ${shortSkill(key.slice(operator.length + 1))}`);
  // The battle event behind an opening (WindowEvent.event, round 60) in words, by whom (the backlog-after-round-60 point 4).
  const eventWords = (e: WindowEvent) => {
    const w = openerWords(e, (op) => data.operators[op]?.name ?? op, operator);
    return w ? `; event: ${w}` : "";
  };
  const casts = replay.made.filter((m) => m.cast.operator === operator && !m.cast.unlogged && m.window !== undefined);
  // Each opening or refresh (frame, source), for the press lines' logged side.
  const openers = windowOpeners(replay, operator);
  // The combo skills' ready frames as casts and holds set them (the traces).
  for (const x of replay.windowTraces) {
    for (const r of x.ready ?? []) {
      if (!combos.includes(r.skillId)) continue;
      const cast = casts.find((m) => m.skillId === r.skillId && m.frame === x.frame);
      out.push({ t: msOf(x.frame), text: `WINDOW ${shortSkill(r.skillId)} ready at ${at(r.to)}${cast ? `: its cast at ${at(x.frame)} set its cooldown (${s(msOf(r.to - x.frame))} s)` : r.from !== null ? ` (was ${at(r.from)}, ${r.to > r.from ? "+" : "−"}${s(msOf(Math.abs(r.to - r.from)))} s: held, reduced or a cooldown group's cast) at ${x.step}` : ` at ${x.step}`}` });
    }
  }
  // Each window stretch: its openings, refreshes, presses and end.
  const pressed = (e: WindowEvent) => casts.find((m) => m.index === e.cast) ?? casts.find((m) => m.frame === e.frame && m.skillId === e.skillId);
  for (const w of operatorWindows(replay.windowHistory, operator)) {
    let source: string | undefined;
    let from = w.first.frame;
    for (const [i, e] of [w.first, ...w.refreshes].entries()) {
      source = e.source ? sourceWords(e.source) : (source ?? (e.by !== undefined ? `trigger ${e.by}` : undefined));
      const how =
        i > 0 ? `refreshed (the one from ${at(from)} still open)`
        : e.kind === "forced" ? `opened for a logged press that found it shut (the log replay's, counting 1: replayCast)`
        : e.kind === "ahead" ? `opened ahead for the press, by an opener logged inside the combo's own slow-down (OPENER)`
        : "opened";
      const until = e.whileBuff ? `its buff ${e.whileBuff} ends` : at(e.until ?? e.frame);
      out.push({ t: msOf(e.frame), text: `WINDOW ${keyWords(w.key)}: ${how} at ${at(e.frame)} (count ${e.count ?? 1}, ${source ?? "no source"}, until ${until})${e.source ? `, by ${sourceWords(e.source)}` : ""}${e.by !== undefined ? `, its trigger ${e.by}` : ""}${eventWords(e)}` });
      from = e.frame;
    }
    if (w.press) {
      const e = w.press;
      const m = pressed(e);
      const by = m ? `used by ${shortSkill(m.skillId)} made at ${at(m.frame)}` : `pressed (${shortSkill(e.skillId ?? "?")}) at ${at(e.frame)}`;
      out.push({ t: msOf(e.frame), text: `WINDOW ${keyWords(w.key)}: the window from ${at(e.before?.from ?? w.end.from)} ${by}` });
    }
    if (w.end.how === "ran out") out.push({ t: msOf(w.end.frame), text: `WINDOW ${keyWords(w.key)}: the window from ${at(w.end.from)} ran out at ${at(w.end.frame)} unused` });
    else if (w.end.how === "closed") out.push({ t: msOf(w.end.frame), text: `WINDOW ${keyWords(w.key)}: the window from ${at(w.end.from)} closed with its buff${w.first.whileBuff ? ` ${w.first.whileBuff}` : ""}` });
    else if (w.end.how === "reset") out.push({ t: msOf(w.end.frame), text: `WINDOW ${keyWords(w.key)}: the window from ${at(w.end.from)} cleared at ${at(w.end.frame)} by a revival's level script` });
  }
  // An event the cooldown kept out (combo-window-cooldown `shut`: actions.ts openCombo).
  for (const e of replay.windowEvents ?? []) {
    if (e.kind !== "shut" || windowOperator(e.key) !== operator) continue;
    out.push({ t: msOf(e.frame), text: `WINDOW ${keyWords(e.key)}: an event at ${at(e.frame)} (${e.source ? sourceWords(e.source) : e.by !== undefined ? `trigger ${e.by}` : "no source"}) kept shut by the cooldown (${combos.map(shortSkill).join(", ")} ready at ${at(e.ready ?? e.frame)})${eventWords(e)}` });
  }
  // A Stagger the replay's own bar didn't reach: engine holdStagger sets the state and raises no `staggered` event.
  const breakOpeners = (data.kits.operators[operator]?.triggers ?? []).filter((t) => onEventTypes(t.on).includes("staggered") && allActions(t.do).some((a) => a.kind === "openCombo")).map((t) => t.id);
  if (breakOpeners.length) for (const h of replay.staggerHolds ?? []) if (h.engineUntil === null) out.push({ t: msOf(h.frame), text: `WINDOW ${name}: the log's Stagger begins at ${at(h.frame)} with the replay's own bar not yet empty: set from the log's hits, it is no event, so trigger ${breakOpeners.join(", ")} doesn't hear it` });
  // Each press with the window it found (MadeCast.window: null, shut; replayCast then opens one counting 1), and for an
  // open one its last opening's distance and event.
  const opening = (frame: number) => {
    const o = openers.filter((x) => x.frame <= frame).at(-1);
    if (!o) return "";
    const reactions = (replay.reactions ?? []).filter((r) => r.kind === "reaction" && r.frame === o.frame && r.consumed !== null);
    const consumed = reactions.map((r) => (r.kind === "reaction" ? `a ${r.status} reaction there consumed ${r.consumed} infliction, its own element ${r.element}` : "")).join("; ");
    const event = o.event ? openerWords({ event: o.event }, (op) => data.operators[op]?.name ?? op, operator) : undefined;
    return `; opened ${frame - o.frame} frames before the press by ${o.source}${consumed ? ` (${consumed})` : ""}${event ? ` (event: ${event})` : ""}`;
  };
  // The other operators' icons up at each press (engine assumption combo-queue, round 51): a press under `queue` fires
  // the oldest, under `stack` the newest. The run's own kits and windows (BuffReplay.context), else every kit's from the data.
  const stateAt = replay.stateAt;
  const qc = stateAt ? (replay.context?.() ?? queueContextOf(data, Object.keys(data.kits.operators))) : undefined;
  const iconWords = (m: (typeof casts)[number]) => {
    const icons = qc && stateAt && m.window !== null ? pressIcons(qc, { stateAt }, operator, m.skillId, m.frame) : undefined;
    const names = (ops: readonly string[]) => ops.map((op) => data.operators[op]?.name ?? op).join(", ");
    return icons ? `; other icons up: ${icons.older.length ? `older ${names(icons.older)} (oldest-first would fire one)` : "none older"}, ${icons.newer.length ? `newer ${names(icons.newer)} (newest-first would fire one)` : "none newer"}` : "";
  };
  for (const m of casts) {
    const early = m.early ? `; ${s(msOf(m.early.readyAt - m.frame))} s before its cooldown (COOLDOWN)` : "";
    out.push({ t: msOf(m.frame), text: `WINDOW ${shortSkill(m.skillId)} pressed at ${at(m.frame)}: ${m.window === null ? "its window shut at the press (the replay opens one counting 1 there: replayCast; see its INSIDE or OPENER line)" : `its window open, count ${m.window}${opening(m.frame)}`}${early}${iconWords(m)}${pressNote ? pressNote(m, openers) : ""}` });
  }
  return out.filter((l) => l.t >= (f.from ?? -Infinity) && l.t <= (f.to ?? Infinity)).sort((a, b) => a.t - b.t);
}
