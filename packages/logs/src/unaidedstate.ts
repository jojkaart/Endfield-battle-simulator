// The unaided simulation's state against the log check's, press by press and firing by firing (round 70, agent A):
// - unaidedStateRows (`zmdlogs unaided <fixture…> --stack <owner:stack>` / `--kit-buff <owner:id>`; the
//   round-69-fire-chains report point 1 with the round-69-team-chains report point 5): per press of the owner, the
//   kit stack's value (or the kit buff's layers and frames left) just before the press in the check's replay
//   (BuffReplay.stateAt the frame before its logged one) and in the simulation (unaidedRun `atPress`: its state at
//   the press's start), DIFF where they part (round 69's Melting Flame and Kay's Naives each took a scratch script and
//   a record in unaided.ts; scripts/probes/kits/unaided-stack.ts, a thin caller since round 71, reads these rows).
// - unaidedStaggerRows (`--stagger`; round 84, the round-74-b-stagger report point 1): the simulation's Stagger bar at
//   each press beside the log's last listed one, and both sides' spans of Staggered landings.
// - unaidedHitStateRows (`--stack|--kit-buff … --at-hits <regex>`; round 71, the round-70-unaided-views report point
//   6): the same value the frame before each landing whose `skillId:hitId` matches, on both sides (what a consuming
//   hit read), and unaidedElementRows (`--element <element>`): both sides' status events of one element in time order;
//   round 69's probe options (unaided-stack.ts `--consumer`, `--hit`, `--element`) as the view's.
// - triggerPairs (`--trigger <owner:trigger>`; the round-69-fire-chains report point 2): a kit trigger's firings in
//   the check's replay (ReplayProbe.refusals) and the simulation's (unaidedRun watchTriggers), paired nearest first
//   within a window, each unpaired one classed by the other side's refusal of the trigger near it (its reason and
//   condition, TriggerRefusal) or "no event", counted per class over the fixtures (round 69 classed Laevatain's
//   final_strike_absorb by hand).

import { advance, createContext, FPS, isStaggered, landedTotal, maxPoise, remainingOf, type GameData, type LandedHit, type TimelineContext, type TimelineState, type TriggerRefusal, type WatchedFiring } from "@efsim/engine";
import type { LogFixture } from "./zmdlogs.ts";
import type { LogBuffReplay } from "./logcheck.ts";
import { logBuffReplay } from "./logcheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { unaidedRun, unaidedScenario, type UnaidedHolds, type UnaidedPress } from "./unaided.ts";

/** What a state row reads: a kit stack (`owner:stack`) or a kit buff (`owner:id`, a KitBuffKey). */
export type UnaidedStateQuestion = { readonly stack: string } | { readonly kitBuff: string };

/** A kit buff's instances on a state: how many and the frames left of the longest (remainingOf); null where none. */
export type KitBuffAt = { readonly layers: number; readonly left: number } | null;

/** One press's state on both sides (unaidedStateRows). */
export interface UnaidedStateRow {
  readonly log: string;
  /** What it reads: a kit stack or a kit buff (`owner:…`). */
  readonly stack?: string;
  readonly kitBuff?: string;
  readonly press: UnaidedPress;
  /** The check's value just before the press's logged frame, and the simulation's at its start (undefined: dropped). */
  readonly check: number | null | KitBuffAt;
  readonly sim?: number | null | KitBuffAt;
  readonly diff: boolean;
}

/** A kit stack's value on a state (null: unset). */
function stackOn(st: TimelineState, spec: string): number | null {
  const at = spec.indexOf(":");
  return st.stacks[spec.slice(0, at)]?.[spec.slice(at + 1)] ?? null;
}

/** A kit buff's instances on a state (KitBuffAt). */
function kitBuffOn(st: TimelineState, spec: string): KitBuffAt {
  const at = spec.indexOf(":");
  const [owner, id] = [spec.slice(0, at), spec.slice(at + 1)];
  const mine = st.buffs.filter((b) => b.owner === owner && b.id === id);
  return mine.length ? { layers: mine.length, left: Math.round(remainingOf(mine, st.frame)) } : null;
}

