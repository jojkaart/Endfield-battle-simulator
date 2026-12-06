// `efsim zmdlogs resources`: do the engine's resource rules allow the casts the players made, and no more? Per
// operator over the development logs (round 43, resources): SP, the logged casts the replay's own team SP couldn't pay
// (TOPUP: BuffReplay.spTopUps) by the caster and skill kind, and the team's SP income by source; ultimate energy, each
// made ultimate's gain since the operator's previous one against its cost (BuffReplay.ultimates): a gain short of the
// cost is energy the kits miss (a lower bound the log proves: the game allowed the press), and the least ratio of gain to
// cost over every press an upper bound on a gain (players press within moments of a full bar often enough that a gain
// much higher would show as every press late); the first ultimate of each operator apart (the energy it starts with
// isn't in the log); the presses skipped for want of energy (SKIP) and the casts made against the kit's state ("forced"
// CastFlags: a stack or stance the kit says wasn't there). A simulation casts whenever its resources allow, so a rule
// giving too little stops a team casting what players cast, one giving too much lets it cast more than the game does:
// both bias team comparisons.

import { readTable } from "@efsim/data";
import { secondsOf, type GameData } from "@efsim/engine";
import { logBuffReplay } from "./logcheck.ts";
import { ENERGY_LACK_MARGIN, energyLack, laterUltimate, type BuffReplay, type UltimateEnergy } from "./buffreplay.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import { underReadings } from "./views.ts";
import { shortSkill } from "./labels.ts";
import { fixtureStageOf } from "./stage.ts";

/** One fight's resource record (resourceRecord). */
export interface ResourceRecord {
  readonly log: string;
  readonly team: readonly string[];
  /** The logged casts the replay's SP couldn't pay: the caster, its skill and kind, the SP lacked. */
  readonly spShort: readonly { readonly frame: number; readonly operator: string; readonly skillId: string; readonly kind: string; readonly sp: number }[];
  /** The team's SP income by its operator and source kind (`hit` a landing's own SP, `kit` a trigger's, `dodge`, other), over the fight. */
  readonly spIncome: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly ultimates: readonly UltimateEnergy[];
  /** The logged ultimates the replay skipped for want of energy (SKIP lines naming ultimate energy). */
  readonly energySkips: readonly { readonly frame: number; readonly operator: string; readonly why: string }[];
  /** The casts made against the kit's state (CastFlag `forced`). */
  readonly forced: readonly { readonly frame: number; readonly operator: string; readonly skillId: string; readonly why: string }[];
  /**
   * Each short ultimate's placement (UltimatePlacement; round 48, the round-47-stage-resources report point 2). Absent
   * in a record kept before round 48.
   */
  readonly placements?: readonly UltimatePlacement[];
  /**
   * With a TOPUP: whether the team's SP went past its cap (TimelineState.spOverflow) before the first one (a start's
   * extra SP carries only until then; round 48, the round-47-stage-resources report point 3). Absent: no TOPUP, or a
   * record kept before round 48.
   */
  readonly spCappedBeforeTopUp?: boolean;
  /** The casts made before the log began (BuffReplay.beforeLog): SP and energy not kept. Absent before round 52. */
  readonly preFight?: readonly { readonly operator: string; readonly skillId: string; readonly start: number }[];
}

/**
 * How a short ultimate's cast was placed (round 48, the round-47-stage-resources report point 2: c703's Endministrator
 * "first ultimate short at a start at 0" was a cast placed from a buff_common_originum_frozen hit taken as its frame-50
 * hit, found after `resources`, `replay --energy`, `raw` and `casts`): the logged keys of the hits it was placed from
 * and their first time (ms), and whether every one is a key of the ultimate's own hits; none: placed from its cast event
 * or inferred.
 */
export interface UltimatePlacement {
  readonly frame: number;
  readonly operator: string;
  readonly keys: readonly string[];
  readonly at?: number;
  readonly own: boolean;
}

