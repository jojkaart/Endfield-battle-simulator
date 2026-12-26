// The loaded kits (data.kits: every operator and equipment kit as the loader normalises it, with what it fills in
// from the game data) against a committed snapshot of their digests (tests/snapshots/kits.json). A REGRESSION
// BASELINE, not values with provenance (docs/design.md principle 11): it says a change to the kit files or the
// loader left what the engine gets unchanged, e.g. when a hand-written value equal to the compiled one is removed.
// A deliberate change is written with UPDATE below, this file alone. EFSIM_KITS_DUMP=<dir> writes each loaded kit as
// canonical JSON there, to diff two versions. A new kit without an entry passes with a note outside premerge (round
// 71, the batch-6-mimino report point 5: STRICT below); a changed digest fails always.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { compileSkill, loadGameData, loadOperatorKitFile, matchSkill, rawKitFile } from "@efsim/data";
import { canonicalJson as canonical } from "@efsim/cli";
import { Snapshot, UPDATING } from "./snapshot.ts";

/** Round 127 (theme 20): the narrow update, named by the failure itself; round 99 had found it by reading the code. */
const UPDATE = "EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/kits.test.ts";
const UPDATE_HINT = `if the change is deliberate, \`${UPDATE}\` writes this snapshot alone, in seconds: commit its diff with the reason`;

/**
 * Whether a kit the snapshot lacks fails (round 71, the batch-6-mimino report point 5: every commit of a new kit failed
 * lint:changed until the end's snapshots:update, so each went in with --no-verify, the guard off): premerge sets
 * EFSIM_SNAPSHOTS_STRICT=1 in its main (verify-at runs premerge's steps, so its runs too); an ordinary run passes such
 * a kit with a note (newEntryNote).
 */
const STRICT = process.env["EFSIM_SNAPSHOTS_STRICT"] === "1";

/** The note a lenient run prints for the kits the snapshot lacks. */
function newEntryNote(keys: readonly string[]): string {
  return `tests/snapshots/kits.json: no entry yet for ${keys.slice(0, 4).join(", ")}${keys.length > 4 ? `, … ${keys.length - 4} more` : ""} (a new kit: ${UPDATE} writes it; premerge fails without it)\n`;
}

const data = loadGameData();

interface KitSnapshot {
  readonly digest: string;
}

const kits: [string, unknown][] = [
  ...Object.entries(data.kits.operators).map(([id, k]): [string, unknown] => [`operator ${id}`, k]),
  ...Object.entries(data.kits.equipment).map(([id, k]): [string, unknown] => [`equipment ${id}`, k]),
].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

const snapshot = new Snapshot<KitSnapshot>("kits.json", true);
afterAll(() => snapshot.write((key) => kits.some(([k]) => k === key)));

const dump = process.env.EFSIM_KITS_DUMP;
if (dump) mkdirSync(dump, { recursive: true });

