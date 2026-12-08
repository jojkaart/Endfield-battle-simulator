// An operator's signed bias on the hits it matches (round 43, "operator bias"): its matched landings' counted damage
// against their logged values, counted ÷ logged − 1 over its own matched hits, in total and per skill kind. The
// scoreboard's by-operator |damage error| and "own matched" share are unsigned: a +2% in every fight and a ±2% noise read
// the same there, but only the first skews a team comparison (a simulation of that operator's team is 2% off every
// time). The snapshots keep the total as a describing key (snapshotentry.ts operatorBiasKey; never in a hold-out's
// entry), measure prints the hold-outs' aggregate, and scripts/probes/bias/operator-bias.ts the per-kind split.
//
// What the log check can't value is left out, and counted per operator (OperatorBias.leftOut):
// - `crit`: a hit whose crit the log doesn't give and whose value names neither reading (the part's TotalPart.totalsCrit
//   "expected": the totals take expected crits, so its error is partly the fight's crit luck);
// - `cap`: a killing hit the log caps (LogHit.uncapped above its value: the enemy had that much left);
// - `twin`: a part of a landing the totals count more than once (TotalPart.twin: on its logged hits' other targets in a
//   fight read per target, or a recorded burst logged again on another target), its other targets' readings at the
//   first target's state. Until round 45 a landing key on several targets stood in for it, which missed every real
//   twin (its parts all carry the landing's own target) and left out distinct landings sharing a key instead (9c6e
//   51.23 s, Arcane's attack4 projectiles on targets 3 and 4, each its own logged hit, all within 1%).
// A recorded burst (Si's Artful Intent) counts at its own share, its teammates' part of the record as logged
// (TotalsComparison.recordedShifts, as the per-operator totals take it).
//
// - `assumed`: a match whose verdict is "assumed" by another kit hit of the key (TotalPart.otherKitHit): valued at
//   another landing of its cast, not at its own kit hit, so its error is no bias of the kit's value (round 46, the
//   round-45-bias report point 3: Purrchena's −4.0% mean was 99fb's −7.9%, her combo and ultimate projectiles'
//   matches logged 2,752 counted at 229, found only through `zmdlogs groups --verbose` and `hits --json`; left out,
//   her mean read −1.05%, the hold-outs' mean |bias| 2.58% → 2.06%, no log's verdicts moved). Their own cell is
//   OperatorBias.otherKitHit, beside the operator-fight's largest counted parts by |counted − logged|
//   (OperatorBias.largest).
//
// A part whose verdict is "fallback" (a counterfactual, a boundary layer taken the log's way, passed the hit) counts in
// the bias at the totals' primary reading, as every part does; OperatorBias.fallback says per skill kind how much of the
// kind's |counted − logged| such parts carry (round 64, the round-63-gilberta-camille report point 1: Camille's combo
// bias, −1.2% in most fights, was her Bloodfount Revival layer the primary reading missed on fallback hits, found only
// by hand). It describes; the bias's cells and the snapshots' key don't read it.

import { effectiveKit, parseReactionEvent, type GameData } from "@efsim/engine";
import type { TotalsComparison } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";

/** The skill kinds a bias is split by: a skill's own kind, a kit trigger's hit, a status or reaction's damage. */
export const BIAS_KINDS = ["basic", "battle", "combo", "ultimate", "trigger", "status", "other"] as const;
export type BiasKind = (typeof BIAS_KINDS)[number];

/** Counted and logged damage over some matched hits, and how many. */
export interface BiasCell {
  readonly counted: number;
  readonly logged: number;
  readonly hits: number;
}

/** Why a matched hit is left out of the bias (the module's header). */
export const BIAS_LEFT_OUT = ["crit", "cap", "twin", "assumed"] as const;
export type BiasLeftOut = (typeof BIAS_LEFT_OUT)[number];

/** One counted part of a bias (OperatorBias.largest): its logged hit's ms and event, its verdict, counted and logged. */
export interface BiasPart {
  readonly t: number;
  readonly event: string;
  readonly verdict: string;
  readonly otherKitHit: boolean;
  readonly counted: number;
  readonly logged: number;
}

/**
 * One skill kind's |counted − logged| over its counted parts, and the part of it carried by parts whose verdict is
 * "fallback": their |counted − logged|, their signed counted − logged, and how many.
 */
export interface BiasFallback {
  readonly abs: number;
  readonly fallbackAbs: number;
  readonly fallbackSigned: number;
  readonly fallbackHits: number;
}

/** A kind's fallback share in % (BiasFallback: the fallback parts' |counted − logged| of the kind's; null where it has none). */
export const fallbackSharePct = (f: BiasFallback): number | null => (f.abs > 0 ? (100 * f.fallbackAbs) / f.abs : null);

/** How many of an operator-fight's largest parts OperatorBias.largest keeps. */
export const BIAS_LARGEST = 3;

/** One operator's bias in one fight: in total, per skill kind, and the matched hits left out by why. */
export interface OperatorBias {
  readonly all: BiasCell;
  readonly kinds: Readonly<Partial<Record<BiasKind, BiasCell>>>;
  readonly leftOut: Readonly<Record<BiasLeftOut, number>>;
  /** The matches left out as `assumed` (verdict "assumed" by another kit hit of the key: TotalPart.otherKitHit), their own cell, where any. */
  readonly otherKitHit?: BiasCell;
  /** Its BIAS_LARGEST counted parts by |counted − logged|, largest first (where the totals carry verdicts: engineReport). */
  readonly largest?: readonly BiasPart[];
  /** Per skill kind, how much of its |counted − logged| the parts whose verdict is "fallback" carry (where the totals carry verdicts; the module's header). */
  readonly fallback?: Readonly<Partial<Record<BiasKind, BiasFallback>>>;
}

