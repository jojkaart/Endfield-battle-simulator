// Teammates' own attacks per step (round 67, agent B): each fight's logged teammate attacks against what the engine's
// teammate model (packages/engine/src/timeline/teammates.ts) plays in the same free time. The unaided simulation
// (unaided.ts) counts both sides too, but its presses drift (held, dropped), so its teammates get other free time than
// the log's; here every press the log check's replay made (BuffReplay.made, but the teammates' own basic attacks, the
// follow-ups the engine casts itself and the buff expiries) is applied at its logged frame without the engine's gates
// (applyNow: no lock, cooldown, SP, energy or window holds it), so who is controlled when and each operator's own skills
// are the log's, and the engine's teammates attack in between. Per operator and fight: its free time (not controlled,
// not in its own action), the log's steps (the replay's teammate casts), their logged hits and damage, against the
// model's steps (casts marked teammate), their landings and damage; and both sides' runs (steps RUN_GAP_MS apart, a
// step's last hit to the next's start: castassembly.ts's run of basic casts) and how many reach the chain's Final Strike.

import {
  advance, applyNow, createContext, exclusiveUntil, forceComboWindow, FPS, init, kitSkill, landedTotal, needsWindow, ownHitsLanded, skillCosts, spAt, spCostAt, windowKey, windowOpen,
  type GameData, type LandedHit, type TimelineContext, type TimelineState,
} from "@efsim/engine";
import { landedHits } from "@efsim/engine/core";
import type { LogBuffReplay } from "./logcheck.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { unaidedScenario, type UnaidedTeammates } from "./unaided.ts";
import { withCastBeforeLog } from "./replayrun.ts";

/** How far apart (ms) one operator's steps may be, a step's last hit to the next's start, to be one run (castassembly.ts RUN_GAP_MS). */
export const TEAMMATE_RUN_GAP_MS = 1500;

/** One step of a teammate's own attacks: its start (frame), skill, hits and damage, and whether it is the chain's Final Strike. */
export interface TeammateStep {
  readonly frame: number;
  /** Its last hit's frame (its start where none landed). */
  readonly last: number;
  readonly skill: string;
  readonly hits: number;
  readonly damage: number;
  readonly final: boolean;
}

/** One side's steps of an operator's own attacks in a fight, and their runs. */
export interface TeammateSide {
  readonly steps: number;
  /**
   * Its steps with a hit: all a log can show, so what the model's count is held against (round 84, the
   * round-74-a-teammates report point 4: 287 of the model's 8121 steps landed nothing, cut by the operator's own press,
   * and hid a −3.2% behind +0.4%). Absent in rows written before.
   */
  readonly landedSteps?: number;
  readonly hits: number;
  readonly damage: number;
  /** Runs of steps (TEAMMATE_RUN_GAP_MS apart). */
  readonly runs: number;
  /** Runs that reach the chain's Final Strike. */
  readonly fullRuns: number;
  /** Per skill, its steps. */
  readonly bySkill: Readonly<Record<string, number>>;
  readonly list: readonly TeammateStep[];
}

/** An operator's own attacks while not controlled, both sides, in one fight. */
export interface TeammateRow {
  readonly operator: string;
  /** Frames it was neither controlled nor in its own action (a skill's exclusive time and its own hits), in the forced run. */
  readonly freeFrames: number;
  /** Its free stretches (frames), in order, each with what ended the busy stretch before it (FreeStretch.after). */
  readonly free: readonly FreeStretch[];
  /** Its steps in its free stretches, each side. */
  readonly log: TeammateSide;
  readonly model: TeammateSide;
  /** Its steps outside them (in an enemy-away stretch, or a step the log placed while it was busy), each side: not counted above. */
  readonly outside: { readonly log: number; readonly model: number };
}

/** What an operator was busy with: controlled, its own action of a skill kind, or no enemy there (`away`). */
export type BusyKind = "control" | "battle" | "combo" | "ultimate" | "basic" | "other" | "away";

/** A stretch an operator was free in, and what it was busy with before (`start`: the fight's start). */
export interface FreeStretch {
  readonly from: number;
  readonly to: number;
  readonly after: BusyKind | "start";
}

