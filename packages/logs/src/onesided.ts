// The fight totals' one-sided landings by kind (2026-11-23, one-sided round): every replay-only landing and every
// log-only hit of a fight's totals (enginecheck.ts fightTotals) classified by what it is (operator, skill kind, hit
// key, nature: a kit hit, a trigger's hit, a burst, a reaction, a Combustion tick, a physical status) and where it
// sits (paired with an opposite-side landing of its operator nearby, the fight's end, an away stretch's edge, its
// cast's logged hits, the replay's reason for having no landing), with flags (inside a slow-down, near a cast the
// replay made as a cut, past the operator's next logged cast). `zmdlogs totals --kinds` ranks them over the
// development logs; measure gives the hold-outs' means by kind only (never per log). The hold-outs' totals error is
// mostly one-sided (12 of 13: replay-only 7.3%, log-only 6.2%, |matched| 2.5%): this says which landings.

import { Attr, effectiveKit, FPS, kitHitEntries, parseReactionEvent, resolveValue, type GameData, type KitHit, type LandedHit } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { ONE_SIDED } from "./replaykeys.ts";
import { fixtureData } from "./fixturedata.ts";
import type { TeamBuffNames, TotalPart } from "./enginecheck.ts";

/** How near (ms) a replay-only landing and a log-only hit of one operator pair as twins: one hit, keyed or placed apart. */
export const TWIN_MS = 1500;
/** Twins whose values are within this factor of each other are "like" (a key or path apart), else "other" (a different hit nearby). */
const TWIN_LIKE = 1.5;
/** Landings further apart in value than this factor aren't twins (a tiny arrow can't stand for a burst). */
const TWIN_MAX = 3;
/** How near the log's last hit (ms) a one-sided landing counts as the fight's end. */
const END_MS = 1500;
/** How near an away stretch's edge (ms) a one-sided landing counts as at it. */
const AWAY_EDGE_MS = 1000;
/** How far (ms) the replay may have dealt a logged status hit its operator has no landing for (OneSided.context). */
const STATUS_NEAR_MS = 5000;
/** How far before a one-sided landing (ms) a cast the replay made as a cut of its operator's running cast counts. */
const CUT_MS = 1000;

/** What a one-sided landing is: a kit skill's hit, a trigger's hit, Fixed DMG, or a status event of the enemy's. */
export type OneSidedNature = "kit hit" | "trigger hit" | "fixed" | "burst" | "reaction" | "tick" | "physical" | "uncovered";

/** One one-sided landing of a fight's totals (TotalsComparison.oneSided). */
export interface OneSided {
  readonly side: "replay" | "log";
  readonly operator: string;
  /** ms. */
  readonly t: number;
  /** The damage it puts on its side: + a replay-only landing's, − a log-only hit's value. */
  readonly damage: number;
  /** The replay's `skillId hitId`, or the log's event. */
  readonly key: string;
  /** The kit skill's kind (basic, battle, combo, ultimate…), `status` for an enemy status's event, `trigger`, `uncovered`. */
  readonly skill: string;
  readonly nature: OneSidedNature;
  /**
   * Where it sits, the first that applies: `unread` (a logged hit whose own landing counted without it: no primary
   * reading), `twin like` / `twin other` (paired with an opposite-side landing of its operator within TWIN_MS, values
   * within TWIN_LIKE, or within TWIN_MAX), `twin uncounted (<why>)` (a log-only hit with such a landing the totals left
   * out); then a replay-only landing's cast: `no cast` (a trigger's or a status's), `cast unlogged` (none of its landings stands for a logged hit), `cast tail` (after its last logged one),
   * `cast head` (before its first), `cast gap` (between two); a log-only hit's: the replay's reason for no landing
   * (BuffReplay.landing / statusLanding), or `landed, not counted`.
   */
  readonly context: string;
  /**
   * `stop` inside a slow-down the replay applied; `cut` within CUT_MS after a cast made as a cut (CastFlag cuts / inside)
   * of its operator; `next cast` past its operator's next logged cast after its own cast began (replay only); `end`
   * within END_MS of the log's last hit; `away` within AWAY_EDGE_MS of a stretch without logged hits (or in it), with
   * `away before`, `away after` or `away inside` (round 53); `kill` after a logged kill before the fight's end (enginecheck.ts killGaps: after a capped hit, before the next
   * logged hit; round 18, the replay-only report point 4: 9c6e's and 6339's mid-fight kills showed only in a jq dump).
   */
  readonly flags: readonly string[];
  /** Its twin's time and key (twin contexts); `stopAt`: where the row has a `stop`, the twin's place against it (ms from its start, − before). */
  readonly twin?: { readonly t: number; readonly key: string; readonly damage: number; readonly stopAt?: number };
  /** The slow-down it sits in, where it is flagged `stop` (OneSidedStop). */
  readonly stop?: OneSidedStop;
  /**
   * A replay-only row's own kit effects, what the log shows of each and the owner's whiff verdict (ownEffects below; round
   * 36 of the friction rounds, the round-38-several-targets report point 1): `zmdlogs totals --whiffs`. A describing
   * field: no share or snapshot key reads it.
   */
  readonly own?: OwnEffects;
  /** A replay-only row's same hit in the fight's other casts (OneSidedSiblings): where the row has a cast. A describing field. */
  readonly siblings?: OneSidedSiblings;
  /**
   * A replay-only row the totals left out by its damage (round 49: `whiff`, whiffsLeftOut): not a part of the simulated
   * total, so no share, kind or ranking counts it (countedOneSided); the whiff views and whiffShares show it.
   */
  readonly leftOut?: "whiff";
}

/**
 * How a replay-only row's hit fared in the fight's other casts (the round-63-laevatain-wulfgard report point 3: a `cast
 * gap` dot of Laevatain's said nothing of her other casts until two replay windows were compared): the casts of the
 * same operator and skill, other than the row's own, whose replay made a landing of the same hit id (their path reaches
 * it: a cast whose jump skipped the hit has none, so it isn't counted); `landsAll` those whose every landing of it stood
 * for a logged hit; over their landings of it, `landed` (stood for a logged hit), `replayOnly` (counted without one),
 * the rest the totals left out. Siblings that land it name a miss of this cast (scatter, a whiff by position); siblings
 * that miss it too a kit or path error a simulation reads. A describing field: no share or snapshot key reads it.
 */
export interface OneSidedSiblings {
  readonly casts: number;
  readonly landsAll: number;
  readonly landings: number;
  readonly landed: number;
  readonly replayOnly: number;
}

/** A OneSidedSiblings in words: "other casts: 9 of 9 land it (27 of 27 landings matched)". */
export function siblingsWords(s: OneSidedSiblings): string {
  if (s.casts === 0) return "other casts: none reaches this hit";
  const rest = s.landings - s.landed - s.replayOnly;
  return `other casts: ${s.landsAll} of ${s.casts} land it (${s.landed} of ${s.landings} landings matched, ${s.replayOnly} replay-only${rest ? `, ${rest} left out of the totals` : ""})`;
}

/** The rows of a fight's one-sided landings the simulated total counts (OneSided.leftOut: a left-out whiff's row isn't one). */
export function countedOneSided<T extends Pick<OneSided, "leftOut">>(rows: readonly T[]): T[] {
  return rows.filter((x) => x.leftOut === undefined);
}

/**
 * The slow-down a `stop`-flagged one-sided landing sits in (round 35, the round-37-one-sided report point 2: a probe
 * replayed every log to learn that 65 of 73 twin-like logged hits come 0.1–0.9 s into a combo slow-down): its start and
 * end (ms), the operator it doesn't hold (`owner`: its caster, null for none), the kind of the skill that made it
 * (`ultimate`, `combo`, … from the owner's latest cast at or before its start; `slow-down` where none is known), that
 * skill (`skill`), and the row's place in it (`at`, ms from its start). A describing field: the totals' JSON rows
 * (`zmdlogs totals --all --json`, development logs only) carry it; no share or snapshot key reads it.
 */
