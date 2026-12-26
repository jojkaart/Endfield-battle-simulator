// Accuracy round 69 (agent D, the per-hit value): over every development fight against one target, which modifiers
// (kit buffs by owner:id, a listed game buff no kit models, statuses, Stagger, Link) the log check's landings have and
// the unaided simulation's matching landings lack, and the reverse, ranked by the damage they explain. The unaided
// simulation (packages/logs unaided.ts unaidedRun: the check's presses played as a simulation) deals fewer hits and
// less a hit than the log (docs/open-problems.md "The unaided simulation of the logs", point 1); this splits the
// per-hit part by modifier.
//
// Per fight: the log check's replay and the unaided run (its landings kept with their inputs). Each logged hit's
// primary reading (enginecheck.ts readingBasis: the engine's judged modifiers, the listing's entries of the kit buffs
// the replay can't judge, unjudgedKitBuffs, the hit's log-only buffs, the stage's factor) is matched one to one to an
// unaided landing of the same operator, skill and hit (nearest in time, within MATCH_FRAMES). Both are valued with
// expected crits (the check's crit and the simulation's roll are no modifier). A modifier's key is its kit buff
// (`owner:id`; a listed game buff that names one team kit buff counts as that kit buff), else its game buff
// (`game:<id>`, a log-only buff), else its source (`Staggered`, a status, `Link`). For each key that differs at a hit,
// the damage it explains: the check's value less the check's value with that key's modifiers swapped for the
// simulation's (Stagger: the simulation's Staggered flag); positive where the check's side has more of it. What the
// keys don't explain is `rest` (each side's own scale and situation: a stack an extra scale reads, a consumption) and
// the matched gap; the logged hits with no unaided landing and the unaided landings with no logged hit are counts.
// Per key also whether the simulation ever applied it in that fight (any unaided landing's modifiers): a buff the
// simulation never makes is a mechanism it lacks, not a timing.
//
// Usage: node scripts/probes/unaided/modifier-census.ts [ids…] [--rows <file.jsonl>] [--top n] [--fights] [--operator <op>] [--teammates|--on-time]
//        node scripts/probes/unaided/modifier-census.ts --from <file.jsonl> [--top n] [--fights] [--operator <op>]
//
// --rows: each fight's census (CensusFight) one JSON line, written as the replays go; --from prints the tables from such
// a file with no replay (seconds, no lock). --operator: only the logged hits of that operator (a name or id); with
// --from too, a whole run's rows holding each operator's own numbers (censusOf; round 84). --fights:
// per fight its gap and top keys. --top: how many keys the tables print (default 40). --teammates: the teammates'
// own attacks alone, the forced run's (packages/logs teammatesteps.ts forcedTeammateRun: the check's presses at their
// logged frames) against the logged hits of the replay's teammate casts (round 74; CensusSide), the "unaided" columns
// then the forced run's. --on-time: the unaided run with every refused press made at its logged frame (CensusSide).
//
// Development logs only (devFixtures: verified and pending; never fixtures/holdout/); several-targets fights left out.
// A replay and an unaided run per fight: run it under the lock in the background
// (`node scripts/with-lock.ts --name modifier-census --kind single --at worktree node scripts/probes/unaided/modifier-census.ts --rows scratch/census.jsonl > scratch/census.txt`).

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { landingDamage, type DamageOptions, type GameData, type LandedHit, type LandingInputs, type Modifier } from "@efsim/engine";
import { landedHits } from "@efsim/engine/core";
import { devFixtures, engineCheck, fixtureData, forcedTeammateRun, hitPlace, isStatusModifier, logBuffReplay, placeHits, readingBasis, unaidedRun, type LogBuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** How far (frames) a logged hit's landing and an unaided landing of the same skill and hit may be apart and still pair. */
export const MATCH_FRAMES = 30 * 20;

/** A key's kind: a kit buff (read by the engine, or from the listing where the replay can't judge it), a listed game buff no kit models, a status, Stagger, Link, anything else. */
export type CensusKind = "kit" | "kit-unjudged" | "log-only" | "status" | "stagger" | "link" | "other";

/** One key in one fight. */
export interface CensusKey {
  readonly key: string;
  readonly kind: CensusKind;
  /** The damage it explains over the fight's matched hits (check − check with the simulation's), summed: positive where the check has more. */
  readonly explained: number;
  /** Its positive and negative parts. */
  readonly plus: number;
  readonly minus: number;
  /** Hits where only the check has it, only the simulation, both at other values. */
  readonly onlyCheck: number;
  readonly onlyUnaided: number;
  readonly both: number;
  /** Per hitting operator, the damage explained. */
  readonly byHitter: Readonly<Record<string, number>>;
  /** Per hitting operator, the key's numbers on that operator's hits (round 84: censusOf); absent in rows written before. */
  readonly hitters?: Readonly<Record<string, HitterKey>>;
  /** Whether any unaided landing of the fight has it; any check landing. */
  readonly simEver: boolean;
  readonly checkEver: boolean;
}

/** A key's numbers over one operator's matched hits (CensusKey.hitters). */
export type HitterKey = Pick<CensusKey, "explained" | "plus" | "minus" | "onlyCheck" | "onlyUnaided" | "both" | "checkEver">;

/** A fight's census totals: over every hit read, or one operator's (CensusFight.operators). */
export type CensusTally = Pick<CensusFight, "logged" | "matched" | "unmatchedCheck" | "unmatchedUnaided" | "noLanding">;

/** One fight's census. */
export interface CensusFight {
  readonly log: string;
  readonly team: readonly string[];
  /**
   * The same totals per hitting operator (round 84, the round-74-a-teammates report point 1: one operator's census from
   * a whole run's rows, where it had been a locked replay of its fights again); absent in rows written before.
   */
  readonly operators?: Readonly<Record<string, CensusTally>>;
  /** Logged damage of the hits read (uncapped), the check's value of the matched ones, the simulation's of the same. */
  readonly logged: number;
  readonly matched: { readonly n: number; readonly check: number; readonly unaided: number; readonly rest: number };
  /** Logged hits with a check landing and no unaided landing to pair: count and the check's value. */
  readonly unmatchedCheck: { readonly n: number; readonly check: number };
  /** Unaided landings with no logged hit paired: count and value. */
  readonly unmatchedUnaided: { readonly n: number; readonly unaided: number };
  /** Logged hits without a check landing. */
  readonly noLanding: number;
  readonly keys: readonly CensusKey[];
}

const STAGE_FACTOR = "stage factor";

/**
 * A Modifier's census key: its kit buff, a listed game buff that names one team kit buff as that kit buff, else the
 * game buff, else its source (a trailing `(n)` dropped), a stage's factor one key however the three places that make it
 * word it (enginecheck.ts stageModifiers, situation.ts scenarioFactorModifiers, stagerules.ts breakPhaseModifiers). A
 * kit buff whose listed name several team kit buffs share (`shared`: Camille's Bloodfount Revival and its team part) is
 * keyed by that name on both sides, as the listing can't tell them apart.
 */
export function censusKey(m: Pick<Modifier, "kitBuff" | "gameBuff" | "source">, kitOfGame: ReadonlyMap<string, string>, shared: ReadonlyMap<string, string> = new Map()): string {
  if (m.kitBuff) {
    const k = `${m.kitBuff.owner}:${m.kitBuff.id}`;
    return shared.get(k) ?? k;
  }
  if (m.gameBuff) return kitOfGame.get(m.gameBuff) ?? `game:${m.gameBuff}`;
  if (/^(stage factor|break phase) /.test(m.source)) return STAGE_FACTOR;
  return m.source.replace(/\s*\(\d+\)$/, "");
}

/** A key's kind (`kitNames`: the listed names team kit buffs have, a shared one's key a kit buff's). */
export function censusKind(key: string, sample: Modifier, unjudged: ReadonlySet<string>, kitNames: ReadonlyMap<string, readonly string[]> = new Map()): CensusKind {
  if (key === "Staggered") return "stagger";
  if (key.startsWith("game:")) {
    const kits = kitNames.get(key.slice(5));
    if (kits?.length) return kits.some((k) => unjudged.has(k)) ? "kit-unjudged" : "kit";
    return "log-only";
  }
  if (/^chr_|^wpn_|^suit_|:/.test(key) && !key.startsWith("stat panel")) return unjudged.has(key) ? "kit-unjudged" : "kit";
  if (/^Link/.test(key)) return "link";
  if (isStatusModifier(sample)) return "status";
  return "other";
}

const PANEL = /^stat panel: /;

/** Pairs two frame lists one to one, nearest first, within `max` frames: index pairs. */
export function pairNearest(a: readonly number[], b: readonly number[], max: number): [number, number][] {
  const cand: [number, number, number][] = [];
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    const d = Math.abs((a[i] as number) - (b[j] as number));
    if (d <= max) cand.push([d, i, j]);
  }
  cand.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  const [ua, ub] = [new Set<number>(), new Set<number>()];
  const out: [number, number][] = [];
  for (const [, i, j] of cand) {
    if (ua.has(i) || ub.has(j)) continue;
    ua.add(i);
    ub.add(j);
    out.push([i, j]);
  }
  return out;
}

