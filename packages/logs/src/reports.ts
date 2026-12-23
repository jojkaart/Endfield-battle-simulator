// What the `efsim zmdlogs` commands compute and print, so the CLI's command (packages/cli/src/commands/zmdlogs.ts) only
// checks its arguments and calls these: the log check's report, the per-hit export, the buff timing report over a
// selection of logs, the scale reports, and the diagnosis views (views.ts: casts, replay, stagger, differences, groups).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { effectiveKit, FPS, type GameData } from "@efsim/engine";
import { fixtureTiming, formatTimingReport } from "./bufftiming.ts";
import { exportHits, exportHitsParallel, filterRecords, formatRecord, keptKitWindows, layerCastLines, layerLines, layerRows, layerSourceLines, layerTraceWords, recordChanges, targetDisagreements, withKitLayers, zoneDifference, type HitRecord, type KitWindowsRecord } from "./hitexport.ts";
import type { BuffReplay } from "./buffreplay.ts";
import { checkLog, engineHits, engineReport, findScales, formatLogCheck, formatSimulatedLog, impliedScales, logBuffReplay, offsetExplanations, simulateLog } from "./logcheck.ts";
import { allVersionsCacheKey, mainCheckoutOf, operatorId, REPO_ROOT, WORKER_RESOURCE_LIMITS } from "@efsim/data";
import { fixtureData } from "./fixturedata.ts";
import { isMultiTarget, listLogs, LOG_DIRS, logFixtureFiles, readLogFixture, readLogSplit, resolveFixture, resolveFixtures, shortId } from "./logs.ts";
import { castsView, differencesReport, groupsReport, replayView, staggerRuns, staggerSummary, staggerView, totalsAllView, totalsKindsView, type CastsFilter, type ReplayViewFilter, type TotalsGroup } from "./views.ts";
import { stageFight, type TotalsShares } from "./enginecheck.ts";
import { oneSidedByEvent, oneSidedByEventLines, type EventClass, type MatchedPart, type OneSided } from "./onesided.ts";
import { shortSkill } from "./labels.ts";
import { snapshotEntry } from "./snapshotentry.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { BUILD_PAIR_TOLERANCE, buildChanges, fitBuild, weaponLevelsAllowed, type BuildCandidate } from "./buildfit.ts";
import { factorBoundLines, factorBounds, factorStretches, factorStretchLines, isOffsetCandidate, offsetHitsOfRecords, offsetsView, screenOffsets } from "./buildoffsets.ts";
import { loggedAsLines, loggedAsPairs } from "./loggedas.ts";
import { assumedView } from "./assumedview.ts";
import { hitOfRecord, listedEntryWords, sameListingLines } from "./listingview.ts";
import { breakHitLines, breakHits, type BreakHit } from "./breakhits.ts";
import { boundaryRows, boundaryView } from "./boundaryview.ts";
import { hitRuns, runClasses, runsView } from "./runsview.ts";
import { accountLines } from "./account.ts";
import { checkAccount } from "./accountfill.ts";

/**
 * The logs the buff timing report reads: those named (paths, or ids under fixtures/pending/), else every development
 * log of the split (fixtures/holdout/holdout.json). Hold-out logs are never read (only counted as skipped): they're
 * measured, never debugged (docs/accuracy-plan.md, "Choosing logs").
 */
export function timingFixtures(named: readonly string[], root: string = REPO_ROOT): { files: string[]; skipped: number } {
  const split = readLogSplit(root);
  const holdout = split.holdout;
  const idOf = (f: string) => basename(f).replace(/\.json$/, "");
  if (named.length) return { files: named.map((f) => resolveFixture(f, root)), skipped: 0 };
  const wanted = split.development;
  const files = wanted.filter((f) => !holdout.has(idOf(f))).map((f) => join(root, "fixtures/pending", `${f.startsWith("zmdlogs-") ? f : `zmdlogs-${f}`}.json`));
  return { files, skipped: wanted.length - files.length };
}

/** `efsim zmdlogs timing`: the buff timing report over the named logs (or every development log). */
export function timingReport(data: () => GameData, named: readonly string[], opts: { readonly assumed: boolean; readonly singles: boolean; readonly verbose: boolean; readonly top?: number; readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void }): string {
  const start = performance.now();
  const sel = timingFixtures(named);
  const reports = sel.files.map((f) => {
    opts.progress?.(`timing ${basename(f)}`);
    return fixtureTiming(data(), readLogFixture(f), { assumed: opts.assumed, pairs: !opts.singles, ...(opts.assume ? { assume: opts.assume } : {}) });
  });
  return formatTimingReport(data(), reports, { verbose: opts.verbose, skipped: sel.skipped, seconds: (performance.now() - start) / 1000, ...(opts.top !== undefined ? { top: opts.top } : {}) });
}

/** `efsim zmdlogs check`: the log check's report (the engine's replay, or the log's buff listing, or a simulation). */
export function checkReport(data: GameData, fx: LogFixture, opts: { readonly logBuffs: boolean; readonly simulate: boolean; readonly account?: boolean; readonly assume?: Readonly<Record<string, string>> }): string {
  data = fixtureData(data, fx);
  const under = opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {};
  const replay = opts.logBuffs && !opts.simulate ? null : logBuffReplay(data, fx, undefined, under);
  // A stopped replay the report's own line names, with what the data lacks of the enemy.
  const account = replay && checkAccount(data, shortId(fx.id), fx, replay.replay, replay.placement);
  const { stopped, ...rest } = account ?? {};
  const notes = account ? accountLines(data, opts.simulate && stopped ? account : (rest as typeof account), { full: opts.account ?? false }) : ["The logged casts weren't replayed (--log-buffs): no account of what of the log a replay rejects."];
  if (opts.simulate && replay) return formatSimulatedLog(data, fx, simulateLog(data, fx, undefined, replay), notes);
  const byHit = replay ? engineHits(data, fx, replay) : undefined;
  const verdicts = checkLog(data, fx, replay ? { replay, ...(byHit ? { engineHits: byHit } : {}) } : { buffs: "log" });
  return formatLogCheck(data, fx, verdicts, replay ?? undefined, replay && byHit ? engineReport(data, fx, replay, byHit, verdicts) : undefined, notes);
}

/** Which logs a records command reads: the named (paths or ids), those in a --fixtures-from file, or with `all` every verified and pending development log. */
export interface LogSelection {
  readonly named: readonly string[];
  readonly fixturesFrom?: string;
  readonly all?: boolean;
}

/** The files of a selection (never a hold-out); throws when it names none and `all` isn't set (the whole set takes many minutes the first time). */
export function selectedFiles(sel: LogSelection, command: string): string[] {
  const named = resolveFixtures(sel.named, sel.fixturesFrom);
  if (named.length && sel.all) throw new Error(`zmdlogs ${command}: fixtures or --all, not both`);
  if (named.length) return named;
  if (!sel.all) throw new Error(`zmdlogs ${command}: name fixtures (paths or ids such as 0c14; --fixtures-from <file>), or --all for every verified and pending development log (the first run checks each log: minutes per log on one worker; later runs read scratch/hits-cache/)`);
  return logFixtureFiles(REPO_ROOT, [LOG_DIRS.verified, LOG_DIRS.pending]);
}

