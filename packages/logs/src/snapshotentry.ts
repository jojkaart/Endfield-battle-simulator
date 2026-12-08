// What the log verdict snapshots record of a log (tests/snapshots/log-verdicts*.json), computed in one place: the
// verified logs' test (tests/logs.test.ts), the pending suite (tests/slow/pending.ts) and scripts/measure-worker.ts all
// call this, so a measurement can't drift from the snapshots (round 3's own report: the composition lived in three
// places that had to agree byte for byte). The check itself is composed once, in composeCheck, which the hit records
// (hitexport.ts hitRecords: `zmdlogs hits`, `differences`, `groups`) build on too, so a screen in the suite and a view
// over the records read the same reading (backlog after round 13 point 3).

import { withCurveReading, type GameData } from "@efsim/engine";
import { ENERGY_LACK_MARGIN, energyLack, laterUltimate, type ReplayOptions, type UltimateEnergy } from "./buffreplay.ts";
import { checkLog, engineHits, engineReport, hitPlace, logBuffReplay, verdictCounts, type EngineHits, type HitVerdict, type LogBuffReplay } from "./logcheck.ts";
import { placeHits, type Placement } from "./logcasts.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { engineCheck, readingBasis, stageFight, totalsShares, type EngineCheck, type TotalsComparison, type TotalsShares } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { biasPct, operatorBias } from "./bias.ts";
import { fightCategory, STAGE_CATEGORY_KEY } from "./fightcategory.ts";

/** One fight's check, composed once (composeCheck): what the snapshots and the hit records both read. */
export interface CheckComposition {
  /** The game data under the readings (withCurveReading: engine assumption combo-curve's stop lists). */
  readonly data: GameData;
  readonly placement: Placement;
  readonly replay: LogBuffReplay;
  readonly byHit: EngineHits;
  readonly verdicts: HitVerdict[];
  /** The engine's check of the fight (enginecheck.ts engineCheck), made on first use. */
  check(): EngineCheck;
  /** A hit's reading basis (enginecheck.ts readingBasis at its place), memoised per hit. */
  basis(hit: LogHit): ReturnType<typeof readingBasis>;
}

/**
 * The check of a fight under `assume`'s readings: placement, replay, the engine's readings and the verdicts. `trace`
 * (ReplayOptions.trace) only records (round 46, the round-44-tools report point 2: measure's worker traces a
 * development log's combo windows on the check it makes anyway, so the gates view's windows are kept too).
 */
export function composeCheck(raw: GameData, fx: LogFixture, opts: Pick<ReplayOptions, "assume" | "probe" | "trace"> = {}): CheckComposition {
  raw = fixtureData(raw, fx);
  // Engine assumption combo-curve: the log tools' stop lists and the replay's timeline on the same resampled curve.
  const data = withCurveReading(raw, opts.assume);
  const placement = placeHits(data, fx, opts.assume);
  // A probe's options (ReplayProbe: a counterfactual's cuts, counterfactual.ts) go to the replay whole, with the readings.
  const more = { ...(opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {}), ...(opts.probe && Object.keys(opts.probe).length ? { probe: opts.probe } : {}), ...(opts.trace?.length ? { trace: opts.trace } : {}) };
  const replay = Object.keys(more).length ? logBuffReplay(data, fx, placement, more) : logBuffReplay(data, fx, placement);
  const byHit = engineHits(data, fx, replay, placement);
  const verdicts = checkLog(data, fx, { replay, engineHits: byHit, placement });
  let c: EngineCheck | undefined;
  const bases = new Map<LogHit, ReturnType<typeof readingBasis>>();
  const check = () => (c ??= engineCheck(data, fx, replay.replay));
  return {
    data,
    placement,
    replay,
    byHit,
    verdicts,
    check,
    basis(hit) {
      let b = bases.get(hit);
      if (!b) bases.set(hit, (b = readingBasis(check(), hit, hitPlace(data, fx, placement, replay, hit))));
      return b;
    },
  };
}

