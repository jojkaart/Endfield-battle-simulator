// Lists that wait for each other's ultimates, made from a list and the kits' data (docs/design/gear.md "Ultimates
// ready together"; round 104, the owner's idea: gear the team so that its ultimates come ready together). A teammate's
// ultimate that buffs the main damage dealer's (Si's Cryo and Heat Amp on Rossi's Heat ultimate) pays most pressed
// right before it, which a list may never do: pressing each as it comes ready is worth more until the gear brings them
// ready together, and that gear is worth little until the list waits. So neither the gear ascent nor the list search
// finds the two from a list that doesn't wait: the gear loop starts from these lists too.

import { FPS, allActions, applies, applyBuff, describeRule, init, kitBuffSeconds, planContext, resolveRuleList, situationAt, timingOf, triggerSkillId, type GameData, type KitBuff, type PolicyCue, type PolicyRule, type PolicyStep, type ResolvedRuleList, type RuleList, type TimelineContext, type TimelineScenario } from "@efsim/engine";

/** A teammate whose ultimate gives the main damage dealer's ultimate hits something. */
export interface UltimateGiver {
  readonly operator: string;
  /** The kit buffs that reach those hits. */
  readonly buffs: readonly string[];
  /** The longest of them, in seconds. */
  readonly seconds: number;
}

export interface WaitingList {
  /** The teammates whose ultimates wait for the main damage dealer's, in the order they are pressed. */
  readonly givers: readonly string[];
  readonly text: string;
  readonly list: ResolvedRuleList;
}

export interface WaitingLists {
  readonly givers: readonly UltimateGiver[];
  readonly lists: readonly WaitingList[];
  /** The sets of givers no list was made for, or whose list isn't tried, and why. */
  readonly left: readonly string[];
}

/** The kit buffs an ultimate of `operator` applies (its hits, its kit's triggers on its cast), with the skill their values read and the application's own seconds. */
function givenBy(ctx: TimelineContext, operator: string): { readonly buff: KitBuff; readonly skill: string; readonly cast: string; readonly duration?: NonNullable<KitBuff["duration"]> }[] {
  const kit = ctx.kits.get(operator);
  if (!kit) return [];
  const buff = (id: string) => kit.buffs.find((b) => b.id === id);
  const out: { buff: KitBuff; skill: string; cast: string; duration?: NonNullable<KitBuff["duration"]> }[] = [];
  const add = (x: { readonly buff: string; readonly duration?: KitBuff["duration"] }, skill: string, cast: string) => {
    const b = buff(x.buff);
    if (b) out.push({ buff: b, skill, cast, ...(x.duration !== undefined ? { duration: x.duration } : {}) });
  };
  for (const s of kit.skills.filter((x) => x.kind === "ultimate")) {
    for (const h of s.hits) for (const b of h.buffs ?? []) add(b, s.skillId, s.skillId);
    for (const t of kit.triggers) if (t.on.event === "cast" && (t.on.skills ?? []).includes(s.skillId)) for (const a of allActions(t.do)) if (a.kind === "buff") add(a, triggerSkillId(operator, t), s.skillId);
  }
  return out;
}

/**
 * The teammates whose ultimate gives a team buff or an enemy debuff that `main`'s ultimate hits could read, the longest
 * first (pressed first, it still holds when the last one is). Read from the kits, not from a fight: where the two
 * ultimates never overlap, a fight's hits don't show it. A condition on the target or a Stagger counts as met, a value
 * is the opening state's (no Vulnerable stacks); a buff the build's potential doesn't unlock (0 s) is none.
 */
export function ultimateGivers(data: GameData, scenario: Omit<TimelineScenario, "rotation">, main: string): UltimateGiver[] {
  const ctx = planContext(data, scenario);
  const opening = init(ctx);
  const hits = (ctx.kits.get(main)?.skills ?? []).filter((s) => s.kind === "ultimate").flatMap((s) => s.hits.filter((h) => h.scale.length > 0));
  const reaches = (m: Parameters<typeof applies>[0]) => m.value !== 0 && hits.some((h) => applies(m, { element: h.element, skillType: h.damageType === "none" ? null : h.damageType, kind: h.damageType, staggered: true }));
  const out: UltimateGiver[] = [];
  for (const build of scenario.team) {
    const panel = ctx.panels.get(build.operator);
    if (build.operator === main || !panel) continue;
    const buffs = new Map<string, number>();
    const situation = situationAt(ctx, build.operator, opening, 0);
    for (const { buff, skill, cast, duration } of givenBy(ctx, build.operator)) {
      if (buff.target === "self") continue;
      const lasts = kitBuffSeconds(ctx.data, build, panel, skill, buff, duration, situation);
      // One that ends with its cast (Akekuri's team ATK) lasts as long as that.
      const seconds = buff.endsWithCast ? Math.min(lasts, timingOf(ctx, cast).durationFrames / FPS) : lasts;
      if (seconds > 0 && applyBuff(ctx.data, build, panel, skill, { ...buff, duration: seconds }, 0, situation)?.modifiers.some(reaches)) buffs.set(buff.id, Math.max(buffs.get(buff.id) ?? 0, seconds));
    }
    if (buffs.size > 0) out.push({ operator: build.operator, buffs: [...buffs.keys()], seconds: Math.max(...buffs.values()) });
  }
  return out.sort((a, b) => b.seconds - a.seconds);
}

