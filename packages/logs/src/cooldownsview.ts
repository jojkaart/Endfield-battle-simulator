// `efsim zmdlogs cooldowns`: every pair of an operator's consecutive casts of one skill in the replay, with the gap,
// the cooldown the first set, how far the ready frame moved since (cuts, a teammate's reduction, a combo rate's change),
// the slack (the second's frame less its ready frame; negative: a COOLDOWN decision line) and the first cast's context:
// inside another operator's stop or slow-down (the placement's passStops), and the stops between (round 25, the
// cooldowns report point 1: a cooldown lead needs the pairs that weren't early as its baseline, and three probes over
// logBuffReplay gave it: scripts/probes/cooldowns/combo-slack.ts). A summary per operator and skill (pairs, the
// smallest slacks) and per slack bucket (pairs, how many first casts inside a stop): "the tables are off" against
// "this case is special". Where the ready frame moved, what set it, as the engine recorded it (round 46, the
// round-45-time-gates report point 3: Rossi's combo-2 pair read as counter-evidence to a cooldown change until a
// cli-ab run showed her cooldown group's later cast decided its ready frame; round 48, the round-46-structure report
// point 1: TimelineState.readySets, cooldownSetters).

import { Attr, FPS, secondsOf, type ActiveBuff, type GameData, type ReadySet } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import { operatorLabel, shortSkill } from "./labels.ts";
import { logBuffReplay } from "./logcheck.ts";
import { passStops, placeHits } from "./logcasts.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

/** One pair of consecutive casts of a skill. */
export interface CooldownPair {
  readonly log: string;
  readonly operator: string;
  readonly kind: string;
  readonly skillId: string;
  readonly first: number;
  readonly second: number;
  /** The cooldown the first set (frames: its ready frame after it, less its frame), when the state has it. */
  readonly set?: number;
  /** How far the ready frame moved between the first and the second (frames; + later). */
  readonly moved?: number;
  /** Where it moved: the last setting between (cooldownSetters) other than a combo rate's change, and how many. */
  readonly setBy?: CooldownSetter;
  readonly setters?: number;
  /** The settings at a combo-rate buff's start or end (CooldownSetter `rate`), and the last one's buffs. */
  readonly atRate?: number;
  readonly rateBuff?: string;
  /**
   * The combo-rate buffs (attribute 93 or 100) on the team right after the first cast, by id and count: its `set` ran
   * at their rate (round 47: 6271's and c77c's Kay set 2.3–2.6 s of her 6 s under 32–40 of Tower 25's layers).
   */
  readonly rateAtSet?: readonly { readonly id: string; readonly count: number }[];
  /** The second's frame less its ready frame (frames; negative: made before the replay's cooldown had it ready). */
  readonly slack: number;
  /** The first cast fell inside another operator's stop or slow-down. */
  readonly inside: boolean;
  /** Others' ultimate stops and combo slow-downs between the two (frames each kind). */
  readonly ultimateHeld: number;
  readonly slowdownHeld: number;
}

/** A log's pairs (`kinds`: only these cast kinds; `operators`: only these operators'). */
export function cooldownPairs(data: GameData, log: string, fx: LogFixture, opts: { readonly kinds?: readonly string[]; readonly operators?: readonly string[]; readonly assume?: Readonly<Record<string, string>> } = {}): CooldownPair[] {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, Object.keys(opts.assume ?? {}).length ? { assume: opts.assume ?? {} } : undefined);
  const stops = passStops(data, fx, placeHits(data, fx));
  const made = replay.made.filter((m): m is (typeof replay.made)[number] & { readonly skillId: string } => m.skillId !== null && !m.cast.unlogged && (!opts.kinds?.length || opts.kinds.includes(m.cast.kind ?? "")) && (!opts.operators?.length || opts.operators.includes(m.cast.operator)));
  const out: CooldownPair[] = [];
  for (let i = 0; i < made.length; i++) {
    const b = made[i] as (typeof made)[number];
    const a = made.slice(0, i).findLast((x) => x.cast.operator === b.cast.operator && x.skillId === b.skillId);
    if (!a || b.skillId === null) continue;
    const ready = replay.stateAt(b.frame - 1)?.readyAt[b.skillId];
    if (ready === undefined) continue;
    const after = replay.stateAt(a.frame + 1)?.readyAt[b.skillId];
    const moved = after !== undefined ? Math.ceil(ready) - Math.ceil(after) : 0;
    const steps = moved !== 0 ? cooldownSetters(replay, b.skillId, a.frame, b.frame) : [];
    const setters = steps.filter((x) => x.by !== "rate");
    const rated = steps.filter((x) => x.by === "rate");
    const atSet = comboRateBuffs(replay.stateAt(a.frame + 1)?.buffs ?? []);
    const rateAtSet = [...new Set(atSet.map((x) => x.id))].map((id) => ({ id, count: atSet.filter((x) => x.id === id).length }));
    const others = stops.filter((x) => x.operator !== b.cast.operator);
    const held = (ultimate: boolean) => others.filter((x) => (Math.min(...x.scales) === 0) === ultimate).reduce((n, x) => n + Math.max(0, Math.min(x.start + x.scales.length, b.frame) - Math.max(x.start, a.frame)), 0);
    out.push({
      log,
      operator: b.cast.operator,
      kind: b.cast.kind ?? "",
      skillId: b.skillId,
      first: a.frame,
      second: b.frame,
      ...(after !== undefined ? { set: Math.ceil(after) - a.frame, moved } : {}),
      ...(setters.length ? { setBy: setters.at(-1) as CooldownSetter, setters: setters.length } : {}),
      ...(rated.length ? { atRate: rated.length, rateBuff: rated.at(-1)?.what as string } : {}),
      ...(rateAtSet.length ? { rateAtSet } : {}),
      slack: b.frame - Math.ceil(ready),
      inside: others.some((x) => x.start <= a.frame && x.start + x.scales.length > a.frame),
      ultimateHeld: held(true),
      slowdownHeld: held(false),
    });
  }
  return out;
}

