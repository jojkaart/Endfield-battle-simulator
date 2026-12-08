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

import { FPS, landingDamage, readingDoesNotApply, roundDamage, type GameData, type Modifier } from "@efsim/engine";
import { engineCheck, landingOf, readingBasis, type EngineCheck, type HitPlace, type Reading } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { placeHits, type Placement } from "./logcasts.ts";
import { hitPlace, logBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import type { BuffReplay } from "./buffreplay.ts";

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
 * keeps a buff past the log's listing (round 32, the round-33-arcane report point 1).
 */
export function damageSideOf(c: EngineCheck, place: (hit: LogHit) => HitPlace, kitBuff: string, holder: string = kitBuff.slice(0, kitBuff.indexOf(":"))): (hit: LogHit) => DamageSide | null {
  // Its values as the replay gave them at its holder's landings (frame ms, modifiers): for a hit read without it.
  const valued = c.replay.hits.flatMap((l) => {
    if (l.operator !== holder || !l.inputs) return [];
    const mods = (l.inputs.options.modifiers ?? []).filter((m) => keyOf(m) === kitBuff);
    return mods.length ? [{ t: (l.frame * 1000) / FPS, mods }] : [];
  });
  return (hit) => {
    const basis = readingBasis(c, hit, place(hit));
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

/** Each replayed instance of a kit buff (`owner:id`) at its owner, with the hits whose damage decides it on or off. */
export function damageClocks(c: EngineCheck, place: (hit: LogHit) => HitPlace, kitBuff: string): DamageClock[] {
  const owner = kitBuff.slice(0, kitBuff.indexOf(":"));
  const windows = c.replay.kitWindows(kitBuff, owner);
  const sideOf = damageSideOf(c, place, kitBuff, owner);
  const hits = c.fx.hits.filter((h) => h.operator === owner);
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
      return side ? castOfHit(c, place(side.hit), side.hit) : null;
    };
    return { start: w.start, end: w.end, expired: w.expired, lastOn, firstOff, lastOnCast: castAt(lastOn), firstOffCast: castAt(firstOff), sides };
  });
}

const s = (ms: number | null) => (ms === null || !Number.isFinite(ms) ? "-" : (ms / 1000).toFixed(2));

/** The view's lines over development logs (never a hold-out: DevFixture). `verbose`: every deciding hit. */
export function damageClockView(data: GameData, logs: readonly DevFixture[], kitBuff: string, opts: { readonly assume?: Readonly<Record<string, string>>; readonly verbose?: boolean; readonly progress?: (line: string) => void } = {}): string {
  const assume = opts.assume ?? {};
  const out = [
    `${kitBuff}: each replayed instance's end read from its holder's hits' damage (a hit that fits ±1 with the buff one way and not the other; read from its start to the next instance's, at most ${DAMAGE_REACH_SHARE} of its life past its end): the last hit on and the first hit off after it, against the end the check's replay gave it (its hidden holds in; times in s; late: the last hit on less the replay's end, early: the first hit off less it)${Object.keys(assume).length ? ` (under ${Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ")})` : ""}`,
  ];
  let rows = 0;
  const firstOffBy = new Map<string, number>();
  for (const d of logs) {
    opts.progress?.(`clock --by-damage ${d.short}`);
    const fd = fixtureData(data, d.fx);
    const placement = placeHits(fd, d.fx, assume);
    const replay = logBuffReplay(fd, d.fx, placement, { assume });
    const c = engineCheck(fd, d.fx, replay.replay);
    const clocks = damageClocks(c, (h) => hitPlace(fd, d.fx, placement, replay, h), kitBuff);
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
