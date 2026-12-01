// Verified log fixtures (fixtures/zmdlogs-*.json): the check must verify each (docs/design/data.md, "What a log check
// verifies": no mismatch, no unvalued hit, a plain or assumed match for every operator with a kit), and its verdict
// counts mustn't fall behind their snapshot (tests/snapshots/log-verdicts.json, a regression baseline, not values
// with provenance: principle 11): per operator no fewer plain, plain + assumed or total matches, no more log-listing
// fallbacks. A deliberate change: `npm run snapshots:update`, and the snapshot's diff in the commit.
//
// Pending fixtures (fixtures/pending/) and the negative control run in `npm run test:logs` (tests/slow/).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { gameVersion, loadGameData, versionOf } from "@efsim/data";
import { offsetHits, readLogFixture, screenOffsets, simulateLog, snapshotEntry, unexplainedOffsets, verificationProblems, type EngineHits, type HitVerdict, type LogBuffReplay, type SnapshotEntry } from "@efsim/logs";
import { changes, entry, logFixtures, regressions, ROOT, totalsChanges, totalsOf, type FixtureCounts } from "./logverdicts.ts";
import { Snapshot, UPDATE_HINT, UPDATING } from "./snapshot.ts";

const data = loadGameData();
const files = logFixtures("");
const snapshot = new Snapshot<FixtureCounts>("log-verdicts.json", true);
afterAll(() => snapshot.write((key) => existsSync(join(ROOT, "fixtures", key))));

it("has a verdict snapshot for every verified fixture and none for a fixture that isn't one", () => {
  if (UPDATING) return;
  expect(Object.keys(snapshot.stored).filter((k) => !files.includes(k)), `stale entries (${UPDATE_HINT})`).toEqual([]);
  expect(files.filter((f) => !(f in snapshot.stored)), `fixtures without an entry (${UPDATE_HINT})`).toEqual([]);
});

/**
 * The largest error of a verified fixture's total damage, simulated (the replay of the logged casts through the engine:
 * engineReport) against the log's, in % (2026-10-25: dbae −43.9%, bdf2 −28.0%, 0eef −27.1%, b7b3 +23.1%, 40d9 −12.9%,
 * 4e5e −12.5%; journal; 2026-10-31: 0eef −10.2%, the rest within ±4.3%). A bound to tighten as the leads the report
 * lists are fixed; each fixture's error is also in the snapshot and mustn't grow.
 */
const MAX_DAMAGE_ERROR = 12;

/**
 * The plain matches (no assumption) whose hit the simulation of the logged casts doesn't reproduce: its landing's damage
 * through the simulation's own damage path (simulateLog: the timeline's damageOptions at the landing, with only the
 * crit, effects no kit models, the enemy's HP and what the replay can't judge from the log) more than ±1 from the log,
 * or no landing. Written 2026-10-25 against the round-two review's Stagger bug, which the check missed because it
 * computed each hit through its own options, not the simulation's: then 291 of 396 plain matches failed it.
 */
function unreproduced(fx: ReturnType<typeof readLogFixture>, verdicts: readonly HitVerdict[], replay: LogBuffReplay, byHit: EngineHits): string[] {
  const simulated = new Map(simulateLog(data, fx, undefined, replay, byHit).map((s) => [s.hit, s]));
  const out: string[] = [];
  for (const v of verdicts) {
    if (v.kind !== "match" || v.class !== "plain") continue;
    const s = simulated.get(v.hit);
    const actual = v.hit.uncapped ?? v.hit.value;
    const where = `${v.hit.operator} t=${v.hit.t} ${v.hit.event}: logged ${actual}, plain match ${v.predicted}`;
    if (!s || typeof s.simulated !== "number") {
      out.push(`${where}, no landing in the simulation (${s && typeof s.simulated !== "number" ? s.simulated.unknown : "not simulated"})`);
      continue;
    }
    if (Math.abs(s.simulated - actual) > 1) out.push(`${where}, simulated ${s.simulated} (×${(actual / s.simulated).toFixed(4)})`);
  }
  return out;
}

describe.each(files)("%s", (file) => {
  const fx = readLogFixture(join(ROOT, "fixtures", file));
  let cached: SnapshotEntry | undefined;
  const checked = () => (cached ??= snapshotEntry(data, fx));

  it("reproduces each plain match through the simulation's damage path (the replay's landing, as simulate computes it)", () => {
    const { replay, byHit, verdicts } = checked();
    const missed = unreproduced(fx, verdicts, replay, byHit);
    expect(missed, `${missed.length} plain match(es) the simulation doesn't reproduce`).toEqual([]);
  });

  it("was verified against its game version's data commits", () => {
    // The version it was played on (versionOf: its battle's start), never its pins, picks the data it replays with.
    expect(fx.provenance.verifiedAgainst).toEqual(gameVersion(versionOf(fx)).pins);
  });

  it("is verified, and its verdict counts don't fall behind the snapshot", () => {
    const { verdicts, totals, counts: now } = checked();
    // Recorded before any assertion can fail, so an update run never keeps a stale entry for a failing log.
    const stored = snapshot.record(file, entry(now, totals));
    expect(verificationProblems(data, fx, verdicts)).toEqual([]);
    expect(Math.abs(totals["damage"] ?? Infinity), `total damage error ${totals["damage"]}%`).toBeLessThanOrEqual(MAX_DAMAGE_ERROR);
    if (UPDATING || stored === undefined) return;
    expect(regressions(now, stored), `verdict counts fell behind the snapshot (${UPDATE_HINT}); all changes: ${changes(now, stored).join("; ")}`).toEqual([]);
    // The total damage's error mustn't grow (the other totals show in the snapshot's diff).
    const was = totalsOf(stored)["damage"];
    if (was !== undefined && was !== null) expect(Math.abs(totals["damage"] ?? Infinity), `total damage error ${was}% → ${totals["damage"]}% (${UPDATE_HINT})`).toBeLessThanOrEqual(Math.abs(was) + 0.1);
    const gained = [...changes(now, stored), ...totalsChanges(totals, totalsOf(stored))];
    // process.stdout.write, not console.info: vitest shows a passing file's console output only with --silent=false.
    if (gained.length) process.stdout.write(`${file}: counts or totals moved from the snapshot (update it to keep the gain): ${gained.join("; ")}\n`);
  });

  it("has no operator off by one factor all fight that nothing accounts for (the build-offset screen)", () => {
    const { byHit, verdicts } = checked();
    const open = unexplainedOffsets(fx, screenOffsets(offsetHits(fx, byHit, verdicts)));
    expect(open.map((o) => `${o.operator} ×${o.median.toFixed(4)} over ${o.n} hits, ${(100 * o.tight).toFixed(0)}% within 1%`), "a build offset: zmdlogs fit-build, then a buildOverrides entry, or an OFFSETS_EXPLAINED one (packages/logs/src/buildoffsets.ts)").toEqual([]);
  });
});
