// The unaided simulation's chain and lock questions over its runs (round 70, agent A; the round-69-cast-locks report
// points 2 and 3): what round 69's agents each answered with a scratch script over `zmdlogs unaided --all --json`, read
// from the presses alone (UnaidedRun.presses: measure's kept runs serve, nothing replayed).
// - unaidedLockLines (`zmdlogs unaided --locks`): the cast-lock holds (UnaidedPress gate `lock`, own > 0) split into
//   roots and drift, the roots by kind, every hold by its run's root, per operator and per (previous → held) pair with
//   the log's gap and the simulation's; a root whose press the placement chose among a shared key's skills or opened
//   beside its key's running cast (UnaidedPress sharedKey, split) is a kind of its own, the placement's, not the
//   engine's (scripts/probes/timing/lock-roots.ts's tables, round 69, which now calls these).
// - chainPairLines (`--chain-pairs [--through-skill]`): the logged consecutive basic presses by where the second came
//   against the first's timing (its chain window, its action), by what the second was (the next step, the same step,
//   a chain head, another); through a skill between, by where the basic came against that skill's exclusive end + 30
//   and its action, and whether the skill keeps the chain (SkillTiming.keepsChain).
// - unaidedAgainstLines (`--against <ref>`): two sets of runs of the same fights side by side: the fights' mean
//   error, each moved fight, each operator's mean, the lock holds.

import type { GameData } from "@efsim/engine";
import { FPS } from "@efsim/engine";
import { gateCounts, gateWords, unaidedOperatorRows, unaidedPct, type UnaidedPress, type UnaidedRun } from "./unaided.ts";

/** Frames a press may start after its logged frame and still count as on time (the placement's grain). */
export const LOCK_ON_TIME = 2;

/** A press that started late (more than LOCK_ON_TIME after its logged frame). */
export function pressLate(p: Pick<UnaidedPress, "start" | "logged">): boolean {
  return p.start !== null && p.start > p.logged + LOCK_ON_TIME;
}

/** Each operator's presses of a run in logged order. */
export function pressesByOperator(run: Pick<UnaidedRun, "presses">): Map<string, UnaidedPress[]> {
  const out = new Map<string, UnaidedPress[]>();
  for (const p of run.presses) out.set(p.operator, [...(out.get(p.operator) ?? []), p]);
  for (const ps of out.values()) ps.sort((a, b) => a.logged - b.logged);
  return out;
}

const shortSkill = (s: string) => s.replace(/^chr_\d+_[a-z]+_/, "");
const secs = (f: number) => (f / FPS).toFixed(0);

/** A basic attack of the chain (skillSpecification 1): its timing, or undefined. */
function chainTiming(data: GameData, skillId: string) {
  const t = data.skills[skillId]?.timing;
  return t && t.specification === 1 ? t : undefined;
}

/** A chain step's window naming `next` (not a conditional one). */
function chainWindow(data: GameData, skillId: string, next: string): { from: number; to: number } | undefined {
  return chainTiming(data, skillId)?.windows.find((w) => !w.conditional && w.skills.includes(next));
}

/** A basic attack that starts a chain (a kit basic of skillSpecification 1 that isn't a chain step). */
function chainHead(data: GameData, operator: string, skillId: string): boolean {
  const k = data.kits.operators[operator]?.skills.find((s) => s.skillId === skillId);
  return !!k && k.kind === "basic" && !k.chainStep && chainTiming(data, skillId) !== undefined;
}

/**
 * A lock root's kind: the placement's first (a shared key's choice, a cast opened beside its key's running one: round
 * 69's Zhuang Fangyi attack3 → attack4 and Arcane's attack4 → attack4), then the engine's: a chain step reached through
 * attack presses the log doesn't show ("fill": the logged step past its window, the same step again, steps missing
 * from the log, after a skill), a chain step before its window opens, a basic held by a skill's lock, a skill held by
 * a cast's lock.
 */
export function lockRootKind(data: GameData, prev: UnaidedPress, p: UnaidedPress): string {
  if (p.split) return "placement: a cast opened beside its key's running cast";
  if (p.sharedKey) return `placement: a shared key's choice (${p.placedBy ?? "?"})`;
  const x = prev.as ?? prev.skillId;
  const a = (k: string | null) => `${k !== null && /^[aeiou]/.test(k) ? "an" : "a"} ${k}`;
  if (p.kind !== "basic") return `${p.kind} held by ${a(prev.kind)} cast's lock`;
  if (p.fillers) {
    if (prev.kind !== "basic") return `fill: a chain step after ${a(prev.kind)}`;
    if (chainWindow(data, x, p.skillId)) return "fill: the next step past its window";
    if (x === p.skillId) return "fill: the same step again";
    return "fill: steps missing from the log";
  }
  if (prev.kind === "basic") return chainWindow(data, x, p.skillId) ? "a chain step before its window opens" : "a basic held by a basic's lock";
  return `a basic held by ${a(prev.kind)}'s lock`;
}

