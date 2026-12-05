// scripts/identity.ts's job kinds on the measure worker (round 46, the round-44-structure report point 1: identity's
// hashed parts lived in scripts/measure-worker.ts, so a change to them was a change to every job kind's owner, blob and
// format): "identity" (a hash per part of a log's default replay record and its placement), "data" (each kept game
// version's compiled data) and "data-parts" (per section and per kit field). A change here decides
// JOB_FORMATS.identity, .data or .data-parts alone (scripts/measure-format.ts WORKER_FILES), never the entries'.
//
// Usage: a module (scripts/measure-worker.ts); no entry point.

import { sha, type JobContext } from "./context.ts";
import { placementOf } from "./placement.ts";

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/**
 * scripts/identity.ts (round 22, round 21's own report point 1): a move's identity check without the snapshots. Per
 * part of the default replay's record: the placement (placeHits' casts and each hit's cast, slot and frame), the casts
 * made, the tail cuts, the landings (frame, operator, skill, hit, ref, exact damage, target, its other targets'
 * records), the status record, the applied slow-downs, the hidden holds, what failed, and the log check's verdict per
 * logged hit (kind, class or reason, prediction) on the same replay. A part the commit's code lacks hashes as "absent".
 * Round 44 (the round-42-structure report point 2): a move that changed a landing's per-target record
 * (LandedHit.otherTargets) or a verdict read "the same" here.
 */
export function identityOf(ctx: JobContext, fx: any): Record<string, string> {
  const { logs, data, under } = ctx;
  // Under readings (identity.ts --assume, --kit-readings; round 32, round 31's own report point 1) both calls take them;
  // the default calls are as before, so the kept default answers stand.
  const p = under ? logs.placeHits(data, fx, under.assume) : logs.placeHits(data, fx);
  const lb = under ? logs.logBuffReplay(data, fx, p, under) : logs.logBuffReplay(data, fx, p);
  const { replay } = lb;
  const part = (f: () => unknown) => {
    try {
      const v = f();
      return v === undefined ? "absent" : sha(v);
    } catch (e) {
      return `threw ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`;
    }
  };
  return {
    placement: placementOf(ctx, fx).placement,
    made: part(() => (replay.made as any[] | undefined)?.map((m) => [m.cast?.operator, m.cast?.skillId, m.cast?.start, m.skillId ?? m.made ?? null, m.frame ?? null])),
    cuts: part(() => (replay.tailCuts as any[] | undefined)?.map((c) => [c.cast?.operator, c.cast?.skillId, c.cast?.start, c.frame])),
    hits: part(() => (replay.hits as any[]).map((h) => [h.frame, h.operator, h.skillId, h.hitId, h.ref ?? null, h.exact, h.target ?? null, h.otherTargets ?? null])),
    statuses: part(() => replay.reactions),
    stops: part(() => replay.appliedStops),
    holds: part(() => replay.hiddenHolds?.holds),
    failed: part(() => (replay.failed as any[] | undefined)?.map((f) => String(f.error))),
    // The log check on this replay (composeCheck's calls): each logged hit's verdict.
    check: part(() => (typeof logs.engineHits === "function" ? (logs.checkLog(data, fx, { replay: lb, engineHits: logs.engineHits(data, fx, lb, p), placement: p }) as any[]).map((v) => [fx.hits.indexOf(v.hit), v.kind, v.class ?? v.reason ?? null, v.predicted ?? null]) : undefined)),
  };
}

/** A value with every `note` key left out (a kit's notes: prose, which no run reads). */
function withoutNotes(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(withoutNotes);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).filter(([k]) => k !== "note").map(([k, v]) => [k, withoutNotes(v)]));
  return x;
}

/**
 * scripts/identity.ts' "data-parts" job (round 32, round 31's own report point 1: "compiled data and kits: DIFFER"
 * named no kit, nor whether only notes moved): per kept version, a hash per top-level section of the compiled data but
 * the kits, and per kit (`kits.operators.<id>`, `kits.equipment.<id>`) a hash per field, with and without its notes
 * (`<field> sans notes`), so a difference reads as a kit's fields, or its notes only.
 */
function dataPartsOf(d: any, prefix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) if (k !== "kits") out[`${prefix}${k}`] = sha(v);
  for (const [group, kits] of Object.entries((d.kits ?? {}) as Record<string, unknown>)) {
    if (!kits || typeof kits !== "object" || Array.isArray(kits)) {
      out[`${prefix}kits.${group}`] = sha(kits);
      continue;
    }
    for (const [id, kit] of Object.entries(kits as Record<string, Record<string, unknown>>)) {
      for (const [field, v] of Object.entries(kit)) {
        out[`${prefix}kits.${group}.${id}.${field}`] = sha(v);
        out[`${prefix}kits.${group}.${id}.${field} sans notes`] = sha(field === "note" ? null : withoutNotes(v));
      }
    }
  }
  return out;
}

/** The "data" job: each kept game version's compiled data (docs/design/data.md#game-versions), or the one data before the registry. */
export function dataIdentity(ctx: JobContext): Record<string, string> {
  const { dataPkg, data } = ctx;
  const versions: string[] | undefined = typeof dataPkg.keptVersions === "function" ? dataPkg.keptVersions() : undefined;
  return versions ? Object.fromEntries(versions.map((v) => [`game ${v}`, sha(dataPkg.loadGameData(v))])) : { data: sha(data) };
}

/** The "data-parts" job: dataPartsOf per kept version (keys prefixed `game <v>: `), or of the one data before the registry. */
export function dataPartsIdentity(ctx: JobContext): Record<string, string> {
  const { dataPkg, data } = ctx;
  const versions: string[] | undefined = typeof dataPkg.keptVersions === "function" ? dataPkg.keptVersions() : undefined;
  return versions ? Object.assign({}, ...versions.map((v) => dataPartsOf(dataPkg.loadGameData(v), `game ${v}: `))) : dataPartsOf(data, "");
}
/* eslint-enable @typescript-eslint/no-explicit-any */