/** The records' filter of the records commands: reaction kind, operators, the logged event key, a window of log time (ms). */
export interface RecordFilter {
  readonly kind?: string;
  readonly operators?: readonly string[];
  readonly event?: RegExp;
  readonly from?: number;
  readonly to?: number;
}

/**
 * `efsim zmdlogs hits`: the per-hit records of the selected logs (never a hold-out); on worker threads when `workers`
 * (--workers, default 1) > 1 (each loads the game data itself, so `data` isn't called); from the per-fixture cache when
 * the code and the fixture are unchanged (hitsCacheKey). `reading` "log": the text lines also give the log's reading.
 * `sameListing` (ms, one fixture): the hit there and its nearest neighbours with the same listing (listingview.ts);
 * `listed`: only the hits listing a matching buff (effects or boundary), each text line with those entries' sources,
 * sinces and values (round 16, arcane-will report point 1).
 */
export async function hitsReport(data: () => GameData, sel: LogSelection, opts: RecordFilter & { readonly workers: string | undefined; readonly json: boolean; readonly reading?: "primary" | "log"; readonly zones?: boolean; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly against?: Readonly<Record<string, string>>; readonly sameListing?: number; readonly againstHit?: number; readonly listed?: RegExp; readonly layers?: string; readonly byCast?: boolean; readonly sources?: boolean; readonly keptKitWindows?: (files: readonly string[]) => ReadonlyMap<string, readonly KitWindowsRecord[]>; readonly targets?: boolean; readonly atBreaks?: number; readonly progress: (line: string) => void }): Promise<string> {
  // Another reading than the defaults: not from the cache (keyed by code and fixture only), nor into it.
  const assume = opts.assume ?? {};
  const under = Object.keys(assume).length > 0;
  const selected = withOperatorsOnly(selectedFiles(sel, "hits"), opts.operators, opts.progress);
  // --layers reads only the fights whose team has the kit buff's owner (round 33, the round-34-several-targets report
  // point 2: `--all --layers` read every development log, 12 min, where 45 had the owner).
  const owner = opts.layers?.split(":", 2)[0];
  const files = owner ? selected.filter((f) => readLogFixture(f).team.some((b) => b.operator === owner)) : selected;
  if (owner && files.length < selected.length) opts.progress(`zmdlogs hits --layers: ${selected.length - files.length} of ${selected.length} fight(s) without ${owner} not read`);
  if (opts.sameListing !== undefined) {
    const [file] = files;
    if (files.length !== 1 || file === undefined) throw new Error("zmdlogs hits --same-listing <s> takes one fixture (--operator, --event, --kind pick the hit at that moment)");
    // Every hit of the fight is a neighbour: the filter picks the hit at the moment only.
    const all = await collectRecords(data, files, opts.workers, {}, opts.progress, (opts.cache ?? true) && !under, assume);
    const pick = (r: HitRecord) => filterRecords([r], { ...(opts.kind !== undefined ? { kind: opts.kind } : {}), ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.event ? { event: opts.event } : {}) }).length > 0;
    return sameListingLines(all, readLogFixture(file), opts.sameListing, pick).join("\n");
  }
  if (opts.againstHit !== undefined) {
    const [file] = files;
    if (files.length !== 1 || file === undefined) throw new Error("zmdlogs hits --against-hit <s> takes one fixture (--operator, --event pick the reference hit at that moment and the hits shown)");
    const all = await collectRecords(data, files, opts.workers, {}, opts.progress, (opts.cache ?? true) && !under, assume);
    const shown = filterRecords(all, opts);
    const at = all.filter((r) => Math.abs(r.t - (opts.againstHit as number)) <= 1);
    const picked = at.length > 1 ? at.filter((r) => filterRecords([r], { ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.event ? { event: opts.event } : {}) }).length) : at;
    if (picked.length !== 1) throw new Error(`zmdlogs hits --against-hit: ${picked.length ? `${picked.length} hits` : "no hit"} at ${(opts.againstHit / 1000).toFixed(3)} s${picked.length ? ` (${picked.map((r) => `${r.operator} ${r.event}`).join(", ")}): --operator / --event pick one` : ""}`);
    const ref = picked[0] as HitRecord;
    return [`${basename(file)}: each hit's zones, crit and modifiers as their difference from the hit at ${(ref.t / 1000).toFixed(3)} s (${ref.operator} ${ref.event}, ${ref.class}, logged ${ref.value}): this hit's vs the reference's`, ...shown.map((r) => `${formatRecord(r, false, opts.reading)}  vs ${(ref.t / 1000).toFixed(2)}: ${r === ref ? "(the reference)" : zoneDifference(r, ref)}`)].join("\n");
  }
  const records = await collectRecords(data, files, opts.workers, opts, opts.progress, (opts.cache ?? true) && !under, assume);
  // --against: the hits another reading (on top of --assume) changes, paired with these (recordChanges).
  if (opts.against && Object.keys(opts.against).length) {
    const other = await collectRecords(data, files, opts.workers, opts, opts.progress, false, { ...assume, ...opts.against });
    return recordChanges(records, other).join("\n");
  }
  // --at-breaks: the hits at each logged break's ms and after it (breakhits.ts; round 32, the round-33-stages report point 2).
  if (opts.atBreaks !== undefined) {
    const rows: (BreakHit & { readonly short: string })[] = [];
    const skipped: string[] = [];
    for (const file of files) {
      const fx = readLogFixture(file);
      const short = shortId(basename(file, ".json"));
      if (fx.severalTargets) {
        skipped.push(short);
        continue;
      }
      const mine = filterRecords(records, opts).filter((r) => r.fixture === file || basename(r.fixture) === basename(file));
      rows.push(...breakHits(fx, mine, opts.atBreaks).map((b) => ({ ...b, short })));
    }
    return breakHitLines(rows, opts.atBreaks, skipped).join("\n");
  }
  // --layers: a kit buff's layers, the log's against the replay's and the value's (hitexport.ts layerRows).
  if (opts.layers) {
    // The kit buff's game buff (KitBuff.gameBuff) from the first selected fight whose team has its owner.
    const [owner, id] = opts.layers.split(":", 2) as [string, string];
    const builds = files.map((f) => readLogFixture(f).team.find((b) => b.operator === owner)).filter((b) => b !== undefined);
    const def = builds.length ? effectiveKit(data(), builds[0] as (typeof builds)[number])?.buffs.find((d) => d.id === id) : undefined;
    if (!def) throw new Error(`zmdlogs hits --layers ${opts.layers}: no kit buff ${id} of ${owner} in the selected fights' teams (owner:id, efsim kit <operator>)`);
    const gameBuff = def.gameBuff ?? null;
    const read = layerRows(filterRecords(records, opts), opts.layers, gameBuff);
    // The kit's own count where the check read the listing (the round-61-liino report point 2): one replay per fight
    // with such a row, its instances of the kit buff at each hit's landing (hitexport.ts withKitLayers).
    const listingFights = new Set(read.filter((x) => x.replay === 0 && x.listing > 0).map((x) => x.record.fixture));
    const cap = typeof def.maxStacks === "number" ? def.maxStacks : Infinity;
    const windows = new Map<string, readonly { start: number; end: number }[]>();
    // --sources: every fight with a row is replayed (each instance's applier), its replay kept for the cast lines.
    const replays = new Map<string, BuffReplay>();
    const rowFights = new Set(read.map((x) => basename(x.record.fixture)));
    const isListing = (file: string) => [...listingFights].some((f) => basename(f) === basename(file));
    // The kit's own count from measure's kept kitWindows records where it has them (the CLI reads them: this module
    // never reads the answer cache; the round-62-views-kit-checks report point 4), a replay for the rest.
    const kept = opts.keptKitWindows && !opts.sources ? opts.keptKitWindows(files.filter(isListing)) : new Map<string, readonly KitWindowsRecord[]>();
    for (const file of files) {
      const listing = isListing(file);
      const records = kept.get(file);
      if (listing && records) {
        for (const b of readLogFixture(file).team) windows.set(`${basename(file)}\u0000${b.operator}`, keptKitWindows(records, opts.layers, b.operator));
        continue;
      }
      if (!listing && !(opts.sources && rowFights.has(basename(file)))) continue;
      opts.progress(`zmdlogs hits --layers: ${opts.sources ? "each instance's applier" : "the kit's own count"} in ${basename(file)} (a replay)`);
      const fx = readLogFixture(file);
      // --sources traces the kit buff (BuffReplay.traces: the step that applied and ended each instance).
      const { replay } = opts.sources ? logBuffReplay(data(), fx, undefined, { ...(Object.keys(assume).length ? { assume } : {}), trace: [opts.layers] }) : logBuffReplay(data(), fx, { assume });
      if (opts.sources) replays.set(basename(file), replay);
      if (listing) for (const b of fx.team) windows.set(`${basename(file)}\u0000${b.operator}`, replay.kitWindows(opts.layers, b.operator));
    }
    const rows = withKitLayers(read, (r) => {
      const ws = windows.get(`${basename(r.fixture)}\u0000${r.operator}`);
      if (!ws) return undefined;
      const ms = r.landing ? (r.landing.frame * 1000) / FPS : r.t;
      return Math.min(cap, ws.filter((w) => w.start <= ms && ms < w.end).length);
    });
    const kitBuff = opts.layers;
    const castsOf = new Map<BuffReplay, readonly { readonly frame: number }[]>();
    const sources = opts.sources
      ? (first: HitRecord, previous: HitRecord | undefined): readonly string[] => {
          const replay = replays.get(basename(first.fixture));
          if (!replay) return ["    (no replay of this fight)"];
          const ms = (f: number) => (f * 1000) / FPS;
          const landAt = (r: HitRecord) => (r.landing ? ms(r.landing.frame) : r.t);
          // The consuming cast's press: the replay's cast (TimelineState.casts) its first hit's landing belongs to.
          const casts = castsOf.get(replay) ?? replay.stateAt(Math.max(0, ...replay.hits.map((h) => h.frame)))?.casts ?? [];
          castsOf.set(replay, casts);
          const castAt = (r: HitRecord) => {
            const c = r.landing?.cast !== undefined ? casts[r.landing.cast] : undefined;
            return c ? ms(c.frame) : landAt(r);
          };
          return layerSourceLines(replay.kitWindows(kitBuff, first.operator), castAt(first), landAt(first), previous ? landAt(previous) : 0, (w) => layerTraceWords(replay.traces, kitBuff, w.appliedAt));
        }
      : undefined;
    return (opts.byCast ? layerCastLines(rows, opts.layers, sources) : layerLines(rows, opts.layers, gameBuff)).join("\n");
  }
  // --targets: the hits whose check target, replay target and landing disagree, with each fight's replay count.
  if (opts.targets) {
    const out: string[] = [];
    for (const file of files) {
      const mine = filterRecords(records, opts).filter((r) => r.fixture === file || basename(r.fixture) === basename(file));
      const withTarget = mine.filter((r) => r.target);
      const off = targetDisagreements(mine);
      const replays = withTarget.find((r) => r.target?.replays !== undefined)?.target?.replays;
      out.push(`${basename(file).replace(/\.json$/, "")}: ${withTarget.length ? `${withTarget.length} hit(s) with a target, ${replays !== undefined ? `${replays} replay(s) made (logcheck.ts TARGET_REPLAYS: the first on one enemy, then one per assignment while the check's differs)` : "statuses not per target (one replay)"}; ${off.length} whose check target (T), the replay's (≠ replay: the assignment it was made on) and the landing's (≠ landing) disagree` : "not read per target (no hit has a target)"}`);
      out.push(...off.map((r) => `  ${formatRecord(r, false, opts.reading, opts.zones === true)}`));
    }
    return out.join("\n");
  }
  const listed = opts.listed;
  if (listed) {
    const hitOf = new Map<string, ReturnType<typeof hitOfRecord>>();
    const of = (r: HitRecord) => {
      let f = hitOf.get(r.fixture);
      if (!f) hitOf.set(r.fixture, (f = hitOfRecord(readLogFixture(r.fixture))));
      return f(r);
    };
    return records
      .flatMap((r) => {
        const h = of(r);
        const words = h ? listedEntryWords(h, listed) : [];
        if (!words.length) return [];
        return [opts.json ? formatRecord(r, true) : `${formatRecord(r, false, opts.reading, opts.zones === true)}  listed: ${words.join("; ")}`];
      })
      .join("\n");
  }
  return records.map((r) => formatRecord(r, opts.json, opts.reading, opts.zones === true)).join("\n");
}

