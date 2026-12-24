// What each source of a guided search's edits is worth (round 113, docs/design/rules.md "The search without the old engine"): per list
// and player one round's edits of every source (the losses of the old engine's analysis, aimed as wide as after a round that
// kept nothing; the kits' and the list's own; random ones; the rollouts'), each played as the search plays them: 6 seeds of
// both starts, those that gain there on 32, those that pass on 48 fresh ones. The table then asks what a round would have
// kept with some of the sources only, and what that gains on the fresh seeds.
//
// Usage: node scripts/probes/planning/edit-sources.ts --out <file.jsonl> [--cases <name part>,…] [--player tight|casual]
//          [--first 0] [--analysed 8]
//        node scripts/probes/planning/edit-sources.ts --read <file.jsonl> [<file.jsonl>…]
//        node scripts/probes/planning/edit-sources.ts --cases-only
//   --cases     lists whose name has one of these parts: <team>, "<team> weak" (scripts/probes/planning/weak), "<team> bare"
//               (its example list with each press's own cue alone) or a variant's file name; default all of them
//   --first     another draw: the edits are judged on seeds from 100 times this, and the rollouts' and random edits are others
//   --analysed  fights a start the old engine looks through (the search: 32)
//   --read      the tables from kept rows
// About a minute a list. Under node scripts/with-lock.ts --kind single --at worktree.
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import {
  POLICY_REACTION_SECONDS,
  RULE_SEARCH_PENALTY,
  editRuleList,
  guideRules,
  guidedEdits,
  judgeEdit,
  learnability,
  pairedGain,
  proposeRules,
  resolveRuleList,
  rolloutCues,
  rulePool,
  rulesScenario,
  stepsOf,
  summariseGuide,
  type DeviationSample,
  type GameData,
  type PlayerProfile,
  type PolicyCue,
  type PolicyRule,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { RuleFight, Unsupported, sampledShare } from "@efsim/lean";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { printHelp } from "../../usage.ts";

const SCREEN = 6;
const CONFIRM = 32;
const EXTENDED = 4;
const FRESH = { first: 20_001, seeds: 48 };
const ROLLOUT_FIGHTS = 3;
const ROLLOUT_SEED = 5001;
const RANDOM = 4;
const WEAK = "scripts/probes/planning/weak";

/** The edits that come of what the analysis found in the fights. */
const OF_LOSSES = ["hold-giver", "chain", "move-up", "start-window", "save-sp", "spare-sp"];
const OF_LISTS = ["shows", "setup", "move-set", "random"];

export interface Case {
  readonly name: string;
  readonly scenario: string;
  readonly rules: string;
  readonly bare: boolean;
}

/** Every list there is with both its starts. */
function allCases(): Case[] {
  const inFolder = (folder: string, bare: boolean) =>
    readdirSync(folder).flatMap((file): Case[] => {
      if (!file.endsWith(".rules.json")) return [];
      const name = file.slice(0, -".rules.json".length);
      const team = name.replace(/-(casual|precise)$/, "");
      const scenario = [`${folder}/${team}`, `examples/${team}`].find((x) => existsSync(`${x}.scenario.json`) && existsSync(`${x}-zero.scenario.json`));
      return scenario ? [{ name: bare ? `${name} bare` : name, scenario, rules: `${folder}/${file}`, bare }] : [];
    });
  const weak = readdirSync(WEAK).flatMap((file) => (file.endsWith(".rules.json") ? [file.slice(0, -".rules.json".length)] : []));
  return [...inFolder("examples", false), ...weak.map((team) => ({ name: `${team} weak`, scenario: `examples/${team}`, rules: `${WEAK}/${team}.rules.json`, bare: false })), ...inFolder("examples", true), ...inFolder("examples/variants", false)];
}

/** The lists a --cases names. */
export const casesNamed = (parts: string): Case[] => allCases().filter(({ name }) => parts.split(",").some((part) => (part.startsWith("=") ? name === part.slice(1) : name.includes(part))));

/** The list a search of the case starts from. */
export function listOf(data: GameData, { rules, bare }: Case, builds: TimelineScenario["team"]): RuleList {
  const read = readRules(rules, data, builds);
  return resolveRuleList(data, builds.map(({ operator }) => operator), bare ? bareList(read) : read);
}

/** Each press of a list once, asking for nothing but its own button; a battle skill from the SP its rule names. */
function bareList(list: RuleList): RuleList {
  const seen = new Set<string>();
  const rules = list.rules.flatMap((rule): PolicyRule[] => {
    const [step] = stepsOf(rule);
    if (!step || step.cast === "basic" || seen.has(`${step.operator} ${step.cast}`)) return [];
    seen.add(`${step.operator} ${step.cast}`);
    const { operator, cast } = step;
    const sp = /"sp":\{"atLeast":(\d+)/.exec(JSON.stringify(rule.when))?.[1];
    const when: PolicyCue = cast === "ultimate" ? { ultimate: operator } : cast === "combo" ? { combo: operator } : { sp: { atLeast: Number(sp ?? 100) } };
    return [{ when, do: { operator, cast } }];
  });
  // Where the first battle skill takes all the SP the later ones never come: the ones that wait for more go first.
  const spOf = ({ when }: PolicyRule) => ("sp" in when ? (when.sp.atLeast ?? 0) : Infinity);
  return { opener: [], rules: rules.sort((a, b) => spOf(b) - spOf(a) || 0) };
}

/** A small seeded generator, the search's own (guided.ts). */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An edit's DPS less the list's over both starts, by seed, as far as it was played. */
interface Row {
  readonly case: string;
  readonly player: string;
  readonly first: number;
  readonly kind: string;
  readonly text: string;
  /** Points of complexity more than the list's. */
  readonly grown: number;
  readonly screen: { readonly gain: number; readonly se: number };
  readonly confirm?: { readonly gain: number; readonly se: number; readonly pass: boolean };
  readonly fresh?: { readonly gain: number; readonly se: number };
}

/** Plays lists on the starts' fights, each fight once. */
export class Judge {
  private readonly fights: readonly RuleFight[];
  private readonly player: PlayerProfile | undefined;
  private readonly kept = new Map<string, number>();

  constructor(fights: readonly RuleFight[], player: PlayerProfile | undefined) {
    this.fights = fights;
    this.player = player;
  }

  /** The mean of the starts' DPS, by seed; null: the core can't play the list. */
  dps(list: RuleList, seeds: number, first: number): number[] | null {
    try {
      const played = this.fights.map((fight) => ({ fight, list: fight.list(list, this.player ?? null, POLICY_REACTION_SECONDS) }));
      const words = JSON.stringify(list);
      return Array.from({ length: seeds }, (_, i) => {
        const key = `${words} ${first + i}`;
        const known = this.kept.get(key);
        if (known !== undefined) return known;
        const mean = played.reduce((sum, x) => sum + x.fight.play(x.list, first + i).sustainedDps, 0) / played.length;
        this.kept.set(key, mean);
        return mean;
      });
    } catch (error) {
      if (error instanceof Unsupported) return null;
      throw error;
    }
  }
}

interface Edit {
  readonly kind: string;
  readonly text: string;
  readonly list: RuleList;
}

function playCase(data: GameData, one: Case, playerName: string, first: number, analysed: number): Row[] {
  const player = readPlayer(playerName);
  const starts = [`${one.scenario}.scenario.json`, `${one.scenario}-zero.scenario.json`].map((file) => rulesScenario(data, readScenario(file)));
  const { team: builds, controlled } = starts[0] as TimelineScenario;
  const team = builds.map(({ operator }) => operator);
  const list = listOf(data, one, builds);
  const fights = starts.map((scenario) => new RuleFight(data, scenario));
  const judge = new Judge(fights, player);

  const options = (seed: number) => ({ reactionSeconds: POLICY_REACTION_SECONDS, seed, ...(player && { player }) });
  const guides = starts.flatMap((scenario) => Array.from({ length: analysed }, (_, i) => guideRules(data, { ...scenario, options: { ...scenario.options, seed: i + 1 } }, list, options(i + 1)).guide));
  const pool = rulePool(data, team, controlled ?? (team[0] as string));
  const guided = guidedEdits(data, list, summariseGuide(guides), { targets: 14, max: 200, random: RANDOM, rng: stream(1 + first), randomEdit: (rng, x) => editRuleList(rng, pool, x, 12) });

  const cues = rolloutCues(data, team);
  const samples = fights.flatMap((fight, s) => {
    const rollouts = fight.rollouts(list, player ?? null, POLICY_REACTION_SECONDS, cues);
    return Array.from({ length: ROLLOUT_FIGHTS }, (_, i) => ROLLOUT_SEED + first * ROLLOUT_FIGHTS + i).flatMap((seed) => rollouts.sample(seed).map((x): DeviationSample => ({ ...x, fight: `${s}:${seed}` })));
  });
  const proposed = proposeRules(data, list, cues, samples, { weight: 1 / sampledShare((starts[0] as TimelineScenario).durationFrames), most: 24 });

  const edits: Edit[] = [...guided, ...proposed.map((x) => ({ ...x, kind: "rollout" }))];
  const own = (seeds: number, from: number) => judge.dps(list, seeds, from) as number[];
  const from = 1 + 100 * first;
  const base = learnability(list).complexity;
  return edits.flatMap(({ kind, text, list: raw }): Row[] => {
    let edited: RuleList;
    try {
      edited = resolveRuleList(data, team, raw);
    } catch {
      return [];
    }
    const screened = judge.dps(edited, SCREEN, from);
    if (!screened) return [];
    const screen = pairedGain(own(SCREEN, from), screened);
    const row = { case: one.name, player: playerName, first, kind, text, grown: learnability(edited).complexity - base, screen };
    if (screen.gain <= 0) return [row];
    const { gain, se, pass } = judgeEdit(own(CONFIRM, from), judge.dps(edited, CONFIRM, from) as number[], SCREEN);
    if (!pass) return [{ ...row, confirm: { gain, se, pass } }];
    const fresh = pairedGain(own(FRESH.seeds, FRESH.first), judge.dps(edited, FRESH.seeds, FRESH.first) as number[]);
    return [{ ...row, confirm: { gain, se, pass }, fresh }];
  });
}

/** What a round keeps of these edits: of the best few on the screen's seeds, the best that passes, less its complexity's price. */
function keptOf(rows: readonly Row[]): Row | undefined {
  const top = rows.filter((row) => row.screen.gain > 0).sort((a, b) => b.screen.gain - a.screen.gain).slice(0, EXTENDED);
  const worth = (row: Row) => (row.confirm?.gain ?? 0) - RULE_SEARCH_PENALTY * row.grown;
  return top.filter((row) => row.confirm?.pass).sort((a, b) => worth(b) - worth(a))[0];
}

export function meanAndError(xs: readonly number[]): { readonly mean: number; readonly error: number } {
  const mean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  return { mean, error: Math.sqrt(xs.reduce((sum, x) => sum + (x - mean) ** 2, 0) / Math.max(1, xs.length - 1) / xs.length) };
}

const said = (xs: readonly number[]) => {
  const { mean, error } = meanAndError(xs);
  return `${(100 * mean).toFixed(2)} ± ${(100 * error).toFixed(2)}`;
};

function tables(rows: readonly Row[]): void {
  const roundOf = (row: Row) => `${row.case}, ${row.player}, ${row.first}`;
  const rounds = [...new Set(rows.map(roundOf))];
  const print = (line: string) => process.stdout.write(`${line}\n`);
  print(`${rounds.length} rounds (a list, a player and a draw each)`);
  print("\nkind           tried  gain on 6  sent on  pass on 32  still over 2 se on 48 fresh  their mean fresh gain, %");
  const kinds = [...new Set(rows.map((row) => row.kind))];
  for (const kind of kinds) {
    const mine = rows.filter((row) => row.kind === kind);
    const passed = mine.filter((row) => row.confirm?.pass);
    const real = passed.filter(({ fresh }) => fresh && fresh.gain > 2 * fresh.se);
    const sentOn = rounds.flatMap((round) => rows.filter((row) => roundOf(row) === round && row.screen.gain > 0).sort((a, b) => b.screen.gain - a.screen.gain).slice(0, EXTENDED)).filter((row) => row.kind === kind);
    print(`${kind.padEnd(14)}${String(mine.length).padStart(6)}${String(mine.filter((row) => row.screen.gain > 0).length).padStart(11)}${String(sentOn.length).padStart(9)}${String(passed.length).padStart(12)}${String(real.length).padStart(29)}  ${passed.length ? said(passed.map((row) => row.fresh?.gain ?? 0)) : "-"}`);
  }

  const sets: Record<string, readonly string[]> = {
    "all": kinds,
    "without the losses'": kinds.filter((kind) => !OF_LOSSES.includes(kind)),
    "... but with spare SP's": kinds.filter((kind) => kind === "spare-sp" || !OF_LOSSES.includes(kind)),
    "without the rollouts'": kinds.filter((kind) => kind !== "rollout"),
    "the losses' alone": OF_LOSSES,
    "the rollouts' alone": ["rollout"],
    "the rollouts' and setups": ["rollout", "setup", "move-set"],
    "the lists' and random": OF_LISTS,
    ...Object.fromEntries(kinds.map((kind) => [`without ${kind}`, kinds.filter((other) => other !== kind)])),
  };
  const gains = (some: readonly string[], of: readonly string[]) => of.map((round) => keptOf(rows.filter((row) => roundOf(row) === round && some.includes(row.kind)))?.fresh?.gain ?? 0);
  const groups: Record<string, readonly string[]> = { "all lists": rounds, "bare": rounds.filter((x) => x.includes(" bare,")), "weak": rounds.filter((x) => x.includes(" weak,")), "finished": rounds.filter((x) => !/ (bare|weak),/.test(x)) };
  for (const [group, of] of Object.entries(groups)) {
    if (of.length === 0) continue;
    print(`\n${group}, ${of.length} rounds: what a round keeps gains on fresh seeds, %, and less what it keeps of all`);
    for (const [name, some] of Object.entries(sets)) {
      const [its, all] = [gains(some, of), gains(kinds, of)];
      print(`  ${name.padEnd(26)} kept in ${String(its.filter((x) => x !== 0).length).padStart(3)}: ${said(its).padStart(14)}   ${said(its.map((x, i) => x - (all[i] as number))).padStart(14)}`);
    }
  }
  print("\nPassed edits of the losses, with the best of the others in their round:");
  for (const row of rows.filter((x) => OF_LOSSES.includes(x.kind) && x.confirm?.pass)) {
    const other = keptOf(rows.filter((x) => roundOf(x) === roundOf(row) && !OF_LOSSES.includes(x.kind)));
    print(`  ${roundOf(row)}: ${row.kind}: ${row.text.slice(0, 150)}: fresh ${said([row.fresh?.gain ?? 0]).split(" ")[0]}; others keep ${other ? `${other.kind} ${(100 * (other.fresh?.gain ?? 0)).toFixed(2)} (${other.text.slice(0, 90)})` : "nothing"}`);
  }
}

function main(): void {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, read: { type: "string" }, cases: text(""), player: text("tight"), first: text("0"), analysed: text("8"), "cases-only": { type: "boolean", default: false } } });
  if (values.read !== undefined) return tables([values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row)));
  const cases = casesNamed(values.cases);
  if (values["cases-only"]) return void process.stdout.write(`${cases.map(({ name, scenario }) => `${name} (${scenario})`).join("\n")}\n`);
  if (values.out === undefined) throw new Error("edit-sources: --out <file.jsonl> for the rows, or --read");
  const data = loadGameData();
  for (const one of cases) {
    const before = process.cpuUsage();
    const rows = playCase(data, one, values.player, Number(values.first), Number(values.analysed));
    for (const row of rows) appendFileSync(values.out, `${JSON.stringify(row)}\n`);
    const { user, system } = process.cpuUsage(before);
    process.stdout.write(`${one.name}, ${values.player}: ${rows.length} edits, kept ${keptOf(rows)?.text.slice(0, 120) ?? "nothing"} (${((user + system) / 1e6).toFixed(0)} s)\n`);
  }
  process.stdout.write("EFSIM-DONE edit-sources pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