const same = (a: UnaidedStateRow["check"], b: UnaidedStateRow["sim"]): boolean => (a === null || b === null || typeof a === "number" || typeof b === "number" ? a === b : a.layers === b?.layers);

/**
 * Per press of the question's owner (every press where the owner isn't on the team; `operators` narrows), the value just
 * before the press on each side: the log check's replay's state the frame before its logged frame, the simulation's at
 * its start. A kit buff differs where its layers do (the frames left are shown, not compared).
 */
export function unaidedStateRows(data: GameData, short: string, fx: LogFixture, q: UnaidedStateQuestion, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly operators?: readonly string[] } = {}): UnaidedStateRow[] {
  data = fixtureData(data, fx);
  const spec = "stack" in q ? q.stack : q.kitBuff;
  if (spec.indexOf(":") <= 0) throw new Error(`unaidedStateRows takes owner:${"stack" in q ? "stack" : "id"} (efsim kit <operator> lists them), not ${JSON.stringify(spec)}`);
  const read = (st: TimelineState) => ("stack" in q ? stackOn(st, spec) : kitBuffOn(st, spec));
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const sim = new Map<number, ReturnType<typeof read>>();
  const run = unaidedRun(data, short, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}), atPress: (st, i) => sim.set(i, read(st)) });
  const owner = spec.slice(0, spec.indexOf(":"));
  const onTeam = fx.team.some((b) => b.operator === owner);
  const out: UnaidedStateRow[] = [];
  run.presses.forEach((p, i) => {
    if (opts.operators?.length ? !opts.operators.includes(p.operator) : onTeam && p.operator !== owner) return;
    const st = replay.replay.stateAt(p.logged - 1);
    const check = st ? read(st) : null;
    const s = sim.get(i);
    out.push({ log: short, ...("stack" in q ? { stack: spec } : { kitBuff: spec }), press: p, check, ...(s !== undefined ? { sim: s } : {}), diff: s !== undefined && !same(check, s) });
  });
  return out;
}

const sec = (f: number) => (f / FPS).toFixed(2);
const shortSkill = (s: string) => s.replace(/^chr_\d+_[a-z]+_/, "");
const valueWords = (v: UnaidedStateRow["check"] | undefined, buff: boolean): string => (v === undefined ? "-" : v === null ? (buff ? "off" : "unset") : typeof v === "number" ? String(v) : `${v.layers} layer${v.layers === 1 ? "" : "s"} ${sec(v.left)} s left`);

/** `zmdlogs unaided --stack|--kit-buff`'s lines: per fight each press (`diff`: those that differ) and a count. */
export function unaidedStateLines(data: GameData, rows: readonly UnaidedStateRow[], opts: { readonly diff?: boolean } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out: string[] = [];
  for (const log of [...new Set(rows.map((r) => r.log))]) {
    const mine = rows.filter((r) => r.log === log);
    const sims = mine.filter((r) => "sim" in r);
    out.push(`${log}: ${mine.length} presses, ${sims.length} started in the simulation, ${sims.filter((r) => r.diff).length} differ (the check's value the frame before the logged press, the simulation's at its start)`);
    for (const r of mine) {
      if (opts.diff && !r.diff) continue;
      const p = r.press;
      out.push(`  ${sec(p.logged).padStart(7)} → ${p.start === null ? "dropped" : sec(p.start).padStart(7)}  ${name(p.operator)} ${shortSkill(p.skillId)}${p.as ? ` as ${shortSkill(p.as)}` : ""}${p.gate ? ` [${p.gate}]` : ""}  check ${valueWords(r.check, r.kitBuff !== undefined)}  sim ${valueWords(r.sim, r.kitBuff !== undefined)}${r.diff ? "  DIFF" : ""}`);
    }
  }
  const all = rows.filter((r) => "sim" in r);
  if (new Set(rows.map((r) => r.log)).size > 1) out.push(`${all.length} presses compared over the fights, ${all.filter((r) => r.diff).length} differ`);
  return out;
}

