// The packages' barrels keep every export of the modules they re-export whole (round 71, the round-70-unaided-views
// report point 4): two `export *` lines exporting one name (two bindings) make it ambiguous, and the barrel leaves it
// out without a word (Node; vitest's runner keeps the first module's), so a new unaided.ts `placementWords`
// (resourcesview.ts has one) failed a test with a TypeError. tsc names the clash (TS2308) where it checks the barrel, and
// lint:changed's typecheck takes a changed module's barrel as a direct importer (tests/lint-changed.test.ts); this
// test names it at run time too, with both modules, for any run that loads the barrels.

import { readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

/** The modules a barrel (a repository path, its text) re-exports whole: its value `export * from "<relative>"` lines. */
function barrelStars(barrel: string, text: string): string[] {
  return [...text.matchAll(/^export\s+\*\s+from\s+["'](\.{1,2}\/[^"']+)["']/gm)].map((m) => posix.normalize(posix.join(posix.dirname(barrel), m[1] as string)));
}

/** The barrels whose `export *` lines the test follows (repository paths). */
const BARRELS = ["packages/engine/src/core.ts", "packages/engine/src/index.ts", "packages/data/src/index.ts", "packages/logs/src/index.ts", "packages/cli/src/index.ts"];

describe("the packages' barrels", () => {
  it.each(BARRELS)("%s re-exports every name of each module it exports whole", async (barrel) => {
    const text = readFileSync(join(ROOT, barrel), "utf8");
    const stars = barrelStars(barrel, text);
    expect(stars.length, "a barrel with export * lines").toBeGreaterThan(0);
    // By the modules' own exports, not the barrel's: vitest's module runner keeps the first module's binding where
    // Node drops the name (tried: a clash passed an `in` check of the barrel under vitest).
    const byName = new Set([...text.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)].flatMap((m) => (m[1] as string).split(",").map((p) => (p.trim().split(/\s+as\s+/).pop() ?? "").trim())));
    const mods = await Promise.all(stars.map(async (m) => [m, (await import(join(ROOT, m))) as Record<string, unknown>] as const));
    // A name each module has with the same value is one binding re-exported (castassembly.ts's ultimateEventRead, from
    // ultimateevent.ts): no clash.
    const owners = new Map<string, { readonly mods: string[]; readonly values: Set<unknown> }>();
    for (const [m, mod] of mods)
      for (const n of Object.keys(mod).filter((x) => x !== "default")) {
        const o = owners.get(n) ?? { mods: [], values: new Set() };
        o.mods.push(m);
        o.values.add(mod[n]);
        owners.set(n, o);
      }
    const dropped = [...owners].filter(([n, o]) => o.values.size > 1 && !byName.has(n)).map(([n, o]) => `${n} (${o.mods.map((m) => posix.relative(dirname(barrel), m)).join(", ")})`);
    expect(dropped, `names two modules of ${barrel} export, which its export * lines drop (Node leaves an ambiguous name out): rename one, or re-export it by name`).toEqual([]);
  });

  it("reads a barrel's export * lines, a name's re-export aside", () => {
    const text = ['export * from "./a.ts";', 'export * from "../b/index.ts";', 'export { x } from "./c.ts";', 'export * as ns from "./d.ts";', 'export type * from "./e.ts";', ""].join("\n");
    expect(barrelStars("packages/p/src/index.ts", text)).toEqual(["packages/p/src/a.ts", "packages/p/b/index.ts"]);
  });
});
