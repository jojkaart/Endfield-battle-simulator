// Sets or deletes a development fixture's hand-written top-level fields from a JSON spec, through rewriteFixture
// (schema-validated, written only where the text changes) (round 34, the round-36-refresh report point 2: every refresh
// and build round wrote a scratch script around rewriteFixture for six fixtures' buildOverrides and their long `why`
// texts, or edited large JSON by hand).
//
// Usage:
//   node scripts/fixture-fields.ts <spec.json> [--only <field,…>] [--allow <field,…>] [--append] [--dry-run]
//
// The spec: `{ "<fixture id: 4 or more hex characters, or zmdlogs-…>": { "<field>": <value> | null, … }, … }`; a value
// replaces the field, null deletes it; with --append an array value is appended to the field's array instead (one
// more buildOverrides entry, the existing ones kept). The fields it writes by default are the hand-written ones
// (HAND_FIELDS: buildOverrides, openOffsets, pauses, severalTargets, stageFactors); --only narrows them (a brief's
// list of allowed fields), --allow adds a data field (description, stage, …) that a brief names; the log's own data
// (hits, team, casts, absent, enemy, provenance, id) is refused unless --allow names it. Every fixture is a
// development log's (logFixtureFiles): an id that names none, or more than one, is refused, and a hold-out is never
// read. Prints, per fixture, the fields set, appended or deleted and whether its file changed; --dry-run writes nothing.

