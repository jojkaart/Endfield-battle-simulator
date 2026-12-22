// The contribution report (engine timeline/contribution.ts contributionOf; docs/design/rules.md "The contribution
// report"): every landing's damage credited to the operators who made it. Its credits sum to the landings' total on
// the example teams' rule runs; a buff's credit is what the hit would have lost without it; a status's damage goes to
// its inflictions' appliers; a trigger's landing to the talent, weapon or gear set behind it. The SP share (round 76,
// "The SP share"): a refund of a skill's own cost is netted, a skill-SP granter gets its share of the income of the
// SP-funded damage, the common pool moves nothing, and the credits still sum to the total.
// scans: examples/
import { join, dirname, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { contributionOf, controlledAttackSp, createContext, hitSource, landedHits, landedTotal, landingDamage, playRules, recomputeHit, replayStates, resolveRuleList, rulesScenario, simulate, spAt, spIncomeTotal, spStart, SP, type Build, type GameData, type KitBuff, type KitTrigger, type OperatorKit, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { exampleTeams, readRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("the contribution report on the example teams' rule runs", () => {
  // Three teams: physical and Stagger (Si's), arts bursts and reactions (Typhoeus's with Kay), Solidification and Shatter (Estella's).
  const teams = exampleTeams().filter((t) => ["si-mimino-rossi-akekuri", "typhoeus-arcane-liino-kay", "estella-si-akekuri-arcane"].includes(t));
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
    // The SP share moves credit and keeps the sum (round 76).
    expect(c.spCredits.reduce((a, x) => a + x.damage, 0) / run.total).toBeCloseTo(0, 9);
    // Each hitter's credits sum to its own landings' damage.
    for (const [op, d] of Object.entries(run.perOperator)) expect(c.credits.filter((x) => x.hitter === op).reduce((a, x) => a + x.damage, 0) / Math.max(1, d)).toBeCloseTo(1, 9);
    // The split's recomputation of a landing (its inputs, expected crits) is the landing's own damage.
    const replayed = { ...sc, rotation: run.rotation, attribution: true };
    const st = replayStates(data, replayed).final;
    expect(landedTotal(landedHits(st))).toBeCloseTo(run.total, 3);
    for (const h of landedHits(st)) if (h.inputs && h.inputs.options.critRoll === undefined) expect(landingDamage(data, replayed.target, h.inputs).exact / Math.max(1e-9, h.exact)).toBeCloseTo(h.exact === 0 ? 0 : 1, 9);
    expect(contributionOf(createContext(data, replayed), st).total).toBeCloseTo(run.total, 3);
  });

  it("a hit no cast made is filed under what made it: the gear set and status rows of the Si team with the Endministrator (her placeholder gear lands hits), never `triggered`", () => {
    const sc = rulesScenario(data, readScenario(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin.scenario.json")), 60);
    const list = resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin.rules.json")));
    const run = playRules(data, sc, list, { seed: 1 });
    const kinds = Object.values(run.byKind).flatMap((k) => Object.keys(k));
    expect(kinds).not.toContain("triggered");
    expect(kinds.some((k) => k.startsWith("gear:"))).toBe(true);
    expect(kinds.some((k) => k.startsWith("status:"))).toBe(true);
  });

  it("the Si team's SP with the Endministrator (no skill gives the team any): the common pool and Mimino's MOVE 1 refund move nothing; a basic-attacks-only fight's SP is the controlled operator's", () => {
    // Round 76, the owner: Mimino's 50 SP back "is really a discount on her own skill rather than producing SP for
    // the team", and the controlled operator's SP is "credited equally to the whole team".
    const sc = rulesScenario(data, readScenario(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin.scenario.json")), 60);
    const team = sc.team.map((b) => b.operator);
    const list = resolveRuleList(data, team, readRuleList(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin.rules.json")));
    const c = playRules(data, sc, list, { seed: 1, contribution: true }).contribution;
    if (!c) throw new Error("no contribution report");
    const mimino = team.find((op) => op.includes("mimino"));
    expect(c.sp.skills).toEqual([]);
    expect(c.sp.refunds.filter((g) => g.operator === mimino).map((g) => g.source)).toEqual(["battle"]);
    expect(c.sp.refunds.reduce((a, g) => a + g.sp, 0) % 50).toBe(0);
    expect(Object.keys(c.sp.attacks)).toEqual([sc.controlled ?? team[0]]);
    expect(c.spCredits).toEqual([]);
    expect(c.funded).toBeGreaterThan(0);
    // Each operator controlled with nothing but basic attacks: its own attacks' SP, a positive rate each.
    const rates = controlledAttackSp(data, { ...sc, durationFrames: 30 * 30 });
    expect(Object.keys(rates).sort()).toEqual([...team].sort());
    for (const v of Object.values(rates)) expect(v).toBeGreaterThan(2);
  });

  it("the owner's gear variant (the Endministrator team page's contribution table) is that team's scenario but for the gear", () => {
    // Round 76: examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json, the owner's gear of 2026-12-20.
    const example = readScenario(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin.scenario.json"));
    const owner = readScenario(join(ROOT, "examples", "variants", "si-mimino-rossi-endmin-owner-gear.scenario.json"));
    const builds = (sc: TimelineScenario) => sc.team.map(({ gear: _gear, ...b }) => b);
    expect(builds(owner)).toEqual(builds(example));
    expect({ ...owner, team: [], description: "" }).toEqual({ ...example, team: [], description: "" });
    expect(owner.team.map((b) => b.gear.map((g) => g.id))).not.toEqual(example.team.map((b) => b.gear.map((g) => g.id)));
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

  // The SP share (round 76; docs/design/rules.md "The SP share"): the hitter's battle skill costs SP; the buffer's SP is
  // a refund of its own cast's cost (netted: no share) or a grant of its own (exactly its share of the income).
  const battle = { operator: hitter, skill: "chr_0016_laevat_normal_skill" };
  const spRun = (d: GameData, rotation: TimelineScenario["rotation"]) => {
    const sc = { ...fight(rotation), durationFrames: 240 };
    const ctx = createContext(d, sc);
    const st = replayStates(d, sc).final;
    return { ctx, st, c: contributionOf(ctx, st) };
  };

  it("a skill's SP back on its own cast is a refund, netted against the cast's cost: no skill SP, no share", () => {
    const own = "chr_0039_mimino_normal_skill";
    const refund: KitTrigger = { id: "test_refund", on: { event: "cast", skills: [own] }, by: "self", skill: own, do: [{ kind: "sp", value: 40 }] };
    const { c } = spRun(withKits({ triggers: [refund] }), [{ operator: buffer, skill: own }, battle]);
    expect(c.sp.refunds).toEqual([{ operator: buffer, source: "battle", sp: 40 }]);
    expect(c.sp.skills).toEqual([]);
    expect(c.sp.spent).toBe(200);
    expect(c.spCredits).toEqual([]);
  });

  it("an SP granter gets exactly its share of the income of the SP-funded damage, which its spenders' credits pass on", () => {
    const { ctx, st, c } = spRun(withKits({ triggers: [onStart("test_sp", [{ kind: "sp", value: 30 }])] }), [battle]);
    expect(c.sp.skills).toEqual([{ operator: buffer, source: "talent:test_sp", sp: 30 }]);
    expect(c.sp.refunds).toEqual([]);
    // The income from the SP balance: the end's SP − the start's + what the casts spent + what the cap took.
    const income = spAt(st, st.frame) - spStart(ctx) + c.sp.spent + c.sp.overflow;
    expect(spIncomeTotal(c.sp)).toBeCloseTo(income, 9);
    expect(c.sp.regenerated).toBeGreaterThan(0);
    expect(c.sp.regenerated).toBeLessThanOrEqual((SP.perSecond * st.frame) / 30 + 1e-9);
    // The SP-funded damage: the battle skill's own landings.
    const funded = landedHits(st).filter((h) => h.cast !== undefined && st.casts[h.cast]?.skill === battle.skill).reduce((a, h) => a + h.exact, 0);
    expect(funded).toBeGreaterThan(0);
    expect(c.funded).toBeCloseTo(funded, 6);
    const credit = (op: string, source: string) => c.spCredits.filter((x) => x.operator === op && x.source === source).reduce((a, x) => a + x.damage, 0);
    expect(credit(buffer, "sp:talent:test_sp")).toBeCloseTo((funded * 30) / income, 6);
    expect(credit(hitter, "sp-funded")).toBeCloseTo((-funded * 30) / income, 6);
    // The credits after the share still sum to the landings' total.
    expect([...c.credits, ...c.spCredits].reduce((a, x) => a + x.damage, 0)).toBeCloseTo(c.total, 6);
  });
});
