// Fetches only the game tables the data layer reads (packages/data/tables.json) from the data sources, at the commits
// this repository pins: a sparse, shallow, blob-filtered checkout of each. Every kept game version
// (packages/data/versions.json, docs/design/data.md#game-versions): the newest into the data/ submodule folders at
// the gitlinks (as before), every other version into <main checkout>/node_modules/.cache/efsim/pins/<rmxlinux 12>-<555me 12>/ (git-ignored,
// shared by every worktree), skipped where a checkout already holds its pins. Used by CI and the cloud session start
// hook (scripts/session-start.ts). A full submodule checkout (git submodule update --init data/…) works too and is
// left alone when it has every file. Round 10 ported it from scripts/fetch-data.sh.
//
// In a git worktree it fetches nothing into the worktree's own data/: only the kept versions no checkout holds, into
// the pins cache in the main checkout (additive: never the main checkout's data/, which other runs read). `--union`
// (round 46, the round-45-resources report point 4: a worktree adding a glob had no way to read its files before the
// merge) fetches the union of this worktree's tables.json and the main checkout's into the main checkout's data/ and
// every kept version's pins folder: additive, the sparse set only grows, so the main checkout's runs keep every file
// they read; the main checkout's own fetch after the merge then finds them there. The main checkout's plain run keeps
// them meanwhile (round 48, the round-46-structure report point 3: the session-start hook's plain fetch after a
// context summary set the sparse paths to main's tables.json alone, and a worktree's level-script test failed "not
// fetched" hours after its --union): its sparse paths are main's tables.json and every live worktree's (`git worktree
// list`), so a worktree's added glob stays until the worktree is removed; `--prune` sets main's list alone.
//
// After the main checkout's fetch it reads the node types of the SkillData and BuffData files tables.json covers and
// prints those packages/data/src/skillTypes.ts doesn't list (and listed ones no file holds): list them in the commit
// that adds the glob (round 29: buff_tower_* and the Hard 11 boss buffs each failed packages/data/test/skillTypes.test.ts
// until a later commit listed their types). `--types` prints only that check.
//
// Usage: node scripts/fetch-data.ts               fetch what is missing (a line per folder)
//        node scripts/fetch-data.ts --dry-run     say what it would do, change nothing
//        node scripts/fetch-data.ts --prune       the main checkout's run with its own tables.json alone (drops the
//                                                 globs only other worktrees' tables.json list)
//        node scripts/fetch-data.ts --union       in a worktree: this tables.json's and the main checkout's together,
//                                                 into the main checkout's data/ and pins folders (additive)
//        node scripts/fetch-data.ts --pins <rmxlinux sha>,<555me sha>
//                                                 one pins pair (another commit's gitlinks: scripts/at-commit.ts),
//                                                 into the pins cache unless a checkout holds it; prints its folder
//        node scripts/fetch-data.ts --dry-run --pins <rmxlinux sha>,<555me sha> [--version <id>]
//                                                 also what moving a kept version's pins (the newest unless --version)
//                                                 to that pair in place would touch: its development and hold-out
//                                                 fixtures as counts (an update within a patch: data/README.md "An
//                                                 update within a patch"; the batch-6-mimino report point 2)
//        node scripts/fetch-data.ts --types       only the node-type check against this checkout's data and tables.json
//        node scripts/fetch-data.ts --cache-key   one line `key=data-<pins>-<inputs>` for CI's cache (>> $GITHUB_OUTPUT):
//                                                 the submodules' pinned commits, the version registry, tables.json and
//                                                 this script

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mainCheckoutOf } from "../packages/data/src/checkout.ts";
import { parseJsonExact } from "../packages/data/src/json.ts";
import { collectNodeTypes, nodeTypeGaps } from "../packages/data/src/skillTypes.ts";
import { sourceDir } from "../packages/data/src/sources.ts";
import { findPinsDir, parseRegistry, pinsKey, pinsRoot, registryFile, SOURCE_REPOS, type Pins, type VersionRegistry } from "../packages/data/src/versions.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TABLES = join(ROOT, "packages", "data", "tables.json");

