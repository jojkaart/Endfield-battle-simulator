// `efsim zmdlogs candidates` (round 27, the 1.7 log refresh report point 3): the first stage of docs/accuracy-plan.md
// "Choosing logs" ("cheapest first: the lists give boss, date and duration") as a tool. ZMDLogs has no search, so every
// refresh joined the operators' profile lists by battle id by hand (2026-12-01: 36 lists, 4,261 listed battles, a
// scratch join): a battle seen in several profiles shows part of its team before any export is fetched.
//
// The lists are read from the git-ignored raw cache (zmdraw.ts profilePath; `--fetch` downloads the missing ones,
// ZMDLOGS_GAP_MS apart). What a list holds, as docs/data-sources.md "ZMDLogs" records it: per boss (`bosses[]`), up to
// 20 battles with the operator (`rows[]`: battleId, battleEndAt, the duration). The reader takes the field names in
// PROFILE_FIELDS and counts the rows it can't read, so a changed API shows as "unread rows", not as no candidates.
//
// Printed: battle ids (the public lists' own), boss, game version, length, the operators seen; never an uploader's
// name or id (an account is a count: its other candidates and its development logs). A battle already a fixture or a
// hold-out is dropped before anything is printed of it, counted together ("already logs") so no hold-out is told apart.

import { versionOfTime } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { fightCategory, type CategoryFixture, type FightCategory } from "./fightcategory.ts";
import { existingFixture, isHoldout, shownBattleId } from "./screen.ts";

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});

/**
 * The profile list's field names the reader tries, in order (the first present wins). `durationMs` is in ms; a bare
 * `duration` is read as seconds below 3600 and as ms above (both have been seen in the site's boards).
 */
export const PROFILE_FIELDS = {
  bosses: ["bosses"],
  rows: ["rows", "battles"],
  boss: ["bossKey", "key", "slug", "id", "name"],
  battle: ["battleId", "id"],
  end: ["battleEndAt", "endAt", "battleStartAt"],
  durationMs: ["durationMs"],
  duration: ["duration", "durationSec", "durationSeconds"],
  account: ["uploaderUserId", "userId", "uploaderId", "accountId"],
} as const;

const first = (o: Json, keys: readonly string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null);

/** One row of a profile list, as read. */
export interface ProfileRow {
  readonly battleId: string;
  readonly boss: string | null;
  /** The battle's end (or start), ISO, as the list has it. */
  readonly end: string | null;
  readonly durationMs: number | null;
  /** The uploader, an opaque key for counting only (never printed). */
  readonly account: string | null;
}

/** A profile list's rows (`unread`: rows without a battle id the reader could find). */
export function profileRows(profile: unknown): { readonly rows: ProfileRow[]; readonly unread: number } {
  const p = obj(profile);
  const bosses = first(p, PROFILE_FIELDS.bosses);
  const rows: ProfileRow[] = [];
  let unread = 0;
  for (const b of Array.isArray(bosses) ? bosses : []) {
    const boss = obj(b);
    const bossKey = first(boss, PROFILE_FIELDS.boss);
    const list = first(boss, PROFILE_FIELDS.rows);
    for (const r of Array.isArray(list) ? list : []) {
      const row = obj(r);
      const id = first(row, PROFILE_FIELDS.battle);
      if (typeof id !== "string" || !/^btl_[a-z0-9_]+$/.test(id)) {
        unread++;
        continue;
      }
      const ms = first(row, PROFILE_FIELDS.durationMs);
      const d = first(row, PROFILE_FIELDS.duration);
      const durationMs = typeof ms === "number" ? ms : typeof d === "number" ? (d < 3600 ? d * 1000 : d) : null;
      const end = first(row, PROFILE_FIELDS.end);
      const account = first(row, PROFILE_FIELDS.account) ?? obj(row["uploader"])["id"];
      rows.push({ battleId: id, boss: typeof bossKey === "string" || typeof bossKey === "number" ? String(bossKey) : null, end: typeof end === "string" ? end : null, durationMs, account: typeof account === "string" || typeof account === "number" ? String(account) : null });
    }
  }
  return { rows, unread };
}

/** A listed battle joined across the profiles it appears in. */
export interface Candidate {
  readonly battleId: string;
  readonly boss: string | null;
  readonly end: string | null;
  readonly durationMs: number | null;
  /** The game version its date falls in (versionOfTime), or null inside a release window or without a date. */
  readonly version: string | null;
  /** The operators whose profile lists it (part of its team: the export has the rest). */
  readonly seen: readonly string[];
  readonly account: string | null;
}

