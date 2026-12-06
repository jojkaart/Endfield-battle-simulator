// The raw ZMDLogs battle details, cached on disk (git-ignored: node_modules/.cache/efsim/zmdlogs/, with the game-data
// cache), so mechanism questions a fixture can't answer (buffs without a damage zone, what started a hit's Stagger) are
// answered from disk: `efsim zmdlogs raw`. A detail holds player data: it stays in the cache, never in the repository
// or a report. Hold-out logs are refused.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cacheDir } from "@efsim/data";
import { fetchDetail, fetchExport, type LogFixture } from "./zmdlogs.ts";
import { readDevFixture, refreshFixture, RefreshMismatch, refuseHoldout, type RefreshResult } from "./logs.ts";

export function rawDir(): string {
  return join(cacheDir(), "zmdlogs");
}

function rawPath(battleId: string): string {
  if (!/^btl_[a-z0-9_]+$/.test(battleId)) throw new Error(`not a battle ID: ${battleId}`);
  return join(rawDir(), `${battleId}.json`);
}

/** Keeps a downloaded detail in the cache (importBattle, refreshFixture). A hold-out's is refused. */
export function cacheRawDetail(battleId: string, detail: unknown): void {
  refuseHoldout(battleId.replace(/^btl_upload_/, ""));
  mkdirSync(rawDir(), { recursive: true });
  writeFileSync(rawPath(battleId), JSON.stringify(detail));
}

/** The battle id an argument names: a battle id, or a fixture id / log id (for a fixture file, its provenance's). */
export function battleIdOf(arg: string): string {
  if (arg.startsWith("btl_")) return arg;
  return `btl_upload_${arg.replace(/^zmdlogs-/, "")}`;
}

/** A battle's cached detail, or null (no fetch). Refuses a hold-out. */
export function cachedRawDetail(battleId: string): unknown {
  refuseHoldout(battleId.replace(/^btl_upload_/, ""));
  const file = rawPath(battleId);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as unknown) : null;
}

/** A battle's detail from the cache, else fetched once (one request to zmdlogs.com) and cached. Refuses a hold-out. */
export async function rawDetail(battleId: string, fetch: (id: string) => Promise<unknown> = fetchDetail): Promise<{ detail: unknown; fetched: boolean }> {
  refuseHoldout(battleId.replace(/^btl_upload_/, ""));
  const file = rawPath(battleId);
  if (existsSync(file)) return { detail: JSON.parse(readFileSync(file, "utf8")) as unknown, fetched: false };
  const detail = await fetch(battleId);
  cacheRawDetail(battleId, detail);
  return { detail, fetched: true };
}

/**
 * The battles' exports (the 64 KB loadout, /api/v1/battles/<id>/export) in the same cache, a folder of their own
 * (round 27, the 1.7 log refresh report points 3 and 5): `zmdlogs screen --export` reads and fills it, `zmdlogs
 * import` reads it before fetching, so an export is downloaded once per refresh. Each file is a screened loadout
 * (exportsCached counts them against the round's budget). A hold-out's is refused.
 */
export function exportPath(battleId: string): string {
  if (!/^btl_[a-z0-9_]+$/.test(battleId)) throw new Error(`not a battle ID: ${battleId}`);
  return join(rawDir(), "exports", `${battleId}.json`);
}

/** Keeps a downloaded export in the cache. A hold-out's is refused. */
export function cacheRawExport(battleId: string, exported: unknown): void {
  refuseHoldout(battleId.replace(/^btl_upload_/, ""));
  mkdirSync(join(rawDir(), "exports"), { recursive: true });
  writeFileSync(exportPath(battleId), JSON.stringify(exported));
}

/** A battle's cached export, or null (no fetch). Refuses a hold-out. */
export function cachedRawExport(battleId: string): unknown {
  refuseHoldout(battleId.replace(/^btl_upload_/, ""));
  const file = exportPath(battleId);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as unknown) : null;
}

/** A battle's export from the cache, else fetched once and cached. Refuses a hold-out. */
export async function rawExport(battleId: string, fetch: (id: string) => Promise<unknown> = fetchExport): Promise<{ exported: unknown; fetched: boolean }> {
  const cached = cachedRawExport(battleId);
  if (cached !== null) return { exported: cached, fetched: false };
  const exported = await fetch(battleId);
  cacheRawExport(battleId, exported);
  return { exported, fetched: true };
}

/** How many exports the cache holds since `since` (ms since the epoch; 0: all): the screened loadouts of a refresh. */
export function exportsCached(since = 0): number {
  const dir = join(rawDir(), "exports");
  if (!existsSync(dir)) return 0;
  return readdirSync(dir).filter((f) => /^btl_[a-z0-9_]+\.json$/.test(f) && statSync(join(dir, f)).mtimeMs >= since).length;
}

