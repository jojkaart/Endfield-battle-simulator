// The hold-outs' blindness over every printing function of scripts/accuracy.ts, measure.ts and identity.ts (round 19, round
// 18's own report point 1): a hold-out has two key forms (holdout/… in the snapshot files and logKeys, pending/… from
// allLogs, pairKey), and measure's splitLines once named a hold-out moved by the whole change and by no part because
// its prefix test read allLogs' key. One helper decides (accuracy.ts isHoldoutKey), and this test runs every function
// that prints a log's key on synthetic snapshots whose hold-out moves (alone, beside a development log, new, gone) and
// fails if the hold-out's id appears anywhere in the output. Every exported function of the two modules is named
// below, as a printer this test runs or with why it prints no log of its own, so a new export must be classified.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as accuracy from "../scripts/accuracy.ts";
import * as measure from "../scripts/measure.ts";
import * as measureQueue from "../scripts/measure-queue.ts";
import * as identity from "../scripts/identity.ts";
import type { Entry, Snapshots } from "../scripts/accuracy.ts";
import type { Shares } from "../scripts/measure-worker.ts";

const HOLD = "zmdlogs-feedfacecafe";
const DEV = "zmdlogs-0123456789ab";
const OTHER = "zmdlogs-abcdef012345";
const HK = `holdout/${HOLD}.json`;
const DK = `pending/${DEV}.json`;
const OK = `pending/${OTHER}.json`;

const e = (plain: number, mismatch = 1, shares: [number, number, number] = [1, 2, -3]): Entry => ({
  chr_0001_x: { plain, mismatch, assumed: 2 },
  totals: { damage: 100, "share matched": shares[0], "share replay-only": shares[1], "share log-only": shares[2] },
});
const split = { development: new Set([DEV, OTHER]), holdout: new Set([HOLD]) };
const snap = (pending: Record<string, Entry>): Snapshots => ({ verified: {}, pending, split });

const base = snap({ [DK]: e(10), [OK]: e(5), [HK]: e(20) });
const cases: { name: string; before: Snapshots; after: Snapshots }[] = [
  { name: "the hold-out moved alone", before: base, after: snap({ [DK]: e(10), [OK]: e(5), [HK]: e(25, 0, [2, 1, -1]) }) },
  { name: "the hold-out and a development log moved", before: base, after: snap({ [DK]: e(12), [OK]: e(5), [HK]: e(15, 4) }) },
  { name: "the hold-out new", before: snap({ [DK]: e(10), [OK]: e(5) }), after: base },
  { name: "the hold-out gone", before: base, after: snap({ [DK]: e(11, 1, [3, 4, -5]), [OK]: e(5) }) },
];

/** Every string inside a value (arrays, maps, objects). */
function texts(x: unknown): string[] {
  if (typeof x === "string") return [x];
  if (x instanceof Map) return [...x].flatMap(texts);
  if (x instanceof Set) return [...x].flatMap(texts);
  if (Array.isArray(x)) return x.flatMap(texts);
  if (x && typeof x === "object") return Object.entries(x).flatMap(([k, v]) => [k, ...texts(v)]);
  return [];
}

const shares = (s: Snapshots): Map<string, Shares> =>
  new Map(Object.entries(s.pending).map(([k, x]) => [k, { error: x["totals"]?.["damage"] ?? 0, matched: 1, replayOnly: 2, logOnly: -1, kinds: [{ context: "inside a cast", nature: "replay", skill: "battle", replay: 1, log: 0 }] } as Shares]));

// Round 35 (the lead's point): stage labels for every key of a case, the hold-out's in both forms too, as a caller
// that labelled it would pass them; render and stageAggregates must leave it out by isHoldoutKey.
const stages = (s: Snapshots): accuracy.StageLabels => new Map([...Object.keys(s.pending), ...Object.keys(s.pending).map(accuracy.pairKey)].map((k) => [k, { stage: k.includes(HOLD) ? `stage_${HOLD}` : "stage_dev", unread: k.includes(HOLD) ? `param_${HOLD} 1` : "" }]));