/** One press's Stagger on both sides (unaidedStaggerRows). */
export interface UnaidedStaggerRow {
  readonly log: string;
  readonly press: UnaidedPress;
  /** The enemy's whole Stagger bar. */
  readonly full: number;
  /** The log's last listed bar at or before the press's logged ms and its ms (LogHit.poise); absent before the first. */
  readonly logged?: { readonly bar: number; readonly t: number };
  /** Whether the enemy is Staggered in the log check's replay at the logged frame (held to the log's listing). */
  readonly staggered: boolean;
  /** The simulation's at the press's start: the bar left (0 Staggered), Staggered, inside a boss's break phase (EnemyData.breakPhases); absent: dropped. */
  readonly sim?: { readonly bar: number; readonly staggered: boolean; readonly phase?: true };
  /** The simulation's bar less the log's (positive: the simulation has dealt less); a logged bar of 0 past the check's Stagger is a full one. */
  readonly behind?: number;
  readonly diff: boolean;
}

/** One fight's Staggered landings on one side (UnaidedStaggerFight): the spans they make and their damage's share of the side's. */
export interface StaggeredSide {
  /** First and last Staggered landing (frames) of each span (a landing on an unstaggered enemy between ends one). */
  readonly spans: readonly (readonly [number, number])[];
  readonly share: number;
}

/** One fight's Stagger on both sides (unaidedStaggerRows): its presses' bars and each side's Staggered landings. */
export interface UnaidedStaggerFight {
  readonly log: string;
  readonly rows: readonly UnaidedStaggerRow[];
  readonly check: StaggeredSide;
  readonly sim: StaggeredSide;
}

/** A bar this share of the whole apart counts as different (UnaidedStaggerRow.diff). */
const STAGGER_DIFF = 0.05;

/** The spans of Staggered landings among a side's, in frame order, and their damage's share. */
export function staggeredSide(landings: readonly { readonly frame: number; readonly staggered: boolean; readonly damage: number }[]): StaggeredSide {
  const spans: [number, number][] = [];
  let open = false;
  for (const l of [...landings].sort((a, b) => a.frame - b.frame)) {
    if (l.staggered && open) (spans.at(-1) as [number, number])[1] = l.frame;
    else if (l.staggered) spans.push([l.frame, l.frame]);
    open = l.staggered;
  }
  const total = landings.reduce((a, l) => a + l.damage, 0);
  return { spans, share: total > 0 ? landings.reduce((a, l) => a + (l.staggered ? l.damage : 0), 0) / total : 0 };
}

/**
 * One fight's Stagger bar press by press (`zmdlogs unaided … --stagger`; round 84, the round-74-b-stagger report point
 * 1: round 74 found where the simulation's bar falls behind the log's with three scratch scripts): per press the log's
 * last listed bar and whether the check's replay has the enemy Staggered, against the simulation's bar at the press's
 * start; and each side's spans of Staggered landings. Null for an enemy without a Stagger bar.
 */