/** An operator's cached profile list (`zmdlogs candidates`), its path in the cache. */
export function profilePath(operator: string): string {
  if (!/^chr_[a-z0-9_]+$/.test(operator)) throw new Error(`not an operator ID: ${operator}`);
  return join(rawDir(), "profiles", `${operator}.json`);
}

/** An operator's cached profile list, or null. */
export function cachedProfile(operator: string): unknown {
  const file = profilePath(operator);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as unknown) : null;
}

/** Keeps an operator's downloaded profile list in the cache. */
export function cacheProfile(operator: string, profile: unknown): void {
  mkdirSync(join(rawDir(), "profiles"), { recursive: true });
  writeFileSync(profilePath(operator), JSON.stringify(profile));
}

/** The operators whose profile list the cache holds, and when the oldest was fetched (ms since the epoch, or null). */
export function cachedProfiles(): { readonly operators: readonly string[]; readonly oldest: number | null } {
  const dir = join(rawDir(), "profiles");
  if (!existsSync(dir)) return { operators: [], oldest: null };
  const files = readdirSync(dir).filter((f) => /^chr_[a-z0-9_]+\.json$/.test(f));
  const times = files.map((f) => statSync(join(dir, f)).mtimeMs);
  return { operators: files.map((f) => f.replace(/\.json$/, "")).sort(), oldest: times.length ? Math.min(...times) : null };
}

/**
 * `efsim zmdlogs refresh`: refreshes a development fixture (refreshFixture) from `detailFile` (then cached), else
 * from the cached detail, else fetched once (rawDetail) and cached. Refuses a hold-out.
 */
export async function refreshFromDetail(file: string, opts: { readonly detailFile?: string; readonly fetch?: (id: string) => Promise<unknown> } = {}): Promise<RefreshResult & { readonly fetched: boolean }> {
  // A development fixture (readDevFixture refuses a hold-out): a refusal names what differs, values included.
  const battleId = readDevFixture(file).provenance.battleId;
  const withValues = <T>(f: () => T): T => {
    try {
      return f();
    } catch (e) {
      if (e instanceof RefreshMismatch && e.values.length) throw new RefreshMismatch(`${e.message}\n${e.values.map((v) => `  ${v}`).join("\n")}`, e.values);
      throw e;
    }
  };
  if (opts.detailFile !== undefined) {
    const detail: unknown = JSON.parse(readFileSync(opts.detailFile, "utf8"));
    return { ...withValues(() => refreshFixture(file, detail, (d) => cacheRawDetail(battleId, d))), fetched: false };
  }
  const { detail, fetched } = await rawDetail(battleId, opts.fetch);
  return { ...withValues(() => refreshFixture(file, detail)), fetched };
}

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : v === null || v === undefined ? "-" : JSON.stringify(v));

/**
 * A detail's timeline as lines: buff lanes (key, target, source, start–end ms, how many effects, and whether the log
 * values them) and other events (time, lane, key, source → target, value, the Stagger's credited skill), filtered by
 * regular expressions on the key. No battle metadata (it names players).
 */
/**
 * A raw detail's lanes in a few lines (`zmdlogs raw <fixture> --lanes`; round 32, the round-33-stages report point 1:
 * "does the log record the boss's actions?" took three jq calls over the cache's file): per lane type its count, its
 * sources and its targets with their counts, most first; with the fixture (round 54), its buff lanes against the
 * listing (buffLanesAgainstListing).
 */