/** One fight's teammate steps (teammateSteps). */
export interface TeammateStepsRun {
  readonly log: string;
  readonly durationFrames: number;
  readonly rows: readonly TeammateRow[];
  /** Presses the engine refused even ungated (castSkill threw): their operator and skill. */
  readonly failed: readonly { readonly operator: string; readonly skill: string; readonly frame: number; readonly error: string }[];
}

/** Whether a made cast is pressed in the forced run: not a teammate's own attack, a follow-up or an expiry (unaided.ts notPressedWhy). */
function pressed(ctx: TimelineContext, m: LogBuffReplay["replay"]["made"][number]): boolean {
  if (m.cast.expires || m.cast.teammate) return false;
  const skill = ctx.kits.get(m.cast.operator)?.skills.find((s) => s.skillId === m.skillId);
  return !!skill && !skill.followUpOnly;
}

/** Whether a skill's kit hits hold the chain's Final Strike. */
function finalStep(ctx: TimelineContext, operator: string, skill: string): boolean {
  return ctx.kits.get(operator)?.skills.find((s) => s.skillId === skill)?.hits.some((h) => h.finalStrike) === true;
}

/** A side's steps as runs and counts. */
export function teammateSide(list: readonly TeammateStep[]): TeammateSide {
  const sorted = [...list].sort((a, b) => a.frame - b.frame);
  const gap = (TEAMMATE_RUN_GAP_MS * FPS) / 1000;
  let runs = 0;
  let fullRuns = 0;
  let full = false;
  let last = -Infinity;
  const bySkill: Record<string, number> = {};
  for (const s of sorted) {
    if (s.frame - last > gap) {
      if (runs && full) fullRuns++;
      runs++;
      full = false;
    }
    full ||= s.final;
    last = Math.max(last, s.last);
    bySkill[s.skill] = (bySkill[s.skill] ?? 0) + 1;
  }
  if (runs && full) fullRuns++;
  return { steps: sorted.length, landedSteps: sorted.filter((s) => s.hits > 0).length, hits: sorted.reduce((a, s) => a + s.hits, 0), damage: sorted.reduce((a, s) => a + s.damage, 0), runs, fullRuns, bySkill, list: sorted };
}

/** A press applied ungated at the state's frame: energy and SP filled to its costs first where short. */
function forced(ctx: TimelineContext, st: TimelineState, operator: string, skill: string): TimelineState {
  const costs = skillCosts(ctx, operator, skill, st.frame);
  let s = st;
  if (costs.energyCost > 0 && (s.energy[operator] ?? 0) < costs.energyCost) s = { ...s, energy: { ...s.energy, [operator]: costs.energyCost } };
  const sp = spCostAt(ctx, s, operator, costs, s.frame);
  if (spAt(s, s.frame) < sp) s = { ...s, sp: Math.max(s.sp, sp) };
  // A combo whose window is shut: one opened for it counting 1 (as the replay's replayCast does for a press it finds shut).
  const key = windowKey(ctx, operator, skill);
  if (needsWindow(ctx, operator, kitSkill(ctx, operator, skill)) && !windowOpen(s, operator, key, s.frame)) s = forceComboWindow(ctx, s, key, skill, s.frame, s.frame + 1);
  return applyNow(ctx, s, { operator, skill });
}

/** The forced run of a fight (forcedTeammateRun): its context, final state, each operator's busy stretches and the presses refused. */
export interface ForcedTeammateRun {
  readonly ctx: TimelineContext;
  readonly final: TimelineState;
  readonly durationFrames: number;
  /** Per operator, its busy stretches: controlled, its own actions, the enemy away. */
  readonly busy: ReadonlyMap<string, readonly BusyStretch[]>;
  readonly failed: TeammateStepsRun["failed"];
}

/**
 * A fight's teammate steps: the replay's presses forced at their logged frames (the top of this file) with the engine's
 * teammates attacking, each operator's own attacks while not controlled on both sides. `freeFrom`: another run of the
 * fight whose free stretches to count in (a reading compared on the same free time: an operator's own actions can end a
 * few frames apart under two teammate readings, its hits and triggers' casts reading the state).
 */