export function unaidedStaggerRows(data: GameData, short: string, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly operators?: readonly string[] } = {}): UnaidedStaggerFight | null {
  data = fixtureData(data, fx);
  const full = maxPoise(createContext(data, unaidedScenario(data, fx, undefined, opts.assume)));
  if (!Number.isFinite(full) || full <= 0) return null;
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const sim = new Map<number, NonNullable<UnaidedStaggerRow["sim"]>>();
  const run = unaidedRun(data, short, fx, {
    ...(opts.assume ? { assume: opts.assume } : {}), replay, landings: true, keepInputs: true, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}),
    atPress: (st, i) => {
      const staggered = isStaggered(st, st.frame);
      const phase = st.breakPhase?.at(-1);
      // A Stagger over by then (`until` past) has its bar full again (resources.ts reads it so).
      sim.set(i, { bar: staggered ? 0 : st.stagger.until !== null ? full : st.stagger.poise, staggered, ...(phase && phase.until === undefined ? { phase: true as const } : {}) });
    },
  });
  const listed = fx.hits.flatMap((h) => (h.poise ? [{ t: h.t, bar: h.poise.bar }] : [])).sort((a, b) => a.t - b.t || b.bar - a.bar);
  const rows: UnaidedStaggerRow[] = [];
  run.presses.forEach((p, i) => {
    if (opts.operators?.length && !opts.operators.includes(p.operator)) return;
    const logged = listed.findLast((x) => x.t <= (p.logged / FPS) * 1000);
    const st = replay.replay.stateAt(p.logged);
    const staggered = st ? isStaggered(st, p.logged) : false;
    const s = sim.get(i);
    const behind = s ? s.bar - (staggered ? 0 : logged && logged.bar > 0 ? logged.bar : full) : undefined;
    rows.push({ log: short, press: p, full, ...(logged ? { logged } : {}), staggered, ...(s ? { sim: s } : {}), ...(behind !== undefined ? { behind } : {}), diff: s !== undefined && (s.staggered !== staggered || Math.abs(behind as number) >= STAGGER_DIFF * full) });
  });
  const side = (hs: readonly LandedHit[]) => staggeredSide(hs.flatMap((h) => (h.inputs ? [{ frame: h.frame, staggered: h.inputs.options.staggered === true, damage: landedTotal([h]) }] : [])));
  return { log: short, rows, check: side(replay.replay.hits.filter((h) => h.frame <= run.durationFrames)), sim: side(run.landings ?? []) };
}

/** `--stagger`'s lines: per fight both sides' Staggered spans and shares, then each press (`diff`: those that part). */
export function unaidedStaggerLines(data: GameData, fights: readonly UnaidedStaggerFight[], opts: { readonly diff?: boolean } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out: string[] = [];
  const spans = (s: StaggeredSide) => `${s.spans.length}${s.spans.length ? ` (${s.spans.map(([a, b]) => `${sec(a)}–${sec(b)}`).join(", ")} s)` : ""}, ${(100 * s.share).toFixed(1)}% of its damage`;
  for (const f of fights) {
    const started = f.rows.filter((r) => r.sim);
    out.push(`${f.log}: bar ${f.rows[0]?.full ?? "?"}; spans of Staggered landings: the check's ${spans(f.check)}; the simulation's ${spans(f.sim)}; ${started.length} presses started, ${started.filter((r) => r.diff).length} differ (Staggered on one side, or the bar by ${100 * STAGGER_DIFF}% of it)`);
    for (const r of f.rows) {
      if (opts.diff && !r.diff) continue;
      const p = r.press;
      const logged = `${r.logged ? `${r.logged.bar.toFixed(0)} at ${(r.logged.t / 1000).toFixed(2)} s` : "none listed yet"}${r.staggered ? " Staggered" : ""}`;
      const s = r.sim ? `${r.sim.bar.toFixed(0)}${r.sim.staggered ? " Staggered" : ""}${r.sim.phase ? " in its break phase" : ""}` : "-";
      out.push(`  ${sec(p.logged).padStart(7)} → ${p.start === null ? "dropped" : sec(p.start).padStart(7)}  ${name(p.operator)} ${shortSkill(p.skillId)}  log ${logged}  sim ${s}${r.behind ? `  ${r.behind > 0 ? "+" : "−"}${Math.abs(r.behind).toFixed(0)}` : ""}${r.diff ? "  DIFF" : ""}`);
    }
  }
  if (fights.length > 1) {
    const mean = (g: (f: UnaidedStaggerFight) => number) => fights.reduce((a, f) => a + g(f), 0) / fights.length;
    out.push(`${fights.length} fights with a Stagger bar: spans of Staggered landings, the check's ${fights.reduce((a, f) => a + f.check.spans.length, 0)}, the simulation's ${fights.reduce((a, f) => a + f.sim.spans.length, 0)}; their mean share of a side's damage ${(100 * mean((f) => f.check.share)).toFixed(1)}% against ${(100 * mean((f) => f.sim.share)).toFixed(1)}%; fights the check Staggers and the simulation never: ${fights.filter((f) => f.check.spans.length && !f.sim.spans.length).map((f) => f.log).join(" ") || "none"}`);
  }
  if (!fights.length) out.push("no fight against an enemy with a Stagger bar");
  return out;
}

