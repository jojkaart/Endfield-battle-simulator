// Fills a played log's account (account.ts, docs/design.md principle 7) for the two ways a log is played:
// - loggedPresses: every press the log has, from the log and its placement alone (the placed casts, and the cast events
//   none of them stands for), never from what the replay made: what both accounts start from, so a press the replay
//   loses on the way has no fate and reads `unexplained`.
// - checkAccount: the log check's replay (BuffReplay): what it made, skipped and failed. A press made against the
//   simulator's own rules is one the counters of docs/design/tests.md "The time-gate counters" count (gatesview.ts
//   gateRows, EARLY_FRAMES), one of measure's resource lines (snapshotentry.ts spShortKeys, energyShortKeys), or one
//   made against the kit's state (CastFlag `forced`).
// - unaidedAccount: the unaided simulation (unaided.ts), as unaidedRun hands over its presses and landings.

import { FPS, parseReactionEvent, type GameData } from "@efsim/engine";
import type { AccountFate, AccountHit, AccountPress, AccountReason, ReplayAccount } from "./account.ts";
import { buildAccount, TIMING_NOISE } from "./account.ts";
import type { BuffReplay } from "./buffreplay.ts";
import { ENERGY_LACK_MARGIN, energyLack, laterUltimate } from "./buffreplay.ts";
import { frameOf, loggedCastFates, replayedCasts, type ReplayedCast } from "./castassembly.ts";
import { fixtureData } from "./fixturedata.ts";
import { EARLY_FRAMES, gateRows } from "./gatesview.ts";
import { shortSkill } from "./labels.ts";
import { placeHits, type Placement } from "./logcasts.ts";
import type { UnaidedGate, UnaidedPress } from "./unaided.ts";
import type { LogFixture } from "./zmdlogs.ts";

/** A press the log has: a placed cast (its hits' indices), or a cast event no placed cast stands for (`event`, its ms). */
export interface LoggedPress {
  readonly t: number;
  readonly operator: string;
  readonly skillId: string;
  readonly kind: string;
  readonly hits: readonly number[];
  readonly event?: number;
}

/** The log's presses, and its cast events that are none by kind (castassembly.ts LOGGED_CAST_FATE_RULES). */
export function loggedPresses(data: GameData, fx: LogFixture, placement: Placement = placeHits(data, fx)): { readonly presses: readonly LoggedPress[]; readonly notPresses: Readonly<Record<string, number>> } {
  data = fixtureData(data, fx);
  const presses = replayedCasts(placement, fx).map((c): LoggedPress => ({ t: c.start, operator: c.operator, skillId: c.skillId, kind: c.kind ?? "", hits: [...new Set(c.landings.map((l) => Number(l.ref)))] }));
  const kindOf = new Map(Object.values(data.kits.operators).flatMap((k) => k.skills.map((s) => [`${k.operator}|${s.skillId}`, s.kind] as const)));
  const notPresses: Record<string, number> = {};
  const no: Readonly<Record<string, string>> = { "follow-up": "follow-up of another skill", move: "a kit's own move at a target's death", entity: "an entity's start or a slot swapped back" };
  for (const e of loggedCastFates(data, fx, placement)) {
    if (e.fate === "placed") continue;
    const words = no[e.fate];
    if (words !== undefined) notPresses[words] = (notPresses[words] ?? 0) + 1;
    else presses.push({ t: e.t, operator: e.operator, skillId: e.as ?? e.skill, kind: kindOf.get(`${e.operator}|${e.as ?? e.skill}`) ?? "", hits: [], event: e.t });
  }
  return { presses: presses.sort((a, b) => a.t - b.t), notPresses };
}

/**
 * How far a press may be off what the operator's previous cast allows and still be the logs' own timing noise: 0.1 s.
 * Over the 103 development logs' basic attacks (gate rows, round 102) the early ones halve with every frame to the
 * 4th (1372 at one frame early, 746, 352, 189) and then go on level (148, 107, 71, 78, 71, …): the first are a landing's
 * placing and rounding, the rest something else.
 */
const NOISE_FRAMES = 3;

/** A skill's name for a player: its kit label without what stands in brackets, "aerial basic attack 2". */
function skillName(data: GameData, operator: string, skillId: string): string {
  const label = data.kits.operators[operator]?.skills.find((s) => s.skillId === skillId)?.label;
  if (label === undefined) return shortSkill(skillId);
  return label.replace(/ \([^)]*\)$/, "").replace(/^(Aerial|Basic|Battle|Combo|Dive|Enhanced|Finisher|Heavy|Hover|Plunging|Ultimate)/, (w) => w.toLowerCase());
}