import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { logFixtureFiles, rewriteFixture, type LogFixture } from "@efsim/logs";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The top-level fields a person writes into a fixture after its import (the rest is the log's own data). */
export const HAND_FIELDS = ["buildOverrides", "openOffsets", "pauses", "severalTargets", "stageFactors"] as const;

/** One fixture's edit as the spec gives it: field → value (null: delete). */
export type FieldEdits = Readonly<Record<string, unknown>>;

/** What one fixture's edit did, field by field. */
export interface FieldsOutcome {
  readonly file: string;
  readonly set: readonly string[];
  readonly appended: readonly string[];
  readonly deleted: readonly string[];
  readonly changed: boolean;
}

/** The development fixture file an id names (a 4+ hex prefix of its battle id, or the fixture's id); throws on none or several. */
export function fixtureFileOf(id: string, files: readonly string[]): string {
  const bare = id.replace(/^zmdlogs-/, "").replace(/\.json$/, "");
  if (!/^[0-9a-f]{4,}$/.test(bare)) throw new Error(`${id}: a fixture id is 4 or more hex characters of its battle id (or zmdlogs-<id>)`);
  const hits = files.filter((f) => basename(f, ".json").startsWith(`zmdlogs-${bare}`));
  if (hits.length !== 1) throw new Error(`${id}: ${hits.length ? `${hits.length} development fixtures start so (${hits.map((f) => basename(f)).join(", ")})` : "no development fixture starts so (efsim zmdlogs list)"}`);
  return hits[0] as string;
}

/** The fields an edit may write: HAND_FIELDS (narrowed by `only`) and the `allow` ones. */
export function allowedFields(only: readonly string[] | undefined, allow: readonly string[]): Set<string> {
  const base = only?.length ? only : [...HAND_FIELDS];
  for (const f of only ?? []) if (!(HAND_FIELDS as readonly string[]).includes(f) && !allow.includes(f)) throw new Error(`--only ${f}: not a hand-written field (${HAND_FIELDS.join(", ")}); a data field needs --allow ${f}`);
  return new Set([...base, ...allow]);
}

/** A fixture with the edits applied (`append`: an array value appended to the field's array). Throws on a field not allowed. */
export function applyFields(fx: LogFixture, edits: FieldEdits, allowed: ReadonlySet<string>, append = false): { readonly fx: LogFixture; readonly set: string[]; readonly appended: string[]; readonly deleted: string[] } {
  let out: Record<string, unknown> = { ...fx };
  const set: string[] = [];
  const appended: string[] = [];
  const deleted: string[] = [];
  for (const [field, value] of Object.entries(edits)) {
    if (!allowed.has(field)) throw new Error(`${fx.id}: ${field} isn't a field this run may write (${[...allowed].join(", ")}; --allow ${field} for a data field a brief names)`);
    if (value === null) {
      if (field in out) deleted.push(field);
      out = Object.fromEntries(Object.entries(out).filter(([k]) => k !== field));
    } else if (append && Array.isArray(value)) {
      const had = out[field];
      if (had !== undefined && !Array.isArray(had)) throw new Error(`${fx.id}: --append ${field}: the fixture's ${field} isn't an array`);
      out[field] = [...((had as unknown[] | undefined) ?? []), ...value];
      appended.push(field);
    } else {
      out[field] = value;
      set.push(field);
    }
  }
  return { fx: out as unknown as LogFixture, set, appended, deleted };
}

/** Applies a spec to the development fixtures (rewriteFixture: validated, written where the text changes; none with `dryRun`). */
export function writeFields(spec: Readonly<Record<string, FieldEdits>>, opts: { readonly only?: readonly string[]; readonly allow?: readonly string[]; readonly append?: boolean; readonly dryRun?: boolean; readonly root?: string } = {}): FieldsOutcome[] {
  const allowed = allowedFields(opts.only, opts.allow ?? []);
  const files = logFixtureFiles(opts.root);
  // Every id resolved and every field checked before anything is written.
  const plan = Object.entries(spec).map(([id, edits]) => {
    if (typeof edits !== "object" || edits === null || Array.isArray(edits)) throw new Error(`${id}: its entry is an object of fields`);
    return { file: fixtureFileOf(id, files), edits };
  });
  return plan.map(({ file, edits }) => {
    let r: ReturnType<typeof applyFields> | undefined;
    const edit = (fx: LogFixture) => (r = applyFields(fx, edits, allowed, opts.append)).fx;
    const changed = opts.dryRun ? rewriteDry(file, edit) : rewriteFixture(file, edit);
    const done = r as unknown as ReturnType<typeof applyFields>;
    return { file, set: done.set, appended: done.appended, deleted: done.deleted, changed };
  });
}

/** rewriteFixture on a copy of the file (validated the same way), the file itself untouched: whether its text would change. */
function rewriteDry(file: string, edit: (fx: LogFixture) => LogFixture): boolean {
  const dir = mkdtempSync(join(tmpdir(), "fixture-fields-"));
  try {
    const copy = join(dir, basename(file));
    copyFileSync(file, copy);
    return rewriteFixture(copy, edit);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main(argv: readonly string[]): number {
  const specFile = argv.find((a, i) => !a.startsWith("--") && !["--only", "--allow"].includes(argv[i - 1] ?? ""));
  if (!specFile) throw new Error("usage: node scripts/fixture-fields.ts <spec.json> [--only <field,…>] [--allow <field,…>] [--append] [--dry-run]");
  const list = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? (argv[i + 1] ?? "").split(",").map((x) => x.trim()).filter(Boolean) : undefined;
  };
  const spec = JSON.parse(readFileSync(resolve(specFile), "utf8")) as Record<string, FieldEdits>;
  const only = list("--only");
  const outcomes = writeFields(spec, { ...(only ? { only } : {}), allow: list("--allow") ?? [], append: argv.includes("--append"), dryRun: argv.includes("--dry-run") });
  for (const o of outcomes) {
    const parts = [...(o.set.length ? [`set ${o.set.join(", ")}`] : []), ...(o.appended.length ? [`appended to ${o.appended.join(", ")}`] : []), ...(o.deleted.length ? [`deleted ${o.deleted.join(", ")}`] : [])];
    process.stdout.write(`${relative(ROOT, o.file)}: ${parts.join("; ") || "nothing"}: ${o.changed ? (argv.includes("--dry-run") ? "would change (--dry-run: not written)" : "written") : "unchanged"}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`fixture-fields: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
