// `efsim zmdlogs gating --kit-buff owner:id <fixture…|--all> [--long]`: a gating buff's windows against the casts it
// allows (round 54, the round-53-laevatain report point 4: Twilight's length was read from Laevatain's casts three
// rounds over, each time by a scratch kit edit, a dataOverride and two scripts parsing `replay --trace-buff` and `casts`
// text). A gating buff is one an owner's skill's `available` reads: the skills that need it (`buffActive`) and those it
// shuts (`not buffActive`). Per replayed window: the last cast that needed it and the first cast it shut after, each
// with the holds the replay's trace put on its expiry before it (BuffReplay.traces) by kind, and the buff's own clock
// there (the time since its press less those holds); the two give a bracket on the kit's duration. `--long` runs the
// buff for LONG_SECONDS (ReplayProbe.buffSeconds), so no early end of the kit's cuts off a later hold.

import type { GameData, KitSkill, Predicate } from "@efsim/engine";
import { effectiveKit, FPS } from "@efsim/engine";
import { operatorLabel, secondsText as s, shortSkill } from "./labels.ts";
import { logBuffReplay } from "./logcheck.ts";
import type { DevFixture } from "./logs.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";
import type { StepCause } from "./replayrecord.ts";

const msOf = (frames: number) => (frames * 1000) / FPS;

/** The duration `--long` gives the buff (seconds): longer than any development log. */
export const LONG_SECONDS = 600;

/** Whether a predicate reads the buff as on (`buffActive`, outside a `not`) or as off (inside one). */
function readsBuff(p: Predicate | undefined, buff: string, negated = false): { on: boolean; off: boolean } {
  const none = { on: false, off: false };
  if (!p || typeof p !== "object") return none;
  if ("buffActive" in p) return p.buffActive === buff ? { on: !negated, off: negated } : none;
  if ("not" in p) return readsBuff(p.not, buff, !negated);
  const list = "all" in p ? p.all : "any" in p ? p.any : null;
  if (!list) return none;
  return list.map((x) => readsBuff(x, buff, negated)).reduce((a, b) => ({ on: a.on || b.on, off: a.off || b.off }), none);
}

/** The owner's skills that need the buff, and those it shuts (KitSkill.available). */
export function gatedSkills(skills: readonly KitSkill[], buff: string): { needs: ReadonlySet<string>; shut: ReadonlySet<string> } {
  const needs = new Set<string>();
  const shut = new Set<string>();
  for (const k of skills) {
    const r = readsBuff(k.available, buff);
    if (r.on) needs.add(k.skillId);
    if (r.off) shut.add(k.skillId);
  }
  return { needs, shut };
}

/** The holds a trace put on the buff's expiry before a bound, by kind (ms; a cut negative). */
export interface GatingHolds {
  readonly total: number;
  readonly parts: readonly { readonly kind: string; readonly ms: number }[];
}

/** One cast bounding the buff's end: when, which skill, the holds before it and the buff's own clock there (ms). */
export interface GatingBound {
  readonly t: number;
  readonly skillId: string;
  readonly holds: GatingHolds;
  readonly own: number;
}

/** One replayed window of the buff (gatingWindows). Times in ms. */
export interface GatingWindow {
  readonly start: number;
  readonly end: number;
  readonly expired: boolean;
  /** The last cast inside it that needed the buff, and the first after that it shut (before the next window). */
  readonly lastNeed?: GatingBound;
  readonly firstShut?: GatingBound;
}

/** What gatingWindows found for a fight: the kit's duration (s; null: not a plain number) and the windows. */
export interface GatingFight {
  readonly seconds: number | null;
  readonly windows: readonly GatingWindow[];
}

/**
 * The kind of a trace step for the holds' split, from its record (BuffTrace.cause; round 56, the round-54-views-records
 * report point 2: a regex on the printed words before): the owner's own skill by id, another's ultimate, another's
 * cast, the hidden holds, the hold at a Stagger break, the log's Stagger steps, pauses, battle events, time to a sample.
 * `skillKind`: a teammate's kit skill's kind (undefined: no such skill), from the fight's own data.
 */