export function teammateSteps(data: GameData, short: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly freeFrom?: TeammateStepsRun } = {}): TeammateStepsRun {
  data = fixtureData(data, fx);
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const made = replay.replay.made;
  const { ctx, final, durationFrames: end, busy, failed } = forcedTeammateRun(data, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay });
  const team = fx.team.map((b) => b.operator);
  const landed = landedHits(final).filter((h) => h.frame <= end);
  const byCast = new Map<number, LandedHit[]>();
  for (const h of landed) if (h.cast !== undefined) byCast.set(h.cast, [...(byCast.get(h.cast) ?? []), h]);
  const rows = team.map((op): TeammateRow => {
    const free = opts.freeFrom?.rows.find((r) => r.operator === op)?.free ?? freeStretches(busy.get(op) ?? [], end);
    const inFree = (s: TeammateStep) => free.some((w) => w.from <= s.frame && s.frame < w.to);
    const model = final.casts.flatMap((c, i): TeammateStep[] => {
      if (c.operator !== op || !c.teammate || c.frame > end) return [];
      const hits = byCast.get(i) ?? [];
      return [{ frame: c.frame, last: Math.max(c.frame, ...hits.map((h) => h.frame)), skill: c.skill, hits: hits.length, damage: landedTotal(hits), final: finalStep(ctx, op, c.skill) }];
    });
    const log = made.flatMap((m): TeammateStep[] => {
      if (m.cast.operator !== op || !m.cast.teammate) return [];
      const refs = [...new Set(m.cast.landings.map((l) => l.ref))];
      const hits = refs.map((r) => fx.hits[Number(r)]).filter((h) => h !== undefined);
      return [{ frame: m.frame, last: Math.max(m.frame, ...m.cast.landings.map((l) => l.frame)), skill: m.skillId, hits: hits.length, damage: hits.reduce((a, h) => a + (h.uncapped ?? h.value), 0), final: finalStep(ctx, op, m.skillId) }];
    });
    return {
      operator: op, freeFrames: free.reduce((a, w) => a + w.to - w.from, 0), free,
      log: teammateSide(log.filter(inFree)), model: teammateSide(model.filter(inFree)),
      outside: { log: log.length - log.filter(inFree).length, model: model.length - model.filter(inFree).length },
    };
  });
  return { log: short, durationFrames: end, rows, failed };
}

/**
 * A fight's teammate steps as the unaided run's per-operator counts (UnaidedRun.forcedTeammates; round 68, the
 * round-67-teammates report point 2): per operator its steps and their damage in its free stretches, the model's as
 * `simulated` (its steps with a hit as `landed`), the log's as `logged`, so `zmdlogs unaided` prints the count beside its own teammate line, a teammate gap
 * told from a control or stop gap of the simulation's.
 */
export function forcedTeammateCounts(run: Pick<TeammateStepsRun, "rows">): Record<string, UnaidedTeammates> {
  return Object.fromEntries(run.rows.map((r) => [r.operator, { simulated: { casts: r.model.steps, landed: r.model.landedSteps ?? r.model.steps, damage: r.model.damage }, logged: { casts: r.log.steps, damage: r.log.damage } }]));
}

/**
 * The forced run (the top of this file): the replay's presses at their logged frames, ungated, the engine's teammates
 * attacking; each operator's busy stretches as it went. `keepInputs`: the landings keep their inputs
 * (TimelineScenario.keepInputs: scripts/probes/unaided/modifier-census.ts --teammates values them again).
 */
