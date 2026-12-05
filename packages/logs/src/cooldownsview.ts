// `efsim zmdlogs cooldowns`: every pair of an operator's consecutive casts of one skill in the replay, with the gap,
// the cooldown the first set, how far the ready frame moved since (holds, cuts, a teammate's reduction), the slack
// (the second's frame less its ready frame; negative: a COOLDOWN decision line) and the first cast's context: inside
// another operator's stop or slow-down (the placement's passStops), and the stops between (round 25, the cooldowns
// report point 1: a cooldown lead needs the pairs that weren't early as its baseline, and three probes over
// logBuffReplay gave it: scripts/probes/cooldowns/combo-slack.ts). A summary per operator and skill (pairs, the
// smallest slacks) and per slack bucket (pairs, how many first casts inside a stop): "the tables are off" against
// "this case is special". Where the ready frame moved past what holds explain, the step that last set it (round 46,
// the round-45-time-gates report point 3: Rossi's combo-2 pair read as counter-evidence to a cooldown change until a
// cli-ab run showed her cooldown group's later cast decided its ready frame): cooldownSetters.

import { Attr, FPS, secondsOf, type ActiveBuff, type GameData } from "@efsim/engine";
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
  /**
   * Where it moved: the last step between that moved it past what holds explain (cooldownSetters), not at another
   * operator's stop, and how many did; `atStops`: the steps that did at another operator's stop or slow-down.
   */
  readonly setBy?: CooldownSetter;
  readonly setters?: number;
  readonly atStops?: number;
  /** The steps that moved it where a combo-rate buff began or ended (CooldownSetter.rate), and the last one's id. */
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
    const steps = moved !== 0 ? cooldownSetters(data, replay, b.cast.operator, b.skillId, a.frame, b.frame) : [];
    const setters = steps.filter((x) => !x.stop && x.rate === undefined);
    const rated = steps.filter((x) => x.rate !== undefined);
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
      ...(steps.length > setters.length + rated.length ? { atStops: steps.length - setters.length - rated.length } : {}),
      ...(rated.length ? { atRate: rated.length, rateBuff: rated.at(-1)?.rate as string } : {}),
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
 * A step that moved a skill's ready frame (TimelineState.readyAt) past what holds explain: a cast (`group`: the
 * operator's own other skill of the cooldown group, whose cooldown it takes when longer: resources.ts castCooldowns;
 * another: a trigger's `cooldown` action on it, or the stop it starts), or a landing (a trigger's `cooldown` action
 * on it: a cut, a reduction), or a frame between them (`step`: no cast or landing there; `staggerEnd`: the replay's
 * Stagger ends within 3 frames, staggerSpans: 6a02's calm hit set Si's combo ready). Its ready frame before and after (frames;
 * read a frame either side of the step, the frame found by halving where it is none). `rate`: a buff setting combo
 * cooldowns' recovery rate (attribute 93 or 100: resources.ts rebaseCooldowns) began or ended in the step, its id
 * (Tower 25's buff_tower_025_combo_cd_down, a layer at every combo cast: round 47, 6a02's ready frames 0.1–0.3 s sooner
 * at each teammate's combo, read until then as its slow-down's hold). `stop`: no rate change, the ready frame later,
 * and another operator's stop or slow-down starts in the step (BuffReplay.appliedStops): its hold, likely (a skill's
 * cooldown runs on through stops, so a hold never moves it sooner).
 */
export interface CooldownSetter {
  readonly frame: number;
  readonly operator: string;
  readonly skillId: string;
  readonly by: "cast" | "landing" | "step";
  readonly hitId?: string;
  readonly group?: true;
  readonly rate?: string;
  readonly stop?: true;
  readonly staggerEnd?: true;
  readonly from: number;
  readonly to: number;
}

/**
 * The buffs among `buffs` that set combo cooldowns' recovery rate (attribute 93 ComboSkillCooldownRecoveryScalar, 100
 * ComboSkillCooldownReduction: resources.ts RATE_ATTRS), whoever they reach (Tower 25's layers are the team's).
 */
export function comboRateBuffs<B extends Pick<ActiveBuff, "attrs">>(buffs: readonly B[]): B[] {
  return buffs.filter((b) => b.attrs?.some((a) => a.attr === Attr.ComboSkillCooldownRecoveryScalar || a.attr === Attr.ComboSkillCooldownReduction));
}

/** A hold moves a ready frame later by at most a frame per frame; past that by more than this, or sooner by more, a step set it (frames). */
const SET_SLACK = 1;