export interface OneSidedStop {
  readonly start: number;
  readonly end: number;
  readonly owner: string | null;
  readonly kind: string;
  readonly skill?: string;
  readonly at: number;
}

/** A part of the simulated total with its landing (fightTotals' own), as the classification reads it. */
export interface CountedLanding {
  readonly landing: LandedHit;
  readonly logged?: LogHit;
  readonly damage: number;
}

const msOf = (f: number) => (f * 1000) / FPS;

/** A replay landing's skill kind and nature. */
function replayKind(data: GameData, fx: LogFixture, l: LandedHit): { skill: string; nature: OneSidedNature } {
  if (l.skillId.startsWith("reaction:")) return { skill: "status", nature: natureOfReaction(l.skillId.slice("reaction:".length)) };
  const build = fx.team.find((b) => b.operator === l.operator);
  const kit = build ? effectiveKit(data, build) : undefined;
  const s = kit?.skills.find((x) => x.skillId === l.skillId);
  const nature: OneSidedNature = l.fixed ? "fixed" : l.cast === undefined ? "trigger hit" : "kit hit";
  return { skill: l.cast === undefined ? "trigger" : (s?.kind ?? "none"), nature };
}

function natureOfReaction(kind: string): OneSidedNature {
  return kind === "burst" ? "burst" : kind === "reaction" ? "reaction" : kind === "combustionTick" ? "tick" : "physical";
}

/** A logged hit's skill kind and nature (its event in its operator's kit). */
function loggedKind(data: GameData, fx: LogFixture, h: LogHit): { skill: string; nature: OneSidedNature } {
  const r = parseReactionEvent(h.event);
  if (r) return { skill: "status", nature: natureOfReaction(r.kind) };
  const build = fx.team.find((b) => b.operator === h.operator);
  const kit = build ? effectiveKit(data, build) : undefined;
  const s = kit?.skills.find((x) => x.hits.some((y) => y.events.includes(h.event)));
  if (s) return { skill: s.kind, nature: s.hits.find((y) => y.events.includes(h.event))?.fixedDamage ? "fixed" : "kit hit" };
  const t = kit?.triggers.flatMap((tr) => tr.do).find((a) => a.kind === "hits" && a.hits.some((y) => y.events.includes(h.event)));
  if (t) return { skill: "trigger", nature: "trigger hit" };
  return { skill: "uncovered", nature: "uncovered" };
}

/**
 * Every one-sided landing of a fight's totals, classified (OneSided): `counted` the simulated total's parts with their
 * landings, `uncounted` the replay's landings the totals left out and why (absent, away, after the kill, past the log's
 * end), `away` the away stretches (ms); `names` (the check's TeamBuffNames): each replay-only row's own effects
 * (OneSided.own).
 */
export function oneSidedLandings(
  data: GameData,
  fx: LogFixture,
  replay: BuffReplay,
  counted: readonly CountedLanding[],
  away: readonly { readonly from: number; readonly to: number }[],
  uncounted: ReadonlyMap<LandedHit, string>,
  kills: readonly { readonly from: number; readonly to: number }[] = [],
  names?: TeamBuffNames,
): OneSided[] {
  data = fixtureData(data, fx);
  return oneSidedRows(data, fx, replay, counted, away, uncounted, kills, names).map((x) => x.row);
}

