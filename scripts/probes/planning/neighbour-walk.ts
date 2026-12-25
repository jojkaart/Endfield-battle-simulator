// A rule list searched by turns (round 118): the guided search (`efsim rules --guided`), then the best of every list one
// step from it (a rule or a condition dropped, swapped or added, a rule moved, a press joined to a rule, two rules for
// ultimates made one that waits for both), step after step, then the guided search again, until neither finds anything or
// the time is up. The guided search alone stopped at lists such a step still raised by 1 to 3%, several times over.
//
// Usage: node scripts/probes/planning/neighbour-walk.ts <x.scenario.json> <start.rules.json> --out <y.rules.json>
//          [--player tight|logs|casual|<profile.json>] [--controlled <operator>] [--minutes 14] [--turns 8]
//          [--bare] [--no-guided] [--no-walk] [--hard] [--reactions 0.2,0.3,0.4,0.5] [--seeds-times 1]
//   both starts where the scenario has its -zero.scenario.json; --out: the best list so far, after every step kept
//   --player     tight by default (0.3 s, every cue alike)
//   --bare       from the list's presses alone, each once on its own button: after a changed rule the way from the old list
//                can be longer than from none (round 126)
//   --no-guided  the walk alone; --no-walk: the guided search alone, again and again until it keeps nothing
//   --turns 1    the guided search and one walk
//   --hard       also the cues that are hard to watch: an ultimate gauge at 50 or 75%, a combo off cooldown
//   --reactions  a plain player's lists judged at several reactions, the seeds shared out among them (0.3 s alone by
//                default). At one reaction a search finds lists tuned to its rhythm: on the Si teams +4 to +5% at 0.3 s
//                was −1 to +2% over 0.1 to 0.6 s (the Typhoeus teams' gains held). The guided search stays at 0.3 s.
//   --seeds-times 2  so many times the seeds in every comparison of the walk (casual fights scatter twice as much)
// It ends with what each stage reached on 96 seeds from 30001, which chose nothing, and the CPU and lists it had taken.
// A step from a finished list tries 1,300 to 2,300 lists and takes 2 to 4 min of one thread, so a run of 14 min gets
// about four: go on from --out. Under the lock: node scripts/with-lock.ts --kind single --at worktree --expect 15
//   --name walk node scripts/probes/planning/neighbour-walk.ts …
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { describeRule, describeStep, learnability, mergeEdits, resolveRuleList, startsObjective, stepsOf, visibleBuffs, visibleStacks, type GameData, type PolicyCue, type PolicyRule, type PolicyStep, type ResolvedRuleList, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { guidedOutList, guidedSearch } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns, cutsOf } from "../../../packages/cli/src/ruleruns.ts";
import { controlledVariant, readRuleList, ruleListText } from "../../../packages/cli/src/rules.ts";
import { printHelp } from "../../usage.ts";
import { bareList } from "./guided-ab.ts";

/** A neighbour is judged on 2 seeds, the better ones on 6 more, the best on 24: the share kept each time. */
const SCREEN = [[2, 0.12], [6, 0.2], [24, 0.25]] as const;
/** The last few of a step on fresh seeds. */
const CONFIRM = 96;
const REPORT = { first: 30001, seeds: 96 };
/** What a point of complexity must gain, %: engine COMPLEXITY_PRICE is the guided search's own. */
const PENALTY = 0.2;
const STEPS_A_TURN = 6;

interface Edit { readonly list: RuleList; readonly text: string }
interface Gain { readonly gain: number; readonly se: number }

const parts = (c: PolicyCue): readonly PolicyCue[] => ("all" in c ? c.all : [c]);
const joined = (cs: readonly PolicyCue[]): PolicyCue => (cs.length === 1 ? (cs[0] as PolicyCue) : { all: [...cs] });
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const complexity = (l: RuleList): number => learnability(l).complexity;
const readiesOwn = (c: PolicyCue, s: PolicyStep): boolean => "ultimate" in c && s.cast === "ultimate" && c.ultimate === s.operator;

function pairedGain(from: readonly number[], to: readonly number[]): Gain {
  const d = to.map((x, i) => x - (from[i] as number));
  const m = mean(d);
  const variance = d.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, d.length - 1);
  return { gain: (100 * m) / mean(from), se: (100 * Math.sqrt(variance / d.length)) / mean(from) };
}

