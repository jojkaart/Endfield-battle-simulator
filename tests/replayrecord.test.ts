// What one replay records for the views (packages/logs/src/replayrecord.ts, improvement round 8): a kit window's chain
// (the instance an application replaced), enemy-status traces keyed by applier, the slow-downs the timeline applied
// against the log tools' stop list, the crit each landing took and its source, and the simulated total's parts. Its
// 4d60 cases (round 56): tests/replayrecord-holds.test.ts, and the two longest tests/slow/replayrecord-cases.test.ts.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { formatRecord, hitRecords, holdsView, logBuffReplay, readLogFixture, replayTimeStops, replayView, stopsAgainstList, stopsView, totalsView, type AppliedStop } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const b7b3 = readLogFixture(join(ROOT, "fixtures/zmdlogs-b7b3762d5da8.json"));

describe("the replay's record", () => {
  it("chains a kit window to the instance its application replaced (a refresh in the replay)", () => {
    // b7b3: Arcane's Imprisonment from 4.83 s, refreshed by her combo at 7.03 s.
    const { replay } = logBuffReplay(data, b7b3);
    const w = replay.kitWindows("chr_0032_lizhiyan:imprisonment", "chr_0032_lizhiyan").find((x) => x.replaces !== undefined);
    expect(w?.start).toBeCloseTo(7033, -1);
    expect(w?.replaces).toBeCloseTo(4833, -1);
    expect(w?.appliedAt).toBe(Math.round(((w?.start ?? 0) * 30) / 1000));
    expect(replayView(data, b7b3, { buffs: ["chr_0032_lizhiyan:imprisonment"], to: 8000 })).toMatch(/BUFF {3}chr_0032_lizhiyan:imprisonment at Arcane 7\.03–\S+ .*\(refreshes the one from 4\.83: the log keeps a refreshed run's since\)/);
    // Round 56 (the round-54-views-records report point 1): a key without its owner gave no windows, read as "never
    // ran"; it now throws, naming the form.
    expect(() => replay.kitWindows("imprisonment", "chr_0032_lizhiyan")).toThrow(/kitWindows takes a kit buff as owner:id/);
  });

  it("records the slow-downs the timeline applied, which pair with the log tools' stop list", () => {
    const { replay } = logBuffReplay(data, b7b3);
    expect(replay.appliedStops.length).toBeGreaterThan(0);
    const { pairs, unapplied } = stopsAgainstList(replay.appliedStops, replayTimeStops(data, b7b3));
    expect(unapplied).toEqual([]);
    expect(pairs.every((p) => p.listed !== null && p.listed.scales.length === p.applied.scales.length)).toBe(true);
    expect(replayView(data, b7b3, { stops: true })).toMatch(/STOP {3}the timeline's ultimate stop of \S+ .*: as listed/);
    // `zmdlogs stops`: the same lines over several logs, a count per kind; with differ, only the differing ones.
    const all = stopsView(data, [{ short: "b7b3", fx: b7b3 }]);
    expect(all).toMatch(/^b7b3:$/m);
    expect(all).toMatch(new RegExp(`Over 1 logs: as listed ${pairs.length}, covered 0, length 0, timeline only 0, list only 0$`));
    expect(stopsView(data, [{ short: "b7b3", fx: b7b3 }], { differ: true })).not.toMatch(/^b7b3:$/m);
  });

  it("pairs two slow-downs of one cast at one frame by their lengths (Rossi's combo_3)", () => {
    const applied: AppliedStop[] = [
      { start: 100, scales: Array(12).fill(0.01), operator: "a", ultimate: false, priority: 2 },
      { start: 100, scales: Array(19).fill(0.01), operator: "a", ultimate: false, priority: 1 },
    ];
    const listed = [
      { start: 100, scales: Array(19).fill(0.01), operator: "a", skillId: "s", priority: 1 },
      { start: 100, scales: Array(12).fill(0.01), operator: "a", skillId: "s", priority: 2 },
      { start: 300, scales: Array(5).fill(0), operator: "a", skillId: "t" },
    ];
    const { pairs, unapplied } = stopsAgainstList(applied, listed);
    expect(pairs.map((p) => p.listed?.scales.length)).toEqual([12, 19]);
    expect(unapplied.map((l) => l.skillId)).toEqual(["t"]);
  });

  it("gives each landing's crit and its source, and the zones in a text line", () => {
    const records = hitRecords(data, b7b3);
    const landed = records.filter((r) => r.landing);
    expect(landed.length).toBeGreaterThan(0);
    expect(records.filter((r) => r.crit !== null).every((r) => r.critSource === "log")).toBe(true);
    expect(landed.filter((r) => r.crit !== null && r.kind === "skill").every((r) => r.replayCrit === r.crit)).toBe(true);
    expect(formatRecord(landed[0] as (typeof landed)[number], false, "primary", true)).toMatch(/ {2}zones atk \d+(\.\d+)?, scale .*; crit (yes|no|-) \((log|shown|layers|values|none)\); modifiers /);
  });

  it("splits the simulated total into matched, replay-only and log-only parts", () => {
    const text = totalsView(data, b7b3);
    expect(text).toMatch(/ {2}team: [\d,]+ vs [\d,]+ \([+-]\d+\.\d%\)/);
    expect(text).toMatch(/ {2}Arcane: [\d,]+ vs [\d,]+ \([+-]?\d+\.\d%\): matched [\d,]+ vs [\d,]+ \([+-]?\d+\.\d%, \d+ landing\(s\)\); simulated \+ replay only [\d,]+ \(\d+ landing\(s\)\)/);
    // Round 40 (the round-39-several-targets report point 1): `--parts`, the matched parts by |counted − logged|.
    const parts = totalsView(data, b7b3, { parts: true, top: 3 }).split("\n");
    expect(parts.slice(1, parts.indexOf("")).find((l) => l.includes(": matched "))).toMatch(/^ {2}\S.*: matched [\d,]+ vs [\d,]+ \([+-][\d,]+, [+-]\d+\.\d% of the logged total; \d+ part\(s\)\)$/);
    const largest = parts.slice(parts.indexOf("") + 1);
    expect(largest).toHaveLength(3);
    for (const l of largest) expect(l).toMatch(/ s {2}\S.* {2}(plain|assumed|fallback|mismatch|unvalued|unquantified|uncovered|-) {2}[\d,]+ vs [\d,]+ {2}[+-][\d,]+ \([+-]?\d+\.\d%\)$/);
    const size = (l: string) => Number(/ {2}[+-]([\d,]+) \(/.exec(l)?.[1]?.replace(/,/g, ""));
    expect(size(largest[0] as string)).toBeGreaterThanOrEqual(size(largest[2] as string));
  });

  it("says why an instance wasn't kept to the log's end (holds --why, the log-end side)", () => {
    // 5082: Xaihi's weapon team ATK is an instance buff: never taken to the log's end (round 8: it fell out silently).
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-5082ceaffad1.json"));
    const text = holdsView(data, fx, { why: /Xaihi:wpn_funnel_0010\.atk/ });
    expect(text).toMatch(/^the log's end \(heldToLoggedEnds, in the check's replay\)/m);
    // (from 22.53 s since round 33: Xaihi's 33.71 s ultimate event read at its stop's end moved the 27.37 s one.)
    expect(text).toMatch(/^ {2}Xaihi:wpn_funnel_0010\.atk from 22\.53: not taken: an instance buff/m);
  });
});
