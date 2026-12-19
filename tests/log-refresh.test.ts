// A log refresh's tools (round 27, the 1.7 log refresh report points 3-5): the profile lists joined into candidates
// (packages/logs candidates.ts), the export stage of the screen and the virtual Endministrator read as the importer
// reads it (screen.ts), one user agent, and an import from given (cached) detail and export into fixtures/pending/
// (logs.ts importBattle). Synthetic lists, exports and details only, and a mocked fetch: no network, no player data.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { candidateCategory, candidateLines, chooseCandidates, fetchBattle, importBattle, joinProfiles, profileRows, screenDetail, screenExport, screenLines, ZMDLOGS_USER_AGENT } from "@efsim/logs";
import { syntheticDetail } from "./helpers/zmdlogs.ts";

const data = loadGameData();
const LAEV = "chr_0016_laevat";
const SI = "chr_0036_jsspsi";
const BOSS = "eny_0134_jsspsi";

const row = (id: string, end: string, duration: number, account?: string) => ({ battleId: id, battleEndAt: end, durationMs: duration * 1000, ...(account ? { uploaderUserId: account } : {}) });
const profile = (rows: ReturnType<typeof row>[], boss = "boss_a") => ({ bosses: [{ bossKey: boss, rows }] });
const ON_17 = "2026-11-28T10:00:00+08:00";
const ON_16 = "2026-11-10T10:00:00+08:00";

