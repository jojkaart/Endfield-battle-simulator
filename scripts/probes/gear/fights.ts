// A team's fights on the lean core for the gear probes (round 104): the plain team or one with free Ultimate Gain
// Efficiency or other pieces, played by a rule list from both starts on common seeds, with what a question about
// ultimates coming together asks: how fast each bar fills, the casts, and how much of the main damage dealer's
// ultimate lands under a teammate's ultimate buff. And the lists that open such a window on purpose.
//
//   A library: ultimate-window.ts and team-gear.ts beside it run it.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Attr, FPS, resolveRuleList, type Build, type GameData, type GearData, type PlayerProfile, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compileFight, compileRules, energyAtStart, type CompiledFight, type Report, type Run } from "@efsim/lean";
import { gearProbes, playSettings, probePiece, seedJobs } from "../../../packages/cli/src/diagnose.ts";
import { printHelp } from "../../usage.ts";

export type Fight = Omit<TimelineScenario, "rotation">;
const SECONDS = 300;

export const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
export const pct = (x: number, d = 1): string => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)}%`;

/** The game's own Ultimate Gain Efficiency line (the T4 pieces' median). */
export function efficiencyLine(data: GameData): { readonly slot: number; readonly target: number; readonly value: number } {
  const p = gearProbes(data).find((x) => x.attr === Attr.UltimateSpGainScalar);
  if (!p) throw new Error("no efficiency line in the game's gear");
  return p;
}

/** The game data and the team with each operator's extra efficiency (in lines) worn as a synthetic piece. */
export function withLines(data: GameData, team: readonly Build[], lines: readonly number[]): { readonly data: GameData; readonly team: readonly Build[] } {
  const { slot, target, value } = efficiencyLine(data);
  const extra: Record<string, GearData> = {};
  const worn = team.map((b, i) => {
    const n = lines[i] ?? 0;
    if (n === 0) return b;
    const p = probePiece({ key: `lines:${n.toFixed(5)}`, label: "", attr: Attr.UltimateSpGainScalar, slot, target, value: n * value });
    extra[p.id] = p;
    return { ...b, gear: [...b.gear, { id: p.id, artifice: [0, 0, 0] as const }] };
  });
  return { data: { ...data, gear: { ...data.gear, ...extra } }, team: worn };
}

/** What a setup and a list come to over the seeds, both starts together where nothing else is said. */
export interface Played {
  /** Sustained DPS per seed, the mean of the starts. */
  readonly perSeed: readonly number[];
  readonly perStart: readonly (readonly number[])[];
  /** By operator: seconds in which the energy given fills the bar once (what a full bar loses counted), casts a minute. */
  readonly fill: readonly number[];
  readonly perMinute: readonly number[];
  /** The main damage dealer's ultimate: DPS, and the share of it under the buff asked for. */
  readonly mainUltimate: number;
  readonly underBuff: number;
}

export interface Watched {
  /** The main damage dealer, and the buff (its owner and id) its ultimate is wanted under. */
  readonly main: string;
  readonly owner: string;
  readonly buff: string;
}

/** A team in one gear: a compiled fight per start. */
export class Setup {
  readonly team: readonly Build[];
  private readonly starts: readonly { readonly fight: CompiledFight; readonly core: LeanCore; readonly energy: readonly number[] }[];

  constructor(data: GameData, starts: readonly Fight[], team: readonly Build[]) {
    this.team = team;
    this.starts = starts.map((s) => {
      const scenario = { ...s, team } as Fight;
      const { settings } = playSettings(data, scenario, { seconds: SECONDS });
      const job = seedJobs(scenario, { opener: [], rules: [] }, settings, 1)[0] as { readonly scenario: Fight };
      const fight = compileFight(data, { ...job.scenario, rotation: [] });
      return { fight, core: new LeanCore(fight.model), energy: energyAtStart(fight.names, scenario) };
    });
  }

  /** `watch`: how many of the first seeds are looked at landing by landing (Played.underBuff). */
  play(list: RuleList, player: PlayerProfile | undefined, seeds: number, first: number, watched?: Watched, watch = 8): Played {
    const at = Array.from({ length: seeds }, (_, i) => first + i);
    const frames = SECONDS * FPS;
    const names = (this.starts[0] as (typeof this.starts)[number]).fight.names;
    const all: { readonly report: Report; readonly start: number; readonly seed: number }[] = [];
    const perStart = this.starts.map(({ fight, core, energy }, start) => {
      const rules = compileRules(fight.names, list, player ?? null);
      return core.play(at, { rules }, { energy, record: true }).map((report, i) => {
        all.push({ report, start, seed: at[i] as number });
        const run = report.run as Run;
        const from = run.openerEnd ?? 0;
        return ((report.statistics.damage - run.damageInOpener) * FPS) / (frames - from);
      });
    });
    const n = all.length;
    const isUltimate = (skill: number | null, op: number) => skill !== null && names.skills[skill]?.operator === op && /ultimate_skill/.test(names.skills[skill].id);
    const fill = names.operators.map((_, op) => (SECONDS * (names.energyMax[op] as number)) / mean(all.map(({ report }) => (report.statistics.record?.energy ?? []).reduce((a, given) => a + (given.to === op ? given.amount : 0), 0))));
    const perMinute = names.operators.map((_, op) => all.reduce((a, { report }) => a + (report.run as Run).presses.filter(([, s]) => isUltimate(s, op)).length, 0) / n / (SECONDS / 60));
    let mainUltimate = 0;
    let under = 0;
    let seen = 0;
    if (watched) {
      const own = names.hits.map((h) => h.operator === watched.main && /ultimate_skill/.test(h.skillId));
      const buff = names.buffs.findIndex((b) => b.owner === watched.owner && b.id === watched.buff);
      if (buff < 0) throw new Error(`no buff ${watched.owner}:${watched.buff}`);
      mainUltimate = mean(all.map(({ report }) => report.statistics.hits.reduce((a, t, i) => a + (own[i] ? t.damage : 0), 0))) / SECONDS;
      for (const { report, start, seed } of all.filter((x) => x.seed < first + watch)) {
        const { core, energy } = this.starts[start] as (typeof this.starts)[number];
        const { presses } = report.run as Run;
        const landings = (core.playOne(seed, { presses }, { energy, record: true }).statistics.record?.landings ?? []).filter((l) => "hit" in l.source && own[l.source.hit]);
        const look = [...new Set(landings.map((l) => Math.max(0, l.frame - 1)))].sort((a, b) => a - b);
        const { buffs } = core.playOne(seed, { presses, buffsAt: look }, { energy });
        for (const l of landings) {
          seen += l.damage;
          if (buffs[look.indexOf(Math.max(0, l.frame - 1))]?.some((b) => b.buff === buff && b.kept_by === null && b.ends >= l.frame)) under += l.damage;
        }
      }
    }
    return { perSeed: at.map((_, i) => mean(perStart.map((s) => s[i] as number))), perStart, fill, perMinute, mainUltimate, underBuff: seen > 0 ? under / seen : 0 };
  }
}

const ready = (operator: string): PolicyCue => ({ ultimate: operator });
const all = (...cues: readonly PolicyCue[]): PolicyCue => ({ all: cues });
const not = (cue: PolicyCue): PolicyCue => ({ not: cue });
const ult = (operator: string): PolicyStep => ({ operator, cast: "ultimate" });

/**
 * A list's versions that open one window on purpose: `buffer`'s ultimate (the Amp) and `main`'s in it, `others`' first.
 * The list's own rules for these four ultimates are replaced, its other rules stay. `when`: what must hold besides for
 * the main damage dealer's (the list's own condition).
 */
export function windowLists(list: RuleList, main: string, buffer: string, others: readonly string[], when: PolicyCue, name: (operator: string) => string): Map<string, RuleList> {
  const isUltimateOf = (r: PolicyRule, op: string) => { const s = [r.do].flat()[0] as PolicyStep; return s.operator === op && s.cast === "ultimate"; };
  const own = (op: string) => list.rules.filter((r) => isUltimateOf(r, op));
  const rest = list.rules.filter((r) => ![main, buffer, ...others].some((op) => isUltimateOf(r, op)));
  // SP kept for the window: while the main damage dealer's ultimate waits, its battle skill only near the cap.
  const save = rest.map((r) => { const s = [r.do].flat(); return s.length === 1 && s[0]?.operator === main && s[0].cast === "battle" ? { ...r, when: all(r.when, { any: [not(ready(main)), { sp: { atLeast: 250 } }] }) } : r; });
  const [first, second] = others as [string, string];
  const pair = [ready(buffer), ready(main)];
  const four = all(...pair, ...others.map(ready), when);
  const after = (cue: PolicyCue): PolicyRule => ({ when: all(ready(main), cue), do: ult(main) });
  const gauge = after({ energy: { operator: buffer, below: 50 } });
  const justPressed = after(not({ since: { operator: buffer, cast: "ultimate", atLeast: 15 } }));
  const allFour: PolicyRule = { when: four, do: [ult(first), ult(second), ult(buffer)] };
  const together: PolicyRule = { when: all(...pair, when), do: [ult(buffer), ult(main)] };
  const beside = (op: string): PolicyRule => ({ when: all(ready(op), ...pair, when), do: ult(op) });
  const trio = (op: string): PolicyRule => ({ when: all(ready(op), ...pair, when), do: [ult(op), ult(buffer), ult(main)] });
  const low = (op: string): PolicyCue => ({ energy: { operator: op, below: 60 } });
  const close: readonly PolicyRule[] = [together, { when: all(ready(buffer), low(main)), do: ult(buffer) }, { when: all(ready(main), when, low(buffer)), do: ult(main) }, ...others.map((op): PolicyRule => ({ when: all(ready(op), low(main)), do: ult(op) }))];
  const of = (...rules: readonly (readonly PolicyRule[])[]): RuleList => ({ ...list, opener: [], rules: rules.flat() });
  return new Map([
    ["all four, by the gauge", of([allFour, gauge], rest)],
    ["all four, by the time", of([allFour, justPressed], rest)],
    ["all four, SP kept", of([allFour, gauge], save)],
    ["the pair, supports before", of(others.map(beside), [together], rest)],
    ["the pair, supports free", of([together], ...others.map(own), rest)],
    [`three with ${name(second)}`, of([trio(second)], own(first), rest)],
    [`three with ${name(first)}`, of([trio(first)], own(second), rest)],
    ["the pair where close", of(others.map(beside), close, rest)],
  ]);
}

/** The lists as they resolve for the team. */
export const resolvedLists = (data: GameData, team: readonly Build[], lists: ReadonlyMap<string, RuleList>): Map<string, RuleList> => new Map([...lists].map(([k, l]) => [k, resolveRuleList(data, team.map((b) => b.operator), l)]));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) printHelp(["--help"], import.meta.url);