/** The printers this test runs: each gives its lines for a case. */
const PRINTERS: Record<string, (c: { before: Snapshots; after: Snapshots }) => unknown> = {
  render: (c) => [accuracy.render(c.before), accuracy.render(c.after), accuracy.render(c.before, new Map(), stages(c.before)), accuracy.render(c.after, new Map(), stages(c.after))],
  stageAggregates: (c) => [accuracy.stageAggregates(c.before, stages(c.before)), accuracy.stageAggregates(c.after, stages(c.after))],
  compare: (c) => [accuracy.compare(c.before, c.after), accuracy.compare(c.after, c.before)],
  directionSummary: (c) => accuracy.directionSummary(c.before, c.after),
  changedLogs: (c) => accuracy.changedLogs(c.before, c.after),
  sharesCompare: (c) => accuracy.sharesCompare(c.before, c.after),
  addedKeysOnly: (c) => accuracy.addedKeysOnly(c.before, c.after),
  regrouped: (c) => accuracy.compare(c.before, accuracy.regrouped(c.before, c.after)),
  splitLines: (c) => {
    const devOnly = snap({ ...c.before.pending, [DK]: c.after.pending[DK] ?? e(10) });
    return [
      measure.splitLines([{ label: "the whole", from: c.before, to: c.after }], c.before, c.after),
      // A part that moves only the development log: the hold-out is "moved by the whole change, by no part alone".
      measure.splitLines([{ label: "dev part", from: c.before, to: devOnly }, { label: "nothing", from: c.before, to: c.before }], c.before, c.after),
    ];
  },
  sharesLines: (c) => measure.sharesLines({ after: shares(c.after), split, before: shares(c.before) }),
  kindLines: (c) => [measure.kindLines({ after: shares(c.after), split, before: shares(c.before) }), measure.kindLines({ after: shares(c.after), split, before: shares(c.before), beforeLabel: "base" }, new Set([DK, HK]))],
  // Round 40 (the backlog-after-round-36 points 2 and 3): the whiff verdicts and the leave-outs, every fight with them.
  whiffLines: (c) => {
    const w = (s: Snapshots, n: number) => new Map([...shares(s)].map(([k, x]) => [k, { ...x, whiff: { landed: { n, share: n / 2 }, whiff: { n: 1, share: JSON.stringify(s.pending[k]).length / 100 }, undecided: { n: 0, share: 0 } } }]));
    return measure.whiffLines({ after: w(c.after, 3), split, before: w(c.before, 2), beforeLabel: "base" });
  },
  // Round 43: the time gates, counts summed per group (a fight's early count from its entry, so the hold-out's moves).
  gatesLines: (c) => {
    const g = (s: Snapshots) => new Map([...shares(s)].map(([k, x]) => [k, { ...x, gates: { lock: { basic: { n: 9, early: JSON.stringify(s.pending[k]).length % 7 } }, cooldown: { n: 3, early: 1 }, windowShut: { n: 2, shut: 0 }, older: { n: 2, other: JSON.stringify(s.pending[k]).length % 3 } } }]));
    return measure.gatesLines({ after: g(c.after), split, before: g(c.before), beforeLabel: "base" });
  },
  // Round 60 (the round-59-combo-windows report point 1): the older icons by class and operator, every log with one
  // moved (a hold-out's too: never named, nor counted).
  olderIconLines: (c) => {
    const p = (s: Snapshots, op: string) => new Map(Object.keys(s.pending).map((k) => [k, Array.from({ length: 1 + (JSON.stringify(s.pending[k]).length % 4) }, () => `other:${k.includes(HOLD) ? `chr_${HOLD}` : op}`)]));
    return measure.olderIconLines({ after: p(c.after, "chr_0001_x"), split }).concat(measure.olderIconLines({ after: p(c.after, "chr_0001_x"), before: p(c.before, "chr_0002_y"), split, beforeLabel: "base" }, new Map([["chr_0001_x", "X"]])));
  },
  // Round 56 (the round-55-typhoeus-team report point 6): the presses whose window turned, every log with one moved
  // (a hold-out's too: never named).
  shutPressLines: (c) => {
    const p = (s: Snapshots, f: number) => new Map(Object.keys(s.pending).map((k) => [k, [`chr_0001_x@${f + (JSON.stringify(s.pending[k]).length % 5)}`]]));
    return measure.shutPressLines({ after: p(c.after, 300), split }).concat(measure.shutPressLines({ after: p(c.after, 300), before: p(c.before, 600), split, beforeLabel: "base" }, new Map([["chr_0001_x", "X"]])));
  },
  leftOutLines: (c) => {
    const l = (s: Snapshots) => new Map([...shares(s)].map(([k, x]) => [k, { ...x, leftOut: [{ reason: "opening", landings: 2, share: JSON.stringify(s.pending[k]).length / 100 }] }]));
    return measure.leftOutLines({ after: l(c.after), split, before: l(c.before), beforeLabel: "base" });
  },
  // Round 43: the operators' bias, the hold-out's as the group's aggregate, the development operators by name.
  biasLines: (c) => {
    const b = (s: Snapshots) => new Map([...shares(s)].map(([k, x]) => [k, { ...x, bias: { n: 2, sum: JSON.stringify(s.pending[k]).length / 100, abs: 3, beyond: 1 } }]));
    return measure.biasLines({ after: b(c.after), split, before: b(c.before), beforeLabel: "base" }, { before: withBias(c.before, 1), after: withBias(c.after, 2) });
  },
  // Round 23: the SP shortfall's keys, each log short by its plain count (the hold-out's moves with it); round 43 the
  // energy shortfall's the same way.
  spShortLines: (c) => {
    const sp = (s: Snapshots) => snap(Object.fromEntries(Object.entries(s.pending).map(([k, x]) => [k, { ...x, totals: { ...x["totals"], "sp short": x["chr_0001_x"]?.["plain"] ?? 0, "sp short casts": 1, "energy short": x["chr_0001_x"]?.["plain"] ?? 0, "energy short casts": 1 } }])));
    return measure.spShortLines(sp(c.before), sp(c.after), [DK, OK, HK], split);
  },
  overlay: (c) => accuracy.compare(c.before, measure.overlay(c.before, new Map(Object.entries(c.after.pending)))),
  // Round 49: the groups by category, the development log and the hold-out stage fights (one hold-out: never split).
  categoryRows: (c) => [accuracy.categoryRows(staged(c.before)), accuracy.categoryRows(staged(c.after)), accuracy.render(staged(c.after)), accuracy.compare(staged(c.before), staged(c.after))],
  // Round 26: the re-dealt rolls, each moved log's undecided draws differing where its entry moved, split as measure does.
  rerolledLines: (c) => {
    const keys = Object.keys(c.after.pending);
    const sides = (k: string) => ({ key: k, ref: { n: 2, hash: "a" }, now: { n: 2, hash: JSON.stringify(c.before.pending[k]) === JSON.stringify(c.after.pending[k]) ? "a" : "b" } });
    return measure.rerolledLines(keys.filter((k) => !accuracy.isHoldoutKey(k, split)).map(sides), keys.filter((k) => accuracy.isHoldoutKey(k, split)).map(sides), { beforeLabel: "base" });
  },
};