export function rawLaneSummary(detail: unknown, fx?: Pick<LogFixture, "hits">): string {
  const events = ((detail as { timelineEvents?: unknown[] }).timelineEvents ?? []) as Json[];
  const by = new Map<string, { n: number; sources: Map<string, number>; targets: Map<string, number> }>();
  const add = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const e of events) {
    const type = str(e["laneType"]);
    const x = by.get(type) ?? { n: 0, sources: new Map<string, number>(), targets: new Map<string, number>() };
    x.n++;
    add(x.sources, str(e["sourceCharacterKey"] ?? "-"));
    add(x.targets, str(e["targetEnemyKey"] ?? e["targetCharacterKey"] ?? "-"));
    by.set(type, x);
  }
  const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${k} ${n}`).join(", ");
  const lines = [...by].sort((a, b) => b[1].n - a[1].n).map(([type, x]) => `${type}: ${x.n}; from ${top(x.sources)}; on ${top(x.targets)}`);
  if (!fx) return lines.join("\n");
  const b = buffLanesAgainstListing(detail, fx);
  return [
    ...lines,
    `buff lane keys ${b.lanes}, ${b.both} of them listed on a hit; a lane no hit lists: ${b.laneOnly.join(", ") || "none"}; listed with no lane: ${b.listedOnly.join(", ") || "none"} (a buff neither lists nor has a lane: the export never records it)`,
  ].join("\n");
}

/**
 * A detail's buff lane keys (the `::packet/…` instance suffix cut) against the buffs a fixture's hits list (effects,
 * boundary effects, unquantified), round 54, the round-52-views-records report point 3: "does the export record this
 * buff at all?" where the fixture lists none. Over the 84 development logs cached then, the lanes were the listing but
 * for 28 lane keys in 6 buffs (buff_common_affixes_combo_trigger in 21 logs), and one buff listed with no lane: the
 * listing answers it offline, this the rest for a cached log.
 */
export function buffLanesAgainstListing(detail: unknown, fx: Pick<LogFixture, "hits">): { readonly lanes: number; readonly both: number; readonly laneOnly: readonly string[]; readonly listedOnly: readonly string[] } {
  const events = ((detail as { timelineEvents?: unknown[] } | null)?.timelineEvents ?? []) as Json[];
  const lanes = new Set(events.filter((e) => e["laneType"] === "buff" && typeof e["eventKey"] === "string").map((e) => (e["eventKey"] as string).replace(/::.*$/, "")));
  const listed = new Set(fx.hits.flatMap((h) => [...h.effects, ...h.boundaryEffects, ...h.unquantified].map((e) => e.buff)));
  return { lanes: lanes.size, both: [...lanes].filter((x) => listed.has(x)).length, laneOnly: [...lanes].filter((x) => !listed.has(x)).sort(), listedOnly: [...listed].filter((x) => !lanes.has(x)).sort() };
}

export function formatRaw(detail: unknown, opts: { readonly buffs?: string; readonly events?: string; readonly fromMs?: number; readonly toMs?: number } = {}): string {
  const events = ((detail as { timelineEvents?: unknown[] }).timelineEvents ?? []) as Json[];
  const buffRe = opts.buffs !== undefined ? new RegExp(opts.buffs) : undefined;
  const eventRe = opts.events !== undefined ? new RegExp(opts.events) : undefined;
  const showBuffs = buffRe !== undefined || eventRe === undefined;
  const showEvents = eventRe !== undefined || buffRe === undefined;
  // A time window (round 48, the round-47-stage-resources report point 1: what the log records inside an away stretch
  // took a scratch parser of this view's text): an event inside it; a lane overlapping it, marked where it spans an edge.
  const [lo, hi] = [opts.fromMs ?? -Infinity, opts.toMs ?? Infinity];
  const lines: string[] = [];
  for (const e of events) {
    const key = str(e["eventKey"]);
    if (e["laneType"] === "buff") {
      if (!showBuffs || (buffRe && !buffRe.test(key))) continue;
      const [start, end] = [Number(e["actualStartMsFromStart"]), Number(e["actualEndMsFromStart"])];
      if (start > hi || (Number.isFinite(end) ? end : start) < lo) continue;
      const spans = [...(start < lo ? ["from before the window"] : []), ...(end > hi ? ["on past it"] : [])];
      const effects = Array.isArray(e["effects"]) ? e["effects"].length : 0;
      const dynamic = Array.isArray(e["dynamicEffects"]) ? e["dynamicEffects"].length : 0;
      lines.push(`buff  ${str(e["actualStartMsFromStart"])}–${str(e["actualEndMsFromStart"])} ms  ${key}  on ${str(e["targetEnemyKey"] ?? e["targetCharacterKey"])}  from ${str(e["sourceCharacterKey"])}  effects ${effects}${dynamic ? `, unvalued ${dynamic}` : ""}${spans.length ? `  [${spans.join(", ")}]` : ""}`);
    } else {
      if (!showEvents || (eventRe && !eventRe.test(key))) continue;
      const ts = Number(e["tsMsFromStart"]);
      if (ts < lo || ts > hi) continue;
      const poise = e["poiseDamage"] as Json | null | undefined;
      lines.push(`${str(e["laneType"])}  ${str(e["tsMsFromStart"])} ms  ${key}  ${str(e["sourceCharacterKey"])} → ${str(e["targetCharacterKey"])}  value ${str(e["value"])}${poise ? `  Stagger ${str(poise["value"])} from ${str(poise["orig_source"])}` : ""}`);
    }
  }
  return lines.join("\n");
}