/** What a player can see of the team, as conditions. */
export function walkCues(data: GameData, team: readonly string[], hard: boolean): readonly PolicyCue[] {
  const cues: PolicyCue[] = [];
  const both = (c: PolicyCue): void => void cues.push(c, { not: c });
  for (const operator of team) {
    both({ ultimate: operator });
    both({ combo: operator });
    for (const buff of visibleBuffs(data, operator)) both({ buff: { operator, buff } });
    for (const stack of visibleStacks(data, operator)) {
      const max = data.kits.operators[operator]?.stacks?.find((s) => s.id === stack)?.max ?? 1;
      for (const n of new Set([1, Math.ceil(max / 2), max])) cues.push({ stacks: { operator, stack, atLeast: n } }, { stacks: { operator, stack, below: n } });
    }
    if (!hard) continue;
    for (const n of [50, 75]) cues.push({ energy: { operator, atLeast: n } }, { energy: { operator, below: n } });
    both({ comboCooldown: operator });
  }
  cues.push({ staggered: true }, { staggered: false });
  for (const n of [50, 70]) cues.push({ stagger: { atLeast: n } }, { stagger: { below: n } });
  for (const status of ["solidification", "corrosion", "combustion", "electrification"] as const) both({ status });
  for (const element of ["heat", "electric", "cryo", "nature"] as const) both({ infliction: { element } });
  cues.push({ infliction: { atLeast: 1 } }, { infliction: { below: 1 } }, { vulnerable: { atLeast: 1 } }, { vulnerable: { below: 1 } });
  for (const n of [100, 150, 200, 250]) cues.push({ sp: { atLeast: n } });
  return cues;
}