/**
 * With `--operator`, only the logs whose team has one of them (0c14-and-operator-curve report point 3: `hits --all
 * --operator Rossi` after an engine edit computed all 74 logs to keep one operator's hits): a log without one has
 * none of its hits, so the records are the same. Reads each fixture's team (a second for every log).
 */
export function withOperatorsOnly(files: readonly string[], operators: readonly string[] | undefined, progress?: (line: string) => void): string[] {
  if (!operators?.length) return [...files];
  const kept = files.filter((f) => readLogFixture(f).team.some((b) => operators.includes(b.operator)));
  if (kept.length < files.length) progress?.(`hits: ${kept.length} of ${files.length} logs have ${operators.join(" or ")} in the team; only those are read`);
  return kept;
}

/**
 * The key of the per-fixture hit-record cache's code: the game data's cache key (data, kits, the engine core it runs)
 * and every source file of the engine and the log package. Computed once per process.
 */
let codeKey: string | undefined;
export function hitsCodeKey(): string {
  if (codeKey) return codeKey;
  const h = createHash("sha256").update(allVersionsCacheKey());
  for (const dir of ["packages/engine/src", "packages/logs/src"]) {
    const root = join(REPO_ROOT, dir);
    for (const f of (readdirSync(root, { recursive: true, encoding: "utf8" }) as string[]).filter((x) => x.endsWith(".ts")).sort()) h.update(f).update(readFileSync(join(root, f)));
  }
  return (codeKey = h.digest("hex").slice(0, 16));
}

const HITS_CACHE = "scratch/hits-cache";
/** Code versions whose cached records are kept (the newest by use). */
const HITS_CACHE_KEEP = 3;

function hitsCacheFile(file: string, root: string = REPO_ROOT): string {
  const fixtureHash = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
  return join(root, HITS_CACHE, hitsCodeKey(), `${basename(file, ".json")}-${fixtureHash}.json`);
}

/**
 * Where a cache entry may be read: this checkout's, then the main checkout's and its other agents' worktrees'
 * (.claude/worktrees/*), whose entries are as good when the code key is the same (it hashes the game data's key and
 * every engine and log source file, so equal keys mean equal code): a new worktree's first `--all` view reads what
 * another checkout at the same code computed instead of recomputing every log (round 9 friction point 4: 171 s).
 * Written only to this checkout's.
 */