/** The key of a snapshot entry that holds the totals' errors instead of an operator's counts. */
export const SNAPSHOT_TOTALS_KEY = "totals";

/**
 * The totals keys that hold where the total's error lives (TotalsShares, % of the logged total, to 0.1): kept in the
 * snapshots so the scoreboard shows the groups' means, the hold-outs' included, and a merge's diff moves them (fight
 * totals 2 report point 2: they were measure's alone). Not verdicts: scripts/accuracy.ts `direction` leaves them out.
 */
export const SHARE_KEYS = { matched: "share matched", replayOnly: "share replay-only", logOnly: "share log-only" } as const;

/**
 * The totals key of an operator's share of the fight's logged total (%, to 0.1; round 16, the totals-off report point
 * 2: the scoreboard's by-operator mean read as a fight metric while each is the operator's own error, dominated by
 * small totals). It describes, never a verdict (a `share ` key: scripts/accuracy.ts `direction` leaves it out); the
 * scoreboard weights each operator's error by it.
 */
export const operatorShareKey = (operator: string) => `share operator ${operator}`;

/**
 * The totals keys of where an operator's own error lives (%, to 0.1, of its own logged total): its matched landings'
 * error (predicted − logged, signed) and its one-sided landings' (|replay-only| + |log-only|), round 20 (the Liino
 * report point 1: her 8.5% by-operator mean was one-sided landings in one 10 s fight, none of it her kit, which a
 * scratch join of the totals with the snapshots found). They describe, never a verdict (`share ` keys); the
 * scoreboard's by-operator table shows their means. A hold-out's snapshot entry never carries them (scripts/accuracy.ts
 * isHoldoutOmittedKey, applied where hold-out entries are recorded: tests/slow/pending.ts, measure).
 */
export const operatorOwnKeys = (operator: string) => ({ matched: `share own matched operator ${operator}`, oneSided: `share own one-sided operator ${operator}` }) as const;

/**
 * The totals key of an operator's signed bias on the hits it matches (bias.ts operatorBias: counted ÷ logged − 1 over
 * its own matched hits the check can value, %, to 0.1; round 43): the scoreboard's by-operator mean, median and spread
 * across fights, which the unsigned |damage error| and own matched share can't tell from noise. It describes, never a
 * verdict (scripts/accuracy.ts isDescribingKey); a hold-out's entry never carries it (isHoldoutOmittedKey): measure
 * prints the hold-outs' bias as one aggregate.
 */
export const operatorBiasKey = (operator: string) => `bias operator ${operator}`;

/**
 * The totals key of an operator's hits that matched only as their event's other kit hit (a match whose reading took
 * another kit hit of the key: a `kitHit` assumption), present where there are any (round 17, the Zhuang Fangyi and
 * Liino report point 1: her attack 4 placed as attack 2 in five logs, 125 hits ×3.125 off, all "fallback" matches, so
 * no headline number moved). It describes, never a verdict (scripts/accuracy.ts isDescribingKey); the scoreboard's
 * by-operator table and measure's comparison count it.
 */
export const otherHitKey = (operator: string) => `other-hit operator ${operator}`;

/** The totals key of a stage fight (enginecheck.ts stageFight; 1, present only there): the scoreboard's by-operator mean without them. */
export const STAGE_KEY = "stage";

/**
 * The totals key of a fight against several enemies under one id (the fixture's severalTargets; 1, present only
 * there): the scoreboard's own group for it (scripts/accuracy.ts), out of the development and earlier-pending means.
 */
export const SEVERAL_TARGETS_KEY = "several targets";

/**
 * The totals keys of the SP the replay's own team SP lacked at the logged casts (BuffReplay.spTopUps: drivers.ts
 * replayCast raises SP to the cost silently), whole SP and casts, present only where any is short (round 23, the team-SP
 * report point 1: the shortfall showed only through a probe replaying every log, 3–40 min a count). They describe, never
 * a verdict (scripts/accuracy.ts isDescribingKey); measure's summary sums them per group, the hold-outs as one sum.
 */
