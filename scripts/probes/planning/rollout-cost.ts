// Rollouts on the lean core beside the old engine's (round 111, docs/design/rules.md "Rollouts on the lean core"): what one
// costs, whether both say the same of it, and the edits a search reads from them.
//
// Usage: node scripts/probes/planning/rollout-cost.ts [--core <folder>] [--team <scenario>] [--rules <file>]
//          [--player tight|logs|casual] [--seed n] [--list] [--edits n [--old] [--find <words>]… [--draws n]]
//   --core    the folder of a copy whose core has the rollouts (default this tree). Until the round's code is in:
//             node scripts/at-commit.ts e0d030ed --patch docs/tried/2026-12-23-rollouts-on-the-core.diff prints one
//   --team    a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri), and its
//             -zero companion where there is one
//   without --edits: one fight a start, at the old engine's own moments, each rollout played by both (half a minute)
//   --list    each rollout on which the two differ by over 0.01% of the fight
//   --edits   n fights a start, sampled as planned from the core's own runs: the time each part takes, and the edits; with
//             --old those of the old engine's rollouts too, on the same seeds (some 25 s a fight)
//   --find    whether an edit whose text has these words is proposed, on --draws sets of fights (default 1): from all
//             moments, from the rules' firings alone, from the moments between them alone, from half the firings
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buttonSkills, describeStep, proposeRules, resolveRuleList, rolloutCues, rulesScenario, sampleDeviations, SAMPLE_DEFAULTS, stepsOf, type DeviationSample, type GameData, type PlayerProfile, type PolicyCue, type PolicyStep, type RuleList, type RuleProposal, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import type { FightRecord, LeanCore, MadePress, Run } from "@efsim/lean";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { TEAM } from "../../lean.ts";
import { printHelp } from "../../usage.ts";

type Lean = typeof import("@efsim/lean");
/** What a core with the rollouts tells of a frame. */
interface Moment {
  readonly cues: readonly boolean[];
  readonly damages: readonly (readonly number[] | null)[];
}
type Other = { readonly follow: number } | { readonly holdBack: readonly [rule: number, frames: number] };

const FPS = 30;
const HOLD = (SAMPLE_DEFAULTS.holds[0] as number) * FPS;
const HORIZONS = SAMPLE_DEFAULTS.horizons.map((seconds) => seconds * FPS);
const LAST = HORIZONS.at(-1) as number;
const RECENT = 5 * FPS;

/** CPU of a call in ms, the least of some. */
function timed<T>(play: () => T, times = 1): { readonly ms: number; readonly got: T } {
  const once = () => {
    const before = process.cpuUsage();
    const got = play();
    const { user, system } = process.cpuUsage(before);
    return { ms: (user + system) / 1000, got };
  };
  return Array.from({ length: times }, once).reduce((least, one) => (one.ms < least.ms ? one : least));
}

/** A team's fight, its list and every button to try. */
class Rollouts {
  readonly cues: readonly PolicyCue[];
  readonly steps: readonly PolicyStep[];
  readonly list: RuleList;
  private readonly core: LeanCore;
  private readonly plain: object;
  /** With a rule nobody follows by himself for each step: how a press the list may not have is asked for. */
  private readonly longer: object;
  private readonly pool: object;
  private readonly skills: readonly { readonly operator: string; readonly id: string }[];

  constructor(lean: Lean, data: GameData, scenario: TimelineScenario, list: RuleList, player: PlayerProfile | null) {
    const { model, names, ctx } = lean.compileFight(data, scenario);
    const team = names.operators;
    this.list = list;
    this.cues = rolloutCues(data, team);
    this.steps = team.flatMap((operator) => (["battle", "combo", "ultimate"] as const).flatMap((cast) => {
      const labels = [...new Set(buttonSkills(ctx, operator, cast).map((skill) => skill.label ?? skill.skillId))];
      return labels.map((shows): PolicyStep => ({ operator, cast, ...(labels.length > 1 ? { shows } : {}) }));
    }));
    this.skills = names.skills.map((skill) => ({ operator: team[skill.operator] as string, id: skill.id }));
    this.labels = new Map(team.flatMap((operator) => (["battle", "combo", "ultimate"] as const).flatMap((cast) => buttonSkills(ctx, operator, cast).map((skill) => [`${operator}:${skill.skillId}`, this.steps.find((step) => step.operator === operator && step.cast === cast && (step.shows === undefined || step.shows === (skill.label ?? skill.skillId))) as PolicyStep]))));
    this.core = new lean.LeanCore(model);
    const attack: PolicyStep = { operator: team[names.controlled] as string, cast: "basic" };
    const compiled = (rules: RuleList["rules"], opener = list.opener) => lean.compileRules(names, { ...list, opener, rules }, player);
    this.plain = compiled(list.rules);
    this.longer = compiled([...list.rules, ...this.steps.map((step) => ({ when: { any: [] }, do: step }))]);
    this.pool = lean.compileRules(names, { opener: [], rules: this.cues.map((when) => ({ when, do: attack })) }, null);
  }

