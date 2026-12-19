// No replay path reads the default game data (docs/design/data.md#game-versions; the owner, 2026-11-30: each log
// replays with the data of the game version it was played on). Two checks, as tests/assumption-readers.test.ts does
// for readings:
//   - by the sources: every exported function of packages/logs/src that takes the game data (`data` or `raw`) and a
//     fixture starts with `<data> = fixtureData(<data>, <fixture>)`; one that takes fixtures in a list, a `{ fx }` log
//     or a fixture reader calls fixtureData in its body, passes the list on whole, or hands its data to an exported
//     function the same scan found starting with fixtureData (round 56, the round-54-views-records report point 3:
//     gatingView calling gatingWindows(data, d.fx, …) was refused);
//   - by a run: a game-1.6 log's whole check (snapshotEntry: placement, replay, hidden holds, check, totals) handed the
//     newest data with every field but its provenance poisoned, and with the default version forbidden (a raw read
//     outside its version, a loadGameData() without one), gives exactly what it gives handed the 1.6 data; and the
//     same log replayed as a 1.7 one (provenance.dataVersion) differs, so the check can tell.
// 6339 (Camille on Lustrous Carmine, whose buffs are stackingType 4 at 1.6 and 1 at 1.7) runs in about a second.
// The source scan is scripts/fixture-data-scan.ts (round 72: lint:changed runs it too, in milliseconds).
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { adoptAsLoaded, forbidDefaultVersion, loadGameData, newestVersion, versionOf } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { fixtureData, readLogFixture, snapshotEntry, type LogFixture } from "@efsim/logs";
import { fixtureDataOffenders as offenders, type Taker } from "../scripts/fixture-data-scan.ts";

const ROOT = new URL("..", import.meta.url).pathname;

/**
 * The newest data with every field but its provenance throwing, taken as the loaded newest data itself (adoptAsLoaded:
 * fixtureData moves only data the loader made; the loaded object is frozen by tests/setup-shared-data.ts).
 */
function poisonedNewest(): GameData {
  const newest = loadGameData(newestVersion());
  const poison: Record<string, unknown> = {};
  for (const key of Object.keys(newest)) {
    if (key === "provenance") poison[key] = newest.provenance;
    else
      Object.defineProperty(poison, key, {
        enumerable: true,
        get() {
          throw new Error(`a replay path read the newest data's ${key}`);
        },
      });
  }
  return adoptAsLoaded(poison as unknown as GameData, newest);
}

afterEach(() => forbidDefaultVersion(false));

describe("replays read their fixture's game version", () => {
  it("every exported function of packages/logs taking the game data and a fixture takes the fixture's version (fixtureData)", () => {
    expect(offenders()).toEqual([]);
  });

  it("accepts a list-taker that hands its data to a function starting with fixtureData, and names the accepted forms otherwise", () => {
    const callee: Taker = { file: "a.ts", name: "windowsOf", dn: "data", body: "  data = fixtureData(data, fx);\n  return [];", params: ["data: GameData", "fx: LogFixture"], single: "fx: LogFixture", list: "fx" };
    const viewOf = (body: string): Taker => ({ file: "b.ts", name: "windowsView", dn: "data", body, params: ["data: GameData", "logs: readonly DevFixture[]"], list: "logs" });
    expect(offenders([callee, viewOf("  return logs.map((d) => windowsOf(data, d.fx, 3));")])).toEqual([]);
    const [refused] = offenders([callee, viewOf("  return logs.map((d) => otherOf(data, d.fx));")]);
    expect(refused).toMatch(/^b\.ts windowsView: takes fixtures .* call fixtureData per fixture \(stackView's form.*pass `\(data, logs` on whole, or hand data to an exported function that starts with `data = fixtureData\(data, fx\)`/);
  });

  it("a 1.6 log's whole check (6339) reads only the 1.6 data, handed the newest poisoned and the default forbidden", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-63398339803e.json"));
    expect(versionOf(fx)).toBe("1.6");
    expect(newestVersion()).not.toBe("1.6");
    const own = snapshotEntry(loadGameData("1.6"), fx);
    // A hand-made copy isn't the loader's: fixtureData refuses to move it rather than lose what was changed in it.
    expect(() => fixtureData({ ...loadGameData(newestVersion()) }, fx)).toThrow(/derived by hand/);
    // Its error names the other cause too: another module instance's GameData (a second tree loaded in the process;
    // round 64, the round-62-measure-reach report point 2).
    expect(() => fixtureData({ ...loadGameData(newestVersion()) }, fx)).toThrow(/another module instance \(another tree's @efsim\/data.*pass this instance's own loadGameData\(\)/);
    const poison = poisonedNewest();
    expect(() => poison.kits).toThrow(/a replay path read/);
    forbidDefaultVersion(true);
    expect(() => loadGameData()).toThrow(/forbidDefaultVersion/);
    const viaPoison = snapshotEntry(poison, fx);
    forbidDefaultVersion(false);
    expect(viaPoison.counts).toEqual(own.counts);
    expect(viaPoison.totals).toEqual(own.totals);
  });

  it("the same log replayed as a 1.7 one differs (Lustrous Carmine's stacking), so the run above can tell", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-63398339803e.json"));
    const as17: LogFixture = { ...fx, provenance: { ...fx.provenance, dataVersion: "1.7" } };
    const a = snapshotEntry(loadGameData("1.6"), fx);
    const b = snapshotEntry(loadGameData("1.6"), as17);
    expect(JSON.stringify(b.counts)).not.toBe(JSON.stringify(a.counts));
  });
});

