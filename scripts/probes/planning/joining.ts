// What each operator of a team contributes, by two measures side by side (round 131): the contribution report's credit
// (docs/design/rules.md "The contribution report"), and the average gain over every order of joining, from the DPS of
// every part of the team that scripts/probes/planning/team-parts.ts searched lists for. Between the two stands a third,
// from the same fights as the credit: the average gain over every order of joining if leaving an operator out took away
// their own hits and what they raise, and changed nothing else. So "credit to recorded joining" is how one and the same
// damage is shared out (the credit gives all of a raise to who raised, joining half of it to who dealt the hit), and
// "recorded to real joining" is what the report doesn't see: presses made possible, SP and time others use instead.
//
// Usage: node scripts/probes/planning/joining.ts <parts.json>… [--seeds 3] [--parts] [--trim]
//   --seeds  fights a start for the credit and the recorded joining (some 20 s of one thread each)
//   --parts  every part of the team too: its lists, who is controlled, what the SP went to
//   --trim   the files are written back with the lists used here alone, the others' numbers kept: what these files
//            together need to give the same again
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { FPS, resolveRuleList, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { contributionOf, energyAtStart, type CompiledFight, type ContributionReport, type FightRecord, type LeanCore, type Report } from "@efsim/lean";
import { objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { printHelp } from "../../usage.ts";
import { fightOf, mean, partsOf, type FoundList, type StartName, type TeamParts } from "./team-parts.ts";

/** Each player's average gain over every order of joining. */
export function byJoining(team: readonly string[], value: (part: readonly string[]) => number): Record<string, number> {
  const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
  const worth = (part: readonly string[]) => (part.length === 0 ? 0 : value(part));
  return Object.fromEntries(
    team.map((id) => {
      const others = partsOf(team.filter((x) => x !== id));
      const gains = [[] as string[], ...others].map((part) => {
        const orders = (factorial(part.length) * factorial(team.length - part.length - 1)) / factorial(team.length);
        return orders * (worth(team.filter((x) => x === id || part.includes(x))) - worth(part));
      });
      return [id, gains.reduce((a, b) => a + b, 0)];
    }),
  );
}

const isRaise = (source: string) => /^(?:buff:|status-effect:|stagger$)/.test(source);

/** What of a landing goes to whom by joining: who made it and who raised it, each needed for their part. `needs`: whoever else it takes. */
function landingByJoining(team: readonly string[], credits: ContributionReport["credits"], needs: readonly string[] = []): Record<string, number> {
  const all = credits.reduce((sum, x) => sum + x.damage, 0);
  const made = credits.filter(({ source }) => !isRaise(source));
  const base = made.reduce((sum, x) => sum + x.damage, 0);
  const above = all - base;
  const log = Math.log(all / base);
  const logs = new Map<string, number>();
  for (const { operator, damage } of credits.filter(({ source }) => isRaise(source))) logs.set(operator, (logs.get(operator) ?? 0) + (Math.abs(above) < 1e-9 ? 0 : (damage / above) * log));
  const makers = new Map<string, number>();
  for (const { operator, damage } of made) makers.set(operator, (makers.get(operator) ?? 0) + damage);
  return byJoining(team, (part) => {
    if (needs.some((id) => !part.includes(id))) return 0;
    const raised = Math.exp(part.reduce((sum, id) => sum + (logs.get(id) ?? 0), 0));
    return part.reduce((sum, id) => sum + (makers.get(id) ?? 0), 0) * raised;
  });
}

interface FightShares {
  /** Of the damage, by operator. */
  readonly credited: Record<string, number>;
  readonly recorded: Record<string, number>;
  /** With a burst that replays the team's damage shared between its owner and whose damage it replays. */
  readonly recordedBurst: Record<string, number>;
  readonly own: Record<string, number>;
  readonly burst: number;
}

const ARTFUL_INTENT = /^burst_/;

/** One fight's shares; every landing's credit is asked for alone. */
function sharesOf(fight: CompiledFight, energy: readonly number[], report: Report, frames: number): FightShares {
  const record = report.statistics.record as FightRecord;
  const team = fight.names.operators;
  const none = () => Object.fromEntries(team.map((id) => [id, 0]));
  const add = (to: Record<string, number>, what: Readonly<Record<string, number>>, times = 1) => team.forEach((id) => (to[id] = (to[id] as number) + times * (what[id] ?? 0)));
  const [credited, recorded, recordedBurst, own] = [none(), none(), none(), none()];
  const total = report.statistics.damage;
  const whole = contributionOf({ fight, energy, report, frames });
  for (const { operator, damage } of [...whole.credits, ...whole.spCredits, ...whole.energyCredits]) credited[operator] = (credited[operator] as number) + damage;
  for (const { hitter, damage } of whole.credits) own[hitter] = (own[hitter] as number) + damage;
  // Damage paid for with another's SP or energy takes both: half of what the report moves.
  for (const { operator, damage } of [...whole.spCredits, ...whole.energyCredits]) for (const to of [recorded, recordedBurst]) to[operator] = (to[operator] as number) + damage / 2;
  let burst = 0;
  /** By joining, what landed since Si's last battle skill hit: what the next burst replays. */
  let since: { damage: number; shares: Record<string, number> } = { damage: 0, shares: none() };
  let next = 0;
  record.landings.forEach((landing, i) => {
    // An Arts Burst is told apart by how many landed before it, so those stay, dealing nothing.
    const kept = record.landings.slice(0, i).map((x, j) => ({ x, j })).filter(({ x }) => "status" in x.source);
    const landings = [...kept.map(({ x }) => ({ ...x, damage: 0 })), landing];
    while ((record.suffered[next]?.[0] ?? Infinity) <= i) next++;
    const suffered = record.suffered.slice(0, next).map(([before, what]) => [kept.filter(({ j }) => j < before).length, what] as const);
    const alone = { ...report, statistics: { ...report.statistics, record: { ...record, landings, suffered } } };
    const { credits } = contributionOf({ fight, energy, report: alone, frames });
    const its = landingByJoining(team, credits);
    add(recorded, its);
    const hit = "hit" in landing.source ? fight.names.hits[landing.source.hit] : undefined;
    if (hit?.operator === "chr_0036_jsspsi" && ARTFUL_INTENT.test(hit.hitId)) {
      burst += landing.damage;
      // Half of a share of someone else's is Si's: without either of the two there is none of it.
      const replayed = none();
      for (const id of team) {
        const part = ((since.shares[id] ?? 0) / Math.max(1e-9, since.damage)) * landing.damage;
        if (id !== hit.operator) replayed[id] = part / 2;
        replayed[hit.operator] = (replayed[hit.operator] as number) + (id === hit.operator ? part : part / 2);
      }
      add(recordedBurst, since.damage > 0 ? replayed : its);
      return;
    }
    add(recordedBurst, its);
    if (hit?.skillId === "chr_0036_jsspsi_normal_skill") since = { damage: 0, shares: none() };
    since.damage += landing.damage;
    add(since.shares, its);
  });
  const share = (x: Record<string, number>) => Object.fromEntries(Object.entries(x).map(([id, y]) => [id, y / total]));
  return { credited: share(credited), recorded: share(recorded), recordedBurst: share(recordedBurst), own: share(own), burst: burst / total };
}

/** A list of team-parts.ts, or after --trim its numbers alone. */
type Found = Omit<FoundList, "list"> & { readonly list: RuleList | null };
const hasList = (x: Found): x is FoundList => x.list !== null;

/** The best of a part's lists, told on seeds the value isn't taken from. */
interface Valued {
  readonly best: FoundList;
  readonly dps: number;
  readonly bySearch: Readonly<Partial<Record<StartName, number>>>;
}

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { seeds: { type: "string", default: "3" }, parts: { type: "boolean" }, trim: { type: "boolean" } } });
  const data = loadGameData();
  // A part several teams have in the same builds has the lists found in all of them.
  const read = positionals.map((file) => JSON.parse(readFileSync(file, "utf8")) as TeamParts);
  const keyOf = (scenario: TimelineScenario, part: readonly string[]) => JSON.stringify(fightOf(scenario, part).team);
  const pool = new Map<string, Found[]>();
  const used = new Set<Found>();
  const scenarios = read.map(({ scenario }) => [scenario, scenario.replace(".scenario.json", "-zero.scenario.json")].map((file) => readScenario(file)) as [TimelineScenario, TimelineScenario]);
  read.forEach(({ parts }, i) => {
    for (const [key, found] of Object.entries(parts)) {
      const its = keyOf((scenarios[i] as [TimelineScenario, TimelineScenario])[0], key.split("+"));
      pool.set(its, [...(pool.get(its) ?? []), ...found]);
    }
  });
  read.forEach((one, i) => report(data, one, scenarios[i] as [TimelineScenario, TimelineScenario], (part) => pool.get(keyOf((scenarios[i] as [TimelineScenario, TimelineScenario])[0], part)) ?? [], used, Number(values.seeds), values.parts ?? false));
  if (values.trim) {
    read.forEach((one, i) => {
      const parts = Object.fromEntries(Object.entries(one.parts).map(([key, found]) => [key, found.map((x) => (used.has(x) ? x : { ...x, list: null }))]));
      writeFileSync(positionals[i] as string, `${JSON.stringify({ ...one, parts })}\n`);
    });
  }
  console.log("EFSIM-DONE joining pass");
}

