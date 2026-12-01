// The ZMDLogs API's response shapes, keys only (round 28, round 27's own report point 1: `zmdlogs candidates` and
// `screen --export` were built offline from one sentence of docs/data-sources.md, their field names guesses read in
// order). Walks the raw cache (packages/logs/src/zmdraw.ts rawDir: details, exports/, profiles/) and writes each kind's
// key paths, no values, to tests/helpers/zmdlogs-shapes.json: a leaf's path with array positions as `[]`
// (`timelineEvents[].hitContext.critical.status`). Only development logs' details and exports are read (a hold-out's
// is skipped unread: isHoldout); a profile list names no log of ours. tests/zmdlogs-shapes.test.ts checks the
// synthetic builders of tests/helpers/zmdlogs.ts against it, so a tool built offline reads the real field names, and
// an API change shows as a shape the builders don't have.
//
// Usage: node scripts/zmdlogs-shapes.ts [--check]   (--check: print what would change, write nothing; exit 1 on a change)
// Run it after a refresh that fetched a kind for the first time (a profile list, an export): the kinds the cache lacks
// keep their recorded paths.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existingFixture, isHoldout, rawDir } from "@efsim/logs";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SHAPES_FILE = join(ROOT, "tests", "helpers", "zmdlogs-shapes.json");

/** The response kinds and their cache folders under rawDir(). */
export const KINDS = { detail: "", export: "exports", profile: "profiles" } as const;
export type ShapeKind = keyof typeof KINDS;

export interface Shapes {
  readonly [kind: string]: { readonly from: number; readonly paths: readonly string[] };
}

/** Every leaf's key path of a JSON value: object keys joined by `.`, array positions as `[]` (no values). */
export function keyPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) return value.length ? [...new Set(value.flatMap((v) => keyPaths(v, `${prefix}[]`)))] : [`${prefix}[]`];
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return [prefix || "{}"];
    return entries.flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

/** The paths of an object a builder makes that a recorded shape doesn't have (none: it reads like the API). */
export function unknownPaths(value: unknown, recorded: readonly string[]): string[] {
  const known = new Set(recorded);
  return keyPaths(value).filter((p) => !known.has(p));
}

/** Whether a cached file may be read: a battle's only when it is a development log's, a profile list always. */
function readable(kind: ShapeKind, file: string): boolean {
  if (kind === "profile") return true;
  const id = file.replace(/\.json$/, "");
  return !isHoldout(id) && existingFixture(id) !== null;
}

function main(argv: string[]): number {
  const check = argv.includes("--check");
  const before: Shapes = existsSync(SHAPES_FILE) ? (JSON.parse(readFileSync(SHAPES_FILE, "utf8")) as Shapes) : {};
  const after: Record<string, { from: number; paths: string[] }> = {};
  for (const [kind, sub] of Object.entries(KINDS) as [ShapeKind, string][]) {
    const dir = join(rawDir(), sub);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && readable(kind, f)) : [];
    if (!files.length) {
      const kept = before[kind];
      if (kept) after[kind] = { from: kept.from, paths: [...kept.paths] };
      process.stdout.write(`zmdlogs-shapes: ${kind}: none cached${kept ? `; ${kept.paths.length} recorded path(s) kept` : ""}\n`);
      continue;
    }
    const paths = new Set<string>();
    for (const f of files) for (const p of keyPaths(JSON.parse(readFileSync(join(dir, f), "utf8")))) paths.add(p);
    after[kind] = { from: files.length, paths: [...paths].sort() };
    process.stdout.write(`zmdlogs-shapes: ${kind}: ${paths.size} key path(s) from ${files.length} cached response(s)\n`);
  }
  const text = JSON.stringify(after, null, 1) + "\n";
  const changed = !existsSync(SHAPES_FILE) || readFileSync(SHAPES_FILE, "utf8") !== text;
  if (check) {
    process.stdout.write(`zmdlogs-shapes: ${changed ? "the recorded shapes differ from the cache's" : "the recorded shapes are the cache's"}\n`);
    return changed ? 1 : 0;
  }
  if (changed) writeFileSync(SHAPES_FILE, text);
  process.stdout.write(`zmdlogs-shapes: ${changed ? "wrote" : "unchanged:"} ${SHAPES_FILE.slice(ROOT.length + 1)}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