const expected = (o: DamageOptions): DamageOptions => {
  const { critRoll: _r, ...rest } = { ...o, crit: "expected" as const } as DamageOptions & { critRoll?: number };
  return rest;
};

/**
 * Which simulation a census reads: the unaided run's landings against every logged hit, or (`teammates`) the forced
 * run's teammate steps (packages/logs teammatesteps.ts forcedTeammateRun: the check's presses at their logged frames,
 * the engine's teammates attacking) against the logged hits of the replay's teammate casts: the teammates' per-step
 * value with the log's presses (round 74). `on-time`: the unaided run with every refused press made at its logged frame
 * (unaidedRun `waive`; round 124): what a simulation lacks with no press late or dropped.
 */
export type CensusSide = "unaided" | "on-time" | "teammates";

/** A forced run's teammate landings (casts marked teammate), with their inputs, up to the fight's end. */
export function forcedTeammateLandings(data: GameData, fx: LogFixture, replay: LogBuffReplay): LandedHit[] {
  const run = forcedTeammateRun(data, fx, { replay, keepInputs: true });
  return landedHits(run.final).filter((h) => h.cast !== undefined && run.final.casts[h.cast]?.teammate === true && h.frame <= run.durationFrames);
}

/** One fight's census (CensusFight). */
export function censusFight(data: GameData, short: string, fx: LogFixture, operators?: readonly string[], side: CensusSide = "unaided"): CensusFight {
  data = fixtureData(data, fx);
  const placement = placeHits(data, fx);
  const lr = logBuffReplay(data, fx, placement);
  const c = engineCheck(data, fx, lr.replay);
  const teammateRefs = side === "teammates" ? new Set(lr.replay.made.filter((m) => m.cast.teammate).flatMap((m) => m.cast.landings.map((l) => Number(l.ref)))) : undefined;
  const landings = side === "teammates" ? forcedTeammateLandings(data, fx, lr) : (unaidedRun(data, short, fx, { replay: lr, landings: true, keepInputs: true, ...(side === "on-time" ? { waive: () => true } : {}) }).landings ?? []);
  const unjudged = new Set(lr.replay.unjudgedKitBuffs.keys());
  // A listed game buff naming exactly one team kit buff: that kit buff's key.
  const owners = new Map<string, string[]>();
  for (const [k, names] of c.names.ofKitBuff) for (const n of names) owners.set(n, [...(owners.get(n) ?? []), k]);
  const kitOfGame = new Map([...owners].filter(([, ks]) => ks.length === 1).map(([n, ks]) => [n, ks[0] as string]));
  const shared = new Map([...owners].filter(([, ks]) => ks.length > 1).flatMap(([n, ks]) => ks.map((k) => [k, `game:${n}`] as const)));
  const keyOf = (m: Modifier) => censusKey(m, kitOfGame, shared);
  const sims = landings.filter((l) => l.inputs !== undefined);
  const simEver = new Set(sims.flatMap((l) => l.modifiers.map(keyOf)));
  // The check's side: each logged hit's primary reading.
  // The totals over every hit read and per hitting operator, added to together.
  type Tally = { logged: number; matched: { n: number; check: number; unaided: number; rest: number }; unmatchedCheck: { n: number; check: number }; unmatchedUnaided: { n: number; unaided: number }; noLanding: number };
  const newTally = (): Tally => ({ logged: 0, matched: { n: 0, check: 0, unaided: 0, rest: 0 }, unmatchedCheck: { n: 0, check: 0 }, unmatchedUnaided: { n: 0, unaided: 0 }, noLanding: 0 });
  const whole = newTally();
  const perOperator: Record<string, Tally> = {};
  const tally = (op: string, f: (t: Tally) => void) => {
    f(whole);
    f((perOperator[op] ??= newTally()));
  };
  type CheckHit = { readonly i: number; readonly operator: string; readonly frame: number; readonly k: string; readonly inputs: LandingInputs; readonly options: DamageOptions };
  const checks: CheckHit[] = [];
  const checkEver = new Set<string>();
  /** The keys on one operator's matched check landings (`<operator>|<key>`: HitterKey.checkEver). */
  const checkEverOf = new Set<string>();
  fx.hits.forEach((hit, i) => {
    if (operators?.length && !operators.includes(hit.operator)) return;
    if (teammateRefs && !teammateRefs.has(i)) return;
    tally(hit.operator, (t) => (t.logged += hit.uncapped ?? hit.value));
    const b = readingBasis(c, hit, hitPlace(data, fx, placement, lr, hit));
    if ("unknown" in b.landing || !("primary" in b)) {
      tally(hit.operator, (t) => t.noLanding++);
      return;
    }
    const l = b.landing;
    checks.push({ i, operator: l.operator, frame: l.frame, k: `${l.operator}|${l.skillId}|${l.hitId}`, inputs: b.primary.inputs, options: expected(b.primary.options) });
  });
  const byK = new Map<string, { c: CheckHit[]; s: LandedHit[] }>();
  for (const x of checks) {
    const e = byK.get(x.k) ?? { c: [], s: [] };
    e.c.push(x);
    byK.set(x.k, e);
  }
  for (const l of sims) {
    if (operators?.length && !operators.includes(l.operator)) continue;
    const k = `${l.operator}|${l.skillId}|${l.hitId}`;
    const e = byK.get(k) ?? { c: [], s: [] };
    e.s.push(l);
    byK.set(k, e);
  }
  const target = c.target;
  const acc = new Map<string, { kind: CensusKind; explained: number; plus: number; minus: number; onlyCheck: number; onlyUnaided: number; both: number; byHitter: Record<string, number>; hitters: Record<string, { explained: number; plus: number; minus: number; onlyCheck: number; onlyUnaided: number; both: number }> }>();
  for (const { c: cs, s: ss } of byK.values()) {
    const pairs = pairNearest(cs.map((x) => x.frame), ss.map((x) => x.frame), MATCH_FRAMES);
    const [pc, ps] = [new Set(pairs.map((p) => p[0])), new Set(pairs.map((p) => p[1]))];
    cs.forEach((x, i) => {
      if (pc.has(i)) return;
      const v = landingDamage(data, target, x.inputs, x.options).exact;
      tally(x.operator, ({ unmatchedCheck: t }) => ((t.n += 1), (t.check += v)));
    });
    ss.forEach((l, j) => {
      if (ps.has(j)) return;
      const v = landingDamage(data, target, l.inputs as LandingInputs, expected((l.inputs as LandingInputs).options)).exact;
      tally(l.operator, ({ unmatchedUnaided: t }) => ((t.n += 1), (t.unaided += v)));
    });
    for (const [i, j] of pairs) {
      const x = cs[i] as CheckHit;
      const l = ss[j] as LandedHit;
      const ui = l.inputs as LandingInputs;
      const uo = expected(ui.options);
      const hc = landingDamage(data, target, x.inputs, x.options);
      const hu = landingDamage(data, target, ui, uo);
      for (const m of hc.modifiers) {
        checkEver.add(keyOf(m));
        checkEverOf.add(`${x.operator}|${keyOf(m)}`);
      }
      tally(x.operator, ({ matched: t }) => ((t.n += 1), (t.check += hc.exact), (t.unaided += hu.exact)));
      const values = (ms: readonly Modifier[]) => {
        const out = new Map<string, { vals: string[]; sample: Modifier }>();
        for (const m of ms) {
          if (PANEL.test(m.source)) continue;
          const k = keyOf(m);
          const e = out.get(k) ?? { vals: [], sample: m };
          // The simulation gives a stage's factor by element, the check for every one.
          e.vals.push(`${m.zone}:${k === STAGE_FACTOR ? "" : (m.element ?? "")}:${m.value.toPrecision(4)}`);
          out.set(k, e);
        }
        return out;
      };
      const [vc, vu] = [values(hc.modifiers), values(hu.modifiers)];
      const diff = [...new Set([...vc.keys(), ...vu.keys()])].filter((k) => (vc.get(k)?.vals.sort().join("|") ?? "") !== (vu.get(k)?.vals.sort().join("|") ?? ""));
      const swap = (o: DamageOptions, keys: ReadonlySet<string>): DamageOptions => ({
        ...o,
        modifiers: [...(o.modifiers ?? []).filter((m) => !keys.has(keyOf(m))), ...(uo.modifiers ?? []).filter((m) => keys.has(keyOf(m)))],
        ...(keys.has("Staggered") ? { staggered: uo.staggered } : {}),
      });
      for (const k of diff) {
        const v = hc.exact - landingDamage(data, target, x.inputs, swap(x.options, new Set([k]))).exact;
        const sample = (vc.get(k) ?? vu.get(k))?.sample as Modifier;
        const a = acc.get(k) ?? { kind: censusKind(k, sample, unjudged, owners), explained: 0, plus: 0, minus: 0, onlyCheck: 0, onlyUnaided: 0, both: 0, byHitter: {}, hitters: {} };
        for (const t of [a, (a.hitters[x.operator] ??= { explained: 0, plus: 0, minus: 0, onlyCheck: 0, onlyUnaided: 0, both: 0 })]) {
          t.explained += v;
          if (v >= 0) t.plus += v;
          else t.minus += v;
          if (!vu.has(k)) t.onlyCheck++;
          else if (!vc.has(k)) t.onlyUnaided++;
          else t.both++;
        }
        a.byHitter[x.operator] = (a.byHitter[x.operator] ?? 0) + v;
        acc.set(k, a);
      }
      // What the keys don't explain: the check's value with every differing key the simulation's, against the simulation's own.
      const all = diff.length ? landingDamage(data, target, x.inputs, swap(x.options, new Set(diff))).exact : hc.exact;
      tally(x.operator, ({ matched: t }) => (t.rest += all - hu.exact));
    }
  }
  const keys: CensusKey[] = [...acc].map(([key, a]) => ({ key, ...a, hitters: Object.fromEntries(Object.entries(a.hitters).map(([op, h]) => [op, { ...h, checkEver: checkEverOf.has(`${op}|${key}`) }])), simEver: simEver.has(key), checkEver: checkEver.has(key) }));
  keys.sort((a, b) => Math.abs(b.explained) - Math.abs(a.explained));
  return { log: short, team: fx.team.map((b) => b.operator), operators: perOperator, ...whole, keys };
}

