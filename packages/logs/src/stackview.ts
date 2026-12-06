// `efsim zmdlogs stack <owner:stack> [fixture…|--all] [--at-cast <skill>]`: a kit stack's value at each cast the
// replay made, over one log or every one with its owner (round 18, the log-only report point 3: Typhoeus's missing
// Sign took `replay --trace-stack` per log and a scratch script grepping "signs N → 0" lines across 12 logs). From the
// replay's stack trace (BuffReplay.stackTraces, `--trace-stack`'s changes) and its made casts (BuffReplay.made): the
// value before the cast's frame, the value just before its owner's next cast (what the cast left), and the changes
// between with their steps.

import type { GameData, KitHit } from "@efsim/engine";
import { FPS } from "@efsim/engine";
import type { MadeCast } from "./buffreplay.ts";
import { operatorLabel, secondsText as s, shortSkill } from "./labels.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { StackTrace } from "./replayrecord.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

const msOf = (frames: number) => (frames * 1000) / FPS;

/** A kit stack's value at one cast the replay made (stackAtCasts). Times in ms. */
export interface StackAtCast {
  readonly t: number;
  readonly operator: string;
  /** The skill it was made as, and the one placed where they differ. */
  readonly skillId: string;
  readonly placed?: string;
  /** The value before its frame, and just before its owner's next cast (or the fight's end); null: unset. */
  readonly before: number | null;
  readonly after: number | null;
  /** The changes from its frame to then: "a → b at <step>". */
  readonly changes: readonly string[];
  /**
   * Where the row's span changed nothing: the changes on its owner's next cast's frame, which belong to the next row
   * (round 54, the round-53-laevatain report point 5: a use-up late to that frame, 7b54 34.47 s, against one lost,
   * 1a77 60.47 s, printed "4 → 4" alike). Absent where the span changed the value or that frame changes nothing.
   */
  readonly atNext?: readonly string[];
  /**
   * Where the made skill's consumer of the stack (a hit whose StackRequirement names it) sits on a part the cast's taken
   * jumps skip, as the replay's JUMPDROP / BOTHPATHS records give the path (consumerPath): the jumps and what became of
   * each, and the consumer (round 56, the round-55-laevatain report point 3: 1a77's 60.47 s battle skill read "4 → 4",
   * its 30 → 80 jump dropped for a Magma Fragment tick, so the extra hit that consumes Melting Flame was never on its
   * path; found only through `decisions --kind JUMPDROP`).
   */
  readonly path?: string;
}

/**
 * A cast's path as its JUMPDROP / BOTHPATHS records give it (MadeCast.dropped, keptSkipped, and the other planned jumps
 * each names: PlannedJump), and whether a hit of `hits` gated by `stack` (KitHit.requires) lands in a part its taken
 * jumps skip: "30 → 80 dropped (JUMPDROP), 37 → 215 taken, 214 → 231 unreached: its consumer empowered_extra (frame
 * 104) on a skipped part". Undefined without such a record, or where no consumer is skipped.
 */
export function consumerPath(hits: readonly KitHit[], stack: string, m: Pick<MadeCast, "dropped" | "keptSkipped">): string | undefined {
  if (!m.dropped?.length && !m.keptSkipped?.length) return undefined;
  const jumps = new Map<string, { from: number; to: number; taken: boolean; words: string }>();
  const key = (j: { from: number; to: number }) => `${j.from}|${j.to}`;
  for (const j of m.dropped ?? []) jumps.set(key(j), { from: j.from, to: j.to, taken: false, words: "dropped (JUMPDROP)" });
  for (const j of m.keptSkipped ?? []) jumps.set(key(j), { from: j.from, to: j.to, taken: true, words: "taken (BOTHPATHS)" });
  for (const j of [...(m.dropped ?? []), ...(m.keptSkipped ?? [])].flatMap((x) => x.path ?? [])) {
    if (!jumps.has(key(j))) jumps.set(key(j), { from: j.from, to: j.to, taken: j.fate === "kept", words: j.fate === "kept" ? "taken" : j.fate });
  }
  const list = [...jumps.values()].sort((a, b) => a.from - b.from || a.to - b.to);
  // The parts the taken jumps skip, walking the cast from its start (a jump inside a skipped part isn't reached).
  const skipped: [number, number][] = [];
  let at = 0;
  for (const j of list) {
    if (!j.taken || j.from < at) continue;
    skipped.push([j.from, j.to]);
    at = j.to;
  }
  const consumers = hits.filter((h) => h.requires?.stack === stack).flatMap((h) => (h.frames ?? []).filter((f) => skipped.some(([a, b]) => f >= a && f < b)).map((f) => `${h.id} (frame ${f})`));
  if (!consumers.length) return undefined;
  return `${list.map((j) => `${j.from} → ${j.to} ${j.words}`).join(", ")}: its consumer ${consumers.join(", ")} on a skipped part`;
}

