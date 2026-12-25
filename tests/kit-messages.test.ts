// The kit compiler's messages and screens (improvement round 12): a hit whose written keys the data's landings don't
// log gets the whole fix in one message (backlog after round 11 point 5: four tries for Zhuang Fangyi's combo_skill_ult),
// a stale mark says to drop it, and no kit buff misses the loggedAs of a buff its source attaches to a cast (point 9).
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { KitBuff } from "@efsim/engine";
import { DATA_FIELDS, HIT_FACTS_ARE_DATA_FIELDS, loadGameData, loadKits, unloggedAttachedBuffs } from "@efsim/data";
import { compiledCensus, kitTimers, launchLandings, type LaunchLanding } from "../packages/cli/src/commands/kit-census.ts";
import { treeKitProblem } from "../scripts/measure.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const data = loadGameData();
const L = "chr_0016_laevat_";

/** Laevatain's kit file with attack1's hit changed, loaded from a scratch directory (only her kit in it). */
function loadWithHit(hit: Record<string, unknown>) {
  const dir = mkdtempSync(join(tmpdir(), "efsim-kits-"));
  mkdirSync(join(dir, "operators"));
  const raw = JSON.parse(readFileSync(join(ROOT, "packages/data/kits/operators/chr_0016_laevat.json"), "utf8")) as { skills: { skillId: string; hits: Record<string, unknown>[] }[] };
  const a1 = raw.skills.find((s) => s.skillId === `${L}attack1`) as { hits: Record<string, unknown>[] };
  a1.hits[0] = { ...a1.hits[0], ...hit };
  writeFileSync(join(dir, "operators", "chr_0016_laevat.json"), JSON.stringify(raw));
  return () => loadKits(data, dir);
}

describe("the kit compiler's messages", () => {
  it("says the whole fix for a hit logged under another key: frames written, events marked", () => {
    const events = ["chr_0016_laevat_attack2"];
    expect(loadWithHit({ events })).toThrow(/its events aren't the data's keys for its landings \(.*events: kit \[chr_0016_laevat_attack2\], data \[chr_0016_laevat_attack1\]\).*write its `frames` and mark `events` in its dataOverride/);
    // Frames marked too: the mark is stale, and the message says to drop it.
    const frames = data.kits.operators["chr_0016_laevat"]?.skills.find((s) => s.skillId === `${L}attack1`)?.hits[0]?.frames;
    expect(frames?.length).toBeGreaterThan(0);
    expect(loadWithHit({ events, frames, dataOverride: { events: "a test of the message", frames: "a test of the message" } })).toThrow(/frames: marked as differing from the data \(dataOverride\), but it agrees: drop the mark/);
    // Frames written and only events marked: it loads.
    expect(loadWithHit({ events, frames, dataOverride: { events: "a test of the message" } })().operators["chr_0016_laevat"]?.skills.find((s) => s.skillId === `${L}attack1`)?.hits[0]?.events).toEqual(events);
  });
});

describe("a stale buff duration mark says why the buff isn't compared (the round-61-liino report point 3)", () => {
  it("names the cast trigger whose `choose` left it out of the SkillData checks, and the fix", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-kits-"));
    mkdirSync(join(dir, "operators"));
    const raw = JSON.parse(readFileSync(join(ROOT, "packages/data/kits/operators/chr_0035_liino.json"), "utf8")) as { triggers: { id: string; do: unknown[] }[] };
    const start = raw.triggers.find((t) => t.id === "cosmovoice_start") as { do: unknown[] };
    start.do.push({ kind: "choose", options: [{ weight: 1, do: [] }, { weight: 1, do: [] }] });
    writeFileSync(join(dir, "operators", "chr_0035_liino.json"), JSON.stringify(raw));
    expect(() => loadKits(data, dir)).toThrow(/buff cosmovoice_atk duration: marked as differing from the data \(dataOverride\), but it isn't compared: its trigger cosmovoice_start has a `choose` .*move the choose to a trigger of its own/);
  });
});

describe("a hit's frames written off the data's path (round 27, the Typhoeus ranking report point 2)", () => {
  it("say that the loader filled no field from the data, with the data's factor, where the factor is left out", async () => {
    const T = "chr_0034_typhoea";
    const dir = mkdtempSync(join(tmpdir(), "efsim-kits-"));
    mkdirSync(join(dir, "operators"));
    const raw = JSON.parse(readFileSync(join(ROOT, `packages/data/kits/operators/${T}.json`), "utf8")) as { skills: { skillId: string; hits: Record<string, unknown>[] }[] };
    const start = raw.skills.find((s) => s.skillId === `${T}_normal_skill_floating_start`) as { hits: Record<string, unknown>[] };
    const { factor: _factor, ...arrow } = start.hits[0] as Record<string, unknown>;
    start.hits[0] = arrow;
    writeFileSync(join(dir, "operators", `${T}.json`), JSON.stringify(raw));
    expect(() => loadKits(data, dir)).toThrow(/arrow1 factor: kit 1 \(none written\), data 0\.5 \(its frames \[5\] are off the data's path \[2[^\]]*\], so the loader filled no field from the data: write factor 0\.5 in the kit/);
    // measure checks the working tree's kit edits at queue time the same way (scripts/measure.ts treeKitProblem).
    expect(await treeKitProblem([join(dir, "operators", `${T}.json`)])).toMatch(/the working tree's kit edits .* fail the kit loader's checks.*arrow1 factor: kit 1/s);
    expect(await treeKitProblem([])).toBeNull();
  });
});

describe("the fields a kit hit can mark (kitMatch.ts DATA_FIELDS)", () => {
  // Round 22 (the needed-pairing report point 2): `latest` was filled from the data before it could be marked, in four
  // places. HitFacts ⊆ DataField is the typecheck's (kitMatch.ts HIT_FACTS_ARE_DATA_FIELDS); the schema's enum is this.
  it("the kit schema's hit dataOverride enum is DATA_FIELDS", () => {
    const schema = JSON.parse(readFileSync(join(ROOT, "schemas", "kit.schema.json"), "utf8")) as unknown;
    const enums: string[][] = [];
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== "object") return;
      const o = x as Record<string, unknown>;
      const names = (o["dataOverride"] as { propertyNames?: { enum?: string[] } } | undefined)?.propertyNames?.enum;
      if (names?.includes("frames")) enums.push(names);
      Object.values(o).forEach(walk);
    };
    walk(schema);
    expect(enums.length).toBeGreaterThan(0);
    for (const e of enums) expect([...e].sort()).toEqual([...DATA_FIELDS].sort());
    expect(HIT_FACTS_ARE_DATA_FIELDS).toBe(true);
  });
});

