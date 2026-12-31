// What of a rule list earns its place when the fight varies (round 169, docs/explained-rotations.md "Is the Corrosion
// worth it?"): every rule, condition and later press is left out in turn, on the lean core, over several Stagger bars and
// reaction times at once; the best cut goes while its change and what it saves in complexity come to more than nothing,
// also on other seeds. Then what the list loses without each rule left. A list tuned on one bar and one reaction time
// is often made of cuts that only fit those.
//
// Usage: node scripts/probes/planning/prune-list.ts <scenario.json> <list.rules.json> [--out <file>]
//          [--bars 1,1.1,0.95] [--react 0.1,0.3] [--player casual] [--seeds 8] [--price 0.1]
//   --bars    the enemy's Stagger bar, as shares of its own
//   --react   seconds of reaction (tight's draw around them); --player plays that profile instead
//   --price   what a point of complexity is worth, % of the DPS
// Half a minute to three minutes of one thread.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { FPS, resolveRuleList, ruleCost, rulesScenario, type GameData, type PlayerProfile, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { CorePlayer } from "../../../packages/cli/src/ruleruns.ts";
import { checkedRuleList } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";

type Json = Record<string, unknown>;
interface Rule {
  readonly when: Json;
  readonly do: Json | readonly Json[];
}
interface RuleFile {
  readonly opener: readonly Json[];
  readonly rules: readonly Rule[];
}
interface Way {
  readonly core: CorePlayer;
  readonly scenario: TimelineScenario;
  readonly reactionSeconds: number;
  readonly player?: PlayerProfile;
}
interface Cut {
  readonly name: string;
  readonly rules: readonly Rule[];
}

const STAGGER_BAR = 20;
const JUDGED = 1, OTHERS = 301, FRESH = { first: 701, seeds: 16 };
const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const without = <T>(l: readonly T[], i: number) => l.filter((_, k) => k !== i);
const oneOr = (l: readonly Json[]): Json | readonly Json[] => (l.length === 1 ? (l[0] as Json) : l);

/** The game data with an enemy's Stagger bar at a share of its own. */
export function withBar(data: GameData, enemy: string, share: number): GameData {
  const e = data.enemies[enemy];
  if (!e) throw new Error(`no enemy ${enemy}`);
  const scaled = <T extends Readonly<Record<number, number>>>(attrs: T): T => (attrs[STAGGER_BAR] === undefined ? attrs : { ...attrs, [STAGGER_BAR]: attrs[STAGGER_BAR] * share });
  return { ...data, enemies: { ...data.enemies, [enemy]: { ...e, levels: e.levels.map(scaled), staticAttrs: scaled(e.staticAttrs) } } };
}

/** Every list one rule, one condition or one later press shorter. */
export function cutsOf(rules: readonly Rule[]): Cut[] {
  return rules.flatMap((rule, i) => {
    const put = (r: Rule) => rules.map((x, k) => (k === i ? r : x));
    const all = Array.isArray(rule.when.all) ? (rule.when.all as Json[]) : [];
    const steps = Array.isArray(rule.do) ? (rule.do as Json[]) : [];
    const conditions = all.length > 1 ? all.map((c, j): Cut => {
      const left = without(all, j);
      return { name: `rule ${i + 1}'s ${JSON.stringify(c)}`, rules: put({ ...rule, when: left.length === 1 ? (left[0] as Json) : { all: left } }) };
    }) : [];
    const presses = steps.length > 1 ? steps.map((_, j): Cut => ({ name: `rule ${i + 1}'s press ${j + 1}`, rules: put({ ...rule, do: oneOr(without(steps, j)) }) })) : [];
    return [{ name: `rule ${i + 1}`, rules: without(rules, i) }, ...conditions, ...presses];
  });
}

/** A list played every way asked for. */
class Fights {
  private readonly ways: readonly Way[];
  private readonly file: RuleFile;
  private readonly data: GameData;
  private readonly team: readonly string[];

