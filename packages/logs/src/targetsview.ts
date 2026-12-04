// `efsim zmdlogs targets <fixture>` (round 31, the round-32-stages report point 3): a fight read per target (fixture
// severalTargets) as each target's span in time: its first and last logged hit, its kill or none, its hit count, the
// operators that hit it, and against number-shielded targets (Hard 33's slugs: EnemyData.numberShield) whether
// shieldBreaks counts its first hit as a shield the team's hits broke (each 20 team SP in the replay). The check's
// assignment (BuffReplay.targets.assignment: the hits' targets as the check reads them), not `replay --targets`'
// landing labels, which can differ (6339's T2 had a kill and no LAND line). Round 35 (the round-34 several-targets
// report point 3): each target's logged damage, and against the fixture's HP (severalTargets.hp) how far off it is (a
// killed target's hits sum to its HP where the assignment is right: scripts/probes/targets/target-hp.ts).

import { FPS, type GameData } from "@efsim/engine";
import { logBuffReplay } from "./logcheck.ts";
import { enemyBuffCarriers, shieldBreaks, targetSpans, type BuffCarrier, type TargetAssignment, type TargetSpan } from "./targets.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { secondsText as s } from "./labels.ts";
import { fixtureData } from "./fixturedata.ts";

/**
 * Two assignments' targets matched by what they are, not by their ids (round 33, the round-35-several-targets report
 * point 2: the ids label one assignment, so one moved hit renumbered every target in a json diff): first by an equal
 * logged kill, then the rest by the nearest first and last hit. Each of `a`'s targets to `b`'s, where one is left.
 */
export function matchTargets(a: readonly TargetSpan[], b: readonly TargetSpan[]): Map<number, number> {
  const out = new Map<number, number>();
  const taken = new Set<number>();
  for (const x of a) {
    const y = x.kill !== null ? b.find((t) => !taken.has(t.target) && t.kill === x.kill) : undefined;
    if (y) {
      out.set(x.target, y.target);
      taken.add(y.target);
    }
  }
  const far = (x: TargetSpan, y: TargetSpan) => Math.abs(x.first - y.first) + Math.abs(x.last - y.last);
  for (const x of a) {
    if (out.has(x.target)) continue;
    const y = b.filter((t) => !taken.has(t.target)).sort((p, q) => far(x, p) - far(x, q))[0];
    if (y) {
      out.set(x.target, y.target);
      taken.add(y.target);
    }
  }
  return out;
}

/** A logged hit's key in a fight that two replays share (its time, operator, event and value, then its count among equals). */
function hitKeys(of: ReadonlyMap<LogHit, unknown>): Map<string, LogHit> {
  const seen = new Map<string, number>();
  const out = new Map<string, LogHit>();
  for (const h of [...of.keys()].sort((x, y) => x.t - y.t)) {
    const base = `${h.t}|${h.operator}|${h.event}|${h.value}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.set(`${base}#${n}`, h);
  }
  return out;
}

/**
 * `zmdlogs targets <fixture> --against <id>=<r>`: the assignment under the reading against the plain one, matched by
 * target (matchTargets): each matched pair, the hits whose matched target differs, and the targets whose logged
 * damage moved (against severalTargets.hp where the fixture has it).
 */
