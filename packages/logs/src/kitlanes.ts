// A kit buff's logged runs against the replay's windows (`zmdlogs replay --kit-buff owner:id --against-lanes`, round
// 16; each side's end, round 19; split from views.ts in round 32) and the same over many fights (`zmdlogs kit-lanes`,
// round 32, the round-33-arcane report point 3: a cross-fight question about one buff looped this view per fixture,
// 18 calls in 9 minutes).
//
// Where the two ends differ, the holder's hits over the disputed span are read by their damage (damageclock.ts
// damageSideOf: a hit that fits ±1 only with the buff or only without it), so an ENDS DIFFER line says whether the game
// had the buff there (round 32, the round-33-arcane report point 1: round 31 ranked "Solemn Phalanx's INT buffs run
// once" from this line alone, wrote an in-game test for it and spent a round on a data mechanism; `clock --by-damage`
// showed the buffs on in every fight: the export had stopped listing them).

import { type GameData } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import { damageSides, keptDamage, type DamageSide, type DamageSides, type DamageSidesRecord } from "./damageclock.ts";
import { fixtureData } from "./fixturedata.ts";
import { placeHits } from "./logcasts.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { KitWindow } from "./replayrecord.ts";
import { buffLanes, type BuffLane } from "./query.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { teamBuffNames } from "./enginecheck.ts";
import { operatorLabel as label, secondsText as s } from "./labels.ts";
import type { ViewFilter } from "./views.ts";

const inWindow = (f: ViewFilter, t: number) => t >= (f.from ?? -Infinity) && t <= (f.to ?? Infinity);


/** The holder's hits over a disputed span, by damage: how many fit only with the buff, how many only without, and the last on / first off (ms). */
export interface SpanDamage {
  readonly on: number;
  readonly off: number;
  readonly lastOn: number | null;
  readonly firstOff: number | null;
}

/** A kit buff's lanes against the replay in one fight (kitLanes): the pairs, each side's ends, and the counts. */
export interface KitLanes {
  readonly buff: string;
  readonly operator: string;
  readonly logged: readonly string[];
  readonly pairs: readonly LanePair[];
  readonly ends: readonly (LaneEnds | null)[];
  /** Per pair whose ends differ (and with a damage reader), the span's damage; null elsewhere. */
  readonly damage: readonly (SpanDamage | null)[];
  /** The median of the paired starts' log − replay offsets (ms). */
  readonly median: number | undefined;
}

/** How far apart (ms) a logged run's start and a replay window's may be and still pair (lanePairs). */
export const LANE_PAIR_MS = 3000;

/** A logged run of a kit buff paired with the replay's window (lanePairs): either side may be missing. */
export interface LanePair {
  /** The run's start as the log has it (since, else its first listed hit), ms; null: a replay window no run pairs. */
  readonly logged: number | null;
  /** The window's start, ms; null: a logged run no window pairs. */
  readonly replay: number | null;
}

/**
 * The log's runs of a kit buff against the replay's windows of it, by start: each run's since (the log keeps a
 * refreshed run's since) with the nearest window that starts a chain (KitWindow.replaces unset) within LANE_PAIR_MS,
 * each once, in time order; the rest on their own. A kit trigger fix's first check (round 16, slots-and-paths report
 * point 2: Fervent Morale's starts lined up by hand from `raw --buffs` and `replay --kit-buff` over five logs).
 */
export function lanePairs(runs: readonly number[], windows: readonly number[]): LanePair[] {
  // The closest pairs first (a run between two windows takes the nearer, not the first in time).
  const candidates = runs.flatMap((r, i) => windows.flatMap((w, j) => (Math.abs(w - r) <= LANE_PAIR_MS ? [{ i, j, d: Math.abs(w - r) }] : []))).sort((a, b) => a.d - b.d || a.i - b.i);
  const [runOf, windowOf] = [new Map<number, number>(), new Set<number>()];
  for (const c of candidates) {
    if (runOf.has(c.i) || windowOf.has(c.j)) continue;
    runOf.set(c.i, c.j);
    windowOf.add(c.j);
  }
  const out: LanePair[] = runs.map((r, i) => ({ logged: r, replay: runOf.has(i) ? (windows[runOf.get(i) as number] as number) : null }));
  for (const [j, w] of windows.entries()) if (!windowOf.has(j)) out.push({ logged: null, replay: w });
  return out.sort((a, b) => (a.logged ?? a.replay ?? 0) - (b.logged ?? b.replay ?? 0));
}