  private readonly labels: ReadonlyMap<string, PolicyStep>;

  run(seed: number) {
    const { statistics, run } = this.core.playOne(seed, { rules: this.plain }, { record: true });
    return { total: statistics.damage, run: run as Run, landings: (statistics.record as FightRecord).landings };
  }

  /** The damage of the list's fight with the rules nobody follows. */
  longerRun(seed: number): number {
    return this.core.playOne(seed, { rules: this.longer }).statistics.damage;
  }

  play(seed: number, moments: readonly (readonly [frame: number, others: readonly Other[]])[], horizons: readonly number[] = HORIZONS): readonly Moment[] {
    const by = { tries: { list: this.longer, cues: this.pool, moments, horizons } };
    return (this.core.playOne(seed, by as never) as unknown as { readonly moments: readonly Moment[] }).moments;
  }

  follow(step: PolicyStep): Other {
    return { follow: this.list.rules.length + this.steps.findIndex((x) => JSON.stringify(x) === JSON.stringify(step)) };
  }

  stepOf([, skill]: MadePress): PolicyStep | undefined {
    const made = skill === null ? undefined : this.skills[skill];
    return made && this.labels.get(`${made.operator}:${made.id}`);
  }
}

/** By horizon, what the list's own fight has dealt then. */
function damageAt(landings: FightRecord["landings"], frames: readonly number[]): number[] {
  return frames.map((frame) => landings.reduce((sum, landing) => (landing.frame <= frame ? sum + landing.damage : sum), 0));
}

const gainOf = (damage: readonly number[], base: readonly number[], total: number) => damage.reduce((sum, x, i) => sum + x - (base[i] as number), 0) / damage.length / total;

/** The planned sampling of one fight: the moments from the presses of the list's own run, then everything in one call. */
function sample(rollouts: Rollouts, seed: number, frames: number, fight: string): { readonly samples: DeviationSample[]; readonly runMs: number; readonly triesMs: number } {
  const { list, steps } = rollouts;
  const own = timed(() => rollouts.run(seed));
  const { total, run, landings } = own.got;
  const from = run.openerEnd ?? frames;
  const fired = new Map<number, number>();
  const seen = new Set<number>();
  for (const [frame, , step] of run.presses) {
    if (step && step[1] === 0 && !seen.has(frame) && frame > from && frame < frames - LAST) fired.set(frame, step[0]);
    seen.add(frame);
  }
  const between = Array.from({ length: Math.ceil((frames - LAST - from) / (SAMPLE_DEFAULTS.sample * FPS)) }, (_, i) => from + 1 + i * SAMPLE_DEFAULTS.sample * FPS).filter((frame) => !fired.has(frame));
  const nth = new Map<number, number>();
  const moments = [...[...fired].map(([frame, rule]) => ({ frame, rule: rule as number | null, weight: 1 })), ...between.map((frame) => ({ frame, rule: null, weight: 1 }))]
    .sort((a, b) => a.frame - b.frame)
    .flatMap((moment) => {
      if (moment.rule === null) return [moment];
      const n = [...fired.values()].filter((rule) => rule === moment.rule).length;
      const keep = Math.min(n, SAMPLE_DEFAULTS.perRule);
      const i = nth.get(moment.rule) ?? 0;
      nth.set(moment.rule, i + 1);
      return Math.floor(((i + 1) * keep) / n) === Math.floor((i * keep) / n) ? [] : [{ ...moment, weight: n / keep }];
    });
  const others = moments.map(({ rule }) => {
    const first = rule === null ? undefined : (stepsOf(list.rules[rule] as RuleList["rules"][number])[0] as PolicyStep);
    const presses = steps.filter((step) => step.operator !== first?.operator || step.cast !== first.cast);
    return [...presses.map((press) => ({ press, other: rollouts.follow(press) })), ...(rule === null ? [] : [{ hold: HOLD / FPS, other: { holdBack: [rule, HOLD] } as const }])];
  });
  const tries = timed(() => rollouts.play(seed, moments.map(({ frame }, i) => [frame, (others[i] ?? []).map(({ other }) => other)])));
  const samples = moments.flatMap(({ frame, rule, weight }, i): DeviationSample[] => {
    const { cues, damages } = tries.got[i] as Moment;
    const base = damageAt(landings, HORIZONS.map((horizon) => frame + horizon));
    const recent = [...new Set(run.presses.filter((press) => press[0] < frame && press[0] >= frame - RECENT).reverse().flatMap((press) => rollouts.stepOf(press) ?? []))];
    return (others[i] ?? []).flatMap(({ other: _other, ...what }, k) => {
      const damage = damages[k];
      return damage ? [{ fight, frame, rule, cues, recent, ...what, gain: gainOf(damage, base, total), weight }] : [];
    });
  });
  return { samples, runMs: own.ms, triesMs: tries.ms };
}

