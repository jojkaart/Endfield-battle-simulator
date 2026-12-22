// How large the lean core is, against what it may come to (principle 13 of docs/design/lean-core.md), and what stage 2's
// map there still says of the census: `node scripts/lean.ts sizes` and `census --sets`. The sizes are the ones
// tests/lean-principles.test.ts holds.
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

/** What the core may come to: raised only in a commit that says what was tried instead. */
export const CEILINGS = { lines: 4300, linesOfAFile: 300, kinds: 110, stateFields: 130 };

export interface CoreFile {
  readonly file: string;
  readonly text: string;
  /** Its lines without comments and empty ones. */
  readonly code: readonly string[];
}

export function coreFiles(): CoreFile[] {
  const dir = join(ROOT, "packages/lean/core/src");
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".rs"));
  return files.map((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    const code = text.split("\n").map((line) => line.replace(/\s*\/\/.*$/, ""));
    return { file, text, code: code.filter((line) => line.trim() !== "") };
  });
}

interface Named {
  readonly of: string;
  readonly name: string;
}

/** The kinds of condition, value, deed and so on: the variants of the model's enums. */
export function kindsOf(files: readonly CoreFile[]): Named[] {
  const inModel = files.filter(({ file }) => file.startsWith("model") || file === "kinds.rs" || file === "zones.rs");
  const enums = [...inModel.flatMap(({ code }) => code).join("\n").matchAll(/pub enum (\w+) \{\n([\s\S]*?)\n\}/g)];
  return enums.flatMap(([, of, body]) => [...(body as string).matchAll(/^ {4}([A-Z]\w*)/gm)].map(([, name]) => ({ of: of as string, name: name as string })));
}

/** The fields of the structs a fight's state is made of: those serde writes for the comparison. */
export function stateFieldsOf(files: readonly CoreFile[]): Named[] {
  const structs = files.flatMap(({ text }) => [...text.matchAll(/#\[derive\(([^)]*)\)\](?:\n\s*#\[.*\])*\n(?:pub )?struct (\w+) \{\n([\s\S]*?)\n\}/g)]);
  const ofState = structs.filter(([, derives, name]) => /Clone/.test(derives as string) && /Serialize/.test(derives as string) && !/Tally|Statistics|Landing/.test(name as string));
  return ofState.flatMap(([, , of, body]) => [...(body as string).matchAll(/^ {4}(?:pub )?(\w+):/gm)].map(([, name]) => ({ of: of as string, name: name as string })));
}

export function sizesOf(files: readonly CoreFile[]): Record<keyof typeof CEILINGS, number> {
  const lines = files.map(({ code }) => code.length);
  return { lines: lines.reduce((sum, x) => sum + x, 0), linesOfAFile: Math.max(...lines), kinds: kindsOf(files).length, stateFields: stateFieldsOf(files).length };
}

export function sizeLines(): string[] {
  const files = coreFiles();
  const sizes = sizesOf(files);
  const largest = [...files].sort((a, b) => b.code.length - a.code.length).slice(0, 5).map(({ file, code }) => `${file} ${code.length}`);
  const words = { lines: "lines of code", linesOfAFile: `lines of the largest file (${largest.join(", ")})`, kinds: "kinds of condition, value, deed and so on", stateFields: "state fields" };
  return (Object.keys(CEILINGS) as (keyof typeof CEILINGS)[]).map((size) => `${String(sizes[size]).padStart(5)} of ${CEILINGS[size]} ${words[size]}`);
}

export interface Row {
  readonly set: string;
  readonly features: readonly { readonly word: string; readonly kits: number }[];
}

/** The feature rows of the map's three sets: in each first cell the census's words, and how many kits the map gives them. */
export function rowsOf(map: string): Row[] {
  let set = "";
  return map.split("\n").flatMap((line) => {
    set = /^\*\*Set (\w),/.exec(line)?.[1] ?? (/^First|^#/.test(line) ? "" : set);
    const cell = set === "" ? undefined : /^\| (.*?) \| /.exec(line)?.[1];
    const features = [...(cell ?? "").matchAll(/`([^`]+)` (\d+)/g)].map(([, word, kits]) => ({ word: word as string, kits: Number(kits) }));
    return features.length > 0 ? [{ set, features }] : [];
  });
}

/** By row of the map its kits now; what the map has wrong; and by the sets a kit still needs, which kits those free. */
export function setLines(all: ReadonlyMap<string, ReadonlySet<string>>, rows = rowsOf(readFileSync(join(ROOT, "docs/design/lean-core.md"), "utf8"))): string[] {
  const kits = [...all].filter(([, lacks]) => lacks.size > 0);
  const lackedBy = (words: readonly string[]) => kits.filter(([, lacks]) => words.some((word) => lacks.has(word))).map(([kit]) => kit);
  const setOf = new Map(rows.flatMap(({ set, features }) => features.map(({ word }) => [word, set] as const)));
  const byRow = rows.map(({ set, features }) => {
    const parts = features.map(({ word, kits: said }) => {
      const now = lackedBy([word]).length;
      return `${word} ${now}${now === said ? "" : ` (the map: ${said})`}`;
    });
    const who = lackedBy(features.map(({ word }) => word));
    return `${set}  ${parts.join(", ")}: ${who.length > 0 ? who.join(", ") : "no kit lacks it"}`;
  });
  const inNoRow = [...new Set(kits.flatMap(([, lacks]) => [...lacks]))].filter((word) => !setOf.has(word));
  const needs = kits.map(([kit, lacks]) => ({ kit, sets: [...new Set([...lacks].map((word) => setOf.get(word) ?? "?"))].sort().join(" and ") }));
  const bySets = [...new Set(needs.map(({ sets }) => sets))].sort((a, b) => a.length - b.length || a.localeCompare(b)).map((sets) => {
    const freed = needs.filter((x) => x.sets === sets).map(({ kit }) => kit);
    return `${freed.length} play with ${sets}: ${freed.join(", ")}`;
  });
  return [...byRow, ...inNoRow.map((word) => `IN NO ROW  ${word}: ${lackedBy([word]).join(", ")}`), ...bySets];
}