/**
 * A setting of a skill's ready frame between two of its casts, as the engine recorded it (TimelineState.readySets,
 * ReadySet: its frame, the skill's operator, the ready frame before and after, its source; round 48, the
 * round-46-structure report point 1: until then this view re-derived it from states either side of every step), and
 * its kind: `cast` (a cast of the skill itself: castCooldowns), `group` (a cast of another skill of its cooldown group,
 * whose cooldown it takes when longer), `trigger` (a kit trigger's `cooldown` action: a cut, a reduction, a set;
 * `trigger` its `owner:id`), `rate` (a combo-rate buff, attribute 93 or 100, began or ended and the cooldown was
 * rebased: rebaseCooldowns; `rate` the buffs' ids: Tower 25's buff_tower_025_combo_cd_down, a layer at every combo
 * cast, round 47's 6a02 ready frames 0.1–0.3 s sooner at each teammate's combo), `revival` (a level script's
 * ResetComboSkill). Nothing else moves a ready frame: a skill's cooldown runs on through stops and holds.
 */
export interface CooldownSetter extends ReadySet {
  readonly by: "cast" | "group" | "trigger" | "rate" | "revival";
  /** `cast`, `group`: the skill cast; `trigger`: the trigger's `owner:id`; `rate`: the buffs' ids. */
  readonly what: string;
}

/**
 * The buffs among `buffs` that set combo cooldowns' recovery rate (attribute 93 ComboSkillCooldownRecoveryScalar, 100
 * ComboSkillCooldownReduction: resources.ts RATE_ATTRS), whoever they reach (Tower 25's layers are the team's).
 */
export function comboRateBuffs<B extends Pick<ActiveBuff, "attrs">>(buffs: readonly B[]): B[] {
  return buffs.filter((b) => b.attrs?.some((a) => a.attr === Attr.ComboSkillCooldownRecoveryScalar || a.attr === Attr.ComboSkillCooldownReduction));
}

/** A ReadySet's kind and subject (CooldownSetter). */
export function setterOf(x: ReadySet): CooldownSetter {
  const [kind, ...rest] = x.source.split(" ");
  const by = kind === "cast" || kind === "group" || kind === "trigger" || kind === "rate" ? kind : "revival";
  return { ...x, by, what: rest.join(" ") };
}

/**
 * The settings of `skillId`'s ready frame strictly between `from` and `to` (frames), in order: the replay's own record
 * (TimelineState.readySets at `to`).
 */
export function cooldownSetters(replay: Pick<BuffReplay, "stateAt">, skillId: string, from: number, to: number): CooldownSetter[] {
  return (replay.stateAt(to)?.readySets ?? []).filter((x) => x.skillId === skillId && x.frame > from && x.frame < to).map(setterOf);
}

/**
 * The settings of `skillId`'s ready frame in the step of a cast at `frame` (TimelineState.readySets at that frame), and
 * the ready frame they left: the cooldown the cast actually set (its table's, a trigger's cut at the cast, a combo
 * rate's: round 48, the round-46-structure report point 2), undefined where none set it.
 */
export function readyAfterCast(replay: Pick<BuffReplay, "stateAt">, skillId: string, frame: number): { readonly ready: number; readonly sets: readonly CooldownSetter[] } | undefined {
  const sets = (replay.stateAt(frame + 1)?.readySets ?? []).filter((x) => x.skillId === skillId && x.frame === frame).map(setterOf);
  const last = sets.at(-1);
  return last ? { ready: last.to, sets } : undefined;
}

