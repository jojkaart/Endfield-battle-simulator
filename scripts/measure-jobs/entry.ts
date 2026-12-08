// The measure worker's "entry" job (round 46, split from scripts/measure-worker.ts: scripts/measure-jobs/context.ts):
// what the log verdict snapshots record of a fixture (the same computation as tests/logs.test.ts and
// tests/slow/pending.ts: packages/logs snapshotentry.ts where the commit has it), and the describing extras measure's
// lines read (shares, decisions, rolls, holds, the readings read, a development log's view records). Its text is
// checked against scripts/measure-format.ts WORKER_FILES: a change here decides JOB_FORMATS.entry (or nothing, for a
// describing extra: WORKER_EXTRAS).
//
// Usage: a module (scripts/measure-worker.ts; measure.ts reads its types through it); no entry point.

import { codeErrors } from "../code-errors.ts";
import { recordsOf, recordsWanted, type MeasuredRecords } from "../measured-records.ts";
import { kitApplies, orderMeets } from "../order-meets.ts";
import { sha, type JobContext, type MeasureJob } from "./context.ts";

/**
 * One hit's verdict for measure --hits: time (s), operator, event, verdict count (plain, mismatch, ...), logged ÷
 * primary, and the primary reading's modifiers at the landing ("<kit buff or source> <zone> <value>", sorted; absent
 * where the commit's code can't say), so a changed verdict names the buffs that moved at it (rossi-gilberta report
 * point 1: a scratch hitdiff.py did this). Then the replay's landing it is paired with (`<frame> <skill> <hit>`), or
 * `NOLAND <reason>[: <the step that dropped it>]` (the replay view's NOLAND text) where it has none, absent where the
 * commit's code can't say: a changed hit says whether its landing went missing and why, or moved to another logged hit
 * (round 23, the combo-hold report point 1: a reading that only moves what the replay doesn't pin read as a wrong one).
 */
export type HitRow = readonly [t: number, operator: string, event: string, verdict: string, ratio: number | null, modifiers?: readonly string[] | undefined, landing?: string];
/**
 * One 0.512 s unit of the fight's placed hidden holds (BuffReplay.hiddenHolds, `zmdlogs holds`' unit lines): where the
 * placement puts it and its earliest and latest time (ms). measure --hits compares them, so a worse log that moved
 * because the holds were placed again says so in one line (stop-lists report point 4).
 */
export interface HoldUnit {
  readonly mid: number;
  readonly early: number;
  readonly late: number;
  /**
   * The bounds that set its earliest and latest time (holds.ts holdPins: the clocks a unit's move comes from; tags as
   * `zmdlogs holds --verbose` prints them), where the commit's code has them (round 15, low-plain report point 3: a
   * cascade through the placement took three views to trace to the clock that moved it).
   */
  readonly earlyBy?: readonly string[];
  readonly lateBy?: readonly string[];
}
/**
 * One counted landing of the fight's totals (enginecheck.ts fightTotals' TotalPart): operator, `<skill>/<hit>`, frame,
 * its counted damage (rounded) and its logged hit's ms (null: none of its own, a replay-only or recorded landing). With
 * --hits, measure lists per moved log the landings whose counted damage moved most (round 25, the lost-crits report
 * point 1: a totals-only move, c3c7 2.2 → 2.4%, took seven views and two scripts to trace to Si's Inksoul record).
 */
export type PartRow = readonly [operator: string, key: string, frame: number, damage: number, logged: number | null, loggedValue?: number | null, target?: number | null];
/**
 * The describing extras this worker computes (round 42, the backlog-after-round-40 point 2: after the whiff and
 * leave-out shares went in, a measure of kept answers printed neither line, and a printer can't tell "computed, none"
 * from "not computed"): each entry answer records them (MeasureAnswer.extras), so a printer counts the kept answers
 * from an older worker whose field is absent (measure.ts predatesLines) and says "--fresh for it" instead of nothing.
 * A new describing extra adds its name here (no ANSWER_FORMAT bump: tests/answer-cache.test.ts). `whiff`, `leftOut`:
 * Shares' fields (round 40); `partsLogged`: PartRow's logged value and target (round 42, --explain-worse's top parts);
 * `orderMeets`: the decision details `ORDER:meets` and `ORDER:tiered` (round 42: order-meets.ts, --only-decided's reach
 * for an order rule's variant); `bias`: Shares.bias (round 43, the operator bias round: the hold-outs' bias as one
 * aggregate); `gates`: Shares' time gates (round 43, gatesview.ts GateSummary); `records`: a development log's view
 * records (MeasureAnswer.records, round 44: scripts/measured-records.ts); `kindFlags`: ShareKind.flagged (round 53:
 * the hold-outs' stage-fight cast tails by flag, as one aggregate).
 */
