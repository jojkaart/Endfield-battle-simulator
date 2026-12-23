// `efsim zmdlogs gates` and measure's "time gates" line (round 43, cast lengths and time gates): whether the kits' time
// rules let an operator act as soon as the game does, and no sooner. The log check pins the logged casts, so a kit's
// cast lock too long or a cooldown too long shows only where a logged press comes before the replay allows it; one too
// short shows as a smallest slack that stays well above zero over many presses. Per logged cast, against the same
// operator's previous cast in the replay (both on the replay's own clocks: an operator's stops and slow-downs held as
// the timeline holds them):
//   - the lock: the frame the previous cast's own action let this skill start from (BuffReplay.gateAt, timing.ts
//     lockOnSkill on the path the cast will play: its end, its uncuttable frames, a window of it listing the skill, a
//     priority over it; a cantCastSkill channel), and for a basic-attack chain step the chain's window for it too
//     (TimelineState.chainNext);
//   - the cooldown: the frame the replay's cooldown had the skill ready from (TimelineState.readyAt), where the skill
//     was cast before;
//   - a combo's window at its press (MadeCast.window: null where the replay had it shut).
// The view adds the combo windows the replay opened that no logged press of the operator's combo used (the window
// history, BuffReplay.windowHistory: round 54, the backlog-after-round-52 point 2, in place of the window traces).
// `--earliest` (earliestRows; round 72, the round-71-player-model report point 3): per logged press the run of frames
// before it at which the replay's state would have let it start (engine startsNow), and the gates that held it the
// frame before that run: how long after the game allowed it the player pressed, the player model's calibration.

import { allActions, FPS, iconQueue, needsWindow, secondsOf, skillCosts, spAt, startsNow, unavailableBy, windowCombos, windowKey, windowOpen, type GameData, type QueueContext, type TimelineContext, type TimelineState, type TriggerRefusal, type WatchedFiring, type WindowEvent, type WindowOpener } from "@efsim/engine";
import type { BuffReplay, MadeCast } from "./buffreplay.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { openerWords, windowOperator } from "./windowhistory.ts";
import { sourceWords } from "./replayrecord.ts";
import { loggedOnHits } from "./loggedevents.ts";
import { fixtureData } from "./fixturedata.ts";
import { worldFramesBetween } from "./replayclock.ts";

/**
 * A gate row's identity between two trees' records (GateRow.key): its operator and logged frame, which the placement
 * fixes and a window or cooldown rule doesn't move (round 58, the round-56-cli-paperwork report point 3: measure.ts
 * built its own `shutPressKey`). A row kept before round 58 has no `key`: a reader makes it with this.
 */
export const gateRowKey = (r: Pick<GateRow, "operator" | "frame">): string => `${r.operator}@${r.frame}`;

/** One logged cast against the operator's previous cast (GateRow). */
export interface GateRow {
  readonly log: string;
  /** Its identity across trees (gateRowKey; absent in a row kept before round 58). */
  readonly key?: string;
  readonly operator: string;
  /** The cast's kind (basic, battle, combo, ultimate) and skill. */
  readonly kind: string;
  readonly skillId: string;
  readonly frame: number;
  /** The operator's previous cast in the replay (logged), its skill and frame; absent for the operator's first cast. */
  readonly prev?: { readonly skillId: string; readonly kind: string; readonly frame: number };
  /** The frame the previous cast's action let it start from (the lock), and its slack (frame − lock; negative: early). */
  readonly lock?: { readonly frame: number; readonly slack: number; readonly words: string };
  /** A basic-attack chain step: the frame the chain's window for it opened (it starts from max(lock, this)). */
  readonly chainFrom?: number;
  /** The cooldown's ready frame (rounded up) and the slack against it, where the skill was cast before. */
  readonly cooldown?: { readonly ready: number; readonly slack: number };
  /** A combo's window at its press: false where the replay had it shut. */
  readonly window?: boolean;
  /**
   * A combo press's place among the combo icons up just before it (pressIcons; engine assumption combo-queue, round 51):
   * the other operators whose icon became available before this one's (a press under `queue` fires the first of them)
   * and after it (under `stack`, the last). Absent: no other icon was up, or a row kept before round 51.
   */
  readonly icons?: PressIcons;
  /**
   * The previous cast's kit jumps the replay dropped for logged landings in the part they skip (JUMPDROP): its lock is
   * then the unjumped path's, which a simulation (no log) never takes.
   */
  readonly prevDropped?: true;
}

/**
 * A combo window's opening or refresh in the replay (GateWindow): since round 54 one per opening of a window stretch
 * of the history (BuffReplay.windowHistory: its first opening and refreshes), `stretch` its first opening's frame; a
 * record kept before has none and was a window trace's change.
 */
export interface GateWindow {
  readonly log: string;
  readonly operator: string;
  /** The opening's frame, and its stretch's end (a record kept before round 54: its trace window's end). */
  readonly from: number;
  readonly until: number;
  /**
   * What opened it: the event's element source (an infliction, the infliction a reaction consumed), else the kit
   * trigger whose openCombo did (`trigger <id>`: WindowEvent.by), else `forced` (the log replay's window for a press
   * that found it shut: TimelineState.comboWindow `forced`), else "?".
   */
  readonly source: string;
  /** The kit trigger whose openCombo made it, where one did. */
  readonly trigger?: string;
  /** A logged press of the operator's combo inside its stretch (to its end, or one second past an open-ended one). */
  readonly used: boolean;
  /** A window of the operator's own skills (timing.ts windowKey `operator>skillId`: Rossi's combo 3): its key. */
  readonly key?: string;
  /** Its stretch of the window history: the stretch's first opening's frame (round 54; absent in a record kept before). */
  readonly stretch?: number;
  /**
   * The frame (rounded up) the replay's cooldown had the window's combos ready from just before this opening (the
   * smallest TimelineState.readyAt of its combo skills, engine windowCombos, or its own skill for a window of its
   * own: what timeline actions.ts openCombo compares with combo-window-cooldown), where one was set: an opening
   * with `from < ready` came inside the cooldown, which `shut` keeps out (round 58, the round-57-combo-windows report
   * point 1: the question took a replay of every log behind the lock). Absent in a record kept before round 58.
   */
  readonly ready?: number;
  /** The frame of the logged press that used its stretch (`used`), where one did (round 58; absent in a record kept before). */
  readonly pressed?: number;
  /**
   * The battle event behind the opening (WindowEvent.event: type, kind, what, operator, forced; round 60), where the
   * engine recorded one (absent in a record kept before round 62): the views name it (windowhistory.ts openerWords;
   * the backlog-after-round-60 point 4).
   */
  readonly event?: WindowOpener;
  /**
   * An opening the log replay made for a press (WindowEvent.kind): `forced` (a press that found the window shut,
   * also its `source`) or `ahead` (replayrun.ts openerAhead: an opener logged inside the combo's own slow-down, which
   * copies the opener's source and event); absent for an ordinary opening and in a record kept before round 71 (the
   * round-70-measure-records report point 5: the kept tie count had counted the `ahead` ones).
   */
  readonly kind?: "ahead" | "forced";
}

/** The other operators' combo icons up at a press, older and newer than its own (GateRow.icons). */
export interface PressIcons {
  readonly older: readonly string[];
  readonly newer: readonly string[];
  /**
   * Why each older icon was up, in `older`'s order (round 60, the round-59-combo-windows report point 1: the classes of
   * scripts/probes/timing/combo-order.ts, which replayed every log to count them): OLDER_WHY. Absent in a row kept
   * before round 60, or from a replay without a window history.
   */
  readonly why?: readonly OlderWhy[];
}

