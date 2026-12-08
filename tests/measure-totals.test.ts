// scripts/measure-totals.ts: whether a measure variant reaches only the totals' rules, so its entries come from the
// plain tree's check (round 62, the backlog-after-round-60 point 2). The worker's totals job itself is checked by
// `node scripts/identity.ts --base <ref> --worker` (its totals check against the entry job's answers).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { changedDecls, codeDifferences, reachedNames, TOTALS_SIDE, topLevel, totalsOnly, workerRoots } from "../scripts/measure-totals.ts";

describe("measure's totals-only test", () => {
  it("reads a file's top level: declarations that run, types apart, import aliases", () => {
    const t = topLevel("a.ts", 'import { b as c } from "./b.ts";\nimport * as ns from "./n.ts";\nexport interface I { x: number }\nexport const K = 3, [L] = [4];\nexport function f(x: I) { return c(x) + ns.g() + K + o.h; }\n');
    expect(t.decls.map((d) => [d.name, d.runs])).toEqual([["I", false], ["K", true], ["L", true], ["f", true]]);
    const f = t.decls.find((d) => d.name === "f");
    // A namespace import's property counts, another object's (o.h) doesn't; a type position doesn't.
    expect([...(f?.refs ?? [])].sort()).toEqual(["K", "c", "f", "g", "ns", "o", "x"]);
    expect(t.aliases.get("c")).toBe("b");
    expect(t.other).toEqual([]);
  });

  it("names the declarations that changed, and refuses another top-level statement's change", () => {
    expect(changedDecls("a.ts", "const A = 1;\nfunction f() { return A; }\ntype T = 1;\n", "const A = 2;\nfunction f() { return A; }\ntype T = 2;\nfunction g() {}\n")).toEqual({ names: ["A", "g"] });
    expect(changedDecls("a.ts", "register(1);\n", "register(2);\n")).toEqual({ problem: "a.ts: a top-level statement other than a declaration or an import changed" });
  });

  it("follows names, aliases included, from the roots", () => {
    const files = [
      { file: "x.ts", text: 'import { inner as renamed } from "./y.ts";\nexport function composeCheck() { return helper() + renamed(); }\nfunction helper() { return SHARED; }\nconst SHARED = 1;\nexport function totals() { return EDGE + SHARED; }\nconst EDGE = 2;\n' },
      { file: "y.ts", text: "export function inner() { return 3; }\n" },
    ];
    expect([...reachedNames(files, ["composeCheck"])].sort()).toEqual(["SHARED", "composeCheck", "helper", "inner", "renamed"]);
  });

  it("roots the reach at composeCheck and the worker's own calls, never the totals' functions", () => {
    const roots = workerRoots(["logs.gateRows(a); logs.entryOfCheck(b); engine.traceReadings(c); logs.engineReport(d)"]);
    expect(roots).toEqual(["composeCheck", "gateRows", "traceReadings"]);
    for (const n of TOTALS_SIDE) expect(roots).not.toContain(n);
  });

  it("routes a change the replay doesn't reach, and refuses one it does or one outside the packages' TypeScript", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-totals-"));
    try {
      const tree = (name: string, files: Record<string, string>) => {
        const dir = join(root, name);
        for (const [f, text] of Object.entries(files)) {
          mkdirSync(dirname(join(dir, f)), { recursive: true });
          writeFileSync(join(dir, f), text);
        }
        return dir;
      };
      const src = (edge: number, step: number) => ({
        "packages/logs/src/check.ts": `export function composeCheck() { return STEP; }\nconst STEP = ${step};\nexport function entryOfCheck() { return EDGE; }\nconst EDGE = ${edge};\n`,
        "packages/data/kits/a.json": "{}\n",
      });
      const callers = ["logs.composeCheck(x); logs.entryOfCheck(y);"];
      const plain = tree("plain", src(1, 1));
      expect(codeDifferences(plain, tree("same", src(1, 1)))).toEqual([]);
      expect(totalsOnly(plain, tree("same2", src(1, 1)), callers)).toEqual({ ok: false, why: "it changes no code file (packages/, schemas/)" });
      expect(totalsOnly(plain, tree("edge", src(4, 1)), callers)).toEqual({ ok: true, changed: ["check.ts:EDGE"] });
      expect(totalsOnly(plain, tree("step", src(1, 2)), callers)).toMatchObject({ ok: false, why: expect.stringMatching(/^the replay or the check reaches check\.ts:STEP/) });
      expect(totalsOnly(plain, tree("kit", { ...src(4, 1), "packages/data/kits/a.json": "{ }\n" }), callers)).toMatchObject({ ok: false, why: expect.stringMatching(/packages\/data\/kits\/a\.json, not the packages' TypeScript$/) });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
