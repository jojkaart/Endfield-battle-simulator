// The rule driver's event stepping against its frame-by-frame reference (engine policy.ts playRules; docs/design/rules.md
// "Rule-based rotations"). The checks on a rules run: tests/policy-checks.test.ts. The example teams are rules.ts
// exampleTeams (round 71): a new examples/ team is checked by being there.
// scans: examples/
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { framesOf, playRules, resolveRuleList, simulate, type GameData, type KitTrigger, type OperatorKit } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { readRuleList } from "../packages/cli/src/rules.ts";
import { fightOf, type Act } from "../scripts/lean-kits.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLE_TEAMS = exampleTeams();
const example = (t: string, zero = false) => {
  const sc = readScenario(join(ROOT, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
  return { sc, list: resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`))) };
};

describe("event stepping", () => {
  it("a wait of no whole number of frames ends on the next one", () => {
    const { sc } = example("si-mimino-rossi-akekuri");
    const fight = { ...sc, durationFrames: framesOf(5), rotation: [] };
    const battle = (operator: string) => ({ operator, cast: "battle" as const });
    const list = resolveRuleList(data, sc.team.map((b) => b.operator), { opener: [battle("Si")], rules: [{ when: { since: { ...battle("Si"), atLeast: 0.55 } }, do: battle("Rossi") }] });
    const at = (stepping: "events" | "frames") => playRules(data, fight, list, { seed: 3, stepping }).rotation.map((a) => a.at);
    expect(at("events")).toContain(17);
    expect(at("events")).toEqual(at("frames"));
  });

  // By events it was 53 and frame by frame 18 until round 134: a stop beginning on the jump's frame hid where it landed.
  it("looks where a jump lands, with a stop beginning on its frame", () => {
    const one: Act = { kind: "combo", hits: [], timing: { durationFrames: 60, exclusiveFrames: 50, jumps: [{ at: 4, to: 15, conditional: false }], windows: [{ from: 10, to: 30, skills: ["a.next"] }] } };
    const breaks: Act = { kind: "battle", hits: [{ at: 4, poise: 100_000 }] };
    const made = fightOf({ a: { skills: { one, next: { kind: "battle", hits: [] } } }, b: { skills: { breaks } } }, {});
    const [a, b] = made.scenario.team.map((x) => x.operator) as [string, string];
    const list = { opener: [{ operator: b, cast: "battle" }, { operator: a, cast: "combo" }, { operator: a, cast: "battle" }], rules: [] } as const;
    const at = (stepping: "events" | "frames") => playRules(made.data, made.scenario, list, { seed: 1, stepping }).rotation[2]?.at;
    expect([at("frames"), at("events")]).toEqual([4, 4]);
  });

  it.each(EXAMPLE_TEAMS)("%s: the same run as stepping frame by frame (several seeds, full energy and from zero)", (t) => {
    for (const [zero, seed] of [[false, 1], [false, 2], [false, 3], [true, 4]] as const) {
      const { sc, list: l } = example(t, zero);
      const fight90 = { ...sc, durationFrames: 90 * 30, rotation: [] };
      const a = playRules(data, fight90, l, { seed });
      const b = playRules(data, fight90, l, { seed, stepping: "frames" });
      expect(a.rotation).toEqual(b.rotation);
      expect(a.dps).toBe(b.dps);
      expect(a.fired).toEqual(b.fired);
    }
  });
});

describe("a frame's next press", () => {
  it("sees what the press before it lands at once: by events, frame by frame and in simulate's replay", () => {
    const sc = readScenario(join(ROOT, "examples/si-laevatain-liino-gilberta.scenario.json"));
    // Made up: Gilberta's battle skill gives 100 SP with what lands on its frame 0. The team starts with SP for two.
    const GILBERTA = "chr_0013_aglina";
    const kit = data.kits.operators[GILBERTA] as OperatorKit;
    const sp: KitTrigger = { id: "sp", on: { event: "cast", kinds: ["battle"] }, by: "self", delay: 0, afterHits: true, do: [{ kind: "sp", value: 100 }] };
    const d: GameData = { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [GILBERTA]: { ...kit, triggers: [...kit.triggers, sp] } } } };
    const fight = { ...sc, durationFrames: framesOf(5), rotation: [] };
    const battle = (operator: string) => ({ operator, cast: "battle" as const });
    const list = resolveRuleList(d, sc.team.map((b) => b.operator), { opener: [{ operator: "Si", cast: "basic" }, battle("Liino"), battle("Gilberta"), battle("Laevatain")], rules: [] });
    const run = playRules(d, fight, list, { seed: 1 });
    expect(run.rotation.filter((a) => a.skill.endsWith("_normal_skill")).map((a) => a.at)).toEqual([0, 0, 0]);
    expect(playRules(d, fight, list, { seed: 1, stepping: "frames" }).rotation).toEqual(run.rotation);
    expect(simulate(d, { ...fight, rotation: run.rotation }).total).toBeCloseTo(run.total, 3);
  });
});

describe("event stepping with rule sets and the cues of 2026-11-22", () => {
  it("a Corrosion setup set, the ultimates-ready count and the ultimate gauge: the same run frame by frame", () => {
    // A list of a fixed shape (no sets of its own): the example's own sets would clash with the ones written here.
    const { sc } = example("typhoeus-arcane-liino-perlica", true);
    const base = fixedRules("perlica-flat");
    const l = resolveRuleList(data, sc.team.map((b) => b.operator), {
      ...base,
      sets: [{ name: "corrosion setup", when: { statusLevel: { status: "corrosion", below: 4 } } }],
      rules: [
        { when: { all: [{ ultimates: { atLeast: 2 } }, { ultimate: "Arcane" }] }, do: { operator: "Arcane", cast: "ultimate" } },
        { when: { energy: { operator: "Liino", atLeast: 60 } }, do: { operator: "Liino", cast: "combo" } },
        { when: { infliction: { element: "electric", atLeast: 2 } }, do: { operator: "Arcane", cast: "battle" }, set: "corrosion setup" },
        { when: { sp: { atLeast: 100 } }, do: { operator: "Perlica", cast: "battle" }, set: "corrosion setup" },
        ...base.rules,
      ],
    });
    const fight90 = { ...sc, durationFrames: framesOf(90), rotation: [] };
    const a = playRules(data, fight90, l, { seed: 5 });
    const b = playRules(data, fight90, l, { seed: 5, stepping: "frames" });
    expect(a.rotation).toEqual(b.rotation);
    expect(a.fired).toEqual(b.fired);
    expect(a.fired[2]).toBeGreaterThan(0);
  });
});
