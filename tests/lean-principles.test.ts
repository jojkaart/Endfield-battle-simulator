// The principles of the lean core a test can hold (docs/design/lean-core.md): what is in it, how large it is, and that
// nothing is made while it plays. Clippy holds the length of a function and its parameters (npm run lint).
// scans: packages/lean/
import { execFile } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { promisify } from "node:util";
import { beforeAll, describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { LeanCore, builtCore, compileFight, compileRules } from "@efsim/lean";
import { readFight } from "../scripts/lean.ts";
import { coreFiles, rustCode, supportedFights } from "./helpers/lean.ts";
import { madeUpFights } from "./helpers/lean-rules.ts";
import { testTimeout } from "./helpers/timeout.ts";
import "./lean-acting.test.ts";
import "./lean-player.test.ts";
import "./lean-rules-giving.test.ts";
import "./lean-rules.test.ts";

/** What the core may come to (principle 13): raised only in a commit that says what was tried instead. */
const CEILINGS = { lines: 4300, linesOfAFile: 300, kinds: 110, stateFields: 130 };

// Built here, where no time limit of a test counts it.
builtCore();
const fight = readFight();
const files = coreFiles().map(({ file, text }) => ({ file, text, code: rustCode(text) }));
const codeOf = (is: (file: string) => boolean) => files.filter(({ file }) => is(file)).flatMap(({ code }) => code).join("\n");
const inModel = (file: string) => file.startsWith("model") || file === "kinds.rs" || file === "zones.rs";

/** The variants of the enums in some code, as Enum::Variant. */
function variantsOf(code: string): { readonly of: string; readonly name: string }[] {
  const enums = [...code.matchAll(/pub enum (\w+) \{\n([\s\S]*?)\n\}/g)];
  return enums.flatMap(([, of, body]) => [...(body as string).matchAll(/^ {4}([A-Z]\w*)/gm)].map(([, name]) => ({ of: of as string, name: name as string })));
}

/** The fields of the structs a fight's state is made of: those serde writes for the comparison. */
function stateFields(): { readonly of: string; readonly name: string }[] {
  const structs = files.flatMap(({ text }) => [...text.matchAll(/#\[derive\(([^)]*)\)\](?:\n\s*#\[.*\])*\n(?:pub )?struct (\w+) \{\n([\s\S]*?)\n\}/g)]);
  const ofState = structs.filter(([, derives, name]) => /Clone/.test(derives as string) && /Serialize/.test(derives as string) && !/Tally|Statistics|Landing/.test(name as string));
  return ofState.flatMap(([, , of, body]) => [...(body as string).matchAll(/^ {4}(?:pub )?(\w+):/gm)].map(([, name]) => ({ of: of as string, name: name as string })));
}

describe("what the core holds", () => {
  it("names no operator, weapon, gear or enemy", () => {
    const { data } = fight;
    const ids = /\b(chr|wpn|suit|eny|item|equip|buff)_\w*\d/g;
    const names = [data.operators, data.weapons, data.gearSets].flatMap((of) => Object.values(of).map((x) => x.name));
    const found = files.flatMap(({ file, text }) => [...(text.match(ids) ?? []), ...names.filter((name) => new RegExp(`\\b${name.replace(/[.+*?()]/g, "\\$&")}\\b`).test(text))].map((x) => `${file}: ${x}`));
    expect(found).toEqual([]);
  });

  it("uses only the files above it, but for triggers and landings, which set each other off", () => {
    const order = rustCode(coreFiles().find(({ file }) => file === "lib.rs")?.text as string).map((line) => /mod (\w+);/.exec(line)?.[1] as string);
    const wrong = files.flatMap(({ file, code }) => {
      const own = file.replace(/\.rs$|\/.*$/, "");
      const uses = code.flatMap((line) => [...line.matchAll(/crate::(\w+)/g)].map(([, used]) => used as string));
      return uses.filter((used) => order.indexOf(used) >= order.indexOf(own) && used !== own).map((used) => `${own} uses ${used}`);
    });
    expect([...new Set(wrong)].sort()).toEqual(["landing uses triggers", "status_damage uses triggers"]);
  });

  it("lets no rule read the statistics", () => {
    const readers = files.filter(({ file, code }) => !["statistics.rs", "fight.rs", "border.rs"].includes(file) && /statistics\s*\.(?!landed\(|gave_)/.test(code.join("\n")));
    expect(readers.map(({ file }) => file)).toEqual(["player.rs"]);
  });

  it("keeps under its ceilings", () => {
    const lines = files.map(({ file, code }) => [file, code.length] as const);
    expect(lines.filter(([, count]) => count > CEILINGS.linesOfAFile)).toEqual([]);
    expect(lines.reduce((sum, [, count]) => sum + count, 0)).toBeLessThanOrEqual(CEILINGS.lines);
    expect(variantsOf(codeOf(inModel)).length).toBeLessThanOrEqual(CEILINGS.kinds);
    expect(stateFields().length).toBeLessThanOrEqual(CEILINGS.stateFields);
  });
});

// While stage 2 lasts the rules' own made-up kits count as well (their tests, imported above, play first): most features
// wait for another set's before a kit of the game plays. The stage's last round takes them out again.
describe("what the kits use of it", () => {
  /** By name of a field: the answers it had, and whether it held something larger. */
  const fields = new Map<string, { readonly answers: Set<unknown>; holds: boolean }>();
  const words = new Set<string>();
  beforeAll(() => {
    const note = (value: unknown): void => {
      if (value === null || typeof value !== "object") return void words.add(String(value));
      if (Array.isArray(value)) return value.forEach(note);
      for (const [field, x] of Object.entries(value)) {
        const seen = fields.get(field) ?? { answers: new Set(), holds: false };
        if (x === null || typeof x === "boolean") seen.answers.add(x);
        else seen.holds = true;
        fields.set(field, seen);
        note(x);
      }
    };
    [...supportedFights(fight), ...madeUpFights].forEach(({ model }) => note(model));
  }, testTimeout(120_000));

  it("has a kit for each kind of condition, value, action and application", () => {
    const written = (name: string) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
    const unused = variantsOf(codeOf(inModel)).filter(({ name }) => !words.has(written(name)) && !fields.has(written(name)));
    expect(unused).toEqual([]);
  });

  it("has a kit for each field that can be left out, and for both answers of each flag", () => {
    const alwaysTheSame = [...fields].filter(([, { answers, holds }]) => !holds && answers.size === 1);
    expect(alwaysTheSame.map(([field]) => field)).toEqual([]);
  });

  it("reads every field of a fight's state", () => {
    const code = codeOf(() => true);
    const isRead = (name: string) => new RegExp(`\\.${name}\\b(?!\\s*(?:=[^=]|[-+*]=|\\())|[{,]\\s*(?:ref )?${name}\\s*[,}]`).test(code);
    expect(stateFields().filter(({ name }) => !isRead(name))).toEqual([]);
  });
});

describe("playing", () => {
  const { model, names } = compileFight(fight.data, fight.scenario);
  const rules = compileRules(names, fight.list);
  const seeds = Array.from({ length: 8 }, (_, i) => 1001 + i);

  it("takes no more memory for the second thousand fights than for the first", () => {
    const short = compileFight(fight.data, { ...fight.scenario, durationFrames: 10 * FPS });
    const core = new LeanCore(short.model);
    const played = compileRules(short.names, fight.list);
    // Few at a time: the room a long report leaves free would hide what they keep.
    const some = Array.from({ length: 50 }, (_, i) => i);
    const memoryAfterThem = () => {
      for (let i = 0; i < 20; i++) core.play(some, { rules: played });
      return core.memoryBytes();
    };
    const before = memoryAfterThem();
    expect(memoryAfterThem()).toBe(before);
  });

  it("plays the same fight whatever is counted of it", () => {
    const core = new LeanCore(model);
    const [plain, all] = [core.play(seeds, { rules }), core.play(seeds, { rules }, { landings: true, endState: true })];
    expect(all.runs).toEqual(plain.runs);
    expect({ ...all.statistics, landings: null }).toEqual(plain.statistics);
  });

  it("counts every landing in its hit's and in the whole damage", () => {
    const { statistics } = new LeanCore(model).play(seeds, { rules }, { landings: true });
    const landings = statistics.landings ?? [];
    const tallies = [...statistics.hits, ...statistics.statuses];
    const sum = (list: readonly { readonly damage: number }[]) => list.reduce((all, x) => all + x.damage, 0);
    expect(tallies.reduce((all, x) => all + x.landings, 0)).toBe(landings.length);
    expect(sum(tallies) / statistics.damage).toBeCloseTo(1, 12);
    expect(sum(landings) / statistics.damage).toBeCloseTo(1, 12);
  });

  it("plays the same in four processes at once, and waits for none", async () => {
    const plays = `
      import { LeanCore, compileFight, compileRules } from "@efsim/lean";
      import { readFight } from "./scripts/lean.ts";
      const { data, scenario, list } = readFight();
      const { model, names } = compileFight(data, { ...scenario, durationFrames: 900 });
      console.log(JSON.stringify(new LeanCore(model).play([1001], { rules: compileRules(names, list) })));`;
    const answers = await Promise.all([1, 2, 3, 4].map(() => promisify(execFile)("node", ["--input-type=module", "-e", plays])));
    expect(JSON.parse(answers[0]?.stdout as string)).toMatchObject({ statistics: { damage: expect.any(Number) } });
    expect(new Set(answers.map(({ stdout }) => stdout)).size).toBe(1);
    const code = readdirSync("packages/lean/src", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
    expect(code.filter((file) => /\w*lock(ed|file)?\(|(test|view)lock|"wx"/i.test(readFileSync(`packages/lean/src/${file}`, "utf8")))).toEqual([]);
  });

  it("plays a seed the same beside other seeds and after other teams", () => {
    const core = new LeanCore(model);
    const other = compileFight(fight.data, { ...fight.scenario, controlled: fight.scenario.team[2]?.operator as string });
    const alone = core.play([1003], { rules }).runs[0];
    new LeanCore(other.model).play([1003], { rules: compileRules(other.names, { ...fight.list, rules: [] }) });
    expect(core.play(seeds, { rules }).runs[2]).toEqual(alone);
  });
});
