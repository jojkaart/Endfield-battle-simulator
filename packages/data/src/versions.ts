// The kept game versions (packages/data/versions.json; docs/design/data.md#game-versions): each version's data pins,
// where its data is on disk, which version a fixture was played on, and the version the data package reads now.
//   - A log replays with the data of the game version it was played on; simulations use the newest (the owner,
//     2026-11-30). Only a few versions are kept: one is added at a patch and one retired when its logs are replaced
//     (data/README.md#game-versions).
//   - Each version's data is a sparse checkout at its pins, found by pins: this checkout's data/ or the main
//     checkout's when their submodules are at those pins, else <main checkout>/node_modules/.cache/efsim/pins/<rmxlinux 12>-<555me 12>/
//     (scripts/fetch-data.ts fetches every kept version).
//   - The data package's readers (sourceDir and every file reader through it) read the active version: the one
//     inVersion() names while it runs, else the newest.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { mainCheckoutOf, REPO_ROOT } from "./checkout.ts";

/** The data sources and their folders under data/ (the submodules): the repository folder and its tables' folder. */
export const SOURCE_REPOS = {
  rmxlinux: { repo: "rmxlinux-EndfieldData", tables: "TableCfg" },
  "555me": { repo: "555me-beyondGameData", tables: "tableCfg" },
} as const;

export type Pins = Readonly<Record<keyof typeof SOURCE_REPOS, string>>;

export interface GameVersion {
  /** The game version, e.g. "1.7". */
  readonly id: string;
  /** The data sources' commits this version's data is read at. */
  readonly pins: Pins;
  /**
   * The window the version's release falls in: `after` the last log known to be of the version before, `by` the first
   * log known to be of this one (ISO times with their offset). Absent for the oldest kept version, which takes every
   * earlier log.
   */
  readonly released?: { readonly after: string; readonly by: string };
  readonly note?: string;
}

export interface VersionRegistry {
  readonly newest: string;
  /** Oldest first. */
  readonly versions: readonly GameVersion[];
}

/** The registry's file in a checkout. */
export const registryFile = (root: string = REPO_ROOT) => join(root, "packages", "data", "versions.json");

const SHA = /^[0-9a-f]{40}$/;

/** A registry from its JSON text, checked: ids unique, pins full commits, release windows in order, newest kept. */
export function parseRegistry(text: string, where = "packages/data/versions.json"): VersionRegistry {
  const raw = JSON.parse(text) as { newest?: unknown; versions?: unknown };
  const fail = (why: string): never => {
    throw new Error(`${where}: ${why}`);
  };
  if (!Array.isArray(raw.versions) || !raw.versions.length) fail("no versions");
  const versions: GameVersion[] = [];
  let last = -Infinity;
  for (const [i, v] of (raw.versions as Record<string, unknown>[]).entries()) {
    const id = v["id"];
    if (typeof id !== "string" || !id) fail(`versions[${i}] has no id`);
    if (versions.some((w) => w.id === id)) fail(`version ${String(id)} twice`);
    const pins = v["pins"] as Record<string, unknown> | undefined;
    for (const s of Object.keys(SOURCE_REPOS)) if (typeof pins?.[s] !== "string" || !SHA.test(pins[s] as string)) fail(`version ${String(id)}: pins.${s} is not a full commit`);
    const released = v["released"] as { after?: unknown; by?: unknown } | undefined;
    if (i > 0 && !released) fail(`version ${String(id)}: only the oldest kept version may leave out "released"`);
    if (released) {
      const [a, b] = [Date.parse(String(released.after)), Date.parse(String(released.by))];
      if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) fail(`version ${String(id)}: released.after must be a time before released.by`);
      if (a < last) fail(`version ${String(id)}: its release window starts before the version before's`);
      last = b;
    }
    versions.push({
      id: id as string,
      pins: { rmxlinux: pins?.["rmxlinux"] as string, "555me": pins?.["555me"] as string },
      ...(released ? { released: { after: String(released.after), by: String(released.by) } } : {}),
      ...(typeof v["note"] === "string" ? { note: v["note"] } : {}),
    });
  }
  if (typeof raw.newest !== "string" || !versions.some((v) => v.id === raw.newest)) fail(`newest ${String(raw.newest)} is not a kept version`);
  return { newest: raw.newest as string, versions };
}