describe("zmdlogs candidates (candidates.ts)", () => {
  const lists = [
    { operator: LAEV, profile: profile([row("btl_upload_aaaaaaaaaaaa", ON_17, 90, "u1"), row("btl_upload_bbbbbbbbbbbb", ON_17, 200, "u2"), row("btl_upload_cccccccccccc", ON_16, 90, "u3")]) },
    { operator: SI, profile: { bosses: [{ bossKey: "boss_a", rows: [row("btl_upload_aaaaaaaaaaaa", ON_17, 90, "u1"), row("btl_upload_dddddddddddd", ON_17, 60, "u1"), row("btl_upload_eeeeeeeeeeee", ON_17, 60, "u1"), { notAnId: 1 }] }] } },
  ];

  it("joins the lists by battle: the operators seen, the version by date, the rows it can't read counted", () => {
    expect(profileRows(lists[1]?.profile).unread).toBe(1);
    const { candidates, unread } = joinProfiles(lists);
    expect(unread).toBe(1);
    const a = candidates.find((c) => c.battleId === "btl_upload_aaaaaaaaaaaa");
    expect(a).toMatchObject({ seen: [LAEV, SI], version: "1.7", durationMs: 90000, boss: "boss_a" });
    expect(candidates.find((c) => c.battleId === "btl_upload_cccccccccccc")?.version).toBe("1.6");
    // A bare duration in seconds, an end inside a release window (no version).
    expect(profileRows({ bosses: [{ key: "b", rows: [{ battleId: "btl_upload_ffffffffffff", duration: 75, battleEndAt: "2026-11-24T00:00:00+08:00" }] }] }).rows[0]?.durationMs).toBe(75000);
    expect(joinProfiles([{ operator: LAEV, profile: { bosses: [{ key: "b", rows: [{ battleId: "btl_upload_ffffffffffff", battleEndAt: "2026-11-24T00:00:00+08:00" }] }] } }]).candidates[0]?.version).toBeNull();
  });

  it("filters by version, length, --with, known logs, the per-account limit and the budget, ranked by need", () => {
    const { candidates } = joinProfiles(lists);
    const known = (id: string) => id === "btl_upload_eeeeeeeeeeee";
    const base = { version: "1.7", lengthS: [30, 150] as const, known };
    const all = chooseCandidates(candidates, base);
    expect(all.kept.map((c) => c.battleId)).toEqual(["btl_upload_aaaaaaaaaaaa", "btl_upload_dddddddddddd"]);
    expect(all.counts).toMatchObject({ listed: 5, known: 1, version: 1, length: 1, with: 0, account: 0, budget: 0 });
    // u1 has one development log already: one more under a limit of 2.
    const limited = chooseCandidates(candidates, { ...base, perAccount: 2, uploads: new Map([["u1", new Set(["btl_upload_zzzzzzzzzzzz"])]]) });
    expect(limited.kept.map((c) => c.battleId)).toEqual(["btl_upload_aaaaaaaaaaaa"]);
    expect(limited.counts.account).toBe(1);
    expect(chooseCandidates(candidates, { ...base, with: [SI, LAEV] }).kept.map((c) => c.battleId)).toEqual(["btl_upload_aaaaaaaaaaaa"]);
    expect(chooseCandidates(candidates, { ...base, budget: 1 }).counts.budget).toBe(1);
    // Need: an operator with fewer development logs first.
    const one = joinProfiles([{ operator: LAEV, profile: profile([row("btl_upload_111111111111", ON_17, 90)]) }, { operator: SI, profile: profile([row("btl_upload_222222222222", ON_17, 90)]) }]).candidates;
    expect(chooseCandidates(one, { known: () => false, devCounts: new Map([[LAEV, 9], [SI, 1]]) }).kept.map((c) => c.battleId)).toEqual(["btl_upload_222222222222", "btl_upload_111111111111"]);
  });

  it("a new operator without a list, a kitless operator's battles, kit fights first (the batch-6-mimino report point 3)", () => {
    const NEW = "chr_0039_mimino";
    const KITLESS = "chr_0037_minghe";
    const PERL = "chr_0026_lastrite";
    const three = (id: string, ...ops: string[]) => ops.map((operator) => ({ operator, profile: profile([row(id, ON_17, 90)], id.endsWith("1") ? "boss_stage" : "boss_kit") }));
    const { candidates } = joinProfiles([...three("btl_upload_aaaaaaaaaaa1", LAEV, SI, PERL), ...three("btl_upload_bbbbbbbbbbb2", LAEV, SI), ...three("btl_upload_ccccccccccc3", LAEV, KITLESS), ...three("btl_upload_ddddddddddd4", LAEV)]);
    const category = (c: { boss: string | null }) => (c.boss === "boss_kit" ? ("kit" as const) : ("stage" as const));
    const r = chooseCandidates(candidates, { known: () => false, with: [LAEV, NEW], unlisted: [NEW], kitless: new Set([KITLESS]), category });
    // a1 has room for her (three seen, 3 + 1 = 4); c3 shows a kitless operator.
    expect(r.counts).toMatchObject({ kitless: 1, with: 0 });
    // Kit fights first (b2, d4), then by operators seen.
    expect(r.kept.map((c) => c.battleId)).toEqual(["btl_upload_bbbbbbbbbbb2", "btl_upload_ddddddddddd4", "btl_upload_aaaaaaaaaaa1"]);
    // Two unlisted operators need two free slots: a1's three seen leave one.
    expect(chooseCandidates(candidates, { known: () => false, with: [LAEV, NEW, "chr_0099_other"], unlisted: [NEW, "chr_0099_other"] }).counts.with).toBe(1);
    const text = candidateLines(r.kept, r.counts, { category }).join("\n");
    expect(text).toMatch(/1 with an operator without a kit seen/);
    expect(text).toMatch(/boss_kit +1\.7 +kit {3}/);
    // From a boss key: an enemy of one stage reads its stage's category; a key no enemy has, none.
    expect(candidateCategory(data, { boss: "not_an_enemy", end: ON_17 })).toBeNull();
    expect(candidateCategory(data, { boss: BOSS, end: ON_17 })).toBe("stage");
  });

  it("prints rows and counts, never an account", () => {
    const { candidates } = joinProfiles(lists);
    const r = chooseCandidates(candidates, { version: "1.7", known: () => false });
    const text = candidateLines(r.kept, r.counts, { names: (op) => (op === LAEV ? "Laevatain" : "Si"), lists: 2 }).join("\n");
    // Round 34 (the lead's note): the bare hex id, which screen and import take, and the bash guard doesn't refuse.
    expect(text).toMatch(/^ {2}aaaaaaaaaaaa {2}boss_a +1\.7 +90 s {2}Laevatain, Si/m);
    expect(text).toMatch(/left out: 0 already logs \(development or hold-out\), 1 another game version/);
    expect(text).not.toMatch(/u1|u2|u3/);
  });
});

/** A synthetic export: the roster as the importer reads it (the operator's own skill ids, the weapon's). */
const exported = (roster: { op: string; level: number }[], extra: Record<string, unknown> = {}) => ({
  roster: roster.map((r) => ({
    characterKey: r.op,
    characterLevel: r.level,
    characterPotential: 0,
    skills: r.op === "chr_9000_endmin" ? [] : Object.keys(data.operators[r.op]?.skillGroups ?? {}).map((skillKey) => ({ skillKey, level: 12 })),
    weapon: { weaponTemplate: "wpn_sword_0006", skills: (data.weapons["wpn_sword_0006"]?.skills ?? []).map((skillKey) => ({ skillKey, level: 9 })) },
    equips: [],
  })),
  ...extra,
});

