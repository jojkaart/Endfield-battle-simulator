// `efsim zmdlogs core` plays a logged fight on the lean core beside the old replay. What the core is told is what the log
// shows and what the placement read from it, never what the old engine worked out (docs/design/lean-core-stage5.md): such
// an answer raises the share the two agree on and looks like success. Round 138 told it four of them, and only the second
// review saw it. So every line that takes something from the old replay, its check or its casts is listed here with why,
// in the driver's modules: watchedlog.ts and what it imports beside it.
// scans: packages/cli/src/
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { codeLines, codeText } from "./helpers/code-text.ts";

const DRIVER = "packages/cli/src/watchedlog.ts";
const ROOT = new URL("..", import.meta.url).pathname;

/** The old replay, the check around it, and a cast it made. */
const OLD = /\b(replay|composed|check|MadeCast|primaryCritRead)\b/;

/** What only hands the old replay on inside the driver, or names its type: whoever takes something from it is listed below. */
const HANDS_ON = [
  "  primaryCritRead, unaidedScenario, valueFirings,",
  "export function watchLog(raw: GameData, fx: LogFixture, composed: CheckComposition): WatchedLog {",
  "  const check = composed.check();",
  "  const { replay } = check;",
  "  const casts = placedCasts(check);",
  "  const hits = new PlacedHits(compiled, fx, check, casts);",
  "  for (const { frame, owner, buff, given = null, ends, ticks } of buffClocks(ctx.kits, composed.placement, replay)) {",
  '  return { compiled, seen: seen.map(({ frame, what }) => [frame, what]), energy: atStart, lead, notSaid: notSaidOf(data, fx, composed, hits.notOfTheirCast) };',
  "function placedCasts({ data, fx, replay }: EngineCheck): PlacedCast[] {",
  "  private readonly check: EngineCheck;",
  "  constructor(compiled: CompiledFight, fx: LogFixture, check: EngineCheck, casts: readonly PlacedCast[]) {",
  "    this.check = check;",
  'type MadeCast = EngineCheck["replay"]["made"][number]["cast"];',
  'type Replay = EngineCheck["replay"];',
  "export function buffClocks(kits: Kits, placement: Placement, replay: Replay): BuffClock[] {",
  "  return [...endsListed(replay), ...endsShown(replay), ...ticksByHits(kits, placement)];",
  "function endsListed(replay: Replay): BuffClock[] {",
  "function endsShown(replay: Replay): BuffClock[] {",
];

/** What is taken from it, and why it is what the log shows; what each is worth is section 4's table. */
const TAKEN: readonly (readonly [line: string, why: string])[] = [
  ['type ReplayedCast = Pick<MadeCast, "operator" | "landings"> & Partial<Pick<MadeCast, "kind" | "teammate" | "chanceJumps" | "cutAt" | "whiffs" | "expires">>;', "the placement's: whose cast, its logged hits, which chances they show, where it was cut short"],
  ["  for (const { frame, level } of loggedReactionLevels(data, fx, composed.placement, replay)) say(frame - 1, LAST, { stacks: level });", "the log's status level, which the old replay's reactions say the frame of"],
  ['  for (const { frame, frames, clocks } of logClockHolds(fx, { hidden: replay.hiddenHolds?.holds ?? [], breaks: early, breakFrames })) say(frame, FIRST, { hold: { frames, all: clocks === "all" } });', "the placement's hidden holds"],
  ["function notSaidOf(data: GameData, fx: LogFixture, { placement, replay: { replay } }: CheckComposition, notOfTheirCast: number): Readonly<Record<string, number>> {", "counted for the reader, not told"],
  [`    "casts the old replay couldn't make": replay.failed.length,`, "counted for the reader, not told"],
  ["  const before = (replay.beforeLog ?? []).map((cast) => ({ cast: { ...cast, landings: [] }, skillId: cast.skillId, frame: frameOf(cast.start) }));", "presses before the log's first, shown by what they left"],
  ["  const made = replay.made.filter(({ cast, skillId }) => !cast.expires && !followsAnother.has(skillId)).map(({ cast, skillId, frame }) => ({ cast, skillId, frame: Math.max(0, frame) }));", "the casts as placed; of the skills one logged key can be, the old engine's state chose"],
  ["    return hit === undefined ? null : (hit.crit ?? primaryCritRead(this.check, hit));", "a crit the log doesn't mark, read from the hit's logged damage"],
  ["  return replay.logEnds.flatMap(({ buff: key, appliedAt, end }) => {", "ends the log lists"],
  ["    const all = (frame: number) => (replay.stateAt(frame)?.buffs ?? []).filter((x) => x.owner === owner && x.id === buff);", "only when to say a listed end: while the buff still runs"],
  ["  return replay.skipped.flatMap(({ cast, frame }) => (cast.expires && cast.whileBuff ? [{ frame, owner: cast.operator, buff: cast.whileBuff.buff, ends: frame, ticks: null }] : []));", "ends that a logged skill following them shows"],
];

/** The driver's modules: the first and, from each, what it imports beside it. */
function modulesOf(first: string): string[] {
  const found = [first];
  for (const file of found) {
    for (const [, path] of readFileSync(join(ROOT, file), "utf8").matchAll(/from "(\.[^"]+)"/g)) {
      const module = join(dirname(file), path as string);
      if (!found.includes(module) && existsSync(join(ROOT, module))) found.push(module);
    }
  }
  return found;
}

describe("what the lean core is told of a logged fight", () => {
  const modules = modulesOf(DRIVER);
  const lines = modules.flatMap((file) => codeLines(readFileSync(join(ROOT, file), "utf8"), OLD).map(({ i, line }) => ({ at: `${file}:${i + 1}`, line: line.trimEnd() })));
  const known = [...HANDS_ON, ...TAKEN.map(([line]) => line)];

  it("takes nothing from the old replay but what is listed here with why", () => {
    expect(
      lines.filter(({ line }) => !known.includes(line)).map(({ at, line }) => `${at}: ${line.trim()}`),
      "does the log show it, and does an old engine that is wrong there tell the core nothing false? Then list it with why, and give it its row in lean-core-stage5.md section 4",
    ).toEqual([]);
  });

  it("lists no line that is gone", () => {
    expect(known.filter((line) => !lines.some((x) => x.line === line))).toEqual([]);
  });

  it("keeps the replay's names in its modules", () => {
    // Under another name it would be read unseen.
    const code = modules.map((file) => codeText(readFileSync(join(ROOT, file), "utf8"))).join("\n");
    expect(code.match(/\b(?!replay\b|check\b|composed\b)\w+: (Replay|EngineCheck|CheckComposition)\b/g) ?? []).toEqual([]);
  });
});