/** A case's snapshots with a `bias operator` key on each entry's operator, and on an operator only the hold-out has (round 43). */
function withBias(s: Snapshots, by: number): Snapshots {
  return snap(Object.fromEntries(Object.entries(s.pending).map(([k, x]) => [k, { ...x, totals: { ...x["totals"], "bias operator chr_0001_x": by + (x["chr_0001_x"]?.["plain"] ?? 0) / 10, ...(k === HK ? { [`bias operator chr_9999_${HOLD.slice(8, 16)}`]: 5 * by } : {}) } }])));
}

/** A case's snapshots with the development log DK and the hold-out marked stage fights (the `category stage` key, round 49). */
function staged(s: Snapshots): Snapshots {
  return snap(Object.fromEntries(Object.entries(s.pending).map(([k, x]) => [k, k === DK || k === HK ? { ...x, totals: { ...x["totals"], "category stage": 1 } } : x])));
}

/** Exported functions that print no log key, or print only the development keys their callers pass (filtered by isHoldoutKey). */
/** A case's entries as identity.ts hashes (round 22): one part per log, its entry's text. */
const hashes = (s: Snapshots) => new Map(Object.entries(s.pending).map(([k, x]) => [k, { hits: JSON.stringify(x) }]));
PRINTERS["identityLines"] = (c) => identity.identityLines("base", { before: hashes(c.before), after: hashes(c.after) }, (k) => accuracy.isHoldoutKey(k, split)).lines;
// Round 27 (the shielded-slugs report point 3): every log worse by an offset undone (the hold-out's left out).
PRINTERS["offsetLines"] = (c) => {
  const side = (s: Snapshots, error: number, replay: number) => new Map(Object.keys(s.pending).map((k) => [k, { error, matched: 1, replayOnly: replay, logOnly: -2, kinds: [{ context: "inside a cast", nature: "replay", skill: "battle", replay, log: 0 }, { context: "after a kill", nature: "log", skill: "combo", replay: 0, log: -2 }] } as Shares]));
  return measure.offsetLines(side(c.after, -6, 0.5), split, side(c.before, 2, 3));
};
// Round 35 (the round-37-several-targets report point 2): the snapshots' shares, and offsetLines on them as snapshots.ts runs it.
PRINTERS["snapshotShares"] = (c) => [accuracy.snapshotShares(c.before), accuracy.snapshotShares(c.after), measure.offsetLines(accuracy.snapshotShares(c.after), split, accuracy.snapshotShares(c.before))];
// Round 29 (the own-buff holds report point 1): the logs whose hidden holds moved, every log of the case moved there.
PRINTERS["holdsMovedLines"] = (c) => {
  const keys = Object.keys(c.after.pending);
  const sig = (hash: string) => ({ total: 1024, units: 2, dropped: 1, asks: 0.5, hash });
  const side = (s: Snapshots) => new Map(keys.map((k) => [k, sig(JSON.stringify(s.pending[k] ?? null))]));
  return measure.holdsMovedLines(keys, side(c.before), side(c.after), "base", (k) => accuracy.isHoldoutKey(k, split));
};
// Round 27 (round 26's own report point 3): identity's per-item progress line, every log of the case.
PRINTERS["progressLine"] = (c) => Object.keys(c.after.pending).map((k, i, all) => identity.progressLine(i + 1, all.length, "the tree", k, (x) => accuracy.isHoldoutKey(x, split)));