export function stepKind(owner: string, cause: StepCause, skillKind: (operator: string, skillId: string) => string | undefined): string {
  switch (cause.kind) {
    case "cast": {
      if (cause.operator === owner) return `own ${shortSkill(cause.skillId)}`;
      const kind = skillKind(cause.operator, cause.skillId);
      if (kind === undefined) return `cast ${cause.skillId}`;
      return kind === "ultimate" ? "others' ultimates" : "others' casts";
    }
    case "hold":
      return cause.atBreak ? "the holds at Stagger breaks" : "hidden holds";
    case "stagger":
      return "the log's Stagger steps";
    case "pause":
      return "the log's pauses";
    case "event":
      return "battle events";
    case "sample":
      return "time to the next sample";
  }
}

/** The windows of an owner's kit buff in one fight's replay, each bracketed by the casts it gates (see the header). */
export function gatingWindows(data: GameData, fx: LogFixture, owner: string, buff: string, opts: { readonly long?: boolean; readonly assume?: Readonly<Record<string, string>> } = {}): GatingFight {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === owner);
  const kit = build ? effectiveKit(data, build) : undefined;
  const kitBuff = kit?.buffs.find((b) => b.id === buff);
  if (!build || !kit || !kitBuff) throw new Error(`zmdlogs gating: ${fx.id ?? "the log"} has no ${owner}:${buff} (efsim kit <operator> lists its buffs)`);
  const spec = `${owner}:${buff}`;
  const skillKind = (operator: string, skillId: string) => {
    const b = fx.team.find((x) => x.operator === operator);
    return (b ? effectiveKit(data, b)?.skills.find((x) => x.skillId === skillId) : undefined)?.kind;
  };
  const seconds = typeof kitBuff.duration === "number" ? kitBuff.duration : null;
  const ran = opts.long ? LONG_SECONDS : seconds;
  const assume = opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {};
  const { replay } = logBuffReplay(data, fx, undefined, { ...assume, trace: [spec], ...(opts.long ? { probe: { buffSeconds: { [spec]: LONG_SECONDS } } } : {}) });
  const { needs, shut } = gatedSkills(kit.skills, buff);
  const casts = replay.made.filter((m) => m.cast.operator === owner).sort((a, b) => a.frame - b.frame);
  const windows = replay.kitWindows(spec, owner);
  const out = windows.map((w, i): GatingWindow => {
    const from = w.appliedAt ?? Math.round((w.start * FPS) / 1000);
    const next = windows[i + 1];
    const until = next ? (next.appliedAt ?? Math.round((next.start * FPS) / 1000)) : Infinity;
    const traces = replay.traces.filter((x) => x.buff === spec && x.appliedAt === from).sort((a, b) => a.frame - b.frame);
    // Each change of its expiry as a hold: the first one past the duration it ran with (its press's own hold), then
    // each later change; a run-out is none.
    const steps = traces.flatMap((x) => {
      if (x.to === null) return [];
      if (x.from === null) return ran !== null ? [{ frame: x.frame, frames: x.to - from - Math.round(ran * FPS), cause: x.cause }] : [];
      return [{ frame: x.frame, frames: x.to - x.from, cause: x.cause }];
    });
    const bound = (frame: number, skillId: string): GatingBound => {
      const parts = new Map<string, number>();
      for (const x of steps) {
        if (x.frame >= frame || x.frames === 0) continue;
        const kind = stepKind(owner, x.cause, skillKind);
        parts.set(kind, (parts.get(kind) ?? 0) + x.frames);
      }
      const total = [...parts.values()].reduce((a, b) => a + b, 0);
      return { t: msOf(frame), skillId, holds: { total: msOf(total), parts: [...parts].map(([kind, f]) => ({ kind, ms: msOf(f) })) }, own: msOf(frame - from - total) };
    };
    const inside = casts.filter((m) => m.frame >= from && m.frame < until);
    const need = inside.filter((m) => needs.has(m.cast.skillId)).at(-1);
    const after = inside.find((m) => shut.has(m.cast.skillId) && (!need || m.frame > need.frame));
    return {
      start: w.start,
      end: w.end,
      expired: w.expired,
      ...(need ? { lastNeed: bound(need.frame, need.cast.skillId) } : {}),
      ...(after ? { firstShut: bound(after.frame, after.cast.skillId) } : {}),
    };
  });
  return { seconds, windows: out };
}