/** oneSidedLandings' rows, each with its replay landing (a replay-only row's; none for a log-only hit): whiffsLeftOut reads them. */
export function oneSidedRows(
  data: GameData,
  fx: LogFixture,
  replay: BuffReplay,
  counted: readonly CountedLanding[],
  away: readonly { readonly from: number; readonly to: number }[],
  uncounted: ReadonlyMap<LandedHit, string>,
  kills: readonly { readonly from: number; readonly to: number }[] = [],
  names?: TeamBuffNames,
): { readonly row: OneSided; readonly landing?: LandedHit }[] {
  data = fixtureData(data, fx);
  const standsFor = new Set(counted.flatMap((p) => (p.logged ? [p.logged] : [])));
  const byLanding = new Map(counted.map((p) => [p.landing, p]));
  const lastLogged = fx.hits.reduce((m, h) => Math.max(m, h.t), 0);
  // The casts' landings standing for logged hits (frames), to place a replay-only landing in its cast.
  const castLogged = new Map<number, number[]>();
  const castFirst = new Map<number, number>();
  for (const p of counted) {
    const k = p.landing.cast;
    if (k === undefined) continue;
    castFirst.set(k, Math.min(castFirst.get(k) ?? Infinity, p.landing.frame));
    if (p.logged) castLogged.set(k, [...(castLogged.get(k) ?? []), p.landing.frame]);
  }
  for (const l of replay.hits) if (l.cast !== undefined) castFirst.set(l.cast, Math.min(castFirst.get(l.cast) ?? Infinity, l.frame));
  const logCasts = fx.casts ?? [];
  const stops = replay.appliedStops;
  const inStop = (t: number) => stops.some((s) => msOf(s.start) <= t && t < msOf(s.start + s.scales.length) && s.scales.some((x) => x < 1));
  // The stop a row sits in (the latest-starting one that holds it), described (OneSidedStop).
  let made: readonly { readonly frame: number; readonly operator: string; readonly skill: string }[] | undefined;
  const castsMade = () => (made ??= replay.stateAt(Math.max(0, ...replay.hits.map((h) => h.frame)))?.casts ?? []);
  const stopOf = (t: number): Omit<OneSidedStop, "at"> | undefined => {
    const s = stops.filter((x) => msOf(x.start) <= t && t < msOf(x.start + x.scales.length) && x.scales.some((v) => v < 1)).sort((a, b) => b.start - a.start)[0];
    if (!s) return undefined;
    const cast = s.operator === null ? undefined : castsMade().filter((c) => c.operator === s.operator && c.frame <= s.start).sort((a, b) => b.frame - a.frame)[0];
    const build = cast ? fx.team.find((b) => b.operator === cast.operator) : undefined;
    const kind = s.ultimate ? "ultimate" : cast && build ? (effectiveKit(data, build)?.skills.find((k) => k.skillId === cast.skill)?.kind ?? "slow-down") : "slow-down";
    return { start: Math.round(msOf(s.start)), end: Math.round(msOf(s.start + s.scales.length)), owner: s.operator, kind, ...(cast ? { skill: cast.skill } : {}) };
  };
  const nearCut = (op: string, t: number) => replay.castFlags.some((x) => x.kind !== "forced" && x.cast.operator === op && msOf(x.frame) <= t && t - msOf(x.frame) <= CUT_MS);
  const items: { side: "replay" | "log"; operator: string; t: number; damage: number; key: string; skill: string; nature: OneSidedNature; context?: string; flags: string[]; twin?: OneSided["twin"]; landing?: LandedHit; hit?: LogHit }[] = [];
  for (const p of counted) {
    if (p.logged) continue;
    const l = p.landing;
    const t = msOf(l.frame);
    const flags: string[] = [];
    if (inStop(t)) flags.push("stop");
    if (nearCut(l.operator, t)) flags.push("cut");
    const first = l.cast !== undefined ? castFirst.get(l.cast) : undefined;
    if (first !== undefined && logCasts.some((c) => c.operator === l.operator && c.t > msOf(first) + 100 && c.t <= t)) flags.push("next cast");
    items.push({ side: "replay", operator: l.operator, t, damage: p.damage, key: `${l.skillId} ${l.hitId}`, ...replayKind(data, fx, l), flags, landing: l });
  }
  for (const h of fx.hits) {
    if (standsFor.has(h)) continue;
    const flags: string[] = [];
    if (inStop(h.t)) flags.push("stop");
    if (nearCut(h.operator, h.t)) flags.push("cut");
    items.push({ side: "log", operator: h.operator, t: h.t, damage: -h.value, key: h.event, ...loggedKind(data, fx, h), flags, hit: h });
  }
  // A logged hit whose own landing counted without it (no primary reading): both sides are one hit.
  for (const x of items) {
    if (x.side !== "log" || !x.hit) continue;
    const l = parseReactionEvent(x.hit.event) ? replay.statusLanding(x.hit) : replay.landing(x.hit);
    if ("unknown" in l) {
      x.context = `${ONE_SIDED.noLandingPrefix}${l.unknown}`;
      // A status the replay didn't deal near the hit: whether it dealt it later or sooner (its operator's, within
      // STATUS_NEAR_MS), by another operator near the hit, or not at all.
      const r = parseReactionEvent(x.hit.event);
      if (r) {
        const t = x.hit.t;
        const same = replay.hits.filter((y) => y.skillId === `reaction:${r.kind}` && Math.abs(msOf(y.frame) - t) <= STATUS_NEAR_MS);
        x.context += same.some((y) => y.operator === x.operator) ? ` (dealt within ${STATUS_NEAR_MS / 1000} s)` : same.some((y) => Math.abs(msOf(y.frame) - t) <= TWIN_MS) ? " (dealt by another operator)" : ` (none within ${STATUS_NEAR_MS / 1000} s)`;
      }
      continue;
    }
    const part = byLanding.get(l);
    if (part && !part.logged) {
      x.context = ONE_SIDED.unread;
      const r = items.find((y) => y.side === "replay" && y.landing === l);
      if (r) {
        r.context = ONE_SIDED.unread;
        r.twin = { t: x.t, key: x.key, damage: x.damage };
        x.twin = { t: r.t, key: r.key, damage: r.damage };
      }
    } else x.context = part ? ONE_SIDED.teammate : `landed, not counted${uncounted.has(l) ? ` (${uncounted.get(l)})` : ""}`;
  }
  // Twins: one to one, like values first, then nearest.
  const pairs: { r: (typeof items)[number]; h: (typeof items)[number]; like: boolean; dt: number }[] = [];
  for (const r of items)
    if (r.side === "replay" && r.context !== ONE_SIDED.unread)
      for (const h of items)
        if (h.side === "log" && h.context !== ONE_SIDED.unread && h.operator === r.operator && Math.abs(h.t - r.t) <= TWIN_MS) {
          const ratio = r.damage / -h.damage;
          if (ratio > TWIN_MAX || ratio < 1 / TWIN_MAX) continue;
          pairs.push({ r, h, like: ratio <= TWIN_LIKE && ratio >= 1 / TWIN_LIKE, dt: Math.abs(h.t - r.t) });
        }
  pairs.sort((a, b) => Number(b.like) - Number(a.like) || a.dt - b.dt);
  const paired = new Set<object>();
  for (const p of pairs) {
    if (paired.has(p.r) || paired.has(p.h)) continue;
    paired.add(p.r);
    paired.add(p.h);
    const ctx = p.like ? ONE_SIDED.twinLike : ONE_SIDED.twinOther;
    p.r.context = ctx;
    p.h.context = ctx;
    p.r.twin = { t: p.h.t, key: p.h.key, damage: p.h.damage };
    p.h.twin = { t: p.r.t, key: p.r.key, damage: p.r.damage };
  }
  // A log-only hit with no twin among the counted landings may have one the totals left out (after the kill, away):
  // `twin uncounted (<why>)`, the nearest of its operator's within TWIN_MS and TWIN_MAX.
  const spare = [...uncounted].filter(([l]) => l.exact > 0);
  const usedSpare = new Set<LandedHit>();
  for (const h of items) {
    if (h.side !== "log" || h.context === ONE_SIDED.unread || h.context?.startsWith("twin") || h.context?.startsWith("landed")) continue;
    let best: [LandedHit, string] | undefined;
    for (const [l, why] of spare) {
      if (usedSpare.has(l) || l.operator !== h.operator || Math.abs(msOf(l.frame) - h.t) > TWIN_MS) continue;
      const ratio = l.exact / -h.damage;
      if (ratio > TWIN_MAX || ratio < 1 / TWIN_MAX) continue;
      if (!best || Math.abs(msOf(l.frame) - h.t) < Math.abs(msOf(best[0].frame) - h.t)) best = [l, why];
    }
    if (!best) continue;
    usedSpare.add(best[0]);
    h.context = `twin uncounted (${best[1]})`;
    h.twin = { t: msOf(best[0].frame), key: `${best[0].skillId} ${best[0].hitId}`, damage: best[0].exact };
  }
  for (const x of items) {
    if (x.t >= lastLogged - END_MS) x.flags.push("end");
    const aw = away.find((w) => Math.abs(x.t - w.from) <= AWAY_EDGE_MS || Math.abs(x.t - w.to) <= AWAY_EDGE_MS || (x.t > w.from && x.t < w.to));
    // Which side of the stretch (round 53: the hold-outs' stage fights' cast tails sit by one): its last logged hit
    // or before (`away before`), its first after or later (`away after`), between (`away inside`).
    if (aw) x.flags.push("away", x.t <= aw.from ? "away before" : x.t >= aw.to ? "away after" : "away inside");
    if (kills.some((w) => x.t > w.from && x.t < w.to)) x.flags.push("kill");
    if (x.context === ONE_SIDED.unread || x.context?.startsWith("twin")) continue;
    if (x.side === "replay" && x.landing) {
      const l = x.landing;
      const logged = l.cast !== undefined ? (castLogged.get(l.cast) ?? []) : [];
      x.context =
        l.cast === undefined ? ONE_SIDED.noCast
        : logged.length === 0 ? ONE_SIDED.castUnlogged
        : logged.every((f) => f < l.frame) ? ONE_SIDED.castTail
        : logged.every((f) => f > l.frame) ? ONE_SIDED.castHead
        : ONE_SIDED.castGap;
    }
  }
  // Each operator's skill and hit id: per cast, its landings of that hit and how each fared (OneSidedSiblings).
  const sameHit = new Map<string, Map<number, { landings: number; landed: number; replayOnly: number }>>();
  const hitKey = (l: LandedHit) => `${l.operator} ${l.skillId} ${l.hitId}`;
  for (const l of replay.hits) {
    if (l.cast === undefined) continue;
    const byCast = sameHit.get(hitKey(l)) ?? new Map<number, { landings: number; landed: number; replayOnly: number }>();
    sameHit.set(hitKey(l), byCast);
    const c = byCast.get(l.cast) ?? { landings: 0, landed: 0, replayOnly: 0 };
    byCast.set(l.cast, c);
    const p = byLanding.get(l);
    c.landings++;
    if (p?.logged) c.landed++;
    else if (p) c.replayOnly++;
  }
  const siblingsOf = (l: LandedHit): OneSidedSiblings | undefined => {
    if (l.cast === undefined) return undefined;
    const others = [...(sameHit.get(hitKey(l)) ?? new Map<number, { landings: number; landed: number; replayOnly: number }>())].filter(([k]) => k !== l.cast).map(([, c]) => c);
    return { casts: others.length, landsAll: others.filter((c) => c.landed === c.landings).length, landings: others.reduce((s, c) => s + c.landings, 0), landed: others.reduce((s, c) => s + c.landed, 0), replayOnly: others.reduce((s, c) => s + c.replayOnly, 0) };
  };
  return items.map(({ landing, hit: _h, context, twin, ...x }) => {
    const stop = x.flags.includes("stop") ? stopOf(x.t) : undefined;
    const twinAt = twin && stop ? { ...twin, stopAt: Math.round(twin.t - stop.start) } : twin;
    const own = names && landing && x.side === "replay" ? ownEffects(data, fx, names, landing) : undefined;
    const siblings = landing && x.side === "replay" ? siblingsOf(landing) : undefined;
    const row: OneSided = { ...x, context: context ?? "?", ...(twinAt ? { twin: twinAt } : {}), ...(stop ? { stop: { ...stop, at: Math.round(x.t - stop.start) } } : {}), ...(own ? { own } : {}), ...(siblings ? { siblings } : {}) };
    return landing ? { row, landing } : { row };
  });
}

