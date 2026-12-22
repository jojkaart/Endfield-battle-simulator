// The lean core: one compiled fight (compile.ts) played in place over one flat block. Every mutable number of the fight is
// in `block` (a snapshot copies it once), nothing is allocated per hit, a trigger is found by its event's payload, and a
// class's zone sums are kept until a buff that reaches its operator changes. The rules and their order are the engine's
// (packages/engine/src/timeline, named beside each function); what isn't here is refused by compile.ts.
import * as M from "./model.ts";
import type { Model } from "./model.ts";

const { INF, NZ } = M;
const FRAME = 4294967296;
const Q_CAP = 512;
const B_CAP = 128;
const S_CAP = 24;
const LOG_CAP = 1 << 14;
const CAST_CAP = 1 << 12;

// Scheduled kinds, numbered by their place in a frame (schedule.ts IN_FRAME); the ranks between are the state's own ticks.
const Q_BURST = 0;
const R_STATUS_TICK = 1;
const R_EXPIRY = 2;
const Q_ACTION = 3;
const Q_ENERGY = 4;
const Q_ENEMY = 5;
const R_BUFF_TICK = 6;
const Q_HIT = 7;
const Q_AFTER = 8;
const Q_JUMP = 9;
const Q_AUTO = 10;

const QF_DETACHED = 1;
const QF_SP = 2; // the cast's own SP comes with this landing
const QF_SNAPSHOT = 4;
const QF_END = 8; // a jump item that ends the cast
const QF_AWAITED = 16;
export const QF_TRIGGER = 32; // a trigger's hit, not the cast's

// Integer scalars of the state.
export const FRAME_NOW = 0;
const SP_FRAME = 1;
const SP_PAUSED = 2;
const QN = 3;
const SEQ = 4;
const BN = 5;
const CASTS = 6;
const HITS = 7;
export const STAGGER_UNTIL = 8;
const FINISHER_USED = 9;
const RNG = 10;
const NEXT_EXPIRY = 11;
const NEXT_TICK = 12;
const DUE_KNOWN = 13;
const UNSETTLED = 14;
const RECORDING = 15;
const SN = 16;
const STOP_END = 17;
export const IN_ELEMENT = 18;
export const IN_STACKS = 19;
export const IN_END = 20;
export const VU_STACKS = 21;
export const VU_END = 22;
const VU_BY = 23;
const FROZEN = 24;
const CONSUMERS = 25;
export const CONTROLLED = 26;
const N_INTS = 32;
// Float scalars.
const SP_NOW = 0;
const SP_RETURNED = 1;
const POISE = 2;
const TOTAL = 3;
const N_NUMS = 4;

// Which triggers a pass takes.
const F_ALL = 0;
const F_BEFORE = 1;
const F_BEFORE_INFLICTION = 2;
const F_BEFORE_REST = 3;
const F_AFTER = 4;
// Which of a landing's status events a pass takes.
const W_ALL = 0;
const W_SHATTER = 1;
const W_NOT_SHATTER = 2;
const W_PHYSICAL = 3;
const W_NOT_PHYSICAL = 4;

const NO_ONE = -9;
const BREAK = -1;

export interface Core {
  readonly model: Model;
  /** Bytes a snapshot copies. */
  readonly bytes: number;
  /** A fight from its start; the enemy's attacks are the seed's own (attacksOf), else the compiled ones. */
  reset(seed: number, attacks?: Attacks): void;
  advance(frame: number): void;
  /** Cast a skill (its id) at the state's frame, with its triggers: the engine's applyNow. */
  cast(skill: number): void;
  snapshot(into: Uint8Array): void;
  restore(from: Uint8Array): void;
  // Gates (timing.ts, buttons.ts), at the state's frame.
  startsNow(skill: number): boolean;
  buttonSkill(op: number, kind: number): number;
  pressRing(skill: number): number;
  comboIcon(op: number, kind: "up" | "next"): boolean;
  ultimateReady(op: number): boolean;
  nextChange(until: number, levels: readonly number[]): number;
  sp(): number;
  buffUp(def: number): boolean;
  chainSkill(op: number, i: number): number;
  staggered(): boolean;
  finisherUsed(): boolean;
  // The landings: parallel arrays of `hits()` entries.
  hits(): number;
  readonly log: { readonly frame: Int32Array; readonly hit: Int32Array; readonly op: Int32Array; readonly cast: Int32Array; readonly crit: Uint8Array; readonly exact: Float64Array; readonly chance: Float64Array; readonly low: Float64Array };
  casts(): number;
  readonly castLog: { readonly frame: Int32Array; readonly skill: Int32Array };
  total(): number;
  /** The end state in the engine's terms, for the comparison (match.ts). */
  view(): StateView;
}

/** The enemy's typical attacks and charges of one seed, as the model's tables: frame, element, lead, expected offset. */
export interface Attacks {
  readonly attacks: Int32Array;
  readonly charges: Int32Array;
}

export interface StateView {
  readonly sp: number;
  readonly spReturned: number;
  readonly energy: readonly number[];
  readonly ready: readonly { readonly skill: number; readonly at: number }[];
  readonly poise: number;
  readonly staggerUntil: number;
  readonly infliction: { readonly element: number; readonly stacks: number; readonly end: number } | null;
  readonly vulnerable: { readonly stacks: number; readonly end: number } | null;
  readonly statuses: readonly { readonly status: number; readonly level: number; readonly end: number; readonly tick: number }[];
  readonly physical: readonly { readonly status: number; readonly end: number }[];
  readonly buffs: readonly { readonly def: number; readonly applied: number; readonly end: number; readonly cast: number; readonly tick: number; readonly recorded: number }[];
  readonly windows: readonly { readonly key: number; readonly from: number; readonly until: number; readonly count: number }[];
  readonly acting: readonly { readonly skill: number; readonly frame: number; readonly cast: number }[];
  readonly scheduled: number;
  readonly rng: number;
}

/** What generated code (codegen.ts) reaches of a core: its state's arrays and the functions it calls. */
export interface Internals {
  readonly arrays: Readonly<Record<string, Int32Array | Float64Array>>;
  readonly calls: Readonly<Record<string, (...args: never[]) => unknown>>;
}
/** A hit's triggers as functions of its listener list, and each condition as a function, in place of the tables' walk. */
export interface GeneratedCode {
  readonly hears: readonly (((e: number, filter: number, origin: number, originKind: number, frame: number) => void) | null)[];
  readonly conds: readonly (((frame: number, consumed: number) => boolean) | null)[];
}
export type Generate = (model: Model, inside: Internals) => GeneratedCode;