/**
 * A kit buff's (`owner:id[@operator]`) logged runs at an operator against the replay's windows (lanePairs, laneEnds),
 * with, where a damage reader is given, each differing pair's disputed span read by the holder's damage (spanDamage).
 */
export function kitLanes(data: GameData, fx: LogFixture, replay: Pick<BuffReplay, "kitWindows">, spec: string, f: ViewFilter, sides?: DamageSides): KitLanes {
  data = fixtureData(data, fx);
  const [buff, at] = spec.split("@") as [string, string | undefined];
  const owner = buff.split(":")[0] ?? "";
  const operator = at ?? owner;
  const logged = new Set(teamBuffNames(data, fx).ofKitBuff.get(buff) ?? []);
  // The runs of its logged names from its owner, on the operator's hits (a debuff: on anyone's).
  const runs = buffLanes(fx).filter((l) => logged.has(l.buff) && (l.source === null || l.source === owner) && (l.hitters.includes(operator) || at === undefined));
  const starts = [...new Set(runs.map((l) => l.since ?? l.firstListed))].filter((t) => inWindow(f, t));
  const all = replay.kitWindows(buff, operator);
  // A chain's start, or a refresh where the log starts a run of its own (a new since there: round 19).
  const startsRun = (w: KitWindow) => w.replaces === undefined || starts.some((t) => Math.abs(t - w.start) <= LANE_END_MS);
  const windows = all.filter((w) => startsRun(w) && inWindow(f, w.start)).map((w) => w.start);
  const pairs = lanePairs(starts, windows);
  const both = pairs.filter((p) => p.logged !== null && p.replay !== null).map((p) => (p.logged as number) - (p.replay as number)).sort((a, b) => a - b);
  const median = both.length ? both[Math.floor((both.length - 1) / 2)] : undefined;
  const ends = pairs.map((p) => laneEnds(p, runs, all));
  let sideOf: ((hit: LogHit) => DamageSide | null) | undefined;
  const lastHit = fx.hits.reduce((m, h) => Math.max(m, h.t), 0);
  const damage = ends.map((e) => {
    if (!e?.span || !sides) return null;
    sideOf ??= sides(buff, operator);
    return spanDamage(fx.hits.filter((h) => h.operator === operator && h.t > (e.span as DisputedSpan).from && h.t <= Math.min((e.span as DisputedSpan).to, lastHit)), sideOf);
  });
  return { buff, operator, logged: [...logged], pairs, ends, damage, median };
}

/** The hits' damage sides (damageSideOf) counted: on, off, the last on and the first off. */
export function spanDamage(hits: readonly LogHit[], sideOf: (hit: LogHit) => DamageSide | null): SpanDamage {
  const sides = hits.map(sideOf).filter((x): x is DamageSide => x !== null);
  const ons = sides.filter((x) => x.on).map((x) => x.hit.t);
  const offs = sides.filter((x) => !x.on).map((x) => x.hit.t);
  return { on: ons.length, off: offs.length, lastOn: ons.length ? Math.max(...ons) : null, firstOff: offs.length ? Math.min(...offs) : null };
}

/** What a disputed span's damage says (spanDamage), in words: which side the game took there. */
export function spanDamageWords(d: SpanDamage, kind: DisputedSpan["kind"]): string {
  const counts = `${d.on} on, ${d.off} off`;
  if (!d.on && !d.off) return `damage over that span: no hit of the holder decides it`;
  if (d.on && !d.off) return `damage over that span: ${counts}: on in the game${kind === "past" ? ", the export stopped listing it (a listing gap, not the game's end)" : ": the replay's end is early"}`;
  if (d.off && !d.on) return `damage over that span: ${counts}: off in the game${kind === "past" ? ": the replay keeps it too long" : ", though listed"}`;
  return `damage over that span: ${counts} (last on ${s(d.lastOn as number)}, first off ${s(d.firstOff as number)})`;
}