/** How far before a landing (ms) a draw on the chance stream the log doesn't decide, by its operator, may have made it (whiffsLeftOut). */
const ROLL_MS = 5000;

/** The contexts of a replay-only row whose cast stands for logged hits elsewhere (OneSided.context): the cast happened. */
const IN_A_LOGGED_CAST: ReadonlySet<string> = new Set([ONE_SIDED.castGap, ONE_SIDED.castTail, ONE_SIDED.castHead]);

/**
 * The replay-only landings the totals leave out as whiffs (round 49, the owner: "do we still count missed hits as
 * errors? ... not, unless there's a serious chance it hides real errors"; replay assumption totals-whiffs `left-out`).
 * A row whose own effects the log lacks at its time (ownEffects: the owner's whiff verdict) is a miss the totals leave
 * out only where nothing else explains it. It stays counted where it may be the replay's error rather than the enemy's
 * move, each a rule decided on the development logs (docs/open-problems.md "Missed hits"):
 * - a twin (`twin like`, `twin other`, `unread`): its effects are its logged twin's, a placement error (Li Zhiyan's
 *   combo booms 0.2–1 s off their logged ones in nine fights, Pogranichnik's Decisive Assault in a9d7 and c4f3);
 * - a trigger's (`no cast`: a trigger, an entity, a status): a trigger firing more often than the game's is the kit's
 *   error and reads the same (Li Zhiyan's booms in c77c, d7fb and f4d7, Purrchena's gifts in 04d4 and 99fb, the
 *   physical gear proc in d4fb, Si's mark burst in cb92);
 * - one of a cast none of whose landings stands for a logged hit (`cast unlogged`): the log confirms the press nowhere
 *   (2ffa's two Endministrator ultimates placed from buff_common_originum_frozen);
 * - one a logged hit of its operator within TWIN_MS fits (within TWIN_LIKE) better than the landing that hit is matched
 *   to: that hit is likely its own, the match the error (9d9b 53.40 s, Zhuang Fangyi's 9-Sunderblade final against the
 *   logged final matched to an 8th strike; c4f3 109.33 s, Pogranichnik's second battle-skill hit);
 * - one its operator's draw on the chance stream the log doesn't decide may have made (BuffReplay.rolls, within
 *   ROLL_MS before it): the miss may be a wrong roll (ad7f 13.73 s, Alesh's Rare Fin slam beside the logged plain slam).
 */
export function whiffsLeftOut(replay: Pick<BuffReplay, "rolls">, rows: readonly { readonly row: OneSided; readonly landing?: LandedHit }[], counted: readonly CountedLanding[]): Set<LandedHit> {
  const out = new Set<LandedHit>();
  const near = (a: number, b: number) => a > 0 && b > 0 && Math.abs(Math.log(a / b)) <= Math.log(TWIN_LIKE);
  for (const { row, landing } of rows) {
    if (!landing || row.side !== "replay" || row.own?.verdict !== "whiff" || !IN_A_LOGGED_CAST.has(row.context)) continue;
    const fitsBetter = counted.some(
      (p) => p.logged && p.landing !== landing && p.logged.operator === row.operator && Math.abs(p.logged.t - row.t) <= TWIN_MS && near(p.logged.value, row.damage) && Math.abs(Math.log(p.logged.value / row.damage)) < Math.abs(Math.log(p.logged.value / Math.max(p.damage, 1))),
    );
    if (fitsBetter) continue;
    const rolled = (replay.rolls ?? []).some((r) => !r.logged && r.owner === landing.operator && r.frame <= landing.frame && msOf(landing.frame - r.frame) <= ROLL_MS);
    if (rolled) continue;
    out.add(landing);
  }
  return out;
}

/** One kind's share of a fight's logged total (TotalsShares.kinds): replay-only (+), log-only (−), and the landings. */
export interface KindShare {
  readonly context: string;
  readonly nature: OneSidedNature;
  readonly skill: string;
  readonly replay: number;
  readonly log: number;
  readonly n: number;
  /** Of them with each flag (OneSided.flags), as shares too: `stop`, `cut`, `next cast`. */
  readonly flagged: Readonly<Record<string, number>>;
}

/** One operator's key's share of a fight's logged total (TotalsShares.keys: development logs' views only). */
export interface KeyShare {
  readonly operator: string;
  readonly side: "replay" | "log";
  readonly key: string;
  readonly context: string;
  readonly share: number;
  readonly n: number;
}

/** A fight's one-sided landings summed by kind (context, nature, skill kind) and by operator and key, as % of `logged`. */
export function kindShares(items: readonly OneSided[], logged: number): { readonly kinds: KindShare[]; readonly keys: KeyShare[] } {
  const pct = (x: number) => (logged === 0 ? 0 : (100 * x) / logged);
  const kinds = new Map<string, { context: string; nature: OneSidedNature; skill: string; replay: number; log: number; n: number; flagged: Record<string, number> }>();
  const keys = new Map<string, { operator: string; side: "replay" | "log"; key: string; context: string; share: number; n: number }>();
  for (const x of countedOneSided(items)) {
    const k = `${x.context}|${x.nature}|${x.skill}`;
    const a = kinds.get(k) ?? { context: x.context, nature: x.nature, skill: x.skill, replay: 0, log: 0, n: 0, flagged: {} };
    kinds.set(k, a);
    if (x.side === "replay") a.replay += pct(x.damage);
    else a.log += pct(x.damage);
    a.n++;
    for (const f of x.flags) a.flagged[f] = (a.flagged[f] ?? 0) + pct(Math.abs(x.damage));
    const kk = `${x.operator}|${x.side}|${x.key}|${x.context}`;
    const b = keys.get(kk) ?? { operator: x.operator, side: x.side, key: x.key, context: x.context, share: 0, n: 0 };
    keys.set(kk, b);
    b.share += pct(x.damage);
    b.n++;
  }
  return { kinds: [...kinds.values()], keys: [...keys.values()] };
}

/**
 * Kinds over several fights: each kind's mean share per fight (summed over the fights, ÷ their count), largest gross
 * (replay-only + |log-only|) first, and in how many fights it occurs. The hold-outs' only view (measure): no log named.
 */
export function kindsAggregate(fights: readonly (readonly KindShare[])[], by: (k: KindShare) => string = (k) => `${k.context} · ${k.nature} · ${k.skill}`): { readonly kind: string; readonly replay: number; readonly log: number; readonly fights: number; readonly flagged: Readonly<Record<string, number>> }[] {
  const n = fights.length || 1;
  const out = new Map<string, { kind: string; replay: number; log: number; fights: number; flagged: Record<string, number> }>();
  for (const f of fights) {
    const seen = new Set<string>();
    for (const k of f) {
      const key = by(k);
      const a = out.get(key) ?? { kind: key, replay: 0, log: 0, fights: 0, flagged: {} };
      out.set(key, a);
      a.replay += k.replay / n;
      a.log += k.log / n;
      for (const [fl, v] of Object.entries(k.flagged)) a.flagged[fl] = (a.flagged[fl] ?? 0) + v / n;
      if (!seen.has(key)) a.fights++;
      seen.add(key);
    }
  }
  return [...out.values()].sort((a, b) => b.replay - b.log - (a.replay - a.log));
}

/*
 * A replay-only landing's own kit effects and whether the log shows each (round 36 of the friction rounds, the
 * round-38-several-targets report point 1). The owner's rule (CLAUDE.md, Correctness, round 38): a replay-only hit is a
 * whiff (the enemy moved, out of reach) only by its own kit effects, the Stagger, buffs, debuffs, statuses and SP its
 * kit attaches to it: absent from the log at its time → whiff; present → it landed and only its damage line is
 * missing (a model error); no testable effect of its own → undecided, never a whiff. Another hit's effects prove
 * nothing. Round 38 tabulated this by hand (scratch/whiff.ts) for the several-targets fights: whiff 0 in every fight
 * (docs/open-problems.md, "The per-hit whiff test").
 *
 * What the log can show: a hit's Stagger as a step of its target's logged bar (LogHit.poise: the bar before a hit is
 * `bar + dealt`, so a step between two logged hits that no logged hit dealt is Stagger the log didn't list a hit for),
 * and a kit buff or debuff as a listed lane starting at the hit (LogEffect.since). Inflictions, stacks, SP and energy
 * are listed as unlogged: the log records none of them. A describing field (OneSided.own): no share, verdict or
 * snapshot key reads it.
 */

