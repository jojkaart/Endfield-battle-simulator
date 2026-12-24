// A stage's status rules (engine stage.ts applyStageRules, EnemyData.statusRules; packages/data stageRules.ts; the
// timeline's hook timeline/stagerules.ts): Tower 24's Siege File stages convert a consumed Arts Infliction stack into a
// Vulnerable stack and a consumed Vulnerable stack into an infliction of the fight's first element, each with 10 SP
// (2026-12-01, the stages round). c703bd6824e1 is its evidence: every one of the Endministrator's 12 logged Crushes
// lands on the stacks the reactions before it left, each followed by n − 1 Cryo bursts credited to him. Since round 30
// (2026-12-01) the rule is read from the game's BuffData (the born buff and the team's
// buff_tower_023_no_guard_on_consume_inflict), the text a cross-check: the data's SP is natural SP (atbGainMethod 0).
import { describe, expect, it } from "vitest";
import { applyStageRules, applyToEnemy, NO_STATUS, type EnemyStatus, type EnemyStatusRules, type StatusEvent } from "@efsim/engine";
import { loadBornStaggerScales, loadEnemyAliases, loadGameData, readTable } from "@efsim/data";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();
const TOWER24: EnemyStatusRules = { inflictionConsumed: { vulnerable: 1, sp: 10 }, vulnerableConsumed: { infliction: 1, sp: 10 }, spKind: "natural" };
const kinds = (events: readonly StatusEvent[]) => events.map((e) => (e.kind === "vulnerable" ? `vulnerable ${e.before}→${e.stacks}` : e.kind === "inflicted" ? `inflicted ${e.element}×${e.stacks}` : e.kind === "physical" ? `${e.status} L${e.level}` : e.kind === "reaction" ? `${e.status} L${e.level}` : e.kind));

describe("the stage status rules in the data", () => {
  it("only Tower 24's enemy carries them, read from its BuffData, with the stages' atb1 and atb2 and natural SP", () => {
    const withRules = Object.values(data.enemies).filter((e) => e.statusRules).map((e) => e.id);
    expect(withRules).toEqual(["eny_0075_lbroshan_tower024"]);
    expect(data.enemies["eny_0075_lbroshan_tower024"]?.statusRules).toEqual(TOWER24);
  });

  it("its born buff doubles its Stagger's length (PoiseRecTimeScalar, attribute 31, formulaItem 1 +1: 6 s → 12 s)", () => {
    const e = data.enemies["eny_0075_lbroshan_tower024"];
    expect(e?.staticAttrs[21]).toBe(6);
    expect(e?.staticAttrs[31]).toBe(2);
    // Its template's own enemies keep the default.
    expect(data.enemies["eny_0075_lbroshan"]?.staticAttrs[31]).toBeUndefined();
  });

  it("every born buff's Stagger attributes are read: Tower 19's boss lies 16 s, Hard 10's and 11's 1.8 times its own (round 124)", () => {
    // buff_eny_0127_bigents_showhp_tower019, attribute 31 +1: 489c's bar lies at 0 from 54.41 to 74.18 s, no stop between.
    const { rules, notRead } = loadBornStaggerScales("rmxlinux", loadEnemyAliases("rmxlinux"));
    expect(notRead).toEqual({});
    expect(rules).toEqual({ eny_0127_bigents_tower019: { 31: 2 }, eny_0075_lbroshan_tower024: { 31: 2 }, eny_0090_wgabyss_hdg011: { 31: 1.8 }, eny_0091_wgshoal_hdg010: { 31: 1.8 } });
    for (const [id, scales] of Object.entries(rules)) expect(data.enemies[id]?.staticAttrs[31]).toBeCloseTo(scales[31] as number, 6);
    expect(data.enemies["eny_0127_bigents_tower019"]?.staticAttrs[21]).toBe(8);
    expect(data.enemies["eny_0127_bigents"]?.staticAttrs[31]).toBeUndefined();
  });

  it("every stage listing it says so in its feature text", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { enemyIds: string[]; featureDesc: { id: number } }>;
    const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
    const own = Object.entries(stages).filter(([, s]) => s.enemyIds.includes("eny_0075_lbroshan_tower024"));
    expect(own.map(([id]) => id).sort()).toEqual(["indie_battletower024", "indie_battletower024_ex", "indie_battletower024_s"]);
    for (const [id, s] of own) {
      const text = String(i18n[String(s.featureDesc.id)] ?? "").replace(/<@[^>]*>|<\/>/g, "");
      expect(text, id).toContain("For every 1 stack of Arts Infliction consumed or absorbed, apply 1 stack of Vulnerability and recover {atb1:0} SP.");
      expect(text, id).toContain("For every 1 stack of Vulnerability consumed or absorbed, apply 1 stack of Arts Infliction (of the element first applied in this battle) and recover {atb2:0} SP.");
    }
  });
});