export function targetsAgainst(fx: LogFixture, a: TargetAssignment, b: TargetAssignment, label: string): string[] {
  const [sa, sb] = [targetSpans(a), targetSpans(b)];
  const match = matchTargets(sa, sb);
  const dealt = (x: TargetAssignment) => {
    const m = new Map<number, number>();
    for (const [h, t] of x.of) m.set(t.target, (m.get(t.target) ?? 0) + h.value);
    return m;
  };
  const [da, db] = [dealt(a), dealt(b)];
  const hp = fx.severalTargets?.hp;
  const hp1 = (n: number) => (hp !== undefined ? ` (${n - hp >= 0 ? "+" : ""}${Math.round(n - hp)} against HP)` : "");
  const out = [`${fx.id}: the check's targets, plain against ${label}, matched by a logged kill, else the nearest first and last hit (the ids label each assignment; matchTargets)`];
  for (const x of sa) {
    const y = match.get(x.target);
    const before = Math.round(da.get(x.target) ?? 0);
    const after = y !== undefined ? Math.round(db.get(y) ?? 0) : 0;
    out.push(`  T${x.target} -> ${y !== undefined ? `T${y}` : "none"}  ${s(x.first)}-${s(x.last)}${x.kill !== null ? ` kill ${s(x.kill)}` : ""}  damage ${before}${hp1(before)}${after !== before ? ` -> ${after}${hp1(after)}` : " (same)"}`);
  }
  for (const y of sb) if (![...match.values()].includes(y.target)) out.push(`  none -> T${y.target}  ${s(y.first)}-${s(y.last)}  damage ${Math.round(db.get(y.target) ?? 0)}`);
  const kb = hitKeys(b.of);
  const moved: string[] = [];
  for (const [k, h] of hitKeys(a.of)) {
    const ta = a.of.get(h)?.target;
    const hb = kb.get(k);
    const tb = hb !== undefined ? b.of.get(hb)?.target : undefined;
    if (ta === undefined || match.get(ta) === tb) continue;
    // Where targets.ts appliedHitTargets moved it, on either side (HitTarget.applied).
    const [pa, pb] = [a.of.get(h)?.applied, hb !== undefined ? b.of.get(hb)?.applied : undefined];
    const applied = [pa ? `plain: applied, from T${pa.from}` : "", pb ? `${label}: applied, from T${pb.from}` : ""].filter(Boolean).join("; ");
    moved.push(`  ${s(h.t)}  ${h.operator}  ${h.event}  ${h.value}  T${ta} -> ${tb !== undefined ? `T${tb}` : "none"}${tb !== undefined && [...match].some(([p, q]) => q === tb && p !== ta) ? ` (plain's T${[...match].find(([, q]) => q === tb)?.[0]})` : ""}${applied ? ` [${applied}]` : ""}`);
  }
  out.push(`${moved.length} hit(s) on another target than their matched one${moved.length ? ":" : ""}`, ...moved);
  return out;
}

/**
 * `zmdlogs targets <fixture> --carriers`: each enemy-side kit buff instance and the targets its applying landing
 * reached (targets.ts enemyBuffCarriers; round 36 of the friction rounds, the round-38-several-targets report point 3).
 */
export function carrierLines(data: GameData, fx: Pick<LogFixture, "id">, carriers: readonly BuffCarrier[]): string[] {
  const ms = (f: number) => (Number.isFinite(f) ? s((f * 1000) / FPS) : "never");
  const name = (op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");
  const ids = (xs: readonly number[]) => (xs.length ? xs.map((t) => `T${t}`).join(",") : "none");
  const out = [`${fx.id}: ${carriers.length} enemy-side kit buff instance(s) and the targets that carry them: those their applying landing reached (the replay's ids, then the logged hits' it stands for: the first assignment's); the replay keeps one enemy, its debuffs on it through a death`];
  for (const c of carriers) {
    const by = c.landing ? `${name(c.landing.operator)}'s landing at ${ms(c.landing.frame)}${c.landing.operator !== c.buff.slice(0, c.buff.indexOf(":")) ? " (not its owner's)" : ""}` : "no landing at its frame";
    out.push(`  ${ms(c.appliedAt).padEnd(8)}  ${c.buff.replace(/^chr_\d+_/, "")}  until ${ms(c.expiresAt)}  by ${by}  replay ${ids(c.targets)}  logged ${ids(c.logged)}`);
  }
  return out;
}

/** The lines of `zmdlogs targets` for one log (`against`: a reading's assignment against the plain one: targetsAgainst; `carriers`: carrierLines). */
export function targetsView(data: GameData, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly against?: Readonly<Record<string, string>>; readonly carriers?: boolean } = {}): string {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, Object.keys(opts.assume ?? {}).length ? { assume: opts.assume ?? {} } : undefined);
  const assignment = replay.targets?.assignment;
  if (!assignment) return `${fx.id}: the fight isn't read per target (no severalTargets mark, or a reading that reads one target): one target, the whole log`;
  if (opts.carriers) return carrierLines(data, fx, enemyBuffCarriers(replay)).join("\n");
  if (opts.against && Object.keys(opts.against).length) {
    const other = logBuffReplay(data, fx, { assume: { ...(opts.assume ?? {}), ...opts.against } }).replay.targets?.assignment;
    const label = Object.entries(opts.against).map(([k, v]) => `${k}=${v}`).join(", ");
    if (!other) return `${fx.id}: under ${label} the fight isn't read per target`;
    return targetsAgainst(fx, assignment, other, label).join("\n");
  }
  const shielded = data.enemies[fx.enemy.id]?.numberShield !== undefined;
  const broke = new Map(shieldBreaks(assignment).map((b) => [b.target, b.t]));
  const name = (op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");
  const ops = new Map<number, Map<string, number>>();
  const dealt = new Map<number, number>();
  for (const [h, x] of assignment.of) {
    const m = ops.get(x.target) ?? new Map<string, number>();
    m.set(h.operator, (m.get(h.operator) ?? 0) + 1);
    ops.set(x.target, m);
    dealt.set(x.target, (dealt.get(x.target) ?? 0) + h.value);
  }
  const hp = fx.severalTargets?.hp;
  const out = [
    `${fx.id}: the check's targets (its assignment of the logged hits, in order of first hit: ${assignment.count} target(s)), each as a span: first and last logged hit (s), its kill (a capped hit) or none logged, its hits, their logged damage${hp !== undefined ? ` and its difference from the fixture's HP (severalTargets.hp ${hp}: a killed target's hits sum to it)` : " (no severalTargets.hp in the fixture: no HP to hold it to)"} and who dealt them${shielded ? "; a number shield its first hit broke (targets.ts shieldBreaks: another target the log hit still alive then; each 20 team SP in the replay), else the stage's unshielding" : ""}`,
    `  target  first     last      kill              hits  damage  ${hp !== undefined ? " ± HP     " : ""}${shielded ? "shield    " : ""}operators`,
  ];
  for (const t of targetSpans(assignment)) {
    const kill = t.kill !== null ? s(t.kill) : "no logged kill";
    const shield = shielded ? (broke.has(t.target) ? "broken    " : "stage     ") : "";
    const who = [...(ops.get(t.target) ?? new Map<string, number>())].sort((a, b) => b[1] - a[1]).map(([op, n]) => `${name(op)} ${n}`).join(", ");
    const sum = Math.round(dealt.get(t.target) ?? 0);
    const off = hp !== undefined ? `${`${sum - hp >= 0 ? "+" : ""}${Math.round(sum - hp)}`.padStart(8)}  ` : "";
    out.push(`  T${String(t.target).padEnd(5)}  ${s(t.first).padEnd(8)}  ${s(t.last).padEnd(8)}  ${kill.padEnd(16)}  ${String(t.hits).padStart(4)}  ${String(sum).padStart(6)}  ${off}${shield}${who}`);
  }
  // The hits the applier rule moved (targets.ts appliedHitTargets, HitTarget.applied; the backlog-after-round-34 point 3).
  const applied = [...assignment.of].filter(([, x]) => x.applied).sort(([p], [q]) => p.t - q.t);
  out.push(`${applied.length} hit(s) moved by the applier rule (targets.ts appliedHitTargets: its landing applied an enemy-side kit buff the later hits show the other target had)${applied.length ? ":" : ""}`);
  for (const [h, x] of applied) out.push(`  ${s(h.t)}  ${name(h.operator)}  ${h.event}  ${h.value}  T${x.applied?.from} -> T${x.target}`);
  return out.join("\n");
}
