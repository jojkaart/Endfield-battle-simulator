// efsim gear --rules: gear scored by playing a rule list over a long fight (DPS over reaction-delay seeds,
// common random numbers), with candidates proposed by the diagnosis' marginal values: single-piece swaps that keep
// the active sets (ranked by the lines' predicted worth), each set's best loadout (screened by play), plus the logs'
// and a candidates file's loadouts (gear.ts gearCandidates). Coordinate ascent across operators, a change taken only
// when its gain is beyond the seeds' spread of the difference (docs/design/rules.md "Rule-based rotations", gear on rules).

import { activeGearSets, Attr, attrLabel, computeStats, resolveRuleList, Target, type AttrType, type Build, type GameData, type GearData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { beyondNoise, diagnose, dropped, findings, formatDiagnosis, gearProbes, LEAST_GAIN, mvText, NOISE_Z, paired, playOptionsOf, playSettings, type Diagnosed, type DiagnoseOptions, type MarginalValue, type PlaySettings } from "./diagnose.ts";
import { modePair } from "./edge.ts";
import { describeGear, type GearCandidate } from "./gear.ts";
import { freshSeeds, race, screen } from "./gearrace.ts";
import { num, pct, table } from "./format.ts";
import { SearchRuns, fightWords, type ListRun } from "./ruleruns.ts";
import { playerWords } from "./player.ts";
import { alternatives, holds, underAssume } from "./assume.ts";

/** The first of the seeds the chosen gear is told on against the start: no choice is made on them. */
export const CONFIRM_SEED = 1001;
/** Set builds the report shows per operator. */
const SHOWN_BUILDS = 5;

const FULL = [3, 3, 3] as const;
const key = (gear: readonly string[]) => [...gear].sort().join("+");

/** A line's worth by the marginal values (linear in its size; an attribute that is the operator's main or secondary counts as that). */
function lineWorth(data: GameData, operator: string, l: { readonly attr: number; readonly slot: number; readonly target: number; readonly value: number }, mv: ReadonlyMap<string, MarginalValue>): number {
  const op = data.operators[operator];
  let attr = l.attr;
  let target = l.target;
  if (target === Target.AsWritten && op) {
    if (attr === op.mainAttr) [attr, target] = [0, Target.MainAttribute];
    else if (attr === op.subAttr) [attr, target] = [0, Target.SecondaryAttribute];
  }
  const m = mv.get(`${attr}:${l.slot}:${target}`);
  return m ? (m.gain * l.value) / m.probe.value : 0;
}

/** A piece's lines' worth at full artifice (its base DEF line aside). */
export function pieceWorth(data: GameData, operator: string, g: GearData, mv: ReadonlyMap<string, MarginalValue>): number {
  return g.lines.filter((l) => l.line > 0).reduce((a, l) => a + lineWorth(data, operator, { attr: l.attr, slot: l.slot, target: l.target, value: l.values[l.values.length - 1] as number }, mv), 0);
}

/** The game's T4 pieces by part (0 body, 1 gloves, 2 kit). */
function t4ByPart(data: GameData): Map<number, GearData[]> {
  const out = new Map<number, GearData[]>();
  for (const g of Object.values(data.gear)) if (g.id.includes("_t4_")) out.set(g.part, [...(out.get(g.part) ?? []), g]);
  return out;
}

export interface Proposal {
  readonly gear: readonly string[];
  /** Why: the swap and what it trades, or the set build. */
  readonly why: string;
  /** Predicted team gain from the marginal values (lines only; a set's effect isn't in it): for a swap the change, for a set build the loadout's lines' whole worth. */
  readonly predicted: number;
}

/**
 * Single-piece swaps of a loadout that keep every active set (a piece of an active set only for another of that
 * set, or the set still complete without it), ranked by the lines' predicted worth; the best `top` with a gain.
 */
export function swapProposals(data: GameData, build: Build, mv: ReadonlyMap<string, MarginalValue>, top: number): Proposal[] {
  const parts = t4ByPart(data);
  const ids = build.gear.map((g) => g.id);
  const sets = new Set(activeGearSets(data, build).map((s) => s.set.id));
  const out: Proposal[] = [];
  const seen = new Set<string>();
  ids.forEach((id, j) => {
    const old = data.gear[id];
    if (!old) return;
    const w0 = pieceWorth(data, build.operator, old, mv);
    for (const g of parts.get(old.part) ?? []) {
      if (g.id === id) continue;
      const gear = ids.map((x, k) => (k === j ? g.id : x));
      const after = new Set(activeGearSets(data, { ...build, gear: gear.map((x) => ({ id: x, artifice: FULL })) }).map((s) => s.set.id));
      if ([...sets].some((s) => !after.has(s))) continue;
      const k = key(gear);
      if (seen.has(k)) continue;
      seen.add(k);
      const predicted = pieceWorth(data, build.operator, g, mv) - w0;
      if (predicted > 0) out.push({ gear, predicted, why: `${old.name} → ${g.name} (lines: predicted ${predicted >= 0 ? "+" : ""}${(predicted * 100).toFixed(2)}%)` });
    }
  });
  return out.sort((a, b) => b.predicted - a.predicted).slice(0, top);
}

/** A piece or a build as setProposals weighs it: its Ultimate Gain Efficiency in gear lines, and its lines' worth with and without it. */
interface Weighed {
  readonly gear: readonly string[];
  readonly lines: number;
  readonly worth: number;
  readonly other: number;
}

/** Those no other matches in efficiency and beats, or equals, in everything else; the most efficiency first. */
function undominated(xs: readonly Weighed[]): Weighed[] {
  const out: Weighed[] = [];
  for (const x of [...xs].sort((a, b) => b.lines - a.lines || b.other - a.other)) if (out.every((y) => y.other < x.other)) out.push(x);
  return out;
}

/**
 * Each set's builds: three or four of its pieces, the rest of any set. The best by the lines' worth, and beside it
 * those that trade efficiency for other lines, or the other way round, at least one gear line of it apart. The marginal
 * values count every line of efficiency alike, but it pays only until the ultimates come when they are wanted
 * (docs/design/gear.md "Ultimates ready together"): how much of it a build should have, only its fights say.
 */
export function setProposals(data: GameData, operator: string, mv: ReadonlyMap<string, MarginalValue>): Proposal[] {
  const line = gearProbes(data).find((p) => p.attr === Attr.UltimateSpGainScalar)?.value ?? Infinity;
  const weigh = (g: GearData): Weighed => {
    const gains = g.lines.filter((l) => l.line > 0 && l.attr === Attr.UltimateSpGainScalar);
    const worth = pieceWorth(data, operator, g, mv);
    return { gear: [g.id], lines: gains.reduce((a, l) => a + (l.values.at(-1) as number), 0) / line, worth, other: worth - pieceWorth(data, operator, { ...g, lines: gains }, mv) };
  };
  const pieces = [...t4ByPart(data)].map(([part, of]) => ({ part, of: of.map((g) => ({ set: g.setId, ...weigh(g) })) }));
  const out: Proposal[] = [];
  for (const set of Object.values(data.gearSets)) {
    if (set.piecesRequired > 3) continue;
    const inSet = (part: number) => undominated((pieces.find((p) => p.part === part)?.of ?? []).filter((p) => p.set === set.id));
    const any = (part: number) => undominated(pieces.find((p) => p.part === part)?.of ?? []);
    const slots = [0, 1, 2, 2];
    // Which slot may go outside the set; a build of four of its pieces is among each slot's.
    const builds = slots.flatMap((_, free) =>
      slots.reduce<Weighed[]>(
        (made, part, slot) => made.flatMap((b) => (slot === free ? [...any(part), ...inSet(part)] : inSet(part)).map((p) => ({ gear: [...b.gear, ...p.gear], lines: b.lines + p.lines, worth: b.worth + p.worth, other: b.other + p.other }))),
        [{ gear: [], lines: 0, worth: 0, other: 0 }],
      ),
    );
    if (builds.length === 0) continue;
    const best = builds.reduce((a, b) => (b.worth > a.worth ? b : a));
    const kept = [best];
    for (const b of undominated(builds).sort((a, b) => b.worth - a.worth)) if (kept.every((k) => Math.abs(k.lines - b.lines) >= 1)) kept.push(b);
    for (const b of kept) out.push({ gear: b.gear, predicted: b.worth, why: `${set.name} set: its best pieces by the marginal values${b === best ? "" : `, with ${Math.abs(b.lines - best.lines).toFixed(1)} lines ${b.lines > best.lines ? "more" : "less"} of Ultimate Gain Efficiency`}` });
  }
  return out;
}

/**
 * A set build screened against the scenario's gear (gearOnRules' screening): its played gain split into the wearer's
 * own damage and the teammates' (each over the team's whole-fight damage), what its lines predict (the marginal
 * values, against the scenario's loadout), and the set effect's estimate (the played gain less the lines').
 */
export interface SetScreen {
  readonly gear: readonly string[];
  /** The set, and what tells the build from the set's others (setProposals). */
  readonly set: string;
  /** Seeds it was played on: fewer for one clearly behind on the first. */
  readonly seeds: number;
  readonly predicted: number;
  readonly gain: number;
  readonly own: number;
  readonly team: number;
  readonly effect: number;
}

/** One slot's best T4 pieces for an operator by their lines' worth (pieceWorth): a set's effect isn't in it. */
export interface SlotPick {
  /** 0 armour, 1 gloves, 2 kit (two slots, a piece may repeat). */
  readonly part: number;
  readonly pieces: readonly { readonly id: string; readonly worth: number }[];
}

const PARTS = ["armour", "gloves", "kit"] as const;

/** Each part's best `top` T4 pieces by their lines' worth to the operator (the marginal values). */
export function slotPicks(data: GameData, operator: string, mv: ReadonlyMap<string, MarginalValue>, top: number): SlotPick[] {
  return [...t4ByPart(data)]
    .sort(([a], [b]) => a - b)
    .map(([part, list]) => ({ part, pieces: list.map((g) => ({ id: g.id, worth: pieceWorth(data, operator, g, mv) })).sort((a, b) => b.worth - a.worth).slice(0, top) }));
}

export interface RuleGearRow {
  readonly gear: readonly string[];
  readonly sources: readonly string[];
  /** Mean DPS over the seeds, and the paired change against the operator's loadout then current. */
  readonly dps: number;
  readonly gain: number;
  readonly se: number;
  /** Seeds it's over (more for a noisy gain). */
  readonly seeds: number;
  /** Clearly behind the current loadout or the best of them on those seeds. */
  readonly behind: boolean;
  readonly predicted?: number;
  /** Set when the loadout flips the operator's mode (two attributes decide it: Arcane's Intellect / Will). */
  readonly modeFlip?: string;
}

export interface RuleGearResult {
  readonly before: Diagnosed;
  readonly after: Diagnosed | null;
  readonly team: readonly Build[];
  readonly tables: ReadonlyMap<string, readonly RuleGearRow[]>;
  /** The changes taken, in order: operator, from, to, why, and the gain on the seeds that decided it (gearrace.ts TAKE_SEED…) over the starts' mean, `also` on the second start alone. */
  readonly changes: readonly { readonly operator: string; readonly from: readonly string[]; readonly to: readonly string[]; readonly gain: number; readonly se: number; readonly sources: readonly string[]; readonly also?: { readonly gain: number; readonly se: number } }[];
  /** Changes that looked better on the seeds they were chosen by (`chosenBy`) and not beyond the noise on the deciding ones, or worse there on the second start (RuleGearOptions.also) by more than one standard error. */
  readonly rejected: readonly { readonly operator: string; readonly to: readonly string[]; readonly gain: number; readonly se: number; readonly chosenBy: { readonly gain: number; readonly se: number }; readonly also?: { readonly gain: number; readonly se: number } }[];
  /** Loadouts that weren't tried, and what the lean core lacks for them. */
  readonly lacks: readonly { readonly operator: string; readonly gear: readonly string[]; readonly features: readonly string[] }[];
  /** The second start's label, and the chosen gear against the start there on the fresh seeds. */
  readonly also?: string;
  readonly confirmAlso?: { readonly gain: number; readonly se: number } | null;
  /** The chosen gear against the start on the fresh seeds under each other reading of the team's kits' open assumptions (assume.ts). */
  readonly assumptions?: readonly { readonly label: string; readonly gain: number; readonly se: number; readonly holds: "holds" | "flips" | "unclear" }[];
  /** The code the run used (provenance.ts codeProvenance). */
  readonly code: string;
  /** Each varied operator's set builds as screened (SetScreen), best played gain first. */
  readonly screens: ReadonlyMap<string, readonly SetScreen[]>;
  /** Each operator's best pieces per slot by their lines (SlotPick). */
  readonly slots: ReadonlyMap<string, readonly SlotPick[]>;
  readonly start: readonly number[];
  readonly final: readonly number[];
  /** The start and the chosen gear on fresh seeds (CONFIRM_SEED…), and the paired gain there; null without a change, or not asked for. */
  readonly confirm: { readonly start: readonly number[]; readonly final: readonly number[]; readonly gain: number; readonly se: number } | null;
  readonly passes: number;
  /** Whether the last pass changed nothing: another on the same list would find the same. */
  readonly settled: boolean;
  readonly runs: number;
  readonly secondsTaken: number;
  readonly settings: PlaySettings;
}

export interface RuleGearOptions extends DiagnoseOptions {
  /** Passes of the ascent at most (default 3). */
  readonly passes?: number;
  readonly keep?: ReadonlySet<string>;
  /** Swaps proposed per operator per pass (default 4). */
  readonly generated?: number;
  /** Set builds kept per operator after screening (default 2; 0: none). */
  readonly sets?: number;
  /** Seeds of the set builds' screening: every build's first (default 6), and those of the builds not clearly behind there (default 16: on 2 its best two lost up to three points to luck, round 104). */
  readonly screenFirst?: number;
  readonly screenSeeds?: number;
  /** Pieces per slot in the report's per-slot shortlist (default 3). */
  readonly slotTop?: number;
  /**
   * The most seeds a loadout is played on (default 128): those with a large noise (standard error over MARGINAL_NOISY)
   * go on by twice as many while they may still be the best (gearrace.ts race). Gear that changes the ultimates' timing
   * has an error of 2% on 16 seeds, the most until round 104: no gain under 4% was taken. A change with such a noise is
   * decided, and the chosen gear told against the start, on as many fresh seeds.
   */
  readonly maxSeeds?: number;
  /** Skip the diagnosis with the chosen gear. */
  readonly noAfter?: boolean;
  /** Skip telling the chosen gear against the start on fresh seeds (the gear loop tells its end's own). */
  readonly noConfirm?: boolean;
  /**
   * A second start of the fight (the team's zero-energy scenario: main.ts passes examples/<team>-zero.scenario.json by
   * default when it exists): a change is played there too on the same seeds and taken only if it isn't worse there by
   * more than one standard error.
   */
  readonly also?: { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };
}

/** Gear chosen by playing the rule list (see the file's comment). `candidates`: the logs' and file's (gear.ts gearCandidates). */
export async function gearOnRules(data: GameData, scenario: Omit<TimelineScenario, "rotation">, rawList: RuleList, candidates: ReadonlyMap<string, readonly GearCandidate[]>, o: RuleGearOptions = {}): Promise<RuleGearResult> {
  const t0 = performance.now();
  const team0 = scenario.team.map((b) => b.operator);
  const list = resolveRuleList(data, team0, rawList);
  const seeds = o.seeds ?? 6;
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const core = new SearchRuns(data, settings);
  if (o.also) core.refuse([o.also.scenario], list);
  const before = await diagnose(data, scenario, list, { ...o, seeds });
  const mv = new Map(before.marginal.map((m) => [`${m.operator}#${m.probe.key}`, m]));
  const mvFor = (op: string) => new Map([...mv].filter(([k]) => k.startsWith(`${op}#`)).map(([k, m]) => [k.slice(op.length + 1), m]));
  const own = new Map(scenario.team.map((b) => [b.operator, key(b.gear.map((g) => g.id))]));
  const gearOf = (op: string, gear: readonly string[]): Build["gear"] => {
    const b = scenario.team.find((x) => x.operator === op) as Build;
    return key(gear) === own.get(op) ? b.gear : gear.map((id) => ({ id, artifice: FULL }));
  };
  const teamKey = (team: readonly Build[]) => team.map((b) => key(b.gear.map((g) => `${g.id}:${g.artifice.join("")}`))).join("|");
  const wearing = (team: readonly Build[], op: string, gear: readonly string[]) => team.map((b) => (b.operator === op ? { ...b, gear: gearOf(op, gear) } : b));
  const maxSeeds = Math.max(seeds, o.maxSeeds ?? 128);
  const lacks = new Map<string, RuleGearResult["lacks"][number]>();
  /** Whether the core can play a loadout in a team; what it lacks for one it can't is kept for the report. It compiles that team, so ask right before playing it (the player keeps the last teams alone). */
  const playable = (team: readonly Build[], op: string, gear: readonly string[]) => {
    const features = core.lacks({ ...scenario, team: wearing(team, op, gear) }, list);
    if (features.length > 0) lacks.set(`${op}#${key(gear)}`, { operator: op, gear, features: [...new Set(features)] });
    return features.length === 0;
  };
  const starts = [scenario, ...(o.also ? [o.also.scenario] : [])];
  // Per team, start and first seed: DPS as far as played; a longer request plays only the seeds after those.
  const cacheKey = (team: readonly Build[], first: number, start: number) => `${start}#${first}#${teamKey(team)}`;
  const cache = new Map<string, number[]>([[cacheKey(scenario.team, 1, 0), [...before.dps]]]);
  /** DPS on n seeds from `first`. */
  const score = (team: readonly Build[], n = seeds, first = 1, start = 0): number[] => {
    const k = cacheKey(team, first, start);
    const have = cache.get(k) ?? [];
    if (have.length < n) have.push(...core.dps({ ...(starts[start] as (typeof starts)[number]), team }, list, n - have.length, first + have.length));
    cache.set(k, have);
    return have.slice(0, n);
  };
  // Set builds per operator, screened once on a few seeds against the scenario's gear: each set's played gain split
  // into the wearer's own damage and the teammates' (a set that buffs the team shows there), and its effect's
  // estimate, the played gain less what its lines predict.
  const setPicks = new Map<string, { gear: readonly string[]; why: string; predicted: number }[]>();
  const screens = new Map<string, SetScreen[]>();
  const worthOf = (op: string, gear: readonly string[]) => gear.reduce((a, id) => a + (data.gear[id] ? pieceWorth(data, op, data.gear[id] as GearData, mvFor(op)) : 0), 0);
  if ((o.sets ?? 2) > 0) {
    const most = o.screenSeeds ?? 16;
    const few = Math.min(o.screenFirst ?? 6, most);
    const plan = new Map(team0.filter((op) => !o.keep?.has(op)).map((op) => [op, setProposals(data, op, mvFor(op))]));
    o.progress?.(`screening ${[...plan.values()].flat().length} set builds on ${few} seeds, those not clearly behind on ${most}`);
    // The runs as played, for whose damage a gain is; their DPS is what the ascent starts from.
    const played = new Map<string, ListRun[]>();
    const runsOf = (team: readonly Build[], n: number): ListRun[] => {
      const have = played.get(teamKey(team)) ?? [];
      if (have.length < n) have.push(...core.play({ ...scenario, team }, list, n - have.length, have.length + 1));
      played.set(teamKey(team), have);
      const k = cacheKey(team, 1, 0);
      if ((cache.get(k)?.length ?? 0) < have.length) cache.set(k, have.map((r) => r.dps));
      return have.slice(0, n);
    };
    const total = (rs: readonly ListRun[], ops: (op: string) => boolean) => rs.reduce((a, r) => a + Object.entries(r.perOperator).reduce((x, [k, v]) => x + (ops(k) ? v : 0), 0), 0) / rs.length;
    for (const [op, proposals] of plan) {
      const builds = proposals.filter((p) => playable(scenario.team, op, p.gear));
      const wears = builds.map((p) => wearing(scenario.team, op, p.gear));
      const { best, finalists } = screen(builds.length, o.sets ?? 2, few, most, (j, n) => runsOf(wears[j] as Build[], n).map((r) => r.dps));
      setPicks.set(op, best.map((j) => builds[j] as (typeof builds)[number]));
      const cur = worthOf(op, scenario.team.find((b) => b.operator === op)?.gear.map((g) => g.id) ?? []);
      screens.set(
        op,
        builds
          .map((p, j): SetScreen => {
            const n = finalists.includes(j) ? most : few;
            const [rs, base] = [wears[j] as Build[], scenario.team].map((team) => runsOf(team, n)) as [ListRun[], ListRun[]];
            const baseTotal = total(base, () => true);
            const gain = paired(base.map((r) => r.dps), rs.map((r) => r.dps)).gain;
            const predicted = p.predicted - cur;
            return { gear: p.gear, set: p.why.replace(" set: its best pieces by the marginal values", ""), seeds: n, predicted, gain, own: (total(rs, (k) => k === op) - total(base, (k) => k === op)) / baseTotal, team: (total(rs, (k) => k !== op) - total(base, (k) => k !== op)) / baseTotal, effect: gain - predicted };
          })
          .sort((a, b) => b.seeds - a.seeds || b.gain - a.gain),
      );
    }
  }
  const slots = new Map(team0.map((op) => [op, slotPicks(data, op, mvFor(op), o.slotTop ?? 3)]));
  let team: Build[] = scenario.team.map((b) => ({ ...b }));
  const tables = new Map<string, RuleGearRow[]>();
  const changes: { operator: string; from: readonly string[]; to: readonly string[]; gain: number; se: number; sources: readonly string[]; also?: { gain: number; se: number } }[] = [];
  const rejected: RuleGearResult["rejected"][number][] = [];

  // The deciding seeds are the same every time, so a loadout refused on a team would be again.
  const refusals = new Set<string>();
  const refusal = (from: readonly Build[], to: readonly Build[]) => `${teamKey(from)} > ${teamKey(to)}`;
  let passes = 0;
  let settled = false;
  for (let pass = 1; pass <= (o.passes ?? 3); pass++) {
    passes = pass;
    let changed = false;
    for (const op of team0) {
      if (o.keep?.has(op)) continue;
      const i = team.findIndex((b) => b.operator === op);
      const cur = team[i] as Build;
      const rows = new Map<string, { gear: readonly string[]; sources: string[]; predicted?: number }>();
      const add = (gear: readonly string[], source: string, predicted?: number) => {
        const k = key(gear);
        const e = rows.get(k) ?? { gear: [...gear].sort(), sources: [], ...(predicted !== undefined ? { predicted } : {}) };
        if (!e.sources.includes(source)) e.sources.push(source);
        rows.set(k, e);
      };
      add(cur.gear.map((g) => g.id), "current");
      for (const c of candidates.get(op) ?? []) add(c.gear, c.sources.map((x) => (x.kind === "log" ? `logs (${x.label})` : x.kind === "scenario" ? "scenario" : x.label)).join("; "));
      for (const p of swapProposals(data, cur, mvFor(op), o.generated ?? 4)) add(p.gear, `swap: ${p.why}`, p.predicted);
      const curWorth = cur.gear.reduce((a, g) => a + (data.gear[g.id] ? pieceWorth(data, op, data.gear[g.id] as GearData, mvFor(op)) : 0), 0);
      for (const p of setPicks.get(op) ?? []) add(p.gear, p.why, p.predicted - curWorth);
      const list2 = [...rows.values()].filter((r) => playable(team, op, r.gear));
      const teams = list2.map((r) => wearing(team, op, r.gear));
      o.progress?.(`pass ${pass}: ${data.operators[op]?.name ?? op}, ${list2.length} loadouts × ${seeds} seeds`);
      // An operator whose mode two attributes decide (Arcane's Intellect / Will): a loadout that flips it is flagged.
      const pair = (() => {
        try {
          return modePair(data, op);
        } catch {
          return undefined;
        }
      })();
      const modeOf = (gear: readonly string[]) => {
        if (!pair) return undefined;
        const st = computeStats(data, { ...cur, gear: gearOf(op, gear) });
        return (st.attrs[pair.a]?.total ?? 0) >= (st.attrs[pair.b]?.total ?? 0) ? pair.a : pair.b;
      };
      const curMode = modeOf(cur.gear.map((g) => g.id));
      const flip = (gear: readonly string[]) => {
        const m = modeOf(gear);
        const word = (n: number) => attrLabel(n as AttrType);
        return m !== undefined && m !== curMode ? `flips the mode: ${word(m)} over ${word(m === pair?.a ? pair.b : (pair?.a ?? 0))}` : undefined;
      };
      const rowOf = (r: (typeof list2)[number], base: readonly number[], d: readonly number[], best: readonly number[]): RuleGearRow => {
        const f = flip(r.gear);
        return { gear: r.gear, sources: r.sources, dps: d.reduce((a, b) => a + b, 0) / d.length, ...paired(base, d), seeds: d.length, behind: [base, best].some((than) => dropped(paired(than, d))), ...(r.predicted !== undefined ? { predicted: r.predicted } : {}), ...(f ? { modeFlip: f } : {}) };
      };
      const { rows: raced, taken, refused } = race(
        teams.length,
        { seeds, maxSeeds, starts: starts.length, refused: new Set(teams.map((_, j) => j).filter((j) => refusals.has(refusal(team, teams[j] as Build[])))), ...(o.progress ? { progress: o.progress } : {}) },
        (j, n, first, start) => score(teams[j] as Build[], n, first, start),
      );
      const leader = teams[raced.reduce((best, row, j) => (row.gain > (raced[best]?.gain ?? 0) ? j : best), 0)] as Build[];
      tables.set(op, list2.map((r, j) => rowOf(r, ...([team, teams[j] as Build[], leader].map((worn) => score(worn, raced[j]?.seeds)) as [number[], number[], number[]]))).sort((a, b) => b.gain - a.gain));
      const chosenBy = (j: number) => ({ gain: raced[j]?.gain ?? 0, se: raced[j]?.se ?? 0 });
      for (const { loadout: j, seeds: n, gain, se, also } of refused) {
        const { gear } = list2[j] as (typeof list2)[number];
        refusals.add(refusal(team, teams[j] as Build[]));
        rejected.push({ operator: op, to: gear, gain, se, chosenBy: chosenBy(j), ...(also ? { also } : {}) });
        o.progress?.(`  ✗ ${describeGear(data, gear)}: ${mvText(chosenBy(j))}, but ${mvText({ gain, se })} on ${n} fresh seeds${also && o.also ? ` (${mvText(also)} on ${o.also.label})` : ""}: not taken`);
      }
      if (taken) {
        const { loadout: j, seeds: n, gain, se, also } = taken;
        const { gear, sources } = list2[j] as (typeof list2)[number];
        const flips = flip(gear);
        changes.push({ operator: op, from: cur.gear.map((g) => g.id), to: gear, gain, se, sources: flips ? [...sources, `NOTE: ${flips}`] : sources, ...(also ? { also } : {}) });
        team = teams[j] as Build[];
        changed = true;
        o.progress?.(`  → ${describeGear(data, gear)}: ${mvText({ gain, se })} on ${n} fresh seeds`);
      }
    }
    settled = !changed;
    if (settled) break;
  }
  const final = score(team);
  /** The chosen gear against the start on seeds no choice was made on. */
  const confirmOn = (start: number, n: number) => {
    const [a, b] = [scenario.team, team].map((x) => score(x, n, CONFIRM_SEED, start)) as [number[], number[]];
    return { start: a, final: b, ...paired(a, b) };
  };
  // The chosen gear against the start on fresh seeds (the ascent picked the best of many on seeds 1…n: its gain there
  // is biased up), so the gain reported is one no choice was made on.
  const told = changes.length && !o.noConfirm ? freshSeeds(maxSeeds, (n) => [confirmOn(0, n)]) : 0;
  const confirm = told ? confirmOn(0, told) : null;
  const confirmAlso = told && o.also ? confirmOn(1, told) : null;
  // The chosen gear under each other reading of an open assumption, on the fresh seeds (does the advice depend on it?).
  const assumptions: { label: string; gain: number; se: number; holds: "holds" | "flips" | "unclear" }[] = [];
  if (o.assumptions && confirm) {
    for (const alt of alternatives(data, scenario)) {
      o.progress?.(`assumption ${alt.id}=${alt.reading}: the chosen gear on ${told} fresh seeds`);
      const under = underAssume(scenario, alt.assume);
      const { gain, se } = paired(...([under.team, team].map((x) => core.dps({ ...under, team: x }, list, told, CONFIRM_SEED)) as [number[], number[]]));
      assumptions.push({ label: alt.label, gain, se, holds: holds(confirm, { gain, se }) });
    }
  }
  const after = changes.length && !o.noAfter ? await diagnose(data, { ...scenario, team }, list, { ...o, seeds }) : null;
  return {
    before, after, team, tables, changes, rejected, lacks: [...lacks.values()], start: before.dps, final, confirm, passes, settled, runs: before.runs + core.count + (after?.runs ?? 0), secondsTaken: (performance.now() - t0) / 1000, settings, code: before.code, screens, slots,
    ...(o.also ? { also: o.also.label, confirmAlso } : {}),
    ...(o.assumptions ? { assumptions } : {}),
  };
}

/**
 * Per operator the smallest gain the seeds of its last pass could have told from the noise (beyondNoise): of the loadouts
 * that weren't clearly behind, the bar of the noisiest. 0 where all but the one kept were; Infinity where there was no other.
 */
export function leastSeen({ tables, team }: Pick<RuleGearResult, "tables" | "team">): Map<string, number> {
  return new Map([...tables].map(([operator, rows]) => {
    const kept = key(team.find((build) => build.operator === operator)?.gear.map(({ id }) => id) ?? []);
    const others = rows.filter(({ gear }) => key(gear) !== kept);
    const open = others.filter(({ behind }) => !behind);
    return [operator, others.length === 0 ? Infinity : open.length === 0 ? 0 : Math.max(LEAST_GAIN, ...open.map(({ se }) => NOISE_Z * se))];
  }));
}

/** leastSeen in words, after what an ascent changed. */
export function unseenWords(data: GameData, r: Pick<RuleGearResult, "tables" | "team">): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const least = [...leastSeen(r)];
  const some = least.filter(([, gain]) => gain > 0 && gain < Infinity);
  const those = (value: number) => least.filter(([, gain]) => gain === value).map(([op]) => name(op)).join(", ");
  return [
    ...(some.length > 0 ? [`The smallest gain the seeds could have told from the noise: ${some.map(([op, gain]) => `${name(op)} ${(100 * gain).toFixed(1)}%`).join(", ")}; a better loadout of those compared may have been missed below that.`] : []),
    ...(those(0) ? [`Every other one compared was clearly behind: ${those(0)}.`] : []),
    ...(those(Infinity) ? [`Nothing else was tried: ${those(Infinity)}.`] : []),
  ].join(" ");
}

