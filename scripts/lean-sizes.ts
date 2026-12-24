// How large the lean core is, against what it may come to (principle 13 of docs/design/lean-core.md): `node scripts/lean.ts
// sizes`. The sizes are the ones tests/lean-principles.test.ts holds.
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

/** What the core may come to: raised only in a commit that says what was tried instead. */
export const CEILINGS = { lines: 5188, linesOfAFile: 300, kinds: 117, stateFields: 128 };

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

/** The reports' and the player's: nothing of the fight. */
const REPORTS = ["looks.rs", "player.rs", "statistics.rs"];

/** The fields of the structs a fight's state is made of: those serde writes for the comparison, but for the reports' and the player's. */
export function stateFieldsOf(files: readonly CoreFile[]): Named[] {
  const structs = files.filter(({ file }) => ![...REPORTS, "zones.rs"].includes(file)).flatMap(({ text }) => [...text.matchAll(/#\[derive\(([^)]*)\)\](?:\n\s*#\[.*\])*\n(?:pub )?struct (\w+) \{\n([\s\S]*?)\n\}/g)]);
  const ofState = structs.filter(([, derives]) => /Clone/.test(derives as string) && /Serialize/.test(derives as string));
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
