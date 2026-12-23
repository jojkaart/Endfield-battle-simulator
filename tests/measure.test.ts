// scripts/measure.ts: the log checks measured into scratch/ and compared, nothing tracked written. The full run is
// checked by hand (it takes a minute: "The log verdict snapshots would stay as they are (byte for byte)" on a clean
// tree); here, the selection and the overlay of measured entries on the reference snapshots.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compare, type Snapshots } from "../scripts/accuracy.ts";
import { coveringPeers, peerLines, PEER_WAIT_MAX_MS, ticketAnswers } from "../scripts/measure-queue.ts";
import { errorText, folderRecords, holdsMovedLines, plainRecordSlot, slotAnswersOf, slotField, staleLines, summaryIndex, variantCostLine, routeVariants, variantRoute, variantRoutes, variantWorkLine, type VariantRoute } from "../scripts/measure.ts";
import type { Ticket } from "../scripts/lockqueue.ts";
import { applyFileHunks, diffSections } from "../scripts/measure-totals.ts";
import type { EntryAnswer } from "../scripts/measure-worker.ts";
import { measureTicket, WITH_JOB_UNKNOWN_MIN, measureLabel, smallMeasure, smokeFirstFiles } from "../scripts/measure-queue.ts";
import { defaultReference, exportedNames, extraJobsOf, namedTestsSuffix, rerolledLines, hitChanges, partChanges, movedCount, variantUndoNote, holdChanges, importLinks, interactLines, kindLines, leftOutLines, whiffLines, gatesLines, olderIconLines, olderIconsOf, shutPressesOf, shutPressLines, SHUT_PRESSES_LISTED, measureOptions, mixedPerHit, modifierChange, movedCasts, negativeControl, offsetLines, overlay, patchProblem, pinChange, plainReuse, readingsProblem, referenceNote, selectLogs, sharesLines, splitGroups, splitLines } from "../scripts/measure.ts";
import { headerUsage, wantsHelp } from "../scripts/usage.ts";
import { gateRowKey, type OlderWhy } from "@efsim/logs";

const keys = ["zmdlogs-aaaa11112222.json", "pending/zmdlogs-bbbb11112222.json", "pending/zmdlogs-bbbc11112222.json", "holdout/zmdlogs-cccc11112222.json"];
const holdouts = new Set(["zmdlogs-cccc11112222"]);