/** What the log says of one own effect: shown at the hit's time, absent, or nothing it could show (why). */
export type OwnEffectLog = "seen" | "not seen" | "untestable";

/** One effect a replay-only landing's kit hit attaches to it (OwnEffects.effects). */
export interface OwnEffect {
  /** `poise` Stagger, `buff` a kit buff or debuff it applies, `infliction` an arts or physical application, `stack`, `sp`, `energy`. */
  readonly kind: "poise" | "buff" | "infliction" | "stack" | "sp" | "energy";
  /** The amount (poise), the kit buff (`owner:id`), the application's kind, the stack's id. */
  readonly what: string;
  readonly log: OwnEffectLog;
  /** Why it reads so: the bar step seen, the lane's start, "unlogged", "under Stagger", "running before the hit". */
  readonly why: string;
}

/** The three-way verdict of the owner's rule: any effect seen → landed; else any not seen → whiff; else undecided. */
export type WhiffVerdict = "landed" | "whiff" | "undecided";

/** A replay-only landing's own effects and its verdict (OneSided.own). */
export interface OwnEffects {
  readonly effects: readonly OwnEffect[];
  readonly verdict: WhiffVerdict;
}

/** How far before a hit (ms) a listed lane may start and still be its buff (the log's ms against the replay's frame). */
const LANE_BEFORE_MS = 100;
/** How far after a hit (ms) a listed lane may start and still be its buff (9c6e: Liino's 4.13 s hit, her ATK buff since 4.159 s). */
const LANE_AFTER_MS = 400;
/** How long after a hit (ms) a logged hit must come for a listing to be able to show its buff. */
const LISTING_MS = 3000;
/** How far (ms) the logged Stagger records around a hit may be to bracket it. */
const BAR_MS = 5000;
/** A bar step at least this share of the hit's poise is the hit's Stagger; one under 0.5 Stagger is none. */
const STEP_SHARE = 0.5;

/** The verdict of a set of effects (WhiffVerdict). */
export function whiffVerdict(effects: readonly Pick<OwnEffect, "log">[]): WhiffVerdict {
  return effects.some((e) => e.log === "seen") ? "landed" : effects.some((e) => e.log === "not seen") ? "whiff" : "undecided";
}

/** The kit hit behind a landing: its inputs' own, else its kit's skill or trigger hit by skill and hit id; none for a status's landing. */
export function kitHitOf(data: GameData, fx: Pick<LogFixture, "team" | "provenance">, l: LandedHit): KitHit | undefined {
  data = fixtureData(data, fx);
  if (l.inputs?.kind === "hit") return l.inputs.hit;
  if (l.skillId.startsWith("reaction:")) return undefined;
  const build = fx.team.find((b) => b.operator === l.operator);
  return kitHitEntries(build ? effectiveKit(data, build) : undefined).find((e) => e.skillId === l.skillId && e.hit.id === l.hitId)?.hit;
}

/** One fight's index of what the log can show: each listed game buff's lanes (start, hit time), the Stagger records by target. */
interface LogIndex {
  readonly lanes: ReadonlyMap<string, readonly { readonly since: number; readonly t: number }[]>;
  /** Every game buff the fight's listing names at least once, with or without a start. */
  readonly listed: ReadonlySet<string>;
  readonly bars: ReadonlyMap<string, readonly LogHit[]>;
  readonly times: readonly number[];
}

const indexes = new WeakMap<LogFixture, LogIndex>();

function logIndex(fx: LogFixture): LogIndex {
  const had = indexes.get(fx);
  if (had) return had;
  const lanes = new Map<string, { since: number; t: number }[]>();
  const listed = new Set<string>();
  const bars = new Map<string, LogHit[]>();
  for (const h of fx.hits) {
    for (const e of [...h.effects, ...h.boundaryEffects, ...h.unquantified]) {
      listed.add(e.buff);
      // Appended in place (round 78: a copy per entry made this 23% of c77c's allocations).
      if (e.since !== undefined) {
        const lane = lanes.get(e.buff);
        if (lane) lane.push({ since: e.since, t: h.t });
        else lanes.set(e.buff, [{ since: e.since, t: h.t }]);
      }
    }
    if (h.poise) {
      const bar = bars.get(h.target ?? "");
      if (bar) bar.push(h);
      else bars.set(h.target ?? "", [h]);
    }
  }
  const out = { lanes, listed, bars, times: fx.hits.map((h) => h.t).sort((a, b) => a - b) };
  indexes.set(fx, out);
  return out;
}

/**
 * A Stagger of `poise` at `t` against each target's logged bar: the step no logged hit dealt between the records around
 * it. `fresh` (a fight against several targets under one id, whose records share one key): a record whose bar before it
 * is below the targets' full bar with no record of its own target before it reads against that full bar (7b54 48.06 s:
 * two slugs at 42 before Si's combo, 60 full, Laevatain's 46.47 s Final Strike of 18 unlogged).
 */
function poiseOnBars(ix: LogIndex, t: number, poise: number, fresh: number | null): Pick<OwnEffect, "log" | "why"> {
  const reads: { log: OwnEffectLog; why: string }[] = [];
  for (const [target, hits] of ix.bars) {
    const before = hits.filter((h) => h.t <= t && t - h.t <= BAR_MS).at(-1);
    const after = hits.find((h) => h.t > t && h.t - t <= BAR_MS);
    if (!after?.poise) continue;
    const on = target ? ` (${target})` : "";
    const step = before?.poise ? before.poise.bar - (after.poise.bar + after.poise.dealt) : Number.NaN;
    if (fresh !== null && !(step >= -STEP_SHARE)) {
      const full = fresh - (after.poise.bar + after.poise.dealt);
      if (full >= STEP_SHARE * (Number.isFinite(poise) && poise > 0 ? poise : 1)) reads.push({ log: "seen", why: `a fresh target's bar ${fresh} → ${after.poise.bar + after.poise.dealt} before ${(after.t / 1000).toFixed(2)} s${on}` });
      else reads.push({ log: "untestable", why: `no bar of its own target before ${(after.t / 1000).toFixed(2)} s${on}` });
      continue;
    }
    if (!before?.poise) continue;
    const span = `${(before.t / 1000).toFixed(2)}–${(after.t / 1000).toFixed(2)} s${on}`;
    if (step < -STEP_SHARE) reads.push({ log: "untestable", why: `the bar rose ${span}: a break or a recovery between` });
    else if (step >= STEP_SHARE * (Number.isFinite(poise) && poise > 0 ? poise : 1)) reads.push({ log: "seen", why: `bar step ${Math.round(step)} unlogged ${span}` });
    else if (step < STEP_SHARE) reads.push(fresh !== null ? { log: "untestable", why: `no bar step ${span}, but several targets' records share one key` } : { log: "not seen", why: `no bar step ${span}` });
    else reads.push({ log: "untestable", why: `a smaller bar step ${Math.round(step)} ${span}` });
  }
  if (!reads.length) return { log: "untestable", why: "no logged bar around it on any target" };
  // Seen on any target: the hit reached it; not seen only where every bracketed target shows none.
  return reads.find((r) => r.log === "seen") ?? (reads.every((r) => r.log === "not seen") ? (reads[0] as { log: OwnEffectLog; why: string }) : (reads.find((r) => r.log === "untestable") as { log: OwnEffectLog; why: string }));
}