const NOT_PRINTERS: Record<string, string> = {
  differingParts: "a record's part names", extraJobsOf: "the commands --with-smoke, --with-named-tests, --with-team-ab, --with-team-ab-variant, --with-identity and --with-rule-runs run (identity prints hold-outs as a count; the named tests read moved.json, development logs only)", namedTestsSuffix: "test file paths smoke wrote", pool: "answers to its caller", staleLines: "code paths (its caller leaves fixtures/holdout/ out)", variantWorkLine: "counts and minutes",
  withSeveralTargets: "a split", readSplit: "a split", groupOf: "a group", fitOf: "numbers", direction: "a direction",
  fitChange: "one entry's change, no key", fieldChange: "one entry's change", formatFieldChange: "one entry's change (`blind` for a hold-out)",
  sumFieldChanges: "numbers", perOperator: "by operator", readSnapshots: "reads", splitPending: "entries", allLogs: "entries",
  groupAggregates: "numbers", sharesAggregate: "numbers", operatorNames: "names", operatorLabel: "an operator", addsKeysOnly: "a boolean",
  snapshotsAt: "reads a ref", stageLabels: "the development logs' stages from their fixtures (a hold-out never opened: isHoldoutKey; render and stageAggregates leave a labelled one out too)", isDescribingKey: "a boolean", pairKey: "a key", isHoldoutKey: "the test itself",
  logKeys: "keys for the caller, which filters them", interactLines: "development keys from moved.json (MovedRecord.moved: the hold-outs as a count)",
  categoryOf: "a category", isHoldoutOmittedKey: "a boolean", withoutHoldoutOmitted: "a totals record", holdoutEntry: "an entry", biasSummary: "numbers", entryBiases: "one entry's numbers, no operator",
  selectLogs: "refuses a hold-out", measureOptions: "options", decisionLines: "kinds and counts, no key", isPatchEntry: "a boolean", plainReuse: "a reuse verdict: folders, never a log", movedCount: "a count", variantUndoNote: "two counts in words, no key", smallMeasure: "options in words, no key", kitReach: "kit names from a diff (a reach takes every hold-out whatever its team: kitReachKeys)", teamReaches: "a boolean (never asked of a hold-out's fixture: \"no reach reads a hold-out's team\")", readingReachLine: "assumption ids and counts, no key", decidedIn: "a boolean", decidedReachLine: "decision kinds and counts, no key", keptMeasure: "counts of answers in words, no key", keptWork: "counts of answers and seconds, no key", smokeFirstFiles: "file paths from a diff", cacheCoverageLine: "counts of kept answers per tree, no key", measureLabel: "options in words, no key",
  editsArgs: "options and a diff's path", setsProblem: "a constant's problem",
  diffHunks: "a diff", hunkParts: "a diff", readingsProblem: "an assumption's problem", defaultReference: "a commit", referenceNote: "a commit",
  splitGroups: "files", exportedNames: "names", importedNames: "names", importLinks: "files", negativeControl: "the verified logs' counts",
  mixedPerHit: "the development logs its caller passes", movedCasts: "the development logs its caller passes", hitChanges: "the development logs its caller passes",
  narrowerLines: "the development logs its caller passes (a kit's reach: development fixtures only)", kitReachOfFiles: "kit names from file names", kitBaseEligible: "a boolean", kitBaseReach: "kit names from a diff", kitReachLine: "kit names and counts (the hold-outs a count), no key", kitReachKeys: "keys for the caller: every hold-out whatever its team, never its text read", costLine: "counts and minutes", variantCostLine: "counts and minutes, no key", ticketAnswers: "a ticket's commits and readings", coveringPeers: "tickets and counts, no key", peerLines: "counts, a worktree's name and its commits, no key", variantRoutes: "a variant's text and the declarations it changes, no log", variantRoute: "a variant's text and why, no log", queuedCostLines: "counts and minutes (costLine), no key", kitPatchProblem: "a patch's problem", treeKitProblem: "a kit file's problem",
  holdChanges: "the development logs its caller passes", partChanges: "the development logs its caller passes", explainWorse: "the development logs its caller passes (worse or mixed, hold-outs never)", pinChange: "one unit", modifierChange: "one hit", patchProblem: "a patch's problem", pinRefs: "refs", splitBaseDefault: "a commit", enemyKeys: "keys for the caller: every hold-out whatever its enemy, never its fixture read", enemyMatches: "a boolean", enemyReach: "enemy ids from a diff", stackedLines: "this worktree's queued measures (commits)", repointArgs: "a queued command line", topPartLines: "one development log's parts its caller (explainWorse) passes", predatesLines: "counts of the slot's answers (hold-outs among them, no log named)", finishedLines: "the summary lines its caller passes (written by the printers above)", crossHunkNames: "the parts its caller passes (the hold-out fixtures part left out)",
  dataPartsLine: "the compiled data's part names (sections and kits), no log", parseReadings: "readings",
  engineSourcesLine: "the engine source files a diff names and a command, no log", reachPlan: "a plan and counts of changed files, no log", reachPlanOf: "a plan and counts of changed files (logReach's reasons never printed), no log",
  workerChecks: "jobs for the caller's keys", comparable: "one answer", canonicalJson: "one value", entryPart: "one answer's hash", firstDifference: "a field path", workerLines: "the development logs its caller passes (identity.ts --worker: --logs' development logs or the verified ones and a several-targets one, never a hold-out)",
  shutPressesOf: "one answer's presses, no key",
  olderIconsOf: "one answer's older icons, no key",
  measureTicket: "a ticket's kind, label and minutes from the options, no log",
  selectKeys: "the keys its caller passes, filtered: every hold-out kept unread by --enemy and --several-targets, none printed", routeVariants: "variant labels and verdicts, no log",
  variantReach: "keys for the caller (every hold-out kept unread by a kit reach: kitReachKeys; tests/measure-reach.test.ts) and lines of kit names, readings, decision kinds and counts, no key", variantNeedsPlain: "a boolean",
  unaidedMeasureLines:"counts and mean errors of the development logs' runs its caller passes (measure --unaided never runs a hold-out: unaided.ts refuses one), no key",
  unaidedMovedKeys: "the development keys of the unaided runs its caller passes (never a hold-out's: unaided.ts refuses one)", unaidedSplitLines: "the development logs' unaided runs its caller passes, per part (never a hold-out's: unaided.ts refuses one)",
  slotAnswersOf: "one answer's record", slotField:"a slot's records for its caller", plainRecordSlot: "a plain record's slot for its caller",
  errorText: "an error's message and stack frames, no log", folderRecords: "a folder's record kind and its lines (counts and a folder), no key",
  smallIdentity: "options in words, no key", queueMeasure: "the queue's lines: options, commits, counts and minutes (its helpers above), no key", repointMeasure: "a queued ticket's pid and commits", costs: "seconds per key for its caller", treeReaders: "selectKeys' readers for its caller", snapshotWriter: "a commit and a count", mainBase: "a commit and a count",
  summaryIndex: "the headings of the summary lines its caller passes (written by the printers above), their folders left out", lastMovedLogs: "development keys from moved.json (MovedRecord.moved: the hold-outs as a count)", namedLogs: "options", readVariants: "assumption ids and readings, no key", readVariantLines: "the development logs its caller passes (--variants-read-by names development logs only: selectLogs refuses a hold-out)",
};