/** A count and its frames. */
export interface LockTally {
  n: number;
  frames: number;
}

/** One (operator, previous → held) root pair: its count and frames, the log's gaps and the simulation's (frames). */
export interface LockPair extends LockTally {
  readonly operator: string;
  readonly previous: string;
  readonly held: string;
  readonly fill: boolean;
  /** Of its roots, those on a press the placement chose among a shared key's skills or split (UnaidedPress sharedKey, split). */
  placed: number;
  readonly logGap: number[];
  readonly simGap: number[];
}

/** The lock holds over runs (unaidedLocks). */
export interface UnaidedLocks {
  readonly holds: LockTally;
  readonly roots: LockTally;
  /** Of the roots, those the placement marked (UnaidedPress sharedKey, split). */
  readonly placement: LockTally;
  readonly kinds: Map<string, LockTally>;
  /** Every hold by its run's root: a lock root's kind, another gate, or another operator's press first. */
  readonly runRoots: Map<string, LockTally>;
  readonly operators: Map<string, { holds: LockTally; roots: LockTally }>;
  readonly pairs: Map<string, LockPair>;
}

const add = (m: Map<string, LockTally>, k: string, f: number): void => {
  const e = m.get(k) ?? { n: 0, frames: 0 };
  e.n++;
  e.frames += f;
  m.set(k, e);
};
const bump = (t: LockTally, f: number): void => {
  t.n++;
  t.frames += f;
};

/**
 * The cast-lock holds over the runs (fights against one target): a hold is a press the previous cast's lock held
 * (gate `lock`, own > 0). A root: the operator's previous started press began within LOCK_ON_TIME of its logged frame and
 * this press was judged from its own logged frame (no earlier hold carried into it); drift: the rest. Each hold is also
 * attributed to its run's root (the earliest press of the late run of the operator's presses ending at it).
 */
export function unaidedLocks(data: GameData, runs: readonly Pick<UnaidedRun, "several" | "presses">[], opts: { readonly operators?: readonly string[] } = {}): UnaidedLocks {
  const out: UnaidedLocks = { holds: { n: 0, frames: 0 }, roots: { n: 0, frames: 0 }, placement: { n: 0, frames: 0 }, kinds: new Map(), runRoots: new Map(), operators: new Map(), pairs: new Map() };
  for (const r of runs) {
    if (r.several) continue;
    for (const [op, all] of pressesByOperator(r)) {
      if (opts.operators?.length && !opts.operators.includes(op)) continue;
      const ps = all.filter((p) => p.start !== null);
      ps.forEach((p, i) => {
        if (p.gate !== "lock" || p.own <= 0) return;
        bump(out.holds, p.own);
        const o = out.operators.get(op) ?? { holds: { n: 0, frames: 0 }, roots: { n: 0, frames: 0 } };
        out.operators.set(op, o);
        bump(o.holds, p.own);
        const prev = ps[i - 1];
        const base = (p.start as number) - p.own;
        const isRoot = prev !== undefined && !pressLate(prev) && base <= p.logged + LOCK_ON_TIME;
        // Its run's root: walk back while the press and the one before it are both late.
        let k = i;
        while (k > 0 && pressLate(ps[k - 1] as UnaidedPress) && pressLate(ps[k] as UnaidedPress)) k--;
        const root = ps[k] as UnaidedPress;
        const rootPrev = ps[k - 1];
        const other = "another operator's press first (the simulation's frame)";
        const behind = k === i && !isRoot ? other : root.own > 0 && root.gate !== "lock" ? `the ${root.gate} gate` : root.own > 0 && rootPrev ? `lock root: ${lockRootKind(data, rootPrev, root)}` : other;
        add(out.runRoots, behind, p.own);
        if (!isRoot || !prev) return;
        bump(out.roots, p.own);
        bump(o.roots, p.own);
        if (p.sharedKey || p.split) bump(out.placement, p.own);
        add(out.kinds, lockRootKind(data, prev, p), p.own);
        const previous = prev.as ?? prev.skillId;
        const key = `${op}|${previous}|${p.skillId}|${p.fillers ? 1 : 0}`;
        const e = out.pairs.get(key) ?? { operator: op, previous, held: p.skillId, fill: !!p.fillers, placed: 0, n: 0, frames: 0, logGap: [], simGap: [] };
        bump(e, p.own);
        if (p.sharedKey || p.split) e.placed++;
        e.logGap.push(p.logged - prev.logged);
        e.simGap.push((p.start as number) - (prev.start as number));
        out.pairs.set(key, e);
      });
    }
  }
  return out;
}