interface Start {
  readonly name: string;
  readonly scenario: TimelineScenario;
  readonly rollouts: Rollouts;
}

/** Each rollout of the old engine's sampling, by both. */
function compare(data: GameData, { scenario, rollouts }: Start, player: PlayerProfile | null, seed: number, shows: boolean): void {
  const { list, steps, cues } = rollouts;
  const seeded = { ...scenario, options: { ...scenario.options, seed } };
  const old = timed(() => sampleDeviations(data, seeded, list, { seed, ...(player ? { player } : {}) }, cues, "fight"));
  const { samples } = old.got;
  const frames = [...new Set(samples.map((x) => x.frame))].sort((a, b) => a - b);
  const at = frames.map((frame) => samples.filter((x) => x.frame === frame));
  const tried = (x: DeviationSample): Other => (x.press ? rollouts.follow(x.press) : { holdBack: [x.rule as number, (x.hold as number) * FPS] });
  // With every button, those that can't start too, as the search will ask.
  const others = at.map((mine) => [...steps.map((step) => rollouts.follow(step)), ...mine.filter((x) => !x.press).map(tried)]);
  const asked = frames.map((frame, i) => [frame, others[i] as readonly Other[]] as const);
  rollouts.run(1);
  const run = timed(() => rollouts.run(seed), 5);
  const tries = timed(() => rollouts.play(seed, asked), 5);
  const copies = timed(() => rollouts.play(seed, asked, [0]), 5);
  // The other way: no copies, a call from the fight's start for each rollout.
  const replayed = timed(() => {
    asked.forEach(([frame, mine], i) => mine.forEach((other, k) => tries.got[i]?.damages[k] && rollouts.play(seed, [[frame, [other]]])));
  });
  const { total, landings } = run.got;
  const off = at.flatMap((mine, i) => {
    const { cues: held, damages } = tries.got[i] as Moment;
    const base = damageAt(landings, HORIZONS.map((horizon) => (frames[i] as number) + horizon));
    const readOtherwise = held.filter((is, k) => is !== mine[0]?.cues[k]).length;
    return mine.map((x) => {
      const damage = damages[(others[i] as readonly Other[]).findIndex((other) => JSON.stringify(other) === JSON.stringify(tried(x)))];
      return { x, readOtherwise, gain: damage ? gainOf(damage, base, total) : undefined };
    });
  });
  const played = tries.got.reduce((sum, { damages }) => sum + damages.filter((x) => x !== null).length, 0);
  const differs = off.filter(({ x, gain }) => gain !== undefined && Math.abs(gain - x.gain) >= 1e-4);
  const notMade = off.filter(({ gain }) => gain === undefined);
  const each = (ms: number) => (ms / played).toFixed(2);
  process.stdout.write(
    `  old engine: ${samples.length} rollouts at ${frames.length} moments, ${(old.ms / samples.length).toFixed(0)} ms of CPU each\n` +
      `  lean core: ${played} played on, ${each(tries.ms)} ms each, of which up to the end of the moment's own frame ${each(copies.ms)}; a whole run ${run.ms.toFixed(1)} ms; each from the fight's start instead ${each(replayed.ms)} ms\n` +
      `  the list with ${steps.length} rules nobody follows: ${rollouts.longerRun(seed) === total ? "the same fight" : "ANOTHER FIGHT"}\n` +
      `  the same gain within 0.01% of the fight: ${off.length - differs.length - notMade.length} of ${off.length}; not made on that frame ${notMade.length}; cues read otherwise ${off.reduce((sum, x) => sum + x.readOtherwise, 0)}\n`,
  );
  if (!shows) return;
  for (const { x, gain } of [...differs, ...notMade]) {
    const what = x.press ? describeStep(data, x.press) : `rule ${(x.rule as number) + 1} held`;
    process.stdout.write(`    ${(x.frame / FPS).toFixed(2)} s, ${what}: old ${(100 * x.gain).toFixed(3)}%, core ${gain === undefined ? "not made" : `${(100 * gain).toFixed(3)}%`}\n`);
  }
}

