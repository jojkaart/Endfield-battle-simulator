// The enemy's typical attacks in a simulation (round 82, the owner: "add enemy attacks so those combos light";
// engine timeline/enemyattacks.ts, packages/data enemyAttacks.ts, docs/design/timeline.md "The enemy's attacks"): the
// schedule from the enemy's attack skills and the logs' rhythm, common to every list on a seed, on by default in
// rulesFight (engine assumption enemy-attacks), and the rule driver's `attack` and `rhythm` cues.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import {
  FPS,
  advance,
  createContext,
  earliestStart,
  init,
  playRules,
  resolveRuleList,
  rulesFight,
  startsBy,
  typicalActionsOf,
  typicalAttacks,
  withSeconds,
  type RuleList,
  type TimelineScenario,
  type TimelineState,
} from "@efsim/engine";
import { castSkill } from "../packages/engine/src/timeline/casting.ts";
import { readScenario } from "@efsim/cli";
import { seedJobs } from "../packages/cli/src/diagnose.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EMBER = "chr_0009_azrila";
const SNOW = "chr_0014_aurora";
const ember = readScenario(join(ROOT, "examples/ember-guard.scenario.json"));
const snow = readScenario(join(ROOT, "examples/snowshine-counter.scenario.json"));

/** A scenario's fight as rulesFight plays it, `seconds` long, on `seed`, under `reading` of enemy-attacks. */
const fight = (sc: TimelineScenario, { seconds = 60, seed = 1001, reading }: { seconds?: number; seed?: number; reading?: string } = {}): TimelineScenario => {
  const f = rulesFight({ ...sc, enemyActions: [] }, seconds);
  return { ...f, options: { ...f.options, seed, assume: { ...f.options.assume, ...(reading ? { "enemy-attacks": reading } : {}) } } };
};

describe("the enemy's attack skills (EnemyData.attacks)", () => {
  it("Rhodagn's: its SkillData's damage frames from each skill's start, the Heat ones by their damage type", () => {
    const a = data.enemies.eny_0051_rodin?.attacks;
    expect(a?.skills.length).toBeGreaterThan(5);
    expect(a?.skills.find((s) => s.skill === "eny_0051_rodin_skill01")?.hits).toEqual([
      { frame: 204, element: "physical" },
      { frame: 340, element: "physical" },
    ]);
    expect(a?.skills.some((s) => s.hits.some((h) => h.element === "fire"))).toBe(true);
    expect(a?.target).toBe("team");
  });
});

describe("the schedule (typicalAttacks)", () => {
  /** Attack moments a minute (hits 1 s apart or more) over 32 seeds of a 300 s fight. */
  const momentsPerMinute = (enemy: string): number => {
    const a = data.enemies[enemy]?.attacks;
    if (!a) throw new Error(`no attacks for ${enemy}`);
    let moments = 0;
    for (let seed = 1001; seed < 1033; seed++) {
      let last = -Infinity;
      for (const x of typicalAttacks(a, seed, 300 * FPS)) {
        if (x.frame - last > FPS) moments++;
        last = x.frame;
      }
    }
    return moments / 32 / 5;
  };

  it("comes as often as the logs' evidence (6.4 moments a minute pooled; 6.6 in Rhodagn's 7e19, 6.8 in 04d4)", () => {
    expect(momentsPerMinute("eny_0051_rodin")).toBeGreaterThan(6.2);
    expect(momentsPerMinute("eny_0051_rodin")).toBeLessThan(7.4);
    expect(momentsPerMinute("eny_0125_fdcentur")).toBeGreaterThan(6.2);
    expect(momentsPerMinute("eny_0125_fdcentur")).toBeLessThan(7.4);
  });

  it("depends on the seed alone: two teams on one seed meet the same attacks, another seed others", () => {
    const frames = (sc: TimelineScenario) => typicalActionsOf(createContext(data, sc)).attack.map((x) => x.frame);
    const a = frames(fight(ember));
    expect(a.length).toBeGreaterThan(3);
    expect(frames(fight(snow))).toEqual(a);
    expect(frames(fight(ember, { seed: 1002 }))).not.toEqual(a);
    expect(typicalActionsOf(createContext(data, fight(ember, { reading: "none" }))).attack).toEqual([]);
  });

  it("rulesFight adds it unless the scenario times its own attacks", () => {
    expect(rulesFight(snow).enemyActions).toEqual(snow.enemyActions);
    const without: TimelineScenario = { ...snow, enemyActions: [] };
    expect(rulesFight(without).enemyActions?.map((s) => [s.kind, s.typical])).toEqual([
      ["attack", true],
      ["charge", true],
    ]);
  });
});