export const WORKER_EXTRAS = ["whiff", "leftOut", "partsLogged", "orderMeets", "bias", "gates", "records", "kindFlags"] as const;
export type WorkerExtra = (typeof WORKER_EXTRAS)[number];
/**
 * A fight's placed hidden holds in brief (BuffReplay.hiddenHolds): the least total (ms), its 0.512 s units, the bounds
 * the placement dropped and what they asked (s, summed), and a hash of the units' midpoints (ms, rounded), so two runs
 * tell "the same holds" from "placed elsewhere" without the units themselves.
 */
export interface HoldsSig {
  readonly total: number;
  readonly units: number;
  readonly dropped: number;
  readonly asks: number;
  readonly hash: string;
  /**
   * The dropped bounds whose cycle crossed a still span (PlacedHolds.conflictStills non-empty: the Stagger's flatness,
   * `stagger-holds`, not another clock's bound); absent in an answer kept before round 54 (the backlog-after-round-52
   * point 4), which measure reads as unknown.
   */
  readonly stills?: number;
}
/** A log's per-hit fit: over every logged hit with a primary reading, how many and the mean |logged ÷ primary − 1|. */
export interface PerHit {
  readonly n: number;
  readonly meanAbs: number;
}
/** A replay's undecided draws on the chance stream (MeasureAnswer.rolls): a count and a hash, never the draws. */
export interface Rolls {
  readonly n: number;
  readonly hash: string;
}
/** A fight's TotalsShares (packages/logs enginecheck.ts), as far as measure reads them. */
export interface Shares {
  readonly error: number;
  readonly matched: number;
  readonly replayOnly: number;
  readonly logOnly: number;
  /** The one-sided landings by kind (TotalsShares.kinds, where the commit's code has them): never their operators or keys. */
  readonly kinds?: readonly ShareKind[];
  /**
   * The replay-only rows by the owner's whiff verdict (onesided.ts whiffShares over the totals' one-sided rows, where the
   * commit's code has them; round 40, the backlog-after-round-36 point 3): count and share (% of the logged total) per
   * verdict. measure prints the hold-outs' means only.
   */
  readonly whiff?: Readonly<Record<"landed" | "whiff" | "undecided", { readonly n: number; readonly share: number }>>;
  /**
   * The replay-only landings the totals left out by their damage alone (TotalsComparison.leftOut, totalsLeaveOuts: a
   * reading such as fight-opening `damage`), per reason: landings and share (% of the logged total); absent where none
   * (every fight under the default readings) or the commit's code has none (round 40, the backlog-after-round-36 point 2).
   */
  readonly leftOut?: readonly { readonly reason: string; readonly landings: number; readonly share: number }[];
  /**
   * The fight's operators' signed biases together (the totals' `bias operator <id>` keys, packages/logs bias.ts; round
   * 43): how many operators have one, their sum, the sum of their |bias| and how many lie beyond ±2%, never which
   * operator, so measure prints the hold-outs' bias as one aggregate (biasLines). Absent where the commit's code writes
   * no bias key.
   */
  readonly bias?: { readonly n: number; readonly sum: number; readonly abs: number; readonly beyond: number };
  /**
   * The fight's time gates (packages/logs gatesview.ts GateSummary, where the commit's code has it; round 43, cast
   * lengths and time gates): logged casts with a lock and how many came before the kit allowed, by cast kind; cooldown
   * pairs and early ones; combo presses and those with the window shut. Counts only: measure sums them per group.
   */
  readonly gates?: GateSummary;
}
/** Shares.gates (gatesview.ts GateSummary, as measure reads it). */
export interface GateSummary {
  readonly lock: Readonly<Record<string, { readonly n: number; readonly early: number }>>;
  readonly cooldown: { readonly n: number; readonly early: number };
  readonly windowShut: { readonly n: number; readonly shut: number };
  /** The combo presses with an older icon up and their least explained older icon's class (round 60; absent in a summary kept before). */
  readonly older?: { readonly n: number } & Readonly<Record<string, number>>;
}
/** One kind of one-sided landings' share of a fight's logged total (packages/logs onesided.ts KindShare, as measure reads it). */
export interface ShareKind {
  readonly context: string;
  readonly nature: string;
  readonly skill: string;
  readonly replay: number;
  readonly log: number;
  /** Of them with each flag (packages/logs onesided.ts KindShare.flagged: `end`, `away`, `kill`, `stop`, `cut`, `next cast`), % of the logged total. */
  readonly flagged?: Readonly<Record<string, number>>;
}
export interface EntryAnswer {
  readonly key: string;
  readonly entry: Record<string, Record<string, number | null>>;
  readonly perHit?: PerHit;
  readonly hits?: readonly HitRow[];
  /** With hits: the placed hidden holds' units (absent where the commit's replay places none). */
  readonly holds?: readonly HoldUnit[];
  /** With hits: the totals' counted landings (absent where the commit's code has no TotalPart). */
  readonly parts?: readonly PartRow[];
  /** The log lists effects but none with `since` and `source` (imported before 2026-11-16): a change resting on the lanes can't move it. */
  readonly untimed?: boolean;
  /** The totals' error by where it lives (TotalsShares; where the commit's code has snapshotEntry's `shares`): measure's aggregates, hold-outs only in them. */
  readonly shares?: Shares;
  /**
   * The replay's decision lines counted by kind (packages/logs decisionsview.ts replayDecisions: SKIP, TAILCUT,
   * JUMPDROP, …; where the commit's code has them): a hold-out's only trace of which replay rule acted there, as
   * net changes summed over the moved hold-outs (round 18, the placement-cases report point 2). Kinds and counts only.
   */
  readonly decisions?: Readonly<Record<string, number>>;
  /**
   * The replay's decision lines with a sub-kind (DecisionLine.detail: TAILKEPT's guard, MISSED's, COOLDOWN's skill
   * kind) counted by `<KIND>:<detail>` (round 34, the round-36-error-kinds report point 1): measure's
   * `--only-decided` measures a variant only on the logs whose plain run has such a line. Never printed per log.
   */
  readonly decisionDetails?: Readonly<Record<string, number>>;
  /**
   * The replay's draws on the chance stream the log doesn't decide (BuffReplay.rolls without `logged`; where the
   * commit's code records them): how many, and a hash of their sequence (frame, owner, trigger, kind, outcome), so
   * measure can say a change re-dealt them (round 26, the Purrchena report point 1) without a roll on the record.
   */
  readonly rolls?: Rolls;
  /**
   * The replay's cast errors that are code errors (scripts/code-errors.ts: a ReferenceError, a TypeError), absent
   * where none: a split part that threw is "not measured alone", not a −100% (round 21). Identifiers only.
   */
  readonly threw?: readonly string[];
  /**
   * The placed hidden holds in brief (absent where the commit's replay places none): measure's per-variant line of
   * the logs whose holds moved (round 29, the own-buff holds report point 1: a reading that shortened Rossi's buffs
   * moved other operators' hits in 00ae, c703 and 9555 through the holds, and no measure line said so).
   */
  readonly holdsSig?: HoldsSig;
  /**
   * The assumptions the log's run read (engine traceReadings: readingOf, engineReading; absent where the commit's
   * engine has no tracer): a variant whose readings none of these is runs the very same replay and check, so measure
   * takes the plain tree's entry for it (round 30, the round-31 Arcane report point 2: a reading's variant replayed
   * every log behind every worktree's runs, where window-reaction moved 3–5 of 106). Ids only, never printed per log.
   */
  readonly read?: readonly string[];
  /** The describing extras its worker computed (WORKER_EXTRAS; absent: a worker before round 42). Names only. */
  readonly extras?: readonly WorkerExtra[];
  /**
   * A development log's per-fight view records (scripts/measured-records.ts recordsOf: resources, gates, bias; round
   * 44, the round-43-bias report point 2, round-43-resources point 3, round-43-time-gates point 3), which `zmdlogs
   * resources`, `zmdlogs gates` and the bias probe read from the answer cache instead of replaying the fight. Never
   * computed for a hold-out (wantsRecords); measure itself reads none of it.
   */
  readonly records?: MeasuredRecords;
  readonly seconds: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/**
 * The modules a fight's totals are computed with (round 62, the backlog-after-round-60 point 2): the entry's own tree's,
 * or a totals job's variant tree's (scripts/measure-jobs/totals.ts): its @efsim/logs (entryOfCheck, engineReport,
 * whiffShares, totalsLeaveOuts, operatorBias), its @efsim/engine (traceReadings) and its own game data (its
 * fixtureData knows only the GameData its own @efsim/data made: snapshotentry.ts entryOfCheck).
 */
export interface TotalsSide {
  readonly logs: any;
  readonly engine: any;
  readonly data: any;
}

/**
 * A fight's check made once for several answers (entryJobs' `check`): composeCheck's, traced as an answer's (a
 * development log's combo windows), with the readings it read and whether the answer keeps view records.
 */
export interface SharedCheck {
  readonly check: { readonly data: unknown; readonly replay: unknown; readonly byHit: unknown; readonly verdicts: unknown };
  readonly read: ReadonlySet<string>;
  readonly trace: readonly string[] | undefined;
  readonly keep: boolean;
}

/** The entry job on one checkout's code (`ctx`): its answer to a fixture, the time aside. */
export function entryJobs(ctx: JobContext): {
  answer(fx: any, job: MeasureJob): Omit<EntryAnswer, "seconds">;
  /** The fight's check under the run's readings, for answerOfCheck (a totals job: one replay for every variant). */
  check(fx: any, job: MeasureJob): SharedCheck;
  /**
   * The answer `answer` gives, from a check made once (`check`) and with the totals computed by `side`'s modules (a
   * variant tree's: entryOfCheck on this tree's check); everything else (the decisions, rolls, holds, gates, the view
   * records but their bias) is this tree's, which a totals-only variant can't change (scripts/measure-totals.ts).
   */
  answerOfCheck(fx: any, job: MeasureJob, shared: SharedCheck, side: TotalsSide): Omit<EntryAnswer, "seconds">;
} {
  const { tree, logs, engine, data, under } = ctx;
  /** The replay's decision lines by kind (MeasureAnswer.decisions), or undefined where the commit's code lacks them. */
  function decisionsOf(fx: any, replay: any): { decisions: Record<string, number>; details: Record<string, number> } | undefined {
    if (typeof logs.replayDecisions !== "function" || !replay?.replay) return undefined;
    const decisions: Record<string, number> = {};
    const details: Record<string, number> = {};
    for (const d of logs.replayDecisions(data, replay.replay, fx) as { kind: string; detail?: string }[]) {
      decisions[d.kind] = (decisions[d.kind] ?? 0) + 1;
      if (d.detail !== undefined) details[`${d.kind}:${d.detail}`] = (details[`${d.kind}:${d.detail}`] ?? 0) + 1;
    }
    // Not a decision line: the frames an order rule inside a frame can act at (order-meets.ts), a detail only, so
    // --only-decided ORDER:meets measures an order rule's variant on those logs (never in `decisions`' kinds).
    const { meets, tiered } = orderMeetsOf(fx, replay.replay);
    if (meets) details["ORDER:meets"] = meets;
    if (tiered) details["ORDER:tiered"] = tiered;
    return { decisions, details };
  }

  /** The replay's frames where two operators' acting landings meet unordered by the log (order-meets.ts), none where the commit's code lacks a part. */
  function orderMeetsOf(fx: any, r: any): { meets: number; tiered: number } {
    if (typeof engine.effectiveKit !== "function" || typeof logs.batchOrder !== "function" || !Array.isArray(r?.hits) || !Array.isArray(r?.reactions)) return { meets: 0, tiered: 0 };
    const applies = new Map<string, Map<string, string[]>>((fx.team as any[]).map((b) => [b.operator, kitApplies(engine.effectiveKit(data, b))]));
    const bars = logs.batchOrder(fx.hits) as { has(h: unknown): boolean };
    const recorded = new Set((r.reactions as { frame: number; operator: string }[]).map((e) => `${e.frame}|${e.operator}`));
    return orderMeets(r.hits, {
      applies: (h) => applies.get(h.operator)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(h.operator)?.get(h.hitId) ?? [],
      recorded: (frame, op) => recorded.has(`${frame}|${op}`),
      loggedMs: (ref) => fx.hits[ref]?.t,
      barOrdered: (ref) => bars.has(fx.hits[ref]),
    });
  }

  /** The replay's undecided rolls (MeasureAnswer.rolls), or undefined where the commit's code doesn't record them. */
  function rollsOf(replay: any): Rolls | undefined {
    const rolls = replay?.replay?.rolls as { frame: number; owner: string; trigger: string; kind: string; outcome: number; logged?: true }[] | undefined;
    if (!Array.isArray(rolls)) return undefined;
    const open = rolls.filter((r) => !r.logged).map((r) => [r.frame, r.owner, r.trigger, r.kind, r.outcome]);
    return { n: open.length, hash: sha(open) };
  }

  let splitHoldout: ReadonlySet<string> | null | undefined;
  /**
   * Whether a job's answer gets the per-fight view records (MeasureAnswer.records): a development log's only
   * (measured-records.ts recordsWanted, by the tree's split: logs.ts readLogSplit, where the commit has it).
   */
  function wantsRecords(key: string): boolean {
    if (splitHoldout === undefined) {
      try {
        splitHoldout = typeof logs.readLogSplit === "function" ? (logs.readLogSplit(tree).holdout as ReadonlySet<string>) : null;
      } catch {
        splitHoldout = null; // no split to tell by: no records
      }
    }
    return recordsWanted(key, splitHoldout);
  }

  /** The check an entry was computed from (entryOf's), for the view records computed after it (recordsOf). */
  type CheckOf = { readonly replay: unknown; readonly byHit: unknown; readonly verdicts: unknown };

  function entryOf(fx: any, withHits = false, keepCheck?: (c: CheckOf) => void, trace?: readonly string[], ownOf?: () => any, side: TotalsSide = ctx): { entry: Record<string, Record<string, number | null>>; perHit: PerHit; hits?: HitRow[]; holds?: HoldUnit[]; parts?: PartRow[]; shares?: Shares; decisions?: Record<string, number>; decisionDetails?: Record<string, number>; rolls?: Rolls; holdsSig?: HoldsSig } {
    // The snapshots' own computation (packages/logs/src/snapshotentry.ts) where the commit has it; before it, its five
    // calls. `trace` only records (the combo windows of a development log's records, round 46). `ownOf`: the entry
    // from a check made once (answerOfCheck: side's entryOfCheck), `side` the modules computing the totals' parts.
    const own = ownOf ? ownOf() : typeof logs.snapshotEntry === "function" ? logs.snapshotEntry(data, fx, trace ? { ...(under ?? {}), trace } : (under ?? {})) : undefined;
    const replay = own?.replay ?? (under ? logs.logBuffReplay(data, fx, logs.placeHits(data, fx), under) : logs.logBuffReplay(data, fx));
    const byHit = own?.byHit ?? logs.engineHits(data, fx, replay);
    const verdicts = own?.verdicts ?? logs.checkLog(data, fx, { replay, engineHits: byHit });
    const counts = own?.counts ?? logs.verdictCounts(fx, verdicts);
    const totals = own?.totals ?? side.logs.engineReport(side.data, fx, replay, byHit, verdicts).errors;
    // Not in the snapshots: what measure's "mixed" lines add (did the hits get closer while a signed total drifted?).
    const errors = (fx.hits as any[]).flatMap((h) => {
      const p = byHit.get(h)?.primary;
      return typeof p === "number" && p > 0 ? [Math.abs(h.value / p - 1)] : [];
    });
    const perHit = { n: errors.length, meanAbs: errors.length ? errors.reduce((s, x) => s + x, 0) / errors.length : 0 };
    const shares = ((x) => (x ? { ...x, ...gatesOf(fx, replay) } : x))(sharesOf(fx, own, replay, byHit, verdicts, side));
    const decided = decisionsOf(fx, replay);
    const threw = codeErrors(((replay?.replay?.failed ?? []) as { error?: unknown }[]).map((f) => String(f.error ?? "")));
    const rolls = rollsOf(replay);
    const holdsSig = holdsSigOf(replay.replay?.hiddenHolds);
    keepCheck?.({ replay, byHit, verdicts });
    const extra = { ...(shares ? { shares } : {}), ...(decided ? { decisions: decided.decisions, decisionDetails: decided.details } : {}), ...(rolls ? { rolls } : {}), ...(threw.length ? { threw } : {}), ...(holdsSig ? { holdsSig } : {}) };
    if (!withHits) return { entry: { ...counts, totals }, perHit, ...extra };
    // The primary reading's modifiers at each landing, where the commit's code has the calls (round 3 on).
    const modsOf = modifiersAt(fx, replay);
    const landingOf = landingsAt(fx, replay);
    // The verdicts are in fx.hits' order (checkLog maps over them).
    const hits = (verdicts as any[]).map((v): HitRow => {
      const p = byHit.get(v.hit)?.primary;
      const mods = modsOf(v.hit);
      const landing = landingOf(v.hit);
      const [t, op, event, verdict, ratio] = [v.hit.t, v.hit.operator, v.hit.event, v.kind === "match" ? v.class : v.kind, typeof p === "number" && p > 0 ? v.hit.value / p : null];
      if (landing !== null) return [t, op, event, verdict, ratio, mods ?? undefined, landing];
      return mods ? [t, op, event, verdict, ratio, mods] : [t, op, event, verdict, ratio];
    });
    const holds = holdUnits(replay.replay?.hiddenHolds);
    const parts = partRows(fx, replay, byHit, verdicts, side);
    return { entry: { ...counts, totals }, perHit, hits, ...(holds ? { holds } : {}), ...(parts ? { parts } : {}), ...extra };
  }

  /** The totals' counted landings (PartRow), or undefined where the commit's code has no engineReport totals parts. */
  function partRows(fx: any, replay: any, byHit: any, verdicts: any, side: TotalsSide): PartRow[] | undefined {
    try {
      const t = side.logs.engineReport(side.data, fx, replay, byHit, verdicts).totals;
      if (!Array.isArray(t?.parts)) return undefined;
      return (t.parts as any[]).map((p): PartRow => [String(p.operator), `${p.skillId}/${p.hitId}`, Number(p.frame), Math.round(Number(p.damage)), p.logged ? Number(p.logged.t) : null, p.logged ? Number(p.logged.value) : null, typeof p.target === "number" ? p.target : null]);
    } catch {
      return undefined;
    }
  }

  /** The totals' `bias operator <id>` keys together (Shares.bias), or undefined where the commit's code writes none. */
  function biasOf(totals: any): Shares["bias"] | undefined {
    const xs = Object.entries((totals ?? {}) as Record<string, unknown>).flatMap(([k, v]) => (k.startsWith("bias operator ") && typeof v === "number" ? [v] : []));
    if (!xs.length) return undefined;
    return { n: xs.length, sum: xs.reduce((a, x) => a + x, 0), abs: xs.reduce((a, x) => a + Math.abs(x), 0), beyond: xs.filter((x) => Math.abs(x) > 2).length };
  }

  /** The placed holds in brief (HoldsSig), or undefined where the commit's replay places none. */
  function holdsSigOf(h: any): HoldsSig | undefined {
    if (!h || !Array.isArray(h.times) || !h.times.length || typeof h.total !== "number") return undefined;
    const mids: number[] = [];
    for (let m = 256; m < h.total; m += 512) {
      const P = h.mid as number[];
      const i = P.findIndex((x) => x >= m - 1e-6);
      if (i <= 0) mids.push(Math.round(h.times[0] as number));
      else {
        const [t0, t1, p0, p1] = [h.times[i - 1] as number, h.times[i] as number, P[i - 1] as number, P[i] as number];
        mids.push(Math.round(p1 === p0 ? t1 : t0 + ((m - p0) / (p1 - p0)) * (t1 - t0)));
      }
    }
    const dropped = Array.isArray(h.dropped) ? (h.dropped as { ex?: number }[]) : [];
    const stills = Array.isArray(h.conflictStills) ? (h.conflictStills as unknown[]).filter((c) => Array.isArray(c) && c.length > 0).length : undefined;
    return { total: Math.round(h.total), units: mids.length, dropped: dropped.length, asks: Math.round(dropped.reduce((s, b) => s + (typeof b.ex === "number" ? b.ex : 0), 0) * 100) / 100, hash: sha(mids).slice(0, 12), ...(stills !== undefined ? { stills } : {}) };
  }

  /** The placed holds' units (views.ts holdsView's unit lines: the clocks' earliest, latest and midpoint at each 0.512 s of hold). */
  function holdUnits(h: any): HoldUnit[] | undefined {
    if (!h || !Array.isArray(h.times) || !h.times.length) return undefined;
    const reaches = (P: readonly number[], m: number) => {
      const i = P.findIndex((x) => x >= m - 1e-6);
      if (i <= 0) return h.times[0] as number;
      const [t0, t1, p0, p1] = [h.times[i - 1], h.times[i], P[i - 1] as number, P[i] as number];
      return p1 === p0 ? t1 : t0 + ((m - p0) / (p1 - p0)) * (t1 - t0);
    };
    // The bounds pinning each unit, as holdsView's --verbose (the node before the one the earliest reaches it at; the one the latest does).
    const pins = (node: number, side: "early" | "late"): string[] | undefined => {
      if (typeof logs.holdPins !== "function" || node < 0 || !Array.isArray(h.earlyFrom)) return undefined;
      const p = logs.holdPins(h, node, side);
      return [...(p.total ? ["the least total"] : []), ...p.bounds.map((b: any) => String(b.tag))];
    };
    const out: HoldUnit[] = [];
    for (let m = 256; m < h.total; m += 512) {
      const [i, j] = [(h.early as number[]).findIndex((x) => x >= m - 1e-6), (h.late as number[]).findIndex((x) => x >= m - 1e-6)];
      const [earlyBy, lateBy] = [pins(i - 1, "early"), pins(j, "late")];
      out.push({ mid: reaches(h.mid, m), early: reaches(h.early, m), late: reaches(h.late, m), ...(earlyBy ? { earlyBy } : {}), ...(lateBy ? { lateBy } : {}) });
    }
    return out;
  }

  /**
   * A fight's Shares: snapshotEntry's where the commit has them, else from its engine report's parts (fightTotals'
   * TotalPart, 2026-11-23 on; the same sums as enginecheck.ts totalsShares), so a --base before them has a side too.
   */
  function sharesOf(fx: any, own: any, replay: any, byHit: any, verdicts: any, side: TotalsSide): Shares | undefined {
    const pick = (x: any): Shares => ({
      error: x.error, matched: x.matched, replayOnly: x.replayOnly, logOnly: x.logOnly,
      ...(Array.isArray(x.kinds) ? { kinds: (x.kinds as any[]).map((k): ShareKind => ({ context: k.context, nature: k.nature, skill: k.skill, replay: k.replay, log: k.log, ...(k.flagged && Object.keys(k.flagged).length ? { flagged: k.flagged } : {}) })) } : {}),
    });
    if (own?.shares) {
      const whiff = typeof side.logs.whiffShares === "function" && Array.isArray(own.oneSided) ? side.logs.whiffShares(own.oneSided, own.shares.logged) : undefined;
      const leftOut = leftOutOf(fx, own, replay, byHit, verdicts, side);
      const bias = biasOf(own.totals);
      return { ...pick(own.shares), ...(whiff ? { whiff: { landed: { ...whiff.landed }, whiff: { ...whiff.whiff }, undecided: { ...whiff.undecided } } } : {}), ...(leftOut?.length ? { leftOut } : {}), ...(bias ? { bias } : {}) };
    }
    const t = side.logs.engineReport(side.data, fx, replay, byHit, verdicts).totals;
    if (!t?.parts) return undefined;
    const L = t.logged.damage as number;
    let matched = 0;
    let replayOnly = 0;
    const counted = new Set<any>();
    for (const p of t.parts as any[]) {
      if (p.logged) {
        matched += p.damage - (counted.has(p.logged) ? 0 : p.logged.value);
        counted.add(p.logged);
      } else replayOnly += p.damage;
    }
    const logOnly = -(fx.hits as any[]).filter((h) => !counted.has(h)).reduce((a, h) => a + h.value, 0);
    const pct = (x: number) => (L === 0 ? 0 : (100 * x) / L);
    return pick({ error: pct(t.simulated.damage - L), matched: pct(matched), replayOnly: pct(replayOnly), logOnly: pct(logOnly) });
  }

  /**
   * The fight's time gates in brief (Shares.gates: packages/logs gatesview.ts gateSummary over the replay's logged casts;
   * round 43), or nothing where the commit's code has no gateRows or it throws.
   */
  function gatesOf(fx: any, replay: any): { gates?: GateSummary } {
    if (typeof logs.gateRows !== "function" || typeof logs.gateSummary !== "function" || !replay?.replay) return {};
    try {
      return { gates: logs.gateSummary(logs.gateRows(data, "", fx, { replay: replay.replay, ...(under?.assume ? { assume: under.assume } : {}) }).rows) };
    } catch {
      return {};
    }
  }

  /**
   * The totals' damage-only leave-outs (Shares.leftOut): the snapshot entry's own (SnapshotEntry.leftOut, round 50, the
   * round-49-missed-hits report point 2), else, at a commit before it, read from a second engine report only where the
   * readings make any (totalsLeaveOuts); undefined where the commit's code has none.
   */
  function leftOutOf(fx: any, own: any, replay: any, byHit: any, verdicts: any, side: TotalsSide): Shares["leftOut"] {
    const L = own.shares.logged as number;
    const asShares = (xs: { reason: string; landings: number; damage: number }[]) => xs.map((x) => ({ reason: x.reason, landings: x.landings, share: L ? (100 * x.damage) / L : 0 }));
    if (Array.isArray(own.leftOut)) return asShares(own.leftOut);
    if (typeof side.logs.totalsLeaveOuts !== "function" || !side.logs.totalsLeaveOuts(fx, under?.assume).length) return undefined;
    const t = side.logs.engineReport(side.data, fx, replay, byHit, verdicts).totals;
    return asShares(t?.leftOut ?? []);
  }

  /** A hit's primary reading's modifiers (HitRow), or null where the tree's code lacks the calls or the hit has no landing. */
  function modifiersAt(fx: any, replay: any): (hit: any) => string[] | null {
    if (typeof logs.engineCheck !== "function" || typeof logs.readingBasis !== "function" || typeof logs.hitPlace !== "function") return () => null;
    const placement = logs.placeHits(data, fx);
    const c = logs.engineCheck(data, fx, replay.replay);
    return (hit) => {
      try {
        const basis = logs.readingBasis(c, hit, logs.hitPlace(data, fx, placement, replay, hit));
        if (!basis || "unknown" in basis.landing) return null;
        return ((basis.primary.options.modifiers ?? []) as any[]).map((m) => `${m.kitBuff ? `${m.kitBuff.owner}:${m.kitBuff.id}` : m.source} ${m.zone} ${Number(m.value.toFixed(4))}`).sort();
      } catch {
        return null;
      }
    };
  }

  /**
   * Each logged hit's landing in the replay as HitRow's seventh part (`<frame> <skill> <hit>`, or `NOLAND <reason>[: <the
   * dropping step>]`), or null where the commit's code lacks the calls (decisionsview.ts landingsOf, droppedLanding).
   */
  function landingsAt(fx: any, replay: any): (hit: any) => string | null {
    const r = replay?.replay;
    if (typeof logs.landingsOf !== "function" || !r || typeof r.droppedLanding !== "function") return () => null;
    const { byLanding, missing } = logs.landingsOf(r, fx) as { byLanding: Map<any, any>; missing: Map<any, string> };
    const of = new Map<any, string>();
    for (const [l, h] of byLanding) of.set(h, `${l.frame} ${l.skillId} ${l.hitId}`);
    return (hit) => {
      const at = of.get(hit);
      if (at !== undefined) return at;
      const why = missing.get(hit);
      if (why === undefined) return null;
      const drop = r.droppedLanding(hit) as string | null;
      return `NOLAND ${why}${drop ? `: ${drop}` : ""}`;
    };
  }

  /** Whether a log lists effects but none with `since` and `source` (MeasureAnswer `untimed`). */
  function untimed(fx: any): boolean {
    const effects = (fx.hits as any[]).flatMap((h) => [...(h.effects ?? []), ...(h.boundaryEffects ?? [])]);
    return effects.length > 0 && !effects.some((e) => e.since !== undefined && e.source !== undefined);
  }

  return {
    answer(fx, job) {
      // Every assumption the run reads (MeasureAnswer.read), where the commit's engine traces them.
      const read = new Set<string>();
      let check: CheckOf | undefined;
      const keep = wantsRecords(job.key) ? (c: CheckOf) => void (check = c) : undefined;
      // A development log's check traces its team's combo windows where the tree's gates view reads them from it
      // (gatesview.ts gateWindowTrace, round 46, the round-44-tools report point 2: tracing only records, about free).
      const trace = keep && typeof logs.gateWindowTrace === "function" ? (logs.gateWindowTrace(fx) as string[]) : undefined;
      const entry = typeof engine.traceReadings === "function" ? engine.traceReadings((r: { id: string }) => read.add(r.id), () => entryOf(fx, job.hits === true, keep, trace)) : entryOf(fx, job.hits === true, keep, trace);
      // A development log's view records from that very check (scripts/measured-records.ts), after the traced run, so
      // what they read stays out of `read`; never a hold-out's (wantsRecords).
      const records: MeasuredRecords | undefined = check ? recordsOf({ logs, engine }, data, fx, check, under?.assume, { traced: trace !== undefined }) : undefined;
      return { key: job.key, ...entry, ...(untimed(fx) ? { untimed: true } : {}), ...(typeof engine.traceReadings === "function" ? { read: [...read].sort() } : {}), extras: WORKER_EXTRAS, ...(records ? { records } : {}) };
    },
    check(fx, job) {
      if (typeof logs.composeCheck !== "function") throw new Error(`${tree}: this commit's @efsim/logs has no composeCheck (a totals job needs packages/logs snapshotentry.ts, round 58 on)`);
      // As `answer` does: the readings read (MeasureAnswer.read) and a development log's traced combo windows.
      const read = new Set<string>();
      const keep = wantsRecords(job.key);
      const trace = keep && typeof logs.gateWindowTrace === "function" ? (logs.gateWindowTrace(fx) as string[]) : undefined;
      const run = () => logs.composeCheck(data, fx, trace ? { ...(under ?? {}), trace } : (under ?? {}));
      const check = typeof engine.traceReadings === "function" ? engine.traceReadings((r: { id: string }) => read.add(r.id), run) : run();
      return { check, read, trace, keep };
    },
    answerOfCheck(fx, job, shared, side) {
      // The readings this tree's modules and the side's read, beside the check's: `answer`'s set when side is this tree.
      const read = new Set(shared.read);
      const traced = <T,>(eng: any, f: () => T): T => (typeof eng.traceReadings === "function" ? eng.traceReadings((r: { id: string }) => read.add(r.id), f) : f());
      let check: CheckOf | undefined;
      const keep = shared.keep ? (c: CheckOf) => void (check = c) : undefined;
      const run = () => entryOf(fx, job.hits === true, keep, shared.trace, () => side.logs.entryOfCheck(side.data, fx, shared.check), side);
      const entry = side.engine === engine ? traced(engine, run) : traced(engine, () => traced(side.engine, run));
      // The view records from this tree's modules, their bias (the totals' parts) from the side's.
      const records: MeasuredRecords | undefined = check ? recordsOf({ logs, engine }, data, fx, check, under?.assume, { traced: shared.trace !== undefined, ...(side.logs !== logs ? { bias: side } : {}) }) : undefined;
      return { key: job.key, ...entry, ...(untimed(fx) ? { untimed: true } : {}), ...(typeof engine.traceReadings === "function" ? { read: [...read].sort() } : {}), extras: WORKER_EXTRAS, ...(records ? { records } : {}) };
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