/**
 * A kit buff applied at `t` against the log's listing: a lane of its game buffs starting at the hit. One the fight never
 * lists at all is an export gap, not an absence (round 49, the owner's "unless it hides real errors": Yvonne's
 * ult_layers, listed in none of her fights, made 16 of her ultimate's shots in abfd and 5082 read as whiffs while the
 * shots beside them landed; Purrchena's ult_spell_vulnerable and Mi Fu's normalskill_3 likewise; round 33: Solemn
 * Phalanx's INT buffs).
 */
function buffInListing(ix: LogIndex, names: readonly string[], t: number, conditional: boolean): Pick<OwnEffect, "log" | "why"> {
  if (!names.length) return { log: "untestable", why: "the log lists it under no game buff" };
  if (!names.some((n) => ix.listed.has(n))) return { log: "untestable", why: "the fight never lists it (an export gap)" };
  const lanes = names.flatMap((n) => (ix.lanes.get(n) ?? []).map((x) => ({ ...x, n })));
  const started = lanes.find((x) => x.since >= t - LANE_BEFORE_MS && x.since <= t + LANE_AFTER_MS);
  if (started) return { log: "seen", why: `${started.n} listed since ${(started.since / 1000).toFixed(3)} s` };
  if (lanes.some((x) => x.since < t - LANE_BEFORE_MS && x.t >= t)) return { log: "untestable", why: "a lane running from before the hit (a refresh doesn't show)" };
  if (!ix.times.some((x) => x > t && x - t <= LISTING_MS)) return { log: "untestable", why: `no logged hit within ${LISTING_MS / 1000} s to list it` };
  if (conditional) return { log: "untestable", why: "not listed, and its application has a condition" };
  return { log: "not seen", why: "not listed at the hit" };
}

/**
 * A replay-only landing's own kit effects (its kit hit's `poise`, `buffs`, `applies`, `gains`, `sp`, `energy`) and,
 * per effect, what the log shows of it at the landing's time (OwnEffect), with the owner's three-way verdict. A
 * status's landing (a burst, a reaction, a tick) has no kit hit: no effect of its own, undecided.
 */
export function ownEffects(data: GameData, fx: LogFixture, names: TeamBuffNames, l: LandedHit): OwnEffects {
  data = fixtureData(data, fx);
  const hit = kitHitOf(data, fx, l);
  if (!hit) return { effects: [], verdict: "undecided" };
  const ix = logIndex(fx);
  const t = (l.frame * 1000) / FPS;
  const effects: OwnEffect[] = [];
  if (hit.poise !== undefined) {
    let poise = Number.NaN;
    const build = fx.team.find((b) => b.operator === l.operator);
    try {
      if (l.inputs && build) poise = resolveValue(data, build, l.inputs.panel, l.skillId, hit.poise, { stacks: l.facts?.stacks ?? {} });
    } catch {
      poise = Number.NaN;
    }
    const what = Number.isFinite(poise) ? String(Math.round(poise)) : "?";
    const staggered = l.facts?.staggered ?? l.inputs?.options.staggered ?? false;
    if (Number.isFinite(poise) && poise <= 0) effects.push({ kind: "poise", what, log: "untestable", why: "no Stagger at this landing" });
    else if (staggered) effects.push({ kind: "poise", what, log: "untestable", why: "under Stagger: the bar takes none" });
    else if (hit.poiseControlledOnly && l.facts && l.facts.controlled !== l.operator) effects.push({ kind: "poise", what, log: "untestable", why: "its Stagger counts only while its operator is controlled" });
    else {
      const full = fx.severalTargets !== undefined ? data.enemies[fx.enemy.id]?.staticAttrs[Attr.MaxPoise] ?? data.attributeDefaults[Attr.MaxPoise] : undefined;
      const read = poiseOnBars(ix, t, poise, full !== undefined && full > 0 ? full : null);
      // A Stagger of unknown amount (its value didn't resolve) may be 0 here: no step proves nothing (round 49: cb92
      // 98.13 s, Si's mark burst, 3.75% of the fight). A step still proves the hit.
      if (!Number.isFinite(poise) && read.log === "not seen") effects.push({ kind: "poise", what, log: "untestable", why: `its amount unknown (${read.why})` });
      else effects.push({ kind: "poise", what, ...read });
    }
  }
  for (const a of hit.buffs ?? []) {
    const key = `${l.operator}:${a.buff}`;
    effects.push({ kind: "buff", what: key, ...buffInListing(ix, names.ofKitBuff.get(key) ?? [], t, a.if !== undefined) });
  }
  for (const a of hit.applies ?? []) effects.push({ kind: "infliction", what: a.kind, log: "untestable", why: "unlogged: the log lists no infliction" });
  for (const g of hit.gains ?? []) effects.push({ kind: "stack", what: g.stack, log: "untestable", why: "unlogged" });
  if (hit.sp !== undefined) effects.push({ kind: "sp", what: "sp", log: "untestable", why: "unlogged" });
  if (hit.energy !== undefined) effects.push({ kind: "energy", what: "energy", log: "untestable", why: "unlogged" });
  return { effects, verdict: whiffVerdict(effects) };
}

/** A fight's replay-only rows by verdict: count and share (% of the logged total, `+` as the rows' damage). */
export interface WhiffShares {
  readonly landed: { readonly n: number; readonly share: number };
  readonly whiff: { readonly n: number; readonly share: number };
  readonly undecided: { readonly n: number; readonly share: number };
}

/** One replay-only row as the whiff views read it (OneSided's fields, with the fight's for several fights). */
export interface WhiffRow {
  readonly side: string;
  readonly operator: string;
  readonly t: number;
  readonly damage: number;
  readonly key: string;
  readonly skill: string;
  readonly context: string;
  readonly own?: OwnEffects;
  readonly siblings?: OneSidedSiblings;
  readonly leftOut?: "whiff";
}

const pct = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const sharesLine = (w: WhiffShares) => (["landed", "whiff", "undecided"] as const).map((k) => `${k} ${pct(w[k].share)} (${w[k].n})`).join(", ");
/** The whiff rows the totals left out (OneSided.leftOut), as a share of the logged total: "" where none. */
const leftOutNote = (rows: readonly Pick<WhiffRow, "side" | "damage" | "leftOut">[], logged: number) => {
  const out = rows.filter((r) => r.side === "replay" && r.leftOut);
  return out.length ? `; of the whiffs left out of the totals ${pct(logged ? (100 * out.reduce((s, r) => s + r.damage, 0)) / logged : 0)} (${out.length})` : "";
};

/**
 * `zmdlogs totals <fixture> --whiffs`: each replay-only row of the fight's totals with its own effects, what the log
 * shows of each and the owner's verdict (landed, whiff, undecided), largest first; then the verdicts' shares of the
 * logged total. A development log's view: a hold-out is never named (measure gives aggregates only).
 */
export function whiffsFightView(data: GameData, id: string, rows: readonly WhiffRow[], logged: number, top = 40): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const only = rows.filter((r) => r.side === "replay").sort((a, b) => Math.abs(b.damage) - Math.abs(a.damage));
  const out = [
    `${id}: the replay-only rows' own kit effects (onesided.ts ownEffects; the owner's rule, CLAUDE.md Correctness: a replay-only hit is a whiff only by its own effects absent from the log at its time; present → landed, its damage line missing; nothing testable → undecided). Stagger reads its targets' logged bars (a step no logged hit dealt), a buff its listed lane's start; inflictions, stacks, SP and energy are unlogged.`,
    `  verdicts (% of the logged total): ${sharesLine(whiffShares(only, logged))}${leftOutNote(only, logged)}`,
  ];
  for (const r of only.slice(0, top)) {
    out.push(`    ${pct(logged ? (100 * r.damage) / logged : 0).padStart(7)} ${(r.t / 1000).toFixed(2).padStart(7)} s  ${name(r.operator)} ${r.key.replace(/^chr_\d+_[a-z0-9]+_/, "")} [${r.context}]: ${r.own?.verdict ?? "undecided"}${r.leftOut ? ", left out of the totals (whiffsLeftOut)" : ""}`);
    for (const e of r.own?.effects ?? []) out.push(`        ${e.kind} ${e.what}: ${e.log} (${e.why})`);
    if (!r.own?.effects.length) out.push("        no effect of its own");
    if (r.siblings) out.push(`        ${siblingsWords(r.siblings)}`);
  }
  if (only.length > top) out.push(`    … and ${only.length - top} more`);
  return out.join("\n");
}