describe("a slow-down that starts later than its cast (state.ts PendingStop)", () => {
  // Camille's finisher holds the world from its frame 46: what comes up between the cast and the stop waits for it too.
  const CAMILLE = "chr_0033_camille";
  const FROM = 46;
  const sc = fight(readScenario(join(ROOT, "examples/camille-gilberta.scenario.json")));
  const ctx = createContext(data, sc);
  const attacks = typicalActionsOf(ctx).attack.map((a) => a.frame);
  // An attack 20 frames into the finisher, the next one after the stop.
  const k = attacks.findIndex((f, i) => f > 60 && (attacks[i + 1] ?? 0) > f + 60);
  const [first, second] = [attacks[k] as number, attacks[k + 1] as number];
  const cast = (st: TimelineState, skill: string, at: number) => castSkill(ctx, advance(ctx, st, at), CAMILLE, `${CAMILLE}_${skill}`, at, false).state;
  const next = (st: TimelineState) => st.scheduled.filter((x) => x.kind === "enemyAction" && x.act === "attack").map((x) => x.frame);
  const windowed = (st: TimelineState, until: number): TimelineState => ({ ...st, comboWindow: { x: { from: st.frame, until, count: 1 } } });
  const held = Math.round((data.skills[`${CAMILLE}_power_attack`]?.timing?.slowdowns[0]?.scales ?? []).reduce((n, v) => n + 1 - v, 0));

  it("holds the attack and the combo window that came up after the cast", () => {
    expect(data.skills[`${CAMILLE}_power_attack`]?.timing?.slowdowns.map((d) => d.from)).toEqual([FROM]);
    expect(held).toBeGreaterThan(0);
    const between = windowed(advance(ctx, cast(init(ctx), "power_attack", first - 20), first + 1), first + 100);
    expect(next(between)).toEqual([second]);
    const after = advance(ctx, between, first - 20 + FROM);
    expect(next(after)).toEqual([second + held]);
    expect(after.comboWindow["x"]?.until).toBe(first + 100 + held);
  });

  it("never starts where the cast ends before it", () => {
    const cut = cast(cast(init(ctx), "power_attack", first - 20), "attack1", first + 1);
    const after = advance(ctx, windowed(cut, first + 100), first - 20 + FROM);
    expect(next(after)).toEqual([second]);
    expect(after.comboWindow["x"]?.until).toBe(first + 100);
  });

  it("moves a teammate's next press as it will: judged across the stop or from its frame, the same start", () => {
    const GILBERTA = "chr_0013_aglina";
    const at = first - 20;
    const finisher = cast(init(ctx), "power_attack", at);
    const st = castSkill(ctx, advance(ctx, finisher, at + 10), GILBERTA, `${GILBERTA}_normal_skill`, at + 10, false).state;
    const next = { operator: GILBERTA, skill: `${GILBERTA}_normal_skill` };
    const start = earliestStart(ctx, advance(ctx, st, at + FROM), next);
    const frame = "frame" in start ? start.frame : NaN;
    expect(frame).toBeGreaterThan(at + FROM);
    expect(earliestStart(ctx, st, next)).toEqual({ frame });
    expect([startsBy(ctx, st, next, frame - 1), startsBy(ctx, st, next, frame)]).toEqual([false, true]);
  });
});

describe("the attacks light what an attack lights", () => {
  it("Ember's combo window opens at the first typical attack, never under enemy-attacks none", () => {
    const sc = fight(ember);
    const ctx = createContext(data, sc);
    const first = typicalActionsOf(ctx).attack[0]?.frame ?? NaN;
    const combo = { operator: EMBER, skill: `${EMBER}_combo_skill` };
    // Judged at the start, the combo waits for the attack's frame (the window the attack opens).
    const start = earliestStart(ctx, init(ctx), combo);
    expect("frame" in start ? start.frame : NaN).toBeGreaterThanOrEqual(first);
    expect("frame" in start ? start.frame : NaN).toBeLessThan(first + FPS);
    const none = createContext(data, fight(ember, { reading: "none" }));
    expect("error" in earliestStart(none, advance(none, init(none), first + 1), combo)).toBe(true);
  });

  it("a list pressing Ember's combo when lit presses it only with the attacks on", () => {
    const list: RuleList = { opener: [], rules: [{ when: { combo: "Ember" }, do: { operator: "Ember", cast: "combo" } }] } as unknown as RuleList;
    const run = (reading?: string) => {
      const sc = fight(ember, reading ? { reading } : {});
      return playRules(data, sc, resolveRuleList(data, sc.team.map((b) => b.operator), list), { seed: 1001 }).fired[0];
    };
    expect(run()).toBeGreaterThan(0);
    expect(run("none")).toBe(0);
  });

  it("the CLI's seedJobs adds them too (the guided search's, the gear loop's and the diagnosis' runs skip rulesFight: round 82)", () => {
    const list: RuleList = { opener: [], rules: [] } as unknown as RuleList;
    const [job] = seedJobs({ ...ember, enemyActions: [] }, list, { seconds: 60, reaction: 0.3, workers: 1, crit: "expected" }, 1, {}, 1001);
    expect(job?.scenario.enemyActions?.map((s) => [s.kind, s.typical])).toEqual([
      ["attack", true],
      ["charge", true],
    ]);
    // A scenario timing its own attacks keeps them alone.
    expect(seedJobs(ember, list, { seconds: 60, reaction: 0.3, workers: 1, crit: "expected" }, 1)[0]?.scenario.enemyActions).toEqual(ember.enemyActions);
  });

  it("Snowshine's battle skill on the `attack` cue (wind-up seen) meets attacks inside its listener: her bash lands", () => {
    const list: RuleList = { opener: [], rules: [{ when: { attack: { within: 1 } }, do: { operator: "Snowshine", cast: "battle" } }] } as unknown as RuleList;
    const sc = withSeconds(fight(snow), 120);
    const r = playRules(data, sc, resolveRuleList(data, [SNOW], list), { seed: 1001 });
    expect(r.fired[0]).toBeGreaterThan(0);
    // Her battle skill deals damage only by the bash (tests/kit-snowshine.test.ts: not attacked, no bash).
    expect(r.byKind[SNOW]?.battle ?? 0).toBeGreaterThan(0);
    const off = playRules(data, fight(snow, { seconds: 120, reading: "none" }), resolveRuleList(data, [SNOW], list), { seed: 1001 });
    expect(off.fired[0]).toBe(0);
  });
});
