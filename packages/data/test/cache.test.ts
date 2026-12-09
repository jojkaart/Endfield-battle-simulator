// The on-disk game-data cache (cache.ts): a hit is exactly a fresh build, and the key moves with every input.
import { spawnSync } from "node:child_process";
import { cpSync,mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import type { GameData } from "@efsim/engine";
import {
  buildGameData,
  cacheKeyOf,
  changedInputs,
  clearGameDataCache,
  dataSources,
  engineSources,
  gameDataCacheInputs,
  gameDataCacheKey,
  rebuildReason,
  listGameDataCache,
  loadCachedGameData,
  loadGameData,
  mainCheckoutOf,
  readGameDataCache,
  REPO_ROOT,
  stripComments,
  UNTRACED,
  writeGameDataCache,
} from "@efsim/data";

const temp = (name: string) => mkdtempSync(join(tmpdir(), `efsim-${name}-`));

/** The first path where two values differ, for the failure message (isDeepStrictEqual decides). */
function firstDifference(a: unknown, b: unknown, path = "$"): string | null {
  if (Object.is(a, b)) return null;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return `${path}: ${String(a)} vs ${String(b)}`;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return `${path}: different prototypes`;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length || ka.some((k) => !Object.hasOwn(b, k))) return `${path}: keys ${ka.join(",")} vs ${kb.join(",")}`;
  for (const k of ka) {
    const d = firstDifference((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
    if (d) return d;
  }
  return null;
}
const difference = (a: unknown, b: unknown) => (isDeepStrictEqual(a, b) ? null : (firstDifference(a, b) ?? "differs"));

function withEnv<T>(env: Record<string, string | undefined>, f: () => T): T {
  const saved = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  const set = (vars: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(vars)) {
      if (v === undefined) Reflect.deleteProperty(process.env, k);
      else process.env[k] = v;
    }
  };
  set(env);
  try {
    return f();
  } finally {
    set(saved);
  }
}

describe("game-data cache", () => {
  it("a cached load is exactly a fresh build", () => {
    const fresh = buildGameData();
    const dir = temp("cache");
    const key = gameDataCacheKey();
    writeGameDataCache(key, fresh, dir);
    const read = readGameDataCache(key, dir);
    expect(read).toBeDefined();
    expect(difference(read, fresh)).toBeNull();
    // What this worker's tests run on (the shared cache's entry, unless EFSIM_NO_CACHE) is the fresh build too: a
    // stale entry, from a key that missed an input, shows here.
    expect(difference(loadGameData(), fresh)).toBeNull();
    const shared = readGameDataCache(key);
    if (shared) expect(difference(shared, fresh)).toBeNull();
  }, 180_000);

  it("a kit edit, a new kit file, or an edit of the loader, the engine code it runs, a schema or tables.json changes the key", () => {
    const root = temp("key");
    for (const p of ["packages/data/kits", "packages/data/src", "packages/engine/src", "schemas", "packages/data/tables.json"]) cpSync(join(REPO_ROOT, p), join(root, p), { recursive: true });
    const key = () => gameDataCacheKey({ root });
    const base = key();
    // The key is the inputs' contents (and the data's commits), not where they are.
    expect(base).toBe(gameDataCacheKey());

    const cache = temp("cache");
    writeGameDataCache(base, { marker: 1 } as unknown as GameData, cache);
    expect(readGameDataCache(base, cache)).toEqual({ marker: 1 });

    const edit = (rel: string, f: (text: string) => string) => {
      const file = join(root, rel);
      const before = readFileSync(file, "utf8");
      writeFileSync(file, f(before));
      const changed = key();
      writeFileSync(file, before);
      expect(key()).toBe(base);
      return changed;
    };
    const kitDir = join(root, "packages/data/kits/operators");
    const kit = `packages/data/kits/operators/${readdirSync(kitDir).filter((f) => f.endsWith(".json")).sort()[0]}`;
    const editedKit = edit(kit, (t) => JSON.stringify({ ...JSON.parse(t), note: "edited" }, null, 2));
    expect(editedKit).not.toBe(base);
    // An edited kit's key has no entry: the next load builds.
    expect(readGameDataCache(editedKit, cache)).toBeUndefined();

    for (const rel of ["packages/data/src/foods.ts", "packages/engine/src/attributes.ts", "schemas/kit.schema.json", "packages/data/tables.json"]) {
      expect(edit(rel, (t) => `${t}\n`), rel).not.toBe(base);
    }
    // The planning code isn't a build input: editing it keeps the cache. (If the data package comes to import it, this
    // flips, and engineSources' trace says so.)
    expect(edit("packages/engine/src/planning/policy.ts", (t) => `${t}\n`)).toBe(base);
    // Nor are the timeline modules the build's names don't reach (round 66, the round-65-speed-friction report point 4:
    // COMBO_CURVE, re-exported by the timeline.ts barrel, made every timeline module an input), but the one declaring
    // a name it imports is (timeline/curves.ts COMBO_CURVES).
    expect(edit("packages/engine/src/timeline/situation.ts", (t) => `${t}\n`)).toBe(base);
    expect(edit("packages/engine/src/timeline.ts", (t) => `${t}\n`)).toBe(base);
    expect(edit("packages/engine/src/timeline/curves.ts", (t) => `${t}\n`)).not.toBe(base);
    // Nor is the data package's code the build never runs (the cross-check of the two sources).
    expect(edit("packages/data/src/crossCheck.ts", (t) => `${t}\n`)).toBe(base);

    mkdirSync(join(root, "packages/data/kits/equipment"), { recursive: true });
    writeFileSync(join(root, "packages/data/kits/equipment/zz-new.json"), "{}\n");
    expect(key()).not.toBe(base);
  });

  it("writes on a miss, reads on a hit, rebuilds on a corrupt or truncated entry; EFSIM_NO_CACHE skips it", () => {
    const dir = temp("cache");
    let builds = 0;
    const build = () => ({ marker: ++builds }) as unknown as GameData;
    withEnv({ EFSIM_CACHE_DIR: dir, EFSIM_NO_CACHE: undefined }, () => {
      expect(loadCachedGameData(build)).toEqual({ marker: 1 });
      expect(loadCachedGameData(build)).toEqual({ marker: 1 });
      expect(builds).toBe(1);
      const [entry] = listGameDataCache(dir);
      expect(entry && basename(entry.file)).toBe(`gamedata-${gameDataCacheKey()}.v8`);
      const file = (entry as { file: string }).file;

      writeFileSync(file, "not a cache entry");
      expect(loadCachedGameData(build)).toEqual({ marker: 2 });
      const bytes = readFileSync(file);
      writeFileSync(file, bytes.subarray(0, bytes.length - 3));
      expect(loadCachedGameData(build)).toEqual({ marker: 3 });
      expect(loadCachedGameData(build)).toEqual({ marker: 3 });
      expect(readdirSync(dir).filter((f) => f.endsWith(".tmp"))).toEqual([]);

      expect(clearGameDataCache(dir)).toBe(1);
      withEnv({ EFSIM_NO_CACHE: "1" }, () => {
        expect(loadCachedGameData(build)).toEqual({ marker: 4 });
        expect(listGameDataCache(dir)).toEqual([]);
      });
    });
  });

  it("efsim cache shows the entries and the current key; efsim cache clear empties it", () => {
    const dir = temp("cache");
    const key = gameDataCacheKey();
    writeGameDataCache(key, { marker: 1 } as unknown as GameData, dir);
    const efsim = (...args: string[]) => {
      const r = spawnSync(process.execPath, [join(REPO_ROOT, "packages/cli/src/main.ts"), ...args], { encoding: "utf8", env: { ...process.env, EFSIM_CACHE_DIR: dir } });
      expect(r.stderr).toBe("");
      expect(r.status).toBe(0);
      return r.stdout;
    };
    expect(efsim("cache")).toContain(`key: ${key} (cached)`);
    expect(efsim("cache", "clear")).toContain("Removed 1 file");
    expect(efsim("cache")).toContain("(not cached");
  });

  it("says why it rebuilds: the inputs changed since the last entry written", () => {
    const dir = temp("cache");
    const inputs = gameDataCacheInputs();
    expect(rebuildReason(inputs, dir)).toMatch(/^the files of .+; no earlier entry to compare with$/);
    writeGameDataCache(cacheKeyOf(inputs), { marker: 1 } as unknown as GameData, dir, inputs);
    const edited = inputs.map((i) => (i.label === "packages/data/src/kits.ts" ? { ...i, digest: "x" } : i)).filter((i) => i.label !== "packages/data/src/foods.ts");
    expect(changedInputs(inputs, [...edited, { label: "kit:operators/new.json", digest: "y" }])).toEqual(["packages/data/src/kits.ts", "kit:operators/new.json (new)", "packages/data/src/foods.ts (gone)"]);
    expect(rebuildReason(edited, dir)).toContain("inputs changed since the last entry written (by this checkout): packages/data/src/kits.ts, packages/data/src/foods.ts (gone)");
    // Another checkout's entry (a measure's snapshot tree after the working tree): both checkouts named.
    expect(rebuildReason(edited, dir, "/elsewhere")).toContain("the files of /elsewhere; inputs changed since the last entry written (by another checkout, ");
    expect(cacheKeyOf(inputs)).toBe(gameDataCacheKey());
  });

  it("traces the data modules the build runs", () => {
    const { files, traced } = dataSources();
    expect(traced).toBe(true);
    const names = files.map((f) => basename(f));
    expect(names).toContain("kits.ts");
    expect(names).not.toContain("crossCheck.ts");
  });

  it("traces the engine modules the data package runs", () => {
    const { files, traced } = engineSources();
    expect(traced).toBe(true);
    const names = files.map((f) => basename(f));
    expect(names).toContain("attributes.ts");
    expect(names).not.toContain("policy.ts");
    // A name a barrel re-exports is followed to its declaring module (timeline.ts → timeline/curves.ts), not the barrel.
    expect(names).toContain("curves.ts");
    expect(names).not.toContain("timeline.ts");
    expect(names).not.toContain("landing.ts");
  });

  it("finds a declaration behind every re-export a build name passes, else traces the whole engine", () => {
    const root = temp("reexport");
    for (const p of ["packages/data/src", "packages/engine/src"]) cpSync(join(REPO_ROOT, p), join(root, p), { recursive: true });
    expect(engineSources(root).traced).toBe(true);
    // A build name the core no longer exports (the barrel renamed it): the trace can't place it, so every engine file counts.
    const barrel = join(root, "packages/engine/src/timeline.ts");
    writeFileSync(barrel, readFileSync(barrel, "utf8").replace("export { COMBO_CURVE, COMBO_CURVES,", "export { COMBO_CURVE, COMBO_CURVES as COMBO_CURVES_MOVED,"));
    const t = engineSources(root);
    expect(t.traced).toBe(false);
    expect(t.files.length).toBeGreaterThan(engineSources().files.length);
    expect(t.untraced).toBe("packages/engine/src: no core module declares COMBO_CURVES, which the data package imports");
  });

  // Round 68 (the round-66-engine report point 3): a doc comment quoting a relative module path ended the trace (a
  // missing file), silently: the whole engine became an input. Comments are no imports, and a failed trace says where.
  it("reads no import in a comment, and a failed trace names the file and the import that ended it", () => {
    expect(stripComments('/** e.g. "./a.ts" */\nimport { x } from "./b.ts"; // like "./c.ts"\nconst g = "packages/*/src"; const u = "https://x"; // "./d.ts"\n  // "./e.ts"\n')).toBe('\nimport { x } from "./b.ts"; \nconst g = "packages/*/src"; const u = "https://x"; \n  \n');
    const root = temp("comment-path");
    for (const p of ["packages/data/src", "packages/engine/src"]) cpSync(join(REPO_ROOT, p), join(root, p), { recursive: true });
    const cache = join(root, "packages/data/src/cache.ts");
    const text = readFileSync(cache, "utf8");
    writeFileSync(cache, `${text}\n/**\n * An example path: "./nowhere.ts".\n */\n// and "../gone/either.ts"\n`);
    expect(dataSources(root).traced).toBe(true);
    expect(engineSources(root).traced).toBe(true);
    writeFileSync(cache, `${text}\nimport "./nowhere.ts";\n`);
    const t = dataSources(root);
    expect(t.traced).toBe(false);
    expect(t.untraced).toBe("packages/data/src: cache.ts imports nowhere.ts, which isn't there");
    expect(engineSources(root).untraced).toMatch(/^packages\/engine\/src: the data package's trace failed \(packages\/data\/src: cache\.ts imports nowhere\.ts/);
    // The rebuild's line says it first.
    expect(rebuildReason([{ label: `${UNTRACED}${t.untraced}`, digest: "whole" }], temp("no-last"), root)).toContain("; the source trace failed, every file of the package an input (packages/data/src: cache.ts imports nowhere.ts, which isn't there); no earlier entry");
  });
});

describe("checkouts", () => {
  it("finds a linked worktree's main checkout through its .git file and commondir", () => {
    const root = temp("git");
    const main = join(root, "main");
    const admin = join(main, ".git", "worktrees", "w");
    mkdirSync(admin, { recursive: true });
    writeFileSync(join(admin, "commondir"), "../..\n");
    const worktree = join(main, ".claude", "worktrees", "w");
    mkdirSync(worktree, { recursive: true });
    writeFileSync(join(worktree, ".git"), `gitdir: ${admin}\n`);
    expect(mainCheckoutOf(worktree)).toBe(main);
    expect(mainCheckoutOf(main)).toBeNull();
    expect(mainCheckoutOf(join(root, "nowhere"))).toBeNull();
  });
});