/**
 * `zmdlogs totals --all --whiffs` (or several fixtures): per fight the replay-only rows' verdicts as shares of its logged
 * total, then the development fights' rows by operator and skill kind (no row named by time: the question is how much
 * of the replay-only side each verdict holds). Development logs only: `totals --all` never reads a hold-out.
 */
export function whiffsAllView(data: GameData, fights: readonly { readonly fight: string; readonly group: string; readonly logged: number; readonly rows: readonly WhiffRow[] }[]): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out = ["The replay-only rows by the owner's whiff verdict (onesided.ts whiffVerdict: landed, whiff, undecided), as % of each fight's logged total (count):"];
  const sorted = [...fights].sort((a, b) => b.rows.filter((r) => r.side === "replay").reduce((s, r) => s + r.damage, 0) / b.logged - a.rows.filter((r) => r.side === "replay").reduce((s, r) => s + r.damage, 0) / a.logged);
  for (const f of sorted) out.push(`  ${f.fight.padEnd(5)} ${f.group.padEnd(11)} ${sharesLine(whiffShares(f.rows, f.logged))}${leftOutNote(f.rows, f.logged)}`);
  const n = fights.length || 1;
  const mean = { landed: 0, whiff: 0, undecided: 0 };
  const by = new Map<string, { landed: number; whiff: number; undecided: number; rows: number; withSiblings: number; siblingsLand: number }>();
  for (const f of fights) {
    const w = whiffShares(f.rows, f.logged);
    for (const k of ["landed", "whiff", "undecided"] as const) mean[k] += w[k].share / n;
    for (const r of f.rows) {
      if (r.side !== "replay") continue;
      const key = `${name(r.operator)} ${r.skill}`;
      const a = by.get(key) ?? { landed: 0, whiff: 0, undecided: 0, rows: 0, withSiblings: 0, siblingsLand: 0 };
      by.set(key, a);
      a[r.own?.verdict ?? "undecided"] += (100 * r.damage) / f.logged / n;
      a.rows++;
      if (r.siblings && r.siblings.casts > 0) {
        a.withSiblings++;
        if (r.siblings.landsAll === r.siblings.casts) a.siblingsLand++;
      }
    }
  }
  const leftOutMean = fights.reduce((s, f) => s + (f.logged ? (100 * f.rows.filter((r) => r.side === "replay" && r.leftOut).reduce((a, r) => a + r.damage, 0)) / f.logged : 0), 0) / n;
  const leftOutRows = fights.reduce((s, f) => s + f.rows.filter((r) => r.side === "replay" && r.leftOut).length, 0);
  out.push("", `Mean over the ${fights.length} fight(s): landed ${pct(mean.landed)}, whiff ${pct(mean.whiff)} (left out of the totals ${pct(leftOutMean)}, ${leftOutRows} rows: whiffsLeftOut), undecided ${pct(mean.undecided)}`);
  out.push("By operator and skill kind (mean % per fight: landed / whiff / undecided, rows; siblings: of the rows whose hit other casts of the fight reach, those whose every other cast lands it, OneSided.siblings: few means a kit or path error, most a miss of that cast):");
  for (const [k, a] of [...by].sort((x, y) => y[1].landed + y[1].whiff + y[1].undecided - (x[1].landed + x[1].whiff + x[1].undecided)).slice(0, 30)) out.push(`  ${pct(a.landed)} / ${pct(a.whiff)} / ${pct(a.undecided)}  ${k} ×${a.rows}${a.withSiblings ? `; siblings land it in ${a.siblingsLand} of ${a.withSiblings}` : ""}`);
  out.push("Hold-outs: never read here (`totals --all` reads development logs only).");
  return out.join("\n");
}

/** The verdicts of a fight's replay-only rows summed (WhiffShares): rows without `own` count as undecided. */
export function whiffShares(rows: readonly { readonly side: string; readonly damage: number; readonly own?: OwnEffects }[], logged: number): WhiffShares {
  const out = { landed: { n: 0, share: 0 }, whiff: { n: 0, share: 0 }, undecided: { n: 0, share: 0 } };
  for (const r of rows) {
    if (r.side !== "replay") continue;
    const v = out[r.own?.verdict ?? "undecided"];
    v.n++;
    v.share += logged ? (100 * r.damage) / logged : 0;
  }
  return out;
}

/**
 * One row of `zmdlogs totals --all --by event` (the round-61-arcane report point 1: an operator's one-sided landings by
 * her own kit's classes took six jq pipelines over `totals --json`): an operator's logged event (matched and log-only
 * hits), a replay-only key (`skillId hitId`, `[replay only]`), or a class (`--match <regex>=<label>`) that sums the keys
 * its regex matches, over the fights. Damage is summed per side; `share` is the net (replay-only less log-only) as % of
 * the operator's summed logged total over the fights read (`logged`).
 */
export interface EventClassRow {
  readonly operator: string;
  readonly key: string;
  /** A class's label (EventClass), else absent: one key. */
  readonly label?: string;
  /** The keys a class summed (matched / log-only events and replay-only keys). */
  readonly keys?: readonly string[];
  readonly fights: number;
  readonly matched: number;
  /** The matched hits' logged damage. */
  readonly matchedLogged: number;
  readonly replayOnly: number;
  readonly replayDamage: number;
  readonly logOnly: number;
  /** The log-only hits' logged damage (positive). */
  readonly logDamage: number;
  /** The operator's logged total over the fights read, and the net as % of it. */
  readonly logged: number;
  readonly share: number;
  /**
   * The matched hits' counted − logged error (counted ÷ logged − 1) over the fights whose kept records hold their
   * matched parts (MatchedPart: measure's `matched` record; the round-62-views-kit-checks report point 2), with those
   * parts' counted and logged sums and how many such fights had the key; absent where no fight read had them.
   */
  readonly matchedError?: number;
  readonly matchedCounted?: number;
  readonly matchedPartsLogged?: number;
  readonly matchedFights?: number;
}

/**
 * A fight's matched parts by operator and logged event (measure's kept `matched` record, MeasuredRecords.matched): the
 * totals' parts with a logged hit (enginecheck.ts TotalPart), their count, counted damage and logged value summed; a
 * twin (TotalPart.twin: counted again on another target) and a capped killing blow (its value the HP left) left out,
 * as bias.ts does. `zmdlogs totals --all --by event` reads them for the matched hits' counted − logged error without a
 * replay per fight (the round-62-views-kit-checks report point 2).
 */
export interface MatchedPart {
  readonly operator: string;
  readonly event: string;
  readonly n: number;
  readonly counted: number;
  readonly logged: number;
}

/** A fight's totals parts as MatchedParts (the worker's `matched` record: scripts/measured-records.ts recordsOf). */
export function matchedParts(parts: readonly Pick<TotalPart, "operator" | "damage" | "logged" | "twin">[]): MatchedPart[] {
  const by = new Map<string, { operator: string; event: string; n: number; counted: number; logged: number }>();
  for (const p of parts) {
    if (!p.logged || p.twin || p.logged.uncapped !== undefined) continue;
    const k = `${p.operator}\u0000${p.logged.event}`;
    const e = by.get(k) ?? { operator: p.operator, event: p.logged.event, n: 0, counted: 0, logged: 0 };
    by.set(k, e);
    e.n++;
    e.counted += p.damage;
    e.logged += p.logged.value;
  }
  return [...by.values()].map((e) => ({ ...e, counted: Math.round(e.counted) })).sort((a, b) => (a.operator < b.operator ? -1 : a.operator > b.operator ? 1 : a.event < b.event ? -1 : a.event > b.event ? 1 : 0));
}