describe("the hold-outs' blindness over every printing function (accuracy.ts, measure.ts)", () => {
  it("names every exported function: a printer this test runs, or why it prints no log", () => {
    const fns = [...Object.entries(accuracy), ...Object.entries(measure), ...Object.entries(measureQueue), ...Object.entries(identity)].filter(([, v]) => typeof v === "function").map(([k]) => k);
    const unclassified = fns.filter((k) => !(k in PRINTERS) && !(k in NOT_PRINTERS));
    expect(unclassified, "a new export of scripts/accuracy.ts or measure.ts: add it to PRINTERS (and run it) or NOT_PRINTERS (with why)").toEqual([]);
    expect([...Object.keys(PRINTERS), ...Object.keys(NOT_PRINTERS)].filter((k) => !fns.includes(k))).toEqual([]);
  });

  it("never prints the hold-out's id, in any case, and each printer prints in one at least", () => {
    for (const [name, run] of Object.entries(PRINTERS)) {
      let printed = 0;
      for (const c of cases) {
        const out = texts(run(c));
        printed += out.length;
        expect(out.filter((l) => l.includes(HOLD.slice(8, 16))), `${name}, ${c.name}`).toEqual([]);
      }
      expect(printed, `${name} printed nothing in any case: the cases don't test it`).toBeGreaterThan(0);
    }
  });

  it("a development log is named where it moved (the cases test the printers)", () => {
    const c = cases[1] as (typeof cases)[number];
    expect(accuracy.compare(c.before, c.after).join("\n")).toContain(DEV);
    expect(measure.splitLines([{ label: "p", from: c.before, to: c.after }], c.before, c.after).join("\n")).toMatch(/hold-out/);
  });

  it("isHoldoutKey takes both key forms; pairKey gives allLogs' form", () => {
    expect(accuracy.isHoldoutKey(HK, split)).toBe(true);
    expect(accuracy.isHoldoutKey(accuracy.pairKey(HK), split)).toBe(true);
    expect(accuracy.isHoldoutKey(DK, split)).toBe(false);
    expect([...accuracy.allLogs(base).keys()]).toContain(accuracy.pairKey(HK));
  });

  // Round 20 (the lead): a hold-out's entry carries no operator's own matched / one-sided split, which its moved keys'
  // summed kinds would print as a split of the hold-outs' change.
  // Round 43: nor an operator's signed bias (`bias operator <id>`), which measure prints for them as one aggregate.
  it("a hold-out entry carries neither `share own matched operator` nor `share own one-sided operator` keys, nor `bias operator`", () => {
    const own: Entry = { chr_0001_x: { plain: 1 }, totals: { damage: 1, "share operator chr_0001_x": 50, "share own matched operator chr_0001_x": 0.4, "share own one-sided operator chr_0001_x": 2, "bias operator chr_0001_x": 1.5 } };
    expect(Object.keys(accuracy.holdoutEntry(own).totals ?? {}).sort()).toEqual(["damage", "share operator chr_0001_x"]);
    expect(accuracy.withoutHoldoutOmitted({ a: 1, "share own matched operator x": 2, "bias operator x": 3 })).toEqual({ a: 1 });
    // The committed hold-out snapshot: counted, never printed.
    const stored = accuracy.readSnapshots();
    const holdouts = Object.entries(stored.pending).filter(([k]) => accuracy.isHoldoutKey(k, stored.split));
    expect(holdouts.length).toBeGreaterThan(0);
    const carrying = holdouts.filter(([, x]) => Object.keys(x.totals ?? {}).some((k) => k.startsWith("share own matched operator ") || k.startsWith("share own one-sided operator ") || k.startsWith("bias operator "))).length;
    expect(carrying, "hold-out entries carrying an operator's own split: npm run snapshots:update").toBe(0);
    const dev = Object.entries(stored.pending).filter(([k]) => !accuracy.isHoldoutKey(k, stored.split));
    expect(dev.some(([, x]) => Object.keys(x.totals ?? {}).some((k) => k.startsWith("share own one-sided operator ")))).toBe(true);
  });
});