export function cacheReadPaths(own: string, root: string = REPO_ROOT): string[] {
  const main = mainCheckoutOf(root) ?? root;
  const rel = own.slice(root.length);
  const trees = join(main, ".claude", "worktrees");
  const others = [main, ...(existsSync(trees) ? readdirSync(trees).map((d) => join(trees, d)) : [])].filter((r) => resolve(r) !== resolve(root));
  return [own, ...others.map((r) => join(r, rel))];
}

function readCached<T>(own: string): T | undefined {
  for (const c of cacheReadPaths(own)) {
    if (!existsSync(c)) continue;
    try {
      return JSON.parse(readFileSync(c, "utf8")) as T;
    } catch {
      // being written, or damaged: the next place, else recompute
    }
  }
  return undefined;
}

function readHitsCache(file: string): HitRecord[] | undefined {
  return readCached<HitRecord[]>(hitsCacheFile(file))?.map((r) => ({ ...r, fixture: file }));
}

/** The link to the current code's cache directory (round 27, the Typhoeus ranking report point 4). */
const HITS_CACHE_LATEST = "latest";

/**
 * This code's hit-record cache directory (scratch/hits-cache/<code key>/): a scratch tabulation reads it, or its
 * stable link scratch/hits-cache/latest, which every write points at the writing code's directory (round 27, the
 * Typhoeus ranking report point 4: scripts reading the cache by readdir order read the code before an edit, twice).
 * `zmdlogs hits --cache-dir` prints it; `hitsOf(data, fixture)` reads one log's records through it.
 */
export function hitsCacheDir(root: string = REPO_ROOT): string {
  return join(root, HITS_CACHE, hitsCodeKey());
}