/**
 * Why an older icon was up at a press (PressIcons.why; combo-order.ts's round-57 classes): `pressed`, its window is one
 * a press already ran in (combo-window-press `kept`: the engine's queue counts it once its combo is ready) or a forced
 * one, or no stretch of the window history is open there: combo-order.ts counts no icon there; `slow-down`, its combo
 * pressed within SAME_SLOWDOWN world frames after this press (both presses inside one combo's slow-down, which the
 * placement can't order); `cooldown`, its window's latest opening came while its combo was on cooldown (its icon placed
 * at the cooldown's end: combo-window-cooldown `trigger`); `other`, none of these. The order is "least explained" last,
 * so a press whose older icons are all `pressed` is one combo-order.ts doesn't count.
 */
export const OLDER_WHY = ["pressed", "slow-down", "cooldown", "other"] as const;
export type OlderWhy = (typeof OLDER_WHY)[number];

/** Two presses at most this many world frames apart are inside one combo's slow-down (its plateau runs at 0.01). */
export const SAME_SLOWDOWN = 3;

/** A press's least explained older icon's class (OLDER_WHY's last of its `why`), or undefined where it has none. */
export function leastExplained(icons: PressIcons | undefined): OlderWhy | undefined {
  if (!icons?.why?.length) return undefined;
  return icons.why.reduce((a, b) => (OLDER_WHY.indexOf(b) > OLDER_WHY.indexOf(a) ? b : a));
}

/**
 * One pressing skill's combo presses with their window open (skillOrders): how many, how many with an older icon up,
 * and those by their least explained older icon's class (`unclassed`: a row kept before round 60).
 */
export interface SkillOrder {
  readonly operator: string;
  readonly skillId: string;
  readonly presses: number;
  readonly older: number;
  readonly why: Readonly<Record<OlderWhy | "unclassed", number>>;
}

/**
 * The combo presses with their window open by pressing skill (round 68, the round-67-world-hold report point 3: an
 * operator with two combo skills, Typhoeus's ground and aerial, read per skill took jq passes): the order lines' and
 * scripts/probes/timing/combo-order.ts's `--by skill`, from the same rows (GateRow.icons, or a replay's presses as
 * rows). Most presses with an older icon up first.
 */
export function skillOrders(presses: readonly Pick<GateRow, "operator" | "skillId" | "icons">[]): SkillOrder[] {
  const by = new Map<string, { operator: string; skillId: string; presses: number; older: number; why: Record<OlderWhy | "unclassed", number> }>();
  for (const p of presses) {
    const k = `${p.operator}\0${p.skillId}`;
    const o = by.get(k) ?? { operator: p.operator, skillId: p.skillId, presses: 0, older: 0, why: { pressed: 0, "slow-down": 0, cooldown: 0, other: 0, unclassed: 0 } };
    o.presses++;
    if (p.icons?.older.length) {
      o.older++;
      o.why[leastExplained(p.icons) ?? "unclassed"]++;
    }
    by.set(k, o);
  }
  return [...by.values()].sort((a, b) => b.older - a.older || b.presses - a.presses || a.skillId.localeCompare(b.skillId));
}

/** A SkillOrder in words: "combo_skillfloating: 36 press(es), 13 with an older icon up (cooldown 7, other 6)"; `words` renames a class. */
export function skillOrderText(o: SkillOrder, words: Readonly<Record<string, string>> = {}): string {
  const classes = (Object.entries(o.why) as [string, number][]).filter(([, n]) => n > 0).map(([w, n]) => `${words[w] ?? w} ${n}`);
  return `${short(o.skillId)}: ${o.presses} press(es), ${o.older} with an older icon up${classes.length ? ` (${classes.join(", ")})` : ""}`;
}

/**
 * What the combo key's queue reads (engine QueueContext), from the data's kits for a team: a replay without its run's
 * context only (a fake; BuffReplay.context is the run's own, which the views read first).
 */
export function queueContextOf(data: Pick<GameData, "kits">, team: readonly string[]): QueueContext {
  const kits = new Map(team.flatMap((op) => (data.kits.operators[op] ? [[op, data.kits.operators[op]] as const] : [])));
  const ownWindows = new Map([...kits].map(([op, k]) => [op, new Set(k.triggers.flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "openCombo" ? (a.skills ?? []) : []))))] as const));
  return { kits, ownWindows };
}

/**
 * A combo press's place among the icons up just before it (the replay's state a frame before the press: its windows
 * and cooldowns, engine iconQueue), its own window's availability against the other operators' (a tie in neither
 * list); undefined where its own window was shut or no other icon was up.
 */
export function pressIcons(qc: QueueContext, replay: Pick<BuffReplay, "stateAt"> & Partial<Pick<BuffReplay, "windowHistory" | "appliedStops">>, operator: string, skillId: string, frame: number): PressIcons | undefined {
  const st = replay.stateAt(frame - 1);
  if (!st) return undefined;
  const icons = iconQueue(qc, st, frame - 1);
  const mine = icons.find((x) => x.key === windowKey(qc, operator, skillId));
  if (!mine) return undefined;
  const others = icons.filter((x) => x.key.split(">")[0] !== operator);
  const olderIcons = others.filter((x) => x.at < mine.at);
  const older = olderIcons.map((x) => x.key.split(">")[0] as string);
  const newer = others.filter((x) => x.at > mine.at).map((x) => x.key.split(">")[0] as string);
  if (!older.length && !newer.length) return undefined;
  const why = older.length ? olderIcons.map((x) => olderWhy(replay, st, x, frame)).filter((w) => w !== undefined) : [];
  return { older, newer, ...(why.length ? { why } : {}) };
}

/** Why an older icon was up at a press (OlderWhy), where the replay keeps its window history and its applied stops. */
function olderWhy(replay: Partial<Pick<BuffReplay, "windowHistory" | "appliedStops">>, st: TimelineState, x: { readonly key: string; readonly at: number }, frame: number): OlderWhy | undefined {
  const history = replay.windowHistory;
  const stops = replay.appliedStops;
  if (!history || !stops) return undefined;
  const stretch = history.find((w) => w.key === x.key && w.first.frame <= frame - 1 && w.end.frame >= frame - 1);
  if (!stretch || stretch.first.kind === "forced" || stretch.presses.some((p) => p.frame < frame)) return "pressed";
  const later = stretch.presses.find((p) => p.frame >= frame)?.frame;
  if (later !== undefined && worldFramesBetween({ appliedStops: stops }, frame, later) <= SAME_SLOWDOWN) return "slow-down";
  // Its icon's availability (engine queueFrame) past its latest opening: the opening came inside the cooldown.
  const from = st.comboWindow[x.key]?.from;
  return from !== undefined && x.at > from ? "cooldown" : "other";
}

/**
 * What a log check's replay has of an icon the unaided simulation's queue held a press behind (UnaidedPress.ahead;
 * round 84, the round-74-d-si-rossi report point 1), at the same logged press: `down`, no such icon there; `newer`, up
 * but after the press's own; `tie`, available on the same frame; `own-shut`, the press's own window shut there (the
 * check has no order); else older there too, by OLDER_WHY. The first two are the simulation's timing; an older one the
 * check has too is the queue reading's own question (in-game tests 128, 136), a tie its tie rule's. Least the check's
 * first.
 */
export const CHECK_ICONS = ["down", "newer", "tie", "own-shut", ...OLDER_WHY] as const;
export type CheckIcon = (typeof CHECK_ICONS)[number];

/** The check's side (CheckIcon) of the icon `key` at an operator's combo press at `frame` of its replay. */
export function checkIcon(qc: QueueContext, replay: Pick<BuffReplay, "stateAt"> & Partial<Pick<BuffReplay, "windowHistory" | "appliedStops">>, operator: string, skillId: string, frame: number, key: string): CheckIcon {
  const st = replay.stateAt(frame - 1);
  const icons = st ? iconQueue(qc, st, frame - 1) : [];
  const mine = icons.find((x) => x.key === windowKey(qc, operator, skillId));
  if (!st || !mine) return "own-shut";
  const x = icons.find((i) => i.key === key);
  if (!x) return "down";
  if (x.at !== mine.at) return x.at > mine.at ? "newer" : (olderWhy(replay, st, x, frame) ?? "other");
  return "tie";
}