describe("loaded kits against their snapshot (a regression baseline, not values with provenance)", () => {
  it("has an entry for every kit and none for a removed one", () => {
    if (UPDATING) return;
    const ids = new Set(kits.map(([k]) => k));
    expect(Object.keys(snapshot.stored).filter((k) => !ids.has(k)), "stale snapshot entries").toEqual([]);
    const missing = [...ids].filter((k) => !(k in snapshot.stored));
    if (STRICT) expect(missing, `kits without a snapshot entry (${UPDATE_HINT})`).toEqual([]);
    else if (missing.length) process.stdout.write(newEntryNote(missing));
  });

  it("fails on a kit without an entry only under premerge, which sets EFSIM_SNAPSHOTS_STRICT in its main", () => {
    expect(newEntryNote(["operator chr_0039_mimino", "equipment wpn_pistol_0013"])).toBe("tests/snapshots/kits.json: no entry yet for operator chr_0039_mimino, equipment wpn_pistol_0013 (a new kit: EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/kits.test.ts writes it; premerge fails without it)\n");
    expect(newEntryNote(["a", "b", "c", "d", "e", "f"])).toMatch(/for a, b, c, d, … 2 more \(a new kit/);
    const premerge = readFileSync(join(import.meta.dirname, "..", "scripts/premerge.ts"), "utf8");
    expect(premerge.slice(premerge.indexOf("async function main(")), "premerge's main turns the check on").toMatch(/process\.env\["EFSIM_SNAPSHOTS_STRICT"\] = "1"/);
  });

  it.each(kits)("%s", (key, kit) => {
    const text = canonical(kit);
    if (dump) writeFileSync(join(dump, `${key.replace(" ", "_")}.json`), JSON.stringify(JSON.parse(text), null, 1) + "\n");
    const now: KitSnapshot = { digest: createHash("sha256").update(text).digest("hex").slice(0, 16) };
    const stored = snapshot.record(key, now);
    if (UPDATING || (stored === undefined && !STRICT)) return;
    expect(now, `${key} differs from its snapshot (${UPDATE_HINT})`).toEqual(stored);
  });
});

describe("a kit's explicit teamEnergy against the data's part from what the skill left behind (kitMatch.ts; round 52, the round-51-energy report point 1)", () => {
  const te = (id: string, parts: readonly { frame: number; ratio: number; launch?: number }[]) => {
    const c = compileSkill(id);
    if (!c) throw new Error(`${id}: no SkillData`);
    return matchSkill(c, { skillId: id, hits: [], teamEnergy: parts }, null).disagreements.filter((d) => d.field === "teamEnergy").map((d) => d.text);
  };
  it("flags a part that drops the data's `launch` (Arcane's battle skill, fc63's short ultimates), and passes it written", () => {
    expect(te("chr_0032_lizhiyan_normal_skill", [{ frame: 20, ratio: 1 }])).toEqual(["chr_0032_lizhiyan_normal_skill teamEnergy: kit 1@20, data 1@20 out at 0"]);
    expect(te("chr_0032_lizhiyan_normal_skill", [{ frame: 20, ratio: 1, launch: 0 }])).toEqual([]);
  });
  it("flags a kit that keeps a detached part on the cast, which then says why in its dataOverride.teamEnergy (Xaihi's crystal tick, Camille's projectile: the suite's kit check fails an unmarked one)", () => {
    for (const [id, frame, launch] of [["chr_0011_seraph_normal_skill", 37, 7], ["chr_0033_camille_normal_skill", 12, 12]] as const) {
      expect(te(id, [{ frame, ratio: 1 }])).toEqual([`${id} teamEnergy: kit 1@${frame}, data 1@${frame} out at ${launch}`]);
      // The why, from the kit file as written (rawKitFile: the compiled kit keeps no dataOverride; round 54).
      const owner = id.replace(/_normal_skill$/, "");
      const skills = rawKitFile(owner).raw["skills"] as readonly { skillId: string; dataOverride?: { teamEnergy?: string } }[];
      expect(skills.find((s) => s.skillId === id)?.dataOverride?.teamEnergy).toMatch(/\w/);
    }
  });
});

// rawKitFile (round 54, the round-52-views-records report point 2): a kit file as written, by operator, variant or
// equipment id; and StackDef.gameBuff, the stack's game buff as data, where its note names one.
describe("the kit files as written, and a stack's game buff", () => {
  it("reads an operator's, a variant's and an equipment kit's file, notes kept, and refuses an unknown id", () => {
    const typh = rawKitFile("chr_0034_typhoea");
    expect(typh.file).toBe("operators/chr_0034_typhoea.json");
    expect((typh.raw["stacks"] as readonly { note?: string }[])[0]?.note).toMatch(/buff_chr_0034_typhoea_normal_skill_arrow_energy/);
    expect(rawKitFile("wpn_funnel_0019").file).toBe("equipment/wpn_funnel_0019.json");
    expect(() => rawKitFile("chr_9999_nobody")).toThrow(/no kit file/);
    for (const op of Object.keys(data.kits.operators)) expect(rawKitFile(op).raw["operator"]).toBe(op);
  });
  it("gives every stack whose note names a game buff that buff as its gameBuff (no view parses notes)", () => {
    // An equipment kit made from another's file (weaponVariants: wpn_sword_0021_ink) has no file of its own.
    const hasFile = (id: string) => {
      try {
        return Boolean(rawKitFile(id));
      } catch {
        return false;
      }
    };
    for (const id of [...Object.keys(data.kits.operators), ...Object.keys(data.kits.equipment).filter(hasFile)]) {
      const stacks = (rawKitFile(id).raw["stacks"] ?? []) as readonly { id: string; note?: string; gameBuff?: string }[];
      for (const s of stacks) {
        const named = /\bbuff_[a-z0-9_]+/.exec(s.note ?? "")?.[0];
        if (named) expect(s.gameBuff, `${id} stack ${s.id}: its note names ${named}`).toBeDefined();
      }
      const compiled = data.kits.operators[id]?.stacks ?? data.kits.equipment[id]?.stacks ?? [];
      for (const s of stacks) expect(compiled.find((c) => c.id === s.id)?.gameBuff).toBe(s.gameBuff);
    }
  });
});

describe("when a hit leaves its cast (KitHit.launch, kitMatch.ts hitFacts; round 134)", () => {
  const { operators } = loadGameData().kits;
  const launchIn = (operator: string, skill: string, hit: string) => operators[operator]?.skills.find((s) => s.skillId === `${operator}_${skill}`)?.hits.find((h) => h.id === hit)?.launch;

  it("is read from the data: each shot of a volley its own frame, an entity's hits its spawn, a buff's shot the buff", () => {
    expect(launchIn("chr_0004_pelica", "attack3", "projhit")).toEqual([16, 19, 22]);
    expect(launchIn("chr_0014_aurora", "ultimate_skill", "snow_zone")).toBe(62);
    expect(launchIn("chr_0036_jsspsi", "combo_skill", "slash")).toBe(0);
    expect(launchIn("chr_0017_yvonne", "normal_skill", "bomb")).toBe(5);
  });

  it("is asked for where neither the kit nor the data says it", () => {
    const { file, raw } = rawKitFile("chr_0003_endminf");
    const kit = structuredClone(raw) as { skills: { hits: { id: string; launch?: null }[] }[] };
    const shatter = kit.skills.flatMap((s) => s.hits).find((h) => h.id === "shatter");
    expect(shatter?.launch).toBeNull();
    delete shatter?.launch;
    expect(() => loadOperatorKitFile(data, basename(file), kit)).toThrow(/hit shatter: another file deals it, and the data doesn't say when that leaves the cast/);
  });
});