/** A cell's signed error in % (counted ÷ logged − 1; null without a logged value). */
export const biasPct = (c: BiasCell): number | null => (c.logged > 0 ? 100 * (c.counted / c.logged - 1) : null);

/** The kind a logged hit's damage is split under (BIAS_KINDS): its event's skill kind, a trigger's hit, a status. */
export function biasKindOf(data: GameData, fx: LogFixture, hit: Pick<LogHit, "operator" | "event">): BiasKind {
  data = fixtureData(data, fx);
  if (parseReactionEvent(hit.event)) return "status";
  const build = fx.team.find((b) => b.operator === hit.operator);
  const kit = build ? effectiveKit(data, build) : undefined;
  const skill = kit?.skills.find((s) => s.hits.some((h) => h.events.includes(hit.event)));
  if (skill) return (BIAS_KINDS as readonly string[]).includes(skill.kind) ? (skill.kind as BiasKind) : "other";
  if (kit?.triggers.some((t) => t.do.some((a) => a.kind === "hits" && a.hits.some((h) => h.events.includes(hit.event))))) return "trigger";
  return "other";
}

/**
 * Per operator, the bias of its matched landings in one fight (the totals' parts with a logged hit): counted ÷ logged
 * over the hits the check can value, per skill kind, and the hits left out by why. A part's crit reading is its own
 * (TotalPart.totalsCrit; round 44, the round-43-bias report point 3: each caller joined it back by logged hit).
 */
export function operatorBias(data: GameData, fx: LogFixture, totals: Pick<TotalsComparison, "parts" | "recordedShifts">): Record<string, OperatorBias> {
  data = fixtureData(data, fx);
  const shiftOf = new Map(totals.recordedShifts.map((s) => [`${s.operator}|${s.t}`, s.amount]));
  type Cell = { counted: number; logged: number; hits: number };
  type Fallback = { abs: number; fallbackAbs: number; fallbackSigned: number; fallbackHits: number };
  type Acc = { all: Cell; kinds: Partial<Record<BiasKind, Cell>>; leftOut: Record<BiasLeftOut, number>; otherKitHit?: Cell; largest: BiasPart[]; fallback: Partial<Record<BiasKind, Fallback>> };
  const out = new Map<string, Acc>();
  const kinds = new Map<string, BiasKind>();
  for (const p of totals.parts) {
    const h = p.logged;
    if (!h) continue;
    const a = out.get(h.operator) ?? (out.set(h.operator, { all: { counted: 0, logged: 0, hits: 0 }, kinds: {}, leftOut: { crit: 0, cap: 0, twin: 0, assumed: 0 }, largest: [], fallback: {} }).get(h.operator) as Acc);
    const counted = p.damage + (shiftOf.get(`${h.operator}|${h.t}`) ?? 0);
    const why: BiasLeftOut | null = p.twin ? "twin" : h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value ? "cap" : p.totalsCrit === "expected" ? "crit" : p.otherKitHit && p.verdict === "assumed" ? "assumed" : null;
    if (why) {
      a.leftOut[why]++;
      if (why === "assumed") {
        const c = (a.otherKitHit ??= { counted: 0, logged: 0, hits: 0 });
        c.counted += counted;
        c.logged += h.value;
        c.hits++;
      }
      continue;
    }
    const kk = `${h.operator}|${h.event}`;
    const kind = kinds.get(kk) ?? (kinds.set(kk, biasKindOf(data, fx, h)).get(kk) as BiasKind);
    const cell = (a.kinds[kind] ??= { counted: 0, logged: 0, hits: 0 });
    for (const c of [a.all, cell]) {
      c.counted += counted;
      c.logged += h.value;
      c.hits++;
    }
    if (p.verdict !== undefined) {
      const f = (a.fallback[kind] ??= { abs: 0, fallbackAbs: 0, fallbackSigned: 0, fallbackHits: 0 });
      f.abs += Math.abs(counted - h.value);
      if (p.verdict === "fallback") {
        f.fallbackAbs += Math.abs(counted - h.value);
        f.fallbackSigned += counted - h.value;
        f.fallbackHits++;
      }
      a.largest.push({ t: h.t, event: h.event, verdict: p.verdict, otherKitHit: p.otherKitHit === true, counted, logged: h.value });
      a.largest.sort((x, y) => Math.abs(y.counted - y.logged) - Math.abs(x.counted - x.logged) || x.t - y.t);
      a.largest.length = Math.min(a.largest.length, BIAS_LARGEST);
    }
  }
  return Object.fromEntries(
    [...out]
      .sort(([x], [y]) => x.localeCompare(y))
      .map(([op, { largest, otherKitHit, fallback, ...rest }]): [string, OperatorBias] => [op, { ...rest, ...(otherKitHit ? { otherKitHit } : {}), ...(largest.length ? { largest } : {}), ...(Object.keys(fallback).length ? { fallback } : {}) }]),
  );
}