/**
 * The combo skills a window of `operator` is for (as timeline context.ts windowSkills reads them): the skill of a window
 * of its own, else its window-gated combos (engine windowCombos) less those with a window of their own.
 */
function windowSkillsOf(qc: QueueContext, operator: string, own: string | undefined): string[] {
  if (own !== undefined) return [own];
  const mine = qc.ownWindows.get(operator) ?? new Set<string>();
  return windowCombos(qc.kits.get(operator)).filter((s) => !mine.has(s.skillId)).map((s) => s.skillId);
}

/** A log's per-cast gate rows and, with `windows`, its combo windows (the view; measure reads gateRows only). */
export interface GateRows {
  readonly rows: readonly GateRow[];
  readonly windows: readonly GateWindow[];
}

/**
 * The frame a's action let b's skill start from (BuffReplay.gateAt: on the path a's cast will play, followed through
 * the holds that moved it up to b), or undefined where a's action isn't the operator's running action just after a
 * (replaced at once, a teammate's own attack).
 */
function lockOf(replay: BuffReplay, a: MadeCast, b: MadeCast & { readonly skillId: string }): { frame: number; words: string; chainFrom?: number } | undefined {
  const op = b.cast.operator;
  let gate: ReturnType<NonNullable<BuffReplay["gateAt"]>> | undefined;
  try {
    gate = replay.gateAt?.(op, b.skillId, a.frame, b.frame);
  } catch {
    return undefined;
  }
  if (!gate || gate.skill !== a.skillId || (gate.cast !== undefined && gate.cast !== a.index)) return undefined;
  // A basic-attack chain step: the chain's window for it, as the state just before b has it.
  const before = replay.stateAt(b.frame - 1);
  const chain = before?.chainNext[op];
  const step = chain ? [chain, ...(chain.alternatives ?? [])].find((c) => c.skill === b.skillId) : undefined;
  return { frame: gate.frame, words: gate.words, ...(step && b.cast.kind === "basic" ? { chainFrom: step.from } : {}) };
}

/**
 * A log's gate rows (and its combo windows with `windows`: from `replay`'s window history, which every log replay
 * records; `traced` is read no longer, round 54: the windows came from window traces before).
 */
export function gateRows(data: GameData, log: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly windows?: boolean; readonly replay?: BuffReplay; readonly traced?: boolean } = {}): GateRows {
  data = fixtureData(data, fx);
  const assume = opts.assume && Object.keys(opts.assume).length ? opts.assume : undefined;
  const ops = fx.team.map((b) => b.operator);
  const replay = opts.replay ?? logBuffReplay(data, fx, assume ? { assume } : {}).replay;
  const made = replay.made.filter((m): m is MadeCast & { readonly skillId: string } => m.skillId !== null);
  // The run's own kits and own windows (BuffReplay.context; round 52, the round-51-combo-queue report point 2), else the data's.
  const qc = replay.context?.() ?? queueContextOf(data, ops);
  const rows: GateRow[] = [];
  for (let i = 0; i < made.length; i++) {
    const b = made[i] as MadeCast & { readonly skillId: string };
    if (b.cast.unlogged) continue;
    const a = made.slice(0, i).findLast((x) => x.cast.operator === b.cast.operator);
    const lock = a && !a.cast.unlogged ? lockOf(replay, a, b) : undefined;
    const gate = lock ? Math.max(lock.frame, lock.chainFrom ?? -Infinity) : undefined;
    const castBefore = made.slice(0, i).some((x) => x.cast.operator === b.cast.operator && x.skillId === b.skillId);
    const ready = castBefore && b.cast.kind !== "basic" ? replay.stateAt(b.frame - 1)?.readyAt[b.skillId] : undefined;
    const icons = b.cast.kind === "combo" && b.window ? pressIcons(qc, replay, b.cast.operator, b.skillId, b.frame) : undefined;
    rows.push({
      log,
      key: gateRowKey({ operator: b.cast.operator, frame: b.frame }),
      operator: b.cast.operator,
      kind: b.cast.kind ?? "",
      skillId: b.skillId,
      frame: b.frame,
      ...(a ? { prev: { skillId: a.skillId, kind: a.cast.kind ?? "", frame: a.frame } } : {}),
      ...(lock && gate !== undefined ? { lock: { frame: gate, slack: b.frame - gate, words: lock.words } } : {}),
      ...(lock?.chainFrom !== undefined ? { chainFrom: lock.chainFrom } : {}),
      ...(ready !== undefined ? { cooldown: { ready: Math.ceil(ready), slack: b.frame - Math.ceil(ready) } } : {}),
      // A combo-kind skill that needs no window (KitSkill.comboWindow false: Camille's Hunter Pursuit, cast by her
      // battle-skill button in her ultimate's state) has none to find shut (round 47: 13 of her 16 "shut" presses).
      ...(b.cast.kind === "combo" && b.window !== undefined && !noWindow(data, b.cast.operator, b.skillId) ? { window: b.window !== null } : {}),
      ...(icons ? { icons } : {}),
      ...(a?.dropped?.length ? { prevDropped: true as const } : {}),
    });
  }
  const windows: GateWindow[] = [];
  if (opts.windows) {
    // Each stretch of the window history (windowhistory.ts windowHistoryOf; round 54, the backlog-after-round-52 point
    // 2: the window traces' un-held ends split 4bfc's 68 stretches into 76), an opening a record: its first and its
    // refreshes. Used: a logged press of the operator's combo (of the window's own skills) inside it, as before.
    for (const w of replay.windowHistory ?? []) {
      const [op, skill] = w.key.split(">") as [string, string | undefined];
      const end = Number.isFinite(w.end.frame) ? w.end.frame : w.end.from + FPS;
      const from = w.first.frame;
      // A press of one of the window's own combos (round 59: Rossi's combo 3, which has a window of its own, and
      // Camille's Hunter Pursuit, which has none, had counted as presses of her plain window: 15 of the 41 presses
      // `--windows-in-cooldown` put before the ready frame, judged against another skill's cooldown).
      const combos = windowSkillsOf(qc, op, skill);
      const press = made.find((m) => m.cast.operator === op && m.cast.kind === "combo" && !m.cast.unlogged && m.skillId !== null && combos.includes(m.skillId) && m.frame >= from - 1 && m.frame <= end + 1);
      const used = press !== undefined;
      for (const e of [w.first, ...w.refreshes]) {
        const forced = e.kind === "forced";
        const source = e.source ? sourceWords(e.source) : e.by !== undefined ? `trigger ${e.by}` : forced ? "forced" : "?";
        const readyAt = combos.length ? replay.stateAt(e.frame - 1)?.readyAt : undefined;
        const ready = readyAt ? Math.min(...combos.map((id) => readyAt[id] ?? 0)) : undefined;
        const kind = e.kind === "ahead" || e.kind === "forced" ? e.kind : undefined;
        windows.push({ log, operator: op, from: e.frame, until: end, source, ...(e.by !== undefined ? { trigger: e.by } : {}), used, ...(w.key !== op ? { key: w.key } : {}), stretch: from, ...(ready !== undefined ? { ready: Math.ceil(ready) } : {}), ...(press ? { pressed: press.frame } : {}), ...(e.event ? { event: e.event } : {}), ...(kind ? { kind } : {}) });
      }
    }
  }
  return { rows, windows };
}

/**
 * A run of one window key's openings and refreshes with no logged press of the operator's combo between them (round
 * 48, the round-47-combo-windows report point 4: "Liino 179 opened, 95 used" counted each refresh as a window; 4bfc
 * 148.77–166.43 s was six): a chance the player had, from its first opening to its last window's end. A new stretch
 * starts at an opening after the stretch before ended, or after a press. Its source is its first opening's; `used`: a
 * press inside it (one second past an open-ended one, as GateWindow.used). Judged at print time from the windows and
 * the logged presses, kept records included.
 */
