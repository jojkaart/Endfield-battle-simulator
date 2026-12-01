// An operator's own buff that no log lists, as a clock of the hidden holds (engine assumption damage-clocks `own`;
// docs/open-problems.md "The 1.7 log refresh" item 7): where its holder's hits' damage fits only with it on, or only with
// it off, the hits around each instance's end bracket that end as a listed run's last listed and next unlisted hits do
// (holdinputs.ts runBounds). Rossi's Moment of Blazing Shadow crit buff (buff_chr_0028_wulfa_combo_criticalrate) is the
// case: never listed, her crit hits read ×1.333 (its Crit DMG) one way or the other where the replay's end is off
// (802e 59.02 s: the ultimate's slash2 50 ms past the replay's end, with the buff in the game).

import { FPS, landingDamage, readingDoesNotApply, readingOf, roundDamage, type GameData, type Modifier, type Readings } from "@efsim/engine";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import type { BuffReplay } from "./buffreplay.ts";
import { engineCheck, readingBasis, type EngineCheck, type HitPlace, type Reading } from "./enginecheck.ts";
import { HOLD_BOUND_TOL_MS, notAClock, type HoldBound } from "./holds.ts";
import { HIDDEN_HOLD_SHARE } from "./holdinputs.ts";
import { holdsMs, replayClockStops, replayHolds } from "./replayclock.ts";
import { worldMs } from "./logcasts.ts";

/** One hit's verdict on an unlisted own buff: its damage fits only with the buff on, or only with it off. */
export interface DamageSide {
  readonly kitBuff: string;
  readonly hit: LogHit;
  readonly on: boolean;
  /** The replay's instance the hit was read against (its start and end, ms). */
  readonly instance: { readonly start: number; readonly end: number };
}

const keyOf = (m: Modifier) => (m.kitBuff ? `${m.kitBuff.owner}:${m.kitBuff.id}` : null);

/** The damage of a reading, or null where it doesn't apply. */
function damageOf(c: EngineCheck, r: Reading): number | null {
  try {
    return roundDamage(landingDamage(c.data, c.target, r.inputs, r.options, r.other).exact);
  } catch (e) {
    if (!readingDoesNotApply(e)) throw e;
    return null;
  }
}

/**
 * The team's own buffs (target self) the log never lists in this fight, which the replay judges and which are clocks
 * (holds.ts notAClock): `owner:id` keys.
 */
export function unlistedOwnBuffs(c: EngineCheck): string[] {
  const listed = new Set<string>();
  for (const h of c.fx.hits) for (const e of [...h.effects, ...h.boundaryEffects, ...h.unquantified]) listed.add(e.buff);
  return [...c.names.defs]
    .filter(([k, def]) => def.target === "self" && !c.replay.unjudgedKitBuffs.has(k) && notAClock(c.data, def, { every: true }) === null && !(c.names.ofKitBuff.get(k) ?? []).some((g) => listed.has(g)))
    .map(([k]) => k);
}

/**
 * Each hit of an unlisted own buff's holder inside one of its instances' reach (from its start to the next instance's,
 * at most HIDDEN_HOLD_SHARE of its life past its end) whose damage fits (±1) with the buff one way and not the other:
 * the primary reading with the buff's modifiers as the replay has them there, or as it valued them at its holder's
 * nearest landing with them where it has none.
 */
export function damageSides(c: EngineCheck, place: (hit: LogHit) => HitPlace, kitBuffs: readonly string[] = unlistedOwnBuffs(c)): DamageSide[] {
  const out: DamageSide[] = [];
  for (const k of kitBuffs) {
    const owner = k.slice(0, k.indexOf(":"));
    const windows = c.replay.kitWindows(k, owner);
    if (!windows.some((w) => w.expired && Number.isFinite(w.end))) continue;
    // Its values as the replay gave them at its holder's landings (frame ms, modifiers).
    const valued = c.replay.hits.flatMap((l) => {
      if (l.operator !== owner || !l.inputs) return [];
      const mods = (l.inputs.options.modifiers ?? []).filter((m) => keyOf(m) === k);
      return mods.length ? [{ t: (l.frame * 1000) / FPS, mods }] : [];
    });
    const hits = c.fx.hits.filter((h) => h.operator === owner);
    windows.forEach((w, i) => {
      if (!w.expired || !Number.isFinite(w.end)) return;
      const next = windows[i + 1]?.start ?? Infinity;
      const reach = Math.min(next, w.end + HIDDEN_HOLD_SHARE * (w.end - w.start));
      for (const hit of hits) {
        if (hit.t <= w.start || hit.t > reach) continue;
        const basis = readingBasis(c, hit, place(hit));
        if ("unknown" in basis.landing) continue;
        const b = basis as Exclude<typeof basis, { readonly landing: { readonly unknown: string } }>;
        const all = b.primary.options.modifiers ?? [];
        const mine = all.filter((m) => keyOf(m) === k);
        const others = all.filter((m) => keyOf(m) !== k);
        const near = mine.length ? null : [...valued].sort((x, y) => Math.abs(x.t - hit.t) - Math.abs(y.t - hit.t))[0];
        if (!mine.length && !near) continue;
        const withMods = (mods: readonly Modifier[]): Reading => ({ ...b.primary, options: { ...b.primary.options, modifiers: [...others, ...mods] } });
        const dOn = damageOf(c, withMods(mine.length ? mine : (near as { mods: Modifier[] }).mods));
        const dOff = damageOf(c, withMods([]));
        if (dOn === null || dOff === null || Math.abs(dOn - dOff) <= 2) continue;
        const actual = hit.uncapped ?? hit.value;
        const on = Math.abs(dOn - actual) <= 1;
        const off = Math.abs(dOff - actual) <= 1;
        if (on === off) continue;
        out.push({ kitBuff: k, hit, on, instance: { start: w.start, end: w.end } });
      }
    });
  }
  return out;
}