/**
 * One operator's census of a fight from the whole one (CensusFight.operators, CensusKey.hitters): what
 * `censusFight(…, [operator])` replays the fight for. Null for a fight without the operator's hits; throws on rows
 * written before round 84.
 */
export function censusOf(f: CensusFight, operator: string): CensusFight | null {
  if (!f.operators) throw new Error(`${f.log}: these rows predate per-operator totals (round 84): replay with --operator`);
  const own = f.operators[operator];
  if (!own) return null;
  const keys = f.keys.flatMap((k): CensusKey[] => {
    const h = k.hitters?.[operator];
    return h ? [{ ...k, ...h, byHitter: { [operator]: h.explained }, hitters: { [operator]: h } }] : [];
  });
  keys.sort((a, b) => Math.abs(b.explained) - Math.abs(a.explained));
  return { log: f.log, team: f.team, operators: { [operator]: own }, ...own, keys };
}

/** A key summed over fights. */
export interface CensusTotal {
  readonly key: string;
  readonly kind: CensusKind;
  explained: number;
  plus: number;
  minus: number;
  hits: number;
  onlyCheck: number;
  onlyUnaided: number;
  fights: number;
  /** Fights where it differed and the simulation never applied it. */
  simNever: number;
  /** Fights where it differed and the check never had it. */
  checkNever: number;
  byHitter: Record<string, number>;
}