/** As a search asks for them (packages/cli/src/rolloutedits.ts). */
function propose(data: GameData, rollouts: Rollouts, samples: readonly DeviationSample[], frames: number): RuleProposal[] {
  return proposeRules(data, rollouts.list, rollouts.cues, samples, { weight: frames / (frames - LAST), most: 24 });
}

function edits(data: GameData, starts: readonly Start[], player: PlayerProfile | null, o: { readonly fights: number; readonly seed: number; readonly old: boolean; readonly find: readonly string[]; readonly draws: number }): void {
  const [{ rollouts, scenario }] = starts as readonly [Start];
  const frames = scenario.durationFrames;
  const drawn = Array.from({ length: o.draws }, (_, draw) =>
    starts.flatMap((start, s) => Array.from({ length: o.fights }, (_x, i) => sample(start.rollouts, o.seed + draw * o.fights + i, frames, `${s}:${i}`))));
  const [first = []] = drawn;
  const samples = first.flatMap((x) => x.samples);
  const read = timed(() => propose(data, rollouts, samples, frames));
  const sum = (of: (x: ReturnType<typeof sample>) => number) => first.reduce((all, x) => all + of(x), 0);
  process.stdout.write(`${first.length} fights, ${samples.length} rollouts at ${new Set(samples.map((x) => `${x.fight} ${x.frame}`)).size} moments: the list's own runs ${sum((x) => x.runMs).toFixed(0)} ms, the rollouts ${sum((x) => x.triesMs).toFixed(0)} ms, reading ${read.got.length} edits from them ${read.ms.toFixed(0)} ms\n`);
  const before = o.old
    ? propose(data, rollouts, starts.flatMap((start, s) => Array.from({ length: o.fights }, (_x, i) => sampleDeviations(data, { ...start.scenario, options: { ...start.scenario.options, seed: o.seed + i } }, start.rollouts.list, { seed: o.seed + i, ...(player ? { player } : {}) }, rollouts.cues, `${s}:${i}`).samples)).flat(), frames)
    : undefined;
  for (const edit of read.got) process.stdout.write(`  ${(100 * edit.score).toFixed(2).padStart(6)}  ${before ? (before.some((x) => x.text === edit.text) ? "both " : "core ") : ""}${edit.text}\n`);
  for (const edit of before ?? []) if (!read.got.some((x) => x.text === edit.text)) process.stdout.write(`  ${(100 * edit.score).toFixed(2).padStart(6)}  old  ${edit.text}\n`);
  const kinds: readonly (readonly [string, (x: DeviationSample) => boolean])[] = [
    ["all moments", () => true],
    ["the firings alone", (x) => x.rule !== null],
    ["the moments between alone", (x) => x.rule === null],
    ["half the moments", (x) => x.frame % 2 === 0],
  ];
  for (const words of o.find) {
    const found = kinds.map(([name, is]) => `${name} ${drawn.filter((fights) => propose(data, rollouts, fights.flatMap((x) => x.samples).filter(is), frames).some((x) => x.text.includes(words))).length}`);
    process.stdout.write(`"${words}" is proposed in so many of ${o.draws} draws: ${found.join(", ")}\n`);
  }
}

async function main(): Promise<void> {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const flag = { type: "boolean", default: false } as const;
  const { values } = parseArgs({ options: { core: text("."), team: text(TEAM), rules: { type: "string" }, player: text("tight"), seed: text("5001"), list: flag, edits: { type: "string" }, old: flag, find: { type: "string", multiple: true, default: [] }, draws: text("1") } });
  const data = loadGameData();
  const lean = (await import(join(resolve(values.core), "packages/lean/src/index.ts"))) as Lean;
  const player = readPlayer(values.player) ?? null;
  const starts = [values.team, `${values.team}-zero`].filter((name) => existsSync(`${name}.scenario.json`)).map((name): Start => {
    const scenario = rulesScenario(data, readScenario(`${name}.scenario.json`));
    const list = resolveRuleList(data, scenario.team.map((build) => build.operator), readRules(values.rules ?? `${values.team}.rules.json`, data, scenario.team));
    return { name, scenario, rollouts: new Rollouts(lean, data, scenario, list, player) };
  });
  const seed = Number(values.seed);
  process.stdout.write(`${values.rules ?? values.team}, ${values.player}, seeds from ${seed}\n`);
  if (values.edits !== undefined) return edits(data, starts, player, { fights: Number(values.edits), seed, old: values.old, find: values.find, draws: Number(values.draws) });
  for (const start of starts) {
    process.stdout.write(`${start.name}:\n`);
    compare(data, start, player, seed, values.list);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
