// The elements a game buff's damage modifiers reach (RawBuffFile.damageElements, buffData.ts damageModifierElements),
// which a log effect listed without an element takes (logeffects.ts effectElements): the readings against the data,
// and the evidence that a comparison's key the reader takes as never set is named by no other file of the data.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isBuffFileListed, readBuffFile, sourceDir } from "@efsim/data";
import { logModifiers } from "../packages/logs/src/logeffects.ts";

const buffDir = join(sourceDir("rmxlinux"), "Json", "BuffData");

describe("damageElements", () => {
  it("reads CheckDamageTypeMask and CheckDamageType per damage modifier, the union over them", () => {
    // Mask 92: Heat, Electric, Cryo, Nature; the physical modifier (mask 129) only where if_contain_physicdamage = 1.
    expect(readBuffFile("buff_common_pulse_pulse_conduct_triggered_do")?.damageElements).toEqual(["fire", "pulse", "cryst", "natural"]);
    // Mask 80: Cryo and Nature (with the decorate mask beside it).
    expect(readBuffFile("buff_wpn_pistol_0007_valid")?.damageElements).toEqual(["cryst", "natural"]);
    // One CheckDamageType per modifier: physical and Heat.
    expect(readBuffFile("buff_chr_0028_wulfa_normal_bleed")?.damageElements).toEqual(["physical", "fire"]);
    // A modifier with no element condition reaches every element.
    expect(readBuffFile("buff_wpn_sword_0011")?.damageElements).toBeNull();
    expect(readBuffFile("buff_common_poise_break_damage_taken_scale")?.damageElements).toBeNull();
  });

  it("a comparison's key the reader takes as never set (its blackboard's value fails it) is named in no other data file", () => {
    const keys = new Map<string, string[]>();
    for (const f of readdirSync(buffDir)) {
      if (!f.endsWith(".json") || !isBuffFileListed(f.slice(0, -5))) continue;
      const j = JSON.parse(readFileSync(join(buffDir, f), "utf8")) as { damageModifier?: { condition?: { actionData?: Record<string, unknown>[] } }[]; blackboard?: { key: string; valueDouble: number }[] };
      const own = new Map((j.blackboard ?? []).map((b) => [b.key, b.valueDouble]));
      for (const dm of j.damageModifier ?? []) {
        const acts = (dm.condition?.actionData ?? []).filter((a) => a["isEnable"] === true);
        // Only the conditions that limit elements: where a failing comparison drops an element from damageElements.
        if (!acts.some((a) => /Conditions\.CheckDamageType(Mask)?\+/.test(String(a["$type"])))) continue;
        for (const a of acts) {
          const va = (a["valueA"] ?? {}) as Record<string, unknown>;
          const vb = (a["valueB"] ?? {}) as Record<string, unknown>;
          if (!String(a["$type"]).includes("Core.CompareFloat+") || va["useBlackboardKey"] !== true || vb["useBlackboardKey"] === true) continue;
          const key = va["blackboardKey"] as string;
          // compare 4 is equality (skillCompile.ts evalPlain); the other codes don't occur here.
          if (own.has(key) && a["compare"] === 4 && own.get(key) !== vb["value"]) keys.set(key, [...(keys.get(key) ?? []), f]);
        }
      }
    }
    expect(keys.get("if_contain_physicdamage")?.length).toBe(4);
    const elsewhere: string[] = [];
    for (const dir of ["SkillData", "BuffData"]) {
      const root = join(sourceDir("rmxlinux"), "Json", dir);
      for (const f of readdirSync(root)) {
        if (!f.endsWith(".json")) continue;
        const text = readFileSync(join(root, f), "utf8");
        for (const [key, files] of keys) if (!files.includes(f) && text.includes(`"${key}"`)) elsewhere.push(`${key}: ${dir}/${f}`);
      }
    }
    // Every key a damage modifier's comparison reads is named only by the buffs that compare it.
    expect(elsewhere).toEqual([]);
  });

  it("a log effect listed without an element acts on its game buff's elements; one with an element on its own", () => {
    const conduct = { buff: "buff_common_pulse_pulse_conduct_triggered_do", zone: "damageTaken" as const, element: null, value: 0.24 };
    // A run's game version (RunVersion): data without one reads the newest's files.
    const newest = { provenance: { sources: [] } };
    expect(logModifiers(newest, [conduct]).map((m) => m.element)).toEqual(["fire", "pulse", "cryst", "natural"]);
    expect(logModifiers(newest, [{ ...conduct, element: "fire" }]).map((m) => m.element)).toEqual(["fire"]);
    const unmasked = { buff: "buff_common_poise_break_damage_taken_scale", zone: "damageTaken" as const, element: null, value: 0.3 };
    expect(logModifiers(newest, [unmasked]).map((m) => m.element)).toEqual([undefined]);
  });
});
