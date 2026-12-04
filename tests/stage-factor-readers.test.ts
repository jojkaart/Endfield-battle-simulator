// Every reader of a fixture's stage factors takes packages/logs stage.ts (round 31, the round-32-stages report point 1:
// the window test `t >= w.from && t < w.to` lived in five places, three of them on a ms, so the breaking hit's identity
// was lost before the test and a break phase's end changed six files; round 40, the round-39-stages report point 3: a
// skill entry, StageSkillEntry, is no window until stageFactorsOf expands it, so a raw read of the field skips the
// enrage's windows). A static check, as tests/assumption-readers.test.ts does for the readings: no source or test outside
// stage.ts reads LogFixture.stageFactors itself but for its count (`.length`); a window is stageFactorAt(fx, hitOrMs),
// every window stageFactorsOf(fx), a skill entry as written stageSkillEntries(fx). A fixture literal (`stageFactors:`)
// and a type (`Pick<LogFixture, "stageFactors">`) aren't reads.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = new URL("..", import.meta.url).pathname;
const sources = (dir: string) =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));

/** A read of the fixture field other than its count: a member access, a loop over it, an argument. */
const FIELD_READ = /\.stageFactors\b(?!\s*\??\.length\b)|\{[^}]*\bstageFactors\b[^}]*\}\s*=[^=>]/;

describe("stage factor readers", () => {
  it("read a fixture's stage factors only through packages/logs/src/stage.ts (stageFactorAt, stageFactorsOf, stageSkillEntries)", () => {
    const offenders = ["packages/engine/src", "packages/logs/src", "packages/cli/src", "packages/data/src", "scripts", "tests"]
      .flatMap(sources)
      .filter((f) => !f.endsWith("logs/src/stage.ts") && !f.endsWith("tests/stage-factor-readers.test.ts"))
      .flatMap((f) =>
        readFileSync(join(ROOT, f), "utf8")
          .split("\n")
          .map((line, i) => ({ i, line }))
          .filter(({ line }) => FIELD_READ.test(line) && !/^\s*(\/\/|\*)/.test(line))
          .map(({ i, line }) => `${f}:${i + 1}: ${line.trim().slice(0, 120)}`),
      );
    expect(offenders, "a fixture's stageFactors read outside stage.ts: stageFactorAt(fx, hitOrMs) for the window at a logged hit (a break phase's breaking hit is inside it), stageFactorsOf(fx) for every window (a skill entry expanded), stageSkillEntries(fx) for a skill entry as written").toEqual([]);
  });

  it("knows the forms it refuses", () => {
    for (const line of ["fx.stageFactors?.find((w) => t >= w.from)", "(fx.stageFactors ?? []).some((w) => w.to > t)", "for (const w of fx.stageFactors ?? [])", "const ws = d.fx.stageFactors;", "f(fx.stageFactors)", "const { stageFactors } = fx;"]) expect(FIELD_READ.test(line), line).toBe(true);
    for (const line of ["if (fx.stageFactors?.length) return", "stageFactorAt(fx, h)?.factor", "stageFactorsOf(fx).some((w) => w.endsAtBreak)", "{ ...fx, stageFactors: [] }", 'Pick<LogFixture, "stageFactors">']) expect(FIELD_READ.test(line), line).toBe(false);
  });
});
