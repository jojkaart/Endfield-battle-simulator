// Test helpers for the lean core (@efsim/lean): the compiled fight as places and values, the changed fight a mutation
// check plays, and the core's source files.
import { readFileSync, readdirSync } from "node:fs";
import { Unsupported, compileFight, type CompiledFight } from "@efsim/lean";
import { everyKit, readFight, type Fight } from "../../scripts/lean.ts";

/**
 * An example team's fight, its operators without hit-stops of their own: the lean core refuses those until round 91's
 * rules are ported (docs/design/lean-core.md, "Stage 2's map"). The port deletes this and its callers read readFight.
 */
export function fightWithoutHitStops(team?: string): Fight {
  const { data, ...fight } = readFight(team);
  const operators = Object.entries(data.kits.operators).map(([id, kit]) => {
    const triggers = kit.triggers.map((trigger) => ({ ...trigger, do: trigger.do.filter((x) => !(x.kind === "timeDilation" && x.operator)) }));
    return [id, { ...kit, triggers: triggers.filter((x) => x.do.length > 0) }];
  });
  return { ...fight, data: { ...data, kits: { ...data.kits, operators: Object.fromEntries(operators) } } };
}

/** A number, word or flag of a compiled fight: its place, and the place with every index left out. */
export interface Leaf {
  readonly path: readonly (string | number)[];
  readonly place: string;
  readonly value: unknown;
}

export function leavesOf(value: unknown, path: readonly (string | number)[] = []): Leaf[] {
  if (Array.isArray(value)) return value.flatMap((x, i) => leavesOf(x, [...path, i]));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([key, x]) => leavesOf(x, [...path, key]));
  return [{ path, place: path.map((x) => (typeof x === "number" ? "[]" : `.${x}`)).join(""), value }];
}

/** The same object with one leaf changed. */
export function withLeaf(whole: unknown, [key, ...rest]: readonly (string | number)[], value: unknown): unknown {
  if (key === undefined) return value;
  const inside = withLeaf((whole as Record<string | number, unknown>)[key], rest, value);
  if (!Array.isArray(whole)) return { ...(whole as object), [key]: inside };
  const copy: unknown[] = [...(whole as unknown[])];
  copy[key as number] = inside;
  return copy;
}

/** The fights that show what the compiler makes of each kit it takes: the example team and each kit alone. */
export function supportedFights(fight: Fight): CompiledFight[] {
  return [fight.scenario, ...everyKit(fight).map((kit) => kit.scenario)].flatMap((scenario) => {
    try {
      return [compileFight(fight.data, scenario)];
    } catch (error) {
      if (error instanceof Unsupported) return [];
      throw error;
    }
  });
}

export const CORE = "packages/lean/core/src";

/** The core's files with their texts. */
export function coreFiles(): { readonly file: string; readonly text: string }[] {
  const files = readdirSync(CORE, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".rs"));
  return files.map((file) => ({ file, text: readFileSync(`${CORE}/${file}`, "utf8") }));
}

/** Rust without its comments and empty lines. */
export function rustCode(text: string): string[] {
  const lines = text.split("\n").map((line) => line.replace(/\s*\/\/.*$/, ""));
  return lines.filter((line) => line.trim() !== "");
}