/** One landing's value on one side (unaidedHitStateRows): a kit stack's or a kit buff's the frame before it landed. */
export interface UnaidedHitStateRow {
  readonly log: string;
  readonly stack?: string;
  readonly kitBuff?: string;
  readonly side: "check" | "sim";
  readonly frame: number;
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  /** undefined: no simulation state before it (a landing before the first press). */
  readonly value?: number | null | KitBuffAt;
}

/**
 * Per landing whose `skillId:hitId` matches `atHits` (of the question's owner, or of `operators`), on both sides, the
 * kit stack's value (the kit buff's layers and time left) the frame before it landed: the log check's replay's
 * (stateAt) and the simulation's (the state after its latest press before the landing, advanced: unaidedRun
 * `afterPress`), in time order. What a consuming hit read (round 69's Melting Flame at Laevatain's empowered battle
 * skill's extra hit: scripts/probes/kits/unaided-stack.ts `--consumer normal_skill --hit extra`).
 */
export function unaidedHitStateRows(data: GameData, short: string, fx: LogFixture, q: UnaidedStateQuestion, atHits: RegExp, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly operators?: readonly string[] } = {}): UnaidedHitStateRow[] {
  data = fixtureData(data, fx);
  const spec = "stack" in q ? q.stack : q.kitBuff;
  if (spec.indexOf(":") <= 0) throw new Error(`unaidedHitStateRows takes owner:${"stack" in q ? "stack" : "id"} (efsim kit <operator> lists them), not ${JSON.stringify(spec)}`);
  const read = (st: TimelineState) => ("stack" in q ? stackOn(st, spec) : kitBuffOn(st, spec));
  const owner = spec.slice(0, spec.indexOf(":"));
  const mine = (h: { readonly operator: string; readonly skillId: string; readonly hitId?: string | undefined }) => (opts.operators?.length ? opts.operators.includes(h.operator) : h.operator === owner) && atHits.test(`${h.skillId}:${h.hitId ?? ""}`);
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const after: { st: TimelineState; ctx: TimelineContext }[] = [];
  const run = unaidedRun(data, short, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay, landings: true, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}), afterPress: (st, _i, ctx) => after.push({ st, ctx }) });
  const what = "stack" in q ? { stack: spec } : { kitBuff: spec };
  const out: UnaidedHitStateRow[] = [];
  for (const h of replay.replay.hits) {
    if (!mine(h)) continue;
    const st = replay.replay.stateAt(h.frame - 1);
    out.push({ log: short, ...what, side: "check", frame: h.frame, operator: h.operator, skillId: h.skillId, hitId: h.hitId ?? "", value: st ? read(st) : null });
  }
  for (const h of run.landings ?? []) {
    if (!mine(h)) continue;
    // The state after the latest press before the landing (the presses' states come in frame order).
    let k = -1;
    for (let i = 0; i < after.length && (after[i] as (typeof after)[number]).st.frame <= h.frame - 1; i++) k = i;
    const s = after[k];
    out.push({ log: short, ...what, side: "sim", frame: h.frame, operator: h.operator, skillId: h.skillId, hitId: h.hitId ?? "", ...(s ? { value: read(advance(s.ctx, s.st, h.frame - 1)) } : {}) });
  }
  return out.sort((a, b) => a.frame - b.frame || a.side.localeCompare(b.side));
}