/** `replay --kit-buff <spec> --against-lanes`: a kit buff's logged runs at an operator against the replay's windows. */
export function lanePairLines(data: GameData, fx: LogFixture, replay: BuffReplay, spec: string, f: ViewFilter, sides?: DamageSides): string[] {
  data = fixtureData(data, fx);
  const k = kitLanes(data, fx, replay, spec, f, sides);
  return ["", kitLanesHead(data, k), ...kitLanesRows(k)];
}

/** kitLanes' summary line. */
export function kitLanesHead(data: GameData, k: KitLanes): string {
  const { pairs, ends, median: mid } = k;
  const paired = pairs.filter((p) => p.logged !== null && p.replay !== null).length;
  const differ = ends.filter((e) => e?.differ).length;
  const read = k.damage.filter((d) => d !== null) as SpanDamage[];
  const damageText = read.length ? `; by damage over those spans (the holder's hits that fit only one way): ${read.filter((d) => d.on && !d.off).length} on, ${read.filter((d) => d.off && !d.on).length} off, ${read.filter((d) => d.on && d.off).length} mixed, ${read.filter((d) => !d.on && !d.off).length} undecided` : "";
  return `${k.buff} at ${label(data, k.operator)}: the log's runs (since; its logged names ${k.logged.join(", ") || "none"}) against the replay's windows that start a chain (a refresh keeps the log's since; one where the log starts a run of its own starts one too), nearest start within ${LANE_PAIR_MS / 1000} s; ${paired} paired${mid !== undefined ? `, median log − replay ${mid >= 0 ? "+" : ""}${s(mid)} s` : ""}, ${pairs.filter((p) => p.replay === null).length} log only, ${pairs.filter((p) => p.logged === null).length} replay only; each side's end (the log's last listing and its next hit without it, the replay chain's end and why), ${differ} pair(s) whose ends differ by more than ${LANE_END_MS} ms${damageText}`;
}

/** kitLanes' line per pair, with each side's ends and, where they differ, the disputed span's damage. */
export function kitLanesRows(k: KitLanes): string[] {
  const endText = (e: LaneEnds | null, d: SpanDamage | null) => {
    if (!e) return "";
    const log = e.log ? `log last listed ${s(e.log.last)}${e.log.unlisted !== null ? `, unlisted from ${s(e.log.unlisted)}` : ", listed to the fight's end"}` : "";
    const rep = e.replay ? `replay to ${e.replay.end === Infinity ? "the end" : s(e.replay.end)} (${e.replay.why})` : "";
    return `; ends: ${[log, rep].filter(Boolean).join("; ")}${e.differ ? `  ← ENDS DIFFER: ${e.differ}${d && e.span ? `; ${spanDamageWords(d, e.span.kind)}` : ""}` : ""}`;
  };
  return k.pairs.map((p, i) => (p.logged !== null && p.replay !== null ? `  ${s(p.logged).padStart(7)}  log since ${s(p.logged)}, replay from ${s(p.replay)} (${p.logged - p.replay >= 0 ? "+" : ""}${s(p.logged - p.replay)} s)` : p.logged !== null ? `  ${s(p.logged).padStart(7)}  log since ${s(p.logged)}, no replay window near` : `  ${s(p.replay as number).padStart(7)}  replay from ${s(p.replay as number)}, no logged run near`) + endText(k.ends[i] ?? null, k.damage[i] ?? null));
}

/** How far (ms) the replay's end may fall outside the log's last listing and its next hit without the buff and still agree (laneEnds). */
export const LANE_END_MS = 300;

/** A lane pair's ends (laneEnds): the log's run (last listed hit, next hit without it) and the replay's chain (its last window's end, why). */
export interface LaneEnds {
  readonly log: { readonly last: number; readonly unlisted: number | null } | null;
  readonly replay: { readonly end: number; readonly why: string } | null;
  /** Why the two ends differ (the replay's end before the log's last listing, or past its next hit without it, by more than LANE_END_MS); absent: they agree or a side is missing. */
  readonly differ?: string;
  /** With `differ`: the span the two sides dispute (ms): "past" the replay's end past the log's next hit without it, "early" the replay's end before the log's last listing. */
  readonly span?: DisputedSpan;
}

