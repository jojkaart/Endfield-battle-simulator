// A replay-only landing's own kit effects and whether the log shows each (round 36 of the friction rounds, the
// round-38-several-targets report point 1). The owner's rule (CLAUDE.md, Correctness, round 38): a replay-only hit is a
// whiff (the enemy moved, out of reach) only by its own kit effects, the Stagger, buffs, debuffs, statuses and SP its
// kit attaches to it: absent from the log at its time → whiff; present → it landed and only its damage line is
// missing (a model error); no testable effect of its own → undecided, never a whiff. Another hit's effects prove
// nothing. Round 38 tabulated this by hand (scratch/whiff.ts) for the several-targets fights: whiff 0 in every fight
// (docs/open-problems.md, "The per-hit whiff test").
//
// What the log can show: a hit's Stagger as a step of its target's logged bar (LogHit.poise: the bar before a hit is
// `bar + dealt`, so a step between two logged hits that no logged hit dealt is Stagger the log didn't list a hit for),
// and a kit buff or debuff as a listed lane starting at the hit (LogEffect.since). Inflictions, stacks, SP and energy
// are listed as unlogged: the log records none of them. A describing field (OneSided.own): no share, verdict or
// snapshot key reads it.

import { Attr, effectiveKit, FPS, kitHitEntries, resolveValue, type GameData, type KitHit, type LandedHit } from "@efsim/engine";
import type { TeamBuffNames } from "./enginecheck.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";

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
export function kitHitOf(data: GameData, fx: Pick<LogFixture, "team">, l: LandedHit): KitHit | undefined {
  if (l.inputs?.kind === "hit") return l.inputs.hit;
  if (l.skillId.startsWith("reaction:")) return undefined;
  const build = fx.team.find((b) => b.operator === l.operator);
  return kitHitEntries(build ? effectiveKit(data, build) : undefined).find((e) => e.skillId === l.skillId && e.hit.id === l.hitId)?.hit;
}

/** One fight's index of what the log can show: each listed game buff's lanes (start, hit time), the Stagger records by target. */
interface LogIndex {
  readonly lanes: ReadonlyMap<string, readonly { readonly since: number; readonly t: number }[]>;
  readonly bars: ReadonlyMap<string, readonly LogHit[]>;
  readonly times: readonly number[];
}

const indexes = new WeakMap<LogFixture, LogIndex>();

function logIndex(fx: LogFixture): LogIndex {
  const had = indexes.get(fx);
  if (had) return had;
  const lanes = new Map<string, { since: number; t: number }[]>();
  const bars = new Map<string, LogHit[]>();
  for (const h of fx.hits) {
    for (const e of [...h.effects, ...h.boundaryEffects, ...h.unquantified]) if (e.since !== undefined) lanes.set(e.buff, [...(lanes.get(e.buff) ?? []), { since: e.since, t: h.t }]);
    if (h.poise) bars.set(h.target ?? "", [...(bars.get(h.target ?? "") ?? []), h]);
  }
  const out = { lanes, bars, times: fx.hits.map((h) => h.t).sort((a, b) => a - b) };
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

/** A kit buff applied at `t` against the log's listing: a lane of its game buffs starting at the hit. */
function buffInListing(ix: LogIndex, names: readonly string[], t: number, conditional: boolean): Pick<OwnEffect, "log" | "why"> {
  if (!names.length) return { log: "untestable", why: "the log lists it under no game buff" };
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
      effects.push({ kind: "poise", what, ...poiseOnBars(ix, t, poise, full !== undefined && full > 0 ? full : null) });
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
}

const pct = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const sharesLine = (w: WhiffShares) => (["landed", "whiff", "undecided"] as const).map((k) => `${k} ${pct(w[k].share)} (${w[k].n})`).join(", ");

/**
 * `zmdlogs totals <fixture> --whiffs`: each replay-only row of the fight's totals with its own effects, what the log
 * shows of each and the owner's verdict (landed, whiff, undecided), largest first; then the verdicts' shares of the
 * logged total. A development log's view: a hold-out is never named (measure gives aggregates only).
 */
export function whiffsFightView(data: GameData, fx: Pick<LogFixture, "id">, rows: readonly WhiffRow[], logged: number, top = 40): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const only = rows.filter((r) => r.side === "replay").sort((a, b) => Math.abs(b.damage) - Math.abs(a.damage));
  const out = [
    `${fx.id}: the replay-only rows' own kit effects (owneffects.ts; the owner's rule, CLAUDE.md Correctness: a replay-only hit is a whiff only by its own effects absent from the log at its time; present → landed, its damage line missing; nothing testable → undecided). Stagger reads its targets' logged bars (a step no logged hit dealt), a buff its listed lane's start; inflictions, stacks, SP and energy are unlogged.`,
    `  verdicts (% of the logged total): ${sharesLine(whiffShares(only, logged))}`,
  ];
  for (const r of only.slice(0, top)) {
    out.push(`    ${pct(logged ? (100 * r.damage) / logged : 0).padStart(7)} ${(r.t / 1000).toFixed(2).padStart(7)} s  ${name(r.operator)} ${r.key.replace(/^chr_\d+_[a-z0-9]+_/, "")} [${r.context}]: ${r.own?.verdict ?? "undecided"}`);
    for (const e of r.own?.effects ?? []) out.push(`        ${e.kind} ${e.what}: ${e.log} (${e.why})`);
    if (!r.own?.effects.length) out.push("        no effect of its own");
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
  const out = ["The replay-only rows by the owner's whiff verdict (owneffects.ts: landed, whiff, undecided), as % of each fight's logged total (count):"];
  const sorted = [...fights].sort((a, b) => b.rows.filter((r) => r.side === "replay").reduce((s, r) => s + r.damage, 0) / b.logged - a.rows.filter((r) => r.side === "replay").reduce((s, r) => s + r.damage, 0) / a.logged);
  for (const f of sorted) out.push(`  ${f.fight.padEnd(5)} ${f.group.padEnd(11)} ${sharesLine(whiffShares(f.rows, f.logged))}`);
  const n = fights.length || 1;
  const mean = { landed: 0, whiff: 0, undecided: 0 };
  const by = new Map<string, { landed: number; whiff: number; undecided: number; rows: number }>();
  for (const f of fights) {
    const w = whiffShares(f.rows, f.logged);
    for (const k of ["landed", "whiff", "undecided"] as const) mean[k] += w[k].share / n;
    for (const r of f.rows) {
      if (r.side !== "replay") continue;
      const key = `${name(r.operator)} ${r.skill}`;
      const a = by.get(key) ?? { landed: 0, whiff: 0, undecided: 0, rows: 0 };
      by.set(key, a);
      a[r.own?.verdict ?? "undecided"] += (100 * r.damage) / f.logged / n;
      a.rows++;
    }
  }
  out.push("", `Mean over the ${fights.length} fight(s): landed ${pct(mean.landed)}, whiff ${pct(mean.whiff)}, undecided ${pct(mean.undecided)}`);
  out.push("By operator and skill kind (mean % per fight: landed / whiff / undecided, rows):");
  for (const [k, a] of [...by].sort((x, y) => y[1].landed + y[1].whiff + y[1].undecided - (x[1].landed + x[1].whiff + x[1].undecided)).slice(0, 30)) out.push(`  ${pct(a.landed)} / ${pct(a.whiff)} / ${pct(a.undecided)}  ${k} ×${a.rows}`);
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