/** A class of keys (`--match <regex>=<label>`): the logged events and replay-only keys (`skillId hitId`) its regex matches. */
export interface EventClass {
  readonly re: RegExp;
  readonly label: string;
}

/** `<regex>=<label>,…` as EventClasses (a label after the last `=`). */
export function parseEventClasses(spec: readonly string[]): EventClass[] {
  return spec.flatMap((s) => s.split(",")).filter(Boolean).map((p) => {
    const at = p.lastIndexOf("=");
    if (at <= 0 || at === p.length - 1) throw new Error(`--match takes <regex>=<label>[,…] (got ${p})`);
    return { re: new RegExp(p.slice(0, at)), label: p.slice(at + 1) };
  });
}

/**
 * The one-sided landings and matched hits of each fight by operator and key (EventClassRow), summed over the fights:
 * matched and log-only by the logged event (a fight's logged hits of the event less its counted log-only rows), replay
 * only by `skillId hitId`; a key a class's regex matches (the first class) is summed into it. Largest |share| first.
 * Fights against several targets under one id or multi-target ones are the caller's to leave out (as the by-key ranking).
 * A fight's `matched` (its kept MatchedParts) adds its matched hits' counted and logged sums (EventClassRow.matchedError).
 */
export function oneSidedByEvent(fights: readonly { readonly hits: readonly Pick<LogHit, "operator" | "event" | "value">[]; readonly oneSided: readonly OneSided[]; readonly matched?: readonly MatchedPart[] }[], opts: { readonly operators?: readonly string[]; readonly classes?: readonly EventClass[] } = {}): EventClassRow[] {
  const mine = (op: string) => !opts.operators?.length || opts.operators.includes(op);
  const classOf = (key: string) => opts.classes?.find((c) => c.re.test(key));
  type Acc = { operator: string; key: string; label?: string; keys: Set<string>; fights: Set<number>; matched: number; matchedLogged: number; replayOnly: number; replayDamage: number; logOnly: number; logDamage: number; parts?: { counted: number; logged: number; fights: Set<number> } };
  const rows = new Map<string, Acc>();
  const logged = new Map<string, number>();
  const acc = (op: string, key: string, i: number): Acc => {
    const c = classOf(key);
    const k = `${op}\u0000${c ? `class ${c.label}` : key}`;
    const a = rows.get(k) ?? { operator: op, key: c ? c.label : key, ...(c ? { label: c.label } : {}), keys: new Set<string>(), fights: new Set<number>(), matched: 0, matchedLogged: 0, replayOnly: 0, replayDamage: 0, logOnly: 0, logDamage: 0 };
    rows.set(k, a);
    a.keys.add(key);
    a.fights.add(i);
    return a;
  };
  fights.forEach((f, i) => {
    const logOnly = new Map<string, { n: number; d: number }>();
    for (const x of countedOneSided(f.oneSided)) {
      if (!mine(x.operator)) continue;
      if (x.side === "replay") {
        const a = acc(x.operator, `[replay only] ${x.key}`, i);
        a.replayOnly++;
        a.replayDamage += x.damage;
      } else {
        const k = `${x.operator}\u0000${x.key}`;
        const l = logOnly.get(k) ?? { n: 0, d: 0 };
        logOnly.set(k, l);
        l.n++;
        l.d += Math.abs(x.damage);
      }
    }
    const byEvent = new Map<string, { op: string; event: string; n: number; d: number }>();
    for (const h of f.hits) {
      if (!mine(h.operator)) continue;
      logged.set(h.operator, (logged.get(h.operator) ?? 0) + h.value);
      const k = `${h.operator}\u0000${h.event}`;
      const e = byEvent.get(k) ?? { op: h.operator, event: h.event, n: 0, d: 0 };
      byEvent.set(k, e);
      e.n++;
      e.d += h.value;
    }
    for (const [k, e] of byEvent) {
      const l = logOnly.get(k) ?? { n: 0, d: 0 };
      const a = acc(e.op, e.event, i);
      a.matched += Math.max(0, e.n - l.n);
      a.matchedLogged += Math.max(0, e.d - l.d);
      a.logOnly += l.n;
      a.logDamage += l.d;
    }
    for (const m of f.matched ?? []) {
      if (!mine(m.operator)) continue;
      const a = acc(m.operator, m.event, i);
      a.parts ??= { counted: 0, logged: 0, fights: new Set<number>() };
      a.parts.counted += m.counted;
      a.parts.logged += m.logged;
      a.parts.fights.add(i);
    }
  });
  return [...rows.values()]
    .map((a): EventClassRow => {
      const L = logged.get(a.operator) ?? 0;
      const net = a.replayDamage - a.logDamage;
      const parts = a.parts && a.parts.logged > 0 ? { matchedError: a.parts.counted / a.parts.logged - 1, matchedCounted: a.parts.counted, matchedPartsLogged: a.parts.logged, matchedFights: a.parts.fights.size } : {};
      return { operator: a.operator, key: a.key, ...(a.label !== undefined ? { label: a.label, keys: [...a.keys].sort() } : {}), fights: a.fights.size, matched: a.matched, matchedLogged: a.matchedLogged, replayOnly: a.replayOnly, replayDamage: a.replayDamage, logOnly: a.logOnly, logDamage: a.logDamage, logged: L, share: L === 0 ? 0 : (100 * net) / L, ...parts };
    })
    .sort((x, y) => Math.abs(y.share) - Math.abs(x.share) || x.key.localeCompare(y.key));
}

/** oneSidedByEvent's rows as lines (`name`: an operator's label; `short`: a key's short form), the first `top`. */
export function oneSidedByEventLines(rows: readonly EventClassRow[], fights: number, name: (op: string) => string, short: (key: string) => string, top = 25, matchedFrom?: number): string[] {
  const pct = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
  const ofL = (r: EventClassRow, d: number) => (r.logged ? (100 * d) / r.logged : 0);
  const out = [
    `The one-sided landings by operator and logged event over ${fights} fight(s) (development logs; several-target and multi-target fights left out): per key the matched hits, the replay-only landings (+, by skill and hit) and the log-only hits (−), with their damage as % of the operator's summed logged total over these fights; largest |net| first. A class (--match <regex>=<label>) sums the keys its regex matches.`,
    ...(matchedFrom !== undefined ? [`The matched hits' counted − logged error ("counted − logged ±x%": counted ÷ logged − 1, twins and capped kills left out) from measure's kept records of ${matchedFrom} of the ${fights} fight(s)${matchedFrom < fights ? ` (the other ${fights - matchedFrom} have none at this code: \`npm run measure\`, or --kept-from <ref>)` : ""}.`] : []),
  ];
  for (const r of rows.slice(0, top)) {
    const counted = r.matchedError !== undefined ? ` (counted − logged ${pct(100 * r.matchedError)}${matchedFrom !== undefined && r.matchedFights !== undefined && r.matchedFights < r.fights ? ` in ${r.matchedFights} of its fights` : ""})` : "";
    const parts = [r.matched ? `matched ${r.matched}${counted}` : "", r.replayOnly ? `replay only ${pct(ofL(r, r.replayDamage))} (${r.replayOnly})` : "", r.logOnly ? `log only ${pct(-ofL(r, r.logDamage))} (${r.logOnly})` : ""].filter(Boolean);
    out.push(`  ${pct(r.share).padStart(8)}  ${name(r.operator)} ${r.label !== undefined ? `[${r.label}]` : short(r.key)}: ${parts.join(", ") || "nothing"}; ${r.fights} fight(s)${r.keys ? `; keys: ${r.keys.map(short).join(", ")}` : ""}`);
  }
  if (rows.length > top) out.push(`  … and ${rows.length - top} more (--top n)`);
  if (!rows.length) out.push("  none");
  return out;
}