/** A lane pair's disputed span (LaneEnds.span), ms. */
export interface DisputedSpan {
  readonly from: number;
  readonly to: number;
  readonly kind: "past" | "early";
}

/**
 * Each side's end of a lane pair (round 19, the Camille report point 4: `--against-lanes` paired starts only, and the
 * question was where each run ends): the log's run with that since (its last listed hit, the next hit of its holder
 * without it), the replay's chain from that window (each refresh followed: KitWindow.replaces) to its last window's end
 * and why it ended (ran out; ended early: a purge, a use, a target loss or a cut; the fight's end).
 */
export function laneEnds(p: LanePair, runs: readonly Pick<BuffLane, "since" | "firstListed" | "lastListed" | "nextUnlisted">[], windows: readonly KitWindow[]): LaneEnds | null {
  const mine = p.logged === null ? [] : runs.filter((l) => (l.since ?? l.firstListed) === p.logged);
  const last = mine.length ? mine.reduce((a, b) => (b.lastListed > a.lastListed ? b : a)) : null;
  // A refresh the log shows as a run of its own (a new since there) ends this pair's chain.
  const otherStarts = runs.map((l) => l.since ?? l.firstListed).filter((t) => t !== p.logged);
  let w = p.replay === null ? undefined : windows.find((x) => x.start === p.replay);
  let refreshed: number | undefined;
  for (let next = w && windows.find((x) => x.replaces === w?.start); w && next; next = windows.find((x) => x.replaces === w?.start)) {
    const at = next.start;
    if (otherStarts.some((t) => Math.abs(t - at) <= LANE_END_MS)) {
      refreshed = at;
      break;
    }
    w = next;
  }
  const log = last ? { last: last.lastListed, unlisted: last.nextUnlisted } : null;
  const rep = w ? { end: refreshed ?? w.end, why: refreshed !== undefined ? "refreshed where the log starts its next run" : w.end === Infinity ? "to the fight's end" : w.expired ? "ran out" : "ended early: a purge, a use, a target loss or a cut" } : null;
  if (!log && !rep) return null;
  let differ: string | undefined;
  let span: DisputedSpan | undefined;
  if (log && rep) {
    if (rep.end < log.last - LANE_END_MS) {
      differ = `the replay's end comes ${s(log.last - rep.end)} s before the log's last listing`;
      span = { from: rep.end, to: log.last, kind: "early" };
    } else if (log.unlisted !== null && rep.end > log.unlisted + LANE_END_MS) {
      differ = `the replay keeps it ${rep.end === Infinity ? "to the end" : `${s(rep.end - log.unlisted)} s`} past the log's next hit without it`;
      // The span starts just before the next hit without it, so that hit is read too.
      span = { from: log.unlisted - 1, to: rep.end, kind: "past" };
    }
  }
  return { log, replay: rep, ...(differ && span ? { differ, span } : {}) };
}

/**
 * `zmdlogs kit-lanes --kit-buff owner:id[@op] … <fixture…|--all>` (round 32, the round-33-arcane report point 3):
 * kitLanes over many fights, one replay per fight for every buff named, the logs whose team has none of the buffs'
 * holders left out. Per fight and buff a line of counts, the pairs whose ends differ or that pair with nothing (every
 * pair with `verbose`), then per buff the totals over the fights. Development logs only (DevFixture). `kept`: a
 * fight's DamageSidesRecord where measure kept one (damageclock.ts keptDamage; the CLI reads them), read in place of
 * its replay.
 */
