// tests/helpers/rotation.ts playRotation (round 56, the round-55-combo-order report point 5): a kit test's rotation whose
// step can't start fails naming the step, the engine's refusal and the readings it plays under, so an order accident
// (combo-queue) reads as one without reading the test.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import type { RotationAction } from "@efsim/engine";
import { playRotation, rotationFailure } from "./helpers/rotation.ts";

const data = loadGameData();
const A = "chr_0023_antal";
const example = readScenario(new URL("../examples/antal-focus.scenario.json", import.meta.url).pathname);

describe("playRotation", () => {
  it("plays a rotation that plays, to the fight's end", () => {
    const s = playRotation(data, example);
    expect(s.frame).toBe(example.durationFrames);
    expect(rotationFailure(data, example)).toBeNull();
  });

  // Round 68 (the round-67-teammates report point 5): a kit test that reads "the hits after X" takes none from the
  // teammate model.
  it("plays no teammate's own attack with teammates off", () => {
    const team = example.team.length > 1 ? example : { ...example, team: [...example.team, ...readScenario(new URL("../examples/akekuri-laevatain.scenario.json", import.meta.url).pathname).team] };
    expect(playRotation(data, team).casts.some((c) => c.teammate)).toBe(true);
    expect(playRotation(data, team, team.rotation, team.durationFrames, { teammates: "off" }).casts.some((c) => c.teammate)).toBe(false);
  });

  it("names the step, the refusal and the reading it plays under (Antal's example before round 55: an order accident)", () => {
    // Gilberta's combo, then Antal's at 9.23 s: under the default combo-queue `queue` his older icon goes first, so hers
    // waits behind it until her own window has closed.
    const mine = example.rotation.findIndex((a) => a.operator === A && a.skill === `${A}_combo_skill`);
    const hers = example.rotation[mine + 1] as RotationAction;
    const rotation = [...example.rotation.slice(0, mine), hers, { operator: A, skill: `${A}_combo_skill`, at: Math.round(9.23 * 30) }, ...example.rotation.slice(mine + 2)];
    const f = rotationFailure(data, example, rotation);
    expect(f).toMatchObject({ index: mine, step: hers });
    expect(f?.readings).toContainEqual({ id: "combo-queue", reading: "queue", playsUnder: ["free", "stack"] });
    expect(() => playRotation(data, example, rotation)).toThrow(
      new RegExp(`^step ${mine + 1} of ${rotation.length} \\(Gilberta ${hers.skill}\\) can't start: [^\\n]+\\n(?:.*\\n)*  it plays under combo-queue=free or combo-queue=stack \\(the run reads combo-queue=queue\\): the engine's combo-queue rule refused it, not the kit`),
    );
    // Under the reading it names, it plays.
    expect(() => playRotation(data, { ...example, options: { ...example.options, assume: { ...example.options.assume, "combo-queue": "free" } } }, rotation)).not.toThrow();
  });

  it("says when no other reading lets the step start", () => {
    // A second ultimate right after the first: no energy, whatever the readings.
    const ult = example.rotation.find((a) => a.skill.endsWith("_ultimate_skill")) as RotationAction;
    const at = example.rotation.indexOf(ult);
    const rotation = [...example.rotation.slice(0, at + 1), { operator: ult.operator, skill: ult.skill }];
    expect(() => playRotation(data, example, rotation)).toThrow(/needs \d+ ultimate energy[\s\S]*no other reading of the \d+ the run read lets it start/);
  });
});