/** This checkout's registry. */
export const VERSIONS: VersionRegistry = parseRegistry(readFileSync(registryFile(), "utf8"));

export const newestVersion = (): string => VERSIONS.newest;
export const keptVersions = (): string[] => VERSIONS.versions.map((v) => v.id);

/** A kept version by id; throws for any other. */
export function gameVersion(id: string, registry: VersionRegistry = VERSIONS): GameVersion {
  const v = registry.versions.find((x) => x.id === id);
  if (!v) throw new Error(`game version ${id} isn't kept (packages/data/versions.json keeps ${registry.versions.map((x) => x.id).join(", ")})`);
  return v;
}

/** The version a battle played at `time` (ISO) was on, or why it can't be told from the time alone. */
export function versionOfTime(time: string, registry: VersionRegistry = VERSIONS): { readonly version: string } | { readonly unsure: string } {
  const t = Date.parse(time);
  if (!Number.isFinite(t)) return { unsure: `"${time}" is not a time` };
  let version = (registry.versions[0] as GameVersion).id;
  for (const v of registry.versions) {
    if (!v.released) continue;
    if (t >= Date.parse(v.released.by)) version = v.id;
    else if (t > Date.parse(v.released.after)) return { unsure: `${time} is inside game ${v.id}'s release window (${v.released.after} – ${v.released.by})` };
    else break;
  }
  return { version };
}

/** What versionOf reads of a fixture: its battle's start, or the version it names. */
export interface VersionedFixture {
  readonly id?: string;
  readonly provenance: { readonly measured?: string; readonly dataVersion?: string };
}

/**
 * The game version a fixture was played on (a kept version's id): its `provenance.dataVersion` when it names one,
 * else by its battle's start (`provenance.measured`, the detail's battleStartAt) against the versions' release windows.
 * Never by its data pins. Throws when neither decides (a log inside a release window, a fixture without a date).
 */
export function versionOf(fx: VersionedFixture, registry: VersionRegistry = VERSIONS): string {
  const named = fx.provenance.dataVersion;
  if (named !== undefined) return gameVersion(named, registry).id;
  const v = versionOfTime(fx.provenance.measured ?? "", registry);
  if ("version" in v) return v.version;
  throw new Error(`${fx.id ?? "a fixture"}: no game version: ${v.unsure}; name it in provenance.dataVersion (docs/design/data.md#game-versions)`);
}

/**
 * Whether a fixture says which version it is of: a battle date or a named version (versionOf may still throw, for a
 * date inside a release window). A test's synthetic fixture says neither.
 */
export function namesVersion(fx: VersionedFixture): boolean {
  return fx.provenance.dataVersion !== undefined || Number.isFinite(Date.parse(fx.provenance.measured ?? ""));
}

// ── Where a version's data is ──

/** The commit a source checkout (a folder with a .git directory or file) is at, or null. */
export function checkoutCommit(dir: string): string | null {
  try {
    let gitDir = join(dir, ".git");
    if (!existsSync(gitDir)) return null;
    if (statSync(gitDir).isFile()) gitDir = resolve(dir, readFileSync(gitDir, "utf8").trim().replace(/^gitdir:\s*/, ""));
    const head = readFileSync(join(gitDir, "HEAD"), "utf8").trim();
    if (SHA.test(head)) return head;
    const ref = head.replace(/^ref:\s*/, "");
    const refFile = join(gitDir, ref);
    if (existsSync(refFile)) return readFileSync(refFile, "utf8").trim();
    const line = readFileSync(join(gitDir, "packed-refs"), "utf8").split("\n").find((l) => l.endsWith(` ${ref}`));
    return line ? (line.split(" ")[0] as string) : null;
  } catch {
    return null;
  }
}

/** A pins pair's folder name under the pins cache. */
export const pinsKey = (pins: Pins) => `${pins.rmxlinux.slice(0, 12)}-${pins["555me"].slice(0, 12)}`;

