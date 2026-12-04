// A worker thread of scripts/measure.ts: loads one checkout's code (the working tree's, or an at-commit worktree's:
// `workerData.tree`) and its game data once, then answers each fixture it's sent with what the log verdict snapshots
// record of it (the same computation as tests/logs.test.ts and tests/slow/pending.ts), or with a signature of its
// placed casts (for --changed placement).
//
// The tree's packages are imported by path, so a commit from before this script existed can be measured too (any
// commit with packages/logs, 2026-11-16 on).

import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort, workerData } from "node:worker_threads";
import { codeErrors } from "./code-errors.ts";
import { recordsOf, recordsWanted, type MeasuredRecords } from "./measured-records.ts";
import { kitApplies, orderMeets } from "./order-meets.ts";

export interface MeasureJob {
  readonly key: string;
  /** A snapshot entry, a placement signature, or the negative control (a verified log scaled ×0.97 and ×1.03: tests/slow/negative-control.test.ts). */
  readonly what: "entry" | "placement" | "negative" | "identity" | "data" | "data-parts";
  /** With the negative control: the factors to scale by. */
  readonly factors?: readonly number[];
  /** With an entry: each hit's verdict too (measure --hits); with a placement: its casts (--changed placement). Never asked for a hold-out. */
  readonly hits?: boolean;
  /**
   * Where to read the fixture (an absolute fixtures/ directory) when not the code tree's own: a log new since the
   * reference (or --base) commit is read from the measured tree, so the older code measures the same file.
   */
  readonly fixtures?: string;
}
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
 * records (MeasureAnswer.records, round 44: scripts/measured-records.ts).
 */