export const SP_SHORT_KEYS = { sp: "sp short", casts: "sp short casts" } as const;

/** A replay's SP shortfall as the totals' SP_SHORT_KEYS (none where no cast was short by more than half an SP). */
export function spShortKeys(topUps: readonly { readonly sp: number }[]): Record<string, number> {
  const sp = topUps.reduce((a, x) => a + x.sp, 0);
  return sp > 0.5 ? { [SP_SHORT_KEYS.sp]: Math.round(sp), [SP_SHORT_KEYS.casts]: topUps.length } : {};
}

/**
 * The totals keys of the ultimate energy the replay's own energy lacked at the logged ultimates after each operator's
 * first (BuffReplay.ultimates, buffreplay.ts laterUltimate and energyLack: replayCast spends the bar without the
 * check), whole energy and casts, present only where any is short (round 43, resources: the energy half of the SP
 * keys). They describe, never a verdict (scripts/accuracy.ts isDescribingKey).
 */
export const ENERGY_SHORT_KEYS = { energy: "energy short", casts: "energy short casts" } as const;

/** A replay's later ultimates' energy shortfall as the totals' ENERGY_SHORT_KEYS (none where none lacked more than ENERGY_LACK_MARGIN). */
export function energyShortKeys(ultimates: readonly Pick<UltimateEnergy, "cost" | "energy" | "first" | "beforeHits">[]): Record<string, number> {
  const short = ultimates.filter((u) => laterUltimate(u) && energyLack(u) > ENERGY_LACK_MARGIN);
  const lack = short.reduce((a, u) => a + energyLack(u), 0);
  return short.length ? { [ENERGY_SHORT_KEYS.energy]: Math.round(lack), [ENERGY_SHORT_KEYS.casts]: short.length } : {};
}

/** Per operator, its hits that matched only as their event's other kit hit (otherHitKey), the operators with none left out. */
export function otherKitHitCounts(verdicts: readonly HitVerdict[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of verdicts) if (v.kind === "match" && v.assumptions.some((a) => a.kind === "kitHit")) out[v.hit.operator] = (out[v.hit.operator] ?? 0) + 1;
  return out;
}

export interface SnapshotEntry {
  /** Per operator its verdict counts, and under SNAPSHOT_TOTALS_KEY the totals' errors in % (engineReport errors) and the shares (SHARE_KEYS). */
  readonly entry: Record<string, Record<string, number | null>>;
  readonly counts: ReturnType<typeof verdictCounts>;
  /** engineReport's errors and, under SHARE_KEYS, where the error lives. */
  readonly totals: ReturnType<typeof engineReport>["errors"];
  /** The totals' error by where it lives (not in the snapshots: measure's aggregates, `zmdlogs totals --all`). */
  readonly shares: TotalsShares;
  /** The totals' one-sided landings (TotalsComparison.oneSided: `zmdlogs totals --all --json`), not in the snapshots. */
  readonly oneSided: TotalsComparison["oneSided"];
  /**
   * The totals' damage-only leave-outs (TotalsComparison.leftOut: reason, landings, damage), a describing field, not in
   * the snapshots: measure's worker reads it (scripts/measure-jobs/entry.ts leftOutOf) instead of a second
   * engineReport (round 50, the round-49-missed-hits report point 2).
   */
  readonly leftOut: TotalsComparison["leftOut"];
  /** What it was computed from, for tests that check more of the same log. */
  readonly replay: LogBuffReplay;
  readonly byHit: EngineHits;
  readonly verdicts: HitVerdict[];
}

/** A log's snapshot entry: the replay of its casts (under `assume`'s readings), the engine's readings, the check's verdicts, their counts and the totals' errors. */
export function snapshotEntry(raw: GameData, fx: LogFixture, opts: Pick<ReplayOptions, "assume" | "trace"> = {}): SnapshotEntry {
  raw = fixtureData(raw, fx);
  return entryOfCheck(raw, fx, composeCheck(raw, fx, opts));
}