const signed = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(2)}%`;

/** Per operator: each slot's best pieces by their lines, and the set builds as screened (own / teammates, the set effect's estimate). */
export function formatShortlists(data: GameData, r: Pick<RuleGearResult, "screens" | "slots">): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const piece = (id: string) => data.gear[id]?.name ?? id;
  const lines: string[] = [];
  for (const [op, slots] of r.slots) {
    lines.push("", `${name(op)}: the pieces whose lines are worth most to the team on this operator (the marginal values; a set's effect isn't in them):`);
    for (const s of slots) lines.push(`- ${PARTS[s.part] ?? s.part}: ${s.pieces.map((p) => `${piece(p.id)} ${signed(p.worth)}`).join(", ")}`);
    const sc = r.screens.get(op);
    if (sc?.length) {
      lines.push(`  ${sc.length > SHOWN_BUILDS ? `the best ${SHOWN_BUILDS} of ${sc.length} set builds` : "set builds"} played (${[...new Set(sc.map((x) => x.seeds))].sort((a, b) => a - b).join(" to ")} seeds; against the scenario's loadout): set, played gain = the wearer's own damage + the teammates', the lines' prediction, the set effect's estimate (played less lines):`);
      for (const x of sc.slice(0, SHOWN_BUILDS)) lines.push(`  - ${x.set}: ${signed(x.gain)} = ${signed(x.own)} own + ${signed(x.team)} team; lines ${signed(x.predicted)}; effect ${signed(x.effect)} (${describeGear(data, x.gear)})`);
    }
  }
  return lines;
}