export interface WindowStretch {
  readonly log: string;
  readonly operator: string;
  readonly key: string;
  readonly from: number;
  readonly until: number;
  readonly source: string;
  /** Its first opening's battle event (GateWindow.event), where recorded. */
  readonly event?: WindowOpener;
  /** Its openings and refreshes (GateWindow each). */
  readonly windows: number;
  readonly used: boolean;
}

/**
 * A log's window stretches (WindowStretch): since round 54 its windows' own stretches of the window history (GateWindow
 * `stretch`: the history's account, as `replay --windows` gives it); for windows kept before, judged from them (by key:
 * a window of the operator's own skills apart, GateWindow.key) and its logged combo presses (its rows; a window of own
 * skills: those skills' presses).
 */
export function windowStretches(log: GateRows): WindowStretch[] {
  if (log.windows.length && log.windows.every((w) => w.stretch !== undefined)) {
    const groups = new Map<string, GateWindow[]>();
    for (const w of log.windows) groups.set(`${w.key ?? w.operator}|${w.stretch}`, [...(groups.get(`${w.key ?? w.operator}|${w.stretch}`) ?? []), w]);
    return [...groups.values()]
      .map((ws) => {
        const first = ws.reduce((a, b) => (b.from < a.from ? b : a));
        return { log: first.log, operator: first.operator, key: first.key ?? first.operator, from: first.from, until: Math.max(...ws.map((w) => w.until)), source: first.source, ...(first.event ? { event: first.event } : {}), windows: ws.length, used: ws.some((w) => w.used) };
      })
      .sort((a, b) => a.from - b.from);
  }
  const out: WindowStretch[] = [];
  const by = new Map<string, GateWindow[]>();
  for (const w of log.windows) by.set(w.key ?? w.operator, [...(by.get(w.key ?? w.operator) ?? []), w]);
  for (const [key, ws] of by) {
    const [op, skill] = key.split(">") as [string, string | undefined];
    const presses = log.rows.filter((r) => r.operator === op && r.kind === "combo" && (skill === undefined || r.skillId === skill)).map((r) => r.frame);
    const pressedIn = (from: number, until: number) => presses.some((f) => f >= from - 1 && f <= until + 1);
    let cur: Omit<WindowStretch, "used"> | undefined;
    for (const w of [...ws].sort((a, b) => a.from - b.from)) {
      const run = cur;
      if (run && w.from <= run.until + 1 && !presses.some((f) => f >= run.from - 1 && f < w.from)) {
        cur = { ...run, until: Math.max(run.until, w.until), windows: run.windows + 1 };
        continue;
      }
      if (cur) out.push({ ...cur, used: pressedIn(cur.from, cur.until) });
      cur = { log: w.log, operator: op, key, from: w.from, until: w.until, source: w.source, ...(w.event ? { event: w.event } : {}), windows: 1 };
    }
    if (cur) out.push({ ...cur, used: pressedIn(cur.from, cur.until) });
  }
  return out.sort((a, b) => a.from - b.from);
}

/** How far (s) before a shut press `zmdlogs gates --openers` looks by default. */
export const OPENERS_SECONDS = 6;

/**
 * The candidate openers of each of `operators`' combo presses the replay found shut (`zmdlogs gates --openers [s]`;
 * round 52, the round-50-signs report point 2: Typhoeus's shut presses took a scratch dump of 16 s of hits per press):
 * in the `seconds` before the press, the operator's window history there (an opening, its end, an event the cooldown
 * kept out: BuffReplay.windowHistory and windowEvents) and each of its kit triggers with an openCombo action, its
 * firings (the window events it made) and the events its `on` matched that its conditions refused (ReplayProbe.refusals:
 * the condition and why). "no candidate" where neither the window nor a trigger did anything there. Then the log's side
 * (round 54, the backlog-after-round-52 point 3): per openCombo trigger, the logged hits in the span whose key shows its
 * event (loggedevents.ts loggedOnHits: a burst, a reaction and what it consumed, a physical status, a shatter), "none in
 * the log", or that the log keys no such event: a missing source (none on either side) apart from a count the replay
 * gets wrong (the log has it, the replay refused it). One replay per log, its own (no kept records: the refusals are
 * recorded only on asking).
 */
export function pressOpeners(data: GameData, log: string, fx: LogFixture, operators: readonly string[], opts: { readonly seconds?: number; readonly assume?: Readonly<Record<string, string>> } = {}): string[] {
  data = fixtureData(data, fx);
  const ops = fx.team.map((b) => b.operator).filter((op) => operators.includes(op));
  if (!ops.length) return [];
  const openerTriggers = new Map(ops.map((op) => [op, (data.kits.operators[op]?.triggers ?? []).filter((t) => allActions(t.do).some((a) => a.kind === "openCombo"))] as const));
  const openers = new Map([...openerTriggers].map(([op, ts]) => [op, ts.map((t) => t.id)] as const));
  const refusals = ops.flatMap((op) => (openers.get(op) ?? []).map((id) => `${op}:${id}`));
  const assume = opts.assume && Object.keys(opts.assume).length ? opts.assume : undefined;
  const { replay } = logBuffReplay(data, fx, { ...(assume ? { assume } : {}), ...(refusals.length ? { probe: { refusals } } : {}) });
  const span = Math.round((opts.seconds ?? OPENERS_SECONDS) * FPS);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const eventOf = (e: Pick<WindowEvent, "event">, op: string) => (e.event ? `, event: ${openerWords(e, name, op)}` : "");
  const out: string[] = [];
  for (const m of replay.made) {
    if (m.cast.unlogged || m.cast.kind !== "combo" || m.window !== null || !ops.includes(m.cast.operator) || m.skillId === null || noWindow(data, m.cast.operator, m.skillId)) continue;
    const op = m.cast.operator;
    const from = m.frame - span;
    const inSpan = (f: number) => f >= from && f < m.frame;
    const lines: string[] = [];
    for (const w of replay.windowHistory ?? []) {
      if (w.operator !== op || w.first.kind === "forced") continue;
      if (inSpan(w.first.frame)) lines.push(`      window: opened at ${s(w.first.frame)} (${w.first.kind}${w.first.by !== undefined ? `, trigger ${w.first.by}` : ""}${eventOf(w.first, op)})`);
      for (const e of w.refreshes) if (inSpan(e.frame)) lines.push(`      window: refreshed at ${s(e.frame)}${e.by !== undefined || e.event ? ` (${[...(e.by !== undefined ? [`trigger ${e.by}`] : []), ...(e.event ? [`event: ${openerWords(e, name, op)}`] : [])].join(", ")})` : ""}`);
      for (const e of w.presses) if (inSpan(e.frame)) lines.push(`      window: pressed at ${s(e.frame)} (${short(e.skillId ?? "?")})`);
      if (inSpan(w.end.frame) || (w.end.frame >= m.frame && w.first.frame < m.frame)) lines.push(`      window: the one from ${s(w.end.from)} ${w.end.how === "open" ? "still open" : w.end.how} at ${s(w.end.frame)}`);
    }
    for (const e of replay.windowEvents ?? []) if (e.kind === "shut" && windowOperator(e.key) === op && inSpan(e.frame)) lines.push(`      window: an event at ${s(e.frame)} kept shut by the cooldown (ready at ${s(e.ready ?? e.frame)}; trigger ${e.by ?? "?"}${eventOf(e, op)})`);
    for (const r of replay.triggerRefusals ?? []) {
      if (r.owner !== op || !inSpan(r.frame)) continue;
      lines.push(refusalLine(r, replay.triggerFirings ?? []));
    }
    out.push(`  ${log} ${s(m.frame)} ${name(op)} ${short(m.skillId)}: window shut; in the ${s(span)} s before (its openCombo triggers ${(openers.get(op) ?? []).join(", ") || "none"}):`, ...(lines.length ? lines.sort((a, b) => Number(/at (\d+\.\d+)/.exec(a)?.[1] ?? 0) - Number(/at (\d+\.\d+)/.exec(b)?.[1] ?? 0)) : ["      no candidate: no window event and no refusal of its openCombo triggers in the replay"]));
    // The log's side: the logged hits whose key shows each trigger's event, in the same span (the log's ms: frames as the log's clock).
    const [fromMs, toMs] = [(from * 1000) / FPS, (m.frame * 1000) / FPS];
    for (const t of openerTriggers.get(op) ?? []) {
      const hits = loggedOnHits(fx, t.on, fromMs, toMs);
      const what = `trigger ${t.id} (${t.on.event})`;
      if (hits === null) out.push(`      log: ${what}: the log keys no such event`);
      else if (!hits.length) out.push(`      log: ${what}: none in the log`);
      else out.push(`      log: ${what}: ${hits.map((h) => `${h.event} at ${(h.t / 1000).toFixed(2)} (${name(h.operator)})`).join("; ")}`);
    }
  }
  return out;
}