// Round 52 (the round-51-holds report point 3): a run of several sections ends with their index, no folder named.
describe("measure's summary index", () => {
  it("indexes each section with its groups' lines by their short names, and nothing for a plain run", () => {
    const hold = ["Hold-out (fixtures", "holdout, holdout.json `holdout`; aggregates only)"].join("/");
    const lines = [
      "data measured: game 1.7",
      "The plain tree (the code at abc, no variant) against the reference:",
      "  Verified (fixtures/): unchanged",
      `  ${hold}: unchanged`,
      "  Development: kit fights: unchanged",
      "",
      "Variant 1 (combo-queue=queue) against the reference (the snapshots at abc): the tree's change and the variant's together (129 logs measured):",
      `  ${hold}: 2 better`,
      "Variant 1 against the plain tree (the same code, no variant): the variant's own effect",
      "  Development (fixtures/pending, holdout.json `development`): 1 worse",
      "Operator bias on the hits they match (packages/logs bias.ts):",
      "  Development (3 operator-fights): mean +0.1%",
    ];
    const index = summaryIndex(lines, "scratch/measure/x/summary.txt");
    expect(index[0]).toMatch(/^Index of scratch\/measure\/x\/summary.txt /);
    expect(index.slice(1)).toEqual([
      "  line 2: The plain tree (the code at abc, no variant) against the reference (groups: Verified 3, Hold-out 4)",
      "  line 7: Variant 1 (combo-queue=queue) against the reference (the snapshots at abc): the tree's change and the variant… (groups: Hold-out 8)",
      "  line 9: Variant 1 against the plain tree (the same code, no variant): the variant's own effect (groups: Development 10)",
      "  line 11: Operator bias on the hits they match (packages/logs bias.ts) (groups: Development 12)",
    ]);
    expect(index.join("\n")).not.toMatch(/fixtures\//);
    expect(summaryIndex(lines.slice(0, 6), "s")).toEqual([]);
  });
});

// Round 54 (the round-52-tools report point 3): which code record a folder gets, decided without a locked run.
describe("measure's folder records", () => {
  const facts = { vi: 0, logs: 10, keys: 10, measured: 10, atCommit: true, patch: false, live: false, base: false, readings: 0, sets: 0, variantPatch: false, variants: 1, ownTree: false, dir: "scratch/measure/t" };
  it("records a complete measure of a commit, and says whether the snapshots move", () => {
    expect(folderRecords(facts, () => true)).toEqual({ record: "commit", lines: ["The log verdict snapshots would stay as they are (byte for byte)."] });
    const moved = folderRecords(facts, () => false);
    expect(moved.record).toBe("commit");
    expect(moved.lines[0]).toMatch(/--from-measure scratch\/measure\/t` before committing/);
    expect(folderRecords({ ...facts, base: true }, () => true).lines).toEqual(["This measure's files can be the snapshots of its code: `npm run snapshots:update -- --from-measure scratch/measure/t` (the tree must hold this code)."]);
  });
  it("records no code for a part of the logs, a reading, --live or a second variant", () => {
    expect(folderRecords({ ...facts, keys: 3 }, () => true)).toEqual({ lines: [] });
    expect(folderRecords({ ...facts, readings: 1 }, () => true).record).toBeUndefined();
    expect(folderRecords({ ...facts, live: true }, () => true).record).toBeUndefined();
    expect(folderRecords({ ...facts, variants: 2 }, () => true).record).toBeUndefined();
  });
  it("records a variant of code alone over every log, its line apart until the record is written", () => {
    const v = folderRecords({ ...facts, vi: 1, variants: 2, variantPatch: true, ownTree: true }, () => true);
    expect(v.record).toBe("variant");
    expect(v.recordLine).toMatch(/^Variant 2's files can be the snapshots of its code: .* with its patch applied/);
    expect(folderRecords({ ...facts, vi: 1, variants: 2, sets: 1, ownTree: true }, () => true).recordLine).toMatch(/its constants applied/);
    expect(folderRecords({ ...facts, vi: 1, variants: 2, variantPatch: true, ownTree: true, measured: 9 }, () => true).record).toBeUndefined();
    expect(folderRecords({ ...facts, vi: 1, variants: 2, readings: 1, ownTree: true }, () => true).record).toBeUndefined();
  });
  it("prints an error with its first frames (round-53-stage report point 2)", () => {
    const text = errorText(new Error("EISDIR: illegal operation on a directory, read"));
    expect(text.split("\n")[0]).toBe("EISDIR: illegal operation on a directory, read");
    expect(text.split("\n").slice(1).length).toBeGreaterThan(0);
    expect(text.split("\n")[1]).toMatch(/^ {2}at /);
    expect(errorText("plain")).toBe("plain");
  });
});

describe("measure's log selection", () => {
  it("takes ids or unique parts of them", () => {
    expect(selectLogs(keys, ["aaaa"], holdouts)).toEqual(["zmdlogs-aaaa11112222.json"]);
    expect(selectLogs(keys, ["zmdlogs-bbbb11112222"], holdouts)).toEqual(["pending/zmdlogs-bbbb11112222.json"]);
  });

  it("refuses an ambiguous part, an unknown log and anything naming a hold-out", () => {
    expect(() => selectLogs(keys, ["bbb"], holdouts)).toThrow(/2 logs match/);
    expect(() => selectLogs(keys, ["dddd"], holdouts)).toThrow(/no development or verified log/);
    expect(() => selectLogs(keys, ["cccc"], holdouts)).toThrow(/hold-out/);
  });

  it("matches a part at an id's start first, inside one only where none starts with it", () => {
    const ks = ["pending/zmdlogs-489c0be3e162.json", "pending/zmdlogs-9c0bb09daff2.json"];
    expect(selectLogs(ks, ["9c0b", "489c"], new Set())).toEqual(["pending/zmdlogs-9c0bb09daff2.json", "pending/zmdlogs-489c0be3e162.json"]);
    expect(selectLogs(ks, ["0be3"], new Set())).toEqual(["pending/zmdlogs-489c0be3e162.json"]);
  });
});

describe("measure's overlay", () => {
  const entry = (plain: number, mismatch: number) => ({ a: { plain, mismatch }, totals: { damage: 1 } });
  const base: Snapshots = {
    verified: { "zmdlogs-aaaa11112222.json": entry(10, 0) },
    pending: { "pending/zmdlogs-bbbb11112222.json": entry(5, 5), "holdout/zmdlogs-cccc11112222.json": entry(3, 3) },
    split: { development: new Set(["zmdlogs-bbbb11112222"]), holdout: holdouts },
  };

  it("puts measured entries in place of the reference's and leaves the rest", () => {
    const after = overlay(base, new Map([["pending/zmdlogs-bbbb11112222.json", entry(8, 2)]]));
    expect(after.pending["pending/zmdlogs-bbbb11112222.json"]).toEqual(entry(8, 2));
    expect(after.pending["holdout/zmdlogs-cccc11112222.json"]).toEqual(entry(3, 3));
    expect(after.verified).toEqual(base.verified);
    expect(compare(base, after).join("\n")).toMatch(/better: pending\/zmdlogs-bbbb11112222\.json \(plain 5 → 8, mismatch 5 → 2\)/);
  });

  it("counts a hold-out's move without naming it", () => {
    const after = overlay(base, new Map([["holdout/zmdlogs-cccc11112222.json", entry(4, 2)]]));
    const text = compare(base, after).join("\n");
    expect(text).toMatch(/Hold-out.*1 better/);
    expect(text).not.toMatch(/cccc/);
  });
  it("gives the mixed logs' mean per-hit error before and after, hold-outs only counted", () => {
    const key = "pending/zmdlogs-bbbb11112222.json";
    const hold = "holdout/zmdlogs-cccc11112222.json";
    const lines = mixedPerHit([key, hold], new Map([[key, { n: 10, meanAbs: 0.4 }], [hold, { n: 5, meanAbs: 0.1 }]]), new Map([[key, { n: 10, meanAbs: 0.15 }], [hold, { n: 5, meanAbs: 0.2 }]]));
    expect(lines[1]).toBe(`  ${key}: 40.00% → 15.00% over 10 hits (closer)`);
    expect(lines[2]).toBe("  hold-out: 0 closer, 1 further, 0 the same");
    expect(lines.join("\n")).not.toMatch(/cccc/);
    expect(mixedPerHit([], new Map(), new Map())).toEqual([]);
  });
});

describe("measure's totals by where the error lives", () => {
  it("averages the shares per group, the hold-outs only as a group, before → after with a base", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    const s = (error: number, matched: number, replayOnly: number, logOnly: number) => ({ error, matched, replayOnly, logOnly });
    const after = new Map([["pending/zmdlogs-bbbb11112222.json", s(-4, -2, 1, -3)], ["holdout/zmdlogs-cccc11112222.json", s(10, 1, 12, -3)]]);
    const before = new Map([["pending/zmdlogs-bbbb11112222.json", s(-8, -6, 1, -3)], ["holdout/zmdlogs-cccc11112222.json", s(10, 1, 12, -3)]]);
    const lines = sharesLines({ after, split, before, beforeLabel: "base x" });
    expect(lines[1]).toBe("  development: 1 fight(s), |error| 8.0 → 4.0%, |matched| 6.0 → 2.0%, replay-only 1.0 → 1.0%, log-only 3.0 → 3.0%, one-sided 0 → 1");
    expect(lines[2]).toBe("  holdout: 1 fight(s), |error| 10.0 → 10.0%, |matched| 1.0 → 1.0%, replay-only 12.0 → 12.0%, log-only 3.0 → 3.0%, one-sided 1 → 1");
    expect(lines.join("\n")).not.toMatch(/cccc/);
    expect(sharesLines({ after: new Map(), split })).toEqual([]);
  });

  it("ranks the one-sided landings by kind per group, the hold-outs by kind only", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222", "zmdlogs-cccd11112222"]) };
    const k = (context: string, nature: string, replay: number, log: number) => ({ context, nature, skill: "basic", replay, log });
    const s = (kinds: (ReturnType<typeof k> & { flagged?: Record<string, number> })[]) => ({ error: 0, matched: 0, replayOnly: 0, logOnly: 0, kinds });
    const after = new Map([
      ["pending/zmdlogs-bbbb11112222.json", s([k("cast tail", "kit hit", 2, 0), k("twin like", "burst", 1, -1)])],
      ["holdout/zmdlogs-cccc11112222.json", s([k("cast tail", "kit hit", 4, 0)])],
      ["holdout/zmdlogs-cccd11112222.json", s([k("no cast", "tick", 1, 0), k("cast tail", "kit hit", 2, 0)])],
    ]);
    const lines = kindLines({ after, split });
    expect(lines.find((l) => l.startsWith("  development, by where they sit "))).toBe("  development, by where they sit (1 fight(s)): 2.00% (+2.00 / 0.00) cast tail; 2.00% (+1.00 / -1.00) twin like");
    expect(lines.find((l) => l.startsWith("  holdout, by where they sit · nature "))).toBe("  holdout, by where they sit · nature (2 fight(s)): 3.00% (+3.00 / 0.00) cast tail · kit hit; 0.50% (+0.50 / 0.00) no cast · tick");
    expect(lines.join("\n")).not.toMatch(/cccc|cccd/);
    expect(kindLines({ after: new Map([["pending/zmdlogs-bbbb11112222.json", { error: 0, matched: 0, replayOnly: 0, logOnly: 0 }]]), split })).toEqual([]);
    // Round 53: a group's stage fights alone, the hold-outs only with HOLDOUT_PART_MIN fights in each category.
    const staged = kindLines({ after, split }, new Set(["pending/zmdlogs-bbbb11112222.json", "holdout/zmdlogs-cccc11112222.json"]));
    expect(staged.find((l) => l.startsWith("  development, by where they sit, its stage fights "))).toBe("  development, by where they sit, its stage fights (1 fight(s)): 2.00% (+2.00 / 0.00) cast tail; 2.00% (+1.00 / -1.00) twin like");
    expect(staged.some((l) => l.startsWith("  holdout, by where they sit, its stage fights"))).toBe(false);
    // Their flags (ShareKind.flagged), each row's share in the replay-only column; none: no line.
    expect(staged.some((l) => l.includes("· flag"))).toBe(false);
    const flagged = new Map([["pending/zmdlogs-bbbb11112222.json", s([{ ...k("cast tail", "kit hit", 2, 0), flagged: { end: 1.5, away: 0.5 } }])]]);
    expect(kindLines({ after: flagged, split }, new Set(flagged.keys())).find((l) => l.includes("· flag"))).toBe("  development, by where they sit · flag, its stage fights (1 fight(s)): 1.50% (+1.50 / 0.00) cast tail · end; 0.50% (+0.50 / 0.00) cast tail · away");
  });

  // Round 43 (cast lengths and time gates): the gates' counts per group, the hold-outs summed, never named.
  it("sums the time gates per group, the hold-outs as one aggregate", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222", "zmdlogs-cccd11112222"]) };
    const g = (early: number) => ({ error: 0, matched: 0, replayOnly: 0, logOnly: 0, gates: { lock: { basic: { n: 10, early }, combo: { n: 2, early: 0 } }, cooldown: { n: 4, early: 1 }, windowShut: { n: 2, shut: early > 1 ? 1 : 0 } } });
    const after = new Map([["pending/zmdlogs-bbbb11112222.json", g(1)], ["holdout/zmdlogs-cccc11112222.json", g(2)], ["holdout/zmdlogs-cccd11112222.json", g(0)]]);
    const before = new Map([["pending/zmdlogs-bbbb11112222.json", g(3)], ["holdout/zmdlogs-cccc11112222.json", g(2)], ["holdout/zmdlogs-cccd11112222.json", g(2)]]);
    const lines = gatesLines({ after, split, before, beforeLabel: "base x" });
    expect(lines[1]).toBe("  development (1 fight(s)): lock basic 3/10 → 1/10, combo 0/2 → 0/2; cooldown early 1/4 → 1/4; combo window shut 1/2 → 0/2");
    expect(lines[2]).toBe("  holdout (2 fight(s)): lock basic 4/20 → 2/20, combo 0/4 → 0/4; cooldown early 2/8 → 2/8; combo window shut 2/4 → 1/4");
    // Round 60 (the round-59-combo-windows report point 1): the presses with an older icon up by class, summed.
    const o = (x: ReturnType<typeof g>, older: { n: number } & Record<string, number>) => ({ ...x, gates: { ...x.gates, older } });
    const withOlder = new Map([["pending/zmdlogs-bbbb11112222.json", o(g(1), { n: 3, "slow-down": 1, other: 2 })], ["holdout/zmdlogs-cccc11112222.json", o(g(2), { n: 2, cooldown: 2 })], ["holdout/zmdlogs-cccd11112222.json", o(g(0), { n: 1, "slow-down": 1 })]]);
    const olderLines = gatesLines({ after: withOlder, split, before: withOlder, beforeLabel: "base x" });
    expect(olderLines[1]).toMatch(/; older icon up 3 → 3 \(inside one slow-down 1 → 1, other 2 → 2\)$/);
    expect(olderLines[2]).toMatch(/; older icon up 3 → 3 \(inside one slow-down 1 → 1, opened inside its cooldown 2 → 2\)$/);
    expect(lines.join("\n")).not.toMatch(/cccc|cccd/);
    expect(gatesLines({ after: new Map([["pending/zmdlogs-bbbb11112222.json", { error: 0, matched: 0, replayOnly: 0, logOnly: 0 }]]), split })).toEqual([]);
    // Round 60 (the round-59-combo-windows report point 8): a variant section names its after side, not "measured".
    expect(lines[0]).toMatch(/, base x → measured:$/);
    expect(gatesLines({ after, split, before, beforeLabel: "the plain tree", afterLabel: "variant 1 (a=b)" })[0]).toMatch(/, the plain tree → variant 1 \(a=b\):$/);
    expect(rerolledLines([{ key: "pending/zmdlogs-bbbb11112222.json", ref: { n: 1, hash: "a" }, now: { n: 1, hash: "b" } }], [], { beforeLabel: "the plain tree", afterLabel: "variant 2 (c=d)" })[0]).toMatch(/the plain tree → variant 2 \(c=d\):$/);
  });

  // Round 56 (the round-55-typhoeus-team report point 6): which development presses a change turned shut or open, from
  // the answers' kept gates records; a hold-out never named.
  it("names the development combo presses whose window turned, at most SHUT_PRESSES_LISTED, then a count", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    // Round 58 (the round-56-cli-paperwork report point 3): each row's own key (GateRow.key), a row kept before it keyed
    // by gateRowKey, the same.
    const rows = [
      { kind: "combo", operator: "chr_0034_typhoea", frame: 784, window: false },
      { key: gateRowKey({ operator: "chr_0034_typhoea", frame: 900 }), kind: "combo", operator: "chr_0034_typhoea", frame: 900, window: false },
      { kind: "combo", operator: "chr_0034_typhoea", frame: 1604, window: true },
      { kind: "battle", operator: "chr_0034_typhoea", frame: 30 },
    ];
    expect(shutPressesOf({ gates: rows })).toEqual(["chr_0034_typhoea@784", "chr_0034_typhoea@900"]);
    expect(shutPressesOf(undefined)).toBeUndefined();
    const D = "pending/zmdlogs-bbbb11112222.json";
    const H = "holdout/zmdlogs-cccc11112222.json";
    const after = new Map([[D, ["chr_0034_typhoea@784", "chr_0034_typhoea@1604"]], [H, ["chr_0034_typhoea@90"]]]);
    const before = new Map([[D, ["chr_0034_typhoea@1604", "chr_0034_typhoea@2000"]], [H, []]]);
    const names = new Map([["chr_0034_typhoea", "Typhoeus"]]);
    expect(shutPressLines({ after, before, split, beforeLabel: "the plain tree" }, names)).toEqual([
      "  development combo presses whose window turned (the plain tree → measured, from the logs' kept gates records): 1 shut, 1 open:",
      "    bbbb 26.13 s Typhoeus: open → shut",
      "    bbbb 66.67 s Typhoeus: shut → open",
    ]);
    expect(shutPressLines({ after, split })).toEqual([]);
    expect(shutPressLines({ after: before, before, split })).toEqual([]);
    // Round 60 (the round-59-combo-windows report point 1): the older icons by class and operator, from the rows' why.
    const icons = (older: string[], why: OlderWhy[]) => ({ icons: { older, newer: [], why } });
    expect(olderIconsOf({ gates: [icons(["chr_0035_liino", "chr_0034_typhoea"], ["other", "cooldown"]), icons(["chr_0035_liino"], ["slow-down"]), {}] })).toEqual(["other:chr_0035_liino", "slow-down:chr_0035_liino"]);
    expect(olderIconsOf({ gates: [{ icons: { older: ["chr_0035_liino"], newer: [] } }] })).toBeUndefined();
    const was = new Map([[D, ["other:chr_0035_liino", "other:chr_0035_liino", "cooldown:chr_0034_typhoea"]], [H, ["other:chr_0035_liino"]]]);
    const now = new Map([[D, ["other:chr_0035_liino", "cooldown:chr_0034_typhoea"]], [H, []]]);
    expect(olderIconLines({ after: now, before: was, split, beforeLabel: "the plain tree", afterLabel: "variant 1 (x=y)" }, new Map([["chr_0035_liino", "Liino"]]))).toEqual(["  development older icons up at a press, by class and the older icon's operator (the plain tree → variant 1 (x=y), the ones that moved, from the logs' kept gates records): other Liino 2 → 1"]);
    expect(olderIconLines({ after: was, before: was, split })).toEqual([]);
    const many = new Map([[D, Array.from({ length: SHUT_PRESSES_LISTED + 3 }, (_, i) => `chr_0034_typhoea@${i * 30}`)]]);
    const lines = shutPressLines({ after: many, before: new Map([[D, []]]), split }, names);
    expect(lines[0]).toMatch(/: 23 shut, 0 open; the first 20:$/);
    expect(lines.at(-1)).toBe("    … 3 more");
  });

  // Round 40 (the backlog-after-round-36 point 3): the whiff verdicts' shares, the hold-outs as means and counts only.
  it("sums the replay-only rows by whiff verdict per group, naming only the development fights that moved", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222", "zmdlogs-cccd11112222"]) };
    const w = (landed: number, whiff: number) => ({ error: 0, matched: 0, replayOnly: 0, logOnly: 0, whiff: { landed: { n: 1, share: landed }, whiff: { n: 2, share: whiff }, undecided: { n: 0, share: 0 } } });
    const after = new Map([["pending/zmdlogs-bbbb11112222.json", w(1, 0.5)], ["holdout/zmdlogs-cccc11112222.json", w(2, 1)], ["holdout/zmdlogs-cccd11112222.json", w(4, 3)]]);
    const before = new Map([["pending/zmdlogs-bbbb11112222.json", w(1, 0.2)], ["holdout/zmdlogs-cccc11112222.json", w(2, 0)], ["holdout/zmdlogs-cccd11112222.json", w(4, 3)]]);
    const lines = whiffLines({ after, split, before, beforeLabel: "base x" });
    expect(lines[1]).toBe("  development (1 fight(s)): landed 1.00 → 1.00% (1 → 1), whiff 0.20 → 0.50% (2 → 2), undecided 0.00 → 0.00% (0 → 0); moved: bbbb whiff 0.20 → 0.50%");
    expect(lines[2]).toBe("  holdout (2 fight(s)): landed 3.00 → 3.00% (2 → 2), whiff 1.50 → 2.00% (4 → 4), undecided 0.00 → 0.00% (0 → 0)");
    expect(lines.join("\n")).not.toMatch(/cccc|cccd/);
    expect(whiffLines({ after: new Map([["pending/zmdlogs-bbbb11112222.json", { error: 0, matched: 0, replayOnly: 0, logOnly: 0 }]]), split })).toEqual([]);
    // Round 49: of the whiffs, those totals-whiffs `left-out` took out of the totals (Shares.leftOut's `whiff`).
    const out = (x: ReturnType<typeof w>, share: number) => ({ ...x, leftOut: [{ reason: "whiff", landings: 1, share }] });
    const left = new Map([["pending/zmdlogs-bbbb11112222.json", out(w(1, 0.5), 0.3)], ["holdout/zmdlogs-cccc11112222.json", out(w(2, 1), 1)], ["holdout/zmdlogs-cccd11112222.json", w(4, 3)]]);
    const withLeft = whiffLines({ after: left, split, before, beforeLabel: "base x" });
    expect(withLeft[1]).toBe("  development (1 fight(s)): landed 1.00 → 1.00% (1 → 1), whiff 0.20 → 0.50% (2 → 2), undecided 0.00 → 0.00% (0 → 0); whiffs left out of the totals 0.00 → 0.30% (0 → 1); moved: bbbb whiff 0.20 → 0.50%");
    expect(withLeft[2]).toBe("  holdout (2 fight(s)): landed 3.00 → 3.00% (2 → 2), whiff 1.50 → 2.00% (4 → 4), undecided 0.00 → 0.00% (0 → 0); whiffs left out of the totals 0.00 → 0.50% (0 → 1)");
  });

  // Round 40 (the backlog-after-round-36 point 2): what the totals leave out by damage alone, per reason.
  it("lists the totals' damage-only leave-outs per group and reason, the hold-outs as means and counts only", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    const s = (share?: number) => ({ error: 0, matched: 0, replayOnly: 0, logOnly: 0, ...(share !== undefined ? { leftOut: [{ reason: "opening", landings: 12, share }] } : {}) });
    const after = new Map([["pending/zmdlogs-bbbb11112222.json", s(1.5)], ["holdout/zmdlogs-cccc11112222.json", s(0.5)]]);
    const before = new Map([["pending/zmdlogs-bbbb11112222.json", s()], ["holdout/zmdlogs-cccc11112222.json", s()]]);
    const lines = leftOutLines({ after, split, before, beforeLabel: "the plain tree" });
    expect(lines[1]).toBe("  development, opening: 0.00 → 1.50% (0 → 12 landing(s) in 0 → 1 fight(s)): bbbb 1.50%");
    expect(lines[2]).toBe("  holdout, opening: 0.00 → 0.50% (0 → 12 landing(s) in 0 → 1 fight(s))");
    expect(lines.join("\n")).not.toMatch(/cccc/);
    expect(leftOutLines({ after: before, split, before })).toEqual([]);
  });

  // Round 27 (the shielded-slugs report point 3): 7b54's +2.7 → −5.9% was an offset undone, not a wrong rule.
  it("names the offset a change undid in a development fight that got worse while its one-sided gross fell", () => {
    const split = { development: new Set(["zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    const k = (context: string, nature: string, replay: number, log: number) => ({ context, nature, skill: "battle", replay, log });
    const s = (error: number, shielded: number) => ({ error, matched: 1, replayOnly: shielded, logOnly: -5, kinds: [k("shielded", "kit hit", shielded, 0), k("twin like", "kit hit", 0, -5)] });
    const before = new Map([["pending/zmdlogs-bbbb11112222.json", s(2.7, 8)], ["holdout/zmdlogs-cccc11112222.json", s(1, 8)]]);
    const after = new Map([["pending/zmdlogs-bbbb11112222.json", s(-5.9, 0)], ["holdout/zmdlogs-cccc11112222.json", s(-9, 0)]]);
    const lines = offsetLines(after, split, before);
    expect(lines[1]).toBe("  pending/zmdlogs-bbbb11112222.json: |error| 2.7 → 5.9% while its one-sided gross fell 13.0 → 5.0%: offset undone: replay-only shielded · kit hit -8.00 points no longer offsets log-only twin like · kit hit -5.00");
    expect(lines.join("\n")).not.toMatch(/cccc/);
    expect(offsetLines(before, split, before)).toEqual([]);
    // Round 35 (the round-37-several-targets report point 2): the snapshots' share keys, no kinds (snapshots:update).
    const bare = (m: typeof before) => new Map([...m].map(([key, { kinds: _, ...x }]) => [key, x]));
    expect(offsetLines(bare(after), split, bare(before))).toEqual([lines[0], "  pending/zmdlogs-bbbb11112222.json: |error| 2.7 → 5.9% while its one-sided gross fell 13.0 → 5.0%: offset undone: replay-only 8.0 → 0.0% no longer offsets log-only -5.0%"]);
  });
});

describe("measure --hits", () => {
  it("lists the hits whose verdict changed, counted by change, a few examples each", () => {
    const before = new Map([["pending/zmdlogs-a.json", [[1000, "op", "attack1", "plain", 1] as const, [2500, "op", "skill", "mismatch", 1.2] as const, [3000, "op", "skill", "mismatch", 1.3] as const]]]);
    const after = new Map([["pending/zmdlogs-a.json", [[1000, "op", "attack1", "plain", 1] as const, [2500, "op", "skill", "plain", 1] as const, [3000, "op", "skill", "assumed", 1] as const]]]);
    const { summary, full } = hitChanges(["pending/zmdlogs-a.json"], before, after, 1);
    expect(summary[1]).toBe("  pending/zmdlogs-a.json: 2 hits: mismatch → plain 1, mismatch → assumed 1");
    expect(summary).toContain("    2.50 s op skill: mismatch ×1.200 → plain ×1.000");
    expect(full).toHaveLength(3);
    expect(hitChanges([], before, after).summary).toEqual(["Hits whose verdict changed (--hits; development logs whose entry moved): none (no development log's entry moved)"]);
  });
});

// Round 25: a measure's job name in the lock's history by its shape, so its estimate is its kind's.
describe("measure's job name in the test lock's history", () => {
  it("names the shape: split, variants, some logs, hits", () => {
    expect(measureLabel(["--base", "HEAD"])).toBe("measure.ts");
    expect(measureLabel(["--variant-patch", "x.diff", "--hits"])).toBe("measure.ts variants hits");
    expect(measureLabel(["--with", "Si"])).toBe("measure.ts some logs");
    expect(measureLabel(["--split", "files"])).toBe("measure.ts split");
    expect(measureLabel(["--base", "HEAD", "--unaided"])).toBe("measure.ts unaided");
  });

  // Round 70 (the round-68-unaided report point 5): an --unaided run whose other answers are kept is a short job
  // estimated from its unaided work until its label has runs; anything else left keeps measure's own estimate.
  it("estimates an unaided-only run from its work until its label has recorded runs", () => {
    const work = { jobs: 400, found: 212, left: 240, unaidedLeft: 240, workers: 3 };
    const t = measureTicket(["--base", "HEAD", "--unaided"], [], work);
    expect(t).toMatchObject({ kind: "short", label: "measure.ts unaided", expected: (80 + 30) * 1000 });
    expect(t.lines[0]).toMatch(/only the unaided runs are left \(212 of 400 answers kept\): a short job expected ~2 min/);
    expect(measureTicket(["--unaided"], [{ key: "short:measure.ts unaided", ms: 4 * 60_000 }], work)).toEqual({ kind: "short", label: "measure.ts unaided", lines: [] });
    expect(measureTicket(["--unaided"], [], { ...work, left: 300 })).toEqual({ kind: "short", label: "measure.ts unaided", lines: [] });
    expect(measureTicket(["--unaided"], [], null)).toEqual({ kind: "short", label: "measure.ts unaided", lines: [] });
  });

  // Round 70 (the round-69-cast-locks report point 1): a timeline/ or assumptions.ts change plays the examples first.
  it("plays the examples first for a change to the engine's timing rules", () => {
    expect(smokeFirstFiles(["packages/engine/src/timeline/clock.ts", "packages/engine/src/assumptions.ts", "packages/engine/src/replay-assumptions.ts", "packages/logs/src/replayrun.ts", ""])).toEqual(["packages/engine/src/timeline/clock.ts", "packages/engine/src/assumptions.ts"]);
    expect(measureOptions(["--no-smoke-first"]).values["smoke-first"]).toBe(false);
    expect(measureOptions([]).values["smoke-first"]).toBe(true);
  });
});

// Round 25 (the lost-crits report point 1): a totals-only move named by its landings.
describe("measure --hits: the counted landings whose damage moved", () => {
  it("pairs the landings by operator, key, frame and n-th, and lists the largest moves, one-sided ones included", () => {
    const k = "pending/zmdlogs-a.json";
    const before = new Map([[k, [["si", "s/burst", 300, 20000, null], ["si", "s/hit", 30, 100, 1000], ["si", "s/hit", 30, 100, 1000], ["ar", "a/hit", 60, 50, 2000]] as const]]);
    const after = new Map([[k, [["si", "s/burst", 300, 23000, null], ["si", "s/hit", 30, 100, 1000], ["si", "s/hit", 30, 140, 1000], ["xa", "x/hit", 90, 7, null]] as const]]);
    const { summary, full } = partChanges([k], before, after, 2);
    expect(summary).toEqual([
      "Counted landings of the totals whose damage moved most, per log whose entry moved (--hits; enginecheck.ts fightTotals' parts: a totals-only move's landings, a replay-only or recorded one included):",
      `  ${k}: 4 counted landing(s) moved, net +2997`,
      "    10.00 s si s/burst: 20000 → 23000 (+3000), no logged hit of its own",
      "    2.00 s ar a/hit: 50 → - (-50), its logged hit at 2.00 s",
      "    … 2 more (hits.txt)",
    ]);
    expect(full).toHaveLength(5);
    expect(partChanges([k], before, before).summary).toEqual([]);
  });
});

describe("measure --hits: the hidden holds that moved", () => {
  it("pairs the units by their place in the total and lists those placed elsewhere, new or gone", () => {
    const u = (mid: number, early = mid - 1000, late = mid + 1000) => ({ mid, early, late });
    const k = "pending/zmdlogs-a.json";
    const { summary, full } = holdChanges([k, "pending/zmdlogs-b.json"], new Map([[k, [u(10000), u(45200)]]]), new Map([[k, [u(10020), u(52100), u(60000)]]]));
    expect(summary).toEqual([
      "Hidden holds of the logs whose entry moved (--hits; zmdlogs holds' units: placed (earliest–latest), s; the bounds that set a moved unit's earliest or latest, where they changed: holds --verbose's pins):",
      `  ${k}: hidden holds 2 → 3 units (1.02 → 1.54 s), 2 placed elsewhere or new or gone`,
      "    unit 2: 45.20 (44.20–46.20) → 52.10 (51.10–53.10) s",
      "    unit 3: - → 60.00 (59.00–61.00) s",
    ]);
    expect(full).toHaveLength(3);
    expect(holdChanges([k], new Map([[k, [u(1)]]]), new Map([[k, [u(1)]]])).summary[1]).toMatch(/placed as before$/);
    expect(holdChanges([k], new Map(), new Map()).summary).toEqual([]);
  });

  it("names the bounds that set a moved unit's earliest or latest where they changed (round 15)", () => {
    const x = { mid: 68500, early: 60000, late: 70000, earlyBy: ["run Wolven Blood final 60.10–65.20"], lateBy: ["tick Combustion 10→20"] };
    const y = { mid: 98500, early: 90000, late: 100000, earlyBy: ["run Wolven Blood final 60.10–70.20"], lateBy: ["tick Combustion 10→20"] };
    expect(pinChange(x, y)).toBe("; earliest held back by +run Wolven Blood final 60.10–70.20, −run Wolven Blood final 60.10–65.20");
    expect(pinChange({ mid: 1, early: 0, late: 2 }, y)).toBe("");
    const k = "pending/zmdlogs-c4f3.json";
    expect(holdChanges([k], new Map([[k, [x]]]), new Map([[k, [y]]])).summary[2]).toMatch(/^ {4}unit 1: 68\.50 .* s; earliest held back by \+run Wolven Blood final 60\.10–70\.20/);
  });
});

describe("measure --hits: the modifiers that moved at a hit", () => {
  it("names the kit buffs gone, new and changed in value", () => {
    expect(modifierChange(["a:x dmg 0.3", "b:y atk 0.1"], ["b:y atk 0.2", "c:z dmg 0.1"])).toBe(" [modifiers: −a:x dmg 0.3; +c:z dmg 0.1; b:y atk 0.1 → 0.2]");
    expect(modifierChange(["a:x dmg 0.3"], ["a:x dmg 0.3"])).toBe("");
    expect(modifierChange(undefined, ["a:x dmg 0.3"])).toBe("");
  });
});

describe("measure's negative control", () => {
  it("flags a verified log's chance matches over 1% of its judged hits (at least 1), as test:logs would fail", () => {
    const lines = negativeControl(new Map([
      ["zmdlogs-a.json", [{ factor: 0.97, matches: 1, judged: 50 }, { factor: 1.03, matches: 0, judged: 50 }]],
      ["zmdlogs-b.json", [{ factor: 0.97, matches: 34, judged: 167 }, { factor: 1.03, matches: 2, judged: 167 }]],
    ]));
    expect(lines[0]).toMatch(/over the bound: zmdlogs-b\.json ×0\.97$/);
    expect(lines[1]).toBe("  zmdlogs-a.json: ×0.97 1, ×1.03 0 of 50 judged (bound 1)");
    expect(lines[2]).toBe("  zmdlogs-b.json: ×0.97 34 !, ×1.03 2 of 167 judged (bound 2)");
  });
});

describe("measure --changed placement", () => {
  it("names the casts placed only before and only now", () => {
    const lines = movedCasts(["a.json", "b.json"], new Map([["a.json", ["1.00 s op skill", "2.00 s op combo", "9.00 s op ult"]], ["b.json", ["1.00 s op skill"]]]), new Map([["a.json", ["1.00 s op skill", "2.10 s op combo", "20.00 s op ult"]], ["b.json", ["1.00 s op skill"]]]));
    expect(lines).toEqual(["  a.json: 1 cast(s) moved, 1 only before, 1 only now", "    ~ 2.00 s op combo → 2.10 s", "    - 9.00 s op ult", "    + 20.00 s op ult", "  b.json: the same casts; some hits moved between them"]);
  });
});

describe("measure --patch without --at (physical-statuses report point 1)", () => {
  it("refuses, before queueing, a diff the working tree already has, naming --at; passes one that applies", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-measure-patch-"));
    try {
      const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
      git("init", "-q");
      writeFileSync(join(dir, "a.txt"), "one\n");
      git("add", "a.txt");
      git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "a");
      writeFileSync(join(dir, "a.txt"), "two\n");
      writeFileSync(join(dir, "in-tree.diff"), git("diff"));
      expect(patchProblem(["--patch", join(dir, "in-tree.diff")], dir)).toMatch(/already in the working tree .*--at <the commit before it>/);
      expect(patchProblem(["--at", "HEAD", "--patch", join(dir, "in-tree.diff")], dir)).toBeNull();
      git("checkout", "-q", "a.txt");
      expect(patchProblem(["--patch", join(dir, "in-tree.diff")], dir)).toBeNull();
      writeFileSync(join(dir, "a.txt"), "three\n");
      expect(patchProblem(["--patch", join(dir, "in-tree.diff")], dir)).toMatch(/doesn't apply/);
      expect(patchProblem(["--logs", "0c14"], dir)).toBeNull();
      // Round 22: each --variant-patch is checked the same way.
      expect(patchProblem(["--variant-patch", join(dir, "in-tree.diff")], dir)).toMatch(/--variant-patch .*doesn't apply/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("measure --split (round 11: which part of a change moved a log)", () => {
  const entry = (plain: number, mismatch: number) => ({ a: { plain, mismatch }, totals: { damage: 1 } });
  const dev = "pending/zmdlogs-bbbb11112222.json";
  const dev2 = "pending/zmdlogs-bbbc11112222.json";
  const hold = "holdout/zmdlogs-cccc11112222.json";
  const base: Snapshots = {
    verified: {},
    pending: { [dev]: entry(5, 5), [dev2]: entry(5, 5), [hold]: entry(3, 3) },
    split: { development: new Set(["zmdlogs-bbbb11112222", "zmdlogs-bbbc11112222"]), holdout: holdouts },
  };

  it("parts the changed files by --group prefixes, the rest one each, docs and tests left out, hold-outs by count", () => {
    const files = ["packages/logs/src/logcasts.ts", "packages/logs/src/buffreplay.ts", "packages/data/kits/x.json", "docs/journal.md", "tests/a.test.ts", "fixtures/holdout/zmdlogs-cccc11112222.json"];
    const parts = splitGroups(files, ["packages/logs/src/logcasts.ts,packages/data/kits"]);
    expect(parts.map((p) => p.label)).toEqual(["packages/logs/src/logcasts.ts, packages/data/kits", "packages/logs/src/buffreplay.ts", "fixtures/holdout/ (1 file(s))"]);
    expect(parts[0]?.files).toEqual(["packages/logs/src/logcasts.ts", "packages/data/kits/x.json"]);
    expect(parts.map((p) => p.label).join(" ")).not.toMatch(/cccc/);
  });

  it("puts files that import another changed file's new export in one part (round 16, slots-and-paths report point 3)", () => {
    const files = [
      { path: "packages/engine/src/timeline/paths.ts", text: "export function old() {}\nexport function pathTwin() {}\n", baseText: "export function old() {}\n" },
      { path: "packages/engine/src/timeline/drivers.ts", text: 'import { old, pathTwin } from "./paths.ts";\n', baseText: 'import { old } from "./paths.ts";\n' },
      { path: "packages/logs/src/castassembly.ts", text: 'import { pathTwin, type X } from "@efsim/engine";\n', baseText: "" },
      { path: "packages/logs/src/views.ts", text: 'import { old } from "@efsim/engine";\n', baseText: 'import { old } from "@efsim/engine";\n' },
    ];
    expect(importLinks(files)).toEqual([["packages/engine/src/timeline/drivers.ts", "packages/engine/src/timeline/paths.ts", "packages/logs/src/castassembly.ts"]]);
    const parts = splitGroups(files.map((f) => f.path), [], undefined, importLinks(files));
    expect(parts.map((p) => p.files)).toEqual([["packages/engine/src/timeline/paths.ts", "packages/engine/src/timeline/drivers.ts", "packages/logs/src/castassembly.ts"], ["packages/logs/src/views.ts"]]);
    expect(parts[0]?.label).toMatch(/\(linked by a new export\)$/);
    expect([...exportedNames("export const a = 1;\nexport interface B {}\nexport { c as d, type E };\n")]).toEqual(["a", "B", "d", "E"]);
  });

  it("with --only, two parts: the named files and every other code file (hold-outs named by count only)", () => {
    const files = ["packages/logs/src/logcasts.ts", "packages/logs/src/buffreplay.ts", "packages/data/kits/x.json", "docs/journal.md", "fixtures/holdout/zmdlogs-cccc11112222.json"];
    const parts = splitGroups(files, [], "packages/logs/src/logcasts.ts");
    expect(parts.map((p) => p.files)).toEqual([["packages/logs/src/logcasts.ts"], ["packages/logs/src/buffreplay.ts", "packages/data/kits/x.json", "fixtures/holdout/zmdlogs-cccc11112222.json"]]);
    expect(parts.map((p) => p.label).join(" ")).not.toMatch(/cccc/);
    expect(() => splitGroups(files, [], "scripts/")).toThrow(/--only scripts\/: no changed code file under it/);
  });

  it("gives each part's moves, then the logs no part moved alone, hold-outs only counted", () => {
    const whole = overlay(base, new Map([[dev, entry(8, 2)], [dev2, entry(6, 4)], [hold, entry(4, 2)]]));
    const partA = overlay(base, new Map([[dev, entry(8, 2)]]));
    const partB = overlay(base, new Map([[hold, entry(4, 2)]]));
    const text = splitLines([{ label: "a.ts alone", from: base, to: partA }, { label: "b.ts alone", from: base, to: partB }], base, whole).join("\n");
    expect(text).toMatch(/Part 1: a\.ts alone\n(.*\n)*? {4}better: pending\/zmdlogs-bbbb11112222\.json/);
    expect(text).toMatch(/Part 2: b\.ts alone/);
    expect(text).toMatch(/by no part alone \(parts acting together\): pending\/zmdlogs-bbbc11112222\.json$/m);
    expect(text).not.toMatch(/cccc/);
    const both = splitLines([{ label: "all", from: base, to: whole }], base, whole).join("\n");
    expect(both).toMatch(/Every log the whole change moved, some part moved alone\./);
  });

  it("says first when the snapshots compared against weren't written by that commit's code", () => {
    expect(referenceNote("HEAD", { commit: "c6f1874aaaaaaa", changed: 0 })).toEqual([]);
    expect(referenceNote("HEAD", { commit: "c6f1874aaaaaaa", changed: 3 })[0]).toMatch(/^Reference: the snapshots at HEAD were written by c6f1874aa's code, and 3 code file\(s\) changed since.*`--base HEAD`/);
  });

  it("measures the merge base with main as --base when the snapshots aren't its code's own (round 15)", () => {
    const writer = { commit: "c6f1874aaaaaaa", changed: 51 };
    expect(defaultReference("HEAD", { ...writer, changed: 0 }, null)).toEqual({ lines: [] });
    // The branch's own commits since the snapshots: they are the change measured.
    const own = defaultReference("HEAD", writer, { commit: "4569c99bbbbbbb", changedFromWriter: 0 });
    expect(own.base).toBeUndefined();
    expect(own.lines[0]).toMatch(/code's own at the merge base with main \(4569c99bb/);
    // Main's unmeasured merges: the merge base's code is the reference.
    const stale = defaultReference("HEAD", writer, { commit: "4569c99bbbbbbb", changedFromWriter: 51 });
    expect(stale.base).toBe("4569c99bbbbbbb");
    expect(stale.lines[0]).toMatch(/51 code file\(s\) changed from it to the merge base with main.*--against-snapshots/);
    // No main branch: the note alone.
    expect(defaultReference("HEAD", writer, null).lines[0]).toMatch(/^Reference: the snapshots at HEAD were written by/);
    expect(measureOptions(["--against-snapshots"]).values["against-snapshots"]).toBe(true);
  });
});

describe("measures that moved the same logs (interactLines; cooldown-clock report point 1)", () => {
  it("names the development logs an earlier measure moved too, the hold-outs as counts, and ignores later or old ones", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-measure-"));
    try {
      const run = (name: string, queued: string, moved: string[], holdouts: number) => {
        mkdirSync(join(root, name));
        writeFileSync(join(root, name, "moved.json"), JSON.stringify({ queued, code: `code ${name}`, moved, holdouts }));
      };
      run("earlier", "2026-11-25T10:00:00.000Z", ["zmdlogs-b7b3762d5da8.json", "pending/zmdlogs-aaaa11112222.json"], 2);
      run("later", "2026-11-25T12:00:00.000Z", ["zmdlogs-b7b3762d5da8.json"], 0);
      run("old", "2026-11-24T08:00:00.000Z", ["zmdlogs-b7b3762d5da8.json"], 0);
      mkdirSync(join(root, "mine"));
      const lines = interactLines(join(root, "mine"), { queued: "2026-11-25T11:00:00.000Z", code: "mine", moved: ["zmdlogs-b7b3762d5da8.json"], holdouts: ["holdout/x"] });
      expect(lines).toHaveLength(2);
      expect(lines[1]).toBe("  earlier (queued 2026-11-25T10:00:00.000Z, code earlier): zmdlogs-b7b3762d5da8; hold-outs moved: 1 here, 2 there");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("measure's options before the queue (round 13, damage-factors report point 2)", () => {
  it("refuses an unknown option, a bad value or a missing patch without the code or git", () => {
    expect(() => measureOptions(["--bogus"])).toThrow(/Unknown option '--bogus'/);
    expect(() => measureOptions(["--workers", "0"])).toThrow(/--workers/);
    expect(() => measureOptions(["--split", "kits"])).toThrow(/--split takes files, commits or hunks/);
    expect(() => measureOptions(["--assume", "no-equals"])).toThrow(/<id>=<reading>/);
    expect(() => measureOptions(["--patch", "scratch/no-such.diff"])).toThrow(/no such file/);
    expect(measureOptions(["--logs", "db87", "--hits"]).values.hits).toBe(true);
  });

  // Round 22 (the needed-pairing report point 3): several patches on one base in one queue slot and one base run.
  it("takes each --variant-patch as a variant of its own, readings beside it, not with --patch", async () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-measure-vpatch-"));
    try {
      const [a, b] = [join(dir, "a.diff"), join(dir, "b.diff")];
      writeFileSync(a, "");
      writeFileSync(b, "");
      const { values } = measureOptions(["--variant", "hidden-holds=none", "--variant-patch", a, "--variant-patch", b]);
      expect(values.variant).toEqual(["hidden-holds=none", `patch:${a}`, `patch:${b}`]);
      expect(await readingsProblem(values)).toBeNull();
      expect(() => measureOptions(["--variant-patch", a, "--patch", b])).toThrow(/not with --patch/);
      expect(() => measureOptions(["--variant-patch", join(dir, "none.diff")])).toThrow(/no such file/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks the readings against the registered assumptions", async () => {
    expect(await readingsProblem({ assume: ["stagger-holds=combos"], variant: ["hidden-holds=none,enemy-away=counted"] })).toBeNull();
    expect(await readingsProblem({ assume: ["no-such=x"], variant: [] })).toMatch(/no kit or engine rule has an assumption no-such/);
    expect(await readingsProblem({ assume: [], variant: ["stagger-holds=nope"] })).toMatch(/stagger-holds has no reading nope \(none, combos/);
    // A timer reading's free value inside its numeric range is a reading (EngineAssumption.numeric, round 68).
    expect(await readingsProblem({ assume: ["teammate-pause=5.2s"], variant: ["teammate-start=2s"] })).toBeNull();
    expect(await readingsProblem({ assume: ["teammate-pause=40s"], variant: [] })).toMatch(/teammate-pause has no reading 40s \(.*any 0s–12s\)/);
  });

  it("prints the header's usage for --help", () => {
    expect(wantsHelp(["--logs", "x", "-h"])).toBe(true);
    const usage = headerUsage(join(import.meta.dirname, "../scripts/measure.ts"));
    expect(usage).toMatch(/^Usage: node scripts\/measure\.ts \[options\]/);
    expect(usage).toMatch(/--help, -h/);
    expect(headerUsage(join(import.meta.dirname, "../scripts/snapshots.ts"))).toMatch(/^Usage: node scripts\/snapshots\.ts/);
  });
});

describe("measure --plain-from", () => {
  const code = { commit: "c1", packages: "p1", scripts: "s1", fixtures: "f1" };
  const rec = { code, assume: { a: "x" }, keys: ["pending/b.json", "pending/a.json"], entries: {} };
  it("reuses an earlier run's plain tree only for the same code, readings and logs", () => {
    expect(plainReuse(rec, { code: { ...code, commit: "c2" }, assume: { a: "x" }, keys: ["pending/a.json", "pending/b.json"] })).toEqual({ ok: true, codeOnly: false, why: "the same code, readings and logs" });
    const code2 = plainReuse(rec, { code: { ...code, packages: "p2" }, assume: { a: "x" }, keys: rec.keys });
    expect(code2).toEqual({ ok: false, codeOnly: true, why: "the code in packages/ differs from that run's (c1)" });
    const other = plainReuse(rec, { code: { ...code, fixtures: "f2" }, assume: {}, keys: rec.keys });
    expect(other.ok || other.codeOnly).toBe(false);
    expect(other.why).toBe("other --assume readings; the fixtures differ");
    expect(() => measureOptions(["--plain-from", "scratch"])).toThrow(/goes with --variant/);
    expect(() => measureOptions(["--trust-plain"])).toThrow(/goes with --plain-from/);
  });
});

describe("measure --variant: the section against the reference (round 24)", () => {
  it("says when the variant undoes the tree's change (the overlap-clock report point 1: an unindented \"No log's verdicts moved\" read as the plain tree's)", () => {
    const e = (plain: number) => ({ plain } as unknown as Parameters<typeof overlay>[0]["verified"][string]);
    const snap = (v: Record<string, number>) => ({ verified: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, e(x)])), pending: {}, split: { holdout: [], development: [] } }) as unknown as Parameters<typeof overlay>[0];
    const [base, plain, variant] = [snap({ a: 1, b: 2 }), snap({ a: 1, b: 3 }), snap({ a: 1, b: 2 })];
    expect([movedCount(base, plain), movedCount(base, variant), movedCount(plain, variant)]).toEqual([1, 0, 1]);
    expect(variantUndoNote(movedCount(base, plain), movedCount(base, variant), 1)).toEqual([expect.stringMatching(/^\(The plain tree moved 1 log\(s\) against the reference and variant 1 none: on these logs the variant is the reference's behaviour, it undoes the tree's change/)]);
    expect(variantUndoNote(0, 2, 1)).toEqual([expect.stringMatching(/moved no log against the reference and variant 1 moved 2/)]);
    expect(variantUndoNote(1, 1, 1)).toEqual([]);
  });
});

describe("measure: a few named logs outside the test lock (round 24)", () => {
  it("runs at most SMALL_MEASURE_LOGS logs named with --logs at once, nothing that selects or measures more", () => {
    // The overlap-clock report point 4: a 2-log measure waited 5 min in the queue for a 3 s run.
    expect(smallMeasure(["--logs", "4e5e,db87", "--variant", "x=y"])).toMatch(/^2 log\(s\) named with --logs/);
    expect(smallMeasure(["--logs=4e5e"])).toMatch(/^1 log/);
    expect(smallMeasure(["--logs", "a,b,c,d"])).toBeNull();
    expect(smallMeasure(["--with", "Arcane"])).toBeNull();
    expect(smallMeasure(["--logs", "a", "--split", "hunks"])).toBeNull();
    expect(smallMeasure([])).toBeNull();
    // --with-smoke / --with-team-ab: one ticket for the three (round 50), never outside the lock.
    expect(smallMeasure(["--logs", "4e5e", "--with-smoke"])).toBeNull();
    expect(smallMeasure(["--logs", "4e5e", "--with-team-ab", "HEAD"])).toBeNull();
  });
});

// Round 50 (the round-49-combo-gates report point 1, the round-49-statuses report point 4).
describe("measure: smoke and team-ab in its ticket, a variant gated by a view", () => {
  it("runs smoke and team-ab at the measured code after the replays", () => {
    const jobs = extraJobsOf(["--with-smoke", "--with-team-ab", "abc123", "--snapshot", "def456"]);
    expect(jobs.map((j) => j.name)).toEqual(["smoke", "team-ab"]);
    expect(jobs[0]?.argv.slice(1).join(" ")).toMatch(/scripts\/smoke\.ts --at def456$/);
    expect(jobs[1]?.argv.slice(1).join(" ")).toMatch(/scripts\/team-ab\.ts --base abc123 --now def456$/);
    expect(extraJobsOf([])).toEqual([]);
    // Round 54 (the round-53-combo-windows report point 6): a reading's team cost in the same ticket.
    const variant = extraJobsOf(["--with-team-ab", "abc123", "--with-team-ab-variant", "combo-queue=queue", "--with-team-ab-variant", "a=b,c=d", "--snapshot", "def456"]);
    expect(variant.map((j) => j.name)).toEqual(["team-ab", "team-ab"]);
    expect(variant[1]?.argv.slice(1).join(" ")).toMatch(/scripts\/team-ab\.ts --variant combo-queue=queue --variant a=b,c=d --now def456$/);
    expect(smallMeasure(["--logs", "4e5e", "--with-team-ab-variant", "a=b"])).toBeNull();
    // Round 58 (the round-57-speed report point 1): identity and the rule driver's runs in the same ticket, at its code.
    const proof = extraJobsOf(["--with-identity", "abc123", "--with-rule-runs", "abc123", "--snapshot", "def456"]);
    expect(proof.map((j) => j.name)).toEqual(["identity", "rule-runs"]);
    expect(proof[0]?.argv.slice(1).join(" ")).toMatch(/scripts\/identity\.ts --base abc123 --tree def456$/);
    expect(proof[1]?.argv.slice(1).join(" ")).toMatch(/scripts\/with-lock\.ts --name rule-runs --at def456 \S+ scripts\/probes\/planning\/rule-runs\.ts --base abc123 --all --zero --check --guide --quiet$/);
    expect(smallMeasure(["--logs", "4e5e", "--with-identity", "abc123"])).toBeNull();
    expect(smallMeasure(["--logs", "4e5e", "--with-rule-runs=abc123"])).toBeNull();
  });
  // Round 62 (the round-61-liino report point 4): the moved logs' test files in the measure's ticket.
  it("runs the moved logs' named test files at the measured code (--with-named-tests)", () => {
    const named = extraJobsOf(["--with-named-tests", "--snapshot", "def456"], "/m/out", "/m/out/failed.json");
    expect(named.map((j) => j.name)).toEqual(["smoke"]);
    expect(named[0]?.argv.slice(1).join(" ")).toMatch(/scripts\/smoke\.ts --at def456 --only-named --moved-from \/m\/out --failed-out \/m\/out\/failed\.json$/);
    // Beside --with-smoke: one smoke, its own files and the named ones.
    const both = extraJobsOf(["--with-named-tests", "--with-smoke", "--snapshot", "def456"], "/m/out");
    expect(both.map((j) => j.name)).toEqual(["smoke"]);
    expect(both[0]?.argv.slice(1).join(" ")).toMatch(/scripts\/smoke\.ts --at def456 --named --moved-from \/m\/out$/);
    // No folder (the run failed before one): nothing to read the moved logs from.
    expect(extraJobsOf(["--with-named-tests"])).toEqual([]);
    // Round 68 (the round-66-log-views report point 1): a measure whose --with-* jobs run in its ticket queues as a long
    // job, its label naming them, its estimate measure's plus each job's recorded runs (an unknown one counted).
    expect(measureTicket(["--snapshot", "def456"], [])).toEqual({ kind: "short", label: "measure.ts", lines: [] });
    const history = [{ key: "short:measure.ts", ms: 8 * 60_000 }, { key: "short:smoke.ts", ms: 3 * 60_000 }];
    const withJobs = measureTicket(["--with-smoke", "--with-identity", "abc123", "--snapshot", "def456"], history);
    expect(withJobs.kind).toBe("job");
    expect(withJobs.label).toBe("measure.ts with smoke,identity");
    expect(withJobs.lines[0]).toMatch(/--with-smoke, --with-identity run in this measure's ticket: it queues as a long job \(the main lane.*measure ~8 min \+ smoke ~\d+ min \+ identity ~10 min \(never recorded\)\)/);
    expect(withJobs.expected).toBeGreaterThanOrEqual((8 + WITH_JOB_UNKNOWN_MIN) * 60_000);
    expect(smallMeasure(["--logs", "4e5e", "--with-named-tests"])).toBeNull();
    const dir = mkdtempSync(join(tmpdir(), "efsim-named-"));
    try {
      const f = join(dir, "failed.json");
      expect(namedTestsSuffix(f)).toBe("");
      writeFileSync(f, JSON.stringify([]));
      expect(namedTestsSuffix(f)).toBe("");
      writeFileSync(f, JSON.stringify(["tests/a.test.ts", "tests/slow/b.test.ts"]));
      expect(namedTestsSuffix(f)).toBe(" (named tests failed: tests/a.test.ts, tests/slow/b.test.ts)");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("takes --logs-moved-by with one --variant-patch alone", () => {
    const patch = new URL("../package.json", import.meta.url).pathname;
    expect(measureOptions(["--variant-patch", patch, "--logs-moved-by", "control"]).values["logs-moved-by"]).toBe("control");
    expect(() => measureOptions(["--logs-moved-by", "control"])).toThrow(/one --variant-patch/);
    expect(() => measureOptions(["--variant-patch", patch, "--variant", "x=y", "--logs-moved-by", "control"])).toThrow(/one --variant-patch/);
    expect(() => measureOptions(["--variant-patch", patch, "--logs-moved-by", "control", "--logs", "4e5e"])).toThrow(/picks the logs itself/);
    expect(() => measureOptions(["--variant-patch", patch, "--logs-moved-by", "casts --all"])).toThrow(/leave --all out/);
  });
});

// Round 26 (the Purrchena report point 1): a moved log whose undecided rolls were re-dealt is said, a hold-out counted.
describe("re-dealt rolls", () => {
  it("names the development logs whose undecided rolls differ, counts the hold-outs", () => {
    const r = (n: number, hash: string) => ({ n, hash });
    const dev = [
      { key: "pending/zmdlogs-aaaa11112222.json", ref: r(3, "x"), now: r(2, "y") },
      { key: "pending/zmdlogs-bbbb11112222.json", ref: r(3, "x"), now: r(3, "x") },
      { key: "pending/zmdlogs-cccc11112222.json", now: r(1, "z") },
      { key: "pending/zmdlogs-dddd11112222.json", ref: r(0, "e"), now: r(0, "e") },
    ];
    const lines = rerolledLines(dev, [{ key: "h1", ref: r(2, "a"), now: r(2, "b") }, { key: "h2", ref: r(2, "a"), now: r(2, "a") }], { beforeLabel: "base x" });
    expect(lines.join("\n")).toContain("pending/zmdlogs-aaaa11112222.json: re-dealt (3 → 2");
    expect(lines.some((l) => l.includes("dealt as before: bbbb"))).toBe(true);
    expect(lines.some((l) => l.includes("not compared") && l.includes("cccc"))).toBe(true);
    expect(lines.join("\n")).not.toContain("dddd");
    expect(lines.at(-1)).toBe("  hold-outs: 1 of the 2 moved with undecided rolls re-dealt (counts only)");
    expect(lines.join("\n")).not.toContain("h1");
    expect(rerolledLines([dev[3] as (typeof dev)[number]], [], { beforeLabel: "base x" })).toEqual([]);
  });
});

// Round 29 (the own-buff holds report point 1): the logs whose hidden holds a variant placed again.
describe("hidden holds placed again", () => {
  it("names the development logs whose holds moved, counts the hold-outs, sums the dropped bounds", () => {
    const sig = (hash: string, dropped = 1, total = 1536) => ({ total, units: Math.round(total / 512), dropped, asks: dropped * 0.5, hash });
    const [a, b, h] = ["pending/zmdlogs-aaaa11112222.json", "pending/zmdlogs-bbbb11112222.json", "holdout/zmdlogs-feed11112222.json"];
    const ref = new Map([[a, sig("x")], [b, sig("y")], [h, sig("z")]]);
    const now = new Map([[a, sig("w", 3, 2048)], [b, sig("y")], [h, sig("q")]]);
    const lines = holdsMovedLines([a, b, h], ref, now, "variant 1 against the plain tree", (k) => k.startsWith("holdout/"));
    expect(lines[0]).toContain("2 of 3 logs; dropped bounds over the run 3 → 5, asking 1.50 → 2.50 s; 1 hold-out(s) among them (a count)");
    expect(lines[1]).toBe("  zmdlogs-aaaa11112222: total 1.54 → 2.05 s, 3 → 4 units (placed elsewhere), dropped bounds 1 → 3 (asking 0.50 → 1.50 s)");
    expect(lines.join("\n")).not.toContain("feed");
    expect(lines.join("\n")).not.toContain("bbbb");
    expect(holdsMovedLines([b], ref, now, "x", () => false)).toEqual([]);
    expect(holdsMovedLines([a], new Map(), now, "x", () => false)).toEqual([]);
  });

  // Round 54 (the backlog-after-round-52 point 4): the dropped bounds a Stagger's flatness dropped, where both sides count them.
  it("counts the dropped bounds inside a Stagger where both sides have the count", () => {
    const sig = (hash: string, dropped: number, stills?: number) => ({ total: 1536, units: 3, dropped, asks: dropped * 0.5, hash, ...(stills !== undefined ? { stills } : {}) });
    const [a, h] = ["pending/zmdlogs-aaaa11112222.json", "holdout/zmdlogs-feed11112222.json"];
    const lines = holdsMovedLines([a, h], new Map([[a, sig("x", 1, 0)], [h, sig("z", 2, 2)]]), new Map([[a, sig("w", 3, 2)], [h, sig("z", 2, 1)]]), "x", (k) => k.startsWith("holdout/"));
    expect(lines[0]).toContain("dropped bounds over the run 3 → 5 (2 → 3 inside a Stagger), asking 1.50 → 2.50 s");
    expect(lines[1]).toBe("  zmdlogs-aaaa11112222: total 1.54 → 1.54 s, 3 → 3 units (placed elsewhere), dropped bounds 1 → 3 (asking 0.50 → 1.50 s, 0 → 2 inside a Stagger)");
    const kept = holdsMovedLines([a, h], new Map([[a, sig("x", 1)], [h, sig("z", 2, 2)]]), new Map([[a, sig("w", 3, 2)], [h, sig("z", 2, 1)]]), "x", (k) => k.startsWith("holdout/"));
    expect(kept.join("\n")).not.toContain("inside a Stagger");
  });
});

// Round 29 (the round-30 team-buffs report point 5; the own-buff holds report point 3): a stale queued tree, a variant run's work.
describe("measure's queue lines", () => {
  it("says when the tree moved on since the run was queued", () => {
    expect(staleLines([])).toEqual([]);
    expect(staleLines(["packages/logs/src/logcasts.ts"])[0]).toMatch(/^the tree moved on since this run was queued: 1 code file\(s\) differ .*queue with --live/);
  });

  it("counts a variant run's replays and minutes", () => {
    expect(variantWorkLine(["--logs", "a"], 300_000)).toEqual([]);
    expect(variantWorkLine(["--variant", "a=b", "--variant", "c=d", "--variant", "a=b,c=d"], 15 * 60_000)[0]).toContain("3 variant(s) beside the plain tree: 4 replays of every selected log, ~15 min each (a plain measure's median), ~60 min of work");
    expect(variantWorkLine(["--variant", "a=b", "--plain-from", "scratch/x"], undefined)[0]).toContain("1 variant(s): 1 replays of every selected log;");
  });

  // Round 64 (the backlog-after-round-62 point 2): a variant routed to the totals job takes no replay of its own; the
  // routed ones share one replay of every log, so the estimates price them so.
  const routes: VariantRoute[] = [
    { text: "a.ts:EDGE=2", route: "totals", why: "its change reaches only the totals' rules (a.ts:EDGE)" },
    { text: "a.ts:END=3", route: "totals", why: "its change reaches only the totals' rules (a.ts:END)" },
    { text: "a.ts:STEP=4", route: "own", why: "the replay or the check reaches a.ts:STEP" },
  ];
  it("prices the variants routed to the totals job as one replay between them, in the work line and the cost line", () => {
    const argv = ["--variant", "a.ts:EDGE=2", "--variant", "a.ts:END=3", "--variant", "a.ts:STEP=4"];
    expect(variantWorkLine(argv, 10 * 60_000, routes)[0]).toContain("3 variant(s) beside the plain tree, 2 of them routed to the totals job (their change reaches only the totals' rules: one replay of every selected log for all 2, scripts/measure-totals.ts): 3 replays of every selected log, ~10 min each (a plain measure's median), ~30 min of work");
    expect(variantWorkLine(argv, 10 * 60_000, [])[0]).toContain("4 replays of every selected log");
    expect(variantCostLine(routes, 100, 100 * 12, 4, 0, 8)).toEqual(["measure: its 3 variant(s): 2 routed to the totals job (one replay of each of the 100 log(s) for them all, scripts/measure-totals.ts), 1 replayed on their own tree (the replay or the check reaches a.ts:STEP): 2 replay(s) of the 100 log(s) at most, ~10 min of work on 4 worker(s) at the load now"]);
    expect(variantCostLine(routes.slice(2), 100, 1200, 4, 0, 8)[0]).toContain("its 1 variant(s): 1 replayed on their own tree: 1 replay(s) of the 100 log(s) at most, ~5 min");
    expect(variantCostLine([{ text: "x=y", route: "readings", why: "" }], 10, 30, 4, 0, 8)[0]).toContain("1 of readings (at most every log: only those whose plain run read one): 1 replay(s) of the 10 log(s) at most, ~<1 min");
    expect(variantCostLine([], 10, 30, 4, 0, 8)).toEqual([]);
  });

  it("routes each variant at queue time as the run would: the texts its tree would have, a verdict on them", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-routes-"));
    try {
      const code: Record<string, string> = { "packages/logs/src/rule.ts": ["export const EDGE = 1;", "export const STEP = 2;", "export function f() {", "  return EDGE;", "}", ""].join("\n") };
      const patch = join(dir, "p.diff");
      writeFileSync(patch, ["diff --git a/packages/logs/src/rule.ts b/packages/logs/src/rule.ts", "--- a/packages/logs/src/rule.ts", "+++ b/packages/logs/src/rule.ts", "@@ -2,3 +2,3 @@", " export const STEP = 2;", " export function f() {", "-  return EDGE;", "+  return EDGE + 1;", ""].join("\n"));
      const bad = join(dir, "bad.diff");
      writeFileSync(bad, ["diff --git a/packages/logs/src/rule.ts b/packages/logs/src/rule.ts", "--- a/packages/logs/src/rule.ts", "+++ b/packages/logs/src/rule.ts", "@@ -1,1 +1,1 @@", "-export const OTHER = 1;", "+export const OTHER = 2;", ""].join("\n"));
      const seen: Record<string, string>[] = [];
      // The verdict: what changed between the sides' texts; EDGE and f are the totals', STEP the replay's.
      const verdict = (files: readonly string[], read: (side: "plain" | "variant", file: string) => string) => {
        const after = Object.fromEntries(files.map((f) => [f, read("variant", f)]));
        seen.push(after);
        const changed = files.flatMap((f) => (read("plain", f) === after[f] ? [] : [f]));
        if (!changed.length) return { ok: false as const, why: "it changes no declaration that runs" };
        return (after["packages/logs/src/rule.ts"] as string).includes("STEP = 9") ? { ok: false as const, why: "the replay or the check reaches rule.ts:STEP" } : { ok: true as const, changed: ["rule.ts:f"] };
      };
      const argv = ["--variant", "packages/logs/src/rule.ts:EDGE=5", "--variant", "packages/logs/src/rule.ts:STEP=9", "--variant", "combo-queue=free", "--variant-patch", patch, "--variant-patch", bad];
      const got = variantRoutes(argv, (f) => code[f] ?? "", verdict);
      expect(got.map((r) => r.route)).toEqual(["totals", "own", "readings", "totals", "own"]);
      expect(got[1]?.why).toBe("the replay or the check reaches rule.ts:STEP");
      expect(got[4]?.why).toMatch(/^not decided at queue time: the hunk @@ -1,1 \+1,1 @@ doesn't apply/);
      expect(seen[0]?.["packages/logs/src/rule.ts"]).toContain("export const EDGE = 5;");
      expect(seen[2]?.["packages/logs/src/rule.ts"]).toContain("  return EDGE + 1;");
      // --no-totals-job: every code variant replays its own tree.
      expect(variantRoutes([...argv.slice(0, 2), "--no-totals-job"], (f) => code[f] ?? "", verdict)).toEqual([{ text: "packages/logs/src/rule.ts:EDGE=5", route: "own", why: "--no-totals-job" }]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 66 (the round-64-measure-identity-friction report point 4): one list of reasons, which the queue's estimate
  // (variantRoutes) and the run both read, the verdict asked only past them.
  it("routes a variant by the reasons the queue and the run share, asking the verdict last", () => {
    const o = { assume: { "combo-queue": "queue" }, totalsJob: true, live: false };
    let asked = 0;
    const decide = (): VariantRoute => (asked++, { text: "t", route: "totals", why: "decided" });
    expect(variantRoute({ text: "combo-queue=free", sets: [], readings: { "combo-queue": "free" } }, o, decide)).toMatchObject({ route: "readings" });
    expect(variantRoute({ text: "a.ts:X=1,combo-queue=free", sets: ["a.ts:X=1"], readings: { "combo-queue": "free" } }, o, decide)).toEqual({ text: "a.ts:X=1,combo-queue=free", route: "own", why: "its readings differ from the plain tree's" });
    expect(variantRoute({ text: "patch:x.diff", sets: [], patch: "x.diff", readings: {} }, { ...o, live: true }, decide)).toMatchObject({ route: "own", why: "--live" });
    expect(variantRoute({ text: "patch:x.diff", sets: [], patch: "x.diff", readings: {} }, { ...o, totalsJob: false }, decide)).toMatchObject({ route: "own", why: "--no-totals-job" });
    expect(asked).toBe(0);
    // The run's readings are merged over its own: the same answer.
    expect(variantRoute({ text: "a.ts:X=1", sets: ["a.ts:X=1"], readings: { "combo-queue": "queue" } }, o, decide)).toMatchObject({ route: "totals", why: "decided" });
    expect(asked).toBe(1);
    // The run itself routes through routeVariants (round 68, the round-66-tests-reach report point 3: a source-text
    // match before), which builds a variant's tree only where variantRoute's reasons leave it to the verdict.
    const built: number[] = [];
    const vs = [
      { text: "combo-queue=free", sets: [], readings: { "combo-queue": "free" } },
      { text: "a.ts:X=1", sets: ["a.ts:X=1"], readings: {} },
      { text: "b.ts:Y=2", sets: ["b.ts:Y=2"], readings: {} },
    ];
    const r = routeVariants(vs, { ...o, assume: {} }, (_v, vi) => (built.push(vi), { tree: `t${vi}`, verdict: vi === 1 ? { ok: true, changed: ["f"] } : { ok: false, why: "no" } }));
    expect(built).toEqual([1, 2]);
    expect(r.routed).toEqual([{ vi: 1, vtree: "t1" }]);
    expect(r.lines).toEqual(["measure: variant 2 (a.ts:X=1): its change reaches only the totals' rules (f): its entries from the plain tree's check (a totals job)", "measure: variant 3 (b.ts:Y=2): replayed on its own tree: no (scripts/measure-totals.ts)"]);
    const text = readFileSync(new URL("../scripts/measure.ts", import.meta.url), "utf8");
    expect(text.match(/\bvariantRoute\(/g)?.length).toBe(3);
    expect(text.match(/\brouteVariants[<(]/g)?.length).toBe(2);
  });

  // Round 64 (the round-63-estella-akekuri report point 4): an agent's measure replayed 55 base logs the lead's base
  // measure, still running, was computing; a measure now finds such a peer ticket and waits for it.
  it("finds the live measure tickets computing the plain entries a run lacks, and says what it does about them", () => {
    const t = (command: string, claimed?: number): Ticket => ({ pid: 7, boot: "b", kind: "short", worktree: "lead", command, arrival: 1, ...(claimed !== undefined ? { claimed } : {}) });
    expect(ticketAnswers("/n scripts/measure.ts --at d91f283 --queued x")).toEqual({ code: "d91f283", assume: {} });
    expect(ticketAnswers("/n scripts/measure.ts --snapshot c1 --base b1 --assume a=x --assume b=y")).toEqual({ code: "c1", assume: { a: "x", b: "y" }, base: "b1" });
    expect(ticketAnswers("/n scripts/measure.ts --snapshot c1 --logs 3aa6")).toBeNull();
    expect(ticketAnswers("/n scripts/measure.ts --snapshot c1 --patch x.diff")).toBeNull();
    expect(ticketAnswers("/n scripts/team-ab.ts --at c1")).toBeNull();
    const sha = (ref: string) => ({ d91f283: "D".repeat(40), c1: "C".repeat(40), b1: "B".repeat(40) })[ref] ?? null;
    const sides = [{ sha: "C".repeat(40), assume: {}, lacking: 129 }, { sha: "D".repeat(40), assume: {}, lacking: 55 }];
    const lead = t("/n scripts/measure.ts --at d91f283", 0);
    expect(coveringPeers([lead, t("/n scripts/measure.ts --at d91f283 --assume a=x"), t("/n scripts/measure.ts --snapshot zz --base d91f283")], sides, sha).map((p) => p.covers)).toEqual([55, 55]);
    expect(coveringPeers([t("/n scripts/measure.ts --snapshot c1 --base d91f283")], sides, sha)[0]?.covers).toBe(184);
    expect(coveringPeers([lead], [{ sha: "D".repeat(40), assume: {}, lacking: 0 }], sha)).toEqual([]);
    const line = peerLines([{ ticket: lead, covers: 55 }], 184, 12 * 60_000, true)[0];
    expect(line).toMatch(/^measure: 55 of the 184 plain entries this run lacks are being computed by lead's measure \(running; measures d91f283\), expected to end in ~12 min: waiting for it, then the answer cache is read again \(--no-wait-peer/);
    expect(peerLines([{ ticket: lead, covers: 55 }], 184, 12 * 60_000, false)[0]).toContain("replayed here anyway (--no-wait-peer)");
    expect(peerLines([{ ticket: lead, covers: 55 }], 184, PEER_WAIT_MAX_MS + 60_000, true)[0]).toContain("replayed here anyway: that is past PEER_WAIT_MAX_MS (90 min)");
    expect(peerLines([], 184, 0, true)).toEqual([]);
  });

  it("applies a diff's hunks with their context, and refuses one whose lines aren't there", () => {
    const diff = ["diff --git a/x.ts b/x.ts", "--- a/x.ts", "+++ b/x.ts", "@@ -1,2 +1,2 @@", "-a", "+A", " b", "@@ -4,1 +4,2 @@", " d", "+e", ""].join("\n");
    const hunks = diffSections(diff).get("x.ts") ?? [];
    expect(hunks.length).toBe(2);
    expect(applyFileHunks("a\nb\nc\nd\n", hunks)).toBe("A\nb\nc\nd\ne\n");
    expect(() => applyFileHunks("z\nb\nc\nd\n", hunks)).toThrow(/doesn't apply/);
    const added = diffSections(["diff --git a/n.ts b/n.ts", "new file mode 100644", "--- /dev/null", "+++ b/n.ts", "@@ -0,0 +1,2 @@", "+x", "+y", ""].join("\n"));
    expect(applyFileHunks("", added.get("n.ts") ?? [])).toBe("x\ny");
  });
});

// Round 48 (the round-46-measure report point 1): a slot's answers per log as one record, not a dozen parallel maps.
describe("a slot's answers per log", () => {
  // Every field of an entry answer, by name: a new one fails to typecheck here until it is kept (SlotAnswers) or named
  // among the fields measure keeps elsewhere (the entry, `untimed`'s set) or never reads (records, the time).
  const full: { readonly [K in keyof Required<EntryAnswer>]: unknown } = {
    key: "k", entry: {}, seconds: 1, untimed: true, records: {},
    perHit: { x: 1 }, hits: [], holds: [], parts: [], shares: { s: 1 }, decisions: { SKIP: 1 }, decisionDetails: { "TAILKEPT:own": 1 },
    rolls: { n: 1 }, threw: ["TypeError"], holdsSig: { h: 1 }, read: ["a"], extras: ["whiff"],
  };
  const NOT_PER_SLOT = ["key", "entry", "seconds", "untimed", "records"];

  it("keeps every describing field of an entry answer", () => {
    const rec = slotAnswersOf(full as unknown as EntryAnswer);
    const renamed: Record<string, string> = { decisionDetails: "details" };
    const want = Object.keys(full).filter((k) => !NOT_PER_SLOT.includes(k)).map((k) => renamed[k] ?? k).sort();
    expect(Object.keys(rec).sort()).toEqual(want);
    for (const k of Object.keys(full).filter((x) => !NOT_PER_SLOT.includes(x))) expect((rec as Record<string, unknown>)[renamed[k] ?? k]).toBe((full as Record<string, unknown>)[k]);
  });

  it("leaves out what an answer lacks, extras null for a worker before round 42, no empty threw", () => {
    expect(slotAnswersOf({ key: "k", entry: {}, seconds: 1, threw: [] } as unknown as EntryAnswer)).toEqual({ extras: null });
  });

  it("reads one field over a slot, nothing for a slot without it", () => {
    const slot = { logs: new Map([["a", { hits: [], extras: null }], ["b", { extras: ["whiff"] }]]) };
    expect(slotField(slot, "hits")).toEqual(new Map([["a", []]]));
    expect(slotField(slot, "extras")).toEqual(new Map([["a", null], ["b", ["whiff"]]]));
    expect(slotField(undefined, "hits")).toBeUndefined();
    const plain = plainRecordSlot({ code: {}, assume: {}, keys: ["a", "b"], entries: {}, hits: { a: [] }, decisions: { b: { SKIP: 2 } }, reads: { a: ["x"] } });
    expect(slotField(plain, "hits")).toEqual(new Map([["a", []]]));
    expect(slotField(plain, "decisions")).toEqual(new Map([["b", { SKIP: 2 }]]));
    expect(slotField(plain, "read")).toEqual(new Map([["a", ["x"]]]));
    expect(slotField(plain, "holds")).toEqual(new Map());
    // The record has no shares: a printer reads "no plain tree's shares", not an empty one.
    expect(slotField(plain, "shares")).toBeUndefined();
  });
});
