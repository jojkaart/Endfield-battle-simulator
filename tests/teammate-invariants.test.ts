// A teammate runs one chain (timeline/teammates.ts teammateAttack schedules its next attack, one `auto` entry per
// operator): every simulation's states hold at most one pending `auto` per operator. Round 71 (the
// round-70-unaided-variants report point 1): replayrun.ts withCastBeforeLog merged its pre-fight run's scheduled entries
// back by object identity, and an `auto` the run took and scheduled again is a new object, so every teammate of a fight
// with a pre-fight press ran two chains in the unaided and forced runs from round 67 to round 70 (1d91: Arcane's steps
// ×2). The log check has no teammate attacks, so the snapshots, identity and the pending logs were blind to it by
// construction; this file is the simulation's side: every example, and the unaided and forced runs of fights with and
// without a pre-fight press.
import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { replayStates, type TimelineState } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { forcedTeammateRun, logBuffReplay, unaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";
import { doubledAutos, pendingAutos } from "./helpers/state.ts";

const data = loadGameData();
const dir = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "examples");
const files = readdirSync(dir).filter((f) => f.endsWith(".scenario.json")).sort();

/** Each state's doubled operators, as "<where> <operator> ×n" lines: empty when every teammate ran one chain. */
function doubled(states: readonly (readonly [string, TimelineState])[]): string[] {
  return states.flatMap(([where, st]) => doubledAutos(st).map(([op, n]) => `${where} ${op} ×${n}`));
}

describe("pendingAutos", () => {
  it("counts the pending `auto` entries per operator and nothing else", () => {
    const st = { scheduled: [
      { kind: "auto", frame: 0, operator: "a", clock: { operator: "a" }, step: "opening" },
      { kind: "auto", frame: 9, operator: "a", clock: { operator: "a" }, step: "again" },
      { kind: "auto", frame: 3, operator: "b", clock: { operator: "b" }, step: "start" },
    ] } as unknown as TimelineState;
    expect([...pendingAutos(st)]).toEqual([["a", 2], ["b", 1]]);
    expect(doubledAutos(st)).toEqual([["a", 2]]);
  });
});

/**
 * The examples whose teammate chain is doubled today, an engine error this file found and a tooling round left as it
 * is (round 71: fixing it moves these examples' totals): Laevatain's ultimate takes control (KitSkill.takesControl)
 * while her own teammate attack is still pending, pushed past the ultimate by her casts (antal-focus: `again` at frame
 * 319), and the swap away from her (drivers.ts applyAt's `swap`, teammateStart) schedules a second one beside it: from
 * the swap on she runs two chains. The fix drops the operator's pending `auto` where a swap or a takesControl cast
 * schedules a fresh one (drivers.ts applyAt, casting.ts's takesControl line), then empties this list and updates the
 * examples' snapshot. Each entry is the first doubled state, so a change that moves it says so. Its record in
 * docs/open-problems.md: known model error "Laevatain's teammate chain doubled after her ultimate takes control".
 */
const KNOWN_DOUBLED: Readonly<Record<string, string>> = {
  "antal-focus.scenario.json": "press 9 after chr_0016_laevat ×2",
  "gilberta-gravity-field.scenario.json": "press 9 after chr_0016_laevat ×2",
};

describe("one pending teammate attack per operator", () => {
  it.each(files)("in every press's state of the example %s", (file) => {
    const run = replayStates(data, readScenario(join(dir, file)));
    const states: [string, TimelineState][] = [
      ...run.presses.flatMap((p, i): [string, TimelineState][] => [[`press ${i} before`, p.before], [`press ${i} after`, p.after]]),
      ["final", run.final],
    ];
    const known = KNOWN_DOUBLED[file];
    if (known === undefined) expect(doubled(states)).toEqual([]);
    else expect(doubled(states)[0], "a known doubled chain (KNOWN_DOUBLED): fixed or moved? update the list").toBe(known);
  });

  // 1d91 has a pre-fight press (Liino's Vocalist Stance at −0.57 s), the case round 70 found doubled; 1a77 has none.
  it.each(["1d91", "1a77"])("at every press of the unaided run and at the forced run's end of %s", (short) => {
    const fx = devFixture(short);
    const replay = logBuffReplay(data, fx);
    const states: [string, TimelineState][] = [];
    unaidedRun(data, short, fx, { replay, atPress: (st, i) => states.push([`press ${i}`, st]) });
    states.push(["forced final", forcedTeammateRun(data, fx, { replay }).final]);
    expect(states.length).toBeGreaterThan(10);
    // A teammate's chain is there to double: some state holds an `auto`.
    expect(states.some(([, st]) => pendingAutos(st).size > 0)).toBe(true);
    expect(doubled(states)).toEqual([]);
  });
});