/**
 * The other watched triggers of a refusal's owner that fired on the event it refused, at its frame (WatchedFiring;
 * round 56, the round-55-typhoeus-team report point 2: 9c6e 47.73 s listed talent_sign_own's `by self` refusal of
 * Arcane's burst, which talent_sign_team took as her 5th Sign, and a brief called the burst refused). Each trigger
 * once, in firing order.
 */
export function siblingFirings(r: TriggerRefusal, firings: readonly WatchedFiring[]): string[] {
  return [...new Set(firings.filter((f) => f.owner === r.owner && f.trigger !== r.trigger && f.frame === r.frame && f.event === r.event).map((f) => f.trigger))];
}

/**
 * `gates --openers`' line for a watched trigger's refusal: a firing whose openCombo's own condition failed
 * (TriggerRefusal `openCombo`: the trigger acted, the window didn't open), else the refusal, and "(taken by
 * <owner>:<trigger> at the same frame)" where another watched trigger of its owner fired on that event (siblingFirings).
 */
export function refusalLine(r: TriggerRefusal, firings: readonly WatchedFiring[]): string {
  if (r.reason === "openCombo") return `      trigger ${r.trigger}: fired on ${r.event} at ${s(r.frame)}, its openCombo refused: if (${r.detail})`;
  const taken = siblingFirings(r, firings);
  return `      trigger ${r.trigger}: refused ${r.event} at ${s(r.frame)}: ${r.reason} (${r.detail})${taken.length ? ` (taken by ${taken.map((t) => `${r.owner}:${t}`).join(", ")} at the same frame)` : ""}`;
}

/** A combo-kind skill of `operator`'s kit that needs no combo window (KitSkill.comboWindow false: engine windowCombos leaves it out). */
function noWindow(data: Pick<GameData, "kits">, operator: string, skillId: string): boolean {
  const kit = data.kits.operators[operator];
  return !!kit?.skills.some((s) => s.skillId === skillId && s.kind === "combo") && !windowCombos(kit).some((s) => s.skillId === skillId);
}

/** Of the kit triggers that fired in a window's step (WindowTrace.fired), the first of `operator`'s with an openCombo action. */
export function windowOpener(data: Pick<GameData, "kits">, operator: string, fired: readonly string[] | undefined): string | undefined {
  if (!fired?.length) return undefined;
  const triggers = data.kits.operators[operator]?.triggers ?? [];
  return fired.find((id) => triggers.some((t) => t.id === id && allActions(t.do).some((a) => a.kind === "openCombo")));
}

/**
 * The traces gateRows' combo windows read (ReplayOptions.trace): every team operator's windows. Round 46 (the
 * round-44-tools report point 2): measure's worker passes them to the check it makes anyway (snapshotentry.ts
 * composeCheck's `trace`) where the tree has this function, and keeps the windows (measuredrecords.ts gateWindows).
 * Since round 54 none: gateRows reads the window history every replay records; the worker still asks this function
 * whether the tree keeps gate windows (scripts/measure-jobs/entry.ts: a function, so `traced`), and traces nothing.
 */
export function gateWindowTrace(_fx: Pick<LogFixture, "team">): string[] {
  return [];
}

/** Frames below which a slack counts as early (a press the replay's own rule doesn't allow): one frame of rounding. */
export const EARLY_FRAMES = -1;

/**
 * A fight's gates in brief (measure's describing extra `gates`; counts only, never a skill or an operator): presses
 * with a lock, of them early, by kind; cooldown pairs and early ones; combo presses with the window shut.
 */
export interface GateSummary {
  readonly lock: Readonly<Record<string, { readonly n: number; readonly early: number }>>;
  readonly cooldown: { readonly n: number; readonly early: number };
  readonly windowShut: { readonly n: number; readonly shut: number };
  /**
   * The combo presses with an older icon up (GateRow.icons.older), and of them by their least explained older icon's
   * class (leastExplained: OLDER_WHY, `unknown` a row without `why`); round 60, the round-59-combo-windows report point
   * 1. Absent in a summary kept before round 60.
   */
  readonly older?: { readonly n: number } & Readonly<Record<OlderWhy | "unknown", number>>;
}

/** The summary of a log's rows (GateSummary). */
export function gateSummary(rows: readonly GateRow[]): GateSummary {
  const lock: Record<string, { n: number; early: number }> = {};
  for (const r of rows) {
    if (!r.lock) continue;
    const k = (lock[r.kind] ??= { n: 0, early: 0 });
    k.n++;
    if (r.lock.slack < EARLY_FRAMES) k.early++;
  }
  const cds = rows.filter((r) => r.cooldown);
  const combos = rows.filter((r) => r.window !== undefined);
  const older = { n: 0, pressed: 0, "slow-down": 0, cooldown: 0, other: 0, unknown: 0 };
  for (const r of rows) {
    if (!r.icons?.older.length) continue;
    older.n++;
    older[leastExplained(r.icons) ?? "unknown"]++;
  }
  return {
    lock,
    cooldown: { n: cds.length, early: cds.filter((r) => (r.cooldown?.slack ?? 0) < EARLY_FRAMES).length },
    windowShut: { n: combos.length, shut: combos.filter((r) => r.window === false).length },
    older,
  };
}

const s = (f: number) => secondsOf(f).toFixed(2);

/**
 * The combo order line (GateRow.icons; engine assumption combo-queue): of the presses with another operator's icon up,
 * those with an older one up (the press `queue` forbids) and with a newer one up (`stack` forbids), and `shown` of each.
 */
function orderLine(rows: readonly GateRow[], name: (op: string) => string, shown: number): string {
  const up = rows.filter((r) => r.icons);
  if (!up.length) return "";
  const older = up.filter((r) => r.icons?.older.length);
  const newer = up.filter((r) => r.icons?.newer.length);
  const list = (rs: readonly GateRow[], side: "older" | "newer") => (shown && rs.length ? ` (${rs.slice(0, shown).map((r) => `${r.log} ${s(r.frame)} before ${(r.icons?.[side] ?? []).map(name).join("+")}`).join(", ")}${rs.length > shown ? ", …" : ""})` : "");
  return `order: ${up.length} press(es) with another operator's icon up; ${older.length} with an older one up (out of order oldest-first: combo-queue \`queue\`)${list(older, "older")}; ${newer.length} with a newer one up (out of order newest-first: \`stack\`)${list(newer, "newer")}`;
}
const short = (id: string) => id.replace(/^chr_\d+_[a-z0-9]+_/, "");

/** A list's smallest values, for the tables. */
const smallest = (xs: readonly number[], n = 3) => [...xs].sort((a, b) => a - b).slice(0, n);

/**
 * The view's lines: per operator, the lock pairs by previous skill → skill (pairs, early, the smallest slacks), the
 * cooldown slacks per skill, the combo presses with the window shut and the windows (WindowStretch: a stretch of
 * openings and refreshes with no press between) and those no logged press used, by their first opening's source; then
 * the early presses themselves (`list`: at most this many, by slack).
 */