/** Why the replay skipped a press, short enough for a line to count by (SkippedCast.why names frames and hits: `zmdlogs decisions --kind SKIP`). */
function skipWords(why: string): string {
  if (why.startsWith("a press the log shows nothing of")) return "of which the log shows no effect";
  if (why.startsWith("a press whose hits had no one to land on")) return "with no hit in the log, no enemy there and the skill not ready";
  if (why.startsWith("a press logged as")) return "while its kit held another variant, of which the log shows no hit";
  return why.split(/ \(|: |; /)[0] ?? why;
}

/** What the replay did with a press: the cast it made (its index in BuffReplay.made), or why it made none. */
type Outcome = { readonly made: number } | { readonly tick: true } | { readonly dropped: string };

/** Each logged press's outcome in the check's replay, found by its hits, or by its event; undefined: nothing of the replay's is it. */
function outcomes(presses: readonly LoggedPress[], replay: BuffReplay): (Outcome | undefined)[] {
  const all: { readonly cast: ReplayedCast; readonly outcome: Outcome }[] = [
    ...replay.made.map((m, made) => ({ cast: m.cast, outcome: { made } })),
    ...replay.skipped.map((x) => ({ cast: x.cast, outcome: x.tick ? { tick: true as const } : { dropped: skipWords(x.why) } })),
    ...replay.failed.map((x) => ({ cast: x.cast, outcome: { dropped: x.error.startsWith("the replay stops") ? "after the replay stopped" : `the replay failed: ${x.error}` } })),
  ].filter((x) => !x.cast.unlogged && !x.cast.beforeLog);
  const byRef = new Map(all.flatMap((x) => x.cast.landings.map((l) => [Number(l.ref), x] as const)));
  const taken = new Set<(typeof all)[number]>();
  const of = (p: LoggedPress) => {
    const hit = p.hits.map((i) => byRef.get(i)).find((x) => x !== undefined);
    if (hit) return hit;
    // Of an event or a placed cast without a pinned landing: its operator's cast of its skill at that moment.
    const mine = all.filter((x) => !taken.has(x) && x.cast.operator === p.operator && x.cast.skillId === p.skillId && x.cast.landings.length === 0);
    return p.event !== undefined ? (mine.find((x) => x.cast.event === p.event) ?? mine.find((x) => x.cast.event === undefined && Math.abs(x.cast.start - p.t) <= EVENT_MS)) : mine.find((x) => Math.abs(x.cast.start - p.t) <= EVENT_MS);
  };
  return presses.map((p) => {
    const x = of(p);
    if (x) taken.add(x);
    return x?.outcome;
  });
}

/** How far a hitless cast's start may lie from its logged event (ms): an ultimate's is its stop's end's, seconds after it (castassembly.ts loggedCastStart). */
const EVENT_MS = 3000;

const valueOf = (h: LogFixture["hits"][number]) => h.uncapped ?? h.value;
const TICK = "tick of a kit's buff";

/** The log check's replay of a fight, accounted. */
export function checkAccount(data: GameData, log: string, fx: LogFixture, replay: BuffReplay, placement?: Placement): ReplayAccount {
  data = fixtureData(data, fx);
  const { presses, notPresses } = loggedPresses(data, fx, placement);
  const against = new Map<string, AccountReason[]>();
  const keyOf = (x: { readonly operator: string; readonly frame: number; readonly skillId: string }) => `${x.operator}@${x.frame}@${x.skillId}`;
  const add = (x: Parameters<typeof keyOf>[0], r: AccountReason) => void against.set(keyOf(x), [...(against.get(keyOf(x)) ?? []), r]);
  for (const r of gateRows(data, log, fx, { replay }).rows) {
    if (r.cooldown && r.cooldown.slack < EARLY_FRAMES) add(r, { reason: "still on cooldown", amount: -r.cooldown.slack / FPS, unit: "s" });
    if (r.window === false) add(r, { reason: "without a combo icon" });
    if (r.icons?.older.length) add(r, { reason: "past an older combo icon" });
    if (r.lock && r.lock.slack < EARLY_FRAMES) add(r, { reason: r.lock.slack < -NOISE_FRAMES ? "with the operator still busy" : TIMING_NOISE, amount: -r.lock.slack / FPS, unit: "s" });
  }
  if (replay.spTopUps.reduce((a, x) => a + x.sp, 0) > 0.5) for (const x of replay.spTopUps) add(x, { reason: "short of SP", amount: x.sp, unit: "SP" });
  for (const u of replay.ultimates ?? []) if (laterUltimate(u) && energyLack(u) > ENERGY_LACK_MARGIN) add(u, { reason: "short of energy", amount: energyLack(u), unit: "energy" });
  for (const f of replay.castFlags) if (f.kind === "forced") add({ operator: f.cast.operator, frame: f.frame, skillId: f.skillId }, { reason: "in a state its kit doesn't allow it in" });
  const fates = outcomes(presses, replay);
  const stop = replay.failed.find((f) => f.error.startsWith("the replay stops"));
  const hits = fx.hits.map((h): AccountHit => {
    const l = parseReactionEvent(h.event) ? replay.statusLanding(h) : replay.landing(h);
    return { t: h.t, operator: h.operator, what: shortSkill(h.event), damage: valueOf(h), landed: !("unknown" in l) };
  });
  let ticks = 0;
  const out = presses.flatMap((p, i): AccountPress[] => {
    const o = fates[i];
    const base = { t: p.t, operator: p.operator, kind: p.kind, skill: shortSkill(p.skillId), name: skillName(data, p.operator, p.skillId), hits: p.hits };
    if (o && "tick" in o) {
      ticks++;
      return [];
    }
    if (!o) return [{ ...base, ...(stop && p.t >= stop.cast.start ? { fate: "dropped", reasons: [{ reason: "after the replay stopped" }] } : { fate: null }) }];
    if ("dropped" in o) return [{ ...base, fate: "dropped", reasons: [{ reason: o.dropped }] }];
    const m = replay.made[o.made] as (typeof replay.made)[number];
    const rules = against.get(keyOf({ operator: m.cast.operator, frame: m.frame, skillId: m.skillId }));
    const late = m.frame - frameOf(m.cast.start);
    // Made as another skill of a logged key they share (Typhoeus's aerial shots, one key for four) it is the logged
    // press all the same where a landing stands for a hit of it.
    if (m.skillId !== p.skillId && !p.hits.some((h) => hits[h]?.landed)) return [{ ...base, fate: "other skill", reasons: [{ reason: `as ${skillName(data, p.operator, m.skillId)}` }] }];
    const broken = (rules ?? []).filter((r) => r.reason !== TIMING_NOISE);
    if (broken.length) return [{ ...base, fate: "against the rules", reasons: broken }];
    return [late > NOISE_FRAMES ? { ...base, fate: "late", reasons: [{ reason: "late", amount: late / FPS, unit: "s" }] } : { ...base, fate: "as logged", reasons: rules ?? [] }];
  });
  return buildAccount({ log, side: "check", presses: out, hits, notPresses: ticks ? { [TICK]: ticks, ...notPresses } : notPresses, ...(stop ? { stopped: { t: stop.cast.start, why: stop.error } } : {}) });
}

/** Why the unaided simulation dropped a press, in words. */
const GATE_WORDS: Readonly<Record<UnaidedGate, string>> = { cooldown: "still on cooldown", lock: "with the operator still busy", sp: "short of SP", energy: "short of energy", window: "without a combo icon", queue: "behind an older combo icon", show: "inside another ultimate's cinematic", control: "without control", other: "in a state its kit doesn't allow it in" };

/** A press of the unaided simulation (UnaidedPress) for its account: `made`, its cast's index in BuffReplay.made; `forced`: its combo window opened only because the log has the press. */
export interface UnaidedOutcome {
  readonly press: UnaidedPress;
  readonly made: number;
  readonly forced?: boolean;
}

/** A landing for the unaided account: its key (unaidedbyhit.ts hitKey), frame and damage. */
export interface UnaidedLanding {
  readonly key: string;
  readonly frame: number;
  readonly damage: number;
}

/**
 * The unaided simulation of a fight, accounted: `pressed`, each press it judged; `notPressed`, by the index in
 * BuffReplay.made the made casts that are no press of the player's, with why; `landing`, the check's landing of each
 * logged hit (null: it has none), and `simulated` its own. A logged hit landed when a landing of the simulation of the
 * same key is paired with it, the nearest first, each landing for one hit; `past`, what it lands just after the log's end,
 * names the hits left (round 102: a fight's last burst, a few frames later than logged).
 */
export function unaidedAccount(data: GameData, log: string, fx: LogFixture, replay: BuffReplay, x: { readonly pressed: readonly UnaidedOutcome[]; readonly notPressed: ReadonlyMap<number, string>; readonly landing: readonly (UnaidedLanding | null)[]; readonly simulated: readonly UnaidedLanding[]; readonly past: readonly UnaidedLanding[]; readonly end: number; readonly placement?: Placement }): ReplayAccount {
  data = fixtureData(data, fx);
  const logged = loggedPresses(data, fx, x.placement);
  const notPresses: Record<string, number> = { ...logged.notPresses };
  const no = (why: string) => void (notPresses[why] = (notPresses[why] ?? 0) + 1);
  const pressed = new Map(x.pressed.map((o) => [o.made, o]));
  const fates = outcomes(logged.presses, replay);
  const presses = logged.presses.flatMap((p, i): AccountPress[] => {
    const o = fates[i];
    const base = { t: p.t, operator: p.operator, kind: p.kind, skill: shortSkill(p.skillId), name: skillName(data, p.operator, p.skillId), hits: p.hits };
    if (!o) return [{ ...base, fate: null }];
    if ("tick" in o) return no(TICK), [];
    if ("dropped" in o) return [{ ...base, fate: "dropped", reasons: [{ reason: "the log check doesn't play either" }] }];
    const why = x.notPressed.get(o.made);
    if (why !== undefined) return no(why), [];
    const u = pressed.get(o.made);
    // The skill the log check made it as (one logged key stands for several of Typhoeus's aerial shots).
    return [u ? { ...base, skill: shortSkill(u.press.skillId), name: skillName(data, p.operator, u.press.skillId), ...unaidedFate(data, u, x.end) } : { ...base, fate: null }];
  });
  const landed = pairLandings(x.landing, x.simulated);
  const past = pairLandings(x.landing.map((l, i) => (landed.has(i) ? null : l)), x.past);
  const hits = fx.hits.map((h, i): AccountHit => ({ t: h.t, operator: h.operator, what: shortSkill(h.event), damage: valueOf(h), landed: landed.has(i), ...(x.landing[i] === null ? { reason: "the log check doesn't land either" } : past.has(i) ? { reason: PAST_END } : {}) }));
  const used = new Set(landed.values());
  const extra = x.simulated.filter((_, j) => !used.has(j));
  return buildAccount({ log, side: "unaided", presses, hits, notPresses, extra: { n: extra.length, damage: extra.reduce((a, l) => a + l.damage, 0) } });
}

/** Why the unaided simulation doesn't land a hit it lands after the log's last one: the log ends there, the simulation's fight doesn't. */
export const PAST_END = "landing just past the log's end";

/** An unaided press's fate and why. */
function unaidedFate(data: GameData, { press: p, forced }: UnaidedOutcome, end: number): { readonly fate: AccountFate; readonly reasons?: readonly AccountReason[] } {
  if (p.start === null) return { fate: "dropped", reasons: [{ reason: GATE_WORDS[p.gate ?? "other"] }] };
  if (p.start > end) return { fate: "dropped", reasons: [{ reason: "held past the log's end" }] };
  if (p.as !== undefined) return { fate: "other skill", reasons: [{ reason: `as ${skillName(data, p.operator, p.as)}` }] };
  const rules: AccountReason[] = [
    ...(p.short !== undefined ? [{ reason: GATE_WORDS[p.gate ?? "other"], amount: p.short, unit: p.gate === "sp" ? ("SP" as const) : ("energy" as const) }] : []),
    ...(forced ? [{ reason: "with an icon only an enemy's attack lights, which no log shows" }] : []),
  ];
  if (rules.length) return { fate: "against the rules", reasons: rules };
  if (p.tied !== undefined) return { fate: "late", reasons: [{ reason: "just after its kit's last frame for it", amount: p.tied / FPS, unit: "s" }] };
  if (p.start > p.logged && p.start - p.logged <= NOISE_FRAMES) return { fate: "as logged", reasons: [{ reason: TIMING_NOISE, amount: (p.start - p.logged) / FPS, unit: "s" }] };
  // Held by its own gate, or only behind a press before it that was.
  if (p.start > p.logged) return { fate: "late", reasons: [{ reason: p.own > 0 ? GATE_WORDS[p.gate ?? "other"] : "behind an earlier press held", amount: (p.start - p.logged) / FPS, unit: "s" }] };
  return { fate: "as logged" };
}

/** The logged hits (by index) a simulated landing stands for, with that landing's index: per key, the nearest pairs first. */
export function pairLandings(logged: readonly (UnaidedLanding | null)[], simulated: readonly UnaidedLanding[]): Map<number, number> {
  const byKey = new Map<string, number[]>();
  simulated.forEach((l, j) => byKey.set(l.key, [...(byKey.get(l.key) ?? []), j]));
  const pairs = logged.flatMap((l, i) => (l ? (byKey.get(l.key) ?? []).map((j) => ({ i, j, d: Math.abs((simulated[j] as UnaidedLanding).frame - l.frame) })) : [])).sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  const [out, used] = [new Map<number, number>(), new Set<number>()];
  for (const { i, j } of pairs) {
    if (out.has(i) || used.has(j)) continue;
    out.set(i, j);
    used.add(j);
  }
  return out;
}
