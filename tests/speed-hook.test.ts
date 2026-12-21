// What the speed probes share (scripts/probes/speed/hook.ts, round 84: the round-81-a-buffs-per-hit report point 2, the
// round-81-b-compiled-kits report point 1), and repeat-bound.ts, the k× bound of a named function. The hooks run on two
// small modules of their own: the probes' census of the engine ages with its code and is no test's.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boundLines, editsHook, wrapHook } from "../scripts/probes/speed/hook.ts";
import { targetsOf, writtenBindings } from "../scripts/probes/speed/repeat-bound.ts";

/** Runs an entry importing `source` (as packages/engine/src/a.ts) under a hook; its stdout, or its error's last lines. */
function under(hook: string, source: string, entry: string): string {
  const dir = mkdtempSync(join(tmpdir(), "efsim-speed-hook-"));
  try {
    mkdirSync(join(dir, "packages/engine/src"), { recursive: true });
    writeFileSync(join(dir, "packages/engine/src/a.ts"), source);
    writeFileSync(join(dir, "main.mjs"), `import { register } from "node:module";\nregister(${JSON.stringify(`data:text/javascript,${encodeURIComponent(hook)}`)});\n${entry}\n`);
    const r = spawnSync(process.execPath, [join(dir, "main.mjs")], { encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : r.stderr;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const SOURCE = "export function twice<T extends number>(x: T): number {\n  return add(x, x);\n}\nfunction add(a: number, b: number): number {\n  return a + b;\n}\nexport const text = \"one\\nline\";\n";

describe("the speed probes' loader hooks", () => {
  it("wrap a function in place, exported or not, generic or not", () => {
    const targets = [["packages/engine/src/a.ts", "twice"], ["packages/engine/src/a.ts", "add"]] as const;
    const entry = 'const seen = [];\nglobalThis.__efsimWrap = (name, f, a) => (seen.push(name), f(...a));\nconst m = await import("./packages/engine/src/a.ts");\nconsole.log(m.twice(4), seen.join(","));';
    expect(under(wrapHook("x", targets), SOURCE, entry)).toBe("8 twice,add");
    expect(under(wrapHook("x", [["packages/engine/src/a.ts", "gone"]]), SOURCE, entry)).toContain("x: no function gone in packages/engine/src/a.ts");
  });

  it("replace a text that occurs once, and fail the run where it moved", () => {
    const entry = 'const m = await import("./packages/engine/src/a.ts");\nconsole.log(m.twice(4), JSON.stringify(m.text));';
    expect(under(editsHook("x", { "packages/engine/src/a.ts": [["  return add(x, x);", "  return add(x, 1);\n  // $& \\n"]] }), SOURCE, entry)).toBe('5 "one\\nline"');
    expect(under(editsHook("x", { "packages/engine/src/a.ts": [["  return sub(", ""]] }), SOURCE, entry)).toContain("hasn't exactly one");
  });
});

describe("the k× bound", () => {
  it("reads the cost of a thing made k more times, with the runs' noise", () => {
    const [head, cost] = boundLines([10, 10.2, 9.8], [11, 11.3, 10.8], 10, { head: "plain {plain} s; {added} s", what: "those calls" });
    expect(head).toBe("plain 10.00, 10.20, 9.80 s; 11.00, 11.30, 10.80 s");
    expect(cost).toMatch(/^those calls cost the run about 0\.103 s \(1\.0% of 10\.00 s\); 95% 0\.9% to 1\.1% \(pairs ×1\.10–×1\.11, 0 of 3 below 1;/);
  });

  it("names a function by its file under packages/engine/src, and sees one that writes its module's cache", () => {
    expect(targetsOf(["expr.ts:test,evaluate", "packages/logs/src/clock.ts:x"])).toEqual([["packages/engine/src/expr.ts", "test"], ["packages/engine/src/expr.ts", "evaluate"], ["packages/logs/src/clock.ts", "x"]]);
    expect(() => targetsOf(["expr.ts"])).toThrow(/--fn takes/);
    const source = "const ring: X[] = [];\nlet next = 0;\nconst cache = new WeakMap();\nconst LIMIT = 4;\nexport function kept(a: X): X {\n  ring[next] = a;\n  next = (next + 1) % LIMIT;\n  cache.set(a, a);\n  return a;\n}\nexport function pure(a: number): number {\n  const y = { next: 1 };\n  return ring.length === 3 && next === 0 && a <= LIMIT ? y.next : cache.get(a);\n}\n";
    expect(writtenBindings(source, "kept")).toEqual(["ring", "next", "cache"]);
    expect(writtenBindings(source, "pure")).toEqual([]);
    expect(() => writtenBindings(source, "gone")).toThrow(/no top-level function gone/);
  });
});
