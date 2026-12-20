// The contribution report (engine timeline/contribution.ts contributionOf; docs/design/rules.md "The contribution
// report"): every landing's damage credited to the operators who made it. Its credits sum to the landings' total on
// the example teams' rule runs; a buff's credit is what the hit would have lost without it; a status's damage goes to
// its inflictions' appliers; a trigger's landing to the talent, weapon or gear set behind it.
// scans: examples/
import { join, dirname, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { contributionOf, createContext, hitSource, landedHits, landedTotal, landingDamage, playRules, recomputeHit, replayStates, resolveRuleList, rulesScenario, simulate, type Build, type GameData, type KitBuff, type KitTrigger, type OperatorKit, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { exampleTeams, readRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("the contribution report on the example teams' rule runs", () => {
  // Three teams: physical and Stagger (Si's), arts bursts and reactions (Typhoeus's with Kay), Solidification and Shatter (Estella's).
  const teams = exampleTeams().filter((t) => ["si-mimino-rossi-endmin", "typhoeus-arcane-liino-kay", "estella-si-akekuri-arcane"].includes(t));
  it.each(teams)("%s: the credits sum to the landings' total, the run is the plain run, and every landing's split is recomputed exactly", (t) => {
    const sc = rulesScenario(data, readScenario(join(ROOT, "examples", `${t}.scenario.json`)), 120);
    const list = resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`)));
    const plain = playRules(data, sc, list, { seed: 3 });
    const run = playRules(data, sc, list, { seed: 3, contribution: true });
    // A report, not a change: the same run.
    expect(run.total).toBe(plain.total);
    expect(run.byKind).toEqual(plain.byKind);
    const c = run.contribution;
    if (!c) throw new Error("no contribution report");
    expect(c.unsplit).toBe(0);
    expect(c.total).toBe(run.total);
    expect(c.credits.reduce((a, x) => a + x.damage, 0)).toBeCloseTo(run.total, 0);
    // Each hitter's credits sum to its own landings' damage.
    for (const [op, d] of Object.entries(run.perOperator)) expect(c.credits.filter((x) => x.hitter === op).reduce((a, x) => a + x.damage, 0) / Math.max(1, d)).toBeCloseTo(1, 9);
    // The split's recomputation of a landing (its inputs, expected crits) is the landing's own damage.
    const replayed = { ...sc, rotation: run.rotation, attribution: true };
    const st = replayStates(data, replayed).final;
    expect(landedTotal(landedHits(st))).toBeCloseTo(run.total, 3);
    for (const h of landedHits(st)) if (h.inputs && h.inputs.options.critRoll === undefined) expect(landingDamage(data, replayed.target, h.inputs).exact / Math.max(1e-9, h.exact)).toBeCloseTo(h.exact === 0 ? 0 : 1, 9);
    expect(contributionOf(createContext(data, replayed), st).total).toBeCloseTo(run.total, 3);
  });

  it("a hit no cast made is filed under what made it: the Si team's gear set and status rows, never `triggered`", () => {
    const sc = rulesScenario(data, readScenario(join(ROOT, "examples", "si-mimino-rossi-endmin.scenario.json")), 60);
    const list = resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", "si-mimino-rossi-endmin.rules.json")));
    const run = playRules(data, sc, list, { seed: 1 });
    const kinds = Object.values(run.byKind).flatMap((k) => Object.keys(k));
    expect(kinds).not.toContain("triggered");
    expect(kinds.some((k) => k.startsWith("gear:"))).toBe(true);
    expect(kinds.some((k) => k.startsWith("status:"))).toBe(true);
  });
});

describe("the contribution report's rules of credit, on a synthetic team", () => {
  const laevBuild = JSON.parse(readFileSync(join(ROOT, "examples", "laevatain-forgeborn.json"), "utf8")) as Build;
  const miminoBuild = JSON.parse(readFileSync(join(ROOT, "examples", "mimino-p5.json"), "utf8")) as Build;
  const hitter = laevBuild.operator;
  const buffer = miminoBuild.operator;
  // No weapon, no gear, no talents: the hitter's only modifiers are its panel's and what the buffer gives.
  const bare = (b: Build): Build => ({ ...b, weapon: null, gear: [] });
  const teamBuff = (value: number): KitBuff => ({ id: "test_team_dmg", label: "test team DMG", target: "team", modifiers: [{ zone: "damageBonus", value }] });
  const onStart = (id: string, d: KitTrigger["do"]): KitTrigger => ({ id, on: { event: "fightStart" }, by: "self", do: d });
  const withKits = (given: Partial<OperatorKit>): GameData => {
    const ops = data.kits.operators;
    return {
      ...data,
      kits: {
        ...data.kits,
        operators: {
          ...ops,
          [hitter]: { ...(ops[hitter] as OperatorKit), triggers: [] },
          [buffer]: { ...(ops[buffer] as OperatorKit), triggers: [], ...given },
        },
      },
    };
  };
  const fight = (rotation: TimelineScenario["rotation"]): TimelineScenario => ({
    team: [bare(laevBuild), bare(miminoBuild)],
    controlled: hitter,
    target: { enemy: "eny_0051_rodin", level: 90 },
    durationFrames: 60,
    rotation,
    options: { crit: "never", teammateAttacks: false },
    attribution: true,
  });
  const attack = { operator: hitter, skill: "chr_0016_laevat_attack1" };
  const creditOf = (d: GameData, value: number) => {
    const sc = fight([attack]);
    const ctx = createContext(d, sc);
    const st = replayStates(d, sc).final;
    const hits = landedHits(st).filter((h) => h.operator === hitter);
    expect(hits.length).toBeGreaterThan(0);
    const c = contributionOf(ctx, st);
    const credit = c.credits.filter((x) => x.operator === buffer && x.hitter === hitter && x.source === "buff:test_team_dmg").reduce((a, x) => a + x.damage, 0);
    // What the hits would have dealt without the buff: the credit is exactly what it added.
    const without = hits.reduce((a, h) => a + recomputeHit(d, sc.target, h, (ms) => ms.filter((m) => m.kitBuff?.id !== "test_team_dmg")).exact, 0);
    return { credit, added: landedTotal(hits) - without, own: c.credits.filter((x) => x.operator === hitter).reduce((a, x) => a + x.damage, 0), value };
  };

  it("an operator who only buffs gets exactly what its buff added to the other's hits, and twice the buff twice the credit", () => {
    const one = creditOf(withKits({ buffs: [...(data.kits.operators[buffer] as OperatorKit).buffs, teamBuff(0.5)], triggers: [onStart("give", [{ kind: "buff", buff: "test_team_dmg" }])] }), 0.5);
    expect(one.credit).toBeGreaterThan(0);
    expect(one.credit).toBeCloseTo(one.added, 6);
    const two = creditOf(withKits({ buffs: [...(data.kits.operators[buffer] as OperatorKit).buffs, teamBuff(1)], triggers: [onStart("give", [{ kind: "buff", buff: "test_team_dmg" }])] }), 1);
    expect(two.credit / one.credit).toBeCloseTo(2, 9);
    // The hitter keeps its base: the same with either buff.
    expect(two.own).toBeCloseTo(one.own, 6);
  });

  it("an Arts Burst's damage is shared by the stacks that made it, the hit that set it off and the infliction it bursts on; a trigger's landing is its talent's", () => {
    // The buffer's trigger lands a Heat infliction at the fight's start; the hitter's attack applies Heat on it: a burst.
    const infl = { id: "infl", label: "test infliction", scale: [], count: 1, events: [], damageType: "none" as const, element: "fire" as const, applies: [{ kind: "infliction" as const, element: "fire" as const }] };
    const d0 = withKits({ triggers: [onStart("heat", [{ kind: "hits", hits: [infl] }])] });
    const d: GameData = { ...d0, kits: { ...d0.kits, operators: { ...d0.kits.operators, [hitter]: { ...(d0.kits.operators[hitter] as OperatorKit), skills: (d0.kits.operators[hitter] as OperatorKit).skills.map((s) => (s.skillId === attack.skill ? { ...s, hits: s.hits.map((h) => ({ ...h, applies: [{ kind: "infliction" as const, element: "fire" as const }] })) } : s)) } } } };
    const sc = { ...fight([attack]), durationFrames: 120 };
    const ctx = createContext(d, sc);
    const st = replayStates(d, sc).final;
    const bursts = landedHits(st).filter((h) => h.skillId === "reaction:burst");
    expect(bursts).toHaveLength(1);
    const burst = bursts[0];
    if (!burst) throw new Error("no burst");
    expect(burst.status?.kind === "burst" ? burst.status.inflictionBy : undefined).toEqual([buffer]);
    const c = contributionOf(ctx, st);
    const burstCredit = (op: string) => c.credits.filter((x) => x.operator === op && x.source === "status:burst").reduce((a, x) => a + x.damage, 0);
    // No buff on the burst: its whole damage is its base, one share per stack.
    expect(burstCredit(buffer)).toBeCloseTo(burst.exact / 2, 6);
    expect(burstCredit(hitter)).toBeCloseTo(burst.exact / 2, 6);
    // The trigger's own landing: the buffer's talent (its trigger), as byKind files it.
    const trig = landedHits(st).find((h) => h.operator === buffer && h.cast === undefined && h.skillId !== "reaction:burst");
    if (!trig) throw new Error("no trigger landing");
    expect(hitSource(ctx, st, trig)).toBe("talent:heat");
    expect(simulate(d, sc).total).toBeCloseTo(landedTotal(landedHits(st)), 6);
  });
});
