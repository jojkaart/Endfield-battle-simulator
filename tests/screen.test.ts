// `efsim zmdlogs screen` and the enemy facts the data lacks (round 22, the Estella-Akekuri report points 1 and 2): the
// "Choosing logs" rules as checks on a candidate's detail (synthetic here: no network, no player data), and a replay
// that stops on a missing enemy fact said at the check's head, with the fact.
import { describe, expect, it } from "vitest";
import { gameDataFor, loadGameData } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { checkReport, devFixtures, missingEnemyFacts, rosterOddities, rosterOddityNotes, screenDetail, screenLines } from "@efsim/logs";
import { syntheticDetail } from "./helpers/zmdlogs.ts";

const data = loadGameData();
const BOSS = "eny_0134_jsspsi";

/** A synthetic detail with a roster, a stage and an uploader (the importer's own helper has none of them). */
function candidate(over: { roster?: { op: string; level: number }[]; stage?: string; boss?: string; parser?: string; uploader?: string; ms?: number; targets?: string[] } = {}): unknown {
  const boss = over.boss ?? BOSS;
  const d = syntheticDetail("btl_upload_aaaaaaaaaaaa", boss, [], (over.targets ?? [boss]).map((t, i) => ({ t: 1000 + i, from: "chr_0016_laevat", key: "chr_0016_laevat_attack1", value: 100 })), over.parser ?? "raw-log-parser-v60") as { battle: Record<string, unknown>; timelineEvents: Record<string, unknown>[] };
  (over.targets ?? []).forEach((t, i) => ((d.timelineEvents[i] as Record<string, unknown>)["targetCharacterKey"] = t));
  const roster = (over.roster ?? [{ op: "chr_0016_laevat", level: 90 }]).map((r) => ({ characterKey: r.op, characterLevel: r.level, characterPotential: 0, weapon: { weaponTemplate: "wpn_sword_0006", skills: [{ level: 9 }, { level: 9 }, { level: 9 }] } }));
  return { ...d, battle: { ...d.battle, roster, dungeonContextId: over.stage ?? "dung02_bossrush04_03", durationMs: over.ms ?? 90000, clearFlag: true, uploaderUserId: over.uploader ?? "u1" } };
}