/**
 * A kit stack's value at each cast of the replay (by default its owner's; `skill`: the casts whose made skill matches,
 * any operator's), from one replay with the stack traced.
 */
export function stackAtCasts(data: GameData, fx: LogFixture, owner: string, stack: string, opts: { readonly skill?: RegExp; readonly assume?: Readonly<Record<string, string>> } = {}): StackAtCast[] {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, undefined, { trace: [`stack:${owner}:${stack}`], ...(opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {}) });
  const changes: StackTrace[] = replay.stackTraces.filter((x) => x.operator === owner && x.stack === stack).sort((a, b) => a.frame - b.frame);
  const valueBefore = (f: number): number | null => {
    const last = changes.filter((x) => x.frame < f).at(-1);
    return last ? last.to : (changes[0]?.from ?? null);
  };
  const made = replay.made.filter((m) => !m.cast.unlogged).sort((a, b) => a.frame - b.frame);
  const ownerCasts = made.filter((m) => m.cast.operator === owner);
  const out: StackAtCast[] = [];
  for (const m of made) {
    if (opts.skill ? !opts.skill.test(m.skillId) : m.cast.operator !== owner) continue;
    const next = ownerCasts.find((x) => x.frame > m.frame);
    const end = next ? next.frame : Infinity;
    const between = changes.filter((x) => x.frame >= m.frame && x.frame < end);
    const atNext = between.length ? [] : changes.filter((x) => x.frame === end);
    const text = (x: StackTrace) => `${x.from ?? "unset"} → ${x.to ?? "unset"} at ${s(msOf(x.frame))} (${x.step})`;
    const path = m.cast.operator === owner && m.skillId !== null ? consumerPath(data.kits.operators[owner]?.skills.find((k) => k.skillId === m.skillId)?.hits ?? [], stack, m) : undefined;
    out.push({
      t: msOf(m.frame),
      operator: m.cast.operator,
      skillId: m.skillId,
      ...(m.skillId !== m.cast.skillId ? { placed: m.cast.skillId } : {}),
      before: valueBefore(m.frame),
      after: between.length ? (between.at(-1) as StackTrace).to : valueBefore(m.frame),
      changes: between.map(text),
      ...(atNext.length ? { atNext: atNext.map(text) } : {}),
      ...(path !== undefined ? { path } : {}),
    });
  }
  return out;
}

/** `zmdlogs stack`: per log its casts' lines (stackAtCasts), then a count per skill and value before. */
export function stackView(data: GameData, logs: readonly DevFixture[], owner: string, stack: string, opts: { readonly skill?: RegExp; readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void } = {}): string {
  const val = (v: number | null) => (v === null ? "unset" : String(v));
  const out = [
    `${operatorLabel(data, owner)}:${stack} at each cast the replay made (${opts.skill ? `skills matching /${opts.skill.source}/, any operator's` : `${operatorLabel(data, owner)}'s casts`}): its value before the cast's frame → just before ${operatorLabel(data, owner)}'s next cast, and the changes between (BuffReplay.stackTraces, as replay --trace-stack prints them); a row whose span changed nothing adds {the changes on the next cast's frame}, the next row's (none: nothing changed it there either); {path: …} the owner's cast's jumps where its consumer of the stack sits on a part they skip (the JUMPDROP / BOTHPATHS records); times in s.`,
  ];
  const tally = new Map<string, number>();
  let n = 0;
  for (const d of logs) {
    if (!d.fx.team.some((b) => b.operator === owner)) continue;
    opts.progress?.(`stack ${d.short}`);
    const rows = stackAtCasts(fixtureData(data, d.fx), d.fx, owner, stack, opts);
    n++;
    if (!rows.length) continue;
    out.push("", `${d.short}:`);
    for (const r of rows) {
      out.push(`  ${s(r.t).padStart(7)}  ${operatorLabel(data, r.operator)} ${shortSkill(r.skillId)}${r.placed ? ` (placed as ${shortSkill(r.placed)})` : ""}: ${val(r.before)} → ${val(r.after)}${r.changes.length ? `  [${r.changes.join("; ")}]` : ""}${r.atNext ? `  {on the next cast's frame: ${r.atNext.join("; ")}}` : ""}${r.path ? `  {path: ${r.path}}` : ""}`);
      const k = `${shortSkill(r.skillId)} at ${val(r.before)}`;
      tally.set(k, (tally.get(k) ?? 0) + 1);
    }
  }
  out.push("", `Over ${n} log(s) with ${operatorLabel(data, owner)}: casts by skill and the value before them:`, ...[...tally].sort((a, b) => b[1] - a[1]).map(([k, c]) => `  ${String(c).padStart(4)}  ${k}`));
  return out.join("\n");
}