describe("ripgrep keeps off the hold-outs from the search roots agents type (round 24)", () => {
  // The combo-windows report point 4: `rg -l typhoea tests packages/*/test` listed the hold-out snapshot's name until
  // .ignore's patterns were unanchored (400bb44). Round 24: with several roots ripgrep 14.1 applied the root .ignore to
  // the later ones only sometimes (`rg --files tests fixtures` listed the hold-out logs in 8 runs of 12, 12 of 12 with
  // -j1), so fixtures/.ignore and tests/snapshots/.ignore hold the patterns too. A count only: no path is ever printed.
  it.skipIf(spawnSync("rg", ["--version"]).status !== 0)("lists no hold-out path under tests/ or fixtures/, from one root or several, in any order", () => {
    const root = new URL("..", import.meta.url).pathname;
    const held = (args: string[]) => (spawnSync("rg", args, { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).stdout ?? "").split("\n").filter((p) => p.startsWith("fixtures/holdout/") || p.endsWith("log-verdicts-holdout.json")).length;
    const forms = [["--files", "fixtures"], ["--files", "-j1", "tests", "fixtures"], ["--files", "-j1", "fixtures", "tests"], ["-l", "-j1", "battleId", "tests", "fixtures"], ["-l", "-j1", "plain", "packages", "tests"], ["-l", "plain", "tests/snapshots"], ["--files"]];
    for (const args of forms) expect(held(args), `rg ${args.join(" ")}`).toBe(0);
  });
});

// Round 48 (the round-46-measure report point 3): a count of the hold-outs whose team has a kit is a per-kit split of
// the hold-outs, change or not (docs/design/tests.md "What a hold-out output may say"). A reach measures every hold-out
// whatever its team, so measure.ts asks teamReaches only in kitReachKeys (past its hold-out test) and narrowerLines
// (the development fixtures its caller passes).
// Round 66 (the backlog-after-round-64 point 1, the lead's decision): --enemy measures every hold-out whatever its
// enemy, as a kit's reach does whatever its team, and prints no hold-out count by the enemy fought.
describe("no selection reads a hold-out's enemy", () => {
  it("takes every hold-out in enemyKeys unread, and reads a fixture's enemy only there", () => {
    const keys = ["holdout/h1.json", "holdout/h2.json", "pending/a.json", "pending/b.json"];
    const enemy = (k: string) => {
      if (k.startsWith("holdout/")) throw new Error("a hold-out's fixture read");
      return k === "pending/a.json" ? "eny_0090_wgabyss_hdg011" : "eny_0001_other";
    };
    expect(measure.enemyKeys(keys, ["hdg011"], (k) => k.startsWith("holdout/"), enemy)).toEqual(["holdout/h1.json", "holdout/h2.json", "pending/a.json"]);
  });

  // Round 68 (the round-66-tests-reach report point 3): the run's whole selection is selectKeys, called here with
  // readers that throw on a hold-out's fixture (the source-text match of main's enemyKeys call before).
  it("selects with selectKeys, which reads no hold-out's fixture but for --with's team (round 9's exception)", () => {
    const keys = ["holdout/h1.json", "pending/a.json", "pending/b.json", "verified/c.json"];
    const isHoldout = (k: string) => k.startsWith("holdout/");
    const dev = <T>(f: (k: string) => T) => (k: string): T => {
      if (isHoldout(k)) throw new Error("a hold-out's fixture read");
      return f(k);
    };
    const readers: measure.KeyReaders = {
      holdoutIds: new Set(["h1"]), isHoldout,
      severalTargets: dev((k) => k === "pending/b.json"),
      team: (k) => (k === "pending/a.json" || k === "holdout/h1.json" ? ["chr_0001_x"] : ["chr_0002_y"]),
      enemy: dev((k) => (k === "pending/a.json" ? "eny_0090_wgabyss_hdg011" : "eny_0001_other")),
      operatorName: (op) => (op === "chr_0001_x" ? "Xaihi" : "Yvonne"),
    };
    const sel = (v: Partial<Parameters<typeof measure.selectKeys>[1]>) => measure.selectKeys(keys, { logs: [], with: [], enemy: [], ...v }, readers);
    expect(sel({})).toEqual(keys);
    expect(sel({ enemy: ["hdg011"] })).toEqual(["holdout/h1.json", "pending/a.json"]);
    expect(sel({ "several-targets": true })).toEqual(["pending/b.json"]);
    expect(sel({ with: ["xaihi"] })).toEqual(["holdout/h1.json", "pending/a.json"]);
    expect(sel({ logs: ["b"], enemy: ["other"] })).toEqual(["pending/b.json"]);
    expect(() => sel({ logs: ["h1"] })).toThrow(/names a hold-out log/);
    // main and cachePlan (measure-queue.ts) both select through it: no reader of a fixture's enemy or mark beside it.
    const text = ["../scripts/measure.ts", "../scripts/measure-queue.ts"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
    expect(text.split("\n").filter((l) => /\b(?:enemyOf|severalTargetsOf)\(/.test(l) && !/^const (?:enemyOf|severalTargetsOf) = /.test(l) && !/^ *return \{ holdoutIds, isHoldout, severalTargets: /.test(l))).toEqual([]);
  });
});

describe("no reach reads a hold-out's team", () => {
  it("asks teamReaches only in kitReachKeys, after its hold-out test, and narrowerLines", () => {
    // narrowerLines lives in measure-queue.ts since round 71 (the round-70-measure-records report point 4).
    const text = ["../scripts/measure.ts", "../scripts/measure-queue.ts"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
    const fns = [...text.matchAll(/^(?:export )?(?:async )?function (\w+)\([\s\S]*?^}$/gm)];
    const askers = fns.filter((m) => m[1] !== "teamReaches" && /\bteamReaches\(/.test(m[0])).map((m) => m[1]);
    expect(askers.sort()).toEqual(["kitReachKeys", "narrowerLines"]);
    // Nothing outside a function (a module-level arrow) asks either.
    const outside = fns.reduce((t, m) => t.replace(m[0], ""), text);
    expect(/\bteamReaches\(/.test(outside)).toBe(false);
    expect(fns.find((m) => m[1] === "kitReachKeys")?.[0]).toMatch(/holdout\(k\) \|\| teamReaches\(/);
    expect(measure.kitReachKeys(["holdout/h.json", "pending/a.json"], ["chr_x"], (k) => k.startsWith("holdout/"), (k) => {
      if (k.startsWith("holdout/")) throw new Error("a hold-out's fixture read");
      return JSON.stringify({ team: [{ operator: "chr_y" }] });
    })).toEqual(["holdout/h.json"]);
  });
});