/**
 * The hidden holds' bounds from the damage sides (damageSides), per instance: its last hit on (P from its start at
 * least the world time past its end, as a listed run's last listed hit) and the first hit off after it (at most).
 * World time on the replay's applied stops less its placed holds (the replay without hidden holds, as the placement
 * reads every clock), its holder's own slow-downs out under own-slowdown `spares` (they don't hold her own buffs).
 */
export function damageBounds(replay: BuffReplay, sides: readonly DamageSide[], assume: Readings | undefined): HoldBound[] {
  const spares = readingOf(assume, "own-slowdown") === "spares";
  const holds = replayHolds(replay);
  const out: HoldBound[] = [];
  const groups = new Map<string, DamageSide[]>();
  for (const s of sides) {
    const g = `${s.kitBuff}|${s.instance.start}`;
    groups.set(g, [...(groups.get(g) ?? []), s]);
  }
  for (const list of groups.values()) {
    const first = list[0] as DamageSide;
    const owner = first.kitBuff.slice(0, first.kitBuff.indexOf(":"));
    const stops = replayClockStops(replay).filter((st) => !(spares && st.operator === owner && st.kind !== "ultimate"));
    const { start: S, end: E } = first.instance;
    const world = (t: number) => (t >= S ? worldMs(S, t, stops) - holdsMs(holds, S, t) : t - S);
    const late = (t: number) => world(t) - world(E);
    const ons = list.filter((s) => s.on).map((s) => s.hit.t);
    const lastOn = ons.length ? Math.max(...ons) : null;
    const offs = list.filter((s) => !s.on && (lastOn === null || s.hit.t > lastOn)).map((s) => s.hit.t);
    const firstOff = offs.length ? Math.min(...offs) : null;
    const tag = `damage ${first.kitBuff} ${Math.round(S)}→${lastOn ?? "-"}–${firstOff ?? "-"} ms over ${Math.round(E)}`;
    const [lo, hi] = [lastOn === null ? -Infinity : late(lastOn), firstOff === null ? Infinity : late(firstOff)];
    // Off long before the replay's end: a refresh the replay makes and the game didn't (8f32 85.30 s), not a clock.
    if (hi < -2 * HOLD_BOUND_TOL_MS) continue;
    if (lastOn !== null && lo > -HOLD_BOUND_TOL_MS && lo <= HIDDEN_HOLD_SHARE * (E - S)) out.push({ a: Math.round(S), b: lastOn, min: lo - HOLD_BOUND_TOL_MS, max: Infinity, kind: "damage", tag, ex: lo / 1000 });
    if (firstOff !== null) out.push({ a: Math.round(S), b: firstOff, min: -Infinity, max: hi + HOLD_BOUND_TOL_MS, kind: "damage", tag, ex: hi / 1000 });
  }
  return out;
}

/** The damage clocks' bounds of one replay (damage-clocks `own`; none under `none`). */
export function damageClockBounds(data: GameData, fx: LogFixture, replay: BuffReplay, place: (hit: LogHit) => HitPlace, assume: Readings | undefined): HoldBound[] {
  if (readingOf(assume, "damage-clocks") !== "own") return [];
  const c = engineCheck(data, fx, replay);
  const buffs = unlistedOwnBuffs(c);
  if (!buffs.length) return [];
  return damageBounds(replay, damageSides(c, place, buffs), assume);
}