export function forcedTeammateRun(data: GameData, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly keepInputs?: boolean } = {}): ForcedTeammateRun {
  data = fixtureData(data, fx);
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const made = replay.replay.made;
  const firstBasic = made.find((m) => m.cast.kind === "basic" && !m.cast.teammate);
  const plain = unaidedScenario(data, fx, firstBasic?.cast.operator, opts.assume);
  const scenario = opts.keepInputs ? { ...plain, keepInputs: true } : plain;
  const ctx = createContext(data, scenario);
  const end = scenario.durationFrames;
  const team = fx.team.map((b) => b.operator);
  // Each operator's busy stretches in the forced run: controlled, or in its own action (read from the state every
  // OWN_SAMPLE_FRAMES: a press's and the casts its kit's triggers make, Liino's stance resumed after her combo).
  const busy = new Map<string, BusyStretch[]>(team.map((op) => [op, []]));
  const own = new Map<string, Map<string, { from: number; to: number; kind: BusyKind }>>(team.map((op) => [op, new Map()]));
  const sample = (st: TimelineState) => {
    for (const op of team) {
      const a = st.acting[op];
      if (!a || a.auto) continue;
      const kind = busyKind(kitSkillKind(ctx, op, a.skill));
      if (kind === "basic") continue;
      const mine = own.get(op) as Map<string, { from: number; to: number; kind: BusyKind }>;
      const key = `${a.frame}|${a.skill}`;
      // The action's own end (exclusiveUntil from its start: not clamped to the state's frame) and its own hits'.
      const to = Math.max(a.frame, exclusiveUntil(ctx, { ...st, frame: a.frame }, op), ownHitsLanded(st, op));
      const had = mine.get(key);
      if (!had) for (const w of mine.values()) if (w.from < a.frame) w.to = Math.min(w.to, a.frame);
      mine.set(key, { from: a.frame, to: had ? Math.max(had.to, to) : to, kind });
    }
  };
  let controlledSince = 0;
  let state = init(ctx);
  // The casts the log check's replay made before the log began (BuffReplay.beforeLog: Liino's Vocalist Stance, Xaihi's
  // battle skill), made as there and as the unaided run makes them (replayrun.ts withCastBeforeLog; round 70, the
  // round-68-unaided report point 7: the three runs start from the same state), its action sampled as busy.
  for (const b of replay.replay.beforeLog ?? []) state = withCastBeforeLog(ctx, state, b);
  if (replay.replay.beforeLog?.length) sample(state);
  const failed: TeammateStepsRun["failed"][number][] = [];
  const presses = made.filter((m) => pressed(ctx, m)).sort((a, b) => a.frame - b.frame || a.index - b.index);
  // Each press is applied and the run advanced to the next press's frame: a press the engine refuses there (castSkill
  // throws, or a landing of it can't be computed in the state it lands in) is left out, the run going on without it.
  for (const [i, m] of presses.entries()) {
    const frame = Math.min(end, Math.max(state.frame, m.frame));
    const next = Math.min(end, Math.max(frame, presses[i + 1]?.frame ?? end));
    const op = m.cast.operator;
    let st: TimelineState;
    let left: string | null = null;
    try {
      st = advance(ctx, state, frame);
      if (m.cast.kind === "basic" && st.controlled !== op) {
        left = st.controlled;
        st = applyNow(ctx, st, { operator: op, skill: "swap" });
      }
      st = forced(ctx, st, op, m.skillId);
      sample(st);
      for (let f = frame + OWN_SAMPLE_FRAMES; f < next; f += OWN_SAMPLE_FRAMES) sample((st = advance(ctx, st, f)));
      st = advance(ctx, st, next);
    } catch (e) {
      failed.push({ operator: op, skill: m.skillId, frame, error: e instanceof Error ? e.message : String(e) });
      state = advance(ctx, state, next);
      continue;
    }
    if (left !== null) {
      busy.get(left)?.push({ from: controlledSince, to: frame, kind: "control" });
      controlledSince = frame;
    }
    state = st;
  }
  const final = advance(ctx, state, Math.max(state.frame, end));
  busy.get(final.controlled)?.push({ from: controlledSince, to: end, kind: "control" });
  for (const op of team) busy.get(op)?.push(...(own.get(op)?.values() ?? []));
  // The stretches the enemy was away (the scenario's enemyAway: the log's opening, its away stretches and kill gaps) are
  // nobody's free time: a simulation has none, and the log's teammates hit nothing there.
  for (const op of team) busy.get(op)?.push(...(scenario.enemyAway ?? []).map((w): BusyStretch => ({ from: w.from, to: w.to + 1, kind: "away" })));
  return { ctx, final, durationFrames: end, busy, failed };
}