  constructor(data: GameData, scenario: Json, file: RuleFile, bars: readonly number[], reactions: readonly number[], player: PlayerProfile | undefined) {
    const { durationSeconds: _d, teammateAttacks, crit: _c, $schema: _s, description: _w, ...rest } = scenario;
    const played = { ...rest, durationFrames: 300 * FPS, options: { crit: "rolled", seed: 1, teammateAttacks: teammateAttacks ?? true } } as unknown as TimelineScenario;
    this.data = data;
    this.file = file;
    this.team = played.team.map((b) => b.operator);
    this.ways = bars.flatMap((share) => {
      const own = withBar(data, played.target.enemy, share), core = new CorePlayer(own), fight = rulesScenario(own, played);
      return (player ? [0.3] : reactions).map((reactionSeconds): Way => ({ core, scenario: fight, reactionSeconds, ...(player && { player }) }));
    });
  }

  private listOf(rules: readonly Rule[]) {
    return resolveRuleList(this.data, this.team, checkedRuleList({ ...this.file, rules }, "the list"));
  }

  /** The mean DPS of each way. */
  play(rules: readonly Rule[], firstSeed: number, seeds: number): number[] {
    const list = this.listOf(rules);
    return this.ways.map(({ core, ...way }) => mean(core.runs({ ...way, list, seeds, firstSeed }).map((r) => r.dps)));
  }

  cost(rules: readonly Rule[]): number {
    return this.listOf(rules).rules.reduce((sum, r) => sum + ruleCost(r).cost, 0);
  }
}

const change = (now: readonly number[], before: readonly number[]) => mean(now.map((x, i) => (x / (before[i] as number) - 1) * 100));
const shown = (dps: readonly number[]) => `${dps.map((x) => Math.round(x)).join(" ")}, mean ${Math.round(mean(dps))}`;

function pruned(fights: Fights, start: readonly Rule[], price: number, seeds: number): readonly Rule[] {
  let rules = start;
  for (;;) {
    const cost = fights.cost(rules), base = fights.play(rules, JUDGED, seeds), others = fights.play(rules, OTHERS, seeds);
    const saves = (c: Cut) => price * (cost - fights.cost(c.rules));
    const worth = cutsOf(rules).filter((c) => c.rules.length > 0).map((cut) => ({ cut, gain: change(fights.play(cut.rules, JUDGED, seeds), base) }));
    const ranked = worth.filter((w) => w.gain + saves(w.cut) > 0).sort((a, b) => b.gain + saves(b.cut) - a.gain - saves(a.cut));
    const kept = ranked.slice(0, 6).find((w) => change(fights.play(w.cut.rules, OTHERS, seeds), others) + saves(w.cut) > 0);
    if (!kept) return rules;
    console.log(`- ${kept.cut.name} (${kept.gain.toFixed(1)}%)`);
    rules = kept.cut.rules;
  }
}

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values: o, positionals: [scenarioFile, listFile] } = parseArgs({
    allowPositionals: true,
    options: { out: { type: "string" }, bars: { type: "string", default: "1,1.1,0.95" }, react: { type: "string", default: "0.1,0.3" }, player: { type: "string" }, seeds: { type: "string", default: "8" }, price: { type: "string", default: "0.1" } },
  });
  if (!scenarioFile || !listFile) throw new Error("a scenario and a rule list, see --help");
  const numbers = (s: string) => s.split(",").map(Number);
  const file = JSON.parse(readFileSync(listFile, "utf8")) as RuleFile;
  const fights = new Fights(loadGameData(), JSON.parse(readFileSync(scenarioFile, "utf8")) as Json, file, numbers(o.bars), numbers(o.react), o.player === undefined ? undefined : readPlayer(o.player));
  const fresh = (rules: readonly Rule[]) => fights.play(rules, FRESH.first, FRESH.seeds);
  console.log(`before: ${shown(fresh(file.rules))}, complexity ${fights.cost(file.rules)}`);
  const rules = pruned(fights, file.rules, Number(o.price), Number(o.seeds)), base = fresh(rules);
  console.log(`after:  ${shown(base)}, complexity ${fights.cost(rules)}`);
  rules.forEach((r, i) => {
    const loss = rules.length > 1 ? `${change(fresh(without(rules, i)), base).toFixed(1)}%` : "";
    console.log(`${String(i + 1).padStart(2)} without it ${loss.padStart(7)}  ${JSON.stringify(r.when)} → ${[r.do].flat().map((s) => `${String((s as Json).operator)} ${String((s as Json).cast)}`).join(", ")}`);
  });
  if (o.out) writeFileSync(o.out, `${JSON.stringify({ ...file, rules }, null, 1)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