/**
 * The steps strictly between `from` and `to` (frames) that moved `operator`'s `skillId` ready frame past what holds
 * explain, in order: the replay's made casts and landings, those within two frames of each other read as one step,
 * the ready frame read a frame either side (BuffReplay.stateAt); a move in a stretch between them, at the frame
 * halving finds (a trigger on a buff's end or the Stagger's).
 */
export function cooldownSetters(data: Pick<GameData, "kits">, replay: Pick<BuffReplay, "made" | "hits" | "stateAt" | "appliedStops" | "staggerSpans">, operator: string, skillId: string, from: number, to: number): CooldownSetter[] {
  const group = data.kits.operators[operator]?.skills.find((x) => x.skillId === skillId)?.cooldownGroup;
  const groupOf = (op: string, skill: string) => group !== undefined && op === operator && skill !== skillId && data.kits.operators[op]?.skills.find((x) => x.skillId === skill)?.cooldownGroup === group;
  type Step = Omit<CooldownSetter, "from" | "to">;
  const steps: Step[] = [
    ...replay.made.flatMap((m): Step[] => (m.skillId !== null && m.frame > from && m.frame < to ? [{ frame: m.frame, operator: m.cast.operator, skillId: m.skillId, by: "cast", ...(groupOf(m.cast.operator, m.skillId) ? { group: true as const } : {}) }] : [])),
    ...replay.hits.flatMap((h): Step[] => (h.frame > from && h.frame < to ? [{ frame: h.frame, operator: h.operator, skillId: h.skillId, by: "landing", hitId: h.hitId }] : [])),
  ].sort((a, b) => a.frame - b.frame);
  // The one a cluster names: a cast of the cooldown group, the operator's own cast, a teammate's, a landing.
  const rank = (x: Step) => (x.group ? 0 : x.by === "cast" && x.operator === operator ? 1 : x.by === "cast" ? 2 : 3);
  const memo = new Map<number, number | undefined>();
  const readyAt = (f: number) => (memo.has(f) ? memo.get(f) : (memo.set(f, replay.stateAt(f)?.readyAt[skillId]), memo.get(f)));
  const moved = (p: number, q: number): readonly [number, number] | null => {
    const [r0, r1] = [readyAt(p), readyAt(q)];
    return r0 === undefined || r1 === undefined || q <= p || (r1 - r0 <= q - p + SET_SLACK && r1 - r0 >= -SET_SLACK) ? null : [r0, r1];
  };
  // A combo-rate buff (attribute 93 or 100) that began or ended between two frames: its id.
  const rateBuffs = (f: number) => comboRateBuffs(replay.stateAt(f)?.buffs ?? []);
  // A rate buff that began explains a move sooner, one that ended a move later (every such buff speeds a cooldown up:
  // Zhuang Fangyi's Empyrean ×5, Tower 25's layers); a cast that adds a layer and sets the cooldown later by a trigger
  // (6a02's Rossi combo 3) is the trigger's.
  const rateChange = (p: number, q: number, sooner: boolean): string | undefined => {
    const key = (b: { readonly owner: string; readonly id: string; readonly appliedAt: number }) => `${b.owner} ${b.id} ${b.appliedAt}`;
    const [a, b] = [rateBuffs(p), rateBuffs(q)];
    const was = new Set(a.map(key));
    const now = new Set(b.map(key));
    return (sooner ? b.find((x) => !was.has(key(x))) : a.find((x) => !now.has(key(x))))?.id;
  };
  const out: CooldownSetter[] = [];
  // A stretch between two clusters (or the pair's casts): the frame of its move, by halving.
  const between = (lo: number, hi: number) => {
    if (!moved(lo, hi)) return;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (moved(lo, mid)) hi = mid;
      else lo = mid;
    }
    const r = moved(lo, hi) ?? moved(lo - 1, hi + 1);
    if (!r) return;
    const staggerEnd = replay.staggerSpans.some((x) => Math.abs(x.end - hi) <= 3);
    const rate = rateChange(lo - 1, hi + 1, r[1] < r[0]);
    out.push({ frame: hi, operator: "", skillId: "", by: "step", ...(rate !== undefined ? { rate } : {}), ...(staggerEnd ? { staggerEnd: true as const } : {}), from: r[0], to: r[1] });
  };
  let last = from + 1;
  for (let i = 0; i < steps.length; ) {
    let j = i + 1;
    while (j < steps.length && (steps[j] as Step).frame - (steps[j - 1] as Step).frame <= 2) j++;
    const cluster = steps.slice(i, j);
    i = j;
    const [p, q] = [Math.max(from + 1, (cluster[0] as Step).frame - 1), Math.min(to - 1, (cluster.at(-1) as Step).frame + 1)];
    if (p > last) between(last, p);
    last = Math.max(last, q);
    const r = moved(p, q);
    if (!r) continue;
    const named = [...cluster].sort((a, b) => rank(a) - rank(b))[0] as Step;
    const rate = named.group ? undefined : rateChange(p, q, r[1] < r[0]);
    const stop = !named.group && rate === undefined && r[1] > r[0] && replay.appliedStops.some((x) => x.operator !== null && x.operator !== operator && x.start >= p && x.start <= q);
    out.push({ ...named, ...(rate !== undefined ? { rate } : {}), ...(stop ? { stop: true as const } : {}), from: r[0], to: r[1] });
  }
  if (to - 1 > last) between(last, to - 1);
  return out;
}