/** The submodules and where their tables are: the TableCfg folder, and the folder of the per-file JSON (rmxlinux only). */
export const SUBMODULES: readonly { readonly source: keyof Pins; readonly path: string; readonly tableDir: string; readonly jsonDir?: string }[] = [
  { source: "rmxlinux", path: `data/${SOURCE_REPOS.rmxlinux.repo}`, tableDir: SOURCE_REPOS.rmxlinux.tables, jsonDir: "Json" },
  { source: "555me", path: `data/${SOURCE_REPOS["555me"].repo}`, tableDir: SOURCE_REPOS["555me"].tables },
];

interface TablesJson {
  readonly tables: readonly string[];
  /** Folder → file globs (`*` only) under the JSON folder. */
  readonly json: Readonly<Record<string, readonly string[]>>;
}

/** Both lists of tables.json files together, each entry once (fetch-data --union: a worktree's added globs and the main checkout's). */
export function tablesUnion(a: TablesJson, b: TablesJson): TablesJson {
  const json: Record<string, readonly string[]> = {};
  for (const d of new Set([...Object.keys(a.json), ...Object.keys(b.json)])) json[d] = [...new Set([...(a.json[d] ?? []), ...(b.json[d] ?? [])])];
  return { tables: [...new Set([...a.tables, ...b.tables])], json };
}

/** The worktree paths of `git worktree list --porcelain` (the main checkout's among them). */
export function worktreePaths(porcelain: string): string[] {
  return porcelain.split("\n").filter((l) => l.startsWith("worktree ")).map((l) => l.slice("worktree ".length));
}

/**
 * The main checkout's tables.json with every other live worktree's (tablesUnion), and the worktrees that add an entry:
 * the main checkout's plain run keeps a worktree's --union until the worktree is removed. `others`: each worktree's
 * path and its tables.json (null where it has none or it doesn't parse: left out).
 */
export function withWorktreeTables(own: TablesJson, others: readonly { readonly path: string; readonly tables: TablesJson | null }[]): { readonly tables: TablesJson; readonly adding: readonly { readonly path: string; readonly added: readonly string[] }[] } {
  let t = own;
  const adding: { path: string; added: string[] }[] = [];
  const entries = (x: TablesJson) => new Set([...x.tables.map((n) => `table ${n}`), ...Object.entries(x.json).flatMap(([d, gs]) => gs.map((g) => `${d}/${g}`))]);
  for (const o of others) {
    if (!o.tables) continue;
    const before = entries(t);
    t = tablesUnion(t, o.tables);
    const added = [...entries(t)].filter((e) => !before.has(e));
    if (added.length) adding.push({ path: o.path, added });
  }
  return { tables: t, adding };
}

/** Every other live worktree's tables.json beside the main checkout's (`root`), for withWorktreeTables. */
function liveWorktreeTables(root: string): { readonly path: string; readonly tables: TablesJson | null }[] {
  return worktreePaths(git(["worktree", "list", "--porcelain"], root, true))
    .filter((p) => resolve(p) !== resolve(root))
    .map((path) => {
      try {
        return { path, tables: JSON.parse(readFileSync(join(path, "packages", "data", "tables.json"), "utf8")) as TablesJson };
      } catch {
        return { path, tables: null };
      }
    });
}

/** The sparse-checkout patterns of a submodule: each table, and each JSON glob (paths from the submodule's root). */
export function patternsOf(t: TablesJson, tableDir: string, jsonDir?: string): { readonly files: string[]; readonly globs: string[] } {
  return {
    files: t.tables.map((name) => `/${tableDir}/${name}.json`),
    globs: jsonDir ? Object.entries(t.json).flatMap(([d, gs]) => gs.map((g) => `/${jsonDir}/${d}/${g}.json`)) : [],
  };
}