/** One core over one compiled fight; `reset` starts it again on a seed, so a warm core plays any number of fights. */
export function createCore(model: Model, generate?: Generate): Core {
  const I = (k: string): Int32Array => model.i[k] ?? fail(k);
  const F = (k: string): Float64Array => model.f[k] ?? fail(k);
  const one = (k: string): number => I(k)[0] as number;
  const num = (k: string): number => F(k)[0] as number;

  const nOps = one("nOps");
  const nSkills = one("nSkills");
  const nBuffs = one("nBuffs");
  const nClasses = one("nClasses");
  const nWindows = one("nWindows");
  const nGroups = one("nGroups");
  const nSources = one("nSources");
  const nControls = one("nControls");
  const linkDef = one("linkDef");
  const teamPause = one("teamPause");
  const staggerFrames = one("staggerFrames");
  const breakHoldFrames = one("breakHold");
  const breakScale = one("breakScale");
  const hasBefore = one("beforeDamage") === 1;
  const maxPoise = num("maxPoise");
  const poiseTaken = num("poiseTaken");
  const staggerMult = num("staggerMult");
  const spMax = num("spMax");
  const spRate = num("spRate");
  const spGrid = 30 / gcd(spRate, 30);
  const spPause = one("spPause");
  const spEnergy = num("spEnergy");
  const burstBase = num("burstBase");
  const liftBase = num("liftBase");
  const [code, consts, frames, scales, ends, combos, apps, hitBuffs, burstDelay, statusFrames] = [I("code"), F("consts"), I("frames"), F("scales"), I("ends"), I("combos"), I("apps"), I("hitBuffs"), I("burstDelay"), I("statusFrames")];
  const [skOp, skBit, skKind, skSpec, skPriority, skDuration, skExclusive, skMark, skSp, skEnergy, skCooldown, skCdStart, skBeside, skChainStep, skKeepsChain, skAvailable, skFollowUpOnly, skRing] = [I("skOp"), I("skBit"), I("skKind"), I("skSpec"), I("skPriority"), I("skDuration"), I("skExclusive"), I("skMark"), F("skSp"), F("skEnergy"), I("skCooldown"), I("skCdStart"), I("skBeside"), I("skChainStep"), I("skKeepsChain"), I("skAvailable"), I("skFollowUpOnly"), I("skRing")];
  const [skWindow, skNeedsWindow, skOwnWindow, skHits0, skHits1, skGain, skGainNatural, skGainSource, skEnergy0, skEnergy1, skJumps0, skJumps1, skEnds0, skEnds1, skPaths, skWindows0, skWindows1, skChain0, skChain1, skChannels0, skChannels1] = [I("skWindow"), I("skNeedsWindow"), I("skOwnWindow"), I("skHits0"), I("skHits1"), F("skGain"), I("skGainNatural"), I("skGainSource"), I("skEnergy0"), I("skEnergy1"), I("skJumps0"), I("skJumps1"), I("skEnds0"), I("skEnds1"), I("skPaths"), I("skWindows0"), I("skWindows1"), I("skChain0"), I("skChain1"), I("skChannels0"), I("skChannels1")];
  const [teFrame, teRatio, teDetached, jmAt, jmTo, jmIf, pathSlow0, pathSlow1, slowFrom, slowScale, slowLen, wnFrom, wnTo, wnSkills, chSkill, chFrom, chUntil, chEnd, cnFrom, cnTo, cnFinisher] = [I("teFrame"), F("teRatio"), I("teDetached"), I("jmAt"), I("jmTo"), I("jmIf"), I("pathSlow0"), I("pathSlow1"), I("slowFrom"), I("slowScale"), I("slowLen"), I("wnFrom"), I("wnTo"), I("wnSkills"), I("chSkill"), I("chFrom"), I("chUntil"), I("chEnd"), I("cnFrom"), I("cnTo"), I("cnFinisher")];
  const [hitExtraIf, hitExtra, hitValue, hitFixed, hitFlags, hitKind, hitClass, hitLaunch, hitScale, hitFrames0, hitFrames1, hitApps0, hitApps1, hitBuffs0, hitBuffs1, hitEnergy, hitPoise, hitSp, hitSpNatural, hitSpSource] = [I("hitExtraIf"), F("hitExtra"), I("hitValue"), I("hitFixed"), I("hitFlags"), I("hitKind"), I("hitClass"), I("hitLaunch"), F("hitScale"), I("hitFrames0"), I("hitFrames1"), I("hitApps0"), I("hitApps1"), I("hitBuffs0"), I("hitBuffs1"), I("hitEnergy"), I("hitPoise"), I("hitSp"), I("hitSpNatural"), I("hitSpSource")];
  const [trOwner, trIf, trDelay, trLaunch, trFlags, trActs0, trActs1, acKind, acIf, acA, acB, acC, acValue] = [I("trOwner"), I("trIf"), I("trDelay"), I("trLaunch"), I("trFlags"), I("trActs0"), I("trActs1"), I("acKind"), I("acIf"), I("acA"), I("acB"), I("acC"), I("acValue")];
  const [bfOwner, bfEnemy, bfSelf, bfReach, bfDuration, bfLayers, bfInstances, bfPriority, bfGroup, bfShared, bfConsumed, bfEvery, bfTickNow, bfNoLastTick, bfFreeRuns, bfWithCast, bfLink, bfRecords, bfSnapshot, bfValue, bfWindows, groupSize] = [I("bfOwner"), I("bfEnemy"), I("bfSelf"), I("bfReach"), I("bfDuration"), I("bfLayers"), I("bfInstances"), F("bfPriority"), I("bfGroup"), I("bfShared"), I("bfConsumed"), I("bfEvery"), I("bfTickNow"), I("bfNoLastTick"), I("bfFreeRuns"), I("bfWithCast"), I("bfLink"), F("bfRecords"), I("bfSnapshot"), I("bfValue"), I("bfWindows"), I("groupSize")];
  const [bc0, bcZone, bcValue, bcSlot, clOp, clBase, clDefense, clResist] = [I("bc0"), I("bcZone"), F("bcValue"), I("bcSlot"), I("clOp"), F("clBase"), F("clDefense"), F("clResist")];
  const [opMaxEnergy, opStartEnergy, opEfficiency, opPoise, opAtkBase, opAtkPercent, opAtkFlat, opAtkBonus, opRank, opTeamStart, opTeamOpening, opSkills0, opSkills1, opChainHead, opBurst, opReaction, opTick, opLift, opShatter, opLevelArts, opLevelPhysical] = [F("opMaxEnergy"), F("opStartEnergy"), F("opEfficiency"), F("opPoise"), F("opAtkBase"), F("opAtkPercent"), F("opAtkFlat"), F("opAtkBonus"), I("opRank"), I("opTeamStart"), I("opTeamOpening"), I("opSkills0"), I("opSkills1"), I("opChainHead"), I("opBurst"), I("opReaction"), I("opTick"), I("opLift"), I("opShatter"), F("opLevelArts"), F("opLevelPhysical")];
  const [reactionBase, tickBase, shatterBase, poiseNodes, linkBattle, linkUltimate] = [F("reactionBase"), F("tickBase"), F("shatterBase"), F("poiseNodes"), F("linkBattle"), F("linkUltimate")];
  const [list0, listeners, listFlags, listBase] = [I("list0"), I("listeners"), I("listFlags"), I("listBase")];
  const [L_HIT, L_CAST, L_APPLIED, L_ENDED, L_TICK, L_SP, L_INFLICTED, L_BURST, L_BURST_APPLIED, L_REACTION, L_CONSUMED, L_VULNERABLE, L_PHYSICAL, L_CONTROL, L_SHATTER, L_COMBUSTION, L_NODE, L_STAGGERED, L_ATTACKED, L_CHARGE] = [...listBase] as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];

  let [attacks, charges] = [I("attacks"), I("charges")];

  // The state: one block, floats first.
  const buffer = new ArrayBuffer(1 << 17);
  let at = 0;
  const floats = (n: number): Float64Array => {
    const v = new Float64Array(buffer, at, n);
    at += 8 * n;
    return v;
  };
  const ints = (n: number): Int32Array => {
    const v = new Int32Array(buffer, at, n);
    at += 4 * n;
    return v;
  };
  const S = floats(N_NUMS);
  const energy = floats(nOps);
  const qKey = floats(Q_CAP);
  const qV = floats(Q_CAP);
  const bVal = floats(B_CAP);
  const bRec = floats(B_CAP);
  const bSnap = floats(B_CAP);
  const rsSnap = floats(4);
  const N = ints(N_INTS);
  const [qF, qKind, qClock, qOp, qCast, qA, qB, qC, qD, qFlag, qLaunch] = [ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP), ints(Q_CAP)];
  const [bo, bDef, bApp, bEnd, bCast, bTick, bWith, bSkip] = [ints(B_CAP), ints(B_CAP), ints(B_CAP), ints(B_CAP), ints(B_CAP), ints(B_CAP), ints(B_CAP), ints(B_CAP)];
  const [sStart, sScale, sLen, sExempt, sFlag] = [ints(S_CAP), ints(S_CAP), ints(S_CAP), ints(S_CAP), ints(S_CAP)];
  const dfCount = ints(nBuffs); // live instances of a buff not held by a cast
  const ready = ints(nSkills);
  const [wFrom, wUntil, wCount, wPressed, wBuff] = [ints(nWindows), ints(nWindows), ints(nWindows), ints(nWindows), ints(nWindows)];
  const [acSkill, acFrame, acCast, acAuto, acSkips, lastCast] = [ints(nOps), ints(nOps), ints(nOps), ints(nOps), ints(nOps), ints(nOps)];
  const [skFrom, skTo, skAt, skLen] = [ints(nOps * 4), ints(nOps * 4), ints(nOps * 4), ints(nOps * 4)];
  const [cnN, cnSkill, cnA, cnB, cnE] = [ints(nOps), ints(nOps * 2), ints(nOps * 2), ints(nOps * 2), ints(nOps * 2)];
  const [rsLevel, rsApp, rsEnd, rsOp, rsTick] = [ints(4), ints(4), ints(4), ints(4), ints(4)];
  const [phEnd, phOp] = [ints(4), ints(4)];
  const [ctApp, ctEnd] = [ints(nControls + 1), ints(nControls + 1)];
  const castHits = ints(256); // the cast's own hits still to land, by cast index modulo 256
  const bytes = at;
  const block = new Uint8Array(buffer, 0, bytes);

  // Beside the state: the landings and casts so far (a branch keeps its count), and what is worked out from the state.
  const log = { frame: new Int32Array(LOG_CAP), hit: new Int32Array(LOG_CAP), op: new Int32Array(LOG_CAP), cast: new Int32Array(LOG_CAP), crit: new Uint8Array(LOG_CAP), exact: new Float64Array(LOG_CAP), chance: new Float64Array(LOG_CAP), low: new Float64Array(LOG_CAP) };
  const castLog = { frame: new Int32Array(CAST_CAP), skill: new Int32Array(CAST_CAP) };
  const version = new Int32Array(nOps).fill(1);
  const ccVersion = new Int32Array(nClasses);
  const ccUntil = new Int32Array(nClasses);
  const cc = new Float64Array(nClasses * NZ);
  const ccFactor = new Float64Array(nClasses);
  const groupBest = new Int32Array(Math.max(1, nGroups));
  const captured = new Float64Array(NZ);
  const worked = new Float64Array(NZ);

  // Events of the step being run: a stack of regions, each a queue (actions.ts runTriggers).
  const E_CAP = 4096;
  const [eList, eType, eOp, eCount, eCast, eA, eB] = [new Int32Array(E_CAP), new Int32Array(E_CAP), new Int32Array(E_CAP), new Int32Array(E_CAP), new Int32Array(E_CAP), new Int32Array(E_CAP), new Int32Array(E_CAP)];
  const eV = new Float64Array(E_CAP);
  let eTail = 0;

  // What a condition or value reads of its event.
  let rFrame = 0;
  let rCount = 1;
  let rConsumed = 0;
  let rRecorded = 0;
  let rRemaining = 0;

  let hears: GeneratedCode["hears"] | null = null;
  let conds: GeneratedCode["conds"] | null = null;

  // ------------------------------------------------------------------ conditions and values

  function buffLive(def: number, frame: number): boolean {
    if (dfCount[def] === 0) return false;
    for (let p = 0; p < N[BN]!; p++) {
      const s = bo[p]!;
      if (bDef[s] === def && bCast[s] === -1 && bEnd[s]! > frame) return true;
    }
    return false;
  }
  function buffLayers(def: number, frame: number): number {
    if (dfCount[def] === 0) return 0;
    let n = 0;
    for (let p = 0; p < N[BN]!; p++) {
      const s = bo[p]!;
      if (bDef[s] === def && bCast[s] === -1 && bEnd[s]! > frame) n++;
    }
    return n;
  }
  function cond(c: number): boolean {
    if (conds !== null) return conds[c]!(rFrame, rConsumed);
    switch (code[c]!) {
      case M.C_TRUE:
        return true;
      case M.C_FALSE:
        return false;
      case M.C_ALL: {
        for (let i = 0, n = code[c + 1]!; i < n; i++) if (!cond(code[c + 2 + i]!)) return false;
        return true;
      }
      case M.C_ANY: {
        for (let i = 0, n = code[c + 1]!; i < n; i++) if (cond(code[c + 2 + i]!)) return true;
        return false;
      }
      case M.C_NOT:
        return !cond(code[c + 1]!);
      case M.C_BUFF:
        return buffLive(code[c + 1]!, rFrame);
      case M.C_LAYERS: {
        const n = buffLayers(code[c + 1]!, rFrame);
        return n >= code[c + 2]! && n < code[c + 3]!;
      }
      case M.C_ENEMY_BUFF: {
        for (let i = 0, n = code[c + 1]!; i < n; i++) if (buffLive(code[c + 2 + i]!, rFrame)) return true;
        return false;
      }
      case M.C_STATUS:
        return rsLevel[code[c + 1]!]! > 0 && rsEnd[code[c + 1]!]! > rFrame;
      case M.C_PHYSICAL:
        return phEnd[code[c + 1]!]! > rFrame;
      case M.C_VULN:
        return (N[VU_END]! > rFrame ? N[VU_STACKS]! : 0) >= code[c + 1]!;
      case M.C_INFLICTION:
        return N[IN_ELEMENT] === code[c + 1] && N[IN_END]! > rFrame && N[IN_STACKS]! >= code[c + 2]!;
      case M.C_CONSUMED:
        return rConsumed >= code[c + 1]!;
      case M.C_CONTROLLED:
        return N[CONTROLLED] === code[c + 1];
      case M.C_STAGGERED:
        return N[STAGGER_UNTIL]! > rFrame;
      default:
        return fail(`condition op ${code[c]}`);
    }
  }
  function value(c: number): number {
    switch (code[c]!) {
      case M.V_CONST:
        return consts[code[c + 1]!]!;
      case M.V_COUNT:
        return rCount;
      case M.V_CONSUMED:
        return rConsumed;
      case M.V_RECORDED:
        return rRecorded;
      case M.V_REMAINING:
        return rRemaining;
      case M.V_SUM: {
        let s = 0;
        for (let i = 0, n = code[c + 1]!; i < n; i++) s += value(code[c + 2 + i]!);
        return s;
      }
      case M.V_PRODUCT: {
        let s = 1;
        for (let i = 0, n = code[c + 1]!; i < n; i++) s *= value(code[c + 2 + i]!);
        return s;
      }
      case M.V_MIN: {
        let s = Infinity;
        for (let i = 0, n = code[c + 1]!; i < n; i++) s = Math.min(s, value(code[c + 2 + i]!));
        return s;
      }
      case M.V_MAX: {
        let s = -Infinity;
        for (let i = 0, n = code[c + 1]!; i < n; i++) s = Math.max(s, value(code[c + 2 + i]!));
        return s;
      }
      case M.V_IF:
        return cond(code[c + 1]!) ? value(code[c + 2]!) : value(code[c + 3]!);
      case M.V_VULN:
        return N[VU_END]! > rFrame ? N[VU_STACKS]! : 0;
      case M.V_INFLICTION:
        return N[IN_ELEMENT] === code[c + 1] && N[IN_END]! > rFrame ? N[IN_STACKS]! : 0;
      case M.V_LAYERS:
        return buffLayers(code[c + 1]!, rFrame);
      default:
        return fail(`value op ${code[c]}`);
    }
  }

  // ------------------------------------------------------------------ the schedule (schedule.ts)

  function push(kind: number, frame: number, clock: number, op: number, cast: number, a: number, b: number, flag: number, launch: number, v: number): number {
    const i = N[QN]!;
    if (i >= Q_CAP) fail("the schedule is full");
    N[QN] = i + 1;
    const seq = N[SEQ]!;
    N[SEQ] = seq + 1;
    qF[i] = frame;
    qKey[i] = frame * FRAME + kind * 268435456 + (kind === Q_HIT || kind === Q_AUTO ? opRank[op]! * 67108864 : 0) + seq;
    qKind[i] = kind;
    qClock[i] = clock;
    qOp[i] = op;
    qCast[i] = cast;
    qA[i] = a;
    qB[i] = b;
    qC[i] = -1;
    qD[i] = -1;
    qFlag[i] = flag;
    qLaunch[i] = launch;
    qV[i] = v;
    if (kind === Q_HIT) {
      if ((flag & QF_TRIGGER) === 0) {
        castHits[cast & 255]!++;
        if (hitFlags[a]! & M.H_CONSUMER) N[CONSUMERS]!++;
      }
    }
    return i;
  }
  function drop(i: number): void {
    if (qKind[i] === Q_HIT && (qFlag[i]! & QF_TRIGGER) === 0) {
      castHits[qCast[i]! & 255]!--;
      if (hitFlags[qA[i]!]! & M.H_CONSUMER) N[CONSUMERS]!--;
    }
    const last = --N[QN]!;
    if (i === last) return;
    qF[i] = qF[last]!;
    qKey[i] = qKey[last]!;
    qKind[i] = qKind[last]!;
    qClock[i] = qClock[last]!;
    qOp[i] = qOp[last]!;
    qCast[i] = qCast[last]!;
    qA[i] = qA[last]!;
    qB[i] = qB[last]!;
    qC[i] = qC[last]!;
    qD[i] = qD[last]!;
    qFlag[i] = qFlag[last]!;
    qLaunch[i] = qLaunch[last]!;
    qV[i] = qV[last]!;
  }
  /** The next item, a hit's operator with a consuming hit at that frame before the others (consumerOperators). */
  function nextItem(): number {
    let best = -1;
    let key = Infinity;
    const n = N[QN]!;
    for (let i = 0; i < n; i++) {
      const k = qKey[i]!;
      if (k < key) {
        key = k;
        best = i;
      }
    }
    if (best < 0 || N[CONSUMERS] === 0 || qKind[best] !== Q_HIT) return best;
    const f = qF[best]!;
    let first = 0;
    for (let i = 0; i < n; i++) if (qF[i] === f && qKind[i] === Q_HIT && (qFlag[i]! & QF_TRIGGER) === 0 && hitFlags[qA[i]!]! & M.H_CONSUMER) first |= 1 << qOp[i]!;
    if (first === 0 || first & (1 << qOp[best]!)) return best;
    key = Infinity;
    for (let i = 0; i < n; i++) if (qF[i] === f && qKind[i] === Q_HIT && first & (1 << qOp[i]!) && qKey[i]! < key) (key = qKey[i]!), (best = i);
    return best;
  }
  function moveItem(i: number, n: number): void {
    qF[i]! += n;
    qKey[i]! += n * FRAME;
  }
  /** shiftClock for one clock; `also` a second (the world's shift takes the enemy's along). */
  function shiftItems(clock: number, also: number, start: number, n: number, bursts = true): void {
    for (let i = 0, end = N[QN]!; i < end; i++) {
      if (qF[i]! <= start || (qClock[i] !== clock && qClock[i] !== also) || (!bursts && qKind[i] === Q_BURST)) continue;
      moveItem(i, n);
      if (qLaunch[i]! > start) qLaunch[i]! += n;
    }
  }
  /** What decides whether an item is its cast's: its launch, else its frame, nothing when detached from the start (castBound). */
  function bound(i: number): number {
    return qLaunch[i]! >= 0 ? qLaunch[i]! : qFlag[i]! & QF_DETACHED ? -INF : qF[i]!;
  }
  /** Casts are numbered across the team, so an item's cast says whose it is. */
  function cancelCast(cast: number, frame: number): void {
    for (let i = N[QN]! - 1; i >= 0; i--) if (qCast[i] === cast && (qKind[i] === Q_JUMP || (qF[i]! > frame && bound(i) > frame))) drop(i);
  }
  /** jumpCast: `held`, the frames a hold that started on the jump's own frame has moved the cast's later items. */
  function jumpItems(cast: number, at2: number, length: number, held: number): void {
    for (let i = N[QN]! - 1; i >= 0; i--) {
      if (qCast[i] !== cast) continue;
      const b = bound(i);
      if (b <= at2) continue;
      if (b < at2 + length + held) {
        drop(i);
        continue;
      }
      moveItem(i, -length);
      if (qLaunch[i]! >= 0) qLaunch[i]! -= length;
    }
  }

  // ------------------------------------------------------------------ buffs (buffs.ts, actions.ts addBuff)

  function touch(def: number): void {
    const reach = bfReach[def]!;
    for (let op = 0; op < nOps; op++) if (reach & (1 << op)) version[op]!++;
  }
  function takeSlot(p: number): void {
    const n = --N[BN]!;
    const s = bo[p]!;
    for (let i = p; i < n; i++) bo[i] = bo[i + 1]!;
    bo[n] = s;
  }
  /** Remove the instance at place p. */
  function removeBuff(p: number, quiet = false): void {
    const s = bo[p]!;
    const def = bDef[s]!;
    if (bCast[s] === -1) dfCount[def]!--;
    else if (bEnd[s] === INF) N[UNSETTLED]!--;
    if (bfRecords[def]! !== 0) N[RECORDING]!--;
    N[DUE_KNOWN] = 0;
    takeSlot(p);
    if (!quiet) touch(def);
  }
  function tickDue(s: number): boolean {
    return bTick[s] !== INF && (bfNoLastTick[bDef[s]!]! ? bTick[s]! < bEnd[s]! : bTick[s]! <= bEnd[s]!);
  }
  function dueScan(): void {
    let end = INF;
    let tick = INF;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bTick[s] !== INF && tickDue(s)) {
        if (bTick[s]! < tick) tick = bTick[s]!;
      } else if (bEnd[s]! < end) end = bEnd[s]!;
    }
    N[NEXT_EXPIRY] = end;
    N[NEXT_TICK] = tick;
    N[DUE_KNOWN] = 1;
  }
  function putBuff(def: number, applied: number, end: number, cast: number): number {
    const n = N[BN]!;
    if (n >= B_CAP) fail("the buffs are full");
    N[BN] = n + 1;
    const s = bo[n]!;
    bDef[s] = def;
    bApp[s] = applied;
    bEnd[s] = end;
    bCast[s] = cast;
    bTick[s] = INF;
    bWith[s] = -1;
    bSkip[s] = 0;
    bVal[s] = 0;
    bRec[s] = 0;
    bSnap[s] = 0;
    if (cast === -1) dfCount[def]!++;
    else if (end === INF) N[UNSETTLED]!++;
    if (bfRecords[def]! !== 0) N[RECORDING]!++;
    if (N[DUE_KNOWN] === 1 && end < N[NEXT_EXPIRY]!) N[NEXT_EXPIRY] = end;
    return s;
  }
  /** Apply a buff with its event's registers set; whether it applied. */
  function addBuff(def: number, frame: number): boolean {
    const duration = bfDuration[def]!;
    if (duration === 0) return false;
    const owner = bfOwner[def]!;
    let end = duration === INF ? INF : frame + duration;
    let withCast = -1;
    const every = bfEvery[def]!;
    let tick = every === 0 ? INF : frame + (bfTickNow[def]! ? 0 : every);
    if (bfWithCast[def]!) {
      if (acSkill[owner] === -1 || lastCast[owner]! < 0) return false;
      const over = actionFrame(owner, skDuration[acSkill[owner]!]!);
      if (over <= frame) return false;
      end = Math.min(end, over);
      withCast = lastCast[owner]!;
    } else if (N[STOP_END]! > frame) {
      const held = heldFromNow(frame, bfSelf[def]! ? owner : NO_ONE);
      if (held > 0) {
        if (end !== INF) end += held;
        if (tick !== INF && tick > frame) tick += held;
      }
    }
    const snapshot = bfSnapshot[def]! >= 0 ? sums(bfSnapshot[def]!, frame)[bfSnapshot[def]! * NZ + M.Z_ATK]! : 0;
    const v = bfValue[def]! >= 0 && def < linkDef ? value(bfValue[def]!) : 0;
    // withBuff: what the new instance replaces.
    const layers = bfLayers[def]!;
    const instances = bfInstances[def]!;
    let gone = 0;
    let goneEnd = INF;
    let over = instances >= 0 ? (instances === 0 ? 0 : dfCount[def]! + 1 - instances) : layers > 0 ? dfCount[def]! - layers + 1 : dfCount[def]!;
    for (let p = 0; over > 0 && p < N[BN]!; ) {
      const s = bo[p]!;
      if (bDef[s] !== def || bCast[s] !== -1) {
        p++;
        continue;
      }
      goneEnd = Math.min(goneEnd, bEnd[s]!);
      removeBuff(p, true);
      gone++;
      over--;
    }
    if (bfShared[def]!) {
      for (let p = 0; p < N[BN]!; p++) {
        const s = bo[p]!;
        if (bDef[s] === def && bCast[s] === -1) bEnd[s] = end;
      }
      N[DUE_KNOWN] = 0;
    }
    const s = putBuff(def, frame, end, -1);
    bWith[s] = withCast;
    bVal[s] = v;
    bSnap[s] = snapshot;
    if (tick !== INF) {
      bTick[s] = tick;
      N[DUE_KNOWN] = 0;
    }
    // One instance for another of the same worth, ending no sooner, changes no sum.
    const group = bfGroup[def]!;
    if (!(gone === 1 && bfValue[def] === -1 && end >= goneEnd && (group < 0 || groupSize[group] === 1))) touch(def);
    return true;
  }
  /** End a buff's live instances (the oldest `layers`, or all): how many frames it had left, and what it recorded. */
  let endedLeft = 0;
  let endedRecord = 0;
  function endBuff(def: number, frame: number, layers: number): boolean {
    if (dfCount[def] === 0) return false;
    let n = 0;
    endedLeft = 0;
    endedRecord = 0;
    for (let p = 0; p < N[BN]! && (layers === 0 || n < layers); ) {
      const s = bo[p]!;
      if (bDef[s] !== def || bCast[s] !== -1 || bEnd[s]! <= frame) {
        p++;
        continue;
      }
      noteEnd(s, frame);
      removeBuff(p);
      n++;
    }
    return n > 0;
  }
  function noteEnd(s: number, frame: number): void {
    if (bEnd[s] !== INF) endedLeft = Math.max(endedLeft, bEnd[s]! - frame + bSkip[s]!);
    endedRecord += bRec[s]!;
  }
  function emitEnded(def: number, consumed: number): void {
    const list = L_ENDED + def * 2 + consumed;
    if (list0[list] === list0[list + 1] && bfWindows[def] === 0) return;
    emit(list, M.E_BUFF_ENDED, bfOwner[def]!, 1, -1, def, endedLeft, endedRecord);
  }
  /** Buffs that go together end as one event per buff, in the order of each buff's first instance (buffEndedEvents). */
  function endMarked(consumed: number, frame: number): void {
    for (let i = 0; i < marked; i++) {
      const def = bDef[marks[i]!]!;
      let seen = false;
      for (let j = 0; j < i; j++) if (bDef[marks[j]!] === def) seen = true;
      if (seen) continue;
      endedLeft = 0;
      endedRecord = 0;
      for (let j = i; j < marked; j++) if (bDef[marks[j]!] === def) noteEnd(marks[j]!, frame);
      emitEnded(def, consumed);
    }
  }
  const marks = new Int32Array(B_CAP);
  let marked = 0;
  function dropMarked(): void {
    for (let i = 0; i < marked; i++) for (let p = 0; p < N[BN]!; p++) if (bo[p] === marks[i]) {
      removeBuff(p);
      break;
    }
  }
  /** A buff a cast holds ends the frame after its last hit has landed (casting.ts settleCastBuffs). */
  function settle(frame: number): void {
    if (N[UNSETTLED] === 0) return;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bCast[s] === -1 || bEnd[s] !== INF || castHits[bCast[s]! & 255]! > 0) continue;
      bEnd[s] = frame + 1;
      N[UNSETTLED]!--;
      N[DUE_KNOWN] = 0;
    }
  }

  // ------------------------------------------------------------------ damage (damage.ts computeDamage, situation.ts damageOptions)

  function addOf(out: Float64Array, o: number, s: number, c: number, sign: number): void {
    const row = bDef[s]! * nClasses + c;
    for (let k = bc0[row]!, end = bc0[row + 1]!; k < end; k++) {
      const v = bcSlot[k]! ? bVal[s]! : bcValue[k]!;
      const z = bcZone[k]!;
      if (z === M.Z_MULT) out[o + z]! *= 1 + v;
      else out[o + z]! += sign * v;
    }
  }
  /** A class's zone sums from the panel and the buffs no cast holds, kept until one changes; its place in `cc` is c × NZ. */
  function sums(c: number, frame: number): Float64Array {
    const op = clOp[c]!;
    if (ccVersion[c] === version[op] && frame < ccUntil[c]!) return cc;
    const o = c * NZ;
    for (let z = 0; z < NZ; z++) cc[o + z] = clBase[o + z]!;
    let until = INF;
    let grouped = false;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      const def = bDef[s]!;
      if (bCast[s] !== -1 || bfConsumed[def] !== 0 || bEnd[s]! <= frame || (bfReach[def]! & (1 << op)) === 0) continue;
      if (bEnd[s]! < until) until = bEnd[s]!;
      const g = bfGroup[def]!;
      if (g < 0) {
        const row = def * nClasses + c;
        if (bc0[row] !== bc0[row + 1]) addOf(cc, o, s, c, 1);
        continue;
      }
      if (!grouped) {
        groupBest.fill(-1);
        grouped = true;
      }
      const best = groupBest[g]!;
      if (best < 0 || bfPriority[def]! > bfPriority[bDef[best]!]! || (bfPriority[def] === bfPriority[bDef[best]!] && bApp[s]! >= bApp[best]!)) groupBest[g] = s;
    }
    if (grouped) for (let g = 0; g < nGroups; g++) if (groupBest[g]! >= 0) addOf(cc, o, groupBest[g]!, c, 1);
    ccVersion[c] = version[op]!;
    ccUntil[c] = until;
    ccFactor[c] = factor(cc, o, c);
    return cc;
  }
  function factor(z: Float64Array, o: number, c: number): number {
    const op = clOp[c]!;
    const atk = (opAtkBase[op]! * (1 + opAtkPercent[op]! + z[o + M.Z_ATK]!) + opAtkFlat[op]!) * opAtkBonus[op]!;
    return atk * (1 + z[o + M.Z_BONUS]!) * (1 + z[o + M.Z_AMP]!) * (1 + z[o + M.Z_SUS]!) * (1 + z[o + M.Z_TAKEN]!) * z[o + M.Z_MULT]! * clDefense[c]! * ((clResist[c]! + z[o + M.Z_IGNORE]!) / 100);
  }
  function staggeredAt(frame: number): boolean {
    return N[STAGGER_UNTIL]! > frame;
  }
  function draw(): number {
    // landing.ts nextRandom, the "crit" stream.
    const s = (N[RNG]! + 0x6d2b79f5) >>> 0;
    N[RNG] = s | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Record a landing; `rate`, `cd` its crit when it isn't rolled (roll < 0) and may crit. */
  function land(hit: number, op: number, cast: number, frame: number, plain: number, rate: number, cd: number, roll: number, fixed: boolean): boolean {
    let exact = plain;
    let crit = false;
    let chance = 0;
    if (cd !== 0 || roll >= 0) {
      const r = rate < 0 ? 0 : rate > 1 ? 1 : rate;
      if (roll >= 0) {
        crit = roll < r;
        if (crit) exact = plain * (1 + cd);
      } else {
        exact = plain * (1 + r * cd);
        if (r > 0 && r < 1) chance = r;
      }
    }
    const i = N[HITS]!;
    if (i >= LOG_CAP) fail("the landing log is full");
    N[HITS] = i + 1;
    log.frame[i] = frame;
    log.hit[i] = hit;
    log.op[i] = op;
    log.cast[i] = cast;
    log.crit[i] = crit ? 1 : 0;
    log.exact[i] = exact;
    log.chance[i] = chance;
    log.low[i] = chance > 0 ? plain : 0;
    S[TOTAL]! += exact;
    if (N[RECORDING]! > 0 && !fixed) {
      for (let p = 0, n = N[BN]!; p < n; p++) {
        const s = bo[p]!;
        const rate2 = bfRecords[bDef[s]!]!;
        if (rate2 !== 0 && bApp[s]! <= frame && frame < bEnd[s]!) bRec[s]! += rate2 * exact;
      }
    }
    return crit;
  }
  /** A status's own damage; `side` ≥ 0 a mask of zones taken from `captured`. The hit's log id is −1 − its class. */
  function landStatus(c: number, op: number, frame: number, base: number, level: number, side: number, atk: number, crits: boolean): void {
    sums(c, frame);
    const o = c * NZ;
    let f = ccFactor[c]!;
    let z: Float64Array = cc;
    let at2 = o;
    if (side !== 0) {
      for (let k = 0; k < NZ; k++) worked[k] = side & (1 << k) ? captured[k]! : cc[o + k]!;
      if (side & 1024) worked[M.Z_ATK] = atk;
      z = worked;
      at2 = 0;
      f = factor(worked, 0, c);
    }
    const plain = f * base * level * (1 + z[at2 + M.Z_AI]! / 100) * (staggeredAt(frame) ? staggerMult : 1);
    land(-1 - c, op, -1, frame, plain, z[at2 + M.Z_RATE]!, crits ? z[at2 + M.Z_CD]! : 0, -1, false);
  }

  // ------------------------------------------------------------------ SP, energy, Stagger (resources.ts)

  function spAt(frame: number): number {
    const from = Math.max(N[SP_FRAME]!, N[SP_PAUSED]!);
    const v = Math.min(spMax, S[SP_NOW]! + (Math.max(0, frame - from) * spRate) / 30);
    const k = Math.round(v * spGrid);
    return Math.abs(v * spGrid - k) < 1e-7 ? k / spGrid : v;
  }
  function gainSp(amount: number, frame: number, natural: number): void {
    if (amount <= 0) return;
    const before = spAt(frame);
    const after = Math.min(spMax, before + amount);
    S[SP_NOW] = after;
    S[SP_RETURNED] = Math.min(after, S[SP_RETURNED]! + (natural ? 0 : after - before));
    if (frame > N[SP_FRAME]!) N[SP_FRAME] = frame;
  }
  function gainEnergy(op: number, amount: number, plain = false): void {
    if (amount <= 0) return;
    energy[op] = Math.min(opMaxEnergy[op]!, energy[op]! + amount * (plain ? 1 : opEfficiency[op]!));
  }
  function spList(op: number, kind: number, natural: number, source: number): number {
    return L_SP + ((kind * 2 + natural) * nSources + source) * nOps + op;
  }
  /** Stagger dealt: its events in the current region; whether the bar broke. */
  function dealPoise(op: number, amount: number, frame: number): boolean {
    if (amount <= 0 || staggeredAt(frame)) return false;
    const before = N[STAGGER_UNTIL] !== -1 ? maxPoise : S[POISE]!;
    const poise = before - amount * opPoise[op]! * poiseTaken;
    for (let i = 0; i < poiseNodes.length; i++) if (before > poiseNodes[i]! && poise <= poiseNodes[i]!) emit(L_NODE + op, M.E_STAGGER_NODE, op, 1, -1, 0, 0, 0);
    N[FINISHER_USED] = 0;
    if (poise > 0) {
      S[POISE] = poise;
      N[STAGGER_UNTIL] = -1;
      return false;
    }
    S[POISE] = 0;
    N[STAGGER_UNTIL] = frame + staggerFrames;
    emit(L_STAGGERED + op, M.E_STAGGERED, op, 1, -1, 0, 0, 0);
    return true;
  }

  // ------------------------------------------------------------------ clocks (clock.ts)

  function later(f: number, start: number, n: number): number {
    return f > start && f !== INF ? f + n : f;
  }
  function stopScale(who: number, f: number): number {
    let m = 1;
    for (let i = 0; i < N[SN]!; i++) {
      const k = f - sStart[i]!;
      if (sExempt[i] === who || k < 0 || k >= sLen[i]!) continue;
      const v = scales[sScale[i]! + k]!;
      if (v < m) m = v;
    }
    return m;
  }
  function inOwn(who: number, f: number, flag: number): boolean {
    for (let i = 0; i < N[SN]!; i++) if (sFlag[i]! & flag && sExempt[i] === who && f >= sStart[i]! && f < sStart[i]! + sLen[i]!) return true;
    return false;
  }
  /** Frames a clock loses from now to the running stops; `spare` the operator whose own combo's slow-down doesn't count. */
  function heldFromNow(frame: number, spare: number): number {
    let last = frame;
    for (let i = 0; i < N[SN]!; i++) if ((sFlag[i]! & 1 || sExempt[i] !== spare) && sStart[i]! <= frame && sStart[i]! + sLen[i]! > last) last = sStart[i]! + sLen[i]!;
    if (last === frame) return 0;
    let held = 0;
    for (let f = frame; f < last; f++) {
      let m = 1;
      for (let i = 0; i < N[SN]!; i++) {
        const k = f - sStart[i]!;
        if ((sFlag[i]! & 1 || sExempt[i] !== spare) && k >= 0 && k < sLen[i]!) m = Math.min(m, scales[sScale[i]! + k]!);
      }
      held += 1 - m;
    }
    return Math.round(held);
  }
  /** When a delay on an operator's clock is over (operatorClockDue under burst-stops `all`: its own ultimate's stop holds it too). */
  function burstDue(op: number, frame: number, delay: number): number {
    let last = frame;
    for (let i = 0; i < N[SN]!; i++) if (sExempt[i] !== op || sFlag[i]! & 1) last = Math.max(last, sStart[i]! + sLen[i]!);
    if (last <= frame) return frame + delay;
    let f = frame;
    let run = 0;
    for (; run < delay && f < last; f++) {
      let rate = 1;
      for (let i = 0; i < N[SN]!; i++) {
        const k = f - sStart[i]!;
        if ((sExempt[i] !== op || sFlag[i]! & 1) && k >= 0 && k < sLen[i]!) rate = Math.min(rate, scales[sScale[i]! + k]!);
      }
      run += rate;
    }
    return f + Math.max(0, Math.round(delay - run));
  }
  function shiftBuffs(start: number, n: number, debuffs: boolean): void {
    for (let p = 0, end = N[BN]!; p < end; p++) {
      const s = bo[p]!;
      if (debuffs && (!bfEnemy[bDef[s]!]! || bfFreeRuns[bDef[s]!]!)) continue;
      bEnd[s] = later(bEnd[s]!, start, n);
      bTick[s] = later(bTick[s]!, start, n);
    }
    N[DUE_KNOWN] = 0;
  }
  function shiftEnemy(start: number, n: number, reactions: boolean): void {
    N[IN_END] = later(N[IN_END]!, start, n);
    N[VU_END] = later(N[VU_END]!, start, n);
    N[STAGGER_UNTIL] = later(N[STAGGER_UNTIL]!, start, n);
    N[FROZEN] = later(N[FROZEN]!, start, n);
    for (let k = 0; k < 4; k++) phEnd[k] = later(phEnd[k]!, start, n);
    for (let k = 0; k < nControls; k++) ctEnd[k] = later(ctEnd[k]!, start, n);
    if (!reactions) return;
    for (let k = 0; k < 4; k++) {
      if (rsLevel[k] === 0) continue;
      if (rsApp[k]! <= start && rsEnd[k]! > start) rsApp[k]! += n;
      rsEnd[k] = later(rsEnd[k]!, start, n);
      rsTick[k] = later(rsTick[k]!, start, n);
    }
  }
  function shiftWorld(start: number, n: number): void {
    if (n === 0) return;
    shiftEnemy(start, n, true);
    shiftBuffs(start, n, false);
    shiftItems(M.CLOCK_WORLD, M.CLOCK_ENEMY, start, n);
    for (let k = 0; k < nWindows; k++) if (wUntil[k] !== -1) wUntil[k] = later(wUntil[k]!, start, n);
  }
  function shiftOperator(op: number, start: number, n: number, bursts = true): void {
    if (n === 0) return;
    shiftItems(M.CLOCK_OP + op, -1, start, n, bursts);
    if (acSkill[op] !== -1) {
      acFrame[op]! += n;
      for (let k = op * 4, end = k + acSkips[op]!; k < end; k++) skAt[k]! += n;
    }
    for (let k = op * 2, end = k + cnN[op]!; k < end; k++) {
      cnA[k] = later(cnA[k]!, start, n);
      cnB[k] = later(cnB[k]!, start, n);
      cnE[k] = later(cnE[k]!, start, n);
    }
  }
  function putStop(start: number, scale: number, len: number, exempt: number, flag: number): void {
    const i = N[SN]!;
    if (i >= S_CAP) fail("the stops are full");
    N[SN] = i + 1;
    sStart[i] = start;
    sScale[i] = scale;
    sLen[i] = len;
    sExempt[i] = exempt;
    sFlag[i] = flag;
    if (start + len > N[STOP_END]!) N[STOP_END] = start + len;
  }
  const lostBy = new Int32Array(nOps + 1);
  const lostFrom = new Int32Array(nOps + 1);
  /** A cast's slow-downs from a frame (flag 1 an ultimate's stop, 2 a combo's), or the Stagger break's (caster BREAK). */
  function slowDown(caster: number, from: number, to: number, frame: number, flag: number): void {
    let n = 0;
    for (let i = 0; i < N[SN]!; i++) {
      if (sStart[i]! + sLen[i]! <= frame) continue;
      if (n !== i) {
        sStart[n] = sStart[i]!;
        sScale[n] = sScale[i]!;
        sLen[n] = sLen[i]!;
        sExempt[n] = sExempt[i]!;
        sFlag[n] = sFlag[i]!;
      }
      n++;
    }
    N[SN] = n;
    if (n === 0) N[STOP_END] = 0;
    for (let d = from; d < to; d++) {
      const start = frame + (caster === BREAK ? 0 : slowFrom[d]!);
      const scale = caster === BREAK ? breakScale : slowScale[d]!;
      const len = caster === BREAK ? breakHoldFrames : slowLen[d]!;
      for (let who = -1; who < nOps; who++) {
        const w = who < 0 ? NO_ONE : who;
        lostBy[who + 1] = 0;
        lostFrom[who + 1] = start;
        if (who >= 0 && (who === caster || (flag & 2 && inOwn(who, start, 2)))) continue;
        let sum = 0;
        let first = -1;
        for (let k = 0; k < len; k++) {
          const held = N[SN] === 0 ? 1 - scales[scale + k]! : who >= 0 && inOwn(who, start + k, 1) ? 0 : Math.max(0, stopScale(w, start + k) - scales[scale + k]!);
          if (held > 0 && first < 0) first = start + k;
          sum += held;
        }
        lostBy[who + 1] = Math.round(sum);
        if (first >= 0) lostFrom[who + 1] = first;
      }
      const world = lostBy[0]!;
      shiftWorld(start, world);
      putStop(start, scale, len, caster, flag);
      for (let op = 0; op < nOps; op++) if (lostBy[op + 1]! > 0) shiftOperator(op, lostFrom[op + 1]!, lostBy[op + 1]!);
      if (flag & 1 && world !== 0) for (let i = 0; i < N[QN]!; i++) if (qKind[i] === Q_BURST && qOp[i] === caster && qF[i]! > start) moveItem(i, world);
    }
  }
  function breakHold(frame: number): void {
    let running = false;
    for (let i = 0; i < N[SN]!; i++) {
      const k = frame - sStart[i]!;
      if (k < 0 || k >= sLen[i]!) continue;
      if (sFlag[i]! & 1) return;
      if (scales[sScale[i]! + k]! < 1) running = true;
    }
    if (!running) return slowDown(BREAK, 0, 1, frame, 0);
    // addedHold: the running stops wait it out.
    const n = breakHoldFrames;
    for (let i = 0, end = N[SN]!; i < end; i++) {
      if (sStart[i]! >= frame) sStart[i]! += n;
      else if (frame < sStart[i]! + sLen[i]!) {
        const k = frame - sStart[i]!;
        putStop(frame + n, sScale[i]! + k, sLen[i]! - k, sExempt[i]!, sFlag[i]!);
        sLen[i] = k;
      }
      if (sStart[i]! + sLen[i]! > N[STOP_END]!) N[STOP_END] = sStart[i]! + sLen[i]!;
    }
    shiftWorld(frame, n);
    putStop(frame, breakScale, n, BREAK, 0);
    for (let op = 0; op < nOps; op++) shiftOperator(op, frame, n);
  }
  /** A control that stops the enemy's clock (freezeEnemy, holdEnemy): its reactions run on, the debuffs on it wait. */
  function freeze(control: number, frame: number, length: number): void {
    const end = frame + length;
    const was = N[FROZEN]!;
    const lost = Math.max(0, end - Math.max(frame, was));
    if (lost > 0) {
      const own = ctApp[control] === frame ? ctEnd[control]! : -1;
      shiftEnemy(frame, lost, false);
      if (own >= 0) ctEnd[control] = own;
      shiftItems(M.CLOCK_ENEMY, -1, frame, lost);
      shiftBuffs(frame, lost, true);
    }
    N[FROZEN] = Math.max(was, end);
  }

  // ------------------------------------------------------------------ the enemy's statuses (status.ts applyToEnemy)

  function expireEnemy(frame: number): void {
    if (N[IN_END]! <= frame) {
      N[IN_ELEMENT] = -1;
      N[IN_STACKS] = 0;
      N[IN_END] = -1;
    }
    if (N[VU_END]! <= frame) {
      N[VU_STACKS] = 0;
      N[VU_END] = -1;
    }
    for (let k = 0; k < 4; k++) {
      if (rsLevel[k]! > 0 && rsEnd[k]! <= frame) {
        rsLevel[k] = 0;
        rsTick[k] = INF;
      }
      if (phEnd[k]! <= frame) phEnd[k] = -1;
    }
  }
  function shatter(by: number): void {
    if (rsLevel[2] === 0) return;
    const level = rsLevel[2]!;
    rsLevel[2] = 0;
    emit(L_SHATTER + by, M.E_SHATTER, by, level, -1, level, 0, 0);
  }
  function addVulnerable(n: number, frame: number, op: number, shatters: boolean): void {
    const before = N[VU_STACKS]!;
    const stacks = Math.min(4, before + n);
    if (before === 0) N[VU_BY] = op;
    N[VU_STACKS] = stacks;
    N[VU_END] = Math.max(before === 0 ? 0 : N[VU_END]!, frame + 600);
    emit(L_VULNERABLE + (stacks * 5 + before) * nOps + op, M.E_VULNERABLE, op, stacks, -1, stacks, before, 0);
    if (shatters) shatter(N[VU_BY]!);
  }
  /** One application at p in `apps`; the infliction stacks it consumed. Its events go to the current region. */
  function applyToEnemy(p: number, frame: number, op: number, kind: number): number {
    const a = apps[p + 2]!;
    const b = apps[p + 3]!;
    switch (apps[p]!) {
      case M.P_INFLICTION: {
        const cur = N[IN_ELEMENT]!;
        if (cur === -1 || cur === a) {
          const n = Math.min(4, (cur === -1 ? 0 : N[IN_STACKS]!) + b);
          N[IN_ELEMENT] = a;
          N[IN_STACKS] = n;
          N[IN_END] = frame + 600;
          emit(L_INFLICTED + (a * 5 + n) * nOps + op, M.E_INFLICTED, op, n, -1, a, n, 0);
          if (cur === a) {
            emit(L_BURST_APPLIED + a * nOps + op, M.E_BURST_APPLIED, op, 1, -1, a, 0, 0);
            push(Q_BURST, burstDue(op, frame, burstDelay[a]!), M.CLOCK_OP + op, op, -1, a, kind, 0, -1, 0);
          }
          return 0;
        }
        const level = Math.min(4, N[IN_STACKS]!);
        const st = a - 1; // fire, pulse, cryst, natural → combustion, electrification, solidification, corrosion
        N[IN_ELEMENT] = -1;
        N[IN_STACKS] = 0;
        N[IN_END] = -1;
        const held = N[STOP_END]! > frame ? heldFromNow(frame, NO_ONE) : 0;
        rsLevel[st] = level;
        rsApp[st] = frame;
        rsEnd[st] = frame + statusFrames[st * 4 + level - 1]! + held;
        rsOp[st] = op;
        rsTick[st] = st === 0 ? frame + 30 + held : INF;
        emit(L_REACTION + (st * 7 + cur + 1) * nOps + op, M.E_REACTION, op, level, -1, st, a, 0);
        return 0;
      }
      case M.P_CONTROL:
        ctApp[a] = frame;
        ctEnd[a] = frame + b;
        emit(L_CONTROL + a * nOps + op, M.E_CONTROL, op, 1, -1, a, apps[p + 4]! ? b : 0, 0);
        return 0;
      case M.P_VULNERABLE:
        addVulnerable(a, frame, op, true);
        return 0;
      case M.P_PHYSICAL: {
        const n = N[VU_STACKS]!;
        if (n === 0 && !b) {
          addVulnerable(1, frame, op, true);
          return 0;
        }
        const by = n > 0 ? N[VU_BY]! : op;
        addVulnerable(1, frame, op, false);
        phEnd[a] = frame + 90;
        phOp[a] = op;
        emit(L_PHYSICAL + (a * 2 + b) * nOps + op, M.E_PHYSICAL, op, 1, -1, a, b, 0);
        shatter(by);
        return 0;
      }
      case M.P_CONSUME: {
        const cur = N[IN_ELEMENT]!;
        if (cur === -1 || (a & (1 << cur)) === 0) return 0;
        const n = N[IN_STACKS]!;
        N[IN_ELEMENT] = -1;
        N[IN_STACKS] = 0;
        N[IN_END] = -1;
        emit(L_CONSUMED + cur * nOps + op, M.E_CONSUMED, op, n, -1, cur, n, 0);
        return n;
      }
      default:
        return fail(`application ${apps[p]}`);
    }
  }

  // ------------------------------------------------------------------ events and triggers (actions.ts)

  function emit(list: number, type: number, op: number, count: number, cast: number, a: number, b: number, v: number): void {
    const e = eTail++;
    if (e >= E_CAP) fail("a trigger loop in the kits?");
    eList[e] = list;
    eType[e] = type;
    eOp[e] = op;
    eCount[e] = count;
    eCast[e] = cast;
    eA[e] = a;
    eB[e] = b;
    eV[e] = v;
  }
  /** emit, but only when a trigger listens. */
  function tell(list: number, type: number, op: number, count: number, a: number, b: number, v: number): void {
    if (list0[list] !== list0[list + 1]) emit(list, type, op, count, -1, a, b, v);
  }
  function takes(flags: number, filter: number): boolean {
    switch (filter) {
      case F_ALL:
        return true;
      case F_AFTER:
        return (flags & M.T_BEFORE) === 0;
      case F_BEFORE:
        return (flags & M.T_BEFORE) !== 0;
      case F_BEFORE_INFLICTION:
        return (flags & (M.T_BEFORE | M.T_INFLICTION)) === (M.T_BEFORE | M.T_INFLICTION);
      default:
        return (flags & (M.T_BEFORE | M.T_INFLICTION)) === M.T_BEFORE;
    }
  }
  function regs(e: number, frame: number): void {
    rFrame = frame;
    rCount = eCount[e]!;
    rConsumed = 0;
    if (eType[e] === M.E_BUFF_ENDED) {
      rRemaining = eB[e]! / 30;
      rRecorded = eV[e]!;
    }
  }
  /** Every trigger one event's list holds, in team then kit order: their conditions on the state at the event, first. */
  function hear(e: number, filter: number, origin: number, originKind: number, frame: number, react: boolean): void {
    if (react) {
      if (eType[e] === M.E_CONTROL && eB[e]! > 0) freeze(eA[e]!, frame, eB[e]!);
      else if (eType[e] === M.E_BUFF_ENDED && bfWindows[eA[e]!] !== 0) for (let k = 0; k < nWindows; k++) if (wUntil[k] !== -1 && wBuff[k] === eA[e]) wUntil[k] = -1;
    }
    const list = eList[e]!;
    if (hears !== null) {
      const own = hears[list];
      if (own) return own(e, filter, origin, originKind, frame);
    }
    const from = list0[list]!;
    const to = list0[list + 1]!;
    if (from === to || (filter === F_AFTER ? (listFlags[list]! & 2) === 0 : filter !== F_ALL && (listFlags[list]! & 1) === 0)) return;
    let on = 0;
    let set = false;
    for (let k = from; k < to; k++) {
      const t = listeners[k]!;
      if (!takes(trFlags[t]!, filter) || (trFlags[t]! & M.T_BY_CONTROLLED && eOp[e] !== N[CONTROLLED])) continue;
      if (trIf[t]! >= 0) {
        if (!set) {
          regs(e, frame);
          set = true;
        }
        if (!cond(trIf[t]!)) continue;
      }
      on |= 1 << (k - from);
    }
    for (let k = from; on !== 0; k++, on >>>= 1) {
      if ((on & 1) === 0) continue;
      const t = listeners[k]!;
      if (trDelay[t]! < 0) {
        act(t, e, origin, originKind, frame);
        continue;
      }
      // A delayed trigger runs on its cast's operator's clock, and goes with the cast unless detached (a launched one from its launch).
      const f = trFlags[t]!;
      const bind = eType[e] === M.E_CAST && ((f & M.T_DETACHED) === 0 || trLaunch[t]! >= 0);
      push(f & M.T_AFTER_HITS ? Q_AFTER : Q_ACTION, frame + trDelay[t]!, M.CLOCK_OP + (bind ? eOp[e]! : trOwner[t]!), trOwner[t]!, bind ? eCast[e]! : -1, t, eCount[e]!, (f & M.T_DETACHED && bind ? QF_DETACHED : 0) | (f & M.T_AWAITED ? QF_AWAITED : 0), f & M.T_DETACHED && bind ? frame + trLaunch[t]! : -1, origin * 8 + originKind);
      qC[N[QN]! - 1] = eOp[e]!;
    }
  }
  /** Run a region's events through the triggers a filter takes, then every event those set off. */
  function run(base: number, n: number, which: number, filter: number, origin: number, originKind: number, frame: number, react: boolean): void {
    const start = eTail;
    for (let e = base; e < base + n; e++) {
      if (which !== W_ALL) {
        const shatters = eType[e] === M.E_SHATTER;
        const physical = eType[e] === M.E_PHYSICAL;
        if (which === W_SHATTER ? !shatters : which === W_NOT_SHATTER ? shatters : which === W_PHYSICAL ? !physical : physical) continue;
      }
      hear(e, filter, origin, originKind, frame, react);
    }
    for (let e = start; e < eTail; e++) hear(e, F_ALL, origin, originKind, frame, true);
    eTail = start;
  }
  /** A trigger's actions on an event (runActions). */
  function act(t: number, e: number, origin: number, originKind: number, frame: number): void {
    const owner = trOwner[t]!;
    for (let a = trActs0[t]!, end = trActs1[t]!; a < end; a++) {
      regs(e, frame);
      if (acIf[a]! >= 0 && !cond(acIf[a]!)) continue;
      const x = acA[a]!;
      switch (acKind[a]!) {
        case M.A_BUFF:
          if (addBuff(x, frame)) tell(L_APPLIED + x, M.E_BUFF_APPLIED, owner, 1, x, 0, 0);
          break;
        case M.A_END_BUFF:
          if (endBuff(x, frame, acB[a]!)) emitEnded(x, 1);
          break;
        case M.A_EXTEND_BUFF: {
          const n = Math.round(value(acValue[a]!) * 30);
          for (let p = 0; p < N[BN]!; p++) {
            const s = bo[p]!;
            if (bDef[s] === x && bCast[s] === -1 && bEnd[s]! > frame && bEnd[s] !== INF) bEnd[s] = Math.max(frame + 1, bEnd[s]! + n);
          }
          N[DUE_KNOWN] = 0;
          touch(x);
          break;
        }
        case M.A_OPEN_COMBO:
          openCombo(a, e, owner, origin, originKind, frame);
          break;
        case M.A_COOLDOWN:
          setCooldown(a, x < 0 ? eOp[e]! : x, frame);
          break;
        case M.A_SP: {
          const amount = value(acValue[a]!);
          gainSp(amount, frame, x);
          if (amount > 0) tell(spList(owner, origin === owner ? originKind : M.K_NONE, x, acB[a]!), M.E_SP, owner, 1, 0, 0, 0);
          break;
        }
        case M.A_ENERGY:
          gainEnergy(owner, value(acValue[a]!) * (x & 2 ? opMaxEnergy[owner]! : 1), (x & 1) === 1);
          break;
        case M.A_JUDGE_JUMP:
          judgeJump(a, owner, frame);
          break;
        case M.A_HIT_STOP:
          // dilateClocks: a hit-stop on its operator's own clock, not on its bursts on their way.
          shiftOperator(owner, frame, x, false);
          break;
        case M.A_CONTROL:
          // Controls alone (features.ts): their events stay in the queue.
          for (let p = x; p < acB[a]!; p += 5) if (apps[p + 1]! < 0 || cond(apps[p + 1]!)) expireEnemy(frame), applyToEnemy(p, frame, owner, M.K_NONE);
          break;
        case M.A_HITS: {
          const now = acC[a]!;
          for (let h = x; h < acB[a]!; h++) {
            const fixed = hitFixed[h]! >= 0 ? value(hitFixed[h]!) : 0;
            const tick = eType[e] === M.E_BUFF_TICK;
            const snapshot = tick && hitFlags[h]! & M.H_ATK_SNAPSHOT;
            const v = snapshot ? eV[e]! : fixed;
            for (let k = hitFrames0[h]!; k < hitFrames1[h]!; k++) {
              if (now && frames[k] === 0) continue;
              const i = push(Q_HIT, frame + frames[k]!, M.CLOCK_OP + owner, owner, -1, h, 1, QF_TRIGGER | (snapshot ? QF_SNAPSHOT : 0), -1, v);
              if (tick && eB[e]! === 1) {
                qC[i] = eA[e]!;
                qD[i] = frame;
              }
            }
          }
          if (now) for (let h = x; h < acB[a]!; h++) for (let k = hitFrames0[h]!; k < hitFrames1[h]!; k++) if (frames[k] === 0) landHit(h, owner, -1, frame, 1, QF_TRIGGER, hitFixed[h]! >= 0 ? value(hitFixed[h]!) : 0, -1, -1);
          break;
        }
        default:
          fail(`action ${acKind[a]}`);
      }
    }
  }
  function openCombo(a: number, e: number, owner: number, origin: number, originKind: number, frame: number): void {
    const at2 = acB[a]!;
    const n = combos[at2]!;
    const seconds = combos[at2 + 1 + n]!;
    const named = combos[at2 + 2 + n]!;
    if (!named && origin === owner && originKind === M.K_COMBO) return;
    let first = n > 0 ? INF : 0;
    for (let i = 0; i < n; i++) first = Math.min(first, ready[combos[at2 + 1 + i]!]!);
    const blocked = first > frame;
    for (let k = 0, m = acA[a]!; m !== 0; k++, m >>>= 1) {
      if ((m & 1) === 0) continue;
      const kept = wUntil[k] !== -1 && !(wPressed[k] || (!blocked && wFrom[k]! < first));
      const count = eCount[e]!;
      wCount[k] = Math.max(count, kept && wUntil[k]! >= frame ? wCount[k]! : 0);
      wFrom[k] = frame;
      wUntil[k] = seconds === INF ? INF : frame + seconds;
      wPressed[k] = 0;
      wBuff[k] = acC[a]!;
    }
  }
  function setCooldown(a: number, who: number, frame: number): void {
    const v = value(acValue[a]!);
    const mode = acC[a]!;
    for (let s = opSkills0[who]!; s < opSkills1[who]!; s++) {
      if (skKind[s] !== acB[a]) continue;
      const n = Math.round(mode === 0 || mode === 2 ? v * 30 : v * skCooldown[s]!);
      if (mode >= 2) ready[s] = frame + n;
      else if (ready[s]! > frame) ready[s] = Math.max(frame, ready[s]! + n);
    }
  }
  function judgeJump(a: number, op: number, frame: number): void {
    const skill = acA[a]!;
    if (acSkill[op] !== skill) return;
    const head = playhead(op, frame);
    const from = acB[a]!;
    if (head >= from) return;
    const cast = acCast[op]!;
    for (let i = N[HITS]! - 1; i >= 0 && log.frame[i]! >= acFrame[op]!; i--) {
      if (log.cast[i] !== cast) continue;
      const h = log.hit[i]!;
      for (let k = hitFrames0[h]!; k < hitFrames1[h]!; k++) if (frames[k]! >= head && frames[k]! <= from) return;
    }
    const taken = acValue[a]! < 0 || cond(acValue[a]!);
    let has = -1;
    for (let i = 0; i < N[QN]!; i++) if (qKind[i] === Q_JUMP && (qFlag[i]! & QF_END) === 0 && qCast[i] === cast && qA[i] === from && qB[i] === acC[a]) has = i;
    if (!taken && has >= 0) drop(has);
    else if (taken && has < 0) push(Q_JUMP, frame + from - head, M.CLOCK_OP + op, op, cast, from, acC[a]!, 0, -1, 0);
  }

  // ------------------------------------------------------------------ landings (landing.ts)

  /** Damage of a region's status events: reactions' initial hits (their DMG bonus from `captured` where `side`), Lifts, Shatters. */
  function recordStatus(base: number, n: number, which: number, frame: number, side: number): void {
    for (let e = base; e < base + n; e++) {
      const op = eOp[e]!;
      switch (eType[e]!) {
        case M.E_REACTION:
          if (which !== W_PHYSICAL) landStatus(opReaction[op * 6 + eB[e]!]!, op, frame, reactionBase[eCount[e]! - 1]!, opLevelArts[op]!, side & (1 << M.Z_BONUS), 0, true);
          break;
        case M.E_PHYSICAL:
          if (which !== W_NOT_PHYSICAL) landStatus(opLift[op]!, op, frame, liftBase, opLevelPhysical[op]!, side, 0, true);
          break;
        case M.E_SHATTER:
          if (which !== W_PHYSICAL) landStatus(opShatter[op]!, op, frame, shatterBase[eCount[e]! - 1]!, opLevelArts[op]!, 0, 0, true);
          break;
      }
    }
  }
  const SIDE = (1 << M.Z_ATK) | (1 << M.Z_BONUS) | (1 << M.Z_AMP) | (1 << M.Z_RATE) | (1 << M.Z_CD) | (1 << M.Z_AI);
  function capture(c: number, frame: number): void {
    sums(c, frame);
    for (let z = 0; z < NZ; z++) captured[z] = cc[c * NZ + z]!;
  }
  function landHit(h: number, op: number, cast: number, frame: number, count: number, flag: number, v: number, firstTick: number, firstApplied: number): void {
    const kind = hitKind[h]!;
    const flags = hitFlags[h]!;
    const top = eTail;
    let sp1 = -1;
    let sp2 = -1;
    if (flag & QF_SP) {
      const s = castLog.skill[cast]!;
      gainSp(skGain[s]!, frame, skGainNatural[s]!);
      sp1 = spList(op, kind, skGainNatural[s]!, skGainSource[s]!);
    }
    expireEnemy(frame);
    rFrame = frame;
    rCount = count;
    rConsumed = 0;
    const extra = hitExtraIf[h]! >= 0 && cond(hitExtraIf[h]!) ? hitExtra[h]! : 1;
    // What the hit applies to the enemy, then the triggers that act before its damage.
    let consumed = 0;
    const base = eTail;
    let shattering = false;
    let lifted = false;
    let reacted = -1;
    for (let p = hitApps0[h]!; p < hitApps1[h]!; p += 5) {
      rFrame = frame;
      rCount = count;
      rConsumed = consumed;
      if (apps[p + 1]! < 0 || cond(apps[p + 1]!)) consumed += applyToEnemy(p, frame, op, kind);
    }
    const n = eTail - base;
    for (let e = base; e < base + n; e++) {
      if (eType[e] === M.E_SHATTER) shattering = true;
      else if (eType[e] === M.E_PHYSICAL) lifted = true;
      else if (eType[e] === M.E_REACTION) reacted = e;
    }
    shattering &&= lifted;
    let side = 0;
    if (n > 0 && hasBefore) run(base, n, W_ALL, F_BEFORE_INFLICTION, op, kind, frame, false);
    if (reacted >= 0) {
      capture(opReaction[op * 6 + eB[reacted]!]!, frame);
      side = 1 << M.Z_BONUS;
    }
    if (n > 0 && hasBefore) {
      if (shattering) {
        run(base, n, W_NOT_SHATTER, F_BEFORE_REST, op, kind, frame, false);
        capture(opLift[op]!, frame);
        side = SIDE;
        run(base, n, W_SHATTER, F_BEFORE_REST, op, kind, frame, false);
      } else run(base, n, W_ALL, F_BEFORE_REST, op, kind, frame, false);
    }
    if (hitBuffs0[h] !== hitBuffs1[h]) applyHitBuffs(h, op, kind, frame, count, consumed, 1);
    if (flags & M.H_SP_BEFORE && hitSp[h]! >= 0) {
      const list = hitGain(h, op, kind, frame, count, consumed);
      if (list >= 0 && list0[list] !== list0[list + 1]) {
        const b = eTail;
        emit(list, M.E_SP, op, 1, -1, 0, 0, 0);
        run(b, 1, W_ALL, F_ALL, op, kind, frame, true);
        eTail = b;
      }
    }
    if (reacted >= 0 && eA[reacted] === 0) snapshotCombustion(op, frame);
    if (lifted) {
      recordStatus(base, n, W_PHYSICAL, frame, shattering ? side : 0);
      run(base, n, W_PHYSICAL, F_AFTER, op, kind, frame, true);
    }
    // Its damage.
    let crit = false;
    if (flags & M.H_FIXED) land(h, op, cast, frame, v, 0, 0, -1, true);
    else {
      const roll = flags & M.H_ROLLS ? draw() : -1;
      const c = hitClass[h]!;
      sums(c, frame);
      let f = ccFactor[c]!;
      let z: Float64Array = cc;
      let o = c * NZ;
      if ((cast >= 0 && castHeld(cast)) || flag & QF_SNAPSHOT || firstTick >= 0) {
        for (let k = 0; k < NZ; k++) worked[k] = cc[o + k]!;
        if (cast >= 0) for (let p = 0, end = N[BN]!; p < end; p++) if (bCast[bo[p]!] === cast && bEnd[bo[p]!]! > frame && bfReach[bDef[bo[p]!]!]! & (1 << op)) addOf(worked, 0, bo[p]!, c, 1);
        if (firstTick >= 0) for (let p = 0, end = N[BN]!; p < end; p++) if (bDef[bo[p]!] === firstTick && bApp[bo[p]!] === firstApplied) addOf(worked, 0, bo[p]!, c, -1);
        if (flag & QF_SNAPSHOT) worked[M.Z_ATK] = v;
        z = worked;
        o = 0;
        f = factor(worked, 0, c);
      }
      let scale = hitScale[h]! * extra;
      if (hitValue[h]! >= 0) {
        rCount = count;
        rConsumed = consumed;
        scale *= value(hitValue[h]!);
      }
      crit = land(h, op, cast, frame, f * scale * (staggeredAt(frame) || flags & M.H_FINISHER ? staggerMult : 1), z[o + M.Z_RATE]!, z[o + M.Z_CD]!, roll, false);
    }
    // After it: buffs, SP, energy, the statuses' damage, Stagger, then every other trigger.
    const buffBase = eTail;
    if (hitBuffs0[h] !== hitBuffs1[h]) applyHitBuffs(h, op, kind, frame, count, consumed, 0);
    const buffN = eTail - buffBase;
    if (!(flags & M.H_SP_BEFORE) && hitSp[h]! >= 0) sp2 = hitGain(h, op, kind, frame, count, consumed);
    if (hitEnergy[h]! >= 0) {
      hitRegs(frame, count, consumed);
      gainEnergy(op, value(hitEnergy[h]!));
    }
    if (n > 0) recordStatus(base, n, W_NOT_PHYSICAL, frame, reacted >= 0 ? side : 0);
    const poiseBase = eTail;
    if (hitPoise[h]! >= 0 && (!(flags & M.H_POISE_CONTROLLED) || N[CONTROLLED] === op)) {
      hitRegs(frame, count, consumed);
      if (dealPoise(op, value(hitPoise[h]!), frame)) breakHold(frame);
    }
    const poiseN = eTail - poiseBase;
    const hitList = L_HIT + h * 2 + (crit ? 1 : 0);
    const heard = list0[hitList] !== list0[hitList + 1];
    if (heard || n > 0 || buffN > 0 || poiseN > 0 || sp1 >= 0 || sp2 >= 0) {
      const hitAt = eTail;
      if (heard) emit(hitList, M.E_HIT, op, 1, cast, h, 0, 0);
      const spAt2 = eTail;
      if (sp1 >= 0) tell(sp1, M.E_SP, op, 1, 0, 0, 0);
      if (sp2 >= 0) tell(sp2, M.E_SP, op, 1, 0, 0, 0);
      const start = eTail;
      for (let e = hitAt; e < spAt2; e++) hear(e, F_AFTER, op, kind, frame, true);
      for (let e = base; e < base + n; e++) if (!(lifted && eType[e] === M.E_PHYSICAL)) hear(e, F_AFTER, op, kind, frame, true);
      for (let e = poiseBase; e < poiseBase + poiseN; e++) hear(e, F_AFTER, op, kind, frame, true);
      for (let e = buffBase; e < buffBase + buffN; e++) hear(e, F_AFTER, op, kind, frame, true);
      for (let e = spAt2; e < start; e++) hear(e, F_AFTER, op, kind, frame, true);
      for (let e = start; e < eTail; e++) hear(e, F_ALL, op, kind, frame, true);
    }
    eTail = top;
  }
  function hitRegs(frame: number, count: number, consumed: number): void {
    rFrame = frame;
    rCount = count;
    rConsumed = consumed;
  }
  function castHeld(cast: number): boolean {
    for (let p = N[BN]! - 1; p >= 0; p--) if (bCast[bo[p]!] === cast) return true;
    return false;
  }
  function hitGain(h: number, op: number, kind: number, frame: number, count: number, consumed: number): number {
    hitRegs(frame, count, consumed);
    const amount = value(hitSp[h]!);
    gainSp(amount, frame, hitSpNatural[h]!);
    return amount > 0 ? spList(op, kind, hitSpNatural[h]!, hitSpSource[h]!) : -1;
  }
  function applyHitBuffs(h: number, op: number, kind: number, frame: number, count: number, consumed: number, before: number): void {
    const b = eTail;
    for (let p = hitBuffs0[h]!; p < hitBuffs1[h]!; p += 3) {
      if (hitBuffs[p + 1] !== before) continue;
      hitRegs(frame, count, consumed);
      if (hitBuffs[p + 2]! >= 0 && !cond(hitBuffs[p + 2]!)) continue;
      const def = hitBuffs[p]!;
      if (addBuff(def, frame)) tell(L_APPLIED + def, M.E_BUFF_APPLIED, op, 1, def, 0, 0);
    }
    if (!before || eTail === b) return;
    run(b, eTail - b, W_ALL, F_ALL, op, kind, frame, true);
    eTail = b;
  }
  function snapshotCombustion(op: number, frame: number): void {
    if (rsLevel[0] === 0 || rsOp[0] !== op) return;
    const c = opTick[op]!;
    rsSnap[0] = sums(c, frame)[c * NZ + M.Z_ATK]!;
  }
  function landBurst(op: number, element: number, kind: number, frame: number): void {
    const b = eTail;
    // A Combustion ending here is over for the burst, but its last tick, due on this frame after it, still lands (withDueTicks).
    const level = rsEnd[0] === frame && rsTick[0] === frame ? rsLevel[0]! : 0;
    expireEnemy(frame);
    emit(L_BURST + element * nOps + op, M.E_BURST, op, 1, -1, element, 0, 0);
    if (hasBefore) run(b, 1, W_ALL, F_BEFORE, op, kind, frame, false);
    landStatus(opBurst[op * 6 + element]!, op, frame, burstBase, opLevelArts[op]!, 0, 0, true);
    run(b, 1, W_ALL, F_AFTER, op, kind, frame, true);
    eTail = b;
    if (level > 0 && rsLevel[0] === 0) {
      rsLevel[0] = level;
      rsTick[0] = frame;
    }
  }
  function tickCombustion(frame: number): void {
    const op = rsOp[0]!;
    const level = rsLevel[0]!;
    rsTick[0]! += 30;
    landStatus(opTick[op]!, op, frame, tickBase[level - 1]!, opLevelArts[op]!, 1024, rsSnap[0]!, false);
    const b = eTail;
    tell(L_COMBUSTION + op, M.E_COMBUSTION_TICK, op, 1, level, 0, 0);
    if (eTail > b) run(b, eTail - b, W_ALL, F_ALL, NO_ONE, M.K_NONE, frame, true);
    eTail = b;
    snapshotCombustion(op, frame);
  }

  // ------------------------------------------------------------------ casts (casting.ts)

  function actionFrame(op: number, x: number): number {
    let f = acFrame[op]! + x;
    for (let k = op * 4, end = k + acSkips[op]!; k < end; k++) {
      if (x <= skFrom[k]!) continue;
      if (x < skTo[k]!) return skAt[k]!;
      f -= skLen[k]!;
    }
    return f;
  }
  function playhead(op: number, frame: number): number {
    let p = frame - acFrame[op]!;
    for (let k = op * 4, end = k + acSkips[op]!; k < end; k++) if (skAt[k]! <= frame) p += skLen[k]!;
    return p;
  }
  /** End an operator's current cast: its bound items go, and the buffs that last as long as it (their events to the region). */
  function endCurrent(op: number, frame: number): void {
    const cast = acSkill[op] !== -1 ? acCast[op]! : lastCast[op]!;
    if (cast < 0) return;
    marked = 0;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bWith[s] === cast && bfOwner[bDef[s]!] === op && bEnd[s]! > frame) marks[marked++] = s;
    }
    if (marked > 0) {
      endMarked(0, frame);
      dropMarked();
    }
    cancelCast(cast, frame);
  }
  function castSkill(skill: number, frame: number, teammate: boolean): void {
    const op = skOp[skill]!;
    const kind = skKind[skill]!;
    const beside = skBeside[skill] === 1;
    const spNow = spAt(frame);
    if (!beside) endCurrent(op, frame);
    // The path's jumps, judged as the cast starts.
    rFrame = frame;
    rCount = 1;
    rConsumed = 0;
    let path = 0;
    for (let j = skJumps0[skill]!, k = 0; j < skJumps1[skill]!; j++, k++) if (jmIf[j]! < 0 || cond(jmIf[j]!)) path |= 1 << k;
    const window = skWindow[skill]!;
    const opened = window >= 0 && wUntil[window] !== -1;
    const count = opened ? wCount[window]! : 1;
    const cast = N[CASTS]!;
    if (cast >= CAST_CAP) fail("the cast log is full");
    N[CASTS] = cast + 1;
    castLog.frame[cast] = frame;
    castLog.skill[cast] = skill;
    lastCast[op] = cast;
    castHits[cast & 255] = 0;
    // What it costs and gives the team.
    const cost = skSp[skill]!;
    const natural = Math.max(0, cost - S[SP_RETURNED]!);
    S[SP_RETURNED] = Math.max(0, S[SP_RETURNED]! - cost);
    if (natural > 0) {
      if (skEnergy1[skill] === -1) for (let b = 0; b < nOps; b++) gainEnergy(b, natural * spEnergy);
      else for (let e = skEnergy0[skill]!; e < skEnergy1[skill]!; e++) for (let b = 0; b < nOps; b++) push(Q_ENERGY, frame + teFrame[e]!, M.CLOCK_OP + op, b, cast, 0, 0, teDetached[e]! ? QF_DETACHED : 0, -1, natural * spEnergy * teRatio[e]!);
    }
    if (skEnergy[skill]! > 0) energy[op] = Math.max(0, energy[op]! - skEnergy[skill]!);
    if (opened) {
      wCount[window] = 1;
      wPressed[window] = 1;
    }
    // Its hits.
    const clock = M.CLOCK_OP + op;
    let first = -1;
    for (let h = skHits0[skill]!; h < skHits1[skill]!; h++) {
      const f = hitFlags[h]!;
      for (let k = hitFrames0[h]!; k < hitFrames1[h]!; k++) {
        const i = push(Q_HIT, frame + frames[k]!, f & M.H_WORLD ? M.CLOCK_WORLD : clock, op, cast, h, count, f & M.H_DETACHED ? QF_DETACHED : 0, hitLaunch[h]! >= 0 ? frame + hitLaunch[h]! : -1, 0);
        if (first < 0 || qF[i]! < qF[first]!) first = i;
      }
    }
    if (skGain[skill]! > 0 && first >= 0) qFlag[first]! |= QF_SP;
    if (!beside) {
      for (let j = skJumps0[skill]!, k = 0; j < skJumps1[skill]!; j++, k++) if (path & (1 << k)) push(Q_JUMP, frame + jmAt[j]!, clock, op, cast, jmAt[j]!, jmTo[j]!, 0, -1, 0);
      for (let e = skEnds0[skill]!; e < skEnds1[skill]!; e++) push(Q_JUMP, frame + ends[e]!, clock, op, cast, ends[e]!, ends[e]!, QF_END, -1, 0);
    }
    // The cast's event, then those of the buffs and Links it uses up.
    emit(L_CAST + skill, M.E_CAST, op, count, cast, skill, 0, 0);
    useUp(op, kind, cast, frame);
    if (kind === M.K_BATTLE || kind === M.K_ULTIMATE) useLinks(op, kind, cast, frame);
    S[SP_NOW] = spNow - cost;
    if (frame > N[SP_FRAME]!) N[SP_FRAME] = frame;
    if (cost > 0) N[SP_PAUSED] = Math.max(N[SP_PAUSED]!, frame + spPause);
    if (!beside) {
      acSkill[op] = skill;
      acFrame[op] = frame;
      acCast[op] = cast;
      acAuto[op] = teammate ? 1 : 0;
      acSkips[op] = 0;
      chainAfter(skill, op, frame);
    }
    if (skSpec[skill] === 8) N[FINISHER_USED] = 1;
    if (skCooldown[skill]! > 0) ready[skill] = frame + skCdStart[skill]! + skCooldown[skill]!;
    settle(frame);
    const p = skPaths[skill]! + path;
    if (pathSlow0[p]! < pathSlow1[p]!) slowDown(op, pathSlow0[p]!, pathSlow1[p]!, frame, skSpec[skill] === 5 ? 1 : kind === M.K_COMBO ? 2 : 0);
    else if (N[SN]! > 0) slowDown(op, 0, 0, frame, 0);
  }
  /** A battle skill or an ultimate takes the Links that reach it, for its own hits. */
  function useLinks(op: number, kind: number, cast: number, frame: number): void {
    marked = 0;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bfLink[bDef[s]!] === 1 && bCast[s] === -1 && bfReach[bDef[s]!]! & (1 << op) && bEnd[s]! > frame) marks[marked++] = s;
    }
    if (marked === 0) return;
    const n = Math.min(4, marked);
    endMarked(1, frame);
    dropMarked();
    const s = putBuff(linkDef + op, frame, INF, cast);
    bVal[s] = kind === M.K_BATTLE ? linkBattle[n]! : linkUltimate[n]!;
  }
  /** The buffs a cast uses up stay for its own hits alone. */
  function useUp(op: number, kind: number, cast: number, frame: number): void {
    marked = 0;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bCast[s] === -1 && bfConsumed[bDef[s]!]! & (1 << kind) && bfReach[bDef[s]!]! & (1 << op) && bEnd[s]! > frame) marks[marked++] = s;
    }
    if (marked === 0) return;
    endMarked(1, frame);
    for (let i = 0; i < marked; i++) {
      const s = marks[i]!;
      dfCount[bDef[s]!]!--;
      bCast[s] = cast;
      bApp[s] = frame;
      bEnd[s] = INF;
      N[UNSETTLED]!++;
      touch(bDef[s]!);
    }
    N[DUE_KNOWN] = 0;
  }
  function chainAfter(skill: number, op: number, frame: number): void {
    const o = op * 2;
    if (skKind[skill] === M.K_BASIC && skSpec[skill] === 1) {
      const from = skChain0[skill]!;
      const n = skChain1[skill]! - from;
      cnN[op] = n;
      for (let i = 0; i < n; i++) {
        cnSkill[o + i] = chSkill[from + i]!;
        cnA[o + i] = frame + chFrom[from + i]!;
        cnB[o + i] = frame + chUntil[from + i]!;
        cnE[o + i] = frame + chEnd[from + i]!;
      }
      return;
    }
    if (skKeepsChain[skill] === 1 && cnN[op]! > 0 && cnB[o]! >= frame) {
      cnN[op] = 1;
      cnA[o] = frame;
      cnB[o] = cnE[o] = frame + skExclusive[skill]! + 30;
      return;
    }
    cnN[op] = 0;
  }
  function takeJump(op: number, cast: number, from: number, to: number, frame: number): void {
    const length = to - from;
    const held = Math.max(0, from - playhead(op, frame));
    const until = frame + length + held;
    marked = 0;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bWith[s] === cast && bfOwner[bDef[s]!] === op && bEnd[s]! > frame && bEnd[s]! < until) marks[marked++] = s;
    }
    if (marked > 0) endMarked(0, frame), dropMarked();
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bWith[s] !== cast || bfOwner[bDef[s]!] !== op || bEnd[s]! < until) continue;
      if (bEnd[s] !== INF) bEnd[s]! -= length;
      bSkip[s]! += length;
      N[DUE_KNOWN] = 0;
      touch(bDef[s]!);
    }
    jumpItems(cast, frame, length, held);
    const k = op * 4 + acSkips[op]!++;
    if (acSkips[op]! > 4) fail("more than four jumps in a cast");
    skFrom[k] = from;
    skTo[k] = to;
    skAt[k] = frame;
    skLen[k] = length;
  }

  // ------------------------------------------------------------------ teammates (teammates.ts) and the enemy

  function ownHitsLanded(op: number): number {
    if (acSkill[op] !== -1 && acAuto[op] === 1) return 0;
    const cast = acSkill[op] !== -1 ? acCast[op]! : lastCast[op]!;
    if (cast < 0) return 0;
    let next = INF;
    let ending = false;
    let jumps = 0;
    const n = N[QN]!;
    for (let i = 0; i < n; i++) {
      if (qKind[i] !== Q_JUMP || qCast[i] !== cast) continue;
      if (qF[i]! < next) {
        next = qF[i]!;
        ending = (qFlag[i]! & QF_END) !== 0;
      }
      if ((qFlag[i]! & QF_END) === 0) jumps++;
    }
    const until = ending ? next : INF;
    let last = 0;
    for (let i = 0; i < n; i++) {
      if (qCast[i] !== cast) continue;
      let f = -INF;
      if (qKind[i] === Q_HIT) f = bound(i);
      else if ((qKind[i] === Q_ACTION || qKind[i] === Q_AFTER) && (qFlag[i]! & QF_AWAITED || qLaunch[i]! >= 0)) f = qLaunch[i]! >= 0 ? qLaunch[i]! : qF[i]!;
      if (f <= last || f > until) continue;
      if (jumps > 0) {
        let skipped = false;
        for (let j = 0; j < n; j++) if (qKind[j] === Q_JUMP && qCast[j] === cast && (qFlag[j]! & QF_END) === 0 && f > qF[j]! && f < qF[j]! + qB[j]! - qA[j]!) skipped = true;
        if (skipped) continue;
      }
      last = f;
    }
    return last;
  }
  function exclusiveFrame(op: number): number {
    const s = acSkill[op]!;
    let x = skExclusive[s]!;
    const mark = skMark[s]!;
    if (mark >= 0 && mark < x) {
      let skipped = false;
      for (let k = op * 4, end = k + acSkips[op]!; k < end; k++) if (mark > skFrom[k]! && mark < skTo[k]!) skipped = true;
      if (!skipped) x = mark;
    }
    return Math.min(actionFrame(op, skDuration[s]!), actionFrame(op, x));
  }
  const STEP_START = 0;
  const STEP_OPENING = 1;
  const STEP_AGAIN = 2;
  const STEP_NEXT = 3;
  function teammateAttack(op: number, step: number, frame: number): void {
    if (op === N[CONTROLLED]) return;
    const clock = M.CLOCK_OP + op;
    const delay = opTeamStart[op]!;
    const acts = acSkill[op] !== -1;
    const end = acts && acAuto[op] === 0 ? Math.max(acFrame[op]!, exclusiveFrame(op), ownHitsLanded(op)) : -INF;
    const fresh = step === STEP_START ? frame + delay : step === STEP_OPENING ? frame + opTeamOpening[op]! : -INF;
    const go = Math.max(end + delay, fresh);
    if (go > frame) return void push(Q_AUTO, go, clock, op, -1, delay > 0 ? STEP_AGAIN : STEP_START, 0, 0, -1, 0);
    const chained = acts && acAuto[op] === 1 && step === STEP_NEXT && cnN[op]! > 0 && cnB[op * 2]! >= frame;
    if (chained && cnA[op * 2]! > frame) return void push(Q_AUTO, cnA[op * 2]!, clock, op, -1, step, 0, 0, -1, 0);
    const skill = chained ? cnSkill[op * 2]! : opChainHead[op]!;
    if (skill < 0) return;
    const b = eTail;
    castSkill(skill, frame, true);
    if (cnN[op]! > 0) push(Q_AUTO, Math.max(frame + 1, cnA[op * 2]!), clock, op, -1, STEP_NEXT, 0, 0, -1, 0);
    else push(Q_AUTO, frame + teamPause, clock, op, -1, STEP_AGAIN, 0, 0, -1, 0);
    run(b, eTail - b, W_ALL, F_ALL, op, skKind[skill]!, frame, true);
    eTail = b;
  }
  function enemyAct(kind: number, seq: number, frame: number): void {
    const list = kind === 0 ? attacks : charges;
    const next = (seq + 1) * 4;
    if (next < list.length) push(Q_ENEMY, frame + list[next]! - list[seq * 4]!, M.CLOCK_ENEMY, 0, -1, kind, seq + 1, 0, -1, 0);
    const b = eTail;
    if (kind === 0) for (let op = 0; op < nOps; op++) tell(L_ATTACKED + list[seq * 4 + 1]! * nOps + op, M.E_ATTACKED, op, 1, 0, 0, 0);
    else tell(L_CHARGE + N[CONTROLLED]!, M.E_CHARGE, N[CONTROLLED]!, 1, 0, 0, 0);
    if (eTail > b) run(b, eTail - b, W_ALL, F_ALL, NO_ONE, M.K_NONE, frame, true);
    eTail = b;
  }

  // ------------------------------------------------------------------ the loop (advance.ts)

  function advance(to: number): void {
    for (;;) {
      const i = nextItem();
      let frame = i >= 0 ? qF[i]! : INF;
      let rank = i >= 0 ? qKind[i]! : 99;
      const tick = rsLevel[0]! > 0 && rsTick[0]! <= rsEnd[0]! ? rsTick[0]! : INF;
      if (tick < frame || (tick === frame && R_STATUS_TICK < rank)) (frame = tick), (rank = R_STATUS_TICK);
      if (N[DUE_KNOWN] === 0) dueScan();
      if (N[NEXT_EXPIRY]! < frame || (N[NEXT_EXPIRY] === frame && R_EXPIRY < rank)) (frame = N[NEXT_EXPIRY]!), (rank = R_EXPIRY);
      if (N[NEXT_TICK]! < frame || (N[NEXT_TICK] === frame && R_BUFF_TICK < rank)) (frame = N[NEXT_TICK]!), (rank = R_BUFF_TICK);
      if (frame > to) break;
      switch (rank) {
        case R_STATUS_TICK:
          tickCombustion(frame);
          continue;
        case R_EXPIRY:
          expireBuffs(frame);
          continue;
        case R_BUFF_TICK:
          tickBuff(frame);
          continue;
        default:
          runItem(i, frame);
          settle(frame);
      }
    }
    settle(to);
    S[SP_NOW] = spAt(to);
    N[SP_FRAME] = to;
    N[FRAME_NOW] = to;
    expireEnemy(to);
  }
  function expireBuffs(frame: number): void {
    const b = eTail;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bEnd[s] !== frame || bCast[s] !== -1 || tickDue(s)) continue;
      const def = bDef[s]!;
      if (bfInstances[def]! >= 0) {
        // Instances that act as one: the last to go ends the buff.
        let last = true;
        for (let q = 0; q < n; q++) {
          const x = bo[q]!;
          if (x === s || bDef[x] !== def || bCast[x] !== -1) continue;
          if (bEnd[x]! > frame || (bEnd[x] === frame && (tickDue(x) || q < p))) last = false;
        }
        if (!last) continue;
      }
      endedLeft = 0;
      endedRecord = 0;
      noteEnd(s, frame);
      emitEnded(def, 0);
    }
    for (let p = N[BN]! - 1; p >= 0; p--) if (bEnd[bo[p]!] === frame && !tickDue(bo[p]!)) removeBuff(p);
    if (eTail > b) run(b, eTail - b, W_ALL, F_ALL, NO_ONE, M.K_NONE, frame, true);
    eTail = b;
  }
  function tickBuff(frame: number): void {
    let s = -1;
    for (let p = 0, n = N[BN]!; p < n; p++) if (bTick[bo[p]!] === frame && tickDue(bo[p]!)) {
      s = bo[p]!;
      break;
    }
    const def = bDef[s]!;
    const applied = bApp[s]!;
    bTick[s]! += bfEvery[def]!;
    N[DUE_KNOWN] = 0;
    const b = eTail;
    emit(L_TICK + def, M.E_BUFF_TICK, bfOwner[def]!, 1, -1, def, applied === frame ? 1 : 0, bSnap[s]!);
    run(b, 1, W_ALL, F_ALL, NO_ONE, M.K_NONE, frame, true);
    eTail = b;
    const c = bfSnapshot[def]!;
    if (c >= 0) for (let p = 0, n = N[BN]!; p < n; p++) if (bDef[bo[p]!] === def && bApp[bo[p]!] === applied) bSnap[bo[p]!] = sums(c, frame)[c * NZ + M.Z_ATK]!;
  }
  function runItem(i: number, frame: number): void {
    const kind = qKind[i]!;
    const op = qOp[i]!;
    const cast = qCast[i]!;
    const a = qA[i]!;
    const b = qB[i]!;
    const c = qC[i]!;
    const d = qD[i]!;
    const flag = qFlag[i]!;
    const v = qV[i]!;
    drop(i);
    switch (kind) {
      case Q_HIT:
        return landHit(a, op, cast, frame, b, flag, v, c, d);
      case Q_BURST:
        return landBurst(op, a, b, frame);
      case Q_ACTION:
      case Q_AFTER: {
        const base = eTail;
        emit(0, M.E_CAST, c, b, cast, 0, 0, 0);
        const from = eTail;
        const origin = Math.floor(v / 8);
        act(a, base, origin, v - origin * 8, frame);
        for (let e = from; e < eTail; e++) hear(e, F_ALL, origin, v - origin * 8, frame, true);
        eTail = base;
        return;
      }
      case Q_ENERGY:
        return gainEnergy(op, v);
      case Q_ENEMY:
        return enemyAct(a, b, frame);
      case Q_AUTO:
        return teammateAttack(op, a, frame);
      case Q_JUMP: {
        if (acSkill[op] === -1 || acCast[op] !== cast) return;
        const base = eTail;
        if (flag & QF_END) {
          endCurrent(op, frame);
          acSkill[op] = -1;
        } else takeJump(op, cast, a, b, frame);
        if (eTail > base) run(base, eTail - base, W_ALL, F_ALL, NO_ONE, M.K_NONE, frame, true);
        eTail = base;
        return;
      }
    }
  }

  // ------------------------------------------------------------------ when a press can start (timing.ts gatesFrom), at the state's frame

  function windowOpen(k: number, frame: number): boolean {
    if (wUntil[k]! < frame) return false;
    if (wBuff[k]! < 0) return true;
    for (let p = 0, n = N[BN]!; p < n; p++) {
      const s = bo[p]!;
      if (bDef[s] === wBuff[k] && bCast[s] === -1 && bApp[s]! <= Math.min(frame, wFrom[k]!) && bEnd[s]! > frame) return true;
    }
    return false;
  }
  function available(skill: number, frame: number): boolean {
    if (skAvailable[skill]! < 0) return true;
    rFrame = frame;
    return cond(skAvailable[skill]!);
  }
  function queueFrame(k: number): number {
    if (wUntil[k] === -1) return INF;
    let first = INF;
    const op = k < nOps ? k : -1;
    for (let s = op < 0 ? 0 : opSkills0[op]!, end = op < 0 ? nSkills : opSkills1[op]!; s < end; s++) if (skWindow[s] === k) first = Math.min(first, ready[s]!);
    return Math.max(wFrom[k]!, first === INF ? 0 : first);
  }
  /** Whether an older icon of another operator is up: the shared key would fire that one (windowsAhead under `queue`). */
  function behind(skill: number, frame: number): boolean {
    const op = skOp[skill]!;
    const mine = queueFrame(skWindow[skill]!);
    for (let k = 0; k < nWindows; k++) {
      const other = windowOwner[k]!;
      if (other === op || wUntil[k] === -1 || !windowOpen(k, frame)) continue;
      const q = queueFrame(k);
      if (q <= frame && (q < mine || (q === mine && other < op))) return true;
    }
    return false;
  }
  const windowOwner = new Int32Array(nWindows);
  for (let s = 0; s < nSkills; s++) if (skWindow[s]! >= 0) windowOwner[skWindow[s]!] = skOp[s]!;
  function startsNow(skill: number): boolean {
    const frame = N[FRAME_NOW]!;
    const op = skOp[skill]!;
    const kind = skKind[skill]!;
    if (ready[skill]! > frame || S[SP_NOW]! < skSp[skill]! || skFollowUpOnly[skill] === 1) return false;
    if (skNeedsWindow[skill] === 1 && !windowOpen(skWindow[skill]!, frame)) return false;
    if (kind === M.K_BASIC && N[CONTROLLED] !== op) return false;
    if (skEnergy[skill]! > 0 && energy[op]! < skEnergy[skill]! - 1e-9) return false;
    const spec = skSpec[skill]!;
    if (spec === 8 && (!staggeredAt(frame) || N[FINISHER_USED] === 1)) return false;
    // The running action: its end, its uncuttable frames, a higher priority, or a window that lists this skill.
    const acts = acSkill[op] !== -1 && acAuto[op] === 0;
    if (acts) {
      const cur = acSkill[op]!;
      let free = skPriority[skill]! > skPriority[cur]! || exclusiveFrame(op) <= frame;
      for (let w = skWindows0[cur]!; !free && w < skWindows1[cur]!; w++) {
        if ((wnSkills[w]! & skBit[skill]!) === 0) continue;
        let from = wnFrom[w]!;
        let reached = true;
        for (let k = op * 4, end = k + acSkips[op]!; k < end; k++) if (from > skFrom[k]! && from < skTo[k]!) wnTo[w]! < skTo[k]! ? (reached = false) : (from = skTo[k]!);
        if (reached && actionFrame(op, from) <= frame && frame <= actionFrame(op, wnTo[w]!)) free = true;
      }
      if (!free) return false;
    }
    if (kind === M.K_BASIC && spec === 1) {
      const o = op * 2;
      if (skChainStep[skill] === 1) {
        let at2 = -1;
        for (let i = 0; i < cnN[op]! && at2 < 0; i++) if (cnSkill[o + i] === skill && Math.max(frame, cnA[o + i]!) <= cnB[o + i]!) at2 = o + i;
        if (at2 < 0 || cnA[at2]! > frame) return false;
      } else for (let i = 0; i < cnN[op]!; i++) if (cnSkill[o + i] !== skill && cnA[o + i]! <= frame && frame <= cnE[o + i]!) return false;
    }
    if (acts) {
      const cur = acSkill[op]!;
      for (let c = skChannels0[cur]!; c < skChannels1[cur]!; c++) if (!(kind === M.K_ULTIMATE && cnFinisher[c] === 1) && actionFrame(op, cnFrom[c]!) <= frame && frame < actionFrame(op, cnTo[c]!)) return false;
    }
    if (skBeside[skill] === 0 && ownHitsLanded(op) > frame) return false;
    if (!available(skill, frame)) return false;
    return !(skNeedsWindow[skill] === 1 && behind(skill, frame));
  }
  /** What a skill button shows (buttons.ts buttonSkill), or −1. */
  function buttonSkill(op: number, kind: number): number {
    const frame = N[FRAME_NOW]!;
    let best = -1;
    let rank = 9;
    for (let s = opSkills0[op]!; s < opSkills1[op]!; s++) {
      if (skKind[s] !== kind || skFollowUpOnly[s] === 1) continue;
      const r = skOwnWindow[s] === 1 ? 0 : skAvailable[s]! >= 0 ? 1 : 2;
      if (r >= rank || (skOwnWindow[s] === 1 && !windowOpen(skWindow[s]!, frame)) || !available(s, frame)) continue;
      best = s;
      rank = r;
    }
    return best;
  }
  /** Where a skill's press ring stands (buttons.ts pressRing): 2 on, 1 coming, 0 none or past. */
  function pressRing(skill: number): number {
    const def = skRing[skill]!;
    if (def < 0) return 0;
    for (let p = 0, n = N[BN]!; p < n; p++) if (bDef[bo[p]!] === def && bCast[bo[p]!] === -1 && bEnd[bo[p]!]! > N[FRAME_NOW]!) return 2;
    for (let i = 0; i < N[QN]!; i++) {
      if (qKind[i] !== Q_ACTION && qKind[i] !== Q_AFTER) continue;
      for (let a = trActs0[qA[i]!]!, end = trActs1[qA[i]!]!; a < end; a++) if (acKind[a] === M.A_BUFF && acA[a] === def) return 1;
    }
    return 0;
  }
  /** Whether an operator's combo icon is lit, and (`next`) the one the shared key fires (policy.ts comboIcon). */
  function lit(s: number, frame: number): boolean {
    return ready[s]! <= frame && (skNeedsWindow[s] === 0 || windowOpen(skWindow[s]!, frame));
  }
  function comboIcon(op: number, which: "up" | "next"): boolean {
    const frame = N[FRAME_NOW]!;
    let any = false;
    for (let s = opSkills0[op]!; s < opSkills1[op]! && !any; s++) any = skKind[s] === M.K_COMBO && skFollowUpOnly[s] === 0 && lit(s, frame);
    if (!any) return false;
    const s = buttonSkill(op, M.K_COMBO);
    if (s < 0 || !lit(s, frame)) return false;
    return which === "up" || !behind(s, frame);
  }
  function ultimateReady(op: number): boolean {
    if (energy[op]! < leastEnergy[op]! - 1e-9) return false;
    const s = buttonSkill(op, M.K_ULTIMATE);
    return s >= 0 && ready[s]! <= N[FRAME_NOW]! && energy[op]! >= Math.min(skEnergy[s]!, opMaxEnergy[op]!) - 1e-9;
  }
  const leastEnergy = new Float64Array(nOps).fill(Infinity);
  for (let s = 0; s < nSkills; s++) if (skKind[s] === M.K_ULTIMATE && skFollowUpOnly[s] === 0) leastEnergy[skOp[s]!] = Math.min(leastEnergy[skOp[s]!]!, skEnergy[s]!, opMaxEnergy[skOp[s]!]!);
  const buttonCosts = [...new Set([...skSp].filter((x, s) => skKind[s]! >= M.K_BATTLE && skKind[s]! <= M.K_ULTIMATE && x > 0))];
  let wake = 0;
  let wakeFrom = 0;
  function mark(g: number): void {
    if (g > wakeFrom && g < wake) wake = g;
  }
  function markLevel(level: number, sp: number): void {
    if (sp < level && level <= spMax) mark(Math.max(wakeFrom + 1, Math.max(wakeFrom, N[SP_PAUSED]!) + Math.floor(((level - sp) * 30) / spRate) - 1));
  }
  /** The next frame anything a cue or a gate reads may change (wake.ts nextChangeAfter). */
  function nextChange(until: number, levels: readonly number[]): number {
    const frame = N[FRAME_NOW]!;
    wake = until;
    wakeFrom = frame;
    for (let i = 0, n = N[QN]!; i < n; i++) {
      if (qF[i]! < wake) wake = Math.max(frame + 1, qF[i]!);
      mark(bound(i));
    }
    if (wake === frame + 1) return wake;
    if (N[DUE_KNOWN] === 0) dueScan();
    mark(N[NEXT_EXPIRY]!);
    mark(N[NEXT_TICK]!);
    mark(N[IN_END]!);
    mark(N[VU_END]!);
    for (let k = 0; k < 4; k++) {
      if (rsLevel[k]! > 0) mark(rsEnd[k]!), mark(rsTick[k]!);
      mark(phEnd[k]!);
    }
    mark(N[STAGGER_UNTIL]!);
    mark(N[STAGGER_UNTIL]! + 1);
    for (let s = 0; s < nSkills; s++) mark(ready[s]!);
    for (let k = 0; k < nWindows; k++) if (wUntil[k] !== -1) mark(wFrom[k]!), mark(wUntil[k]! + 1);
    for (let op = 0; op < nOps; op++) {
      for (let k = op * 2, end = k + cnN[op]!; k < end; k++) mark(cnA[k]!), mark(cnB[k]! + 1), mark(cnE[k]! + 1);
      const s = acSkill[op]!;
      if (s === -1) continue;
      mark(actionFrame(op, skDuration[s]!));
      mark(actionFrame(op, skExclusive[s]!));
      if (skMark[s]! >= 0) mark(actionFrame(op, skMark[s]!));
      for (let k = skWindows0[s]!; k < skWindows1[s]!; k++) mark(actionFrame(op, wnFrom[k]!)), mark(actionFrame(op, wnTo[k]! + 1));
      for (let k = skChannels0[s]!; k < skChannels1[s]!; k++) mark(actionFrame(op, cnFrom[k]!)), mark(actionFrame(op, cnTo[k]!));
    }
    mark(N[SP_PAUSED]!);
    const sp = S[SP_NOW]!;
    if (sp < spMax) {
      for (let i = 0; i < buttonCosts.length; i++) markLevel(buttonCosts[i]!, sp);
      for (let i = 0; i < levels.length; i++) markLevel(levels[i]!, sp);
    }
    return wake;
  }

  // ------------------------------------------------------------------ the fight's start

  function reset(seed: number, fightAttacks?: Attacks): void {
    block.fill(0);
    N.fill(0);
    N[STAGGER_UNTIL] = -1;
    N[IN_ELEMENT] = -1;
    N[IN_END] = N[VU_END] = -1;
    N[NEXT_EXPIRY] = N[NEXT_TICK] = INF;
    N[DUE_KNOWN] = 1;
    N[CONTROLLED] = one("controlled");
    let h = 0x811c9dc5;
    for (const c of "crit") h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    N[RNG] = (seed ^ h) | 0;
    S[SP_NOW] = num("spStart");
    S[POISE] = maxPoise;
    for (let i = 0; i < B_CAP; i++) bo[i] = i;
    for (let op = 0; op < nOps; op++) {
      energy[op] = opStartEnergy[op]!;
      acSkill[op] = -1;
      lastCast[op] = -1;
    }
    for (let k = 0; k < nWindows; k++) wUntil[k] = -1;
    for (let k = 0; k < 4; k++) {
      rsTick[k] = INF;
      phEnd[k] = -1;
    }
    eTail = 0;
    invalidate();
    if (fightAttacks) [attacks, charges] = [fightAttacks.attacks, fightAttacks.charges];
    if (attacks.length > 0) push(Q_ENEMY, attacks[0]!, M.CLOCK_ENEMY, 0, -1, 0, 0, 0, -1, 0);
    if (charges.length > 0) push(Q_ENEMY, charges[0]!, M.CLOCK_ENEMY, 0, -1, 1, 0, 0, -1, 0);
    if (one("teammates") === 1) for (let op = 0; op < nOps; op++) if (op !== N[CONTROLLED]) push(Q_AUTO, 0, M.CLOCK_OP + op, op, -1, STEP_OPENING, 0, 0, -1, 0);
  }
  /** Nothing worked out from another state may be read: every class is summed again. */
  function invalidate(): void {
    for (let op = 0; op < nOps; op++) version[op]!++;
  }
  function cast(skill: number): void {
    const b = eTail;
    const frame = N[FRAME_NOW]!;
    castSkill(skill, frame, false);
    run(b, eTail - b, W_ALL, F_ALL, skOp[skill]!, skKind[skill]!, frame, true);
    eTail = b;
  }
  function view(): StateView {
    const frame = N[FRAME_NOW]!;
    const range = (n: number) => Array.from({ length: n }, (_, i) => i);
    return {
      sp: S[SP_NOW]!,
      spReturned: S[SP_RETURNED]!,
      energy: [...energy],
      ready: range(nSkills).map((skill) => ({ skill, at: ready[skill]! })),
      poise: S[POISE]!,
      staggerUntil: N[STAGGER_UNTIL]!,
      infliction: N[IN_END]! > frame ? { element: N[IN_ELEMENT]!, stacks: N[IN_STACKS]!, end: N[IN_END]! } : null,
      vulnerable: N[VU_END]! > frame ? { stacks: N[VU_STACKS]!, end: N[VU_END]! } : null,
      statuses: range(4).flatMap((k) => (rsLevel[k]! > 0 && rsEnd[k]! > frame ? [{ status: k, level: rsLevel[k]!, end: rsEnd[k]!, tick: rsTick[k]! }] : [])),
      physical: range(4).flatMap((k) => (phEnd[k]! > frame ? [{ status: k, end: phEnd[k]! }] : [])),
      buffs: range(N[BN]!).map((p) => bo[p]!).map((s) => ({ def: bDef[s]!, applied: bApp[s]!, end: bEnd[s]!, cast: bCast[s]!, tick: bTick[s]!, recorded: bRec[s]! })),
      windows: range(nWindows).flatMap((k) => (wUntil[k] !== -1 ? [{ key: k, from: wFrom[k]!, until: wUntil[k]!, count: wCount[k]! }] : [])),
      acting: range(nOps).map((op) => ({ skill: acSkill[op]!, frame: acFrame[op]!, cast: acCast[op]! })),
      scheduled: N[QN]!,
      rng: N[RNG]! >>> 0,
    };
  }
  // Last, when all it reaches exists.
  const made: GeneratedCode | null = generate
    ? generate(model, { arrays: { N, dfCount, rsLevel, rsEnd, phEnd, bo, bDef, bCast, bEnd }, calls: { buffLive, buffLayers, addBuff, tell, landHit, act, regs } })
    : null;
  hears = made?.hears ?? null;
  conds = made?.conds ?? null;
  return {
    model, bytes, reset, advance, cast, startsNow, buttonSkill, pressRing, comboIcon, ultimateReady, nextChange, view, log, castLog,
    snapshot: (into) => into.set(block),
    restore: (from) => {
      block.set(from);
      invalidate();
    },
    sp: () => S[SP_NOW]!,
    buffUp: (def) => buffLive(def, N[FRAME_NOW]!),
    chainSkill: (op, i) => (i < cnN[op]! && cnB[op * 2 + i]! >= N[FRAME_NOW]! ? cnSkill[op * 2 + i]! : -1),
    staggered: () => staggeredAt(N[FRAME_NOW]!),
    finisherUsed: () => N[FINISHER_USED] === 1,
    hits: () => N[HITS]!,
    casts: () => N[CASTS]!,
    total: () => S[TOTAL]!,
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
function fail(what: string): never {
  throw new Error(`lean core: ${what}`);
}