/** What entryOfCheck reads of a fight's check (CheckComposition): the data under the readings, the replay, the readings per hit and the verdicts. */
export type EntryCheck = Pick<CheckComposition, "data" | "replay" | "byHit" | "verdicts">;

/**
 * A log's snapshot entry from its check (composeCheck's): the verdicts' counts, the engine report's totals and the keys
 * that describe them. Round 60 (the backlog-after-round-58 point 2, round 58's seam): snapshotEntry was the check and
 * the entry in one function, so a measure of a totals-only rule (which landings the totals count) couldn't run one
 * tree's check and another tree's entry; this half is everything after the replay, engineHits and checkLog, and reads
 * the check as values (a test can compute an entry from a memoised check too). `raw`: the game data before the
 * fixture's own (fixtureData) and the readings (the check's `data`). Another tree's check works (round 62: measure's
 * totals job, scripts/measure-jobs/totals.ts, runs a variant tree's entryOfCheck on the plain tree's check) when `raw`
 * is this module instance's own loadGameData(): fixtureData knows the GameData objects its own @efsim/data made and
 * reads another instance's as "derived by hand"; the check's `data` stays the other tree's.
 */
export function entryOfCheck(raw: GameData, fx: LogFixture, check: EntryCheck): SnapshotEntry {
  raw = fixtureData(raw, fx);
  const { data, replay, byHit, verdicts } = check;
  const counts = verdictCounts(fx, verdicts);
  const report = engineReport(data, fx, replay, byHit, verdicts);
  const shares = totalsShares(fx.hits, report.totals);
  const r1 = (x: number) => Math.round(x * 10) / 10 + 0; // + 0: no -0 in the snapshots
  const logged = report.totals.logged;
  const operatorShares = Object.fromEntries(Object.keys(logged.perOperator).map((op) => [operatorShareKey(op), logged.damage ? r1((100 * (logged.perOperator[op] ?? 0)) / logged.damage) : null]));
  const otherHits = Object.fromEntries(Object.entries(otherKitHitCounts(verdicts)).map(([op, n]) => [otherHitKey(op), n]));
  // An operator's own split, from the fight's (TotalsShares.perOperator, % of the fight's logged total) over its own total.
  const own = Object.fromEntries(
    shares.perOperator.flatMap((p) => {
      const mine = logged.perOperator[p.operator] ?? 0;
      if (!(mine > 0) || !logged.damage) return [];
      const k = operatorOwnKeys(p.operator);
      const of = (x: number) => r1((x * logged.damage) / mine);
      return [
        [k.matched, of(p.matched)],
        [k.oneSided, of(Math.abs(p.replayOnly) + Math.abs(p.logOnly))],
      ];
    }),
  );
  const bias = Object.fromEntries(
    Object.entries(operatorBias(data, fx, report.totals)).flatMap(([op, b]) => {
      const p = biasPct(b.all);
      return p === null ? [] : [[operatorBiasKey(op), r1(p)]];
    }),
  );
  const totals = { ...report.errors, [SHARE_KEYS.matched]: r1(shares.matched), [SHARE_KEYS.replayOnly]: r1(shares.replayOnly), [SHARE_KEYS.logOnly]: r1(shares.logOnly), ...operatorShares, ...own, ...bias, ...otherHits, ...(stageFight(fx) !== null ? { [STAGE_KEY]: 1 } : {}), ...(fx.severalTargets ? { [SEVERAL_TARGETS_KEY]: 1 } : {}), ...spShortKeys(replay.replay.spTopUps), ...energyShortKeys(replay.replay.ultimates ?? []) };
  if (fightCategory(raw, fx).category === "stage") Object.assign(totals, { [STAGE_CATEGORY_KEY]: 1 }); // round 49: the scoreboard's kit and stage rows
  return { entry: { ...counts, [SNAPSHOT_TOTALS_KEY]: totals }, counts, totals, shares, oneSided: report.totals.oneSided, leftOut: report.totals.leftOut, replay, byHit, verdicts };
}