/** `--at-hits`' lines: per fight each landing (both sides in time order), then per side the landings by value. */
export function unaidedHitStateLines(data: GameData, rows: readonly UnaidedHitStateRow[]): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out: string[] = [];
  const tally = (xs: readonly UnaidedHitStateRow[], buff: boolean) => {
    const m = new Map<string, number>();
    for (const r of xs) {
      const k = buff && r.value && typeof r.value === "object" ? `${r.value.layers} layer${r.value.layers === 1 ? "" : "s"}` : valueWords(r.value, buff);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${k} ×${n}`).join(", ") || "none";
  };
  for (const log of [...new Set(rows.map((r) => r.log))]) {
    const mine = rows.filter((r) => r.log === log);
    const buff = mine[0]?.kitBuff !== undefined;
    const [check, sim] = [mine.filter((r) => r.side === "check"), mine.filter((r) => r.side === "sim")];
    out.push(`${log}: ${check.length} landing(s) in the log check's replay, ${sim.length} in the simulation (the value the frame before each landed)`);
    for (const r of mine) out.push(`  ${sec(r.frame).padStart(7)} ${r.side === "check" ? "check" : "sim  "}  ${name(r.operator)} ${shortSkill(r.skillId)}:${r.hitId}  ${valueWords(r.value, buff)}`);
    out.push(`  by value: check ${tally(check, buff)}; sim ${tally(sim, buff)}`);
  }
  if (!rows.length) out.push("no landing matched --at-hits on either side");
  return out;
}

/** One status event of an element on one side (unaidedElementRows): an infliction, a consumption, a reaction or a burst. */
export interface UnaidedElementRow {
  readonly log: string;
  readonly side: "check" | "sim";
  readonly frame: number;
  readonly kind: string;
  readonly operator: string;
  /** A reaction's status and level (forced: no consumed infliction). */
  readonly status?: string;
  readonly level?: number;
  readonly forced?: true;
  readonly stacks?: number;
}

/**
 * Both sides' status events of one element (TimelineState.reactions of that element: the log check's replay's and the
 * simulation's), in time order (round 69's unaided-stack.ts `--element`, a view's since round 71).
 */
export function unaidedElementRows(data: GameData, short: string, fx: LogFixture, element: string, opts: { readonly assume?: Readonly<Record<string, string>>; readonly replay?: LogBuffReplay; readonly topUp?: boolean; readonly holds?: UnaidedHolds } = {}): UnaidedElementRow[] {
  data = fixtureData(data, fx);
  const replay = opts.replay ?? logBuffReplay(data, fx, opts.assume ? { assume: opts.assume } : {});
  const run = unaidedRun(data, short, fx, { ...(opts.assume ? { assume: opts.assume } : {}), replay, landings: true, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}) });
  const rows = (side: "check" | "sim", rs: TimelineState["reactions"]): UnaidedElementRow[] =>
    rs.filter((r) => "element" in r && r.element === element).map((r) => ({
      log: short, side, frame: r.frame, kind: r.kind, operator: r.operator,
      ...(r.kind === "reaction" ? { status: r.status, level: r.level, ...(r.consumed === null ? { forced: true as const } : {}) } : {}),
      ...("stacks" in r && typeof r.stacks === "number" ? { stacks: r.stacks } : {}),
    }));
  return [...rows("check", replay.replay.reactions), ...rows("sim", run.reactions ?? [])].sort((a, b) => a.frame - b.frame || a.side.localeCompare(b.side));
}

/** `--element`'s lines: per fight each event, both sides in time order, then per side the count by kind. */
export function unaidedElementLines(data: GameData, rows: readonly UnaidedElementRow[], element: string): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out: string[] = [];
  const kinds = (xs: readonly UnaidedElementRow[]) => {
    const m = new Map<string, number>();
    for (const r of xs) m.set(r.kind, (m.get(r.kind) ?? 0) + 1);
    return [...m].map(([k, n]) => `${k} ${n}`).join(", ") || "none";
  };
  for (const log of [...new Set(rows.map((r) => r.log))]) {
    const mine = rows.filter((r) => r.log === log);
    out.push(`${log}: ${element} status events, the log check's replay (${kinds(mine.filter((r) => r.side === "check"))}) and the simulation (${kinds(mine.filter((r) => r.side === "sim"))}):`);
    for (const r of mine) out.push(`  ${r.side === "check" ? "check" : "sim  "} ${sec(r.frame).padStart(7)} ${r.kind}${r.status !== undefined ? ` ${r.status}${r.forced ? " forced" : ""} level ${r.level}` : ""} by ${name(r.operator)}${r.stacks !== undefined ? ` stacks ${r.stacks}` : ""}`);
  }
  if (!rows.length) out.push(`no ${element} status event on either side`);
  return out;
}

