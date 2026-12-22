// The rule driver on the lean core: planning/policy.ts playRules under its default player (0.3 s ± 50%), the same delays
// from the same keys. A list is compiled once for a team: a cue is a closure over the core's gates, a press a skill id.
import { effectiveRules, policyDelay, ruleDelayKeys, stepsOf, POLICY_JITTER, POLICY_REACTION_SECONDS, POLICY_WAIT_SECONDS, type PolicyCue, type PolicyStep, type RuleList } from "@efsim/engine";
import type { Attacks, Core } from "./core/core.ts";
import { K_BATTLE, K_COMBO, K_ULTIMATE, type Model } from "./core/model.ts";

const FPS = 30;

export interface LeanRun {
  readonly total: number;
  readonly perOperator: Float64Array;
  readonly sustainedDps: number;
  readonly first60: number;
  readonly openerEnd: number;
  /** min, max, variance and third moment of the sustained damage (engine sustainedMoments, not divided by its seconds). */
  readonly moments: { readonly min: number; readonly max: number; readonly var: number; readonly m3: number };
  readonly fired: Int32Array;
  readonly givenUp: number;
  readonly presses: number;
  readonly pressFrame: Int32Array;
  readonly pressSkill: Int32Array;
}

type Test = () => boolean;
interface Step {
  readonly op: number;
  readonly kind: number; // a button's kind, or -1 the attack input
  readonly shows: ReadonlySet<number> | null;
  readonly key: number;
}
const CAST_KINDS: Readonly<Record<string, number>> = { battle: K_BATTLE, combo: K_COMBO, ultimate: K_ULTIMATE, basic: -1 };

export interface LeanDriver {
  play(seed: number, attacks: Attacks): LeanRun;
}