/** How often (frames) the forced run reads each operator's own action from the state. */
const OWN_SAMPLE_FRAMES = 3;

/** An operator's kit skill's kind (null: no kit skill). */
function kitSkillKind(ctx: TimelineContext, operator: string, skill: string): string | null {
  return ctx.kits.get(operator)?.skills.find((s) => s.skillId === skill)?.kind ?? null;
}

/** A cast's kind as a busy stretch's. */
function busyKind(kind: string | null): BusyKind {
  return kind === "battle" || kind === "combo" || kind === "ultimate" || kind === "basic" ? kind : "other";
}

/** A busy stretch of an operator's (teammateSteps). */
export interface BusyStretch {
  readonly from: number;
  readonly to: number;
  readonly kind: BusyKind;
}

/** [0, end) less the busy stretches, as ordered stretches, each after the busy stretch that ended last before it. */
export function freeStretches(busy: readonly BusyStretch[], end: number): FreeStretch[] {
  const sorted = [...busy].filter((w) => w.to > w.from).sort((a, b) => a.from - b.from);
  const out: FreeStretch[] = [];
  let at = 0;
  let after: FreeStretch["after"] = "start";
  for (const w of sorted) {
    if (w.from > at) out.push({ from: at, to: Math.min(w.from, end), after });
    if (w.to >= at) after = w.kind;
    at = Math.max(at, w.to);
    if (at >= end) break;
  }
  if (at < end) out.push({ from: at, to: end, after });
  return out.filter((w) => w.to > w.from);
}

/** Both sides' steps, hits and damage over some free stretches (tallyTeammates). */
export interface TeammateTally {
  /** Operator-fights with a stretch here. */
  readonly rows: number;
  readonly stretches: number;
  readonly freeFrames: number;
  /** `landed`: the steps with a hit (TeammateSide.landedSteps). */
  readonly log: { readonly steps: number; readonly landed: number; readonly hits: number; readonly damage: number };
  readonly model: { readonly steps: number; readonly landed: number; readonly hits: number; readonly damage: number };
}

/**
 * The fights' free stretches tallied by a key of each (an operator, a length, what came before it; null leaves the
 * stretch out): the free time, each side's steps that start in it, their hits and damage.
 */
export function tallyTeammates(runs: readonly TeammateStepsRun[], keyOf: (row: TeammateRow, w: FreeStretch, run: TeammateStepsRun) => string | null): Map<string, TeammateTally> {
  type Acc = { rows: Set<string>; stretches: number; freeFrames: number; log: { steps: number; landed: number; hits: number; damage: number }; model: { steps: number; landed: number; hits: number; damage: number } };
  const by = new Map<string, Acc>();
  for (const run of runs) {
    for (const row of run.rows) {
      for (const w of row.free) {
        const k = keyOf(row, w, run);
        if (k === null) continue;
        let a = by.get(k);
        if (!a) by.set(k, (a = { rows: new Set(), stretches: 0, freeFrames: 0, log: { steps: 0, landed: 0, hits: 0, damage: 0 }, model: { steps: 0, landed: 0, hits: 0, damage: 0 } }));
        a.rows.add(`${run.log}|${row.operator}`);
        a.stretches++;
        a.freeFrames += w.to - w.from;
        for (const side of ["log", "model"] as const) {
          for (const s of row[side].list) {
            if (s.frame < w.from || s.frame >= w.to) continue;
            a[side].steps++;
            if (s.hits > 0) a[side].landed++;
            a[side].hits += s.hits;
            a[side].damage += s.damage;
          }
        }
      }
    }
  }
  return new Map([...by].map(([k, a]) => [k, { rows: a.rows.size, stretches: a.stretches, freeFrames: a.freeFrames, log: a.log, model: a.model }]));
}

/** A free stretch's length class (seconds): under 2, 2–4, 4–8, 8–16, 16 and over. */
export function stretchLengthClass(w: Pick<FreeStretch, "from" | "to">): string {
  const s = (w.to - w.from) / FPS;
  return s < 2 ? "under 2 s" : s < 4 ? "2–4 s" : s < 8 ? "4–8 s" : s < 16 ? "8–16 s" : "16 s and over";
}
