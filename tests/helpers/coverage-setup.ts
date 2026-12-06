// The per-test-file function coverage scripts/test-coverage.ts records (round 50, the round-48-tools report point 2:
// whether a test depends on a rule is decided by what it runs, not its imports or its words). A setup file of
// vitest.coverage.config.ts only: once per worker it starts V8's precise coverage (function granularity, call
// counts), and after each test file takes it (which resets the counters) and writes the source functions that ran
// to EFSIM_COVERAGE_DIR/<the test file, slashes as "__">.json: { test, functions: { "<source file>": [names] } }.
// Only packages/*/src files count; a module's own top level counts for the file that first loaded it (isolate false).
import { mkdirSync, writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect } from "vitest";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const dir = process.env["EFSIM_COVERAGE_DIR"];

interface Covered {
  readonly result: readonly { readonly url: string; readonly functions: readonly { readonly functionName: string; readonly ranges: readonly { readonly count: number }[] }[] }[];
}

const g = globalThis as { __efsimCoverage?: Promise<Session> };

/** A script's source file relative to the repository (a file URL or path, any query dropped), or null outside packages/. */
export function sourceOf(url: string, root = ROOT): string | null {
  const path = url.replace(/^file:\/\//, "").replace(/[?#].*$/, "");
  const rel = relative(root, path);
  return /^packages\/[^/]+\/src\/.+\.ts$/.test(rel) ? rel : null;
}

/** The source functions a precise coverage ran (count > 0), by file, names sorted. */
export function ranFunctions(covered: Covered, root = ROOT): Record<string, string[]> {
  const out = new Map<string, Set<string>>();
  for (const s of covered.result) {
    const file = sourceOf(s.url, root);
    if (!file) continue;
    for (const f of s.functions) if (f.functionName && (f.ranges[0]?.count ?? 0) > 0) (out.get(file) ?? out.set(file, new Set()).get(file))?.add(f.functionName);
  }
  return Object.fromEntries([...out].sort(([a], [b]) => a.localeCompare(b)).map(([f, s]) => [f, [...s].sort()]));
}

if (dir) {
  let testPath: string | undefined;
  beforeAll(async () => {
    testPath = expect.getState().testPath;
    g.__efsimCoverage ??= (async () => {
      const s = new Session();
      s.connect();
      await s.post("Profiler.enable");
      await s.post("Profiler.startPreciseCoverage", { callCount: true, detailed: false });
      return s;
    })();
    // The counters from here on are this file's: what ran before it (another file's afterAll) is dropped.
    await (await g.__efsimCoverage).post("Profiler.takePreciseCoverage");
  });
  afterAll(async () => {
    if (!testPath || !g.__efsimCoverage) return;
    const covered = (await (await g.__efsimCoverage).post("Profiler.takePreciseCoverage")) as unknown as Covered;
    const test = relative(ROOT, testPath);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${test.replace(/\//g, "__")}.json`), JSON.stringify({ test, functions: ranFunctions(covered) }));
  });
}