describe("zmdlogs screen --export, and the virtual Endministrator (screen.ts)", () => {
  it("screens the roster from the export, and what it carries of the battle", () => {
    const ok = screenExport(data, "btl_upload_aaaaaaaaaaaa", exported([{ op: LAEV, level: 90 }]), { fixture: null });
    expect(ok.verdict).toBe("usable");
    expect(screenLines(ok)[0]).toMatch(/usable at the export \(the detail's checks next/);
    const bad = screenExport(data, "btl_upload_aaaaaaaaaaaa", exported([{ op: LAEV, level: 80 }, { op: "chr_9999_nobody", level: 90 }], { battle: { parserVersion: "raw-log-parser-v58", battleStartAt: ON_16 } }), { fixture: null, version: "1.7" });
    expect(bad.checks.filter((c) => c.ok === false).map((c) => c.rule)).toEqual(expect.arrayContaining(["levels", "kits", "parser", "version"]));
  });

  it("reads chr_9000_endmin as the Endministrator's kit, with a note, in the export and the detail", () => {
    const row = screenExport(data, "btl_upload_aaaaaaaaaaaa", exported([{ op: "chr_9000_endmin", level: 90 }, { op: LAEV, level: 90 }]));
    expect(row.checks.find((c) => c.rule === "kits")?.ok).toBe(true);
    expect(screenLines(row).join("\n")).toMatch(/endmin +the Endministrator under the game's virtual id chr_9000_endmin/);
    const d = syntheticDetail("btl_upload_aaaaaaaaaaaa", BOSS, [], [{ t: 1000, from: LAEV, key: `${LAEV}_attack1`, value: 100 }], "raw-log-parser-v60") as { battle: Record<string, unknown> };
    const detail = { ...d, battle: { ...d.battle, roster: exported([{ op: "chr_9000_endmin", level: 90 }]).roster } };
    expect(screenDetail(data, "btl_upload_aaaaaaaaaaaa", detail).checks.find((c) => c.rule === "kits")?.ok).toBe(true);
  });
});

describe("the importer's fetches and target folder (zmdlogs.ts fetchBattle, logs.ts importBattle)", () => {
  it("sends the one user agent, and fetches only what isn't given", async () => {
    const asked: { url: string; ua: string }[] = [];
    const fetcher = (async (url: string, init?: { headers?: Record<string, string> }) => {
      asked.push({ url, ua: init?.headers?.["user-agent"] ?? "" });
      return new Response(JSON.stringify({ from: url }), { status: 200 });
    }) as unknown as typeof fetch;
    await fetchBattle("btl_upload_aaaaaaaaaaaa", { given: true }, undefined, fetcher);
    expect(asked.map((a) => a.url)).toEqual(["https://zmdlogs.com/api/v1/battles/btl_upload_aaaaaaaaaaaa/export"]);
    expect(asked.every((a) => a.ua === ZMDLOGS_USER_AGENT && a.ua.startsWith("EndfieldBattleSimulator-research/"))).toBe(true);
    asked.length = 0;
    await fetchBattle("btl_upload_aaaaaaaaaaaa", { given: true }, { given: true }, fetcher);
    expect(asked).toEqual([]);
  });

  it("writes a single-target log under fixtures/pending/ from a given detail and export, fetching nothing", async () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-import-"));
    try {
      for (const d of ["fixtures/pending", "fixtures/multi-target"]) mkdirSync(join(root, d), { recursive: true });
      const detail = syntheticDetail("btl_upload_aaaaaaaaaaaa", BOSS, [], [{ t: 1000, from: LAEV, key: `${LAEV}_attack1`, value: 100 }], "raw-log-parser-v60");
      const ex = exported([{ op: LAEV, level: 90 }]);
      const fetcher = (async () => {
        throw new Error("fetched");
      }) as unknown as typeof fetch;
      const file = await importBattle(data, "btl_upload_aaaaaaaaaaaa", { detail, exported: ex, enemyLevel: 90, root, fetcher });
      expect(file).toBe(join(root, "fixtures/pending/zmdlogs-aaaaaaaaaaaa.json"));
      expect((JSON.parse(readFileSync(file, "utf8")) as { team: { operator: string }[] }).team.map((b) => b.operator)).toEqual([LAEV]);
      const verified = await importBattle(data, "btl_upload_aaaaaaaaaaaa", { detail, exported: ex, enemyLevel: 90, root, fetcher, dir: "verified" });
      expect(verified).toBe(join(root, "fixtures/zmdlogs-aaaaaaaaaaaa.json"));
      expect(existsSync(verified)).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