/** The placements of a replay's short ultimates (UltimatePlacement). */
function ultimatePlacements(data: GameData, fx: LogFixture, replay: BuffReplay): UltimatePlacement[] {
  return (replay.ultimates ?? [])
    .filter((u) => energyLack(u) > ENERGY_LACK_MARGIN)
    .map((u) => {
      const m = replay.made.find((x) => x.frame === u.frame && x.cast.operator === u.operator && x.skillId === u.skillId);
      const hits = (m?.cast.landings ?? []).flatMap((l) => (/^\d+$/.test(l.ref) ? [fx.hits[Number(l.ref)]] : [])).filter((h) => h !== undefined);
      const keys = [...new Set(hits.map((h) => h.event ?? "?"))];
      const events = new Set(data.kits.operators[u.operator]?.skills.find((s) => s.skillId === u.skillId)?.hits.flatMap((h) => h.events) ?? []);
      return { frame: u.frame, operator: u.operator, keys, ...(hits.length ? { at: Math.min(...hits.map((h) => h.t)) } : {}), own: keys.every((k) => events.has(k)) };
    });
}

/** A short ultimate's placement in words: "placed from <keys> at <s>", " (not its own hits' keys)" where so. */
export function placementWords(p: UltimatePlacement): string {
  return p.keys.length ? `placed from ${p.keys.join(", ")} at ${(Number(p.at) / 1000).toFixed(2)} s${p.own ? "" : " (not its own hits' keys: a misplaced cast?)"}` : "placed from its cast event (no logged hit of its own)";
}

const sourceKind = (s: string) => (s.startsWith("hit ") ? "hit" : s.startsWith("kit:") ? "kit" : s === "dodge" ? "dodge" : "other");

/**
 * A fight's resource record, from its replay (`assume`: under these readings; `replay`: that replay, made under them,
 * in place of another: measure's worker passes the check's own, scripts/measured-records.ts).
 */
export function resourceRecord(data: GameData, log: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: BuffReplay } = {}): ResourceRecord {
  data = fixtureData(data, fx);
  const replay = opts.replay ?? logBuffReplay(data, fx, undefined, underReadings(opts.assume)).replay;
  const group = (op: string, skill: string) => data.operators[op]?.skillGroups[skill] ?? "?";
  const end = replay.stateAt(Math.max(0, ...replay.hits.map((h) => h.frame)));
  const spIncome: Record<string, Record<string, number>> = {};
  for (const [op, by] of Object.entries(end?.spGained ?? {}))
    for (const [source, v] of Object.entries(by)) {
      const k = sourceKind(source);
      (spIncome[op] ??= {})[k] = (spIncome[op]?.[k] ?? 0) + v;
    }
  return {
    log,
    team: fx.team.map((b) => b.operator),
    spShort: replay.spTopUps.map((x) => ({ ...x, kind: group(x.operator, x.skillId) })),
    spIncome,
    ultimates: replay.ultimates ?? [],
    energySkips: replay.skipped.filter((s) => /ultimate energy/.test(s.why)).map((s) => ({ frame: s.frame, operator: s.cast.operator, why: s.why })),
    forced: replay.castFlags.filter((x) => x.kind === "forced").map((x) => ({ frame: x.frame, operator: x.cast.operator, skillId: x.skillId, why: x.why })),
    placements: ultimatePlacements(data, fx, replay),
    ...(replay.beforeLog?.length ? { preFight: replay.beforeLog } : {}),
    ...(replay.spTopUps.length ? { spCappedBeforeTopUp: (replay.stateAt(Math.max(0, Math.min(...replay.spTopUps.map((x) => x.frame)) - 1))?.spOverflow ?? 0) > 0 } : {}),
  };
}

/**
 * The TOPUP casts by stage kind (`zmdlogs resources --by-stage`; round 48, the round-47-stage-resources report point
 * 3: "a boss rush starts with full SP" was tested on fights picked by hand): per kind and stage, its fights, those with
 * a TOPUP, the casts and SP the replay's team SP couldn't pay, and of the fights with one how many had gone past the
 * SP cap before the first (a start's extra SP would have carried only until then; "?" for records kept before round 48).
 */