/** One firing of a trigger on either side, or a pair (triggerPairs). */
export interface TriggerPair {
  readonly log: string;
  /** The check's firing and the simulation's (frames), either absent for an unpaired one. */
  readonly check?: WatchedFiring;
  readonly sim?: WatchedFiring;
  /**
   * `paired` (within the window), `paired by its event` (the same event label within TRIGGER_EVENT_PAIR_FRAMES: the
   * simulation's press drifted), or for an unpaired firing why the other side lacks it: its refusal there (`refused
   * <reason>: <condition>`) or `no event`.
   */
  readonly class: string;
  /** The other side's refusal behind the class, where there was one. */
  readonly refusal?: TriggerRefusal;
}

/** A refusal's class: its reason and its condition with the numbers (not those inside an id) taken out, so one condition is one class. */
export function refusalClass(r: Pick<TriggerRefusal, "reason" | "detail">): string {
  return `refused ${r.reason}: ${r.detail.replace(/(?<![\w.])-?\d+(\.\d+)?(?![\w.])/g, "n")}`;
}

/** How far (frames) a firing pairs with the other side's, and an unpaired one looks for the other side's refusal. */
export const TRIGGER_PAIR_FRAMES = FPS;

/** How far (frames) a firing still pairs with the other side's on the same event (the simulation's presses drift: lock holds). */
export const TRIGGER_EVENT_PAIR_FRAMES = 5 * FPS;

/**
 * One fight's firings of a kit trigger (`owner:trigger`) on both sides, paired nearest first within `within` frames
 * (TRIGGER_PAIR_FRAMES), then the rest on the same event within TRIGGER_EVENT_PAIR_FRAMES; an unpaired firing is classed
 * by the nearest refusal of the trigger on the other side within `within` (a `by` refusal, another operator's event
 * the trigger doesn't take, left out), else `no event`.
 */
export function triggerPairs(log: string, check: { readonly firings: readonly WatchedFiring[]; readonly refusals: readonly TriggerRefusal[] }, sim: { readonly firings: readonly WatchedFiring[]; readonly refusals: readonly TriggerRefusal[] }, spec: string, within = TRIGGER_PAIR_FRAMES): TriggerPair[] {
  const at = spec.indexOf(":");
  const [owner, trigger] = [spec.slice(0, at), spec.slice(at + 1)];
  const mine = <T extends { readonly owner: string; readonly trigger: string }>(xs: readonly T[]) => xs.filter((x) => x.owner === owner && x.trigger === trigger);
  const [cf, sf] = [mine(check.firings), mine(sim.firings)];
  const [ci, sj] = [new Map<number, { j: number; late: boolean }>(), new Set<number>()];
  const pair = (reach: number, late: boolean) => {
    const cands = cf.flatMap((c, i) => sf.map((s, j) => ({ i, j, d: Math.abs(c.frame - s.frame) }))).filter((x) => x.d <= reach && !ci.has(x.i) && !sj.has(x.j) && (!late || cf[x.i]?.event === sf[x.j]?.event)).sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
    for (const x of cands) if (!ci.has(x.i) && !sj.has(x.j)) {
      ci.set(x.i, { j: x.j, late });
      sj.add(x.j);
    }
  };
  pair(within, false);
  pair(Math.max(within, TRIGGER_EVENT_PAIR_FRAMES), true);
  const why = (frame: number, refusals: readonly TriggerRefusal[]): Pick<TriggerPair, "class" | "refusal"> => {
    const r = mine(refusals).filter((x) => x.reason !== "by" && Math.abs(x.frame - frame) <= within).sort((a, b) => Math.abs(a.frame - frame) - Math.abs(b.frame - frame))[0];
    return r ? { class: refusalClass(r), refusal: r } : { class: "no event" };
  };
  const out: TriggerPair[] = [];
  cf.forEach((c, i) => {
    const j = ci.get(i);
    out.push(j !== undefined ? { log, check: c, sim: sf[j.j] as WatchedFiring, class: j.late ? "paired by its event" : "paired" } : { log, check: c, ...why(c.frame, sim.refusals) });
  });
  sf.forEach((s, j) => {
    if (!sj.has(j)) out.push({ log, sim: s, ...why(s.frame, check.refusals) });
  });
  const frameOf = (p: TriggerPair) => (p.check ?? p.sim)?.frame ?? 0;
  return out.sort((a, b) => frameOf(a) - frameOf(b));
}

