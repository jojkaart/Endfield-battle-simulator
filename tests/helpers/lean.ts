// Test helpers for the lean core (@efsim/lean): the compiled fight as places and values, the changed fight a mutation
// check plays, and the core's source files.
import { readFileSync, readdirSync } from "node:fs";
import { Unsupported, compileFight, type CompiledFight } from "@efsim/lean";
import { everyKit, type Fight } from "../../scripts/lean.ts";

/** A number, word or flag of a compiled fight: its place, and the place with every index left out. */
export interface Leaf {
  readonly path: readonly (string | number)[];
  readonly place: string;
  readonly value: unknown;
}

export function leavesOf(value: unknown, path: readonly (string | number)[] = []): Leaf[] {
  if (Array.isArray(value)) return value.flatMap((x, i) => leavesOf(x, [...path, i]));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([key, x]) => leavesOf(x, [...path, key]));
  return [{ path, place: placeOf(path), value }];
}

/** Where every object in a value is, itself included. */
export function objectsOf(value: unknown, path: readonly (string | number)[] = []): (readonly (string | number)[])[] {
  if (value === null || typeof value !== "object") return [];
  const inside = Object.entries(value).flatMap(([key, x]) => objectsOf(x, [...path, Array.isArray(value) ? Number(key) : key]));
  return Array.isArray(value) ? inside : [path, ...inside];
}

/** A place in an object as words, every index left out. */
export function placeOf(path: readonly (string | number)[]): string {
  return path.map((x) => (typeof x === "number" ? "[]" : `.${x}`)).join("");
}

/** The same object with one leaf changed, or added. */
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