export const WORKER_EXTRAS = ["whiff", "leftOut", "partsLogged", "orderMeets", "bias", "gates", "records"] as const;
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
}
/** A log's per-hit fit: over every logged hit with a primary reading, how many and the mean |logged ÷ primary − 1|. */
export interface PerHit {
  readonly n: number;
  readonly meanAbs: number;
}
export type MeasureAnswer =
  | {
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
  | { readonly key: string; readonly placement: string; readonly casts?: readonly string[]; readonly seconds: number }
  | { readonly key: string; readonly negative: readonly NegativeCount[]; readonly seconds: number }
  /** scripts/identity.ts: a hash per part of the log's replay record and placement (or of the compiled data: key "data"). */
  | { readonly key: string; readonly identity: Readonly<Record<string, string>>; readonly seconds: number }
  | { readonly key: string; readonly error: string };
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
}
/** One kind of one-sided landings' share of a fight's logged total (packages/logs onesided.ts KindShare, as measure reads it). */
export interface ShareKind {
  readonly context: string;
  readonly nature: string;
  readonly skill: string;
  readonly replay: number;
  readonly log: number;
}
/** The negative control's count for one factor: chance matches among the judged hits (the test's own counting). */
export interface NegativeCount {
  readonly factor: number;
  readonly matches: number;
  readonly judged: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
const { tree, assume } = workerData as { tree: string; assume?: Record<string, string> };
// The tree's packages import each other through its node_modules/@efsim links: one missing or pointing elsewhere
// reads another checkout's code (round 31, the round-32-control-end report point 2: a variant run was suspected of
// reading the live tree; this makes that impossible to happen silently).
for (const p of ["engine", "data", "logs"]) {
  if (!existsSync(join(tree, "packages", p))) continue;
  const link = join(tree, "node_modules", "@efsim", p);
  const to = existsSync(link) ? realpathSync(link) : null;
  if (to !== realpathSync(join(tree, "packages", p))) throw new Error(`${tree}: @efsim/${p} ${to ? `resolves to ${to}, another checkout's code` : "isn't linked, so it resolves to a parent checkout's code"}: run node scripts/setup-worktree.ts there (scripts/at-commit.ts does)`);
}
const logs: any = await import(pathToFileURL(join(tree, "packages/logs/src/index.ts")).href);
const dataPkg: any = await import(pathToFileURL(join(tree, "packages/data/src/index.ts")).href);
const data = dataPkg.loadGameData();
const under = assume && Object.keys(assume).length ? { assume } : undefined;
const engine: any = await import(pathToFileURL(join(tree, "packages/engine/src/index.ts")).href);
if (under) {
  // Older commits' replays take no readings: refuse rather than measure the defaults under another name.
  if (typeof engine.allAssumptions !== "function") throw new Error("--assume: this commit's engine has no assumption registry (packages/engine/src/assumptions.ts)");
  const known = engine.allAssumptions(data) as { id: string; readings: Record<string, string> }[];
  for (const [id, r] of Object.entries(under.assume)) if (!known.some((a) => a.id === id && r in a.readings)) throw new Error(`--assume ${id}=${r}: no such reading (${known.map((a) => a.id).join(", ")})`);
}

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

function entryOf(fx: any, withHits = false, keepCheck?: (c: CheckOf) => void): { entry: Record<string, Record<string, number | null>>; perHit: PerHit; hits?: HitRow[]; holds?: HoldUnit[]; parts?: PartRow[]; shares?: Shares; decisions?: Record<string, number>; decisionDetails?: Record<string, number>; rolls?: Rolls; holdsSig?: HoldsSig } {
  // The snapshots' own computation (packages/logs/src/snapshotentry.ts) where the commit has it; before it, its five calls.
  const own = typeof logs.snapshotEntry === "function" ? logs.snapshotEntry(data, fx, under ?? {}) : undefined;
  const replay = own?.replay ?? (under ? logs.logBuffReplay(data, fx, logs.placeHits(data, fx), under) : logs.logBuffReplay(data, fx));
  const byHit = own?.byHit ?? logs.engineHits(data, fx, replay);
  const verdicts = own?.verdicts ?? logs.checkLog(data, fx, { replay, engineHits: byHit });
  const counts = own?.counts ?? logs.verdictCounts(fx, verdicts);
  const totals = own?.totals ?? logs.engineReport(data, fx, replay, byHit, verdicts).errors;
  // Not in the snapshots: what measure's "mixed" lines add (did the hits get closer while a signed total drifted?).
  const errors = (fx.hits as any[]).flatMap((h) => {
    const p = byHit.get(h)?.primary;
    return typeof p === "number" && p > 0 ? [Math.abs(h.value / p - 1)] : [];
  });
  const perHit = { n: errors.length, meanAbs: errors.length ? errors.reduce((s, x) => s + x, 0) / errors.length : 0 };
  const shares = ((x) => (x ? { ...x, ...gatesOf(fx, replay) } : x))(sharesOf(fx, own, replay, byHit, verdicts));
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
  const parts = partRows(fx, replay, byHit, verdicts);
  return { entry: { ...counts, totals }, perHit, hits, ...(holds ? { holds } : {}), ...(parts ? { parts } : {}), ...extra };
}

/** The totals' counted landings (PartRow), or undefined where the commit's code has no engineReport totals parts. */
function partRows(fx: any, replay: any, byHit: any, verdicts: any): PartRow[] | undefined {
  try {
    const t = logs.engineReport(data, fx, replay, byHit, verdicts).totals;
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
  return { total: Math.round(h.total), units: mids.length, dropped: dropped.length, asks: Math.round(dropped.reduce((s, b) => s + (typeof b.ex === "number" ? b.ex : 0), 0) * 100) / 100, hash: sha(mids).slice(0, 12) };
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
function sharesOf(fx: any, own: any, replay: any, byHit: any, verdicts: any): Shares | undefined {
  const pick = (x: any): Shares => ({
    error: x.error, matched: x.matched, replayOnly: x.replayOnly, logOnly: x.logOnly,
    ...(Array.isArray(x.kinds) ? { kinds: (x.kinds as any[]).map((k): ShareKind => ({ context: k.context, nature: k.nature, skill: k.skill, replay: k.replay, log: k.log })) } : {}),
  });
  if (own?.shares) {
    const whiff = typeof logs.whiffShares === "function" && Array.isArray(own.oneSided) ? logs.whiffShares(own.oneSided, own.shares.logged) : undefined;
    const leftOut = leftOutOf(fx, own, replay, byHit, verdicts);
    const bias = biasOf(own.totals);
    return { ...pick(own.shares), ...(whiff ? { whiff: { landed: { ...whiff.landed }, whiff: { ...whiff.whiff }, undecided: { ...whiff.undecided } } } : {}), ...(leftOut?.length ? { leftOut } : {}), ...(bias ? { bias } : {}) };
  }
  const t = logs.engineReport(data, fx, replay, byHit, verdicts).totals;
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
 * The totals' damage-only leave-outs (Shares.leftOut), read from the engine report only where the readings make any
 * (totalsLeaveOuts: none under the default readings, so no run pays for a second report); undefined where the commit's
 * code has none.
 */
function leftOutOf(fx: any, own: any, replay: any, byHit: any, verdicts: any): Shares["leftOut"] {
  if (typeof logs.totalsLeaveOuts !== "function" || !logs.totalsLeaveOuts(fx, under?.assume).length) return undefined;
  const t = logs.engineReport(data, fx, replay, byHit, verdicts).totals;
  const L = own.shares.logged as number;
  return ((t?.leftOut ?? []) as { reason: string; landings: number; damage: number }[]).map((x) => ({ reason: x.reason, landings: x.landings, share: L ? (100 * x.damage) / L : 0 }));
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

function placementOf(fx: any, withCasts = false): { placement: string; casts?: string[] } {
  const p = logs.placeHits(data, fx);
  const casts = logs.distinctCasts(p).map((c: any) => [c.operator, c.skillId, c.start]);
  const hits = fx.hits.map((h: any) => {
    const x = p.hits.get(h);
    return x ? [x.cast.start, x.cast.skillId, x.index, x.frame ?? null] : null;
  });
  const placement = createHash("sha1").update(JSON.stringify([casts, hits])).digest("hex");
  // A cast as measure prints a moved one: start (s), operator, skill.
  return withCasts ? { placement, casts: casts.map(([op, skill, start]: [string, string, number]) => `${(start / 1000).toFixed(2)} s ${op} ${skill}`) } : { placement };
}
/**
 * The negative control on one log (tests/slow/negative-control.test.ts, the same counting): every logged value scaled
 * by each factor, the matches that are left (a recording buff's burst aside), out of the judged hits.
 */
function negativeOf(fx: any, factors: readonly number[]): NegativeCount[] {
  return factors.map((k) => {
    const scaled = { ...fx, hits: fx.hits.map((h: any) => ({ ...h, value: Math.round(h.value * k), ...(h.uncapped !== undefined ? { uncapped: Math.round(h.uncapped * k) } : {}) })) };
    // Under the run's readings where the commit has snapshotEntry (the entries' own computation), else the test's call.
    const verdicts = (typeof logs.snapshotEntry === "function" ? logs.snapshotEntry(data, scaled, under ?? {}).verdicts : logs.checkLog(data, scaled)) as any[];
    const kept = verdicts.filter((v) => !(v.kind === "match" && (v.assumptions ?? []).some((a: any) => a.kind === "recordEnd")));
    const judged = kept.filter((v) => v.kind !== "uncovered" && !(v.kind === "unquantified" && v.reason !== "corrosion")).length;
    return { factor: k, matches: kept.filter((v) => v.kind === "match").length, judged };
  });
}
const sha = (x: unknown) => createHash("sha1").update(JSON.stringify(x)).digest("hex");

/**
 * scripts/identity.ts (round 22, round 21's own report point 1): a move's identity check without the snapshots. Per
 * part of the default replay's record: the placement (placeHits' casts and each hit's cast, slot and frame), the casts
 * made, the tail cuts, the landings (frame, operator, skill, hit, ref, exact damage, target, its other targets'
 * records), the status record, the applied slow-downs, the hidden holds, what failed, and the log check's verdict per
 * logged hit (kind, class or reason, prediction) on the same replay. A part the commit's code lacks hashes as "absent".
 * Round 44 (the round-42-structure report point 2, by agent B with a note to agent A, whose file this is): a move that
 * changed a landing's per-target record (LandedHit.otherTargets) or a verdict read "the same" here.
 */
function identityOf(fx: any): Record<string, string> {
  // Under readings (identity.ts --assume, --kit-readings; round 32, round 31's own report point 1) both calls take them;
  // the default calls are as before, so the kept default answers stand.
  const p = under ? logs.placeHits(data, fx, under.assume) : logs.placeHits(data, fx);
  const lb = under ? logs.logBuffReplay(data, fx, p, under) : logs.logBuffReplay(data, fx, p);
  const { replay } = lb;
  const part = (f: () => unknown) => {
    try {
      const v = f();
      return v === undefined ? "absent" : sha(v);
    } catch (e) {
      return `threw ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`;
    }
  };
  return {
    placement: placementOf(fx).placement,
    made: part(() => (replay.made as any[] | undefined)?.map((m) => [m.cast?.operator, m.cast?.skillId, m.cast?.start, m.skillId ?? m.made ?? null, m.frame ?? null])),
    cuts: part(() => (replay.tailCuts as any[] | undefined)?.map((c) => [c.cast?.operator, c.cast?.skillId, c.cast?.start, c.frame])),
    hits: part(() => (replay.hits as any[]).map((h) => [h.frame, h.operator, h.skillId, h.hitId, h.ref ?? null, h.exact, h.target ?? null, h.otherTargets ?? null])),
    statuses: part(() => replay.reactions),
    stops: part(() => replay.appliedStops),
    holds: part(() => replay.hiddenHolds?.holds),
    failed: part(() => (replay.failed as any[] | undefined)?.map((f) => String(f.error))),
    // The log check on this replay (composeCheck's calls): each logged hit's verdict.
    check: part(() => (typeof logs.engineHits === "function" ? (logs.checkLog(data, fx, { replay: lb, engineHits: logs.engineHits(data, fx, lb, p), placement: p }) as any[]).map((v) => [fx.hits.indexOf(v.hit), v.kind, v.class ?? v.reason ?? null, v.predicted ?? null]) : undefined)),
  };
}

/** A value with every `note` key left out (a kit's notes: prose, which no run reads). */
function withoutNotes(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(withoutNotes);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).filter(([k]) => k !== "note").map(([k, v]) => [k, withoutNotes(v)]));
  return x;
}

/**
 * scripts/identity.ts' "data-parts" job (round 32, round 31's own report point 1: "compiled data and kits: DIFFER"
 * named no kit, nor whether only notes moved): per kept version, a hash per top-level section of the compiled data but
 * the kits, and per kit (`kits.operators.<id>`, `kits.equipment.<id>`) a hash per field, with and without its notes
 * (`<field> sans notes`), so a difference reads as a kit's fields, or its notes only.
 */
function dataPartsOf(d: any, prefix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) if (k !== "kits") out[`${prefix}${k}`] = sha(v);
  for (const [group, kits] of Object.entries((d.kits ?? {}) as Record<string, unknown>)) {
    if (!kits || typeof kits !== "object" || Array.isArray(kits)) {
      out[`${prefix}kits.${group}`] = sha(kits);
      continue;
    }
    for (const [id, kit] of Object.entries(kits as Record<string, Record<string, unknown>>)) {
      for (const [field, v] of Object.entries(kit)) {
        out[`${prefix}kits.${group}.${id}.${field}`] = sha(v);
        out[`${prefix}kits.${group}.${id}.${field} sans notes`] = sha(field === "note" ? null : withoutNotes(v));
      }
    }
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

parentPort?.on("message", (job: MeasureJob) => {
  const start = performance.now();
  if (job.what === "data") {
    // Each kept game version's compiled data (docs/design/data.md#game-versions), or the one data before the registry.
    const versions: string[] | undefined = typeof dataPkg.keptVersions === "function" ? dataPkg.keptVersions() : undefined;
    const identity = versions ? Object.fromEntries(versions.map((v) => [`game ${v}`, sha(dataPkg.loadGameData(v))])) : { data: sha(data) };
    parentPort?.postMessage({ key: job.key, identity, seconds: (performance.now() - start) / 1000 });
    return;
  }
  if (job.what === "data-parts") {
    const versions: string[] | undefined = typeof dataPkg.keptVersions === "function" ? dataPkg.keptVersions() : undefined;
    const identity = versions ? Object.assign({}, ...versions.map((v) => dataPartsOf(dataPkg.loadGameData(v), `game ${v}: `))) : dataPartsOf(data, "");
    parentPort?.postMessage({ key: job.key, identity, seconds: (performance.now() - start) / 1000 });
    return;
  }
  try {
    const fx = logs.readLogFixture(join(job.fixtures ?? join(tree, "fixtures"), job.key));
    const seconds = () => (performance.now() - start) / 1000;
    if (job.what === "negative") parentPort?.postMessage({ key: job.key, negative: negativeOf(fx, job.factors ?? [0.97, 1.03]), seconds: seconds() });
    else if (job.what === "identity") parentPort?.postMessage({ key: job.key, identity: identityOf(fx), seconds: seconds() });
    else if (job.what === "entry") {
      // Every assumption the run reads (MeasureAnswer.read), where the commit's engine traces them.
      const read = new Set<string>();
      let check: CheckOf | undefined;
      const keep = wantsRecords(job.key) ? (c: CheckOf) => void (check = c) : undefined;
      const entry = typeof engine.traceReadings === "function" ? engine.traceReadings((r: { id: string }) => read.add(r.id), () => entryOf(fx, job.hits === true, keep)) : entryOf(fx, job.hits === true, keep);
      // A development log's view records from that very check (scripts/measured-records.ts), after the traced run, so
      // what they read stays out of `read`; never a hold-out's (wantsRecords).
      const records: MeasuredRecords | undefined = check ? recordsOf({ logs, engine }, data, fx, check, under?.assume) : undefined;
      parentPort?.postMessage({ key: job.key, ...entry, ...(untimed(fx) ? { untimed: true } : {}), ...(typeof engine.traceReadings === "function" ? { read: [...read].sort() } : {}), extras: WORKER_EXTRAS, ...(records ? { records } : {}), seconds: seconds() });
    } else parentPort?.postMessage({ key: job.key, ...placementOf(fx, job.hits === true), seconds: seconds() });
  } catch (e) {
    parentPort?.postMessage({ key: job.key, error: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
  }
});
parentPort?.postMessage({ ready: true });