/** Every listed battle once, with the operators whose lists have it. */
export function joinProfiles(lists: readonly { readonly operator: string; readonly profile: unknown }[]): { readonly candidates: Candidate[]; readonly unread: number } {
  const by = new Map<string, { row: ProfileRow; seen: Set<string> }>();
  let unread = 0;
  for (const { operator, profile } of lists) {
    const read = profileRows(profile);
    unread += read.unread;
    for (const row of read.rows) {
      const had = by.get(row.battleId);
      if (had) had.seen.add(operator);
      else by.set(row.battleId, { row, seen: new Set([operator]) });
    }
  }
  const candidates = [...by.values()].map(({ row, seen }) => {
    const v = row.end ? versionOfTime(row.end) : null;
    return { battleId: row.battleId, boss: row.boss, end: row.end, durationMs: row.durationMs, version: v && "version" in v ? v.version : null, seen: [...seen].sort(), account: row.account };
  });
  return { candidates, unread };
}

/** A team's size: a battle whose lists show fewer operators has room for one no list shows. */
export const TEAM_SIZE = 4;

/**
 * A listed battle's fight category (fightcategory.ts) from its boss key alone (the list's `bossKey`, an enemy id as
 * the detail's): the stage is the one stage whose enemies hold that id (a stage variant's id names its stage), the
 * version the battle's date's. Null where the key isn't an enemy of the data or the category can't be read (the
 * batch-6-mimino report point 3: a new kit's first logs were all stage fights).
 */
export function candidateCategory(data: GameData, c: Pick<Candidate, "boss" | "end">): FightCategory | null {
  if (c.boss === null || data.enemies[c.boss] === undefined) return null;
  const stages = Object.entries(data.stages ?? {}).filter(([, es]) => es.some((e) => e.id === c.boss));
  const [only] = stages.length === 1 ? stages : [];
  const fx = {
    enemy: { id: c.boss, level: only?.[1].find((e) => e.id === c.boss)?.level ?? 0 },
    provenance: { measured: c.end ?? "" },
    ...(only ? { stage: only[0] } : {}),
  } as unknown as CategoryFixture;
  try {
    return fightCategory(data, fx).category;
  } catch {
    return null;
  }
}

/** The filters of a refresh's brief (docs/accuracy-plan.md "Choosing logs"). */
export interface CandidateFilter {
  /** The game version wanted (`--version 1.7`); a battle whose date can't tell is left out. */
  readonly version?: string;
  /** Every one of these operators seen (`--with`, repeatable). */
  readonly with?: readonly string[];
  /**
   * `--with` operators the cache has no profile list for (the site's list answered 404: a new operator's, two days
   * after her release; the batch-6-mimino report point 3): not required seen, but a battle must have room for them
   * (its seen operators and these at most TEAM_SIZE).
   */
  readonly unlisted?: readonly string[];
  /** Operators without a kit (data.kits.operators): a battle whose lists show one is left out before it costs an export. */
  readonly kitless?: ReadonlySet<string>;
  /** A battle's fight category (candidateCategory): with `--with`, kit fights rank first, so a new kit's first logs measure the kit. */
  readonly category?: (c: Candidate) => FightCategory | null;
  /** The fight's length (s; "Choosing logs": 30–150). */
  readonly lengthS?: readonly [number, number];
  /** At most this many per account, its development logs counted (SCREEN_PER_ACCOUNT). */
  readonly perAccount?: number;
  /** The development logs per account (screen.ts developmentUploads), for the per-account limit. */
  readonly uploads?: ReadonlyMap<string, ReadonlySet<string>>;
  /** Development logs per operator (the ranking's need): fewer first. */
  readonly devCounts?: ReadonlyMap<string, number>;
  /** The loadouts left to screen (the brief's budget less the exports screened): at most this many listed. */
  readonly budget?: number;
  /** For tests: whether a battle is already a log (default: a fixture or a hold-out of this checkout). */
  readonly known?: (battleId: string) => boolean;
}

/** What the filters left out, per reason (counts only). */
export interface CandidateCounts {
  readonly listed: number;
  readonly known: number;
  readonly version: number;
  readonly length: number;
  /** Battles whose lists show an operator without a kit (CandidateFilter.kitless). */
  readonly kitless: number;
  readonly with: number;
  readonly account: number;
  readonly budget: number;
}

/**
 * The candidates the filters keep, ranked by need: with `--with` and a category, kit fights first; then the most
 * operators seen, then the seen operators' development logs (fewer first: Σ 1 / (1 + logs)), then the newest. The
 * per-account limit counts an account's development logs and its candidates kept so far; an account the list doesn't
 * name isn't limited (said by the view).
 */
