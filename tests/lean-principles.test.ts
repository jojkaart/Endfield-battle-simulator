// The principles of the lean core a test can hold (docs/design/lean-core.md): what is in it, how large it is, and that
// nothing is made while it plays. Clippy holds the length of a function and its parameters (npm run lint).
// scans: packages/lean/
import { execFile } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { promisify } from "node:util";
import { beforeAll, describe, expect, it } from "vitest";
import { readScenario } from "@efsim/cli";
import { FPS, rulesScenario, type TimelineScenario } from "@efsim/engine";
import { LeanCore, USUAL_PLAYER, builtCore, compileFight, compileRules, energyAtStart } from "@efsim/lean";
import { readFight } from "../scripts/lean-fights.ts";
import { CEILINGS, coreFiles, kindsOf, sizesOf, stateFieldsOf } from "../scripts/lean-sizes.ts";
import { supportedFights } from "./helpers/lean.ts";
import { testTimeout } from "./helpers/timeout.ts";

// Built here, where no time limit of a test counts it.
builtCore();
const fight = readFight();
const files = coreFiles();

describe("what the core holds", () => {
  it("names no operator, weapon, gear or enemy", () => {
    const { data } = fight;
    const ids = /\b(chr|wpn|suit|eny|item|equip|buff)_\w*\d/g;
    const names = [data.operators, data.weapons, data.gearSets].flatMap((of) => Object.values(of).map((x) => x.name));
    const found = files.flatMap(({ file, text }) => [...(text.match(ids) ?? []), ...names.filter((name) => new RegExp(`\\b${name.replace(/[.+*?()]/g, "\\$&")}\\b`).test(text))].map((x) => `${file}: ${x}`));
    expect(found).toEqual([]);
  });

  it("uses only the files above it, but for triggers and landings, which set each other off", () => {
    const order = files.find(({ file }) => file === "lib.rs")?.code.map((line) => /mod (\w+);/.exec(line)?.[1]) ?? [];
    const wrong = files.flatMap(({ file, code }) => {
      const own = file.replace(/\.rs$|\/.*$/, "");
      const uses = code.flatMap((line) => [...line.matchAll(/crate::(\w+)/g)].map(([, used]) => used as string));
      return uses.filter((used) => order.indexOf(used) >= order.indexOf(own) && used !== own).map((used) => `${own} uses ${used}`);
    });
    expect([...new Set(wrong)].sort()).toEqual(["landing uses triggers", "status_damage uses triggers"]);
  });

  it("lets no rule read the statistics", () => {
    const readers = files.filter(({ file, code }) => !["statistics.rs", "fight.rs", "border.rs"].includes(file) && /statistics\s*\.(?!landed\(|gave_|noted_|wants_raises\(|raises_of_atk\()/.test(code.join("\n")));
    // It only tells how much there was.
    expect(readers.map(({ file }) => file)).toEqual(["tries.rs"]);
  });

  it.each(Object.entries(sizesOf(files)))("keeps its %s under their ceiling", (size, is) => {
    expect(is).toBeLessThanOrEqual(CEILINGS[size as keyof typeof CEILINGS]);
  });
});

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
    // What no kit shows alone: Liino's hits follow whom the player controls, whom Laevatain's ultimate changes; Arcane
    // reads another attribute in Will gear; and no control stops the boss Si.
    const [pair, arcane] = ["liino-laevatain", "arcane-will-solo"].map((name) => rulesScenario(fight.data, readScenario(`examples/${name}.scenario.json`)));
    const { team, target, ...rest } = pair as TimelineScenario;
    const together = { ...rest, team: [...team, ...(arcane as TimelineScenario).team], controlled: "chr_0035_liino", target: { ...target, enemy: "eny_0134_jsspsi" } };
    // Only a fight somebody watched says how much HP the enemy has left, which Chen's first potential asks for.
    const { enemyHp: _hp, ...chenAlone } = rulesScenario(fight.data, readScenario("examples/chen-solo.scenario.json"));
    const watched = compileFight(fight.data, { ...chenAlone, team: chenAlone.team.map((build) => ({ ...build, potential: 5 })) }, { watched: true });
    const short = compileFight(fight.data, fight.scenario, { toStagger: true });
    [...supportedFights(fight), compileFight(fight.data, together), watched, short].forEach(({ model }) => note(model));
  }, testTimeout(120_000));

  it("has a kit for each kind of condition, value, action and application", () => {
    const written = (name: string) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
    const unused = kindsOf(files).filter(({ name }) => !words.has(written(name)) && !fields.has(written(name)));
    expect(unused).toEqual([]);
  });

  it("has a kit for each field that can be left out, and for both answers of each flag", () => {
    const alwaysTheSame = [...fields].filter(([, { answers, holds }]) => !holds && answers.size === 1);
    expect(alwaysTheSame.map(([field]) => field)).toEqual([]);
  });

  it("reads every field of a fight's state", () => {
    const code = files.flatMap((file) => file.code).join("\n");
    const isRead = (name: string) => new RegExp(`\\.${name}\\b(?!\\s*(?:=[^=]|[-+*]=|\\())|[{,]\\s*(?:ref )?${name}\\s*[,}]`).test(code);
    expect(stateFieldsOf(files).filter(({ name }) => !isRead(name))).toEqual([]);
  });
});