/** Whether a glob (`/dir/…/name*.json`, `*` in the last part only) matches a file under `base`. */
export function globMatches(base: string, glob: string): boolean {
  const dir = join(base, dirname(glob));
  if (!existsSync(dir)) return false;
  const last = glob.slice(glob.lastIndexOf("/") + 1);
  const re = new RegExp(`^${last.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);
  return readdirSync(dir).some((f) => re.test(f));
}

function git(args: readonly string[], cwd = ROOT, allowFail = false): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0 && !allowFail) throw new Error(`git ${args.join(" ")} (in ${cwd}): ${(r.stderr ?? "").trim()}`);
  return r.status === 0 ? r.stdout.trim() : "";
}

/** The commits a checkout's HEAD (or another commit) pins the submodules at. */
export function gitlinkPins(root = ROOT, commit = "HEAD"): Pins {
  const out = Object.fromEntries(SUBMODULES.map((s) => [s.source, git(["ls-tree", commit, s.path], root).split(/\s+/)[2] ?? ""])) as Record<keyof Pins, string>;
  for (const s of SUBMODULES) if (!/^[0-9a-f]{40}$/.test(out[s.source])) throw new Error(`${commit} pins no commit for ${s.path}`);
  return out;
}

/**
 * Brings one source's tables at `sha` into `dir` (a folder of data/'s shape holds it at `<dir>`'s submodule path);
 * a line saying what it did (or would do, with dryRun).
 */
export function fetchSource(sub: (typeof SUBMODULES)[number], sha: string, dir: string, t: TablesJson, dryRun = false, root = ROOT): string {
  const label = dir;
  const url = git(["config", "-f", ".gitmodules", `submodule.${sub.path}.url`], root);
  const { files, globs } = patternsOf(t, sub.tableDir, sub.jsonDir);
  if (existsSync(join(dir, ".git")) && git(["rev-parse", "HEAD"], dir, true) === sha) {
    const sparse = git(["config", "core.sparseCheckout"], dir, true) === "true";
    if (sparse) {
      // Up to date when its sparse paths are the wanted ones (a pattern matching nothing at an older commit stays so).
      const now = git(["sparse-checkout", "list"], dir, true).split("\n").filter(Boolean).sort();
      const want = [...files, ...globs].sort();
      if (now.length === want.length && now.every((p, i) => p === want[i])) return `${label}: up to date at ${sha.slice(0, 9)}`;
      if (!dryRun) git(["sparse-checkout", "set", "--no-cone", ...files, ...globs], dir);
      return `${label}: sparse paths ${dryRun ? "would be " : ""}updated`;
    }
    const missing = files.filter((p) => !existsSync(join(dir, p))).length + globs.filter((g) => !globMatches(dir, g)).length;
    if (!missing) return `${label}: up to date at ${sha.slice(0, 9)} (a full checkout)`;
  }
  const line = `${label}: ${dryRun ? "would fetch" : "fetching"} ${files.length} tables and ${globs.length} file patterns at ${sha.slice(0, 9)}`;
  if (dryRun) return line;
  process.stdout.write(line + "\n");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  git(["init", "-q"], dir);
  git(["remote", "add", "origin", url], dir);
  git(["sparse-checkout", "set", "--no-cone", ...files, ...globs], dir);
  git(["fetch", "-q", "--depth", "1", "--filter=blob:none", "origin", sha], dir);
  git(["checkout", "-q", "FETCH_HEAD"], dir);
  return `${label}: fetched`;
}

/** Brings both sources of a pins pair into a data folder (data/'s shape); a line per source. */
export function fetchPinsInto(pins: Pins, dataFolder: string, t: TablesJson, dryRun = false, root = ROOT): string[] {
  return SUBMODULES.map((sub) => fetchSource(sub, pins[sub.source], join(dataFolder, SOURCE_REPOS[sub.source].repo), t, dryRun, root));
}

/**
 * A pins pair's data folder: a checkout's that holds it (versions.ts findPinsDir), else fetched into the main checkout's
 * the pins cache (node_modules/.cache/efsim/pins/<key>). Its lines say what was done.
 */
export function ensurePins(pins: Pins, root = ROOT, dryRun = false, update = false, tables?: TablesJson): { readonly dir: string; readonly lines: string[] } {
  const found = findPinsDir(pins, root);
  const dir = join(pinsRoot(root), pinsKey(pins));
  const t = () => tables ?? (JSON.parse(readFileSync(join(root, "packages", "data", "tables.json"), "utf8")) as TablesJson);
  // `update` (the main checkout's run): a pins cache folder's sparse paths follow tables.json, as data/'s do. Never
  // from a worktree, whose tables.json may lack what the main checkout's lists (a sparse set replaces the list).
  if (found !== null) return { dir: found, lines: update && resolve(found) === resolve(dir) ? fetchPinsInto(pins, dir, t(), dryRun, root).filter((l) => !/up to date/.test(l)) : [] };
  return { dir, lines: fetchPinsInto(pins, dir, t(), dryRun, root) };
}

/**
 * The node-type check (skillTypes.test.ts's) over the SkillData and BuffData files of a data folder that tables.json's
 * globs cover: a line when every type is listed, else what to list in packages/data/src/skillTypes.ts (and what no
 * longer occurs).
 */
export function nodeTypeLines(dataDir: string, t: TablesJson): string[] {
  const found = new Map<string, string>();
  let files = 0;
  for (const dir of ["SkillData", "BuffData"]) {
    const path = join(dataDir, "Json", dir);
    if (!existsSync(path)) continue;
    const res = (t.json[dir] ?? []).map((g) => new RegExp(`^${g.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}\\.json$`));
    for (const f of readdirSync(path).filter((x) => res.some((re) => re.test(x)))) {
      files++;
      collectNodeTypes(parseJsonExact(readFileSync(join(path, f), "utf8")), `${dir}/${f}`, found);
    }
  }
  if (!files) return [`node types: no covered SkillData or BuffData file under ${dataDir}`];
  const { unlisted, stale } = nodeTypeGaps(found);
  if (!unlisted.length && !stale.length) return [`node types: every type of the ${files} covered SkillData and BuffData files is listed in packages/data/src/skillTypes.ts`];
  return [
    ...(unlisted.length ? [`node types not listed in packages/data/src/skillTypes.ts (packages/data/test/skillTypes.test.ts fails until they are; list them in the commit that adds the glob): ${unlisted.join(", ")}`] : []),
    ...(stale.length ? [`node types skillTypes.ts lists that no covered file holds (a glob removed?): ${stale.join(", ")}`] : []),
  ];
}

/** What moving a kept version's pins in place would touch, as counts (fetch-data --dry-run --pins … [--version <id>]). */
export interface PinMoveCounts {
  /** Development fixtures that replay with the version (by name nowhere: a count). */
  readonly development: number;
  /** Hold-outs that replay with it (a count only). */
  readonly holdouts: number;
}

/**
 * The lines `--dry-run --pins` prints for a pin move of version `id` in place (the batch-6-mimino report point 2: game
 * 1.7's 2026-12-16 update kept the version number, and nothing said what moving 1.7's pins would touch): every fixture
 * of the version would replay on the new data and its verifiedAgainst stop matching (tests/data-versions.test.ts), the
 * hold-outs' included; a new kept version `<id>.<n>` released at the update's date touches none of them.
 */
export function pinMoveLines(registry: VersionRegistry, id: string, pins: Pins, counts: PinMoveCounts): string[] {
  const v = registry.versions.find((x) => x.id === id);
  if (!v) return [`pin move: ${id} is not a kept version (${registry.versions.map((x) => x.id).join(", ")})`];
  const same = SUBMODULES.filter((s) => v.pins[s.source] === pins[s.source]).map((s) => s.source);
  if (same.length === SUBMODULES.length) return [`pin move: these are game ${id}'s own pins: nothing moves`];
  return [
    `pin move: moving game ${id}'s pins in place (${SUBMODULES.filter((s) => !same.includes(s.source)).map((s) => `${s.source} ${v.pins[s.source].slice(0, 9)} → ${pins[s.source].slice(0, 9)}`).join(", ")}) changes the data of ${counts.development} development and ${counts.holdouts} hold-out fixture(s) of game ${id}, and their verifiedAgainst stops matching (tests/data-versions.test.ts)`,
    `pin move: a new kept version instead (named <patch>.<n>: game 1.7's 2026-12-16 update is 1.7.2; its release window from the update's date) touches none of them: data/README.md "An update within a patch"; \`efsim gamedata diff ${id} <new>\` (--buffs) says what the update changes`,
  ];
}

/** pinMoveLines over this checkout's fixtures (gameversions.ts: the hold-outs as counts only), for `--dry-run --pins`. */
async function printPinMove(argv: readonly string[]): Promise<void> {
  const [rmx = "", me = ""] = (argv[argv.indexOf("--pins") + 1] ?? "").split(",");
  const registry = parseRegistry(readFileSync(registryFile(ROOT), "utf8"));
  const id = argv.includes("--version") ? (argv[argv.indexOf("--version") + 1] ?? "") : registry.newest;
  const { developmentVersions, holdoutVersionCounts } = await import("@efsim/logs");
  const development = [...developmentVersions(ROOT).values()].filter((v) => v.version === id).length;
  for (const l of pinMoveLines(registry, id, { rmxlinux: rmx, "555me": me }, { development, holdouts: holdoutVersionCounts(ROOT).byVersion[id] ?? 0 })) process.stdout.write(l + "\n");
}

/** CI's cache key: the pinned commits of data/, then the registry, tables.json and this script (16 hex digits each). */
export function cacheKey(): string {
  const h = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
  return `key=data-${h(git(["ls-tree", "HEAD", "data/"]) + "\n")}-${h(readFileSync(registryFile(ROOT), "utf8") + readFileSync(TABLES, "utf8") + readFileSync(fileURLToPath(import.meta.url), "utf8"))}`;
}

export function main(argv: readonly string[]): number {
  if (argv.includes("--cache-key")) {
    process.stdout.write(cacheKey() + "\n");
    return 0;
  }
  if (argv.includes("--types")) {
    // The data this checkout's loader reads (in a worktree, the main checkout's data/), against this tables.json.
    const lines = nodeTypeLines(sourceDir("rmxlinux"), JSON.parse(readFileSync(TABLES, "utf8")) as TablesJson);
    for (const l of lines) process.stdout.write(l + "\n");
    return lines.length === 1 && lines[0]?.startsWith("node types: every") ? 0 : 1;
  }
  const dryRun = argv.includes("--dry-run");
  const union = argv.includes("--union");
  const prune = argv.includes("--prune");
  const pinsAt = argv.indexOf("--pins");
  const versionAt = argv.indexOf("--version");
  const valued = (i: number) => (pinsAt >= 0 && (i === pinsAt || i === pinsAt + 1)) || (versionAt >= 0 && (i === versionAt || i === versionAt + 1));
  const unknown = argv.filter((a, i) => a !== "--dry-run" && a !== "--union" && a !== "--prune" && !valued(i));
  if (unknown.length || (versionAt >= 0 && !(dryRun && pinsAt >= 0))) {
    process.stderr.write("usage: node scripts/fetch-data.ts [--dry-run] [--union | --prune] [--pins <rmxlinux sha>,<555me sha>] [--dry-run --pins … --version <id>] | --cache-key\n");
    return 2;
  }
  if (prune && (union || pinsAt >= 0)) throw new Error("--prune is the main checkout's plain run with its own tables.json alone: not with --union or --pins");
  if (union) {
    // A worktree's added globs, fetched where every checkout reads the data: the main checkout's data/ and pins folders.
    const main = mainCheckoutOf(ROOT);
    if (main === null) throw new Error("--union is for a worktree (the main checkout's plain run fetches its own tables.json)");
    const read = (root: string) => JSON.parse(readFileSync(join(root, "packages", "data", "tables.json"), "utf8")) as TablesJson;
    const t = tablesUnion(read(main), read(ROOT));
    const pins = gitlinkPins(main);
    const own = gitlinkPins(ROOT);
    if (SUBMODULES.some((s) => pins[s.source] !== own[s.source])) throw new Error("--union: this worktree's gitlinks aren't the main checkout's (merge main first)");
    for (const sub of SUBMODULES) process.stdout.write(fetchSource(sub, pins[sub.source], join(main, sub.path), t, dryRun, main) + "\n");
    if (!dryRun) for (const l of nodeTypeLines(join(main, `data/${SOURCE_REPOS.rmxlinux.repo}`), read(ROOT))) process.stdout.write(l + "\n");
    for (const v of parseRegistry(readFileSync(registryFile(main), "utf8")).versions) {
      const r = ensurePins(v.pins, main, dryRun, true, t);
      process.stdout.write(`game ${v.id}: ${r.lines.length ? r.lines.join("; ") : `at ${r.dir}`}\n`);
    }
    return 0;
  }
  if (pinsAt >= 0) {
    const [rmx, me] = (argv[pinsAt + 1] ?? "").split(",");
    if (!rmx || !me) throw new Error("--pins <rmxlinux sha>,<555me sha>");
    const r = ensurePins({ rmxlinux: rmx, "555me": me }, ROOT, dryRun);
    for (const l of r.lines) process.stdout.write(l + "\n");
    process.stdout.write(`${r.dir}\n`);
    return 0;
  }
  const ownTables = JSON.parse(readFileSync(TABLES, "utf8")) as TablesJson;
  const registry = parseRegistry(readFileSync(registryFile(ROOT), "utf8"));
  const worktree = mainCheckoutOf(ROOT) !== null;
  if (prune && worktree) throw new Error("--prune is for the main checkout (a worktree's plain run never sets its sparse paths)");
  // The main checkout's sparse paths: its tables.json and every live worktree's (a worktree's --union kept), unless --prune.
  const kept = worktree || prune ? { tables: ownTables, adding: [] } : withWorktreeTables(ownTables, liveWorktreeTables(ROOT));
  const t = kept.tables;
  for (const a of kept.adding) process.stdout.write(`keeping ${a.added.length} entr${a.added.length === 1 ? "y" : "ies"} of ${a.path}'s tables.json (${a.added.slice(0, 4).join(", ")}${a.added.length > 4 ? ", …" : ""}) until that worktree is removed: --prune for this checkout's list alone\n`);
  const own = gitlinkPins(ROOT);
  const newest = registry.versions.find((v) => v.id === registry.newest);
  if (newest && SUBMODULES.some((s) => newest.pins[s.source] !== own[s.source])) {
    throw new Error(`packages/data/versions.json's newest (${registry.newest}) isn't what the gitlinks pin (rmxlinux ${own.rmxlinux.slice(0, 9)}, 555me ${own["555me"].slice(0, 9)}): make them agree`);
  }
  if (!worktree) for (const sub of SUBMODULES) process.stdout.write(fetchSource(sub, own[sub.source], join(ROOT, sub.path), t, dryRun) + "\n");
  if (!worktree && !dryRun) for (const l of nodeTypeLines(join(ROOT, `data/${SOURCE_REPOS.rmxlinux.repo}`), ownTables)) process.stdout.write(l + "\n");
  for (const v of registry.versions) {
    const r = ensurePins(v.pins, ROOT, dryRun, !worktree, t);
    process.stdout.write(`game ${v.id}${v.id === registry.newest ? " (newest)" : ""}: ${r.lines.length ? r.lines.join("; ") : `at ${r.dir}`}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  const argv = process.argv.slice(2);
  const code = main(argv);
  process.exitCode = code;
  if (code === 0 && argv.includes("--dry-run") && argv.includes("--pins")) void printPinMove(argv);
}