/** The result as text: the diagnosis before, each operator's candidates, the changes, the diagnosis after and what changed. */
export function formatRuleGear(data: GameData, r: RuleGearResult, title: string): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const total = paired(r.start, r.final);
  const lines = [
    formatDiagnosis(data, r.before, `${title}\n\nBefore (the scenario's gear):`),
    "",
    `Gear on rules (${fightWords(r.settings)}; ${playerWords(r.settings.player, r.settings.reaction)}): ${r.passes} pass${r.passes === 1 ? "" : "es"}, ${r.runs} runs in ${r.secondsTaken.toFixed(0)} s; DPS ${num(Math.round(mean(r.start)), 0)} → ${num(Math.round(mean(r.final)), 0)} (${mvText(total)} on ${r.start.length} common seeds${beyondNoise(total) ? "" : "; within the noise"}). A change is taken only when its gain is over twice its standard error (paired on common seeds), on seeds it wasn't chosen by too.`,
  ];
  if (r.lacks.length > 0) lines.push(`Not tried, for the lean core lacks something for them: ${r.lacks.map((x) => `${name(x.operator)}'s ${describeGear(data, x.gear)} (${x.features.join(", ")})`).join("; ")}.`);
  lines.push(...formatShortlists(data, r));
  for (const [op, rows] of r.tables) {
    lines.push("", `${name(op)} (last pass; against the loadout current then):`);
    lines.push(table(["loadout", "sources", "predicted (lines)", "DPS", "vs current"], rows.map((x) => [describeGear(data, x.gear), [...x.sources, ...(x.modeFlip ? [x.modeFlip] : [])].join("; "), x.predicted !== undefined ? `${x.predicted >= 0 ? "+" : ""}${(x.predicted * 100).toFixed(2)}%` : "", num(Math.round(x.dps), 0), `${mvText(x)}${x.seeds > r.start.length ? ` [${x.seeds} seeds]` : ""}${beyondNoise(x) ? "" : " (noise)"}`]), ["l", "l", "r", "r", "r"]));
  }
  if (r.confirm) lines.push("", `On ${r.confirm.start.length} fresh seeds (${CONFIRM_SEED}…, no choice made on them): ${num(Math.round(mean(r.confirm.start)), 0)} → ${num(Math.round(mean(r.confirm.final)), 0)}, ${mvText(r.confirm)}${beyondNoise(r.confirm) && r.confirm.gain > 0 ? "" : ": not confirmed (within the noise), so not a gain to rely on; more seeds decide it"}.`);
  if (r.confirmAlso) lines.push(`On ${r.also} (the second start), the same fresh seeds: ${mvText(r.confirmAlso)}${beyondNoise(r.confirmAlso) ? (r.confirmAlso.gain > 0 ? "" : ": worse from this start") : " (within the noise)"}.`);
  lines.push("", r.changes.length ? "Changes taken:" : "No change beyond the noise: the scenario's gear stays.");
  for (const c of r.changes) lines.push(`- ${name(c.operator)}: ${describeGear(data, c.from)} → ${describeGear(data, c.to)} (${mvText(c)}${c.also ? `; ${mvText(c.also)} on ${r.also}` : ""}; ${c.sources.join("; ")})`);
  lines.push(unseenWords(data, r));
  if (r.rejected.length) lines.push("", `Gains not taken: not beyond the noise on the deciding seeds${r.also ? `, or worse on ${r.also} by more than one standard error` : ""}:`, ...r.rejected.map((c) => `- ${name(c.operator)}: ${describeGear(data, c.to)} (${mvText(c.chosenBy)}; there ${mvText(c)}${c.also ? `, ${mvText(c.also)} on the second start` : ""})`));
  if (r.assumptions) {
    lines.push("", r.assumptions.length ? "The chosen gear under the kits' open assumptions (each other reading of an in-game test; fresh seeds, paired):" : "The kits' open assumptions: none for this team (or no change to check).");
    for (const a of r.assumptions) lines.push(`- ${a.label}: ${mvText(a)}: ${a.holds}`);
  }
  if (r.after) {
    lines.push("", formatDiagnosis(data, r.after, "After (the chosen gear):"));
    lines.push("", "What changed (before → after):");
    for (const o of r.after.diagnosis.operators) {
      const b = r.before.diagnosis.operators.find((x) => x.operator === o.operator);
      if (!b) continue;
      const wasted = (x: typeof o) => (x.energy.gained > 0 ? x.energy.wasted / x.energy.gained : 0);
      lines.push(`- ${name(o.operator)}: share ${pct(b.share)} → ${pct(o.share)}; ultimates/min ${(b.ultimate?.perMinute ?? 0).toFixed(2)} → ${(o.ultimate?.perMinute ?? 0).toFixed(2)}; ready but not cast ${(b.ultimate?.heldSeconds ?? 0).toFixed(1)} → ${(o.ultimate?.heldSeconds ?? 0).toFixed(1)} s; energy wasted ${pct(wasted(b))} → ${pct(wasted(o))}`);
    }
    const fb = findings(data, r.before).filter((x) => !x.key.startsWith("best:") && x.key !== "per-minute");
    const fa = findings(data, r.after).filter((x) => !x.key.startsWith("best:") && x.key !== "per-minute");
    const gone = fb.filter((x) => !fa.some((y) => y.key === x.key));
    const came = fa.filter((x) => !fb.some((y) => y.key === x.key));
    if (gone.length) lines.push("", "Findings no longer there:", ...gone.map((x) => `- ${x.text}`));
    if (came.length) lines.push("", "New findings:", ...came.map((x) => `- ${x.text}`));
  }
  return lines.join("\n");
}