export function stageSpLines(records: readonly ResourceRecord[], stages: ReadonlyMap<string, FightStage>, opts: { readonly operators?: readonly string[] } = {}): string[] {
  const mine = (op: string) => !opts.operators?.length || opts.operators.includes(op);
  type Row = { fights: number; topped: number; casts: number; sp: number; capped: number; unknown: number };
  const zero = (): Row => ({ fights: 0, topped: 0, casts: 0, sp: 0, capped: 0, unknown: 0 });
  const kinds = new Map<string, { row: Row; stages: Map<string, Row> }>();
  for (const r of records) {
    const s = stages.get(r.log) ?? { stage: null, kind: "no stage", start: 0 as const };
    const k = kinds.get(s.kind) ?? { row: zero(), stages: new Map<string, Row>() };
    kinds.set(s.kind, k);
    const st = k.stages.get(s.stage ?? "?") ?? zero();
    k.stages.set(s.stage ?? "?", st);
    const short = r.spShort.filter((x) => mine(x.operator));
    for (const x of [k.row, st]) {
      x.fights += 1;
      if (!short.length) continue;
      x.topped += 1;
      x.casts += short.length;
      x.sp += short.reduce((a, y) => a + y.sp, 0);
      if (r.spCappedBeforeTopUp === undefined) x.unknown += 1;
      else if (r.spCappedBeforeTopUp) x.capped += 1;
    }
  }
  const out = [`TOPUP casts by stage kind: the logged casts the replay's team SP couldn't pay, per kind and stage: fights, those with a TOPUP, the casts and SP lacked, and of those fights how many had gone past the SP cap before the first TOPUP (a start's extra SP carries only until then${[...kinds.values()].some((k) => k.row.unknown) ? "; ? a record kept before round 48" : ""}).`];
  out.push(`  ${"stage kind".padEnd(26)} ${"fights".padStart(6)} ${"topup".padStart(5)} ${"casts".padStart(5)} ${"SP".padStart(6)} ${"capped".padStart(6)}`);
  const row = (label: string, x: Row) => `${label} ${String(x.fights).padStart(6)} ${String(x.topped).padStart(5)} ${String(x.casts).padStart(5)} ${x.sp.toFixed(0).padStart(6)} ${`${x.capped}${x.unknown ? ` ?${x.unknown}` : ""}`.padStart(6)}`;
  for (const [kind, k] of [...kinds].sort((a, b) => b[1].row.fights - a[1].row.fights || a[0].localeCompare(b[0]))) {
    out.push(row(`  ${kind.padEnd(26)}`, k.row));
    for (const [stage, st] of [...k.stages].sort((a, b) => b[1].fights - a[1].fights || a[0].localeCompare(b[0]))) if (st.topped) out.push(row(`    ${stage.padEnd(24)}`, st));
  }
  return out;
}


/**
 * A fight's stage for the by-stage tabulation (round 46, the round-45-resources report point 3: the start-bar question
 * was answered by a scratch script joining the records with the stages by hand, its first version reading only some
 * fixtures): the stage (stage.ts fixtureStageOf: the fixture's field, the importer's note, or the one stage listing its
 * enemy at its level; null where none fits), its kind (DungeonTable dungeonCategory; "no stage" where none fits) and
 * the ultimate energy the data starts its team with (GameData.stageEnergy: "full", else 0).
 */
export interface FightStage {
  readonly stage: string | null;
  readonly kind: string;
  readonly start: "full" | 0;
}

let dungeonRows: Readonly<Record<string, unknown>> | undefined;
/** A fight's FightStage (the newest version's DungeonTable for the kind: a stage's category doesn't move between patches). */
export function fightStage(data: GameData, fx: LogFixture): FightStage {
  data = fixtureData(data, fx);
  const stage = fixtureStageOf(data, fx)?.stage ?? null;
  if (stage === null) return { stage, kind: "no stage", start: 0 };
  dungeonRows ??= readTable("rmxlinux", "DungeonTable") as Record<string, unknown>;
  const row = dungeonRows[stage] as { dungeonCategory?: unknown } | undefined;
  const kind = typeof row?.dungeonCategory === "string" && row.dungeonCategory ? row.dungeonCategory : "no category";
  return { stage, kind, start: data.stageEnergy?.[stage]?.start === "full" ? "full" : 0 };
}

/** A first ultimate pressed before the gain since the fight's start paid it (short at a start at 0), beyond the bar's rounding. */
const shortAtZero = (u: Pick<UltimateEnergy, "gained" | "cost">) => u.cost - u.gained > ENERGY_LACK_MARGIN;