describe("zmdlogs screen (screen.ts screenDetail)", () => {
  it("passes a candidate the rules allow, and says why one fails", () => {
    const ok = screenDetail(data, "btl_upload_aaaaaaaaaaaa", candidate(), { uploads: new Map(), fixture: null });
    expect(ok.verdict).toBe("usable");
    const bad = screenDetail(data, "btl_upload_aaaaaaaaaaaa", candidate({ roster: [{ op: "chr_0016_laevat", level: 80 }, { op: "chr_9999_nobody", level: 90 }], parser: "raw-log-parser-v58", stage: "no_such_stage", targets: [BOSS, "eny_0051_rodin"] }), { uploads: new Map(), fixture: null });
    expect(bad.verdict).toBe("not usable");
    const failed = bad.checks.filter((c) => c.ok === false).map((c) => c.rule);
    expect(failed).toEqual(expect.arrayContaining(["parser", "levels", "kits", "targets", "stage"]));
    expect(screenLines(bad).join("\n")).toMatch(/NO {2}levels +not level 90: Laevatain 80/);
    // Round 46 (the round-45-bias report point 2): level 80 leaves the promotion open (preferred, not required).
    expect(bad.checks.find((c) => c.rule === "promotion")).toMatchObject({ ok: false, required: false });
    expect(screenLines(bad).join("\n")).toMatch(/NO {2}promotion +promotion open at a cap level: Laevatain 80 \(the import assumes the lower promotion; zmdlogs fit-build tries both there\)/);
    expect(ok.checks.find((c) => c.rule === "promotion")).toBeUndefined();
  });

  // Round 48 (the round-47-statuses-and-bias report point 1): a cast event naming its slot, and one no kit skill
  // matches, as the replay reads them (logcasts.ts kitSkillOfEvent).
  it("names the cast events read by their slot and those no kit skill matches (preferred, not required)", () => {
    const ty = "chr_0034_typhoea";
    const c = candidate({ roster: [{ op: ty, level: 90 }] }) as { battle: Record<string, unknown>; timelineEvents: Record<string, unknown>[] };
    const cast = (t: number, key: string) => ({ laneType: "skill", eventKey: key, sourceCharacterKey: ty, targetCharacterKey: null, tsMsFromStart: t, value: null });
    const row = screenDetail(data, "btl_upload_aaaaaaaaaaaa", { ...c, timelineEvents: [...c.timelineEvents, cast(2000, `${ty}_normal_skill`), cast(3000, `${ty}_no_such_skill`), cast(4000, `${ty}_no_such_skill`)] }, { uploads: new Map(), fixture: null });
    const check = row.checks.find((x) => x.rule === "cast events");
    expect(check).toMatchObject({ ok: false, required: false });
    expect(check?.text).toBe(`no kit skill by id or slot for: Typhoeus ${ty}_no_such_skill ×2 (the replay skips them); read by slot: Typhoeus ${ty}_normal_skill → ${ty}_normal_skill_floating_start`);
  });

  // Round 30 (the round-31 Tangtang report point 4): 94e2 has no hit with Stagger, and the replay's control fell back.
  it("flags a log without a hit with Stagger (preferred, not required)", () => {
    const row = screenDetail(data, "btl_upload_aaaaaaaaaaaa", candidate(), { uploads: new Map(), fixture: null });
    expect(row.checks.find((c) => c.rule === "control")).toMatchObject({ ok: false, required: false });
    expect(row.verdict).toBe("usable");
    expect(screenLines(row).join("\n")).toMatch(/NO {2}control +no hit with Stagger \(a guard\?\): .*every basic cast's operator taken as controlled/);
  });

  // Round 26 (the Purrchena report point 2): 99fb's Purrchena was exported at level 1 with the only weapon level set.
  it("flags a roster entry shaped unlike the others", () => {
    const entry = (op: string, level: number, weapon: Record<string, unknown>) => ({ characterKey: op, characterLevel: level, skills: [{ level: 9 }], weapon: { weaponTemplate: "wpn_sword_0006", ...weapon } });
    const sound = { weaponLevel: null, iconUrl: "/i.png" };
    const roster = [entry("chr_0016_laevat", 90, sound), entry("chr_0009_azrila", 90, sound), entry("chr_0038_purrche", 1, { weaponLevel: 90, iconUrl: null })];
    const odd = rosterOddities(roster);
    expect(odd.map((x) => x.operator)).toEqual(["chr_0038_purrche"]);
    expect(odd[0]?.why).toEqual(["level 1 beside skill levels up to 9", "its weapon's weaponLevel set where every other entry's is null", "its weapon's iconUrl null where every other entry's is set"]);
    expect(rosterOddityNotes(roster)[0]).toContain("fit-build <fixture> --operator chr_0038_purrche --levels");
    expect(rosterOddities(roster.slice(0, 2))).toEqual([]);
    const c = candidate() as { battle: Record<string, unknown> };
    const row = screenDetail(data, "btl_upload_aaaaaaaaaaaa", { ...c, battle: { ...c.battle, roster } }, { uploads: new Map(), fixture: null });
    expect(screenLines(row).join("\n")).toMatch(/NO {2}roster +shaped unlike the other entries: Purrchena/);
  });

  it("counts the account's other development logs, never naming it; an existing fixture is a no", () => {
    const uploads = new Map([["u1", new Set(["btl_upload_bbbbbbbbbbbb", "btl_upload_cccccccccccc"])]]);
    const row = screenDetail(data, "btl_upload_aaaaaaaaaaaa", candidate(), { uploads, fixture: "/x/fixtures/pending/zmdlogs-aaaaaaaaaaaa.json" });
    const text = screenLines(row).join("\n");
    expect(text).toMatch(/NO {2}account +its account has 2 other cached development log\(s\)/);
    expect(text).not.toMatch(/u1/);
    expect(row.checks.find((c) => c.rule === "fixture")?.ok).toBe(false);
  });

  it("names an enemy the data lacks, and the facts a known one lacks", () => {
    const row = screenDetail(data, "btl_upload_aaaaaaaaaaaa", candidate({ boss: "eny_9999_nowhere" }));
    expect(row.checks.find((c) => c.rule === "enemy")).toMatchObject({ ok: false, text: expect.stringMatching(/isn't in the data/) });
    expect(missingEnemyFacts(data, BOSS)).toEqual([]);
    const noRank: GameData = { ...data, enemies: { ...data.enemies, [BOSS]: { ...(data.enemies[BOSS] as NonNullable<GameData["enemies"][string]>), rank: undefined } as unknown as NonNullable<GameData["enemies"][string]> } };
    expect(missingEnemyFacts(noRank, BOSS)).toEqual([expect.stringMatching(/^no rank/)]);
  });
});

describe("a replay that stops on a missing enemy fact (8f32 before its rank fix)", () => {
  it("is said at the check's head, with what the data lacks", () => {
    const [d] = devFixtures({ ids: ["8f32"] });
    const fx = (d as NonNullable<typeof d>).fx;
    // A variant derived from the log's own game version's data (a game-1.6 log: fixtureData refuses another's copy).
    const own = gameDataFor(fx);
    const e = own.enemies[fx.enemy.id] as NonNullable<GameData["enemies"][string]>;
    const { rank: _rank, ...rest } = e;
    const without: GameData = { ...own, enemies: { ...own.enemies, [fx.enemy.id]: rest } };
    const head = checkReport(without, fx, { logBuffs: false, simulate: false }).split("\n").slice(0, 3).join("\n");
    expect(head).toMatch(/^The replay stopped: at \d+\.\d\d s: .*enemyRank.*fix this first\. The enemy eny_0082_hsbear_race007 lacks in the data: no rank/m);
  });
});
