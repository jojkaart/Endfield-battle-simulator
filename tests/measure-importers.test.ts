// Round 64 (the round-62-measure-reach report point 5): scripts/measure.ts is a CLI and a library at once, and a
// printer's signature change broke scripts/snapshots.ts, which its own tests didn't show (the typecheck caught it). Each
// export another script imports names its importers in its doc comment ("Also imported by scripts/<file>"), so a
// refactor sees them at the declaration; this test reads the scripts folder's sources (static imports and `await
// import(...)` destructurings of measure.ts) and fails naming the comment to add or the importer gone.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const SCRIPTS = "scripts";
const MEASURE = `${SCRIPTS}/measure.ts`;
/**
 * measure.ts's own other half (round 71, the round-70-measure-records report point 4: its queue-time side, which
 * imports the run's helpers by design and is imported only by measure.ts's entry): not an outside importer whose names
 * the doc comments carry.
 */
const HALVES: ReadonlySet<string> = new Set([`${SCRIPTS}/measure-queue.ts`]);

/** Every .ts file under a folder, as repository paths. */
function tsFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "node_modules" ? [] : tsFiles(`${dir}/${e.name}`)) : e.name.endsWith(".ts") ? [`${dir}/${e.name}`] : []));
}

/** The names a script imports from scripts/measure.ts: `import { a, type B } from "…/measure.ts"` and `const { a } = await import("…/measure.ts")`. */
export function measureImports(file: string, text: string): string[] {
  const names: string[] = [];
  const resolvesToMeasure = (spec: string) => posix.normalize(posix.join(posix.dirname(file), spec)) === MEASURE;
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)"/g)) if (resolvesToMeasure(m[2] as string)) names.push(...(m[1] as string).split(","));
  for (const m of text.matchAll(/\b(?:const|let)\s*\{([^{}]*)\}\s*=\s*await\s+import\(\s*"([^"]+)"\s*\)/g)) if (resolvesToMeasure(m[2] as string)) names.push(...(m[1] as string).split(","));
  return [...new Set(names.map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+|:/)[0]?.trim() ?? "").filter((n) => /^[A-Za-z_$][\w$]*$/.test(n)))].sort();
}

/** The comment block right above an export's declaration in a source (its JSDoc or `//` lines), or null when it isn't there. */
export function exportComment(source: string, name: string): string | null {
  const lines = source.split("\n");
  const at = lines.findIndex((l) => new RegExp(`^export\\s+(?:async\\s+)?(?:function|const|let|interface|type|class)\\s+${name}\\b`).test(l));
  if (at < 0) return null;
  const out: string[] = [];
  for (let i = at - 1; i >= 0; i--) {
    const l = (lines[i] as string).trim();
    if (!(l.startsWith("/**") || l.startsWith("*") || l.startsWith("//"))) break;
    out.unshift(l);
  }
  return out.join("\n");
}

describe("measure.ts's exports other scripts import", () => {
  it("reads named imports and dynamic destructurings of measure.ts, by the path they resolve to", () => {
    expect(measureImports("scripts/x.ts", 'import { logKeys, pool, type Snap as S } from "./measure.ts";\nimport { y } from "./other.ts";')).toEqual(["Snap", "logKeys", "pool"]);
    expect(measureImports("scripts/probes/t/x.ts", '  const { offsetLines } = await import("../../measure.ts");')).toEqual(["offsetLines"]);
    expect(measureImports("scripts/probes/t/x.ts", 'import { a } from "./measure.ts";')).toEqual([]);
    expect(exportComment("/** One. */\n// Also imported by scripts/x.ts.\nexport function f() {}\n", "f")).toBe("/** One. */\n// Also imported by scripts/x.ts.");
    expect(exportComment("const x = 1;\nexport async function g() {}\n", "g")).toBe("");
    expect(exportComment("export function f() {}\n", "h")).toBeNull();
  });

  it("names each importing script in the export's doc comment (\"Also imported by scripts/<file>\")", () => {
    const source = readFileSync(join(ROOT, MEASURE), "utf8");
    const importers = new Map<string, string[]>();
    for (const file of tsFiles(SCRIPTS).filter((f) => f !== MEASURE && !HALVES.has(f))) {
      for (const name of measureImports(file, readFileSync(join(ROOT, file), "utf8"))) importers.set(name, [...(importers.get(name) ?? []), file]);
    }
    expect(importers.size, "the scan found no importer: has measure.ts moved?").toBeGreaterThan(0);
    const missing = [...importers].flatMap(([name, files]) => {
      const doc = exportComment(source, name);
      if (doc === null) return [`${name}: not an export of ${MEASURE} (imported by ${files.join(", ")})`];
      const unnamed = files.filter((f) => !doc.includes(f));
      return unnamed.length ? [`${name}: add "Also imported by ${unnamed.join(", ")}" to its doc comment`] : [];
    });
    expect(missing, `${relative(ROOT, join(ROOT, MEASURE))}'s exports other scripts import name them where they are declared`).toEqual([]);
    // A doc comment naming a script that no longer imports the export: the mention goes too.
    const stale = [...source.matchAll(/Also imported by ([^\n]*)/g)].flatMap((m) => {
      const after = source.slice((m.index ?? 0) + m[0].length);
      const name = /export\s+(?:async\s+)?(?:function|const|let|interface|type|class)\s+(\w+)/.exec(after)?.[1] ?? "?";
      return [...(m[1] as string).matchAll(/scripts\/[\w/.-]+\.ts/g)].map((f) => f[0]).filter((f) => !(importers.get(name) ?? []).includes(f)).map((f) => `${name}: ${f} no longer imports it`);
    });
    expect(stale).toEqual([]);
    expect(dirname(MEASURE)).toBe(SCRIPTS);
  });
});