const percent = (x: number, digits = 1) => `${(100 * x).toFixed(digits)}`;

function report(data: GameData, one: TeamParts, starts: readonly [TimelineScenario, TimelineScenario], listsOf: (part: readonly string[]) => readonly Found[], used: Set<Found>, seeds: number, showParts: boolean): void {
  const team = starts[0].team.map(({ operator }) => operator);
  const nameOf = (id: string) => data.operators[id]?.name ?? id;
  const core = new SearchRuns(data, { seconds: 300, reaction: 0.3, player: readPlayer(one.player) });
  const play = (part: readonly string[], { controlled, list }: FoundList, n: number, first: number) => starts.map((start) => core.play(fightOf(start, part, controlled), resolveRuleList(data, part, list), n, first));
  const valued = new Map<string, Valued>();
  const said: string[] = [];
  for (const part of partsOf(team)) {
    const found = listsOf(part);
    const chosen = found.filter(hasList).map((x) => ({ x, dps: mean(objectiveOf(play(part, x, 32, 3001))) })).sort((a, b) => b.dps - a.dps)[0];
    if (!chosen) throw new Error(`no list for ${part.map(nameOf).join("+")} yet`);
    used.add(chosen.x);
    const dps = mean(objectiveOf(play(part, chosen.x, 128, 70001)));
    const bySearch: Partial<Record<StartName, number>> = {};
    for (const { from, dps: its } of found) bySearch[from] = Math.max(bySearch[from] ?? 0, its);
    valued.set(part.join("+"), { best: chosen.x, dps, bySearch });
    if (showParts) {
      const { sp } = contributionOfRun(core, fightOf(starts[0], part, chosen.x.controlled), resolveRuleList(data, part, chosen.x.list));
      const perSecond = (x: number) => ((x * FPS) / sp.frames).toFixed(1);
      const found3 = (["given", "larger", "any", "plain", "walked"] as const).flatMap((from) => (bySearch[from] === undefined ? [] : [`${from} ${bySearch[from]}`]));
      said.push(`  ${part.map(nameOf).join("+")}: ${Math.round(dps)}, ${nameOf(chosen.x.controlled)} controlled (${found3.join(", ")}); SP a second: ${perSecond(sp.regenerated + Object.values(sp.attacks).reduce((a, b) => a + b, 0))} anyone's, ${perSecond(sp.skills.reduce((a, b) => a + b.sp, 0))} of skills, ${perSecond(sp.overflow)} lost, ${perSecond(sp.spent)} spent`);
    }
  }
  const all = (valued.get(team.join("+")) as Valued).dps;
  const shareBy = (value: (part: Valued) => number) => {
    const total = value(valued.get(team.join("+")) as Valued);
    const by = byJoining(team, (part) => value(valued.get(part.join("+")) as Valued));
    return Object.fromEntries(team.map((id) => [id, (by[id] as number) / total]));
  };
  const joined = shareBy(({ dps }) => dps);
  const searches = (["larger", "any", "plain"] as const).map((from) => shareBy(({ bySearch, dps }) => bySearch[from] ?? dps));
  const unwalked = shareBy(({ bySearch }) => Math.max(...Object.entries(bySearch).flatMap(([from, dps]) => (from === "walked" ? [] : [dps]))));
  // Each part's value as the best of three searches drawn from its own: how much the luck of the searches is worth.
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const drawn = Array.from({ length: 2000 }, () => shareBy(({ bySearch }) => {
    const its = Object.entries(bySearch).flatMap(([from, dps]) => (from === "walked" ? [] : [dps]));
    return Math.max(...its.map(() => its[Math.floor(random() * its.length)] as number));
  }));
  const spread = (id: string) => {
    const xs = drawn.map((x) => x[id] as number);
    return Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
  };

  // The credit and the recorded joining, of the team's own list and of the best found.
  const whole = one.parts[team.join("+")] as FoundList[];
  const sharesFor = (list: FoundList) => {
    const fights = starts.flatMap((start) => Array.from({ length: seeds }, (_, i) => fightShares(core, start, resolveRuleList(data, team, list.list), 500001 + i)));
    const by = (what: "credited" | "recorded" | "recordedBurst" | "own") => Object.fromEntries(team.map((id) => [id, mean(fights.map((x) => x[what][id] as number))]));
    return { credited: by("credited"), recorded: by("recorded"), recordedBurst: by("recordedBurst"), own: by("own"), burst: mean(fights.map((x) => x.burst)) };
  };
  const givenList = whole.find(({ from }) => from === "given") as FoundList;
  used.add(givenList);
  const given = sharesFor(givenList);
  const best = sharesFor((valued.get(team.join("+")) as Valued).best);

  console.log(`\n${one.scenario}, ${one.player}: ${Math.round(all)} DPS; Artful Intent's bursts ${percent(given.burst)}% of the damage`);
  console.log(["", "own hits", "credited", "recorded joining", "the same, burst shared", "joining", "before the walks", "± of the searches", "by one search each", "best list: credited", "recorded", "burst shared", "without them", "alone"].join(" | "));
  for (const id of team) {
    const without = (valued.get(team.filter((x) => x !== id).join("+")) as Valued).dps;
    const alone = (valued.get(id) as Valued).dps;
    console.log([nameOf(id), ...[given.own, given.credited, given.recorded, given.recordedBurst, joined].map((x) => percent(x[id] as number)), percent(unwalked[id] as number), percent(spread(id)), searches.map((x) => percent(x[id] as number)).join(" "), ...[best.credited, best.recorded, best.recordedBurst].map((x) => percent(x[id] as number)), `${percent(without / all - 1)}%`, Math.round(alone)].join(" | "));
  }
  said.forEach((line) => console.log(line));
}