describe("the likely-loggedAs screen from the data (kits.ts unloggedAttachedBuffs)", () => {
  it("finds none in the kits, and finds Glorious Memory's _valid when its loggedAs is dropped", () => {
    expect(unloggedAttachedBuffs(data.kits)).toEqual([]);
    const gm = data.kits.equipment["wpn_sword_0017"];
    expect(gm).toBeDefined();
    const without = { ...data.kits, equipment: { ...data.kits.equipment, wpn_sword_0017: { ...(gm as NonNullable<typeof gm>), buffs: (gm?.buffs ?? []).map((b): KitBuff => { const { loggedAs: _l, ...rest } = b; return rest; }) } } };
    expect(unloggedAttachedBuffs(without)).toEqual([{ kit: "wpn_sword_0017", buff: "wpn_sword_0017.ready", gameBuff: "buff_wpn_sword_0017_exist", attached: ["buff_wpn_sword_0017_valid"] }]);
  });

  it("kit-census counts the cooldowns by clock and mechanism", () => {
    const text = compiledCensus(data);
    expect(text).toMatch(/^ +\d+ {2}world: globalCd$/m);
    expect(text).toMatch(/^ +\d+ {2}raw: marker$/m);
    expect(text).toMatch(/^Kit buffs that likely need a loggedAs: none$/m);
    // Round 24 (the overlap-clock report point 2): the layered kit buffs by stacking type, 458b's Thermite Cutter at 11.
    expect(text).toMatch(/^ +\d+ {2}stackingType 11: [^\n]*wpn_sword_0012:wpn_sword_0012\.team_atk/m);
    expect(text).toMatch(/^ +\d+ {2}stackingType 2: [^\n]*suit_combo_cd01/m);
    // Round 70 (the round-68-engine report point 3): the operators' timers by clock, Antal's Focus on the world's.
    expect(text).toMatch(/^Kit timers by clock /m);
    expect(text).toMatch(/^ {4}Antal \(chr_0023_antal\): buffs [^\n]*\bfocus\b/m);
    expect(text).toMatch(/^ {4}Typhoeus \(chr_0034_typhoea\): hits [^\n]*floating_attack1:burst/m);
    expect(text.indexOf("Kit timers by clock")).toBeLessThan(text.indexOf("Kit buffs whose game buff only disabled actions create"));
  });

  // Round 129 (the round-128-refused-presses report point 2): a flight the kits had as none, read from the kit files' notes.
  it("kit-census lists the projectiles that land on their launch frame, unless the hit's note names the measurement", () => {
    const of = (hits: readonly LaunchLanding[], operator: string, skill: string) => hits.filter((x) => x.operator === operator && x.skill === `${operator}_${skill}`).map((x) => `${x.hit}@${x.frames.join(",")}`);
    const listed = launchLandings(data);
    // Perlica's chain: every step flies, so the logs give no anchor.
    expect(of(listed, "chr_0004_pelica", "attack2")).toEqual(["projhit@9,12"]);
    // A flight in the kit (Laevatain's attack 4), and one the logs can't tell from none (Estella's battle skill).
    expect(of(listed, "chr_0016_laevat", "attack4")).toEqual([]);
    expect(of(listed, "chr_0021_whiten", "normal_skill")).toEqual([]);
    expect(of(launchLandings(data, () => ({})), "chr_0021_whiten", "normal_skill")).toEqual(["projectile@21"]);
    // A hit that doesn't fly is none of them.
    expect(of(listed, "chr_0016_laevat", "attack3")).toEqual([]);
    const text = compiledCensus(data);
    expect(text).toMatch(/^Projectiles that land on their launch frame [^\n]*:$/m);
    expect(text).toMatch(/^ {2}Perlica: attack1 projhit@8; /m);
  });

  it("kit-census sorts a kit's timers by clock", () => {
    const kit = {
      buffs: [{ id: "timed", label: "", target: "self", duration: 5 }, { id: "until-ended", label: "", target: "self" }, { id: "locked", label: "", target: "self", duration: 0 }],
      skills: [{ skillId: "chr_0099_x_normal_skill", hits: [{ id: "tick", world: true }, { id: "late", enemyDelay: 8 }, { id: "plain" }] }],
      triggers: [
        { id: "later", on: { event: "cast" }, delay: 10, do: [] },
        { id: "cd", on: { event: "hit" }, cooldown: 2, cooldownClock: "world", do: [{ kind: "choose", options: [{ weight: 1, do: [{ kind: "hits", world: true, hits: [{ id: "spark" }] }] }] }] },
      ],
    } as unknown as Parameters<typeof kitTimers>[0];
    expect(kitTimers(kit)).toEqual({ world: { buffs: ["timed"], hits: ["normal_skill:tick", "cd:spark"], cooldowns: ["cd"] }, owner: ["later"], enemy: ["normal_skill:late"] });
  });
});