/** A setter in words, for `operator`'s skill (its move in s). */
export function setterWords(data: Pick<GameData, "operators">, operator: string, x: CooldownSetter): string {
  const d = x.to - x.from;
  const by = `${d >= 0 ? "+" : "−"}${secondsOf(Math.abs(d)).toFixed(2)} s`;
  const at = `at ${secondsOf(x.frame).toFixed(2)} s`;
  if (x.by === "step") return `a step ${at} with no cast or landing (${by}${x.rate !== undefined ? `: a combo-rate buff, ${x.rate}, began or ended there` : x.staggerEnd ? ": the replay's Stagger ends within 3 frames" : ": a trigger on a buff's end, say"})`;
  if (x.group) return `its cooldown group's ${shortSkill(x.skillId)} cast ${at} (${by}: castCooldowns)`;
  const who = x.operator === operator ? "its own" : `${operatorLabel(data, x.operator)}'s`;
  if (x.rate !== undefined) return `${who} ${shortSkill(x.skillId)} ${x.by === "cast" ? "cast" : `${x.hitId} landing`} ${at} (${by}: a combo-rate buff, ${x.rate}, began or ended there: rebaseCooldowns)`;
  if (x.stop) return `${who} ${shortSkill(x.skillId)} ${x.by === "cast" ? "cast" : `${x.hitId} landing`} ${at} (${by}: another operator's stop or slow-down starts there, likely its hold)`;
  return x.by === "cast" ? `${who} ${shortSkill(x.skillId)} cast ${at} (${by}: a trigger's cooldown action, or its stop)` : `${who} ${shortSkill(x.skillId)} ${x.hitId} landing ${at} (${by}: a trigger's cooldown action)`;
}

const s = (f: number) => secondsOf(f).toFixed(2);

/** The combo-rate buffs a pair's `set` ran under (CooldownPair.rateAtSet), in words: "" for none. */
function rateWords(p: CooldownPair): string {
  return p.rateAtSet?.length ? ` (at a combo rate: ${p.rateAtSet.map((x) => `${x.count > 1 ? `${x.count} × ` : ""}${x.id}`).join(", ")})` : "";
}

/** Where a pair's ready frame moved (its setters, the combo-rate changes, others' stops), in words. */
function movedWords(data: Pick<GameData, "operators">, p: CooldownPair): string {
  const parts = [
    p.setBy ? `last set by ${setterWords(data, p.operator, p.setBy)}${(p.setters ?? 1) > 1 ? `; ${p.setters} steps` : ""}` : p.atRate ? undefined : "holds only",
    p.atRate ? `${p.atRate} at a combo-rate buff's start or end (${p.rateBuff}: rebaseCooldowns)` : undefined,
    p.atStops ? `${p.atStops} at others' stops` : undefined,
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
    `Each pair of an operator's consecutive casts of one skill in the replay (${pairs.length} pair(s)${opts.within !== undefined ? `; listed: slack ≤ ${opts.within} s, ${shown.length}` : ""}): first → second (s), the gap, the cooldown the first set ("at a combo rate": the buffs of attribute 93 or 100 it ran under) and how far the ready frame moved since (+ later: holds; − sooner: a cut or a reduction; "last set by": the last cast or landing between that moved it past what holds explain, and how many did; "at a combo-rate buff's start or end": steps where one began or ended, Tower 25's layer at each combo cast; "at others' stops": steps that moved it later where another operator's stop or slow-down starts, likely its hold; "holds only": none did), the slack (second − ready; negative: a COOLDOWN line), [inside]: the first inside another operator's stop or slow-down, and the others' ultimate stops and combo slow-downs between:`,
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
