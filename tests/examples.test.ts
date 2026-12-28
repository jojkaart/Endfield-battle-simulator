// Every example scenario (examples/*.scenario.json), simulated, against a committed snapshot of its results
// (tests/snapshots/examples.json): total, hit and cast counts, damage per operator, and a digest of its hits
// (frame, operator, skill and hit, exact damage to 3 decimals), whole and per 10 s of fight time.
// scans: examples/
//
// These are a REGRESSION BASELINE, not values with provenance (docs/design.md principle 11): nothing here says the
// numbers are right, only that they haven't moved. A change that moves one must be deliberate: write this file alone
// (UPDATE: seconds, no lock) and commit the snapshot's diff with the reason.

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { EngineError, FPS, simulate, type Build, type LandedHit } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readRoster } from "../packages/cli/src/slot.ts";
import { OTHER_GEAR, otherGear, rosterTeams } from "../scripts/roster.ts";
import { Snapshot, UPDATING } from "./snapshot.ts";

/** Round 127 (theme 20): the narrow update, named by the failure itself; three rounds had found it by reading the code. */
const UPDATE = "EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/examples.test.ts";
const UPDATE_HINT = `if the change is deliberate, \`${UPDATE}\` writes this snapshot alone, in seconds: commit its diff with the reason`;

const dir = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "examples");
const files = readdirSync(dir).filter((f) => f.endsWith(".scenario.json")).sort();
const data = loadGameData();

/** Seconds of fight time per window digest. */
const WINDOW_S = 10;

interface ExampleSnapshot {
  readonly total: number;
  readonly hits: number;
  readonly casts: number;
  readonly perOperator: Readonly<Record<string, number>>;
  readonly digest: string;
  /** The digest of each WINDOW_S seconds' hits (by frame), so a failure says where the hits first differ. */
  readonly windows: readonly string[];
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const line = (h: LandedHit) => `${h.frame} ${h.operator} ${h.skillId}:${h.hitId} ${h.exact.toFixed(3)}`;
const digest = (lines: readonly string[]) => createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 12);

const snapshot = new Snapshot<ExampleSnapshot>("examples.json");
afterAll(() => snapshot.write((key) => existsSync(join(dir, key))));

describe("example scenarios against their snapshot (a regression baseline, not values with provenance)", () => {
  it("has an entry for every example and none for a removed one", () => {
    if (UPDATING) return;
    expect(Object.keys(snapshot.stored).filter((k) => !files.includes(k)), "stale snapshot entries").toEqual([]);
    expect(files.filter((f) => !(f in snapshot.stored)), `examples without a snapshot entry (${UPDATE_HINT})`).toEqual([]);
  });

  it.each(files)("%s", (file) => {
    let r: ReturnType<typeof simulate>;
    try {
      r = simulate(data, readScenario(join(dir, file)));
    } catch (e) {
      // A timing change that leaves a step unable to start: the example's rotation is repaired by a command, not by hand.
      if (e instanceof EngineError) throw new Error(`${file} no longer plays (${e.message}): \`npm run -s efsim -- repair examples/${file} --write\`, then \`${UPDATE}\``, { cause: e });
      throw e;
    }
    const lines = [...r.hits].sort((a, b) => a.frame - b.frame).map(line);
    const window = (h: LandedHit) => Math.floor(h.frame / (WINDOW_S * FPS));
    const windowCount = r.hits.reduce((m, h) => Math.max(m, window(h) + 1), 0);
    const byWindow = Array.from({ length: windowCount }, (_, w) => r.hits.filter((h) => window(h) === w).sort((a, b) => a.frame - b.frame).map(line));
    const now: ExampleSnapshot = {
      total: r3(r.total),
      hits: r.hits.length,
      casts: r.casts.length,
      perOperator: Object.fromEntries(Object.entries(r.perOperator).map(([op, d]) => [op, r3(d)])),
      digest: digest(lines),
      windows: byWindow.map(digest),
    };
    const stored = snapshot.record(file, now);
    if (UPDATING || stored === undefined) return; // a missing entry fails the test above
    if (JSON.stringify(stored) === JSON.stringify(now)) return;
    // The hit list only in the failure message: from the first 10 s window whose hits differ.
    const first = now.windows.findIndex((d, i) => stored.windows[i] !== d);
    const from = first < 0 ? Math.min(now.windows.length, stored.windows.length) : first;
    const shown = byWindow.slice(from).flat().slice(0, 60);
    const message = [
      `${file} moved from its snapshot (${UPDATE_HINT}).`,
      `Hits first differ in ${from * WINDOW_S}–${(from + 1) * WINDOW_S} s; this run's hits from there (frame operator skill:hit exact):`,
      ...shown.map((l) => `  ${l}`),
    ].join("\n");
    expect(now, message).toEqual(stored);
  });
});

// scripts/roster.ts says which scenarios those are, and writes them all at once.
describe("the owner's builds, one for each operator (examples/roster.json)", () => {
  const roster = readRoster(data, join(dir, "roster.json"));
  const builds = rosterTeams().flatMap((file) => readScenario(file).team.map((build) => ({ team: basename(file, ".scenario.json"), name: data.operators[build.operator]?.name ?? build.operator, build, own: roster.get(build.operator)?.build })));
  const worn = ({ gear }: Build) => JSON.stringify([...(gear ?? [])].map((piece) => JSON.stringify(piece)).sort());

  it("has everyone who plays in a team, with the same level, skills, potential and weapon in every one", () => {
    for (const { team, name, build, own } of builds) expect({ ...build, gear: [] }, `${name} in ${team}`).toEqual({ ...own, gear: [] });
  });

  it("wears the same gear in every team, or OTHER_GEAR says why not", () => {
    const differing = builds.filter(({ build, own }) => own !== undefined && worn(build) !== worn(own));
    const reasonsFor = ({ team, name }: { team: string; name: string }) => otherGear(team, name);
    expect(differing.filter((one) => reasonsFor(one).length !== 1).map(({ team, name }) => `${name} in ${team}`), "one reason in OTHER_GEAR, or the roster's gear").toEqual([]);
    // One reason is one build: a copy of it that a correction missed shows here.
    for (const reason of OTHER_GEAR) {
      for (const operator of reason.operators) {
        const its = differing.filter((one) => one.name === operator && reasonsFor(one)[0] === reason);
        expect(new Set(its.map(({ build }) => worn(build))).size, `${operator}, ${reason.why}: in ${its.map(({ team }) => team).join(", ")}`).toBe(1);
      }
    }
  });
});