/** A fight's triggerPairs from its replays: the check's with the trigger watched (a replay of its own), the simulation's. */
export function unaidedTriggerPairs(data: GameData, short: string, fx: LogFixture, spec: string, opts: { readonly assume?: Readonly<Record<string, string>>; readonly topUp?: boolean; readonly holds?: UnaidedHolds; readonly within?: number } = {}): TriggerPair[] {
  data = fixtureData(data, fx);
  if (spec.indexOf(":") <= 0) throw new Error(`unaided --trigger takes owner:trigger (efsim kit <operator> lists its triggers), not ${JSON.stringify(spec)}`);
  const readings = opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {};
  const watched = logBuffReplay(data, fx, undefined, { ...readings, probe: { refusals: [spec] } });
  const plain = logBuffReplay(data, fx, readings);
  const run = unaidedRun(data, short, fx, { ...readings, replay: plain, ...(opts.topUp !== undefined ? { topUp: opts.topUp } : {}), ...(opts.holds ? { holds: opts.holds } : {}), watchTriggers: [spec] });
  return triggerPairs(short, { firings: watched.replay.triggerFirings ?? [], refusals: watched.replay.triggerRefusals ?? [] }, { firings: run.firings ?? [], refusals: run.refusals ?? [] }, spec, opts.within);
}

/** `zmdlogs unaided --trigger`'s lines: per fight its counts (`list`: each unpaired firing), then the counts per class over the fights. */
export function triggerPairLines(pairs: readonly TriggerPair[], spec: string, opts: { readonly list?: boolean; readonly within?: number } = {}): string[] {
  const counts = (xs: readonly TriggerPair[]) => {
    const m = new Map<string, number>();
    for (const x of xs) {
      const k = x.check && x.sim ? x.class : `${x.check ? "the check's only" : "the simulation's only"}: ${x.class}`;
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    const rank = (k: string) => (k === "paired" ? 0 : k.startsWith("paired") ? 1 : 2);
    return [...m].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const out = [`${spec}: its firings in the log check's replay and the unaided simulation, paired within ${sec(opts.within ?? TRIGGER_PAIR_FRAMES)} s, then on the same event within ${sec(Math.max(opts.within ?? TRIGGER_PAIR_FRAMES, TRIGGER_EVENT_PAIR_FRAMES))} s; an unpaired one by the other side's refusal of the trigger near it, or no event:`];
  const logs = [...new Set(pairs.map((p) => p.log))];
  for (const log of logs) {
    const mine = pairs.filter((p) => p.log === log);
    out.push(`  ${log}: ${counts(mine).map(([k, n]) => `${k} ${n}`).join("; ") || "no firing on either side"}`);
    if (opts.list) for (const p of mine) if (!(p.check && p.sim)) out.push(`      ${p.check ? `check ${sec(p.check.frame)} s on ${p.check.event}` : `sim ${sec((p.sim as WatchedFiring).frame)} s on ${(p.sim as WatchedFiring).event}`}: ${p.class}${p.refusal ? ` (${sec(p.refusal.frame)} s on ${p.refusal.event})` : ""}`);
  }
  if (logs.length > 1) {
    out.push(`over the ${logs.length} fights:`);
    for (const [k, n] of counts(pairs)) out.push(`  ${k.padEnd(72)} ${String(n).padStart(5)}`);
  }
  return out;
}