const stepsOf = (r: PolicyRule): readonly PolicyStep[] => [r.do].flat() as PolicyStep[];
const pressesUltimateOf = (r: PolicyRule, op: string) => stepsOf(r).some((s) => s.operator === op && s.cast === "ultimate");
const partsOf = (cue: PolicyCue): readonly PolicyCue[] => ("all" in cue ? cue.all.flatMap(partsOf) : [cue]);
const together = (cues: readonly PolicyCue[]): PolicyCue => (cues.length === 1 ? (cues[0] as PolicyCue) : { all: cues });

/** Every set of `xs` but the empty one, in their order. */
const subsets = <T>(xs: readonly T[]): T[][] => xs.reduce<T[][]>((sets, x) => [...sets, ...sets.map((s) => [...s, x])], [[]]).filter((s) => s.length > 0);

/**
 * The list with these givers' ultimates waiting for the main damage dealer's: once all are ready (and what the list
 * asks besides for the main damage dealer's holds), the givers' and then the main damage dealer's, in the place of the first of
 * their own rules. Every other rule stays, a giver's outside the set too. A string: why there is none.
 */
export function waitingList(data: GameData, list: RuleList, main: string, givers: readonly string[]): RuleList | string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const all = [...givers, main];
  const mine = list.rules.filter((r) => all.some((op) => pressesUltimateOf(r, op)));
  const without = all.find((op) => !mine.some((r) => pressesUltimateOf(r, op)));
  if (without) return `the list has no rule for ${name(without)}'s ultimate`;
  if (mine.some((r) => all.filter((op) => pressesUltimateOf(r, op)).length > 1)) return "the list already presses two of these ultimates in one rule";
  const longer = mine.find((r) => stepsOf(r).length > 1);
  if (longer) return `the list presses one of these ultimates together with something else (${describeRule(data, longer, list.sets)})`;
  if (new Set(mine.map((r) => r.set)).size > 1) return "the list presses these ultimates in different rule sets";
  const ready = (op: string): PolicyCue => ({ ultimate: op });
  const isReady = (cue: PolicyCue) => "ultimate" in cue && all.includes(cue.ultimate);
  const asked = mine.filter((r) => pressesUltimateOf(r, main)).map((r) => partsOf(r.when).filter((c) => !isReady(c)));
  // Several rules for it: any of what they ask; one that asks nothing more leaves nothing to ask.
  const besides: readonly PolicyCue[] = asked.some((c) => c.length === 0) ? [] : asked.length === 1 ? (asked[0] as readonly PolicyCue[]) : [{ any: asked.map(together) }];
  const press = (op: string): PolicyStep => ({ operator: op, cast: "ultimate" });
  const set = mine[0]?.set;
  const inSet = set !== undefined ? { set } : {};
  const last = givers.at(-1) as string;
  // A rule is three presses at most: with three givers the main damage dealer's is a rule of its own.
  const rules: PolicyRule[] =
    all.length <= 3
      ? [{ when: together([...all.map(ready), ...besides]), do: all.map(press), ...inSet }]
      : [
          { when: together([...all.map(ready), ...besides]), do: givers.map(press), ...inSet },
          { when: together([ready(main), { energy: { operator: last, below: 50 } }]), do: press(main), note: `Right after ${name(last)}'s ultimate (the gauge has just emptied).`, ...inSet },
        ];
  const at = list.rules.indexOf(mine[0] as PolicyRule);
  return { ...list, rules: list.rules.flatMap((r, i) => (i === at ? rules : mine.includes(r) ? [] : [r])) };
}

/** The waiting lists of a list: one for each set of the givers, as they resolve for the team. */
export function waitingLists(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, main: string): WaitingLists {
  const ops = scenario.team.map((b) => b.operator);
  const given = resolveRuleList(data, ops, list);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const givers = ultimateGivers(data, scenario, main);
  const lists: WaitingList[] = [];
  const left: string[] = [];
  for (const set of subsets(givers.map((g) => g.operator))) {
    const names = set.map(name).join(" and ");
    const made = waitingList(data, given, main, set);
    if (typeof made === "string") left.push(`${names}: ${made}`);
    else lists.push({ givers: set, text: `${names} ${set.length === 1 ? "waits" : "wait"} for ${name(main)}'s ultimate`, list: resolveRuleList(data, ops, made) });
  }
  return { givers, lists, left };
}