/** Every list one step from this one, before any is checked for what the player can play. */
export function neighbours(data: GameData, team: readonly string[], cues: readonly PolicyCue[], l: RuleList): readonly Edit[] {
  const es: Edit[] = [];
  const says = (r: PolicyRule): string => describeRule(data, r);
  const pressed = (s: PolicyStep): string => describeStep(data, s);
  const put = (rules: readonly PolicyRule[], text: string): void => void es.push({ list: { ...l, rules: [...rules] }, text });
  const battles = team.map((operator): PolicyStep => ({ operator, cast: "battle" }));
  l.rules.forEach((r, i) => {
    const ps = parts(r.when);
    const steps = [...stepsOf(r)];
    const [first] = steps as [PolicyStep];
    const n = `rule ${i + 1} [${says(r)}]`;
    const as = (x: PolicyRule, text: string): void => put(l.rules.map((y, j) => (j === i ? x : y)), text);
    const without = l.rules.filter((_, j) => j !== i);
    put(without, `drop ${n}`);
    l.rules.forEach((_, to) => { if (to !== i) put([...without.slice(0, to), r, ...without.slice(to)], `move ${n} to place ${to + 1}`); });
    if (ps.length > 1) ps.forEach((_, k) => as({ ...r, when: joined(ps.filter((_x, j) => j !== k)) }, `drop condition ${k + 1} of ${n}`));
    const swap = (k: number, c: PolicyCue): PolicyRule => ({ ...r, when: joined(ps.map((x, j) => (j === k ? c : x))) });
    const lightsIt = (c: PolicyCue): boolean => readiesOwn(c, first) || ("combo" in c && first.cast === "combo" && c.combo === first.operator);
    for (const c of cues) {
      const cue = says({ when: c, do: r.do });
      if (ps.length < 3) as({ ...r, when: joined([...ps, c]) }, `add to ${n}: ${cue}`);
      ps.forEach((p, k) => { if (!lightsIt(p)) as(swap(k, c), `in ${n} instead of condition ${k + 1}: ${cue}`); });
    }
    ps.forEach((p, k) => { if ("any" in p) p.any.forEach((c) => as(swap(k, c), `only one of the alternatives in ${n}: ${says({ when: c, do: r.do })}`)); });
    if (steps.length > 1) steps.forEach((s, k) => as({ ...r, do: steps.filter((_, j) => j !== k) }, `drop press ${pressed(s)} of ${n}`));
    if (steps.length === 1 && first.cast !== "battle") for (const b of battles) as({ ...r, do: [b, first] }, `${pressed(b)} before ${n}`);
    if (steps.length < 3) {
      for (const operator of team) for (const cast of ["battle", "combo", "ultimate"] as const) {
        const s: PolicyStep = { operator, cast };
        if (!steps.some((x) => x.operator === operator && x.cast === cast)) as({ ...r, do: [...steps, s] }, `${pressed(s)} after ${n}`);
      }
    }
    if (steps.length === 1 && first.shows) as({ ...r, do: [{ operator: first.operator, cast: first.cast }] }, `drop shows of ${n}`);
  });
  // Ultimates that wait for each other (docs/tried/2026-12-24-guided-ultimate-pairs.diff).
  const ultimates = l.rules.map((r, i) => ({ r, i, steps: stepsOf(r) })).filter(({ steps }) => steps.every((s) => s.cast === "ultimate"));
  for (const a of ultimates) for (const b of ultimates) {
    const steps = [...a.steps, ...b.steps];
    if (a.i === b.i || steps.length > 3 || new Set(steps.map((s) => s.operator)).size < steps.length) continue;
    const others = [...parts(a.r.when), ...parts(b.r.when)].filter((c) => !("ultimate" in c));
    for (const keep of others.length ? [others, []] : [[]]) {
      const both: PolicyRule = { when: { all: [...steps.map((s): PolicyCue => ({ ultimate: s.operator })), ...keep] }, do: steps };
      const at = Math.min(a.i, b.i);
      put(l.rules.flatMap((r, i) => (i === at ? [both] : i === a.i || i === b.i ? [] : [r])), `together: ${says(both)}`);
    }
  }
  // Presses the list has nowhere, and spare SP.
  for (const b of battles) put([...l.rules, { when: { sp: { atLeast: 200 } }, do: [b] }], `new last rule: ${pressed(b)} at 200 SP`);
  for (const operator of team) for (const cast of ["combo", "ultimate"] as const) {
    if (l.rules.some((r) => stepsOf(r).some((s) => s.operator === operator && s.cast === cast))) continue;
    const added: PolicyRule = { when: cast === "combo" ? { combo: operator } : { ultimate: operator }, do: [{ operator, cast }] };
    put([added, ...l.rules], `new first rule: ${says(added)}`);
    put([...l.rules, added], `new last rule: ${says(added)}`);
  }
  es.push({ list: { ...l, opener: [] }, text: "no opener" });
  for (const operator of team) for (const cast of ["battle", "ultimate"] as const) es.push({ list: { ...l, opener: [{ operator, cast }] }, text: `opener ${pressed({ operator, cast })}` });
  return es;
}

