// What the rule driver's player has noticed (docs/design/rules.md "Noticing"). The player notices things, not rules:
// each single condition a rule reads, and the button it presses. A press is called for while any rule for it holds in
// the game. From then on one draw says how long the player takes over each kind of thing: a thing that changed is taken
// for what it was until that long after its change. The press is made once, with things taken so, one of its rules asks
// for it. So a delay depends on what there is to see and not on how the list words it.

import type { PolicyCue, PolicyStep } from "./policy.ts";
import { leafClass, type CueClass } from "./policyplayer.ts";

/** A single thing the player notices. */
export interface Thing {
  /** A condition without `all`, `any` or `not` in it, or a button: whether it can be used and shows what the step wants. */
  readonly sight: PolicyCue | { readonly button: PolicyStep };
  readonly cls: CueClass;
  /** One press's own, looked at anew after each press of it: a button. */
  readonly anew?: true;
  /** A wait counted in the head: since which press (pressName), and how long it should be. */
  readonly count?: { readonly press: string; readonly seconds: number };
}

/** Whether a thing is so; `queued`: it is, but the press still waits (a combo's icon behind an older one). */
export type Seen = "no" | "yes" | "queued";

/** What a rule needs: a thing (its place in Noticing.things) or its absence, all of some, or any one of some. */
type Need = { readonly of: number; readonly absent: boolean } | { readonly all: readonly Need[] } | { readonly any: readonly Need[] };

/** How long the player takes, for a uniform draw (0–1) each. */
export interface Reactions {
  /** Frames from a thing changing to the player having noticed it. */
  readonly notices: (cls: CueClass, u: number) => number;
  /** Frames a wait of some seconds seems to take, counted in the head. */
  readonly counts: (seconds: number, u: number) => number;
}

/** The uniform draws: for a press that begins to be called for at a frame, the k-th time, by its stream; for a count from a press at a frame. */
export interface Draws {
  readonly called: (frame: number, stream: number, k: number) => number;
  readonly count: (press: string, at: number) => number;
}

/** A press's draws: the one taken as it began to be called for (null while no rule calls for it), and how many it took so far. */
interface Call {
  readonly draw: number | null;
  readonly taken: number;
}

/** What the player has noticed, kept from frame to frame (a fork of a run carries it: policy.ts PolicyFork). */
export interface Noticed {
  /** The player has just used a skill (or the fight starts): what that changed needs no noticing. */
  readonly acted: boolean;
  /** By thing: what it is, the frame it last changed at (−Infinity: nothing left to notice), and the frame its count ends at. */
  readonly seen: readonly Seen[];
  readonly since: readonly number[];
  readonly ends: readonly number[];
  readonly calls: readonly Call[];
}

/** One press (an operator's button), for every rule whose first press it is. */
interface Press {
  readonly name: string;
  /** The first rule that names it, and its stream of draws. */
  readonly rule: number;
  readonly stream: number;
  /** What its rules need, and the things they read. */
  readonly needs: Need[];
  readonly things: Set<number>;
  call: Call;
}

export const pressName = (s: { readonly operator: string; readonly cast: string }) => `${s.operator}:${s.cast}`;

/** The button a step presses, as a thing to notice. The attack input can always be used: only a press of it makes it new. */
function buttonOf({ operator, cast, shows }: PolicyStep): Thing {
  const cls = cast === "battle" ? "gauge" : cast === "ultimate" ? "ultimate" : "icon";
  return { sight: { button: { operator, cast, ...(shows === undefined ? {} : { shows }) } }, cls, anew: true };
}

export class Noticing {
  /** Everything the rules read, each once; with a rule where it is one press's own (a button, a count since the press was last made). */
  readonly things: { readonly thing: Thing; readonly rule?: number }[] = [];
  private readonly presses: Press[] = [];
  private readonly rules: { readonly press: Press; readonly need: Need }[] = [];
  private acted = true;
  private seen: Seen[] = [];
  private since: number[] = [];
  private ends: number[] = [];
  private frame = 0;
  private readonly player: Reactions;
  private readonly draws: Draws;

  /** `whole`: a rule's whole cue is one thing, noticed as a button is (the player who takes 0.3 s for every cue). */
  constructor(rules: readonly { readonly when: PolicyCue; readonly first: PolicyStep; readonly stream: number }[], player: Reactions, draws: Draws, whole = false) {
    this.player = player;
    this.draws = draws;
    rules.forEach(({ when, first, stream }, rule) => {
      const name = pressName(first);
      let press = this.presses.find((p) => p.name === name);
      if (!press) this.presses.push((press = { name, rule, stream, needs: [], things: new Set(), call: { draw: null, taken: 0 } }));
      const need: Need = whole ? this.place(press, { sight: when, cls: "icon", anew: true }, false) : { all: [this.needOf(press, when, false), this.place(press, buttonOf(first), false)] };
      press.needs.push(need);
      this.rules.push({ press, need });
    });
  }

  private needOf(press: Press, cue: PolicyCue, absent: boolean): Need {
    if ("not" in cue) return this.needOf(press, cue.not, !absent);
    if ("all" in cue || "any" in cue) {
      const parts = ("all" in cue ? cue.all : cue.any).map((c) => this.needOf(press, c, absent));
      return "all" in cue !== absent ? { all: parts } : { any: parts };
    }
    // A range is its two thresholds, each noticed as it is passed: said in pieces or as a whole, the same.
    const [kind, value] = Object.entries(cue)[0] as [string, { readonly atLeast?: number; readonly below?: number }];
    if (value.below !== undefined) {
      const { atLeast, below, ...of } = value;
      const from = (n: number) => ({ [kind]: { ...of, atLeast: n } }) as unknown as PolicyCue;
      return this.needOf(press, { all: [...(atLeast === undefined ? [] : [from(atLeast)]), { not: from(below) }] }, absent);
    }
    const count = "since" in cue ? { count: { press: pressName(cue.since), seconds: cue.since.atLeast } } : {};
    return this.place(press, { sight: cue, cls: leafClass(cue), ...count }, absent);
  }