function writeHitsCache(file: string, records: readonly HitRecord[]): void {
  const c = hitsCacheFile(file);
  const dir = join(REPO_ROOT, HITS_CACHE);
  mkdirSync(join(dir, hitsCodeKey()), { recursive: true });
  writeFileSync(c, JSON.stringify(records));
  const latest = join(dir, HITS_CACHE_LATEST);
  try {
    if (!existsSync(latest) || readlinkSync(latest) !== hitsCodeKey()) {
      rmSync(latest, { force: true });
      symlinkSync(hitsCodeKey(), latest);
    }
  } catch {
    // another process relinked it meanwhile: either link is the code of a recent write
  }
  const versions = readdirSync(dir)
    .filter((d) => d !== HITS_CACHE_LATEST)
    .map((d) => ({ d, t: statSync(join(dir, d)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const v of versions.slice(HITS_CACHE_KEEP)) rmSync(join(dir, v.d), { recursive: true, force: true });
}

/**
 * One development log's hit records under this code: from the cache (hitsCacheDir) when the code and the fixture are
 * unchanged, else checked once and cached. For probes and scratch scripts (in place of reading scratch/hits-cache/ by
 * hand, which may hold an older code's directory). Never a hold-out (resolveFixture refuses one).
 */
export async function hitsOf(data: () => GameData, fixture: string): Promise<HitRecord[]> {
  return collectRecords(data, [resolveFixture(fixture)], undefined, {}, undefined, true);
}

/** More logs to check than this: collectRecords says how long it will take. */
const UNCACHED_WARN = 8;
/** About how long a log's records take on one worker (s; the 0c14 round: `hits --all --json`, ~10 min for 74 logs). */
const SECONDS_PER_LOG = 8;

/**
 * The hit records of some development logs (never a hold-out), filtered: from the per-fixture cache
 * (scratch/hits-cache/<code key>/, hitsCodeKey) where the code and the fixture are unchanged, the rest checked on
 * `workers` threads and cached (`cache` false: neither read nor written).
 */
async function collectRecords(data: () => GameData, files: readonly string[], workersOpt: string | undefined, filter: RecordFilter, progress?: (line: string) => void, cacheAsked = true, assume: Readonly<Record<string, string>> = {}): Promise<HitRecord[]> {
  // The cache is keyed by code and fixture only: under other readings it's neither read nor written, decided here for
  // every records view (round 13's own report point 2: each caller had to remember it).
  const cache = cacheAsked && !Object.keys(assume).length;
  const workers = workersOpt === undefined ? 1 : Number(workersOpt);
  if (!(Number.isInteger(workers) && workers >= 1)) throw new Error("--workers must be a whole number ≥ 1");
  // An unknown --kind is refused before any log is checked (filterRecords throws on it).
  filterRecords([], filter);
  const byFile = new Map<string, HitRecord[]>();
  const todo: string[] = [];
  for (const f of files) {
    if (isMultiTarget(f)) progress?.(`${basename(f)}: a multi-target log: the log check doesn't run these (the engine is single-target), so its verdicts mean nothing`);
    const cached = cache ? readHitsCache(f) : undefined;
    if (cached) byFile.set(f, cached);
    else todo.push(f);
  }
  if (cache && files.length > 1) progress?.(`hits: ${files.length - todo.length} of ${files.length} logs from the cache (${HITS_CACHE}), ${todo.length} to check`);
  // Many logs to check: how long, so a foreground run is moved to the background before the Bash tool's 2-minute limit.
  if (todo.length > UNCACHED_WARN) progress?.(`hits: ${todo.length} logs to check, about ${Math.ceil((todo.length * SECONDS_PER_LOG) / workers / 60)} min on ${workers} worker(s): over a minute or two, run it in the background (an engine or log-tool edit recomputes every log)`);
  if (todo.length) {
    const got = new Map<string, HitRecord[]>(todo.map((f) => [f, []]));
    const out = (r: HitRecord) => got.get(r.fixture)?.push(r);
    if (workers > 1) await exportHitsParallel(todo, workers, out, { ...(progress ? { progress } : {}), assume });
    else exportHits(data(), todo, readLogFixture, out, { ...(progress ? { progress } : {}), assume });
    for (const [f, rs] of got) {
      byFile.set(f, rs);
      if (cache) writeHitsCache(f, rs);
    }
  }
  return files.flatMap((f) => filterRecords(byFile.get(f) ?? [], filter));
}

const fixtureLabel = (f: string) => basename(f).replace(/\.json$/, "");

/** `efsim zmdlogs casts`: the placement view of one log. */
export function castsReport(data: GameData, fx: LogFixture, filter: CastsFilter): string {
  data = fixtureData(data, fx);
  return castsView(data, fx, filter);
}

/** `efsim zmdlogs replay`: the replay view of one log, with the named kit buffs' windows. */
export function replayReport(data: GameData, fx: LogFixture, filter: ReplayViewFilter): string {
  data = fixtureData(data, fx);
  return replayView(data, fx, filter);
}

/** `efsim zmdlogs stagger`: the Stagger runs of the named logs (or of every verified and pending development log), and a summary over them. */
export function staggerReport(data: GameData, named: readonly string[], progress?: (line: string) => void, assume: Readonly<Record<string, string>> = {}): string {
  const under = Object.keys(assume).length ? { assume } : {};
  const files = named.length ? resolveFixtures(named) : logFixtureFiles(REPO_ROOT, [LOG_DIRS.verified, LOG_DIRS.pending]);
  const out: string[] = [];
  const runs = files.flatMap((f) => {
    progress?.(`stagger ${fixtureLabel(f)}`);
    const fx = readLogFixture(f);
    out.push(staggerView(data, fx, under));
    return staggerRuns(data, fx, under);
  });
  if (files.length > 1) out.push("", staggerSummary(runs));
  return out.join("\n");
}

/** `efsim zmdlogs differences`: where the log's listing and the replay disagree, grouped, with the damage's ratio per group. */
export async function differencesCliReport(data: () => GameData, sel: LogSelection, opts: RecordFilter & { readonly workers: string | undefined; readonly what?: string; readonly hits: boolean; readonly clusters?: boolean; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly progress: (line: string) => void }): Promise<string> {
  const assume = opts.assume ?? {};
  const records = await collectRecords(data, withOperatorsOnly(selectedFiles(sel, "differences"), opts.operators, opts.progress), opts.workers, opts, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
  // The likely-loggedAs pairs from the same records (loggedas.ts: a kit buff and an unmapped listed buff with one effect).
  const byFixture = new Map<string, HitRecord[]>();
  for (const r of records) byFixture.set(r.fixture, [...(byFixture.get(r.fixture) ?? []), r]);
  const pairs = [...byFixture].map(([file, rs]) => {
    const fx = readLogFixture(file);
    const mods = new Map(rs.map((r) => [`${r.t}|${r.operator}|${r.event}|${r.value}`, r.landing?.modifiers ?? []]));
    return {
      label: fixtureLabel(file),
      pairs: loggedAsPairs(data(), fx, (h) => {
        const ms = mods.get(`${h.t}|${h.operator}|${h.event}|${h.value}`);
        return ms ? { modifiers: ms.map((m) => ({ zone: m.zone, ...(m.element !== undefined ? { element: m.element } : {}), value: m.value, ...(m.kitBuff ? { kitBuff: { owner: m.kitBuff.slice(0, m.kitBuff.indexOf(":")), id: m.kitBuff.slice(m.kitBuff.indexOf(":") + 1) } } : {}) })) } : null;
      }),
    };
  });
  return [differencesReport(records, { ...(opts.what !== undefined ? { what: new RegExp(opts.what) } : {}), hits: opts.hits, clusters: opts.clusters === true, fixtureLabel }), "", ...loggedAsLines(pairs), ...unknownFactLines(records)].join("\n");
}

/**
 * The records' facts the replay doesn't know (HitRecord.unknownFacts: "enemy HP unknown"), per fixture and operator:
 * how many hits carry the label and how many of them aren't a plain match (backlog after round 11 point 7).
 */
function unknownFactLines(records: readonly HitRecord[]): string[] {
  const by = new Map<string, { n: number; off: number }>();
  for (const r of records) {
    for (const f of r.unknownFacts ?? []) {
      const k = `${fixtureLabel(r.fixture)} ${r.operator}: ${f.slice(0, f.indexOf(":") >= 0 ? f.indexOf(":") : f.length)}`;
      const x = by.get(k) ?? { n: 0, off: 0 };
      x.n++;
      if (r.class !== "plain") x.off++;
      by.set(k, x);
    }
  }
  if (!by.size) return [];
  return ["", "Facts the replay doesn't know that a kit reads (a label, not a reading: buffreplay.ts unknownFacts):", ...[...by].map(([k, x]) => `  ${k}: ${x.n} hits, ${x.off} not plain`)];
}

/** `efsim zmdlogs groups --operator <op>`: an operator's mismatches grouped (the named logs, or every development log with it). */
export async function groupsCliReport(data: () => GameData, operator: string, sel: LogSelection, opts: { readonly workers: string | undefined; readonly verbose: boolean; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly runs?: boolean; readonly classes?: string; readonly top?: number; readonly progress: (line: string) => void }): Promise<string> {
  const id = operatorNamed(data(), operator);
  // --classes is checked before any log is read (runsview.ts runClasses).
  const classes = opts.runs ? runClasses(opts.classes) : undefined;
  if (!opts.runs && opts.classes !== undefined) throw new Error("zmdlogs groups --classes goes with --runs");
  const named = resolveFixtures(sel.named, sel.fixturesFrom);
  const files = named.length ? named : listLogs({ dirs: ["verified", "pending"], withAllOperators: [id] }).map((l) => join(REPO_ROOT, l.file));
  const assume = opts.assume ?? {};
  const records = await collectRecords(data, files, opts.workers, {}, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
  // --runs (round 27, the Typhoeus ranking report point 1): the non-plain hits as runs in time, by damage.
  if (classes) return runsView(hitRuns(records, id, classes), id, { name: data().operators[id]?.name ?? id, classes, fixtureLabel: (f) => shortId(fixtureLabel(f)), allHits: records.filter((r) => r.operator === id).length, ...(opts.top !== undefined ? { top: opts.top } : {}) });
  return groupsReport(records, id, { verbose: opts.verbose, fixtureLabel });
}

/**
 * `efsim zmdlogs assumed --operator <op> [fixture…|--all]`: what the operator's non-plain matches assume (assumedview.ts),
 * from the cached hit records (default: every verified and pending development log with the operator).
 */
export async function assumedCliReport(data: () => GameData, operator: string, sel: LogSelection, opts: { readonly workers: string | undefined; readonly kind?: string; readonly top?: number; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly progress: (line: string) => void }): Promise<string> {
  const id = operatorNamed(data(), operator);
  const named = resolveFixtures(sel.named, sel.fixturesFrom);
  const files = named.length ? named : listLogs({ dirs: ["verified", "pending"], withAllOperators: [id] }).map((l) => join(REPO_ROOT, l.file));
  const assume = opts.assume ?? {};
  const records = await collectRecords(data, files, opts.workers, { operators: [id] }, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
  return assumedView(records, id, { fixtureLabel, ...(opts.kind !== undefined ? { kind: opts.kind } : {}), ...(opts.top !== undefined ? { top: opts.top } : {}) });
}

/**
 * `efsim zmdlogs boundaries <fixture…|--all>`: per kit buff and side, whether its boundary hits read with it or without
 * it (boundaryview.ts), from the cached hit records (`--operator`: those operators' hits).
 */
export async function boundariesCliReport(data: () => GameData, sel: LogSelection, opts: RecordFilter & { readonly workers: string | undefined; readonly kitBuff?: RegExp; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly progress: (line: string) => void }): Promise<string> {
  const assume = opts.assume ?? {};
  const files = withOperatorsOnly(selectedFiles(sel, "boundaries"), opts.operators, opts.progress);
  const records = await collectRecords(data, files, opts.workers, opts, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
  return boundaryView(boundaryRows(data(), records, readLogFixture, opts.kitBuff ? { kitBuff: opts.kitBuff } : {}), files.length);
}

/**
 * `efsim zmdlogs totals --all` (or named fixtures with several): every selected development log's totals split by where
 * the error lives (TotalsShares), on `workers` threads (hitsworker.ts), from the per-fixture cache where the code and
 * the fixture are unchanged (as the hit records; not under another reading). Never a hold-out: their aggregates come
 * from measure.
 */
export async function totalsAllReport(data: () => GameData, sel: LogSelection, opts: { readonly workers: string | undefined; readonly operators?: readonly string[]; readonly top?: number; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly kinds?: boolean; readonly json?: boolean; readonly side?: "log" | "replay"; readonly several?: boolean; readonly skip?: readonly string[]; readonly byEvent?: boolean; readonly classes?: readonly EventClass[]; readonly matched?: (files: readonly string[]) => ReadonlyMap<string, readonly MatchedPart[]>; readonly progress?: (line: string) => void }): Promise<string> {
  const fights = selectedFiles(sel, "totals").map((f) => ({ file: f, ...fightMarks(readLogFixture(f)) }));
  const { kept, skipped } = skipFights(fights, opts.skip ?? []);
  if (skipped.length) opts.progress?.(`totals: ${skipped.length} fight(s) left out (--skip ${(opts.skip ?? []).join(",")}): ${skipped.map((x) => shortId(fixtureLabel(x.file))).join(", ")}`);
  const files = kept.map((x) => x.file);
  const marks = new Map(kept.map((x) => [x.file, x]));
  const workers = opts.workers === undefined ? 1 : Number(opts.workers);
  if (!(Number.isInteger(workers) && workers >= 1)) throw new Error("--workers must be a whole number ≥ 1");
  const assume = opts.assume ?? {};
  const cache = (opts.cache ?? true) && !Object.keys(assume).length;
  const shares = new Map<string, FightTotals>();
  const todo: string[] = [];
  for (const f of files) {
    const c = cache ? readSharesCache(f) : undefined;
    if (c) shares.set(f, c);
    else todo.push(f);
  }
  if (files.length > 1) opts.progress?.(`totals: ${files.length - todo.length} of ${files.length} logs from the cache (${HITS_CACHE}), ${todo.length} to check`);
  const got = (f: string, s: FightTotals) => {
    shares.set(f, s);
    if (cache) writeSharesCache(f, s);
  };
  if (workers > 1 && todo.length > 1) await sharesParallel(todo, workers, got, assume, opts.progress);
  else
    for (const f of todo) {
      opts.progress?.(`totals ${fixtureLabel(f)}`);
      const e = snapshotEntry(data(), readLogFixture(f), Object.keys(assume).length ? { assume } : {});
      got(f, { shares: e.shares, oneSided: e.oneSided });
    }
  const split = readLogSplit(REPO_ROOT);
  const dev = new Set(split.development.map((d) => d.replace(/^zmdlogs-/, "")));
  // A pending fight against several enemies under one id is its own group, as on the scoreboard (scripts/accuracy.ts
  // groupOf: the fixture's severalTargets; round 18, the status-pairing report point 4: the views and the scoreboard
  // grouped 9c6e apart).
  const groupOf = (f: string): TotalsGroup => (isMultiTarget(f) ? "multi" : !resolve(f).startsWith(resolve(REPO_ROOT, LOG_DIRS.pending) + "/") ? "verified" : marks.get(f)?.severalTargets ? "targets" : dev.has(fixtureLabel(f).replace(/^zmdlogs-/, "")) ? "development" : "earlier");
  // --by event (the round-61-arcane report point 1): the one-sided landings and matched hits by operator and logged
  // event (or class) summed over the fights, from the cached one-sided rows and the fixtures' logged hits; the fights
  // the by-key ranking leaves out (several targets under one id, multi-target imports) stay out here too. `matched`
  // (the CLI's reader of measure's kept `matched` records: this module never reads the answer cache) adds the matched
  // hits' counted − logged error per row (the round-62-views-kit-checks report point 2).
  if (opts.byEvent) {
    const read = files.filter((f) => groupOf(f) !== "multi" && groupOf(f) !== "targets");
    const matched = opts.matched?.(read);
    const rows = oneSidedByEvent(read.map((f) => ({ hits: readLogFixture(f).hits, oneSided: (shares.get(f) as FightTotals).oneSided, ...(matched?.has(f) ? { matched: matched.get(f) as readonly MatchedPart[] } : {}) })), { ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.classes ? { classes: opts.classes } : {}) });
    if (opts.json) return rows.map((r) => JSON.stringify(r)).join("\n");
    const short = (k: string) => (k.startsWith("[replay only] ") ? `[replay only] ${shortSkill(k.slice("[replay only] ".length))}` : shortSkill(k));
    return oneSidedByEventLines(rows, read.length, (op) => data().operators[op]?.name ?? op, short, opts.top ?? 25, matched ? read.filter((f) => matched.has(f)).length : undefined).join("\n");
  }
  if (opts.side)
    return oneSidedRanking(data(), files.map((f) => {
      const s = (shares.get(f) as FightTotals).shares;
      return { fight: shortId(fixtureLabel(f)), oneSided: (shares.get(f) as FightTotals).oneSided, ...(s.logged !== undefined ? { logged: s.logged } : {}), ...(marks.get(f)?.severalTargets ? { severalTargets: true } : {}) };
    }), opts.side, opts.top ?? 20, opts.operators, opts.several);
  if (opts.json)
    return oneSidedJson(files.map((f) => {
      const s = (shares.get(f) as FightTotals).shares;
      const m = marks.get(f);
      return { fight: shortId(fixtureLabel(f)), group: groupOf(f), oneSided: (shares.get(f) as FightTotals).oneSided, fightError: s.error, ...(s.logged !== undefined ? { logged: s.logged } : {}), ...(m?.stage ? { stage: true } : {}), ...(m?.severalTargets ? { severalTargets: true } : {}) };
    }), opts.operators);
  const rows = files.map((f) => ({ short: shortId(fixtureLabel(f)), group: groupOf(f), shares: (shares.get(f) as FightTotals).shares }));
  if (opts.kinds) return totalsKindsView(data(), rows, { ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.top !== undefined ? { top: opts.top } : {}) });
  return totalsAllView(data(), rows, { ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.top !== undefined ? { top: opts.top } : {}) });
}

/**
 * `efsim zmdlogs offsets [fixture…|--all]`: the build-offset screen (buildoffsets.ts) over the selected development
 * logs' hit records (from the per-fixture cache where the code and the fixture are unchanged, else checked on
 * `workers` threads). Multi-target logs are left out (their verdicts mean nothing); never a hold-out.
 */
export async function offsetsReport(data: () => GameData, sel: LogSelection, opts: { readonly workers: string | undefined; readonly operators?: readonly string[]; readonly top?: number; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly bound?: boolean; readonly edges?: boolean; readonly progress?: (line: string) => void }): Promise<string> {
  const files = selectedFiles(sel, "offsets").filter((f) => !isMultiTarget(f));
  const assume = opts.assume ?? {};
  const records = await collectRecords(data, files, opts.workers, {}, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
  const byFile = new Map<string, HitRecord[]>();
  for (const r of records) byFile.set(r.fixture, [...(byFile.get(r.fixture) ?? []), r]);
  const rows = files.flatMap((f) => {
    const fx = readLogFixture(f);
    return screenOffsets(offsetHitsOfRecords(byFile.get(f) ?? [])).map((offset) => {
      // A candidate's ATK explanation, as the check's report gives it (one place: logcheck.ts offsetExplanations).
      const build = isOffsetCandidate(offset) ? fx.team.find((b) => b.operator === offset.operator) : undefined;
      const fits = build ? offsetExplanations(data(), build, offset.median) : [];
      return { short: shortId(fixtureLabel(f)), fx, offset, ...(fits.length ? { fits } : {}) };
    });
  });
  // The fight-wide factors the fixtures don't hold yet (the Arcane stage-factors report point 2): every operator's hits.
  const stretches = files.map((f) => ({ short: shortId(fixtureLabel(f)), stretches: factorStretches(byFile.get(f) ?? []), records: byFile.get(f) ?? [] }));
  // --bound (round 20, the build-fits report point 3): the factor interval that fits every clean hit within ±1.
  const bounds = opts.bound ? factorBoundLines(data(), files.map((f) => ({ short: shortId(fixtureLabel(f)), bounds: factorBounds(byFile.get(f) ?? []) })), opts.operators ? { operators: opts.operators } : {}) : [];
  return [offsetsView(data(), rows, { ...(opts.operators ? { operators: opts.operators } : {}), ...(opts.top !== undefined ? { top: opts.top } : {}) }), ...factorStretchLines(data(), stretches, { edges: opts.edges ?? false }), ...bounds].join("\n");
}

/**
 * The hit records of the selected development logs (never a hold-out), from the per-fixture cache where the code and
 * fixture are unchanged, the rest on `workers` threads (round 25: for the subcommand modules under
 * packages/cli/src/commands/zmdlogs/, as each records view reads them).
 */
export async function selectedRecords(data: () => GameData, sel: LogSelection, command: string, opts: RecordFilter & { readonly workers: string | undefined; readonly cache?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void }): Promise<HitRecord[]> {
  const assume = opts.assume ?? {};
  return collectRecords(data, withOperatorsOnly(selectedFiles(sel, command), opts.operators, opts.progress), opts.workers, opts, opts.progress, (opts.cache ?? true) && !Object.keys(assume).length, assume);
}

/** A fight's totals as `zmdlogs totals --all` caches them: the shares and the one-sided landings. */
interface FightTotals {
  readonly shares: TotalsShares;
  readonly oneSided: readonly OneSided[];
}

/** What `zmdlogs totals --skip` reads of a fight: a stage fight (enginecheck.ts stageFight), several targets under one id. */
export function fightMarks(fx: LogFixture): { readonly stage: boolean; readonly severalTargets: boolean } {
  return { stage: stageFight(fx) !== null, severalTargets: fx.severalTargets !== undefined };
}

/**
 * `zmdlogs totals --skip <id|stage|several>,…`: the fights left in and out (round 18, the log-only report point 1: "the
 * same ranking without the two outliers" took two scratch scripts). An id is a fixture's short id or the start of it;
 * `stage` every stage fight, `several` every fight against several targets under one id. A word that names no fight
 * is refused (a typo would leave the ranking as it was, silently).
 */
export function skipFights<F extends { readonly file: string; readonly stage: boolean; readonly severalTargets: boolean }>(fights: readonly F[], skip: readonly string[]): { readonly kept: F[]; readonly skipped: F[] } {
  const words = skip.flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
  const id = (f: F) => fixtureLabel(f.file).replace(/^zmdlogs-/, "");
  const hits = (w: string, f: F) => (w === "stage" ? f.stage : w === "several" ? f.severalTargets : id(f).startsWith(w.replace(/^zmdlogs-/, "")));
  for (const w of words) if (w !== "stage" && w !== "several" && !fights.some((f) => hits(w, f))) throw new Error(`--skip ${w}: no selected fight has that id (ids, or the words stage and several)`);
  const out = (f: F) => words.some((w) => hits(w, f));
  return { kept: fights.filter((f) => !out(f)), skipped: fights.filter(out) };
}

/**
 * `zmdlogs totals --all --json`: every one-sided landing of the selected fights, a JSON line each with its fight
 * (short id) and group, from the cache like the shares (one-sided report point 1: each new ranking question re-ran
 * every replay in a scratch script; now `jq` over this), largest |damage| first within a fight. Each line also has
 * its `share` of the fight's logged total (%, signed as `damage`: the scoreboard's unit), the fight's `logged` total
 * and `fightError` (%), and `stage` / `severalTargets` where they hold (round 18, the log-only and replay-only reports'
 * point 1 and 2: a ranking by share back-computed the logged total from the text table).
 */
export function oneSidedJson(fights: readonly { readonly fight: string; readonly group: TotalsGroup; readonly oneSided: readonly OneSided[]; readonly logged?: number; readonly fightError?: number; readonly stage?: boolean; readonly severalTargets?: boolean }[], operators?: readonly string[]): string {
  const r3 = (x: number) => Math.round(x * 1000) / 1000;
  return fights
    .flatMap((f) => {
      const { oneSided, ...fight } = f;
      return [...oneSided]
        .filter((o) => !operators?.length || operators.includes(o.operator))
        .sort((a, b) => Math.abs(b.damage) - Math.abs(a.damage))
        .map((o) => JSON.stringify({ ...fight, ...o, ...(f.logged ? { share: r3((100 * o.damage) / f.logged) } : {}), ...(f.fightError !== undefined ? { fightError: r3(f.fightError) } : {}) }));
    })
    .join("\n");
}

/**
 * `zmdlogs totals --all --side log|replay [--top n]`: the largest one-sided landings of one side across the fights,
 * by their share of the fight's logged total, several-target fights left out (their own row): share, fight, time,
 * operator, key and where it sits (round 23, the placement-cases report point 1: "what is still log-only today" took a
 * `--json` run and a jq ranking). `several` (`--several`): the several-target fights' own ranking instead (round 26, the
 * several-targets report point 3: their row was ranked with `--json` and jq).
 */
export function oneSidedRanking(data: GameData, fights: readonly { readonly fight: string; readonly oneSided: readonly OneSided[]; readonly logged?: number; readonly severalTargets?: boolean }[], side: "log" | "replay", top = 20, operators?: readonly string[], several = false): string {
  const rows = fights
    .filter((f) => !!f.severalTargets === several && f.logged)
    .flatMap((f) => f.oneSided.filter((o) => o.side === side && !o.leftOut && (!operators?.length || operators.includes(o.operator))).map((o) => ({ f, o, share: (100 * Math.abs(o.damage)) / (f.logged as number) })))
    .sort((a, b) => b.share - a.share);
  const label = (op: string) => data.operators[op]?.name ?? op;
  return [
    `The largest ${side}-only landings across ${several ? `the ${fights.filter((f) => f.severalTargets).length} several-target fight(s) of ${fights.length}` : `${fights.length} fight(s) (several-target fights left out: --several ranks them)`}, by share of the fight's logged total (${Math.min(top, rows.length)} of ${rows.length}):`,
    ...rows.slice(0, top).map(({ f, o, share }) => `  ${share.toFixed(2).padStart(6)}%  ${f.fight} ${(o.t / 1000).toFixed(2)} s  ${label(o.operator)}  ${o.key}  ${o.context}`),
  ].join("\n");
}

function sharesCacheFile(file: string): string {
  return hitsCacheFile(file).replace(/\.json$/, ".totals.json");
}

function readSharesCache(file: string): FightTotals | undefined {
  return readCached<FightTotals>(sharesCacheFile(file));
}

function writeSharesCache(file: string, s: FightTotals): void {
  mkdirSync(dirname(sharesCacheFile(file)), { recursive: true });
  writeFileSync(sharesCacheFile(file), JSON.stringify(s));
}

/** The shares of `files` on `workers` threads of hitsworker.ts, each answer to `got`. */
async function sharesParallel(files: readonly string[], workers: number, got: (file: string, s: FightTotals) => void, assume: Readonly<Record<string, string>>, progress?: (line: string) => void): Promise<void> {
  const { Worker } = await import("node:worker_threads");
  const queue = [...files];
  const one = () =>
    new Promise<void>((done, reject) => {
      const w = new Worker(new URL("./hitsworker.ts", import.meta.url), { resourceLimits: WORKER_RESOURCE_LIMITS });
      const next = () => {
        const file = queue.shift();
        if (file === undefined) {
          void w.terminate().then(() => done());
          return;
        }
        progress?.(`totals ${fixtureLabel(file)}`);
        w.postMessage({ file, shares: true, ...(Object.keys(assume).length ? { assume: { ...assume } } : {}) });
      };
      w.on("message", (m: { file: string; shares?: TotalsShares; oneSided?: OneSided[]; error?: string }) => {
        if (m.error !== undefined || !m.shares || !m.oneSided) {
          void w.terminate();
          reject(new Error(`${m.file}: ${m.error ?? "no shares"}`));
          return;
        }
        got(m.file, { shares: m.shares, oneSided: m.oneSided });
        next();
      });
      w.on("error", reject);
      next();
    });
  await Promise.all(Array.from({ length: Math.max(1, Math.min(workers, files.length)) }, one));
}

/** `efsim zmdlogs scales`: the multiplier each logged hit of an operator implies, one line each. */
export function scalesReport(data: GameData, fx: LogFixture, operator: string): string {
  data = fixtureData(data, fx);
  const lines: string[] = [];
  for (const r of impliedScales(data, fx, operator)) {
    const s = r.bySkillType;
    lines.push(`${r.event} t=${r.t}${r.unquantified.length ? ` [${r.unquantified.join(",")}]` : ""} crit=${r.crit} value=${r.value}` +
      ` basic=${s.basic.toFixed(4)} battle=${s.battle.toFixed(4)} combo=${s.combo.toFixed(4)} ultimate=${s.ultimate.toFixed(4)}`);
  }
  return lines.join("\n");
}

/** `efsim zmdlogs find-scales`: the skill values (keys) that explain each logged event of an operator. */
export function findScalesReport(data: GameData, fx: LogFixture, operator: string): string {
  data = fixtureData(data, fx);
  const lines: string[] = [];
  for (const m of findScales(data, fx, operator)) {
    lines.push(`${m.event} (${m.hits} hits)`);
    for (const x of m.matches) lines.push(`   ${x.agree}/${m.hits}  ${x.skillId} ${x.keys.join(" * ")} ${x.damageType}${x.corrosion ? ` corrosion L${x.corrosion}` : ""}`);
  }
  return lines.join("\n");
}

/**
 * The operator id an --operator names: an id, its name, or a unique part of the name or the id, in any case (@efsim/data
 * operatorId, as scripts and `zmdlogs list --with` take them; away-and-presses report point 4: "Chen" for Chen Qianyu
 * failed, the name matched only whole). An ambiguous part is refused with the operators it names.
 */
export function operatorNamed(data: GameData, operator: string): string {
  try {
    return operatorId(data, operator);
  } catch (e) {
    throw new Error(`--operator ${operator}: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
  }
}

/** Sorted levels as ranges: "20–40, 60–90" ("none" for none). */
function levelRanges(levels: readonly number[]): string {
  const out: string[] = [];
  for (let i = 0; i < levels.length; ) {
    let j = i;
    while (j + 1 < levels.length && (levels[j + 1] as number) === (levels[j] as number) + 1) j++;
    out.push(i === j ? `${levels[i]}` : `${levels[i]}–${levels[j]}`);
    i = j + 1;
  }
  return out.join(", ") || "none";
}

/** `efsim zmdlogs fit-build`: an operator's attribute nodes, weapon level and food fitted to its clean hits (buildfit.ts). */
export function fitBuildReport(data: GameData, fx: LogFixture, operator: string, opts: { readonly top?: number; readonly foods?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly pairs?: boolean; readonly levels?: boolean; readonly skillLevels?: boolean } = {}): string {
  data = fixtureData(data, fx);
  const id = operatorNamed(data, operator);
  const fit = fitBuild(data, fx, id, opts);
  const line = (c: BuildCandidate) => `  ${String(c.fits).padStart(4)} of ${fit.landed} fit (${c.cleanFits} of ${fit.clean} clean)  median ×${c.median.toFixed(4)}  ${c.inputs ? `[${c.inputs} input${c.inputs > 1 ? "s" : ""}] ` : ""}${c.label}${Object.keys(c.set).length ? `  set ${JSON.stringify(c.set)}` : ""}`;
  const overrides = fx.buildOverrides?.filter((o) => o.operator === id) ?? [];
  const pairLines = () => {
    const base = fx.team.find((b) => b.operator === id);
    const target = fit.exported.median;
    if (!base || !Number.isFinite(target)) return [];
    const c = buildChanges(data, base, target, BUILD_PAIR_TOLERANCE, base.weapon ? weaponLevelsAllowed(fx, base.weapon.id) : undefined);
    // Round 35 (the backlog-after-round-34 point 4): a weapon level its skill levels' breakthrough stages rule out is no candidate.
    const dropped = c.dropped.singles + c.dropped.pairs ? `; ${c.dropped.singles} single change${c.dropped.singles === 1 ? "" : "s"} and ${c.dropped.pairs} pair${c.dropped.pairs === 1 ? "" : "s"} dropped first: a weapon level the weapon's skill levels, as each leaves them, don't allow (WeaponBreakThroughTemplateTable)` : "";
    const show = (xs: readonly { what: string; ratio: number }[]) => xs.slice(0, opts.top ?? 8).map((x) => `  ×${x.ratio.toFixed(4)}  ${x.what}`);
    return [
      `the wider space (buildChanges; ATK only, within ±${BUILD_PAIR_TOLERANCE} of the offset ×${target.toFixed(4)}): ${c.singles.length} of ${c.tried.singles} single changes and ${c.pairs.length} of ${c.tried.pairs} pairs give it (${new Set([...c.singles, ...c.pairs].map((x) => x.ratio.toFixed(6))).size} distinct ATK values: changes the panel's ATK doesn't tell apart count once there)${c.singles.length + c.pairs.length > 3 ? ": one constant, many explanations; the logs don't decide it alone" : ""}${dropped}`,
      ...(c.singles.length ? ["singles:", ...show(c.singles)] : []),
      ...(c.pairs.length ? ["pairs:", ...show(c.pairs)] : []),
    ];
  };
  return [
    `${fx.id} ${data.operators[id]?.name ?? id}: ${fit.landed} landed kit hits, ${fit.clean} clean (the log and the replay agree on their modifiers); fits within ±1 of the primary reading`,
    ...(overrides.length ? [`  (the build as read: the fixture's overrides ${overrides.map((o) => JSON.stringify(o.set)).join(", ")} applied)`] : []),
    // Round 34 (the round-36-refresh report point 4): the weapon levels tried, bounded by its skill levels.
    ...(fit.weaponLevels ? [`  weapon levels tried: ${levelRanges(fit.weaponLevels.levels)} (skill levels ${fit.weaponLevels.skillLevels.join("/")} allow breakthrough stage${fit.weaponLevels.stages.length === 1 ? "" : "s"} ${fit.weaponLevels.stages.join(", ") || "none"}: WeaponBreakThroughTemplateTable ${fit.weaponLevels.template}; the exported level always scored)`] : []),
    line(fit.exported),
    "best:",
    ...fit.best.map(line),
    ...(opts.pairs ? pairLines() : []),
  ].join("\n");
}