/** The bracket a window's bounds put on the kit's duration (ms), and the kit's own duration against it. */
export function gatingVerdict(w: GatingWindow, seconds: number | null): string {
  const lo = w.lastNeed?.own;
  const hi = w.firstShut?.own;
  const bracket = `(${lo !== undefined ? s(lo) : "—"}, ${hi !== undefined ? s(hi) : "—"}]`;
  if (seconds === null) return `on its own clock ${bracket} s`;
  const d = seconds * 1000;
  if (lo !== undefined && d <= lo) return `on its own clock ${bracket} s: the kit's ${seconds} s is short by ${s(lo - d)}+ s`;
  if (hi !== undefined && d > hi) return `on its own clock ${bracket} s: the kit's ${seconds} s is long by ${s(d - hi)}+ s`;
  return `on its own clock ${bracket} s: the kit's ${seconds} s inside`;
}

/** `zmdlogs gating`'s text over fights with the owner (the others left out). */
export function gatingView(data: GameData, logs: readonly DevFixture[], owner: string, buff: string, opts: { readonly long?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void } = {}): string {
  const lines: string[] = [];
  const with_ = logs.filter((d) => d.fx.team.some((b) => b.operator === owner));
  let inside = 0;
  let short = 0;
  let long = 0;
  let open = 0;
  with_.forEach((d, i) => {
    opts.progress?.(`gating: ${d.short} (${i + 1}/${with_.length})`);
    const { seconds, windows } = gatingWindows(fixtureData(data, d.fx), d.fx, owner, buff, opts);
    for (const w of windows) {
      const verdict = gatingVerdict(w, seconds);
      if (/ short by /.test(verdict)) short++;
      else if (/ long by /.test(verdict)) long++;
      else if (w.lastNeed && w.firstShut) inside++;
      else open++;
      const end = `${w.expired ? "runs out" : "ends"} ${s(w.end)}${opts.long ? " (--long)" : ""}`;
      lines.push(`${d.short}  ${s(w.start)} → ${end}: ${verdict}`);
      const bound = (label: string, b: GatingBound | undefined) => {
        if (!b) return `    ${label}: none in the window`;
        const parts = b.holds.parts.map((p) => `${p.kind} ${p.ms >= 0 ? "+" : ""}${s(p.ms)}`).join(", ");
        return `    ${label} ${shortSkill(b.skillId)} at ${s(b.t)}: own clock ${s(b.own)} s, holds before it ${s(b.holds.total)} s${parts ? ` (${parts})` : ""}`;
      };
      lines.push(bound("last that needed it", w.lastNeed), bound("first it shut after", w.firstShut));
    }
  });
  const label = operatorLabel(data, owner);
  const head = `${label}'s ${buff}: each replayed window against the casts it gates (the last that needed it, the first it shut after), each with the holds the replay put on its expiry before it by kind and its own clock there (the time since the press less the holds); the two bound the kit's duration${opts.long ? `; run with ${LONG_SECONDS} s (--long), so no early end cuts a hold` : " (--long: run it long, so no early end of the kit's cuts a later hold)"}. Times in s.`;
  const total = `Windows: ${inside} with the kit's duration inside, ${short} short, ${long} long, ${open} undecided (a bound missing), over ${with_.length} log(s).`;
  return [head, ...lines, total].join("\n");
}