  /** A thing's place, one for each different thing. */
  private place(press: Press, thing: Thing, absent: boolean): Need {
    const text = JSON.stringify(thing);
    const rule = thing.anew || text.includes('"finalStrikes"') ? press.rule : undefined;
    let of = this.things.findIndex((x) => x.rule === rule && JSON.stringify(x.thing) === text);
    if (of < 0) {
      of = this.things.push({ thing, ...(rule === undefined ? {} : { rule }) }) - 1;
      this.seen.push("no");
      this.since.push(-Infinity);
      this.ends.push(-Infinity);
    }
    press.things.add(of);
    return { of, absent };
  }

  /** Looks at everything at a frame: `see` says whether a thing is so now (never asked for a count, which is the player's own). */
  look(frame: number, see: (thing: Thing, rule?: number) => Seen): void {
    this.frame = frame;
    this.things.forEach(({ thing, rule }, k) => {
      const so = thing.count ? (frame >= (this.ends[k] as number) ? "yes" : "no") : see(thing, rule);
      if ((so === "no") !== (this.seen[k] === "no")) this.since[k] = thing.count || (this.acted && !thing.anew) ? -Infinity : frame;
      this.seen[k] = so;
    });
    this.acted = false;
    for (const p of this.presses) {
      const called = p.needs.some((n) => this.holds(n, true));
      if (called && p.call.draw === null) this.callFor(p, frame);
      if (!called && p.call.draw !== null) p.call = { draw: null, taken: p.call.taken };
    }
  }

  private callFor(p: Press, frame: number): void {
    p.call = { draw: this.draws.called(frame, p.stream, p.call.taken), taken: p.call.taken + 1 };
  }

  /**
   * The player presses a button. What a skill changes at once is known at once (a basic attack changes nothing at once).
   * The button's next use is a thing to notice from the next frame, unless the press was `planned` (an opener's).
   */
  pressed(step: PolicyStep, frame: number, planned = false): void {
    const name = pressName(step);
    if (step.cast === "battle" || step.cast === "combo" || step.cast === "ultimate") this.acted = true;
    this.things.forEach(({ thing: { count } }, k) => {
      if (count?.press === name) this.ends[k] = frame + this.player.counts(count.seconds, this.draws.count(name, frame));
    });
    const p = planned ? undefined : this.presses.find((x) => x.name === name);
    if (!p) return;
    for (const k of p.things) if (this.things[k]?.thing.anew) this.since[k] = frame + 1;
    // Still called for by what was last seen: a draw taken even if the next look finds otherwise.
    if (p.call.draw !== null) this.callFor(p, frame + 1);
  }

  /** Whether a need is met, things being `as` that says; `queued`: whatever its combo's place in the queue (a queued combo isn't its turn either: absent). */
  private meets(need: Need, as: (of: number) => Seen, queued: boolean): boolean {
    if ("any" in need) return need.any.some((n) => this.meets(n, as, queued));
    if ("all" in need) return need.all.every((n) => this.meets(n, as, queued));
    const so = as(need.of);
    return need.absent ? so !== "yes" : so === "yes" || (queued && so === "queued");
  }

  /** Whether a need holds in the game. */
  private holds(need: Need, queued: boolean): boolean {
    return this.meets(need, (of) => this.seen[of] as Seen, queued);
  }

  /** Whether it does by what the player takes things for, with a draw. */
  private believed(need: Need, draw: number): boolean {
    return this.meets(need, (of) => (this.noticedAt(of, draw) <= this.frame ? (this.seen[of] as Seen) : this.seen[of] === "no" ? "yes" : "no"), true);
  }

  /** The frame at which a thing's last change is noticed. */
  private noticedAt(of: number, draw: number): number {
    const since = this.since[of] as number;
    return since === -Infinity ? since : since + this.player.notices((this.things[of] as { thing: Thing }).thing.cls, draw);
  }

  /** Whether a rule may be followed: `off` while it doesn't hold (or its combo waits behind another), `waiting` until the player takes its press to be called for. */
  stateOf(rule: number): "off" | "waiting" | "seen" {
    const { press, need } = this.rules[rule] as (typeof this.rules)[number];
    if (!this.holds(need, false)) return "off";
    return press.needs.some((n) => this.believed(n, press.call.draw as number)) ? "seen" : "waiting";
  }

  /** The next frame at which the player notices something about a press called for, or a count ends; Infinity without one. */
  next(): number {
    let next = Infinity;
    const mark = (f: number) => {
      if (f > this.frame && f < next) next = f;
    };
    for (const { call, things } of this.presses) if (call.draw !== null) for (const k of things) mark(this.noticedAt(k, call.draw));
    this.ends.forEach(mark);
    return next;
  }

  /** The rules that start with this rule's press, itself among them. */
  samePress(rule: number): readonly number[] {
    const press = this.rules[rule]?.press;
    return this.rules.flatMap((r, i) => (r.press === press ? [i] : []));
  }

  take(): Noticed {
    return { acted: this.acted, seen: [...this.seen], since: [...this.since], ends: [...this.ends], calls: this.presses.map((p) => p.call) };
  }

  goOn({ acted, seen, since, ends, calls }: Noticed): void {
    this.acted = acted;
    this.seen = [...seen];
    this.since = [...since];
    this.ends = [...ends];
    this.presses.forEach((p, i) => (p.call = calls[i] as Call));
  }
}