export function censusTotals(fights: readonly CensusFight[]): CensusTotal[] {
  const out = new Map<string, CensusTotal>();
  for (const f of fights) for (const k of f.keys) {
    const t = out.get(k.key) ?? { key: k.key, kind: k.kind, explained: 0, plus: 0, minus: 0, hits: 0, onlyCheck: 0, onlyUnaided: 0, fights: 0, simNever: 0, checkNever: 0, byHitter: {} };
    t.explained += k.explained;
    t.plus += k.plus;
    t.minus += k.minus;
    t.hits += k.onlyCheck + k.onlyUnaided + k.both;
    t.onlyCheck += k.onlyCheck;
    t.onlyUnaided += k.onlyUnaided;
    t.fights++;
    if (!k.simEver) t.simNever++;
    if (!k.checkEver) t.checkNever++;
    for (const [op, v] of Object.entries(k.byHitter)) t.byHitter[op] = (t.byHitter[op] ?? 0) + v;
    out.set(k.key, t);
  }
  return [...out.values()].sort((a, b) => Math.abs(b.explained) - Math.abs(a.explained));
}

const M = (x: number) => `${(x / 1e6).toFixed(2)} M`;

export function censusLines(data: GameData, fights: readonly CensusFight[], opts: { readonly top: number; readonly fights: boolean }): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const sum = (f: (x: CensusFight) => number) => fights.reduce((a, x) => a + f(x), 0);
  const [mc, mu, rest] = [sum((f) => f.matched.check), sum((f) => f.matched.unaided), sum((f) => f.matched.rest)];
  const totals = censusTotals(fights);
  const explained = totals.reduce((a, t) => a + t.explained, 0);
  const out = [
    `${fights.length} fights; logged ${M(sum((f) => f.logged))} over the hits read (${sum((f) => f.noLanding)} without a check landing)`,
    `matched ${sum((f) => f.matched.n)} hits: the check ${M(mc)}, the unaided simulation ${M(mu)} (expected crits both; ${(((mu / mc) - 1) * 100).toFixed(1)}%), the keys explain ${M(explained)} (one at a time), the rest ${M(rest)} (each side's scale and situation, and the keys' interplay)`,
    `logged hits with no unaided landing of their skill and hit within ${MATCH_FRAMES / 30} s: ${sum((f) => f.unmatchedCheck.n)} (the check's value ${M(sum((f) => f.unmatchedCheck.check))}); unaided landings with no logged hit: ${sum((f) => f.unmatchedUnaided.n)} (${M(sum((f) => f.unmatchedUnaided.unaided))})`,
    `By key (the damage it explains on the matched hits: + the check's side has more; hits only the check has it / only the simulation; fights; fights where the simulation never applied it / the check never had it; the hitters it explains most for):`,
  ];
  for (const t of totals.slice(0, opts.top)) {
    const hitters = Object.entries(t.byHitter).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([op, v]) => `${name(op)} ${M(v)}`).join(", ");
    const owner = /^(chr_\d+_\w+):/.exec(t.key)?.[1];
    out.push(`  ${M(t.explained).padStart(9)} (+${M(t.plus)} ${M(t.minus)})  ${t.key}${owner ? ` [${name(owner)}]` : ""}  ${t.kind}  ${t.onlyCheck}/${t.onlyUnaided} of ${t.hits} hits  ${t.fights} fights  never sim ${t.simNever} / check ${t.checkNever}  | ${hitters}`);
  }
  const byKind = new Map<string, number>();
  for (const t of totals) byKind.set(t.kind, (byKind.get(t.kind) ?? 0) + t.explained);
  out.push(`By kind: ${[...byKind].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k, v]) => `${k} ${M(v)}`).join(", ")}`);
  const never = totals.filter((t) => t.simNever > 0 && t.explained > 0).sort((a, b) => b.explained - a.explained).slice(0, 15);
  out.push(`Keys the simulation never applied in some fight where the check had them (explained in all its fights):`);
  for (const t of never) out.push(`  ${M(t.explained).padStart(9)}  ${t.key}  ${t.kind}  never in ${t.simNever} of ${t.fights} fights`);
  if (opts.fights) {
    out.push("Per fight (matched check, unaided; unmatched check; top keys):");
    for (const f of fights) {
      const top = f.keys.slice(0, 4).map((k) => `${k.key} ${M(k.explained)}${k.simEver ? "" : " (never sim)"}`).join(", ");
      out.push(`  ${f.log}  ${M(f.matched.check)} / ${M(f.matched.unaided)}  unmatched ${f.unmatchedCheck.n} (${M(f.unmatchedCheck.check)})  | ${top}`);
    }
  }
  return out;
}

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const opt = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const top = Number(opt("--top") ?? 40);
  const rows = opt("--rows");
  const from = opt("--from");
  const opName = opt("--operator");
  const op = opName ? (/^chr_/.test(opName) ? opName : operatorId(data, opName)) : undefined;
  const valued = new Set(["--rows", "--from", "--top", "--operator"].flatMap((n) => (argv.includes(n) ? [argv.indexOf(n) + 1] : [])));
  const ids = argv.filter((a, i) => !a.startsWith("--") && !valued.has(i));
  let fights: CensusFight[] = [];
  if (from) {
    fights = readFileSync(from, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CensusFight);
    if (ids.length) fights = fights.filter((f) => ids.some((id) => f.log.startsWith(id)));
    if (op) fights = fights.map((f) => censusOf(f, op)).filter((f) => f !== null);
  } else {
    if (rows) writeFileSync(rows, "");
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
      if (fx.severalTargets) continue;
      const f = censusFight(data, short, fx, op ? [op] : undefined, argv.includes("--teammates") ? "teammates" : argv.includes("--on-time") ? "on-time" : "unaided");
      fights.push(f);
      if (rows) appendFileSync(rows, `${JSON.stringify(f)}\n`);
      process.stderr.write(`${short} ${M(f.matched.check)} / ${M(f.matched.unaided)}\n`);
    }
  }

  process.stdout.write(`${censusLines(data, fights, { top, fights: argv.includes("--fights") }).join("\n")}\n`);
  process.stdout.write("EFSIM-DONE modifier-census pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
