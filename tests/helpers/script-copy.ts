// Copying scripts into a throwaway repository (round 70, the round-68-tests-reach report point 1: tests/merge.test.ts
// copied a fixed list of scripts, journal.ts gained an import of scripts/holdout-paths.ts, and the child's `node
// scripts/journal.ts` failed only in the full premerge after a merge of main, a second premerge for one word). A test
// that runs a script in a copy names the scripts it runs; the modules they import come along.
// tests/test-inputs.test.ts keeps a test that copies a scripts/ file by hand from coming back.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

/** The relative modules a TypeScript file imports statically (`import … from "./x.ts"`, `export … from`, `import "./x.ts"`), as written. */
export function staticImports(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/^\s*(?:import|export)\s(?:[^;'"]*?\sfrom\s)?\s*["'](\.{1,2}\/[^"']+)["']/gm)) out.push(m[1] as string);
  return out;
}

/**
 * Copies each entry (a repository-relative path, `scripts/journal.ts`) and, recursively, every relative module it
 * imports statically into `root` at the same paths; returns the copied paths, sorted. A dynamic `import()` is the
 * caller's to name: it loads only on the path that takes it. Throws for an import that names no file.
 */
export function copyScriptClosure(root: string, entries: readonly string[], from = ROOT): string[] {
  const seen = new Set<string>();
  const todo = [...entries.map((e) => normalize(e))];
  while (todo.length) {
    const path = todo.pop() as string;
    if (seen.has(path)) continue;
    const src = join(from, path);
    if (!existsSync(src)) throw new Error(`copyScriptClosure: no file ${path} (imported on the way from ${entries.join(", ")})`);
    seen.add(path);
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(src, join(root, path));
    if (!path.endsWith(".ts")) continue;
    for (const spec of staticImports(readFileSync(src, "utf8"))) todo.push(relative(from, resolve(dirname(src), spec)));
  }
  return [...seen].sort();
}
