// What the rule driver's player has noticed (docs/design/rules.md "Noticing"). The player notices things, not rules: each
// single condition a rule reads is taken for what it was when last noticed, and a change is noticed a delay after it
// comes, by its cue class; so is the button a rule presses, once it can be used. A rule is followed when it holds and
// the player, by what has been noticed, takes its press to be called for. So its delay depends on what there is to see
// and not on how the list words it: said twice, or split in two by a condition, a rule asks for the same presses.

import type { PolicyCue, PolicyStep } from "./policy.ts";
import { leafClass, type CueClass } from "./policyplayer.ts";

/** A single thing the player notices. */
export interface Thing {
  /** A condition without `all`, `any` or `not` in it, or a button: whether it can be used and shows what the step wants. */
  readonly sight: PolicyCue | { readonly button: PolicyStep };
  readonly cls: CueClass;
  /** Noticed anew each time it comes up and after each press of it, and gone as soon as it is: a button. */
  readonly anew?: true;
  /** A wait counted in the head: since which press (pressName), and how long it should be. */
  readonly count?: { readonly press: string; readonly seconds: number };
}

/** Whether a thing is so; `queued`: it is, but the press still waits (a combo's icon behind an older one). */
export type Seen = "no" | "yes" | "queued";

/** What a rule needs: a thing (its place among its press's) or its absence, all of some, or any one of some. */
type Need = { readonly at: number; readonly absent: boolean } | { readonly all: readonly Need[] } | { readonly any: readonly Need[] };

/** How long the player takes, for a uniform draw (0–1) each. */
export interface Reactions {
  /** Frames from a thing changing to the player having noticed it. */
  readonly notices: (cls: CueClass, u: number) => number;
  /** Frames a wait of some seconds seems to take, counted in the head. */
  readonly counts: (seconds: number, u: number) => number;
  /** The fewest seconds it can seem to take. */
  readonly fewest: (seconds: number) => number;
}

/** What is noticed about one press. */
interface Watch {
  /** Glances taken so far, and the draw of the last. */
  readonly glances: number;
  readonly draw: number;
  /** By thing, what the player takes it for, and the frame from which the player will have noticed that it changed (Infinity: it hasn't). */
  readonly known: readonly boolean[];
  readonly turns: readonly number[];
}

/** What the player has noticed, kept from frame to frame (a fork of a run carries it: policy.ts PolicyFork). */
export interface Noticed {
  /** The player has just pressed something (or the fight starts): what that changed needs no noticing. */
  readonly acted: boolean;
  readonly presses: readonly Watch[];
}

/** One press (an operator's button), for every rule whose first press it is. */
interface Press {
  readonly name: string;
  /** Its stream of draws: that of the first rule that names it. */
  readonly stream: number;
  readonly rule: number;
  /** Its things, by their place in Noticing's. */
  readonly things: number[];
  glances: number;
  draw: number;
  known: boolean[];
  turns: number[];
}

export const pressName = (s: { readonly operator: string; readonly cast: string }) => `${s.operator}:${s.cast}`;

/** The button a step presses, as a thing to notice. The attack input can always be used: only a press of it makes it new. */
function buttonOf({ operator, cast, shows }: PolicyStep): Thing {
  const cls = cast === "battle" ? "gauge" : cast === "ultimate" ? "ultimate" : "icon";
  return { sight: { button: { operator, cast, ...(shows === undefined ? {} : { shows }) } }, cls, anew: true };
}

export class Noticing {
  /** Everything the rules read, each once, with the first rule of its press (a count since a rule was last followed is that press's own). */
  readonly things: { readonly thing: Thing; readonly rule: number }[] = [];
  private readonly presses: Press[] = [];
  /** By rule: its press and what it needs. */
  private readonly rules: { readonly press: Press; readonly need: Need }[] = [];
  private seen: readonly Seen[] = [];
  private acted = true;
  /** The draw of the glance taken at the frame looked at, for every press (never kept under `whole`). */
  private glance: number | null = null;
  private readonly whole: boolean;
  private readonly player: Reactions;
  /** The k-th draw of a stream; the draw for a count that runs from a press (pressName) made at a frame. */
  private readonly draws: { readonly glance: (stream: number, k: number) => number; readonly count: (press: string, at: number) => number };

