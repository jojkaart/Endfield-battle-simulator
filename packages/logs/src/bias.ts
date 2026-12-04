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
// - `twin`: a landing key on several targets (a fight read per target: TotalPart.target), and a logged hit two parts
//   stand for. The totals' own mark of a landing counted on several targets (TotalPart.twin, round 44) differs: it
//   adds the landings counted again on their logged hits' other targets and leaves out distinct landings sharing a key
//   (9c6e: 24 inferred, 96 marked, 2 both); reading it moves several-targets fights' `bias operator` keys, so the
//   inference stays until a round that may move them (the backlog's accuracy list).
// A recorded burst (Si's Artful Intent) counts at its own share, its teammates' part of the record as logged
// (TotalsComparison.recordedShifts, as the per-operator totals take it).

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
export const BIAS_LEFT_OUT = ["crit", "cap", "twin"] as const;
export type BiasLeftOut = (typeof BIAS_LEFT_OUT)[number];

/** One operator's bias in one fight: in total, per skill kind, and the matched hits left out by why. */
export interface OperatorBias {
  readonly all: BiasCell;
  readonly kinds: Readonly<Partial<Record<BiasKind, BiasCell>>>;
  readonly leftOut: Readonly<Record<BiasLeftOut, number>>;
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
  const landingKey = (p: TotalsComparison["parts"][number]) => `${p.operator}|${p.skillId}|${p.hitId}|${p.frame}`;
  // A landing's targets: a key on two is one landing counted per target (a volley's projectiles share a key on one).
  const perLanding = new Map<string, Set<number>>();
  const perHit = new Map<LogHit, number>();
  for (const p of totals.parts) {
    if (!p.logged) continue;
    // Only a fight read per target counts a landing on several targets (TotalPart.target): elsewhere one frame's same
    // hit id is several landings (a volley's projectiles).
    if (p.target !== undefined) perLanding.set(landingKey(p), (perLanding.get(landingKey(p)) ?? new Set()).add(p.target));
    perHit.set(p.logged, (perHit.get(p.logged) ?? 0) + 1);
  }
  const shiftOf = new Map(totals.recordedShifts.map((s) => [`${s.operator}|${s.t}`, s.amount]));
  type Acc = { all: { counted: number; logged: number; hits: number }; kinds: Partial<Record<BiasKind, { counted: number; logged: number; hits: number }>>; leftOut: Record<BiasLeftOut, number> };
  const out = new Map<string, Acc>();
  const kinds = new Map<string, BiasKind>();
  for (const p of totals.parts) {
    const h = p.logged;
    if (!h) continue;
    const a = out.get(h.operator) ?? (out.set(h.operator, { all: { counted: 0, logged: 0, hits: 0 }, kinds: {}, leftOut: { crit: 0, cap: 0, twin: 0 } }).get(h.operator) as Acc);
    const why: BiasLeftOut | null = (perLanding.get(landingKey(p))?.size ?? 0) > 1 || (perHit.get(h) ?? 0) > 1 ? "twin" : h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value ? "cap" : p.totalsCrit === "expected" ? "crit" : null;
    if (why) {
      a.leftOut[why]++;
      continue;
    }
    const counted = p.damage + (shiftOf.get(`${h.operator}|${h.t}`) ?? 0);
    const kk = `${h.operator}|${h.event}`;
    const kind = kinds.get(kk) ?? (kinds.set(kk, biasKindOf(data, fx, h)).get(kk) as BiasKind);
    const cell = (a.kinds[kind] ??= { counted: 0, logged: 0, hits: 0 });
    for (const c of [a.all, cell]) {
      c.counted += counted;
      c.logged += h.value;
      c.hits++;
    }
  }
  return Object.fromEntries([...out].sort(([x], [y]) => x.localeCompare(y)));
}