/**
 * The first ultimates by stage kind (`zmdlogs resources --by-stage`): per kind, its fights, the operators' first
 * ultimates, those short at a start at 0 (pressed before the gain since the start paid them) and those under 5% of the
 * cost (pressed with next to nothing gained: a full start's sign), and the start the data gives its stages; then per
 * stage of the kind. `stages`: each record's FightStage by its log.
 */
export function stageFirstsLines(records: readonly ResourceRecord[], stages: ReadonlyMap<string, FightStage>, opts: { readonly operators?: readonly string[] } = {}): string[] {
  const mine = (op: string) => !opts.operators?.length || opts.operators.includes(op);
  type Row = { fights: number; first: number; short: number; under5: number; starts: Set<string>; stages: Map<string, { fights: number; first: number; short: number; under5: number; start: string }> };
  const kinds = new Map<string, Row>();
  for (const r of records) {
    const s = stages.get(r.log) ?? { stage: null, kind: "no stage", start: 0 as const };
    const k = kinds.get(s.kind) ?? { fights: 0, first: 0, short: 0, under5: 0, starts: new Set<string>(), stages: new Map() };
    kinds.set(s.kind, k);
    const st = k.stages.get(s.stage ?? "?") ?? { fights: 0, first: 0, short: 0, under5: 0, start: String(s.start) };
    k.stages.set(s.stage ?? "?", st);
    const firsts = r.ultimates.filter((u) => u.first && mine(u.operator));
    const short = firsts.filter(shortAtZero).length;
    const under5 = firsts.filter((u) => u.gained < 0.05 * u.cost).length;
    for (const x of [k, st]) {
      x.fights += 1;
      x.first += firsts.length;
      x.short += short;
      x.under5 += under5;
    }
    k.starts.add(String(s.start));
  }
  const out = [`First ultimates by stage kind (DungeonTable dungeonCategory; the stage: stage.ts fixtureStageOf): each operator's first ultimate of a fight, short at a start at 0 (pressed before the gain since the start paid it) and under 5% of the cost (next to nothing gained: a full start's sign); start: the bar GameData.stageEnergy starts the stage's team with (full, else 0).`];
  out.push(`  ${"stage kind".padEnd(26)} ${"fights".padStart(6)} ${"first".padStart(5)} ${"short".padStart(5)} ${"<5%".padStart(4)}  start`);
  const row = (label: string, x: { fights: number; first: number; short: number; under5: number }, start: string) => `${label} ${String(x.fights).padStart(6)} ${String(x.first).padStart(5)} ${String(x.short).padStart(5)} ${String(x.under5).padStart(4)}  ${start}`;
  for (const [kind, k] of [...kinds].sort((a, b) => b[1].fights - a[1].fights || a[0].localeCompare(b[0]))) {
    out.push(row(`  ${kind.padEnd(26)}`, k, [...k.starts].sort().join(", ")));
    for (const [stage, st] of [...k.stages].sort((a, b) => b[1].fights - a[1].fights || a[0].localeCompare(b[0]))) out.push(row(`    ${stage.padEnd(24)}`, st, st.start));
  }
  return out;
}

const median = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? (s[(s.length - 1) / 2] as number) : ((s[s.length / 2 - 1] as number) + (s[s.length / 2] as number)) / 2) : NaN;
};