/** The compiled fight and the core of a scenario, as the rule runs have them. */
function insideOf(core: SearchRuns, scenario: TimelineScenario): { readonly fight: CompiledFight; readonly core: LeanCore; readonly frames: number; readonly start: TimelineScenario; readonly played: (list: RuleList) => object } {
  const start = core["fightFrom"](scenario);
  const inside = core["core"].fightOf(start);
  const { player, reaction } = core.settings;
  return { fight: inside["fight"], core: inside["core"], frames: start.durationFrames, start, played: (list) => inside.list(list, player ?? null, reaction).rules };
}

function reportOf(runs: SearchRuns, scenario: TimelineScenario, list: RuleList, seed: number) {
  const { fight, core, frames, start, played } = insideOf(runs, scenario);
  const energy = energyAtStart(fight.names, start);
  return { fight, energy, frames, report: core.playOne(seed, { rules: played(list) }, { energy, record: true, looks: true, endState: true }) };
}

const contributionOfRun = (runs: SearchRuns, scenario: TimelineScenario, list: RuleList) => contributionOf(reportOf(runs, scenario, list, 500001));

function fightShares(runs: SearchRuns, scenario: TimelineScenario, list: RuleList, seed: number): FightShares {
  const { fight, energy, report: its, frames } = reportOf(runs, scenario, list, seed);
  return sharesOf(fight, energy, its, frames);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