export function gatesView(data: GameData, logs: readonly GateRows[], opts: { readonly list?: number; readonly operator?: readonly string[]; readonly bySkill?: boolean } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const rows = logs.flatMap((l) => l.rows).filter((r) => !opts.operator?.length || opts.operator.includes(r.operator));
  const windows = logs.flatMap((l) => l.windows).filter((w) => !opts.operator?.length || opts.operator.includes(w.operator));
  const stretches = logs.flatMap((l) => windowStretches(l)).filter((w) => !opts.operator?.length || opts.operator.includes(w.operator));
  const ops = [...new Set(rows.map((r) => r.operator))].sort((a, b) => name(a).localeCompare(name(b)));
  const lines: string[] = [
    `Time gates over ${logs.length} log(s), ${rows.length} logged cast(s): the lock is the frame the operator's previous cast let the skill start from (its end, uncuttable frames, a window listing it, a priority; a chain step's chain window), the slack the cast's frame less it (s; negative: a press earlier than the kit allows: the kit's lock too long, or the placement); the cooldown slack the cast's frame less the replay's ready frame; a smallest slack well above 0 over many pairs: the kit may allow sooner than the game.`,
  ];
  for (const op of ops) {
    const mine = rows.filter((r) => r.operator === op);
    const locked = mine.filter((r) => r.lock);
    const early = locked.filter((r) => (r.lock?.slack ?? 0) < EARLY_FRAMES);
    const dropped = early.filter((r) => r.prevDropped).length;
    lines.push("", `${name(op)}: ${mine.length} cast(s), ${locked.length} with a lock, ${early.length} early${dropped ? ` (${dropped} after a cast whose jump the replay dropped)` : ""}`);
    const by = new Map<string, GateRow[]>();
    for (const r of locked) by.set(`${short(r.prev?.skillId ?? "?")} → ${short(r.skillId)}`, [...(by.get(`${short(r.prev?.skillId ?? "?")} → ${short(r.skillId)}`) ?? []), r]);
    for (const [k, rs] of [...by].sort((a, b) => Math.min(...a[1].map((r) => r.lock?.slack ?? 0)) - Math.min(...b[1].map((r) => r.lock?.slack ?? 0)))) {
      const e = rs.filter((r) => (r.lock?.slack ?? 0) < EARLY_FRAMES).length;
      lines.push(`  lock ${k}: ${rs.length}${e ? `, ${e} early` : ""}; smallest ${smallest(rs.map((r) => r.lock?.slack ?? 0)).map(s).join(", ")}`);
    }
    const cd = new Map<string, GateRow[]>();
    for (const r of mine.filter((r) => r.cooldown)) cd.set(short(r.skillId), [...(cd.get(short(r.skillId)) ?? []), r]);
    for (const [k, rs] of cd) {
      const e = rs.filter((r) => (r.cooldown?.slack ?? 0) < EARLY_FRAMES).length;
      lines.push(`  cooldown ${k}: ${rs.length}${e ? `, ${e} early` : ""}; smallest ${smallest(rs.map((r) => r.cooldown?.slack ?? 0)).map(s).join(", ")}`);
    }
    // A skill that needs no window is judged here too, not only when its row was made (round 48, the
    // round-47-combo-windows report point 3: rows kept before 6636362 hold Camille's Hunter Pursuits as shut).
    const combos = mine.filter((r) => r.window !== undefined && !noWindow(data, r.operator, r.skillId));
    const shut = combos.filter((r) => r.window === false);
    const ws = windows.filter((w) => w.operator === op);
    const runs = stretches.filter((w) => w.operator === op);
    if (combos.length || ws.length) {
      const bySource = new Map<string, { n: number; used: number }>();
      for (const w of runs) {
        const k = bySource.get(w.source) ?? { n: 0, used: 0 };
        k.n++;
        if (w.used) k.used++;
        bySource.set(w.source, k);
      }
      // Every shut press where operators are named (round 49: the remaining shut presses by opener took a probe), else four.
      const shown = opts.operator?.length ? shut.length : 4;
      lines.push(`  combo: ${combos.length} press(es), ${shut.length} with the window shut${shut.length ? ` (${shut.map((r) => `${r.log} ${s(r.frame)}`).slice(0, shown).join(", ")}${shut.length > shown ? ", …" : ""})` : ""}${ws.length ? `; windows ${runs.length} (stretches; ${ws.length} openings and refreshes), used ${runs.filter((w) => w.used).length}: ${[...bySource].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.used}/${v.n}`).join(", ")}` : ""}`);
      // By the battle event behind each stretch's first opening (who lit it: self or a teammate, and what), where the
      // records carry it (the backlog-after-round-60 point 4).
      const byEvent = new Map<string, { n: number; used: number }>();
      for (const w of runs) {
        const k = w.event ? (openerWords({ event: w.event }, name, op) as string) : null;
        if (k === null) continue;
        const v = byEvent.get(k) ?? { n: 0, used: 0 };
        v.n++;
        if (w.used) v.used++;
        byEvent.set(k, v);
      }
      if (byEvent.size) {
        const shownEvents = opts.operator?.length ? Infinity : 6;
        const sorted = [...byEvent].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
        lines.push(`  windows by opening event (used/stretches): ${sorted.slice(0, shownEvents).map(([k, v]) => `${k} ${v.used}/${v.n}`).join(", ")}${sorted.length > shownEvents ? `, … (${sorted.length - shownEvents} more: --operator lists all)` : ""}`);
      }
      const order = orderLine(combos, name, opts.operator?.length ? Infinity : 4);
      if (order) lines.push(`  ${order}`);
      // --by skill: the presses with their window open by pressing skill, each with an older icon up by its class.
      if (opts.bySkill) for (const o of skillOrders(combos.filter((r) => r.window === true))) lines.push(`  order by skill: ${skillOrderText(o)}`);
    }
  }
  const order = orderLine(rows, name, 0);
  if (order) lines.push("", `All operators: ${order}`);
  const early = rows.filter((r) => (r.lock?.slack ?? 0) < EARLY_FRAMES || (r.cooldown?.slack ?? 0) < EARLY_FRAMES).sort((a, b) => Math.min(a.lock?.slack ?? 0, a.cooldown?.slack ?? 0) - Math.min(b.lock?.slack ?? 0, b.cooldown?.slack ?? 0));
  if (early.length) {
    lines.push("", `Early presses (${early.length}; by slack${opts.list !== undefined && early.length > opts.list ? `, the first ${opts.list}` : ""}):`);
    for (const r of early.slice(0, opts.list ?? early.length)) {
      const parts = [
        ...((r.lock?.slack ?? 0) < EARLY_FRAMES ? [`lock ${s(r.lock?.slack ?? 0)} after ${short(r.prev?.skillId ?? "?")} at ${s(r.prev?.frame ?? 0)} (${r.chainFrom !== undefined && r.chainFrom >= (r.lock?.frame ?? 0) ? `its chain window from ${s(r.chainFrom)}` : r.lock?.words})${r.prevDropped ? " [its jump dropped: JUMPDROP]" : ""}`] : []),
        ...((r.cooldown?.slack ?? 0) < EARLY_FRAMES ? [`cooldown ${s(r.cooldown?.slack ?? 0)}`] : []),
      ];
      lines.push(`  ${r.log} ${s(r.frame)} ${name(r.operator)} ${short(r.skillId)}: ${parts.join("; ")}`);
    }
  }
  return lines.join("\n");
}

/**
 * A window stretch whose openings up to its press (all of them, unpressed) came while its combo was on cooldown
 * (GateWindow.ready): under combo-window-cooldown `trigger` the window opens from the trigger, under `shut` (the
 * default) none of them opens it, so a press in it is one `shut` finds shut (`zmdlogs gates --windows-in-cooldown
 * --assume combo-window-cooldown=trigger`; under the default there are none: Typhoeus's icon at 8 Signs comes at the
 * cooldown's end itself, `from` equal to `ready`, which is not inside it).
 */
export interface CooldownStretch {
  readonly log: string;
  readonly operator: string;
  readonly key: string;
  /** Its first opening, its last opening up to the press (or its last), and the ready frame just before that one. */
  readonly from: number;
  readonly last: number;
  readonly ready: number;
  readonly source: string;
  /** Its last opening's battle event (GateWindow.event), where recorded. */
  readonly event?: WindowOpener;
  /** The logged press that used it, where one did. */
  readonly pressed?: number;
}

/**
 * A log's stretches opened inside their combo's cooldown (CooldownStretch), and how many more had an opening inside it
 * that a later one at or after the ready frame (before the press) kept open under `shut` too (`after`). Stretches kept
 * without `ready` (a record before round 58) or opened for a press that found the window shut (`forced`) are left out;
 * `unread` counts the first. An opening the log replay made ahead of its press (GateWindow.kind `ahead`, kept since
 * round 71) is left out of its stretch, as tie-order.ts leaves it out.
 */
export function cooldownStretches(log: GateRows): { readonly stretches: CooldownStretch[]; readonly after: number; readonly unread: number } {
  const groups = new Map<string, GateWindow[]>();
  let unread = 0;
  for (const w of log.windows) {
    if (w.stretch === undefined) continue;
    const k = `${w.key ?? w.operator}|${w.stretch}`;
    groups.set(k, [...(groups.get(k) ?? []), w]);
  }
  const stretches: CooldownStretch[] = [];
  let after = 0;
  for (const ws of groups.values()) {
    if (ws.some((w) => w.kind === "forced" || w.source === "forced")) continue;
    const sorted = ws.filter((w) => w.kind !== "ahead").sort((a, b) => a.from - b.from);
    if (!sorted.length) continue;
    const first = sorted[0] as GateWindow;
    if (sorted.every((w) => w.ready === undefined)) {
      unread++;
      continue;
    }
    const pressed = first.pressed;
    const upTo = sorted.filter((w) => pressed === undefined || w.from <= pressed);
    const inside = upTo.filter((w) => w.ready !== undefined && w.from < w.ready);
    if (!inside.length) continue;
    if (inside.length < upTo.length) {
      after++;
      continue;
    }
    const last = upTo.at(-1) as GateWindow;
    stretches.push({ log: first.log, operator: first.operator, key: first.key ?? first.operator, from: first.from, last: last.from, ready: last.ready as number, source: first.source, ...(last.event ? { event: last.event } : {}), ...(pressed !== undefined ? { pressed } : {}) });
  }
  return { stretches: stretches.sort((a, b) => a.from - b.from), after, unread };
}

/** A sorted list's quantile (nearest rank). */
const quantile = (xs: readonly number[], q: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.max(0, Math.ceil(q * xs.length) - 1))] as number;

/**
 * `zmdlogs gates --windows-in-cooldown`: the window stretches whose every opening up to its press came inside its
 * combo's cooldown (cooldownStretches), over all operators and per operator: how many were pressed (the presses
 * combo-window-cooldown `shut` closes) and how many of those before the ready frame, how far before the ready
 * frame the last opening came, how far after it the press; with `operator` named each stretch is listed. Read from
 * the kept gate windows (seconds after a measure), at any reading.
 */
export function windowsInCooldownView(data: Pick<GameData, "operators">, logs: readonly GateRows[], opts: { readonly operator?: readonly string[] } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const all = logs.map((l) => cooldownStretches(l));
  const pick = (w: { operator: string }) => !opts.operator?.length || opts.operator.includes(w.operator);
  const stretches = all.flatMap((x) => x.stretches).filter(pick);
  const after = all.reduce((n, x) => n + x.after, 0);
  const unread = all.reduce((n, x) => n + x.unread, 0);
  const summary = (xs: readonly CooldownStretch[]): string => {
    const pressed = xs.filter((x) => x.pressed !== undefined);
    const early = pressed.filter((x) => (x.pressed as number) < x.ready);
    const leads = xs.map((x) => x.ready - x.last);
    const lags = pressed.map((x) => (x.pressed as number) - x.ready);
    const spread = (v: readonly number[]) => (v.length ? `median ${s(quantile(v, 0.5))} s (quartiles ${s(quantile(v, 0.25))}, ${s(quantile(v, 0.75))}; ${s(Math.min(...v))} to ${s(Math.max(...v))})` : "none");
    return `${xs.length} stretch(es), ${pressed.length} pressed (${early.length} before the ready frame), ${xs.length - pressed.length} never pressed; the last opening before the ready frame: ${spread(leads)}; the press after the ready frame: ${spread(lags)}`;
  };
  const lines = [
    `Combo window stretches whose every opening up to its press came inside its combo's cooldown (GateWindow.ready: the replay's ready frame just before each opening), over ${logs.length} log(s): combo-window-cooldown \`trigger\` opens them from the trigger, \`shut\` (the default) keeps each opening out, so a pressed one is a press \`shut\` finds shut. A stretch with an opening at or after the ready frame before its press is left out (${after}: \`shut\` keeps those open).`,
    "",
    `All operators: ${summary(stretches)}`,
  ];
  const ops = [...new Set(stretches.map((x) => x.operator))].sort((a, b) => name(a).localeCompare(name(b)));
  for (const op of ops) {
    const mine = stretches.filter((x) => x.operator === op);
    lines.push("", `${name(op)}: ${summary(mine)}`);
    if (opts.operator?.length) {
      for (const x of mine) lines.push(`  ${x.log} ${s(x.from)}${x.key !== op ? ` (${short(x.key.split(">")[1] ?? x.key)})` : ""}: opened ${s(x.last)}${x.last !== x.from ? ` (first ${s(x.from)})` : ""} by ${x.source}${x.event ? ` (event: ${openerWords({ event: x.event }, name, op)})` : ""}, ready ${s(x.ready)} (${s(x.ready - x.last)} s later), ${x.pressed !== undefined ? `pressed ${s(x.pressed)} (${x.pressed < x.ready ? "" : "+"}${s(x.pressed - x.ready)} s against the ready frame)` : "never pressed"}`);
    }
  }
  if (unread) lines.push("", `${unread} stretch(es) kept without a ready frame (records before round 58; --fresh replays their logs) left out.`);
  return lines.join("\n");
}