/** The view over fights' records: per operator SP lacks, ultimate energy lacks and ratios, the short presses, other gates. */
export function resourcesView(data: GameData, records: readonly ResourceRecord[], opts: { readonly operators?: readonly string[]; readonly top?: number } = {}): string {
  // Two operators of one name (the Endministrator's two ids) apart by their id.
  const named = new Map<string, number>();
  for (const id of Object.keys(data.operators)) named.set(data.operators[id]?.name ?? id, (named.get(data.operators[id]?.name ?? id) ?? 0) + 1);
  const name = (op: string) => {
    const n = data.operators[op]?.name ?? op;
    return (named.get(n) ?? 0) > 1 ? `${n} (${op.replace(/^chr_\d+_/, "")})` : n;
  };
  const mine = (op: string) => !opts.operators?.length || opts.operators.includes(op);
  const top = opts.top ?? 20;
  const out: string[] = [`Resources over ${records.length} fight(s) (zmdlogs resources; round 43): whether the replay's own SP and ultimate energy allow the logged casts.`];

  // SP: per caster and skill kind.
  const sp = new Map<string, { casts: number; sp: number; logs: Set<string> }>();
  for (const r of records)
    for (const x of r.spShort) {
      if (!mine(x.operator)) continue;
      const k = `${name(x.operator)} ${x.kind}`;
      const a = sp.get(k) ?? { casts: 0, sp: 0, logs: new Set<string>() };
      sp.set(k, a);
      a.casts += 1;
      a.sp += x.sp;
      a.logs.add(r.log);
    }
  const spCasts = [...sp.values()].reduce((a, x) => a + x.casts, 0);
  const spSum = [...sp.values()].reduce((a, x) => a + x.sp, 0);
  out.push("", `SP: the logged casts the replay's team SP couldn't pay (TOPUP), by caster and skill kind: ${spCasts} cast(s), ${spSum.toFixed(0)} SP in ${records.filter((r) => r.spShort.some((x) => mine(x.operator))).length} fight(s)`);
  for (const [k, a] of [...sp].sort((x, y) => y[1].sp - x[1].sp)) out.push(`  ${k.padEnd(30)} ${String(a.casts).padStart(3)} cast(s) ${a.sp.toFixed(0).padStart(5)} SP  (${[...a.logs].join(", ")})`);
  const income = new Map<string, number>();
  for (const r of records) for (const [op, by] of Object.entries(r.spIncome)) if (mine(op)) for (const [k, v] of Object.entries(by)) income.set(`${name(op)} ${k}`, (income.get(`${name(op)} ${k}`) ?? 0) + v);
  if (income.size) out.push(`  The team's SP income by operator and source (regeneration aside), over the fights: ${[...income].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", ")}`);

  // Ultimate energy, per operator.
  const ults = records.flatMap((r) => r.ultimates.filter((u) => mine(u.operator)).map((u) => ({ ...u, log: r.log })));
  const ops = [...new Set(ults.map((u) => u.operator))];
  out.push("", `Ultimate energy: each made ultimate's gain since its operator's previous one (BuffReplay.ultimates) against its cost. Later = not its operator's first in the fight nor before the log's first hit: a lack there is a gain the kits miss. The ratio: the bar at the press plus what a full bar lost since (energy + overflow), over the cost; its least over the later presses bounds a gain from above (1.00: some press came right at a full bar).`);
  out.push(`  ${"operator".padEnd(22)} ${"later".padStart(5)} ${"short".padStart(5)} ${"lacked".padStart(7)}  ${"least".padStart(5)} ${"median".padStart(6)} ${"≤1.1".padStart(4)}   first: ${"n".padStart(3)} ${"short".padStart(5)} ${"lacked".padStart(7)}  logs`);
  const rows = ops.map((op) => {
    const mineU = ults.filter((u) => u.operator === op);
    const later = mineU.filter(laterUltimate);
    const first = mineU.filter((u) => !laterUltimate(u));
    const short = (xs: typeof mineU) => xs.filter((u) => energyLack(u) > ENERGY_LACK_MARGIN);
    const ratios = later.map((u) => (u.energy + u.overflow) / u.cost);
    return { op, later, first, shortLater: short(later), shortFirst: short(first), ratios, lacked: short(later).reduce((a, u) => a + energyLack(u), 0), lackedFirst: short(first).reduce((a, u) => a + energyLack(u), 0), logs: new Set(mineU.map((u) => u.log)).size };
  });
  for (const x of rows.sort((a, b) => b.lacked - a.lacked || b.lackedFirst - a.lackedFirst || a.op.localeCompare(b.op))) {
    const least = x.ratios.length ? Math.min(...x.ratios).toFixed(2) : "-";
    const med = x.ratios.length ? median(x.ratios).toFixed(2) : "-";
    out.push(`  ${name(x.op).padEnd(22)} ${String(x.later.length).padStart(5)} ${String(x.shortLater.length).padStart(5)} ${x.lacked.toFixed(0).padStart(7)}  ${least.padStart(5)} ${med.padStart(6)} ${String(x.ratios.filter((q) => q <= 1.1).length).padStart(4)}          ${String(x.first.length).padStart(3)} ${String(x.shortFirst.length).padStart(5)} ${x.lackedFirst.toFixed(0).padStart(7)}  ${x.logs}`);
  }
  const allLater = rows.flatMap((x) => x.later);
  const lackLater = rows.reduce((a, x) => a + x.lacked, 0);
  out.push(`  In all: ${allLater.length} later ultimate(s), ${rows.reduce((a, x) => a + x.shortLater.length, 0)} short by ${lackLater.toFixed(0)} energy; ${rows.reduce((a, x) => a + x.first.length, 0)} first, ${rows.reduce((a, x) => a + x.shortFirst.length, 0)} short by ${rows.reduce((a, x) => a + x.lackedFirst, 0).toFixed(0)}`);
  const early = rows.filter((x) => x.ratios.length >= 5 && Math.min(...x.ratios) > 1.15);
  if (early.length) out.push(`  Full long before every press (≥5 later presses, least ratio above 1.15: a gain up to that much too high is possible, or players hold it): ${early.map((x) => `${name(x.op)} ${Math.min(...x.ratios).toFixed(2)}`).join(", ")}`);

  // The short presses, largest lack first.
  const shortOnes = ults.filter((u) => energyLack(u) > ENERGY_LACK_MARGIN).sort((a, b) => Number(laterUltimate(b)) - Number(laterUltimate(a)) || energyLack(b) - energyLack(a));
  if (shortOnes.length) {
    out.push("", `The short ultimates (later ones first, largest lack first; the gain by source: sp the team's spent natural SP, hits a landing's own, kit:<trigger>; the logged keys it was placed from, flagged where they aren't its own hits'):`);
    const placed = (u: (typeof shortOnes)[number]) => {
      const p = records.find((r) => r.log === u.log)?.placements?.find((x) => x.frame === u.frame && x.operator === u.operator);
      return p ? `; ${placementWords(p)}` : "";
    };
    // The energy a block kept out since its previous ultimate (UltimateEnergy.blocked; round 52, the round-51-energy report point 2).
    const blockedText = (u: (typeof shortOnes)[number]) => (u.blocked && Object.keys(u.blocked).length ? `, blocked ${Object.entries(u.blocked).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", ")}` : "");
    for (const u of shortOnes.slice(0, top)) out.push(`  ${u.log} ${secondsOf(u.frame).toFixed(2).padStart(7)} s  ${name(u.operator)} ${shortSkill(u.skillId)}${laterUltimate(u) ? "" : u.beforeHits ? " (before the first hit)" : " (first)"}: ${u.energy.toFixed(1)} of ${u.cost}, gained ${u.gained.toFixed(1)} (${Object.entries(u.sources).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", ") || "nothing"})${blockedText(u)}${placed(u)}`);
    if (shortOnes.length > top) out.push(`  … ${shortOnes.length - top} more (--top n)`);
  }

  // A press before the log (round 52, the round-51-energy report point 2: e30b's and 25db's first-ultimate shorts).
  const preFight = records.flatMap((r) => (r.preFight ?? []).filter((c) => mine(c.operator)).map((c) => ({ ...c, log: r.log })));
  for (const c of preFight) out.push(`pre-fight press: ${c.log} ${name(c.operator)} ${shortSkill(c.skillId)} at ${(c.start / 1000).toFixed(2)} s, SP and energy not kept (replayrun.ts withCastBeforeLog)`);

  // Other gates.
  const skips = records.flatMap((r) => r.energySkips.filter((s) => mine(s.operator)).map((s) => ({ ...s, log: r.log })));
  const forced = records.flatMap((r) => r.forced.filter((s) => mine(s.operator)).map((s) => ({ ...s, log: r.log })));
  out.push("", `Presses skipped for want of energy (SKIP): ${skips.length}${skips.length ? `: ${skips.slice(0, 8).map((s) => `${s.log} ${secondsOf(s.frame).toFixed(2)} s ${name(s.operator)}`).join(", ")}` : ""}`);
  const byOp = new Map<string, number>();
  for (const f of forced) byOp.set(name(f.operator), (byOp.get(name(f.operator)) ?? 0) + 1);
  out.push(`Casts made against the kit's state (CastFlag forced: a stack or stance the kit says wasn't there): ${forced.length}${byOp.size ? ` (${[...byOp].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")})` : ""}`);
  return out.join("\n");
}