  /** `whole`: a rule's whole cue is one thing, noticed as a button is (the player who takes 0.3 s for every cue). */
  constructor(rules: readonly { readonly when: PolicyCue; readonly first: PolicyStep; readonly stream: number }[], player: Reactions, draws: Noticing["draws"], whole = false) {
    this.player = player;
    this.draws = draws;
    this.whole = whole;
    rules.forEach(({ when, first, stream }, rule) => {
      const name = pressName(first);
      let press = this.presses.find((p) => p.name === name);
      if (!press) this.presses.push((press = { name, stream, rule, things: [], glances: 0, draw: 0, known: [], turns: [] }));
      this.rules.push({ press, need: whole ? this.place(press, { sight: when, cls: "icon", anew: true }, false) : { all: [this.needOf(press, when, false), this.place(press, buttonOf(first), false)] } });
    });
  }

  private needOf(press: Press, cue: PolicyCue, absent: boolean): Need {
    if ("not" in cue) return this.needOf(press, cue.not, !absent);
    if ("all" in cue || "any" in cue) {
      const parts = ("all" in cue ? cue.all : cue.any).map((c) => this.needOf(press, c, absent));
      return "all" in cue !== absent ? { all: parts } : { any: parts };
    }
    if ("since" in cue) {
      const { atLeast: seconds, ...from } = cue.since;
      return this.place(press, { sight: { since: { ...from, atLeast: this.player.fewest(seconds) } }, cls: "timer", count: { press: pressName(from), seconds } }, absent);
    }
    return this.place(press, { sight: cue, cls: leafClass(cue) }, absent);
  }

  /** A thing's place among its press's, one for each different thing. */
  private place(press: Press, thing: Thing, absent: boolean): Need {
    const id = (t: Thing, rule: number) => JSON.stringify([t, "finalStrikes" in t.sight ? rule : null]);
    let of = this.things.findIndex((x) => id(x.thing, x.rule) === id(thing, press.rule));
    if (of < 0) of = this.things.push({ thing, rule: press.rule }) - 1;
    let at = press.things.indexOf(of);
    if (at < 0) {
      at = press.things.push(of) - 1;
      press.known.push(false);
      press.turns.push(Infinity);
    }
    return { at, absent };
  }

  /** Looks at everything at a frame: `see` says whether a thing is so now. */
  look(frame: number, see: (thing: Thing, rule: number) => Seen, lastPress: ReadonlyMap<string, number>): void {
    const seen = this.things.map(({ thing, rule }) => see(thing, rule));
    this.seen = seen;
    this.glance = null;
    for (const p of this.presses) {
      // What needs no noticing first: a glance doesn't wait for it any more.
      p.things.forEach((of, i) => {
        const so = seen[of] !== "no";
        if ((p.turns[i] as number) <= frame) this.settle(p, i, !p.known[i]);
        const { anew, count } = this.thingOf(p, i);
        const counting = so && count && lastPress.has(count.press);
        if (so === p.known[i] || (anew ? !so : this.acted && !counting)) this.settle(p, i, so);
      });
      p.things.forEach((of, i) => {
        if ((seen[of] !== "no") === p.known[i] || p.turns[i] !== Infinity) return;
        this.notice(p, i, frame, lastPress);
        if ((p.turns[i] as number) <= frame) this.settle(p, i, !p.known[i]);
      });
    }
    this.acted = false;
  }

  private settle(p: Press, i: number, known: boolean): void {
    p.known[i] = known;
    p.turns[i] = Infinity;
  }