const median = (a: readonly number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? NaN;
const byFrames = <T extends LockTally>(m: ReadonlyMap<string, T>) => [...m].sort((a, b) => b[1].frames - a[1].frames || a[0].localeCompare(b[0]));

/** `zmdlogs unaided --locks`' lines (unaidedLocks): `top` root pairs (default 25). */
export function unaidedLockLines(data: GameData, runs: readonly Pick<UnaidedRun, "several" | "presses">[], opts: { readonly operators?: readonly string[]; readonly top?: number } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const l = unaidedLocks(data, runs, opts);
  const out = [
    `lock holds ${l.holds.n} (${secs(l.holds.frames)} s); roots ${l.roots.n} (${secs(l.roots.frames)} s), drift ${l.holds.n - l.roots.n} (${secs(l.holds.frames - l.roots.frames)} s); of the roots, on a press the placement chose among a shared key's skills or opened beside its key's running cast (UnaidedPress sharedKey, split: perhaps the placement's, not the engine's) ${l.placement.n} (${secs(l.placement.frames)} s)`,
    "",
    "roots by kind (count, own seconds):",
    ...byFrames(l.kinds).map(([k, e]) => `  ${k.padEnd(52)} ${String(e.n).padStart(5)} ${secs(e.frames).padStart(5)} s`),
    "",
    "every lock hold by its run's root (count, own seconds):",
    ...byFrames(l.runRoots).map(([k, e]) => `  ${k.padEnd(68)} ${String(e.n).padStart(5)} ${secs(e.frames).padStart(5)} s`),
    "",
    "per operator: lock holds (count, s), roots (count, s):",
    ...[...l.operators].sort((a, b) => b[1].holds.frames - a[1].holds.frames).map(([op, o]) => `  ${name(op).padEnd(18)} ${String(o.holds.n).padStart(5)} ${secs(o.holds.frames).padStart(5)} s   roots ${String(o.roots.n).padStart(4)} ${secs(o.roots.frames).padStart(4)} s`),
    "",
    "root pairs (operator, previous → held press): count, own s, the log's gap and the simulation's (medians, frames):",
  ];
  for (const [, e] of byFrames(l.pairs).slice(0, opts.top ?? 25)) {
    const what = `${name(e.operator).padEnd(14)} ${shortSkill(e.previous)} → ${shortSkill(e.held)}${e.fill ? " [fill]" : ""}${e.placed ? ` [placement ${e.placed}]` : ""}`;
    out.push(`  ${what.padEnd(58)} ${String(e.n).padStart(4)} ${(e.frames / FPS).toFixed(1).padStart(6)} s  log ${String(median(e.logGap)).padStart(4)}  sim ${String(median(e.simGap)).padStart(4)}`);
  }
  return out;
}

/** What a basic press after a chain step was (ChainPair.what). */
export type ChainNext = "the next step" | "the same step" | "a chain head" | "another basic";

/** One logged pair of an operator's consecutive presses (chainPairs). */
export interface ChainPair {
  readonly log: string;
  readonly operator: string;
  /** The first basic press (its logged frame and skill), and with `throughSkill` the skill pressed between. */
  readonly first: string;
  readonly at: number;
  readonly skill?: string;
  /** The second basic press's skill and its logged gap (frames) from the first press, or from the skill between. */
  readonly next: string;
  readonly gap: number;
  /** Where the gap lies against the first's timing (its chain window, its action), or the skill's (its exclusive end + 30, its action). */
  readonly position: string;
  readonly what: ChainNext;
  /** With `throughSkill`: the skill keeps the basic-attack chain (SkillTiming.keepsChain). */
  readonly keepsChain?: boolean;
}

/**
 * The logged consecutive basic presses of each operator (fights against one target): the first a chain step
 * (skillSpecification 1) and the second a basic of the chain, the gap from the first against its chain window (before,
 * inside, after it inside the first's action, after the action), and what the second was against the first's window
 * (ChainNext). With `throughSkill`: a basic, then one non-basic press of the operator, then a basic: the gap from the
 * skill between against its exclusive end + 30 frames and its action, the second against the first basic's window.
 */
export function chainPairs(data: GameData, runs: readonly Pick<UnaidedRun, "log" | "several" | "presses">[], opts: { readonly throughSkill?: boolean; readonly operators?: readonly string[] } = {}): ChainPair[] {
  const out: ChainPair[] = [];
  for (const r of runs) {
    if (r.several) continue;
    for (const [op, ps] of pressesByOperator(r)) {
      if (opts.operators?.length && !opts.operators.includes(op)) continue;
      const step = opts.throughSkill ? 2 : 1;
      for (let i = step; i < ps.length; i++) {
        const [x, y] = [ps[i - step] as UnaidedPress, ps[i] as UnaidedPress];
        const s = opts.throughSkill ? (ps[i - 1] as UnaidedPress) : undefined;
        if (x.kind !== "basic" || y.kind !== "basic" || (s && s.kind === "basic")) continue;
        const tx = chainTiming(data, x.skillId);
        if (!tx || !chainTiming(data, y.skillId)) continue;
        const w = tx.windows.find((v) => !v.conditional && v.skills.some((k) => chainTiming(data, k)));
        const what: ChainNext = w?.skills.includes(y.skillId) ? "the next step" : y.skillId === x.skillId ? "the same step" : chainHead(data, op, y.skillId) ? "a chain head" : "another basic";
        if (s) {
          const ts = data.skills[s.skillId]?.timing;
          if (!ts) continue;
          const gap = y.logged - s.logged;
          const position = gap <= ts.exclusiveFrames + 30 ? "by the skill's exclusive end + 30" : gap <= ts.durationFrames ? "after that, inside the skill's action" : "after the skill's action";
          out.push({ log: r.log, operator: op, first: x.skillId, at: x.logged, skill: s.skillId, next: y.skillId, gap, position, what, keepsChain: ts.keepsChain });
          continue;
        }
        if (!w) continue;
        const gap = y.logged - x.logged;
        const position = gap < w.from ? "before the first's window" : gap <= w.to ? "inside the first's window" : gap <= tx.durationFrames ? "after its window, inside its action" : "after the first's action";
        out.push({ log: r.log, operator: op, first: x.skillId, at: x.logged, next: y.skillId, gap, position, what });
      }
    }
  }
  return out;
}

const CHAIN_NEXT: readonly ChainNext[] = ["the next step", "the same step", "a chain head", "another basic"];
const POSITIONS = ["before the first's window", "inside the first's window", "after its window, inside its action", "after the first's action", "by the skill's exclusive end + 30", "after that, inside the skill's action", "after the skill's action"];

/** `zmdlogs unaided --chain-pairs [--through-skill]`'s lines: rows by position (and keepsChain), columns by what came next; `list`: each pair. */
export function chainPairLines(data: GameData, pairs: readonly ChainPair[], opts: { readonly throughSkill?: boolean; readonly list?: boolean } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const rowOf = (p: ChainPair) => (opts.throughSkill ? `${p.keepsChain ? "keeps the chain" : "ends the chain"}, ${p.position}` : p.position);
  const rows = new Map<string, number[]>();
  for (const p of pairs) {
    const row = rows.get(rowOf(p)) ?? CHAIN_NEXT.map(() => 0);
    (row[CHAIN_NEXT.indexOf(p.what)] as number) += 1;
    rows.set(rowOf(p), row);
  }
  const order = (k: string) => POSITIONS.findIndex((x) => k.endsWith(x));
  const head = opts.throughSkill
    ? "logged basic → skill → basic presses of one operator (the skill's keepsChain; the second basic's logged gap from the skill against its exclusive end + 30 and its action), by what the second basic was against the first's chain window:"
    : "logged consecutive basic presses of one operator (the second's logged gap from the first against the first's chain window and its action), by what the second was:";
  const out = [head, `  ${"".padEnd(56)} ${CHAIN_NEXT.map((c) => c.padStart(14)).join("")}`];
  const rank = (k: string) => (k.startsWith("ends") ? POSITIONS.length : 0) + order(k);
  for (const [k, row] of [...rows].sort((a, b) => rank(a[0]) - rank(b[0]))) out.push(`  ${k.padEnd(56)} ${row.map((n) => String(n).padStart(14)).join("")}`);
  out.push(`  ${pairs.length} pairs`);
  if (opts.list) for (const p of pairs) out.push(`    ${p.log} ${(p.at / FPS).toFixed(2).padStart(7)} s ${name(p.operator)}: ${shortSkill(p.first)}${p.skill ? ` → ${shortSkill(p.skill)}` : ""} → ${shortSkill(p.next)} +${p.gap} frames: ${p.position}, ${p.what}`);
  return out;
}

const pct = (p: number | null | undefined) => (p === null || p === undefined ? "-" : `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`);
const points = (d: number) => `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`;
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/**
 * Two sets of unaided runs of the same fights side by side (`zmdlogs unaided --against <ref>`; round 69's cmp.ts and
 * udiff.ts): the fights against one target both sides have, their total's mean and mean |·| error, the lock holds and
 * the gates, each fight whose error moved (`top`, default 20, the largest move first), each operator whose mean moved.
 */
export function unaidedAgainstLines(data: GameData, before: readonly UnaidedRun[], after: readonly UnaidedRun[], opts: { readonly labels: readonly [string, string]; readonly operators?: readonly string[]; readonly top?: number }): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const [a, b] = opts.labels;
  const was = new Map(before.filter((r) => !r.several).map((r) => [r.log, r]));
  const pairs = after.filter((r) => !r.several && was.has(r.log)).map((r) => [was.get(r.log) as UnaidedRun, r] as const);
  const [olds, news] = [pairs.map(([o]) => o), pairs.map(([, n]) => n)];
  const errs = (rs: readonly UnaidedRun[]) => rs.map((r) => unaidedPct(r.simulated.total, r.logged.total)).filter((e): e is number => e !== null);
  const [e0, e1] = [errs(olds), errs(news)];
  const [l0, l1] = [unaidedLocks(data, olds, opts), unaidedLocks(data, news, opts)];
  const out = [
    `${pairs.length} fights against one target at both (${a} → ${b}${after.length - pairs.length ? `; ${after.length - pairs.length} left out: several targets or no run at ${a}` : ""}): the fight's total simulated ÷ logged − 1, mean ${pct(mean(e0))} → ${pct(mean(e1))}, mean |·| ${mean(e0.map(Math.abs)).toFixed(1)}% → ${mean(e1.map(Math.abs)).toFixed(1)}%`,
    `lock holds ${l0.holds.n} (${secs(l0.holds.frames)} s) → ${l1.holds.n} (${secs(l1.holds.frames)} s); roots ${l0.roots.n} (${secs(l0.roots.frames)} s) → ${l1.roots.n} (${secs(l1.roots.frames)} s)`,
    `gates at ${a}: ${gateWords(gateCounts(olds.flatMap((r) => r.presses)))}`,
    `gates at ${b}: ${gateWords(gateCounts(news.flatMap((r) => r.presses)))}`,
  ];
  const moved = pairs.map(([o, n]) => ({ log: n.log, from: unaidedPct(o.simulated.total, o.logged.total), to: unaidedPct(n.simulated.total, n.logged.total) })).filter((m) => m.from !== null && m.to !== null && Math.abs((m.to as number) - (m.from as number)) >= 0.05);
  moved.sort((x, y) => Math.abs((y.to as number) - (y.from as number)) - Math.abs((x.to as number) - (x.from as number)) || x.log.localeCompare(y.log));
  out.push(`fights whose error moved (${moved.length}; the largest ${Math.min(moved.length, opts.top ?? 20)}):`);
  for (const m of moved.slice(0, opts.top ?? 20)) out.push(`  ${m.log}  ${pct(m.from).padStart(8)} → ${pct(m.to).padStart(8)}  ${points((m.to as number) - (m.from as number))} points`);
  const [r0, r1] = [new Map(unaidedOperatorRows(olds).map((r) => [r.operator, r])), new Map(unaidedOperatorRows(news).map((r) => [r.operator, r]))];
  const ops = [...new Set([...r0.keys(), ...r1.keys()])].filter((op) => !opts.operators?.length || opts.operators.includes(op));
  const change = (op: string) => (r1.get(op)?.mean ?? 0) - (r0.get(op)?.mean ?? 0);
  const changed = ops.filter((op) => Math.abs(change(op)) >= 0.05).sort((x, y) => Math.abs(change(y)) - Math.abs(change(x)) || x.localeCompare(y));
  out.push(`operators whose mean moved (${changed.length} of ${ops.length}; fights, the mean of its damage's error per fight ${a} → ${b}):`);
  for (const op of changed) out.push(`  ${name(op).padEnd(18)} ${String(r1.get(op)?.fights ?? r0.get(op)?.fights ?? 0).padStart(3)}  ${pct(r0.get(op)?.mean).padStart(8)} → ${pct(r1.get(op)?.mean).padStart(8)}  ${points(change(op))} points`);
  return out;
}