/** One logged press (a battle skill, combo, ultimate or finisher) against the earliest frame the replay let it start from (earliestRows). */
export interface EarliestRow {
  readonly log: string;
  readonly operator: string;
  readonly kind: "battle" | "combo" | "ultimate" | "finisher";
  readonly skillId: string;
  /** The press's frame in the replay. */
  readonly frame: number;
  /** Frames from the first frame of the run it could have started in to the press. */
  readonly delay: number;
  /** The run reached the look-back's limit (EARLIEST_LOOK_FRAMES): the delay is at least this. */
  readonly censored: boolean;
  /**
   * What held it the frame before the run (earliestGates: cooldown, sp, energy, window, available, stagger, lock, other;
   * several when several did); `forced` where it couldn't start the frame before its own press (the replay pressed it
   * anyway: a window or cooldown the replay had shut), `censored`, `start` (the run reached the fight's start).
   */
  readonly gates: readonly string[];
  /** The operator was the controlled one at the press. */
  readonly controlled: boolean;
}

/** The walk back's step (frames) before it is refined to the frame, and its limit (20 s). */
export const EARLIEST_STEP_FRAMES = 6;
export const EARLIEST_LOOK_FRAMES = 20 * FPS;

/** The gates that held a skill at a frame (the state at that frame): the reasons engine startsNow would give no. */
export function earliestGates(ctx: TimelineContext, st: TimelineState, operator: string, skillId: string, kind: EarliestRow["kind"], frame: number): string[] {
  const why: string[] = [];
  if ((st.readyAt[skillId] ?? 0) > frame) why.push("cooldown");
  let costs;
  try {
    costs = skillCosts(ctx, operator, skillId, frame);
  } catch {
    return ["other"];
  }
  if (spAt(st, frame) < costs.spCost) why.push("sp");
  if (kind === "ultimate" && (st.energy[operator] ?? 0) < costs.energyCost) why.push("energy");
  const sk = ctx.kits.get(operator)?.skills.find((x) => x.skillId === skillId);
  if (sk && needsWindow(ctx, operator, sk) && !windowOpen(st, operator, windowKey(ctx, operator, skillId), frame)) why.push("window");
  if (kind === "finisher" && !(st.stagger.until !== null && st.stagger.until > frame)) why.push("stagger");
  try {
    if (unavailableBy(ctx, st, operator, skillId, frame)) why.push("available");
  } catch {
    // An unknown skill's condition: not a gate this view names.
  }
  if (!why.length) why.push(st.acting[operator] && !st.acting[operator]?.auto ? "lock" : "other");
  return why;
}