describe("playing", () => {
  const { model, names } = compileFight(fight.data, fight.scenario);
  const rules = compileRules(names, fight.list, USUAL_PLAYER);
  const energy = energyAtStart(names, fight.scenario);
  const seeds = Array.from({ length: 8 }, (_, i) => 1001 + i);

  it("takes no more memory for the second thousand fights than for the first", () => {
    const short = compileFight(fight.data, { ...fight.scenario, durationFrames: 10 * FPS });
    const core = new LeanCore(short.model);
    const played = compileRules(short.names, fight.list, USUAL_PLAYER);
    // Few at a time: the room a long report leaves free would hide what they keep.
    const some = Array.from({ length: 50 }, (_, i) => i);
    const memoryAfterThem = () => {
      for (let i = 0; i < 20; i++) core.play(some, { rules: played }, { energy });
      return core.memoryBytes();
    };
    const before = memoryAfterThem();
    expect(memoryAfterThem()).toBe(before);
  });

  it("plays the same fight whatever is counted of it", () => {
    const core = new LeanCore(model);
    const [plain, all] = [core.play(seeds, { rules }, { energy }), core.play(seeds, { rules }, { energy, record: true, looks: true, endState: true })];
    const withoutThem = all.map(({ run, statistics }) => ({ run: { ...run, looks: null }, statistics: { ...statistics, record: null } }));
    expect(withoutThem).toEqual(plain.map(({ run, statistics }) => ({ run, statistics })));
  });

  it("counts every landing in its hit's and in the whole damage", () => {
    const { statistics } = new LeanCore(model).playOne(1001, { rules }, { energy, record: true });
    const landings = statistics.record?.landings ?? [];
    const tallies = [...statistics.hits, ...statistics.statuses];
    const sum = (list: readonly { readonly damage: number }[]) => list.reduce((all, x) => all + x.damage, 0);
    expect(tallies.reduce((all, x) => all + x.landings, 0)).toBe(landings.length);
    expect(sum(tallies) / statistics.damage).toBeCloseTo(1, 12);
    expect(sum(landings) / statistics.damage).toBeCloseTo(1, 12);
  });

  it("plays the same in four processes at once, and waits for none", async () => {
    const plays = `
      import { LeanCore, USUAL_PLAYER, compileFight, compileRules, energyAtStart } from "@efsim/lean";
      import { readFight } from "./scripts/lean-fights.ts";
      const { data, scenario, list } = readFight();
      const { model, names } = compileFight(data, { ...scenario, durationFrames: 900 });
      console.log(JSON.stringify(new LeanCore(model).play([1001], { rules: compileRules(names, list, USUAL_PLAYER) }, { energy: energyAtStart(names, scenario) })));`;
    const answers = await Promise.all([1, 2, 3, 4].map(() => promisify(execFile)("node", ["--input-type=module", "-e", plays])));
    expect(JSON.parse(answers[0]?.stdout as string)).toMatchObject([{ statistics: { damage: expect.any(Number) } }]);
    expect(new Set(answers.map(({ stdout }) => stdout)).size).toBe(1);
    const code = readdirSync("packages/lean/src", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
    expect(code.filter((file) => /\w*lock(ed|file)?\(|(test|view)lock|"wx"/i.test(readFileSync(`packages/lean/src/${file}`, "utf8")))).toEqual([]);
  });

  it("plays a seed the same beside other seeds and after other teams", () => {
    const core = new LeanCore(model);
    const other = compileFight(fight.data, { ...fight.scenario, controlled: fight.scenario.team[2]?.operator as string });
    const alone = core.playOne(1003, { rules }, { energy });
    new LeanCore(other.model).play([1003], { rules: compileRules(other.names, { ...fight.list, rules: [] }, USUAL_PLAYER) }, { energy });
    expect(core.play(seeds, { rules }, { energy })[2]).toEqual(alone);
  });
});