/** A setter in words, for `operator`'s skill (its move in s). */
export function setterWords(data: Pick<GameData, "operators">, operator: string, x: CooldownSetter): string {
  const d = x.to - (x.from ?? x.frame);
  const by = `${d >= 0 ? "+" : "−"}${secondsOf(Math.abs(d)).toFixed(2)} s`;
  const at = `at ${secondsOf(x.frame).toFixed(2)} s`;
  switch (x.by) {
    case "cast":
      return `${x.operator === operator ? "its own" : `${operatorLabel(data, x.operator)}'s`} ${shortSkill(x.what)} cast ${at} (${by}: castCooldowns)`;
    case "group":
      return `its cooldown group's ${shortSkill(x.what)} cast ${at} (${by}: castCooldowns)`;
    case "trigger": {
      const [owner, id] = x.what.split(":");
      return `${owner === operator ? "its own" : `${operatorLabel(data, owner ?? "")}'s`} trigger ${id} ${at} (${by}: its cooldown action)`;
    }
    case "rate":
      return `a combo-rate buff's start or end ${at} (${by}: ${x.what}, rebaseCooldowns)`;
    default:
      return `a level script's ResetComboSkill ${at} (${by})`;
  }
}

const s = (f: number) => secondsOf(f).toFixed(2);

/** The combo-rate buffs a pair's `set` ran under (CooldownPair.rateAtSet), in words: "" for none. */
function rateWords(p: CooldownPair): string {
  return p.rateAtSet?.length ? ` (at a combo rate: ${p.rateAtSet.map((x) => `${x.count > 1 ? `${x.count} × ` : ""}${x.id}`).join(", ")})` : "";
}

/** Where a pair's ready frame moved (its setters, the combo-rate changes), in words. */
function movedWords(data: Pick<GameData, "operators">, p: CooldownPair): string {
  const parts = [
    p.setBy ? `last set by ${setterWords(data, p.operator, p.setBy)}${(p.setters ?? 1) > 1 ? `; ${p.setters} settings` : ""}` : p.atRate ? undefined : "none recorded",
    p.atRate ? `${p.atRate} at a combo-rate buff's start or end (${p.rateBuff}: rebaseCooldowns)` : undefined,
  ];
  return parts.filter((x) => x !== undefined).join("; ");
}

/** Slack buckets (s) for the summary. */
const BUCKETS: readonly [number, number][] = [[-Infinity, 0], [0, 0.5], [0.5, 2], [2, 5], [5, Infinity]];

/** The view's lines (`within`: only pairs with at most this slack, s, listed; the summaries count every pair). */
export function cooldownsView(data: GameData, pairs: readonly CooldownPair[], opts: { readonly within?: number } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const shown = pairs.filter((p) => opts.within === undefined || p.slack <= opts.within * FPS);
  const lines = [
    `Each pair of an operator's consecutive casts of one skill in the replay (${pairs.length} pair(s)${opts.within !== undefined ? `; listed: slack ≤ ${opts.within} s, ${shown.length}` : ""}): first → second (s), the gap, the cooldown the first set ("at a combo rate": the buffs of attribute 93 or 100 it ran under) and how far the ready frame moved since (+ later, − sooner; "last set by": the last setting the engine recorded between, other than a combo rate's (a cooldown group's cast, a trigger's cooldown action: TimelineState.readySets), and how many; "at a combo-rate buff's start or end": settings where one began or ended, Tower 25's layer at each combo cast; "none recorded": no setting between, the ready frame's rounding), the slack (second − ready; negative: a COOLDOWN line), [inside]: the first inside another operator's stop or slow-down, and the others' ultimate stops and combo slow-downs between:`,
    ...[...shown]
      .sort((a, b) => a.slack - b.slack || (a.log < b.log ? -1 : 1))
      .map((p) => `  ${p.log} ${name(p.operator)} ${p.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}: ${s(p.first)} → ${s(p.second)}, gap ${s(p.second - p.first)}${p.set !== undefined ? `, set ${s(p.set)}${rateWords(p)}, moved ${p.moved !== undefined && p.moved >= 0 ? "+" : ""}${s(p.moved ?? 0)}${p.moved ? ` (${movedWords(data, p)})` : ""}` : ""}, slack ${s(p.slack)}${p.inside ? " [inside]" : ""}; between: ultimate stops ${s(p.ultimateHeld)}, slow-downs ${s(p.slowdownHeld)}`),
    "",
    "Per operator and skill (pairs; the three smallest slacks, s):",
  ];
  const by = new Map<string, CooldownPair[]>();
  for (const p of pairs) by.set(`${name(p.operator)} ${p.skillId}`, [...(by.get(`${name(p.operator)} ${p.skillId}`) ?? []), p]);
  for (const [k, ps] of [...by].sort((a, b) => Math.min(...a[1].map((p) => p.slack)) - Math.min(...b[1].map((p) => p.slack)))) {
    lines.push(`  ${k}: ${ps.length}; ${[...ps].sort((a, b) => a.slack - b.slack).slice(0, 3).map((p) => `${s(p.slack)} (${p.log})`).join(", ")}`);
  }
  lines.push("", "Per slack bucket (pairs; of them, first inside another's stop):");
  for (const [lo, hi] of BUCKETS) {
    const ps = pairs.filter((p) => p.slack / FPS >= lo && p.slack / FPS < hi);
    if (ps.length) lines.push(`  ${Number.isFinite(lo) ? `${lo} s` : "below"} to ${Number.isFinite(hi) ? `${hi} s` : "more"}: ${ps.length}; ${ps.filter((p) => p.inside).length} inside`);
  }
  return lines.join("\n");
}
