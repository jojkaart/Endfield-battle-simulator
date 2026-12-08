// `zmdlogs clock --kit-buff owner:id --by-damage` (round 29, the own-buff holds report point 2): an unlisted buff's end
// read from its holder's hits' damage, beside the replay's end, as `clock --kit-buff` reads a listed one's from its
// listing. The own-buff holds round wrote three scratch scripts (logged ÷ predicted against the crit zone, the applied
// stops, the ends under each subset of stops) before its rule question could be asked; Rossi's, Kay's and Arcane's
// unlisted own buffs ask the same. Per replayed instance: each of its holder's hits from its start to the next
// instance's (at most half its life past its end) whose damage fits (±1) with the buff one way and not the other (the
// primary reading with the buff's modifiers as the replay has them there, or as it valued them at its holder's nearest
// landing with them), the last hit that fits only with it and the first after that which fits only without it. The
// logic is docs/tried/2026-12-01-damage-clocks.diff's damageSides (dropped there as a clock of the hidden holds; here a
// view, which moves nothing).

import { effectiveKit, FPS, landingDamage, readingDoesNotApply, roundDamage, type GameData, type Modifier } from "@efsim/engine";
import { engineCheck, landingOf, readingBasis, type EngineCheck, type HitPlace, type Reading } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { placeHits, type Placement } from "./logcasts.ts";
import { hitPlace, logBuffReplay, type LogBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import type { BuffReplay } from "./buffreplay.ts";
import type { KitWindow } from "./replayrecord.ts";

/** One hit's verdict on a buff: its damage fits only with the buff on, or only with it off. */
export interface DamageSide {
  readonly hit: LogHit;
  readonly on: boolean;
  /** Its damage with the buff and without it (rounded), and the logged value it was read against. */
  readonly withIt: number;
  readonly without: number;
}

/** One replayed instance with its damage sides: the last hit on, the first hit off after it (ms), and every side. */
export interface DamageClock {
  readonly start: number;
  readonly end: number;
  readonly expired: boolean;
  readonly lastOn: number | null;
  readonly firstOff: number | null;
  /** The holder's cast the last-on and the first-off hit belong to, in words (castOfHit), where there is such a hit. */
  readonly lastOnCast: string | null;
  readonly firstOffCast: string | null;
  readonly sides: readonly DamageSide[];
}

/**
 * The cast a logged hit of the holder belongs to, in words (the round-61-arcane report point 4: c77c's bracket 71.15 →
 * 72.64 was a battle-skill hit and the combo's touch, the combo ending the buff): `trigger <id>` for a trigger's
 * landing, else the placement's cast kind and skill (the operator's prefix left out), which a hit has whether or not
 * the log lists its cast event; `no cast` for a status hit or one the placement didn't place.
 */
export function castOfHit(c: EngineCheck, place: HitPlace, hit: LogHit): string {
  const l = landingOf(c, hit);
  if (!("unknown" in l) && l.fired) return `trigger ${l.fired.trigger}`;
  const skill = place.found[0]?.[0].skillId;
  if (!skill || !place.kind) return "no cast";
  return `${place.kind} ${skill.startsWith(`${hit.operator}_`) ? skill.slice(hit.operator.length + 1) : skill}`;
}

/** How far past an instance's end (a share of its life) its holder's hits are read. */
export const DAMAGE_REACH_SHARE = 0.5;

const keyOf = (m: Modifier) => (m.kitBuff ? `${m.kitBuff.owner}:${m.kitBuff.id}` : null);

function damageOf(c: EngineCheck, r: Reading): number | null {
  try {
    return roundDamage(landingDamage(c.data, c.target, r.inputs, r.options, r.other).exact);
  } catch (e) {
    if (!readingDoesNotApply(e)) throw e;
    return null;
  }
}

/**
 * A kit buff's (`owner:id`) damage side reader at one holder (default its owner): per hit of the holder, whether its
 * damage fits (±1) only with the buff on or only with it off (null: no reading, the buff moves it by 2 or less, or both
 * or neither fit). Its value at a hit the replay read without it is the one the replay gave it at the holder's nearest
 * landing with it. damageClocks reads it per instance; the `--against-lanes` ENDS DIFFER line over the span the replay
 * keeps a buff past the log's listing (round 32, the round-33-arcane report point 1). `basisOf`: each hit's
 * readingBasis, made once per hit where one fight's readers share it (damageSidesRecord reads every kit buff's).
 */
export function damageSideOf(c: EngineCheck, place: (hit: LogHit) => HitPlace, kitBuff: string, holder: string = kitBuff.slice(0, kitBuff.indexOf(":")), basisOf: (hit: LogHit) => ReturnType<typeof readingBasis> = (hit) => readingBasis(c, hit, place(hit))): (hit: LogHit) => DamageSide | null {
  // Its values as the replay gave them at its holder's landings (frame ms, modifiers): for a hit read without it.
  const valued = c.replay.hits.flatMap((l) => {
    if (l.operator !== holder || !l.inputs) return [];
    const mods = (l.inputs.options.modifiers ?? []).filter((m) => keyOf(m) === kitBuff);
    return mods.length ? [{ t: (l.frame * 1000) / FPS, mods }] : [];
  });
  return (hit) => {
    const basis = basisOf(hit);
    if ("unknown" in basis.landing) return null;
    const b = basis as Exclude<typeof basis, { readonly landing: { readonly unknown: string } }>;
    const all = b.primary.options.modifiers ?? [];
    const mine = all.filter((m) => keyOf(m) === kitBuff);
    const others = all.filter((m) => keyOf(m) !== kitBuff);
    const near = mine.length ? null : [...valued].sort((x, y) => Math.abs(x.t - hit.t) - Math.abs(y.t - hit.t))[0];
    if (!mine.length && !near) return null;
    const withMods = (mods: readonly Modifier[]): Reading => ({ ...b.primary, options: { ...b.primary.options, modifiers: [...others, ...mods] } });
    const withIt = damageOf(c, withMods(mine.length ? mine : (near as { mods: Modifier[] }).mods));
    const without = damageOf(c, withMods([]));
    if (withIt === null || without === null || Math.abs(withIt - without) <= 2) return null;
    const actual = hit.uncapped ?? hit.value;
    const on = Math.abs(withIt - actual) <= 1;
    const off = Math.abs(without - actual) <= 1;
    return on !== off ? { hit, on, withIt, without } : null;
  };
}

/** A kit buff's damage side reader at a holder (damageSideOf over one fight's EngineCheck). */
export type DamageSides = (kitBuff: string, holder: string) => (hit: LogHit) => DamageSide | null;

/**
 * One fight's damage side readers (damageSideOf) over its check replay and placement, the EngineCheck made on first use
 * (`replay --against-lanes`, `kit-lanes`: only a pair whose ends differ reads it).
 */
export function damageSides(data: GameData, fx: LogFixture, replay: BuffReplay, placement: Placement): DamageSides {
  data = fixtureData(data, fx);
  let c: EngineCheck | undefined;
  return (kitBuff, holder) => {
    c ??= engineCheck(data, fx, replay);
    return damageSideOf(c, (h) => hitPlace(data, fx, placement, { replay }, h), kitBuff, holder);
  };
}

/**
 * A fight's damage sides as measure keeps them (MeasuredRecords.damageSides; the backlog-after-round-64 point 2, the
 * round-64-log-views report point 1: `clock --kit-buff --by-damage` and `kit-lanes` replayed every fight they read,
 * right after a measure had): what both views read of a replay, so they read this in its place (keptDamage).
 * Packed as tuples (a fight's sides are thousands: about 60 KB a fight, where objects took 220 KB).
 * - `windows`: every kit buff of the team's effective kits, a game buff or not (`clock --by-damage` is for a buff no
 *   log lists), at each operator it reached (BuffReplay.kitWindows), in frames, from which keptDamage gives the very
 *   ms the replay does (a rounded ms moves a hit across a window's edge).
 * - `sides`: per kit buff and holder in the pairs damageSideOf can decide (the buff's modifiers on a landing of the
 *   holder, or in a hit's primary reading: none elsewhere), each logged hit of the holder whose damage decides it (an
 *   undecided hit left out).
 * - `casts`: the words castOfHit gives the sides' hits, each once.
 */
export interface DamageSidesRecord {
  readonly windows: readonly { readonly buff: string; readonly operator: string; readonly windows: readonly KeptWindow[] }[];
  readonly sides: readonly { readonly buff: string; readonly holder: string; readonly hits: readonly KeptDamageSide[] }[];
  readonly casts: readonly string[];
}

/** A kit buff instance in a DamageSidesRecord (KitWindow in frames): start, end (null: the fight's end), expired (1) and the start it replaced (null: none). */
export type KeptWindow = readonly [start: number, end: number | null, expired: 0 | 1, replaces: number | null];

/** One decided hit in a DamageSidesRecord: its index in LogFixture.hits, its side (1 on), DamageSide's two values and its cast's index in `casts`. */
export type KeptDamageSide = readonly [i: number, on: 0 | 1, withIt: number, without: number, cast: number];

/** A window edge (ms) back in frames: the replay's whole frame where it was one (BuffReplay.kitWindows makes ms of frames). */
function frameOfMs(ms: number): number {
  const f = (ms * FPS) / 1000;
  return Math.abs(f - Math.round(f)) < 1e-6 ? Math.round(f) : f;
}

/** A frame as BuffReplay.kitWindows gives it in ms. */
const msOfFrame = (f: number) => (f * 1000) / FPS;

/**
 * A fight's DamageSidesRecord from its check replay (the worker's `damageSides` record: scripts/measured-records.ts
 * recordsOf; `replay.placement` the placement it was made from, else placed again under its readings).
 */
export function damageSidesRecord(data: GameData, fx: LogFixture, logReplay: Pick<LogBuffReplay, "replay" | "placement">): DamageSidesRecord {
  data = fixtureData(data, fx);
  const replay = logReplay.replay;
  const placement = logReplay.placement ?? placeHits(data, fx, replay.assume);
  const c = engineCheck(data, fx, replay);
  const places = new Map<LogHit, HitPlace>();
  const place = (hit: LogHit) => {
    let p = places.get(hit);
    if (!p) places.set(hit, (p = hitPlace(data, fx, placement, logReplay, hit)));
    return p;
  };
  const bases = new Map<LogHit, ReturnType<typeof readingBasis>>();
  const basisOf = (hit: LogHit) => {
    let b = bases.get(hit);
    if (!b) bases.set(hit, (b = readingBasis(c, hit, place(hit))));
    return b;
  };
  const pairs = new Map<string, { buff: string; holder: string }>();
  for (const l of replay.hits) {
    if (!l.inputs) continue;
    for (const m of l.inputs.options.modifiers ?? []) {
      const buff = keyOf(m);
      if (buff !== null) pairs.set(`${buff}\u0000${l.operator}`, { buff, holder: l.operator });
    }
  }
  // And those a hit's primary reading carries where no landing does (a kit buff the replay can't judge, read from the
  // listing: BuffReplay.unjudgedKitBuffs).
  for (const hit of fx.hits) {
    const b = basisOf(hit);
    if ("unknown" in b.landing) continue;
    for (const m of (b as Exclude<typeof b, { readonly landing: { readonly unknown: string } }>).primary.options.modifiers ?? []) {
      const buff = keyOf(m);
      if (buff !== null) pairs.set(`${buff}\u0000${hit.operator}`, { buff, holder: hit.operator });
    }
  }
  const casts: string[] = [];
  const castIndex = new Map<string, number>();
  const castOf = (hit: LogHit) => {
    const words = castOfHit(c, place(hit), hit);
    let n = castIndex.get(words);
    if (n === undefined) castIndex.set(words, (n = casts.push(words) - 1));
    return n;
  };
  // The pairs a view reads: `clock --by-damage` its owner's, `kit-lanes` a holder's only over a span the log's listing
  // disputes (kitlanes.ts kitLanes: a buff the log lists under a name, teamBuffNames' ofKitBuff).
  const read = (buff: string, holder: string) => buff.startsWith(`${holder}:`) || !!c.names.ofKitBuff.get(buff)?.length;
  const sides = [...pairs.keys()].sort().flatMap((k) => {
    const { buff, holder } = pairs.get(k) as { buff: string; holder: string };
    if (!read(buff, holder)) return [];
    const sideOf = damageSideOf(c, place, buff, holder, basisOf);
    const hits: KeptDamageSide[] = [];
    fx.hits.forEach((hit, i) => {
      if (hit.operator !== holder) return;
      const side = sideOf(hit);
      if (side) hits.push([i, side.on ? 1 : 0, side.withIt, side.without, castOf(hit)]);
    });
    return hits.length ? [{ buff, holder, hits }] : [];
  });
  const windows: DamageSidesRecord["windows"][number][] = [];
  for (const b of fx.team) {
    for (const def of effectiveKit(data, b)?.buffs ?? []) {
      const buff = `${b.operator}:${def.id}`;
      for (const m of fx.team) {
        const ws = replay.kitWindows(buff, m.operator);
        if (ws.length) windows.push({ buff, operator: m.operator, windows: ws.map((w): KeptWindow => [w.appliedAt ?? frameOfMs(w.start), Number.isFinite(w.end) ? frameOfMs(w.end) : null, w.expired ? 1 : 0, w.replaces !== undefined ? frameOfMs(w.replaces) : null]) });
      }
    }
  }
  return { windows, sides, casts };
}

/** A kept DamageSidesRecord read back: the replay's windows (BuffReplay.kitWindows), the damage side readers (DamageSides) and a decided hit's cast. */
export interface KeptDamage {
  readonly windows: Pick<BuffReplay, "kitWindows">;
  readonly sides: DamageSides;
  readonly castOf: (kitBuff: string, holder: string, hit: LogHit) => string | null;
}

/** A DamageSidesRecord as the readers a replay gives (keptDamage's windows, sides and casts), over the fixture it was kept for. */
export function keptDamage(record: DamageSidesRecord, fx: LogFixture): KeptDamage {
  const byPair = new Map(record.sides.map((x) => [`${x.buff}\u0000${x.holder}`, new Map(x.hits.map((h) => [h[0], h]))]));
  const index = new Map(fx.hits.map((h, i) => [h, i]));
  const at = (kitBuff: string, holder: string, hit: LogHit) => byPair.get(`${kitBuff}\u0000${holder}`)?.get(index.get(hit) ?? -1);
  const windowsOf = new Map(record.windows.map((x) => [`${x.buff}\u0000${x.operator}`, x.windows]));
  return {
    // As BuffReplay.kitWindows makes them: ms of frames, appliedAt the start frame, in start order.
    windows: { kitWindows: (key, operator) => (windowsOf.get(`${key}\u0000${operator}`) ?? []).map(([start, end, expired, replaces]): KitWindow => ({ start: msOfFrame(start), end: end === null ? Infinity : msOfFrame(end), expired: expired === 1, appliedAt: start, ...(replaces !== null ? { replaces: msOfFrame(replaces) } : {}) })) },
    sides: (kitBuff, holder) => (hit) => {
      const k = at(kitBuff, holder, hit);
      return k ? { hit, on: k[1] === 1, withIt: k[2], without: k[3] } : null;
    },
    castOf: (kitBuff, holder, hit) => {
      const k = at(kitBuff, holder, hit);
      return k ? (record.casts[k[4]] ?? null) : null;
    },
  };
}

/** Each replayed instance of a kit buff (`owner:id`) at its owner, with the hits whose damage decides it on or off. */
export function damageClocks(c: EngineCheck, place: (hit: LogHit) => HitPlace, kitBuff: string): DamageClock[] {
  const owner = kitBuff.slice(0, kitBuff.indexOf(":"));
  return damageClocksOf(c.replay.kitWindows(kitBuff, owner), c.fx.hits.filter((h) => h.operator === owner), damageSideOf(c, place, kitBuff, owner), (hit) => castOfHit(c, place(hit), hit));
}

/** damageClocks from a kit buff's windows at its owner, the owner's hits, its damage side reader and a hit's cast (a replay's, or keptDamage's). */
export function damageClocksOf(windows: readonly KitWindow[], hits: readonly LogHit[], sideOf: (hit: LogHit) => DamageSide | null, castOf: (hit: LogHit) => string | null): DamageClock[] {
  return windows.map((w, i) => {
    const next = windows[i + 1]?.start ?? Infinity;
    const reach = Math.min(next, Number.isFinite(w.end) ? w.end + DAMAGE_REACH_SHARE * (w.end - w.start) : Infinity);
    const sides: DamageSide[] = [];
    for (const hit of hits) {
      if (hit.t <= w.start || hit.t > reach) continue;
      const side = sideOf(hit);
      if (side) sides.push(side);
    }
    const ons = sides.filter((x) => x.on).map((x) => x.hit.t);
    const lastOn = ons.length ? Math.max(...ons) : null;
    const offs = sides.filter((x) => !x.on && (lastOn === null || x.hit.t > lastOn)).map((x) => x.hit.t);
    const firstOff = offs.length ? Math.min(...offs) : null;
    const castAt = (t: number | null) => {
      const side = t === null ? undefined : sides.find((x) => x.hit.t === t && x.on === (t === lastOn));
      return side ? castOf(side.hit) : null;
    };
    return { start: w.start, end: w.end, expired: w.expired, lastOn, firstOff, lastOnCast: castAt(lastOn), firstOffCast: castAt(firstOff), sides };
  });
}

const s = (ms: number | null) => (ms === null || !Number.isFinite(ms) ? "-" : (ms / 1000).toFixed(2));

/**
 * The view's lines over development logs (never a hold-out: DevFixture). `verbose`: every deciding hit. `kept`: a
 * fight's DamageSidesRecord where measure kept one (the CLI reads them: packages/cli measured.ts; this module stays
 * out of the answer cache), read in place of its replay.
 */
export function damageClockView(data: GameData, logs: readonly DevFixture[], kitBuff: string, opts: { readonly assume?: Readonly<Record<string, string>>; readonly verbose?: boolean; readonly progress?: (line: string) => void; readonly kept?: (d: DevFixture) => DamageSidesRecord | undefined } = {}): string {
  const assume = opts.assume ?? {};
  const out = [
    `${kitBuff}: each replayed instance's end read from its holder's hits' damage (a hit that fits ±1 with the buff one way and not the other; read from its start to the next instance's, at most ${DAMAGE_REACH_SHARE} of its life past its end): the last hit on and the first hit off after it, against the end the check's replay gave it (its hidden holds in; times in s; late: the last hit on less the replay's end, early: the first hit off less it)${Object.keys(assume).length ? ` (under ${Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ")})` : ""}`,
  ];
  let rows = 0;
  const firstOffBy = new Map<string, number>();
  const owner = kitBuff.slice(0, kitBuff.indexOf(":"));
  for (const d of logs) {
    const record = opts.kept?.(d);
    let clocks: DamageClock[];
    if (record) {
      const k = keptDamage(record, d.fx);
      clocks = damageClocksOf(k.windows.kitWindows(kitBuff, owner), d.fx.hits.filter((h) => h.operator === owner), k.sides(kitBuff, owner), (hit) => k.castOf(kitBuff, owner, hit));
    } else {
      opts.progress?.(`clock --by-damage ${d.short}`);
      const fd = fixtureData(data, d.fx);
      const placement = placeHits(fd, d.fx, assume);
      const replay = logBuffReplay(fd, d.fx, placement, { assume });
      const c = engineCheck(fd, d.fx, replay.replay);
      clocks = damageClocks(c, (h) => hitPlace(fd, d.fx, placement, replay, h), kitBuff);
    }
    if (!clocks.length) continue;
    out.push(`  ${d.short}: ${clocks.length} instance(s)`);
    for (const k of clocks) {
      rows++;
      const late = k.lastOn !== null && Number.isFinite(k.end) ? `, late ${k.lastOn - k.end >= 0 ? "+" : ""}${s(k.lastOn - k.end)}` : "";
      const early = k.firstOff !== null && Number.isFinite(k.end) ? `, early ${k.firstOff - k.end >= 0 ? "+" : ""}${s(k.firstOff - k.end)}` : "";
      const cast = (w: string | null) => (w === null ? "" : ` (${w})`);
      if (k.firstOffCast !== null) firstOffBy.set(k.firstOffCast.split(" ")[0] as string, (firstOffBy.get(k.firstOffCast.split(" ")[0] as string) ?? 0) + 1);
      const read = k.sides.length ? `last on ${s(k.lastOn)}${cast(k.lastOnCast)}, first off ${s(k.firstOff)}${cast(k.firstOffCast)}${late}${early} (${k.sides.filter((x) => x.on).length} on, ${k.sides.filter((x) => !x.on).length} off)` : "no hit decides it";
      out.push(`    ${s(k.start).padStart(7)}–${s(k.end)}${k.expired ? "" : " (cut)"}: ${read}`);
      if (opts.verbose) for (const x of k.sides) out.push(`      ${s(x.hit.t)} ${x.hit.event} logged ${x.hit.uncapped ?? x.hit.value}: with it ${x.withIt}, without ${x.without} → ${x.on ? "on" : "off"}`);
    }
  }
  if (!rows) out.push("  no instance in these logs");
  else if (firstOffBy.size) out.push(`  first off by the holder's cast kind: ${[...firstOffBy].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${k} ${n}`).join(", ")} (a kind ending most instances reads a "next skill ends it" rule)`);
  return out.join("\n");
}