export function createDriver(core: Core, model: Model, given: RuleList, labels: (op: string, skill: string) => string, end: number): LeanDriver {
  const list = effectiveRules(given);
  const { names } = model;
  const opOf = (id: string): number => {
    const i = names.ops.indexOf(id);
    return i >= 0 ? i : refuse(`operator ${id}`);
  };
  const controlled = model.i["controlled"]?.[0] as number;
  const skOp = model.i["skOp"] as Int32Array;
  const skSpec = model.i["skSpec"] as Int32Array;
  const heads: number[] = [];
  const finishers: number[] = [];
  names.skills.forEach((_, s) => {
    if (skOp[s] !== controlled || (model.i["skKind"] as Int32Array)[s] !== 0) return;
    if (skSpec[s] === 8) finishers.push(s);
    else if (skSpec[s] === 1 && !(model.i["skChainStep"] as Int32Array)[s]) heads.push(s);
  });

  const pressKeys: string[] = [];
  const keyOf = (op: string, cast: string) => {
    const k = `${op}:${cast}`;
    return pressKeys.includes(k) ? pressKeys.indexOf(k) : pressKeys.push(k) - 1;
  };
  const stepOf = (s: PolicyStep): Step => {
    const kind = CAST_KINDS[s.cast];
    if (kind === undefined) return refuse(`a ${s.cast} press`);
    if (kind < 0 && opOf(s.operator) !== controlled) return refuse("a basic attack of a teammate's");
    const op = opOf(s.operator);
    const shows = s.shows === undefined ? null : new Set(names.skills.flatMap((id, i) => (skOp[i] === op && labels(s.operator, id) === s.shows ? [i] : [])));
    return { op, kind, shows, key: keyOf(s.operator, s.cast) };
  };
  const opener = list.opener.map(stepOf);
  const rules = list.rules.map((r) => stepsOf(r).map(stepOf));

  // Cues.
  let iconUp = false;
  const lastPress = new Int32Array(64).fill(-1);
  const spLevels: number[] = [];
  const since: { key: number; frames: number }[] = [];
  let now = 0;
  const range = (r: { atLeast?: number; below?: number }) => {
    const [lo, hi] = [r.atLeast ?? -Infinity, r.below ?? Infinity];
    return (x: number) => x >= lo && x < hi;
  };
  // One icon answer per operator and frame: up, and the next to fire.
  const iconAt = new Int32Array(names.ops.length * 2).fill(-1);
  const iconWas = new Uint8Array(names.ops.length * 2);
  let stamp = 0;
  const icon = (op: number, up: boolean): boolean => {
    const i = op * 2 + (up ? 1 : 0);
    if (iconAt[i] !== stamp) {
      iconAt[i] = stamp;
      iconWas[i] = core.comboIcon(op, up ? "up" : "next") ? 1 : 0;
    }
    return iconWas[i] === 1;
  };
  const cueOf = (c: PolicyCue): Test => {
    if ("all" in c) {
      const parts = c.all.map(cueOf);
      return () => {
        for (let i = 0; i < parts.length; i++) if (!(parts[i] as Test)()) return false;
        return true;
      };
    }
    if ("any" in c) {
      const parts = c.any.map(cueOf);
      return () => {
        for (let i = 0; i < parts.length; i++) if ((parts[i] as Test)()) return true;
        return false;
      };
    }
    if ("not" in c) {
      const inner = cueOf(c.not);
      return () => !inner();
    }
    if ("combo" in c) {
      const op = opOf(c.combo);
      return () => icon(op, iconUp);
    }
    if ("ultimate" in c) {
      const op = opOf(c.ultimate);
      return () => core.ultimateReady(op);
    }
    if ("sp" in c) {
      const holds = range(c.sp);
      for (const v of [c.sp.atLeast, c.sp.below]) if (v !== undefined) spLevels.push(v);
      return () => holds(core.sp());
    }
    if ("buff" in c) {
      const owner = c.buff.operator;
      const def = names.buffs.findIndex((b) => b.owner === owner && b.id === c.buff.buff);
      if (def < 0) return refuse(`buff ${owner} ${c.buff.buff}`);
      return () => core.buffUp(def);
    }
    if ("staggered" in c) {
      const want = c.staggered;
      return () => core.staggered() === want;
    }
    if ("since" in c) {
      const key = keyOf(c.since.operator, c.since.cast);
      const frames = c.since.atLeast * FPS;
      since.push({ key, frames });
      return () => (lastPress[key] as number) < 0 || now - (lastPress[key] as number) >= frames;
    }
    return refuse(`cue ${Object.keys(c)[0]}`);
  };
  const readsIcon = (c: PolicyCue): boolean => ("all" in c ? c.all.some(readsIcon) : "any" in c ? c.any.some(readsIcon) : "not" in c ? readsIcon(c.not) : "combo" in c);
  const cues = list.rules.map((r) => cueOf(r.when));
  const icons = list.rules.map((r) => readsIcon(r.when));
  const delayKeys = ruleDelayKeys(list);
  const n = rules.length;
  const reaction = Math.round(POLICY_REACTION_SECONDS * FPS);
  const wait = Math.round(POLICY_WAIT_SECONDS * FPS);

  const onset = new Int32Array(n);
  const seen = new Int32Array(n);
  const draws = new Int32Array(n);
  const may = new Uint8Array(n);
  const pressFrame = new Int32Array(4096);
  const pressSkill = new Int32Array(4096);
  let fightSeed = 0;
  const delay = (i: number): number => {
    const u = policyDelay(fightSeed, delayKeys[i] as number, draws[i]!++);
    return Math.max(0, Math.round(reaction * (1 + POLICY_JITTER * (2 * u - 1))));
  };
  const SKIP = -2;
  const attack = (): number => {
    if (core.staggered() && !core.finisherUsed()) for (let i = 0; i < finishers.length; i++) if (core.startsNow(finishers[i]!)) return finishers[i]!;
    for (let i = 0; i < 2; i++) {
      const s = core.chainSkill(controlled, i);
      if (s >= 0 && core.startsNow(s)) return s;
    }
    for (let i = 0; i < heads.length; i++) if (core.startsNow(heads[i]!)) return heads[i]!;
    return -1;
  };
  /** The skill a step's press casts now, −1 not yet, SKIP a button that shows another skill. */
  const startable = (s: Step): number => {
    if (s.kind < 0) return attack();
    const skill = core.buttonSkill(s.op, s.kind);
    if (skill < 0) return -1;
    if (s.shows !== null && !s.shows.has(skill)) return SKIP;
    if (core.pressRing(skill) === 1) return -1;
    return core.startsNow(skill) ? skill : -1;
  };

  /** The ring of a step's press (core pressRing), 0 where its button shows none. */
  const ringed = new Set(names.skills.flatMap((_, s) => ((model.i["skRing"] as Int32Array)[s]! >= 0 ? [String(skOp[s]) + ":" + String((model.i["skKind"] as Int32Array)[s])] : [])));
  const ringOf = (s: Step): number => {
    if (!ringed.has(`${s.op}:${s.kind}`)) return 0;
    const skill = core.buttonSkill(s.op, s.kind);
    return skill < 0 ? 0 : core.pressRing(skill);
  };

  // The presses still to come: the opener, or the rest of the rule that fired.
  let queue: readonly Step[] = opener;
  let head = 0;
  let openerLeft = 0;
  let queuedAt = 0;

  function play(seed: number, attacks: Attacks): LeanRun {
    core.reset(seed, attacks);
    fightSeed = seed;
    onset.fill(-1);
    draws.fill(0);
    may.fill(0);
    lastPress.fill(-1);
    iconAt.fill(-1);
    stamp = 0;
    queue = opener;
    head = 0;
    openerLeft = opener.length;
    queuedAt = 0;
    let openerEnd = opener.length === 0 ? 0 : -1;
    let presses = 0;
    let givenUp = 0;
    const fired = new Int32Array(n);
    for (let frame = 0; frame <= end; ) {
      core.advance(frame);
      now = frame;
      stamp++;
      for (let i = 0; i < n; i++) {
        iconUp = icons[i]!;
        if (cues[i]!()) {
          if (onset[i] === -1) {
            onset[i] = frame;
            seen[i] = frame + delay(i);
          }
          iconUp = false;
          may[i] = !icons[i] || cues[i]!() ? 1 : 0;
        } else {
          onset[i] = -1;
          may[i] = 0;
        }
      }
      let pressed = false;
      for (let k = 0; k < 8; k++) {
        let skill = -1;
        while (head < queue.length && skill < 0) {
          const step = queue[head]!;
          const next = startable(step);
          if (next >= 0) {
            skill = next;
            lastPress[step.key] = frame;
          } else if (next === SKIP || frame - queuedAt >= wait) givenUp++;
          else break;
          head++;
          if (openerLeft > 0) openerLeft--;
          queuedAt = Math.max(queuedAt, frame);
        }
        if (openerEnd < 0 && openerLeft === 0) openerEnd = frame;
        if (skill < 0 && head >= queue.length) {
          // The operator whose press's ring a rule above waits for.
          let waiting = -1;
          for (let i = 0; i < n && skill < 0; i++) {
            if (onset[i] === -1 || may[i] === 0) continue;
            const steps = rules[i]!;
            const first = steps[0]!;
            const ring = first.kind < 0 ? 0 : ringOf(first);
            if (ring === 1) waiting = first.op;
            if (waiting === first.op || (frame < seen[i]! && ring !== 2)) continue;
            const next = startable(first);
            if (next < 0) continue;
            skill = next;
            lastPress[steps[0]!.key] = frame;
            fired[i]!++;
            onset[i] = frame;
            seen[i] = frame + 1 + delay(i);
            queue = steps;
            head = 1;
            queuedAt = frame;
          }
        }
        if (skill < 0) skill = attack();
        if (skill < 0) break;
        core.cast(skill);
        pressFrame[presses] = frame;
        pressSkill[presses] = skill;
        presses++;
        pressed = true;
      }
      if (frame === end) break;
      if (pressed) {
        frame++;
        continue;
      }
      let wake = core.nextChange(end, spLevels);
      for (let i = 0; i < n; i++) if (onset[i] !== -1 && seen[i]! > frame && seen[i]! < wake) wake = seen[i]!;
      if (head < queue.length && queuedAt + wait > frame) wake = Math.min(wake, queuedAt + wait);
      for (const c of since) {
        const at = Math.ceil(lastPress[c.key]! + c.frames);
        if (lastPress[c.key]! >= 0 && at > frame && at < wake) wake = at;
      }
      frame = wake;
    }
    core.advance(end);
    const from = Math.max(0, openerEnd);
    const perOperator = new Float64Array(names.ops.length);
    let total = 0;
    let first60 = 0;
    let after = 0;
    let [min, max, variance, m3] = [0, 0, 0, 0];
    const { log } = core;
    for (let i = 0, count = core.hits(); i < count; i++) {
      const x = log.exact[i]!;
      total += x;
      perOperator[log.op[i]!]! += x;
      const f = log.frame[i]!;
      if (f <= 60 * FPS) first60 += x;
      if (f <= from) continue;
      after += x;
      const p = log.chance[i]!;
      if (p === 0) {
        min += x;
        max += x;
        continue;
      }
      const low = log.low[i]!;
      const d = (x - low) / p;
      min += low;
      max += low + d;
      variance += p * (1 - p) * d * d;
      m3 += p * (1 - p) * (1 - 2 * p) * d * d * d;
    }
    return { total, perOperator, sustainedDps: end > from ? (after * FPS) / (end - from) : 0, first60, openerEnd: from, moments: { min, max, var: variance, m3 }, fired, givenUp, presses, pressFrame, pressSkill };
  }
  return { play };
}

function refuse(what: string): never {
  throw new Error(`the lean driver doesn't know ${what}`);
}