export function chooseCandidates(all: readonly Candidate[], f: CandidateFilter): { readonly kept: Candidate[]; readonly counts: CandidateCounts } {
  const known = f.known ?? ((id: string) => isHoldout(id) || existingFixture(id) !== null);
  const counts = { listed: all.length, known: 0, version: 0, length: 0, kitless: 0, with: 0, account: 0, budget: 0 };
  const unlisted = new Set(f.unlisted ?? []);
  const listed = (f.with ?? []).filter((o) => !unlisted.has(o));
  const withOut = (c: Candidate) => !listed.every((o) => c.seen.includes(o)) || (unlisted.size > 0 && c.seen.length + unlisted.size > TEAM_SIZE);
  const why = (c: Candidate): "known" | "version" | "length" | "kitless" | "with" | null =>
    known(c.battleId)
      ? "known"
      : f.version !== undefined && c.version !== f.version
        ? "version"
        : f.lengthS && (c.durationMs === null || c.durationMs < f.lengthS[0] * 1000 || c.durationMs > f.lengthS[1] * 1000)
          ? "length"
          : f.kitless && c.seen.some((o) => f.kitless?.has(o))
            ? "kitless"
            : f.with?.length && withOut(c)
              ? "with"
              : null;
  const left: Candidate[] = [];
  for (const c of all) {
    const out = why(c);
    if (out) counts[out]++;
    else left.push(c);
  }
  const need = (c: Candidate) => c.seen.reduce((s, o) => s + 1 / (1 + (f.devCounts?.get(o) ?? 0)), 0);
  const categories = new Map(f.with?.length && f.category ? left.map((c) => [c.battleId, f.category?.(c) ?? null]) : []);
  const kitFirst = (c: Candidate) => (categories.get(c.battleId) === "kit" ? 1 : 0);
  const ranked = [...left].sort((a, b) => kitFirst(b) - kitFirst(a) || b.seen.length - a.seen.length || need(b) - need(a) || (b.end ?? "").localeCompare(a.end ?? "") || a.battleId.localeCompare(b.battleId));
  const perAccount = new Map<string, number>();
  const kept: Candidate[] = [];
  for (const c of ranked) {
    if (c.account !== null && f.perAccount !== undefined) {
      const n = (f.uploads?.get(c.account)?.size ?? 0) + (perAccount.get(c.account) ?? 0);
      if (n >= f.perAccount) {
        counts.account++;
        continue;
      }
      perAccount.set(c.account, (perAccount.get(c.account) ?? 0) + 1);
    }
    if (f.budget !== undefined && kept.length >= f.budget) {
      counts.budget++;
      continue;
    }
    kept.push(c);
  }
  return { kept, counts };
}

/** The candidates as text: a row each (no account named), then what each filter left out. */
export function candidateLines(
  kept: readonly Candidate[],
  counts: CandidateCounts,
  opts: { readonly names?: (op: string) => string; readonly unread?: number; readonly lists?: number; readonly accountsUnknown?: boolean; readonly category?: (c: Candidate) => FightCategory | null } = {},
): string[] {
  const name = opts.names ?? ((op: string) => op);
  const out = [`${kept.length} candidate(s), most needed first (the operators seen in its profile lists: part of the team; the export has the rest). Next: zmdlogs screen --export <id…> --fetch, then zmdlogs screen <id…> --fetch on the usable ones.`];
  const cat = (c: Candidate) => (opts.category ? ` ${(opts.category(c) ?? "?").padEnd(5)}` : "");
  for (const c of kept) out.push(`  ${shownBattleId(c.battleId)}  ${(c.boss ?? "?").slice(0, 28).padEnd(28)} ${(c.version ?? "?").padEnd(4)}${cat(c)} ${c.durationMs !== null ? `${(c.durationMs / 1000).toFixed(0).padStart(4)} s` : "     ?"}  ${c.seen.map(name).join(", ")}`);
  out.push(
    "",
    `From ${opts.lists ?? "?"} profile list(s): ${counts.listed} listed battle(s); left out: ${counts.known} already logs (development or hold-out), ${counts.version} another game version or undated, ${counts.length} outside the length window or without one, ${counts.kitless} with an operator without a kit seen, ${counts.with} without every --with operator, ${counts.account} over the per-account limit, ${counts.budget} over the budget.`,
  );
  if (opts.unread) out.push(`${opts.unread} row(s) the reader couldn't read (no battle id under PROFILE_FIELDS: packages/logs/src/candidates.ts): the API's format changed?`);
  if (opts.accountsUnknown) out.push("The lists name no uploader: the per-account limit is checked at the detail (zmdlogs screen's account line).");
  out.push("Nothing here is written to the repository; no account is named.");
  return out;
}