  /** The player presses a button: its next use is a thing to notice from the next frame, unless the press was `planned` (an opener's). */
  pressed(step: PolicyStep, frame: number, lastPress: ReadonlyMap<string, number>, planned = false): void {
    this.acted = true;
    this.glance = null;
    const p = planned ? undefined : this.presses.find((x) => x.name === pressName(step));
    if (!p) return;
    const again = p.things.flatMap((of, i) => (this.thingOf(p, i).anew ? [{ i, so: this.seen[of] !== "no" }] : []));
    for (const { i } of again) this.settle(p, i, false);
    for (const { i, so } of again) if (so) this.notice(p, i, frame + 1, lastPress);
  }

  /**
   * Thing `i` of a press has changed at a frame: when the player will have noticed. What changes at one moment is taken in
   * by one glance, one draw for every press: else presses waiting for the same SP would race, the lucky one first and not
   * the list's. So is what changes while something else about the press is still being noticed: two wordings of nearly the
   * same cue would race too. A counted wait is no glance: it can go on for long.
   */
  private notice(p: Press, i: number, frame: number, lastPress: ReadonlyMap<string, number>): void {
    const looking = p.turns.some((f, j) => f !== Infinity && f >= frame && this.thingOf(p, j).count === undefined);
    if (!looking) {
      const draw = this.draws.glance(p.stream, p.glances++);
      p.draw = this.glance ?? draw;
      if (!this.whole) this.glance = p.draw;
    }
    const { cls, count } = this.thingOf(p, i);
    const noticed = frame + this.player.notices(cls, p.draw);
    const counting = count && lastPress.get(count.press);
    p.turns[i] = count && counting !== undefined ? Math.max(noticed, counting + this.player.counts(count.seconds, this.draws.count(count.press, counting))) : noticed;
  }

  private thingOf(p: Press, i: number): Thing {
    return (this.things[p.things[i] as number] as (typeof this.things)[number]).thing;
  }

  /**
   * Whether a rule may be followed: `off` while it doesn't hold (or its combo waits behind another), `waiting` until the
   * player takes its press to be called for, by this rule or by one of the press's that has just stopped holding.
   */
  stateOf(rule: number): "off" | "waiting" | "seen" {
    const { press, need } = this.rules[rule] as (typeof this.rules)[number];
    if (!this.holds(press, need)) return "off";
    return this.believed(press, need) || this.rules.some((r) => r.press === press && this.believed(press, r.need) && !this.holds(press, r.need)) ? "seen" : "waiting";
  }

  /** Whether a need holds in the game. What the player counts in the head is only there. */
  private holds(p: Press, need: Need): boolean {
    if ("any" in need) return need.any.some((n) => this.holds(p, n));
    if ("all" in need) return need.all.every((n) => this.holds(p, n));
    if (this.thingOf(p, need.at).count) return this.believed(p, need);
    return this.seen[p.things[need.at] as number] === (need.absent ? "no" : "yes");
  }

  /** Whether it does by what the player has noticed. */
  private believed(p: Press, need: Need): boolean {
    if ("any" in need) return need.any.some((n) => this.believed(p, n));
    if ("all" in need) return need.all.every((n) => this.believed(p, n));
    return p.known[need.at] !== need.absent;
  }

  /** The next frame at which the player notices something; Infinity without one. */
  next(): number {
    return this.presses.reduce((f, p) => Math.min(f, ...p.turns), Infinity);
  }

  /** The rules that start with this rule's press, itself among them. */
  samePress(rule: number): readonly number[] {
    const press = this.rules[rule]?.press;
    return this.rules.flatMap((r, i) => (r.press === press ? [i] : []));
  }

  take(): Noticed {
    return { acted: this.acted, presses: this.presses.map(({ glances, draw, known, turns }) => ({ glances, draw, known: [...known], turns: [...turns] })) };
  }

  goOn({ acted, presses }: Noticed): void {
    this.acted = acted;
    this.presses.forEach((p, i) => {
      const { glances, draw, known, turns } = presses[i] as Watch;
      Object.assign(p, { glances, draw, known: [...known], turns: [...turns] });
    });
  }
}