/**
 * The cue class a press waited for (the gate that opened last), in the player model's classes (engine policyplayer.ts;
 * its player waits for what changed last the same way, noticing.ts): a combo's window or cooldown, `icon`; SP, `gauge`; ultimate energy,
 * `ultimate`; a finisher's Stagger, `stagger`; a kit condition (`available`), `condition`; the operator's own action,
 * `lock` (a chained press, no cue); `forced`, `censored`, `cooldown` and `other` apart.
 */
export function earliestClass(row: Pick<EarliestRow, "kind" | "gates">): string {
  const g = row.gates;
  if (g.includes("forced")) return "forced";
  if (g.includes("censored")) return "censored";
  if (row.kind === "combo" && (g.includes("window") || g.includes("cooldown"))) return "icon";
  if (row.kind === "ultimate" && (g.includes("energy") || g.includes("cooldown"))) return "ultimate";
  if (g.includes("sp")) return "gauge";
  if (g.includes("stagger")) return "stagger";
  if (g.includes("available")) return "condition";
  if (g.includes("cooldown")) return "cooldown";
  if (g.includes("lock")) return "lock";
  return "other";
}

/**
 * A log's logged presses (battle skills, combos, ultimates, finishers) against the earliest start the replay allowed
 * (round 72, the round-71-player-model report point 3: round 71's calibration probe, scripts/probes/player/
 * reaction-delays.ts, made a view): from each press, the frames before it at which startsNow held on the replay's
 * state, walked back EARLIEST_STEP_FRAMES at a time up to EARLIEST_LOOK_FRAMES and refined to the frame; the delay is
 * the press less the run's first frame, and the gates the state the frame before the run gives (earliestGates). A
 * replay's state at a frame is advanced from its checkpoints, so a log costs a few times its replay.
 */
export function earliestRows(data: GameData, log: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: BuffReplay } = {}): EarliestRow[] {
  data = fixtureData(data, fx);
  const assume = opts.assume && Object.keys(opts.assume).length ? opts.assume : undefined;
  const replay = opts.replay ?? logBuffReplay(data, fx, assume ? { assume } : {}).replay;
  const ctx = replay.context?.();
  if (!ctx) return [];
  const rows: EarliestRow[] = [];
  for (const m of replay.made) {
    if (m.cast.unlogged || !m.skillId) continue;
    const ck = m.cast.kind;
    const finisher = ck === "basic" && ctx.data.skills[m.skillId]?.timing?.specification === 8;
    if (ck !== "battle" && ck !== "combo" && ck !== "ultimate" && !finisher) continue;
    const kind: EarliestRow["kind"] = finisher ? "finisher" : (ck as EarliestRow["kind"]);
    const p = m.frame;
    const a = { operator: m.cast.operator, skill: m.skillId };
    const can = (f: number) => {
      const st = f >= 0 ? replay.stateAt(f) : null;
      return st ? startsNow(ctx, st, a) : false;
    };
    const controlled = replay.stateAt(p)?.controlled === a.operator;
    if (!can(p - 1)) {
      rows.push({ log, operator: a.operator, kind, skillId: a.skill, frame: p, delay: 0, censored: false, gates: ["forced"], controlled });
      continue;
    }
    const limit = Math.max(0, p - EARLIEST_LOOK_FRAMES);
    let f = p - 1;
    while (f - EARLIEST_STEP_FRAMES >= limit && can(f - EARLIEST_STEP_FRAMES)) f -= EARLIEST_STEP_FRAMES;
    let lo = f - EARLIEST_STEP_FRAMES;
    let hi = f;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (can(mid)) hi = mid;
      else lo = mid;
    }
    const censored = hi - EARLIEST_STEP_FRAMES < limit && can(Math.max(0, hi - 1));
    const st = lo >= 0 ? replay.stateAt(lo) : null;
    const gates = censored ? ["censored"] : st ? earliestGates(ctx, st, a.operator, a.skill, kind, lo) : ["start"];
    rows.push({ log, operator: a.operator, kind, skillId: a.skill, frame: p, delay: p - hi, censored, gates, controlled });
  }
  return rows;
}

/**
 * `zmdlogs gates --earliest`'s lines: per cue class (earliestClass) and operator, the presses and their delays'
 * quartiles and 90th percentile (s), the share past 2 s, and with `list` the presses themselves, longest delay first.
 */
export function earliestView(data: Pick<GameData, "operators">, rows: readonly EarliestRow[], opts: { readonly list?: number; readonly operator?: readonly string[] } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const mine = rows.filter((r) => !opts.operator?.length || opts.operator.includes(r.operator));
  const q = (xs: readonly number[], p: number) => (xs.length ? quantile(xs, p) : NaN);
  const sec = (f: number) => (Number.isFinite(f) ? secondsOf(f).toFixed(2) : "–");
  const line = (label: string, rs: readonly EarliestRow[]) => {
    const d = rs.map((r) => r.delay);
    return `  ${label.padEnd(28)} ${String(rs.length).padStart(5)}  ${[0.25, 0.5, 0.75, 0.9].map((p) => sec(q(d, p)).padStart(6)).join(" ")}  ${`${Math.round((100 * d.filter((x) => x > 2 * FPS).length) / Math.max(1, d.length))}%`.padStart(5)}`;
  };
  const lines = [
    `Earliest starts over ${new Set(mine.map((r) => r.log)).size} log(s), ${mine.length} logged press(es) of a battle skill, combo, ultimate or finisher: the delay is the press less the first frame of the run of frames before it at which the replay's state let it start (engine startsNow, up to ${secondsOf(EARLIEST_LOOK_FRAMES)} s back), by the cue class the gate that held it the frame before makes (window or cooldown: icon, SP: gauge, energy: ultimate, a kit condition, Stagger, its own action: lock); forced: the replay pressed where it couldn't start a frame before.`,
    "",
    `  ${"class / operator".padEnd(28)} ${"n".padStart(5)}  ${["p25", "p50", "p75", "p90"].map((x) => x.padStart(6)).join(" ")}  ${">2s".padStart(5)}`,
  ];
  for (const c of [...new Set(mine.map(earliestClass))].sort()) {
    const rs = mine.filter((r) => earliestClass(r) === c);
    lines.push(line(c, rs));
    for (const op of [...new Set(rs.map((r) => r.operator))].sort((a, b) => name(a).localeCompare(name(b)))) lines.push(line(`  ${name(op)}`, rs.filter((r) => r.operator === op)));
  }
  const list = opts.list ?? 0;
  if (list > 0) {
    const shown = [...mine].filter((r) => earliestClass(r) !== "forced").sort((a, b) => b.delay - a.delay).slice(0, list);
    lines.push("", `Presses by delay (the first ${shown.length}):`);
    for (const r of shown) lines.push(`  ${r.log} ${sec(r.frame)} ${name(r.operator)} ${short(r.skillId)}: possible from ${sec(r.frame - r.delay)}${r.censored ? " or sooner" : ""}, ${sec(r.delay)} s later; held before by ${r.gates.join("+")} (${earliestClass(r)})${r.controlled ? "" : ", a teammate"}`);
  }
  return lines.join("\n");
}