export function kitLanesView(data: GameData, logs: readonly DevFixture[], specs: readonly string[], opts: { readonly assume?: Readonly<Record<string, string>>; readonly verbose?: boolean; readonly progress?: (line: string) => void; readonly kept?: (d: DevFixture) => DamageSidesRecord | undefined } = {}): string {
  const assume = opts.assume ?? {};
  const holderOf = (spec: string) => spec.split("@")[1] ?? spec.split(":")[0] ?? "";
  const totals = new Map<string, { fights: number; paired: number; logOnly: number; replayOnly: number; differ: number; on: number; off: number; mixed: number; none: number }>(specs.map((x) => [x, { fights: 0, paired: 0, logOnly: 0, replayOnly: 0, differ: 0, on: 0, off: 0, mixed: 0, none: 0 }]));
  const out = [
    `Each kit buff's logged runs against the replay's windows per fight (replay --kit-buff … --against-lanes' summary: pairs by start within ${LANE_PAIR_MS / 1000} s, ends differing by more than ${LANE_END_MS} ms), and where they differ the holder's hits over the disputed span read by their damage (a hit that fits ±1 only with the buff, or only without it: "on" past the log's listing is the export's gap, not the game's end)${Object.keys(assume).length ? ` (under ${Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ")})` : ""}; times in s`,
  ];
  const blocks = new Map<string, string[]>(specs.map((x) => [x, []]));
  for (const d of logs) {
    const mine = specs.filter((x) => d.fx.team.some((b) => b.operator === holderOf(x)));
    if (!mine.length) continue;
    const fd = fixtureData(data, d.fx);
    const record = opts.kept?.(d);
    let replay: Pick<BuffReplay, "kitWindows">;
    let sides: DamageSides;
    if (record) {
      const k = keptDamage(record, d.fx);
      [replay, sides] = [k.windows, k.sides];
    } else {
      opts.progress?.(`kit-lanes ${d.short}`);
      const placement = placeHits(fd, d.fx, assume);
      const made = logBuffReplay(fd, d.fx, placement, Object.keys(assume).length ? { assume } : {}).replay;
      [replay, sides] = [made, damageSides(fd, d.fx, made, placement)];
    }
    for (const spec of mine) {
      const k = kitLanes(fd, d.fx, replay, spec, {}, sides);
      const t = totals.get(spec) as NonNullable<ReturnType<typeof totals.get>>;
      const paired = k.pairs.filter((p) => p.logged !== null && p.replay !== null).length;
      const logOnly = k.pairs.filter((p) => p.replay === null).length;
      const replayOnly = k.pairs.filter((p) => p.logged === null).length;
      const differ = k.ends.filter((e) => e?.differ).length;
      const read = k.damage.filter((x): x is SpanDamage => x !== null);
      const on = read.filter((x) => x.on && !x.off).length;
      const off = read.filter((x) => x.off && !x.on).length;
      const mixed = read.filter((x) => x.on && x.off).length;
      const none = read.filter((x) => !x.on && !x.off).length;
      Object.assign(t, { fights: t.fights + 1, paired: t.paired + paired, logOnly: t.logOnly + logOnly, replayOnly: t.replayOnly + replayOnly, differ: t.differ + differ, on: t.on + on, off: t.off + off, mixed: t.mixed + mixed, none: t.none + none });
      const rows = kitLanesRows(k).filter((_, i) => opts.verbose || k.ends[i]?.differ || k.pairs[i]?.logged === null || k.pairs[i]?.replay === null);
      (blocks.get(spec) as string[]).push(`  ${d.short}: ${paired} paired${k.median !== undefined ? ` (median log − replay ${k.median >= 0 ? "+" : ""}${s(k.median)} s)` : ""}, ${logOnly} log only, ${replayOnly} replay only, ${differ} ends differ${read.length ? ` (by damage: ${on} on, ${off} off, ${mixed} mixed, ${none} undecided)` : ""}`, ...rows.map((r) => `  ${r}`));
    }
  }
  for (const spec of specs) {
    const t = totals.get(spec) as NonNullable<ReturnType<typeof totals.get>>;
    const [buff, at] = spec.split("@") as [string, string | undefined];
    out.push("", `${buff} at ${label(data, at ?? buff.split(":")[0] ?? "")}: ${t.fights} fight(s); ${t.paired} paired, ${t.logOnly} log only, ${t.replayOnly} replay only; ${t.differ} pair(s) whose ends differ, by damage over their spans ${t.on} on, ${t.off} off, ${t.mixed} mixed, ${t.none} undecided`);
    const b = blocks.get(spec) as string[];
    out.push(...(b.length ? b : ["  no development log here has its holder in the team"]));
  }
  return out.join("\n");
}