describe("applyStageRules", () => {
  const cryst = (n: number): EnemyStatus => [...Array(n).keys()].reduce((s, i) => applyToEnemy(s, { kind: "infliction", element: "cryst" }, i, "a", 0).state, NO_STATUS);
  const staged = (s: EnemyStatus, app: Parameters<typeof applyToEnemy>[1], first?: "cryst" | "fire", rules = TOWER24) => applyStageRules(rules, applyToEnemy(s, app, 10, "b", 0), first, 10, "b", 0);

  it("a reaction's consumed stacks give as many Vulnerable stacks, 10 SP each", () => {
    const r = staged(cryst(3), { kind: "infliction", element: "fire" }, "cryst");
    expect(kinds(r.events)).toEqual(["reaction", "vulnerable 0→3"].map((k) => (k === "reaction" ? "combustion L3" : k)));
    expect(r.state.vulnerable?.stacks).toBe(3);
    expect(r.sp).toBe(30);
  });

  it("an absorbed infliction gives Vulnerable too", () => {
    const r = staged(cryst(2), { kind: "consumeInfliction" }, "cryst");
    expect(kinds(r.events)).toEqual(["consumed", "vulnerable 0→2"]);
    expect(r.sp).toBe(20);
  });

  it("a Crush's consumed Vulnerable applies the first element one stack at a time: a fresh one, then a burst each", () => {
    const vulnerable = applyToEnemy(NO_STATUS, { kind: "vulnerable", stacks: 3 }, 0, "a", 0).state;
    const r = staged(vulnerable, { kind: "physicalStatus", status: "crush" }, "cryst");
    expect(kinds(r.events)).toEqual(["crush L3", "inflicted cryst×1", "inflicted cryst×2", "burst", "inflicted cryst×3", "burst"]);
    expect(r.events.every((e) => e.operator === "b")).toBe(true);
    expect(r.state.vulnerable).toBeNull();
    expect(r.sp).toBe(30);
  });

  it("a stage infliction meeting another element reacts, and that reaction's stacks give Vulnerable again", () => {
    const fire = applyToEnemy(applyToEnemy(NO_STATUS, { kind: "infliction", element: "fire" }, 0, "a", 0).state, { kind: "vulnerable", stacks: 1 }, 0, "a", 0).state;
    const r = staged(fire, { kind: "physicalStatus", status: "crush" }, "cryst");
    expect(kinds(r.events)).toEqual(["crush L1", "solidification L1", "vulnerable 0→1", "shatter"]);
    expect(r.sp).toBe(20);
  });

  it("the first element is the fight's first infliction; before one, a Crush gives SP and nothing else", () => {
    const vulnerable = applyToEnemy(NO_STATUS, { kind: "vulnerable", stacks: 2 }, 0, "a", 0).state;
    const r = staged(vulnerable, { kind: "physicalStatus", status: "crush" });
    expect(kinds(r.events)).toEqual(["crush L2"]);
    expect(r.first).toBeUndefined();
    expect(r.sp).toBe(20);
    expect(staged(NO_STATUS, { kind: "infliction", element: "fire" }).first).toBe("fire");
    expect(staged(NO_STATUS, { kind: "infliction", element: "fire" }, "cryst").first).toBe("cryst");
  });

  it("without rules for a conversion, that conversion does nothing", () => {
    const r = staged(cryst(2), { kind: "infliction", element: "fire" }, "cryst", { vulnerableConsumed: { infliction: 1, sp: 10 } });
    expect(kinds(r.events)).toEqual(["combustion L2"]);
    expect(r.sp).toBe(0);
  });
});

describe("c703bd6824e1 (Tower 24): the replay's Crushes are the log's", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-c703bd6824e1.json", import.meta.url).pathname);
  const { replay } = logBuffReplay(data, fx);
  const crushes = replay.reactions.filter((e) => e.kind === "physical" && e.status === "crush").map((e) => `${(e.frame / 30).toFixed(1)} L${e.kind === "physical" ? e.level : 0}`);

  it("every logged Crush is a Crush in the replay, on the Vulnerable the stage's conversions left", () => {
    const logged = fx.hits.filter((h) => h.event === "buff_physical_do_crushed").map((h) => (h.t / 1000).toFixed(1));
    expect(logged).toHaveLength(12);
    // The last, 132.58 s, is the fight's last hit: the Crush killed before its battle skill's own hit, which the log
    // never shows; since round 36 its cast is placed from it (castassembly.ts castsFromKillingStatuses; before, 11 of
    // the 12). Before the stage rules, 6 of the 12 were Vulnerable stacks of their own: 4.60, 35.60, 58.60, 76.70,
    // 98.50, 123.30 s.
    expect(crushes.map((c) => c.split(" ")[0])).toEqual(logged);
    // 4.60 s: the stack Wulfgard's 3.50 s Combustion left (one Cryo consumed); 27.07 s: his 24.00 s Combustion's three.
    expect(crushes.slice(0, 2)).toEqual(["4.6 L1", "27.1 L3"]);
  });

  it("the Cryo bursts after a Crush are the Endministrator's: n − 1 of them, as the log's 28", () => {
    const bursts = replay.reactions.filter((e) => e.kind === "burst" && e.operator === "chr_0002_endminm" && e.element === "cryst");
    expect(fx.hits.filter((h) => h.event === "buff_common_cryst_cryst_triggered" && h.operator === "chr_0002_endminm")).toHaveLength(28);
    // The log's 28 (29 until round 30: the 50.27 s Crush met a Cryo stack the game's enemy didn't have, four bursts for
    // the log's three; since Tangtang's Riot Bringer spouts after her 86.77 s dive are her ultimate's, not a battle
    // skill's, valuefirings.ts, the counts agree).
    expect(bursts).toHaveLength(28);
  });
});