/** "X's ultimate is ready" beside other conditions of a rule that presses it says what the button does: left out while searching, as the cue costs 5 of complexity for nothing. */
const withoutOwn = <L extends RuleList>(l: L): L => ({ ...l, rules: l.rules.map((r) => {
  const ps = parts(r.when);
  const rest = ps.filter((c) => !readiesOwn(c, stepsOf(r)[0] as PolicyStep));
  return rest.length > 0 && rest.length < ps.length ? { ...r, when: joined(rest) } : r;
}) });
const withOwn = <L extends RuleList>(l: L): L => ({ ...l, rules: l.rules.map((r) => {
  const ps = parts(r.when);
  const s = stepsOf(r)[0] as PolicyStep;
  return s.cast === "ultimate" && !ps.some((c) => readiesOwn(c, s)) ? { ...r, when: joined([{ ultimate: s.operator }, ...ps]) } : r;
}) });

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string" }, player: { type: "string", default: "tight" }, controlled: { type: "string" },
      minutes: { type: "string", default: "14" }, turns: { type: "string", default: "8" },
      bare: { type: "boolean" }, "no-guided": { type: "boolean" }, "no-walk": { type: "boolean" }, hard: { type: "boolean" }, reactions: { type: "string", default: "0.3" }, "seeds-times": { type: "string", default: "1" },
    },
  });
  const [scenarioFile, startFile] = positionals;
  const { out } = values;
  if (!scenarioFile || !startFile || !out) throw new Error("a scenario, a rules file and --out; --help says the rest");

  const cpuMinutes = (): number => { const u = process.cpuUsage(); return (u.user + u.system) / 60e6; };
  const minutes = Number(values.minutes);
  const late = (): boolean => cpuMinutes() > minutes;
  const log = (s: string): void => console.log(`[${cpuMinutes().toFixed(1)} min] ${s}`);
  const data = loadGameData();
  const zeroFile = scenarioFile.replace(".scenario.json", "-zero.scenario.json");
  const given = readScenario(resolve(scenarioFile));
  const givenZero = existsSync(zeroFile) ? readScenario(resolve(zeroFile)) : undefined;
  const variant = values.controlled ? controlledVariant(data, given, givenZero, values.controlled) : undefined;
  const scenario = variant?.scenario ?? given;
  const zero = variant ? variant.alsoScenario : givenZero;
  const starts = [scenario, ...(zero ? [zero] : [])];
  const team = scenario.team.map((b) => b.operator);
  const player = readPlayer(values.player);
  const times = Number(values["seeds-times"]);
  const CONFIRM_SEEDS = CONFIRM * times;
  const played = values.reactions.split(",").map((reaction) => new SearchRuns(data, { seconds: 300, reaction: Number(reaction), ...(player ? { player } : {}) }));
  const runs = new SearchRuns(data, { seconds: 300, reaction: 0.3, ...(player ? { player } : {}) });
  /** So many seeds from the first, or a few more: as many at each reaction. */
  const dps = (l: ResolvedRuleList, seeds: number, first: number): readonly number[] =>
    played.flatMap((at) => startsObjective(starts.map((s) => at.dps(s, l, Math.ceil(seeds / played.length), first))));
  /** Of five checked fights a start, those where a press cuts its operator's own ultimate short. */
  const cutting = (l: ResolvedRuleList): number => starts.flatMap((s) => runs.play(s, l, 5, 1, { checked: 5 })).filter((r) => cutsOf(r).length > 0).length;
  const cues = walkCues(data, team, values.hard ?? false);

  let compared = 0;
  const startList = resolveRuleList(data, team, readRuleList(resolve(startFile)));
  let current = withoutOwn(values.bare ? resolveRuleList(data, team, bareList(startList)) : startList);
  const seen = new Set<string>([JSON.stringify(current)]);
  const stages: { readonly name: string; readonly list: ResolvedRuleList; readonly minutes: number; readonly compared: number }[] = [];
  const stage = (name: string): void => void stages.push({ name, list: current, minutes: cpuMinutes(), compared });
  const keep = (l: ResolvedRuleList): void => {
    current = l;
    writeFileSync(out, ruleListText(data, withOwn(l), `neighbour-walk.ts from ${startFile}, player ${values.player}${values.controlled ? `, ${values.controlled} controlled` : ""}: ${compared} lists.`));
  };
  let seed = 20001;
  const nextSeeds = (n: number): number => { seed += n; return seed - n; };

  const guided = (): boolean => {
    const r = guidedSearch(data, scenario, current, { ...(player ? { player } : {}), ...(zero ? { also: { scenario: zero, label: "zero" } } : {}), checkSeeds: 0, verifySeeds: 0 });
    compared += r.rounds.reduce((n, x) => n + x.tried.length, 0);
    const list = withoutOwn(guidedOutList(r));
    if (JSON.stringify(list) === JSON.stringify(current)) { log("guided search: nothing"); return false; }
    const first = nextSeeds(CONFIRM_SEEDS);
    const g = pairedGain(dps(current, CONFIRM_SEEDS, first), dps(list, CONFIRM_SEEDS, first));
    log(`guided search: ${g.gain.toFixed(2)} ± ${g.se.toFixed(2)}%, complexity ${complexity(current)} -> ${complexity(list)}`);
    if (g.gain <= g.se) return false;
    keep(list);
    return true;
  };

  /** One step to the best neighbour, or false. */
  const step = (): boolean => {
    const all = neighbours(data, team, cues, current).flatMap(({ list: raw, text }) => {
      let list: ResolvedRuleList;
      try { list = resolveRuleList(data, team, raw); } catch { return []; }
      const key = JSON.stringify(list);
      if (seen.has(key)) return [];
      seen.add(key);
      return starts.every((s) => runs.lacks(s, list).length === 0) ? [{ list, text }] : [];
    });
    compared += all.length;
    const worth = (l: RuleList, g: Gain): number => g.gain - PENALTY * (complexity(l) - complexity(current));
    let pool = all.map((edit) => ({ edit, worth: 0 }));
    for (const [few, share] of SCREEN) {
      const n = few * times;
      const first = nextSeeds(n);
      const base = dps(current, n, first);
      pool = pool.map(({ edit }) => ({ edit, worth: worth(edit.list, pairedGain(base, dps(edit.list, n, first))) })).sort((a, b) => b.worth - a.worth);
      const last = few === SCREEN[SCREEN.length - 1]?.[0];
      pool = pool.slice(0, Math.max(last ? 6 : 24, Math.ceil(pool.length * share))).filter((p) => p.worth > (last ? 0 : -1));
      if (late()) return false;
    }
    const first = nextSeeds(CONFIRM_SEEDS);
    const base = dps(current, CONFIRM_SEEDS, first);
    const judge = (edit: { readonly list: ResolvedRuleList; readonly text: string }) => { const g = pairedGain(base, dps(edit.list, CONFIRM_SEEDS, first)); return { edit, g, worth: worth(edit.list, g) }; };
    const judged = pool.slice(0, 8).map(({ edit }) => judge(edit)).sort((a, b) => b.worth - a.worth);
    // Those that gained and change other rules, together, from the best on, as long as it gains.
    let together = judged[0];
    for (const p of judged.slice(1, 5).filter((x) => x.worth > 0)) {
      const merged = together && mergeEdits(current, together.edit.list, p.edit.list);
      if (!together || !merged) continue;
      const list = resolveRuleList(data, team, merged);
      if (seen.has(JSON.stringify(list))) continue;
      compared++;
      const j = judge({ list, text: `${together.edit.text}; AND ${p.edit.text}` });
      if (j.worth > together.worth) { together = j; judged.unshift(j); }
    }
    const before = cutting(current);
    const pick = judged.find(({ edit: { list }, g, worth: w }) => (complexity(list) <= complexity(current) ? g.gain > -0.4 && w > 0.1 : g.gain > 2 * g.se && w > 0) && cutting(list) <= before);
    if (!pick) { log(`neighbours: none of ${all.length} kept`); return false; }
    log(`neighbours: kept of ${all.length}: ${pick.g.gain.toFixed(2)} ± ${pick.g.se.toFixed(2)}%, complexity ${complexity(current)} -> ${complexity(pick.edit.list)}: ${pick.edit.text}`);
    keep(pick.edit.list);
    return true;
  };

  keep(current);
  stage("the given list");
  for (let turn = 1; turn <= Number(values.turns) && !late(); turn++) {
    let moved = false;
    if (!values["no-guided"]) { moved = guided(); stage(`turn ${turn}: guided search`); }
    if (!values["no-walk"]) {
      for (let n = 1; n <= STEPS_A_TURN && !late() && step(); n++) moved = true;
      stage(`turn ${turn}: walk${late() ? " (time up)" : ""}`);
    }
    if (!moved) break;
  }
  const from = dps((stages[0] as (typeof stages)[number]).list, REPORT.seeds, REPORT.first);
  console.log(`\n${startFile}, player ${values.player}, reaction ${values.reactions} s: ${REPORT.seeds} seeds from ${REPORT.first}, against the given list`);
  console.log("stage | DPS | gain | complexity | CPU min | lists");
  for (const s of stages) {
    const its = dps(s.list, REPORT.seeds, REPORT.first);
    const g = pairedGain(from, its);
    console.log(`${s.name} | ${mean(its).toFixed(0)} | ${g.gain.toFixed(2)} ± ${g.se.toFixed(2)}% | ${complexity(withOwn(s.list))} | ${s.minutes.toFixed(1)} | ${s.compared}`);
  }
  console.log(`\nfights cut short in the checks: ${cutting(current)} of ${5 * starts.length}`);
  current.rules.forEach((r, i) => console.log(`  ${i + 1}. ${describeRule(data, r)}`));
  console.log("EFSIM-DONE neighbour-walk pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