/**
 * The folder of fetched pins pairs no checkout's data/ holds (older versions, other commits' gitlinks): the main
 * checkout's node_modules/.cache/efsim/pins, git-ignored like the rest of node_modules (a snapshot commit never takes
 * it) and shared by every worktree. A cache: scripts/fetch-data.ts fetches it again in seconds.
 */
export const pinsRoot = (root: string = REPO_ROOT) => join(mainCheckoutOf(root) ?? root, "node_modules", ".cache", "efsim", "pins");

/** Whether a data folder (data/'s shape) holds both sources at these pins, with the primary source's tables. */
export function holdsPins(dir: string, pins: Pins): boolean {
  if (!existsSync(join(dir, SOURCE_REPOS.rmxlinux.repo, SOURCE_REPOS.rmxlinux.tables))) return false;
  return (Object.keys(SOURCE_REPOS) as (keyof typeof SOURCE_REPOS)[]).every((s) => checkoutCommit(join(dir, SOURCE_REPOS[s].repo)) === pins[s]);
}

/** The folders a pins pair's data may be in, in the order they're tried. */
export function pinsCandidates(pins: Pins, root: string = REPO_ROOT): string[] {
  const main = mainCheckoutOf(root);
  return [...new Set([join(root, "data"), ...(main ? [join(main, "data")] : []), join(pinsRoot(root), pinsKey(pins))])];
}

/** The data folder holding a pins pair (data/'s shape), or null when none is fetched. */
export function findPinsDir(pins: Pins, root: string = REPO_ROOT): string | null {
  return pinsCandidates(pins, root).find((d) => holdsPins(d, pins)) ?? null;
}

// eslint-disable-next-line no-restricted-syntax -- keyed by the pins (a version's data folder)
const dirs = new Map<string, string>();

/**
 * The data folder of a kept version (data/'s shape: one folder per source). EFSIM_DATA_DIR stands for the newest's
 * (data not yet fetched or pinned: an experiment). Throws, naming the fetch, when the version isn't fetched.
 */
export function versionDataDir(id: string): string {
  const env = process.env["EFSIM_DATA_DIR"];
  if (env && id === VERSIONS.newest) return env;
  let dir = dirs.get(id);
  if (dir === undefined) {
    const v = gameVersion(id);
    const found = findPinsDir(v.pins);
    if (found === null) {
      throw new Error(
        `game ${id}'s data (rmxlinux ${v.pins.rmxlinux.slice(0, 9)}, 555me ${v.pins["555me"].slice(0, 9)}) isn't fetched: run node scripts/fetch-data.ts in the main checkout (${mainCheckoutOf(REPO_ROOT) ?? REPO_ROOT})`,
      );
    }
    dirs.set(id, (dir = found));
  }
  return dir;
}

// ── The version the data package reads now ──

let active: string | undefined;
let strict = false;

/** Runs `f` with the data package's readers on a version's files (the build of its GameData, a raw file read). */
export function inVersion<T>(id: string, f: () => T): T {
  gameVersion(id);
  const before = active;
  active = id;
  try {
    return f();
  } finally {
    active = before;
  }
}

/**
 * The version the data package's readers read: the one inVersion names while it runs, else the newest. While
 * forbidDefaultVersion is on, a read outside inVersion throws (tests/fixture-data.test.ts: no replay path reads the
 * default data).
 */
export function activeVersion(): string {
  if (active !== undefined) return active;
  if (strict) throw new Error("a read of the default (newest) game data while forbidDefaultVersion is on: a replay path that doesn't take its fixture's version (fixtureData)");
  return VERSIONS.newest;
}

/** Whether a read without a version names one (loadGameData(), a raw read outside inVersion) throws. For tests. */
export function forbidDefaultVersion(on: boolean): void {
  strict = on;
}

export const defaultVersionForbidden = () => strict;

/**
 * A per-version cache: `get()` gives the map of the active version. For the data package's caches of file contents
 * keyed by file or id, which would otherwise hand one version's file to another's build.
 */
export function versionCache<K, V>(): { get(): Map<K, V> } {
  const byVersion = new Map<string, Map<K, V>>();
  return {
    get() {
      const v = activeVersion();
      let m = byVersion.get(v);
      if (!m) byVersion.set(v, (m = new Map()));
      return m;
    },
  };
}
