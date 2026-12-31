// efsim simulate: run a scenario file on the timeline.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { FPS, critTriggers, landedTotal, macroTree, payoffs, setupTable, skeletons, randomOutcomes, rotationShortfalls, searchBeams, upperBound, searchLoop, simulate, simulateDistribution, simulateRuns, type DamageDistribution, type EnergyLost, type RotationSpread, type TimelineResult, type Build, type CritMode, type Element, type GameData, type RotationAction, type TimelineScenario } from "@efsim/engine";
import { readBuild } from "./commands.ts";
import { num, table } from "./format.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** A `<ref>:<path>` scenario (as `git show` names a file at a commit): its ref and path, or null for a plain file. */
export function refScenario(spec: string): { readonly ref: string; readonly path: string } | null {
  const i = spec.indexOf(":");
  if (i <= 0 || existsSync(spec) || /^[A-Za-z]:[\\/]/.test(spec)) return null;
  return { ref: spec.slice(0, i), path: posix.normalize(spec.slice(i + 1).replace(/^\.\//, "")) };
}

/**
 * The scenario or rules file a command reads: the file itself, or for `<ref>:<path>` (round 60, the round-57-teams report
 * point 6: an earlier version of an example, saved under scratch/, failed with ENOENT on its builds, which resolve
 * against the scenario's folder) the scenario and the build files it names, written from that commit under
 * scratch/at-files/<commit>/ at their own paths, so its builds resolve as they did there. `git` runs in `cwd`.
 */
export function scenarioFile(spec: string, cwd = process.cwd(), root = ROOT): string {
  const at = refScenario(spec);
  if (!at) return spec;
  const git = (args: readonly string[]) => spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 << 20 });
  const commit = git(["rev-parse", "--verify", "--quiet", `${at.ref}^{commit}`]);
  if (commit.status !== 0) throw new Error(`${spec}: no such file, and ${at.ref} isn't a commit (<ref>:<path> reads a file at a commit)`);
  const hash = commit.stdout.trim();
  const show = (path: string) => {
    const r = git(["show", `${hash}:${path}`]);
    if (r.status !== 0) throw new Error(`${spec}: ${at.ref} (${hash.slice(0, 9)}) has no ${path}`);
    return r.stdout;
  };
  const dir = join(root, "scratch", "at-files", hash.slice(0, 12));
  const put = (path: string, text: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  const text = show(at.path);
  put(at.path, text);
  const team = (JSON.parse(text) as { team?: unknown[] }).team ?? [];
  for (const b of team) if (typeof b === "string") {
    const path = posix.normalize(posix.join(posix.dirname(at.path), b));
    put(path, show(path));
  }
  return join(dir, at.path);
}

interface RawScenario {
  team: (string | Build)[];
  controlled?: string;
  comboPriority?: string[];
  target: { enemy: string; level: number; controlImmune?: boolean };
  durationSeconds: number;
  crit?: CritMode;
  seed?: number;
  dodge?: { chance: number };
  reachShare?: number;
  teammateAttacks?: boolean;
  startEnergy?: Record<string, number | "full">;
  startStacks?: Record<string, Record<string, number>>;
  rotation: { operator: string; skill: string; at?: number; repeat?: number }[];
  enemyHp?: { at: number; fraction: number }[];
  enemyActions?: { kind: "attack" | "charge" | "recover" | "enrage" | "revival"; at?: number[]; every?: number; from?: number; target?: string; element?: Element }[];
}

export function readScenario(file: string): TimelineScenario {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const schema = (name: string) => JSON.parse(readFileSync(join(ROOT, "schemas", name), "utf8")) as object;
  ajv.addSchema(schema("build.schema.json"));
  const validate = ajv.compile(schema("scenario.schema.json"));
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!validate(raw)) throw new Error(`${file}: ${ajv.errorsText(validate.errors)}`);
  const s = raw as RawScenario;
  const rotation: RotationAction[] = s.rotation.flatMap((a) =>
    Array.from({ length: a.repeat ?? 1 }, () => ({ operator: a.operator, skill: a.skill, ...(a.at !== undefined ? { at: Math.round(a.at * FPS) } : {}) })),
  );
  return {
    team: s.team.map((t) => (typeof t === "string" ? readBuild(resolve(dirname(file), t)) : t)),
    target: s.target,
    durationFrames: Math.round(s.durationSeconds * FPS),
    rotation,
    // Teammates attack on their own unless the scenario says they don't (the owner, 2026-10-26; accuracy plan B0).
    options: { crit: s.crit ?? "expected", ...(s.seed !== undefined ? { seed: s.seed } : {}), ...(s.dodge ? { dodge: s.dodge } : {}), ...(s.reachShare !== undefined ? { reachShare: s.reachShare } : {}), teammateAttacks: s.teammateAttacks ?? true },
    ...(s.controlled ? { controlled: s.controlled } : {}),
    ...(s.comboPriority ? { comboPriority: s.comboPriority } : {}),
    ...(s.startEnergy ? { startEnergy: s.startEnergy } : {}),
    ...(s.startStacks ? { startStacks: s.startStacks } : {}),
    ...(s.enemyHp ? { enemyHp: s.enemyHp.map((e) => ({ from: Math.round(e.at * FPS), fraction: e.fraction })) } : {}),
    ...(s.enemyActions ? { enemyActions: s.enemyActions.map((a) => ({
      kind: a.kind,
      ...(a.at ? { at: a.at.map((t) => Math.round(t * FPS)) } : {}),
      ...(a.every !== undefined ? { every: a.every * FPS } : {}),
      ...(a.from !== undefined ? { from: Math.round(a.from * FPS) } : {}),
      ...(a.target ? { target: a.target } : {}),
      ...(a.element ? { element: a.element } : {}),
    })) } : {}),
  };
}

/**
 * One battle of the scenario, and with expected crits the total's distribution (engine simulateDistribution: mean,
 * standard deviation, Cornish–Fisher 5–95% range, bounds), over `battles` seeded battles when outcomes change what
 * happens later. With rolled crits (or never / always and random outcomes) a note that it's one battle of a
 * distribution (unless `runs` was asked for, which prints formatRuns instead).
 */
export function formatSimulation(data: GameData, scenario: TimelineScenario, verbose: boolean, battles?: number): string {
  const text = formatResult(data, scenario, simulate(data, scenario), verbose);
  const [first, ...rest] = text.split("\n");
  if (scenario.options.crit === "expected" || scenario.options.crit === "distribution") {
    const d = simulateDistribution(data, scenario, battles !== undefined ? { battles } : {});
    const offCrits = scenario.options.crit === "expected" ? critTriggers(data, scenario) : [];
    return [first, ...formatDistribution(d, offCrits), ...rest].join("\n");
  }
  const random = randomOutcomes(data, scenario);
  if (random.length === 0) return text;
  return [
    first,
    `Note: random outcomes (${random.join("; ")}): this is one battle (seed ${scenario.options.seed ?? 1}) of a distribution; --runs n shows the spread over n battles.`,
    ...rest,
  ].join("\n");
}

/** A total's distribution as lines (formatSimulation). `offCrits`: crit-triggered effects the one battle above (expected crits) never fires. */
export function formatDistribution(d: DamageDistribution, offCrits: readonly string[]): string[] {
  const n = (x: number) => num(Math.round(x), 0);
  const seeds = d.battles === 1 ? `seed ${d.seed}` : `seeds ${d.seed}–${d.seed + d.battles - 1}`;
  const over = d.battles > 1 ? ` over ${d.battles} battles` : "";
  const boundsOver = d.boundsOver > 1 ? `, bounds over ${d.boundsOver} battles` : "";
  return [
    `Distribution of the total${over}: mean ${n(d.mean)}${d.battles > 1 ? ` (± ${n(d.meanError)} standard error from ${d.battles} battles)` : ""}, standard deviation ${n(d.sd)} (${d.mean ? ((d.sd / d.mean) * 100).toFixed(1) : "0.0"}%);` +
      ` 5–95% ≈ ${n(d.p5)} – ${n(d.p95)} (Cornish–Fisher, skew ${d.skew.toFixed(2)}); bounds ${n(d.min)} – ${n(d.max)} (no crits and fewest random landings / every hit crits and most${boundsOver}).`,
    ...(d.battles > 1 ? [`  Random outcomes that change what follows (${d.random.join("; ")}): ${d.battles} seeded battles (${seeds}${d.crit === "distribution" ? "; crit distribution: the hits and statuses a crit-triggered effect could fire on roll, the others count as distributions" : ""}), combined.${d.illegal ? ` Not legal in ${d.illegal} of them (left out).` : ""}`] : []),
    ...(offCrits.length ? [`  The total above is one battle with expected crits, in which crit-triggered effects never fire (${offCrits.join("; ")}); the distribution plays them.`] : []),
    ...(d.boundsNote ? [`  Note: ${d.boundsNote}.`] : []),
  ];
}

/** The spread of a rotation's damage over many battles with rolled crits, beside its expected-crit total. */
export function formatRuns(data: GameData, scenario: TimelineScenario, runs: number): string {
  const r = simulateRuns(data, scenario, runs);
  const expected = simulate(data, { ...scenario, options: { ...scenario.options, crit: "expected" } }).total;
  const n = (x: number) => num(Math.round(x), 0);
  return [
    `${runs} battles with rolled crits (seeds ${r.seed}–${r.seed + runs - 1}) vs ${data.enemies[scenario.target.enemy]?.name ?? scenario.target.enemy} Lv${scenario.target.level}:`,
    "",
    table(
      ["", "total damage"],
      [
        ["mean", n(r.mean)],
        ["standard deviation", `${n(r.sd)} (${r.mean ? ((r.sd / r.mean) * 100).toFixed(1) : "0.0"}%)`],
        ["min", n(r.min)],
        ["5th percentile", n(r.p5)],
        ["median", n(r.p50)],
        ["95th percentile", n(r.p95)],
        ["max", n(r.max)],
        ["expected crits", n(expected)],
      ],
      ["l", "r"],
    ),
  ].join("\n");
}

/** A search result's distribution over seeded battles, beside the one battle with the scenario's own seed. */
export function formatSpread(data: GameData, scenario: TimelineScenario, spread: RotationSpread, single: number): string {
  const n = (x: number) => num(Math.round(x), 0);
  const legal = spread.runs - spread.illegal;
  return [
    `The found rotation over ${spread.runs} battles (seeds ${spread.seed}–${spread.seed + spread.runs - 1}, crit: ${scenario.options.crit}) vs ${data.enemies[scenario.target.enemy]?.name ?? scenario.target.enemy} Lv${scenario.target.level}:`,
    ...(spread.illegal > 0 ? [`Not legal in ${spread.illegal} of them (an action's random outcome went otherwise there); the figures are over the other ${legal}.`] : []),
    "",
    table(
      ["", "total damage"],
      [
        ["mean", n(spread.mean)],
        ["standard deviation", `${n(spread.sd)} (${spread.mean ? ((spread.sd / spread.mean) * 100).toFixed(1) : "0.0"}%)`],
        ["min", n(spread.min)],
        ["5th percentile", n(spread.p5)],
        ["median", n(spread.p50)],
        ["95th percentile", n(spread.p95)],
        ["max", n(spread.max)],
        [`one battle (seed ${scenario.options.seed ?? 1})`, n(single)],
      ],
      ["l", "r"],
    ),
  ].join("\n");
}

/** The beam widths `efsim search` runs for `--beam w`: w/2, w and 2w (searchBeams), or w alone with `single`. */
export function searchWidths(beam: number, single: boolean): number[] {
  return single ? [beam] : [...new Set([Math.max(1, Math.round(beam / 2)), beam, beam * 2])];
}

/**
 * Search a rotation for the scenario's team (its own rotation is ignored) at beam widths w/2, w and 2w (or w alone:
 * `single`), keep the best, and say how far apart the widths' results are; optionally save it as a scenario that
 * `simulate` replays.
 */
export function searchCommand(
  data: GameData,
  scenario: TimelineScenario,
  options: { beam: number; single?: boolean; swaps?: boolean; out?: string; seeds?: number; percentile?: number; runs?: number; verbose: boolean; prune?: boolean; macros?: boolean; skeletons?: boolean; setup?: "score" | "share" },
): string {
  const { rotation: _ignored, ...rest } = scenario;
  const widths = searchWidths(options.beam, options.single ?? false);
  const seconds = new Map<number, number>();
  // Pruning (docs/design/search.md "Pruning the search"): dominance, and branch and bound on the payoff table's ceilings.
  const tBound = Date.now();
  // Planning from the payoffs (docs/design/search.md "Payoffs and chains", phase 3): one payoff table with what's asked for:
  // ceilings for the bound and the setup value, chains for macros and skeletons (merges measured for skeletons).
  const wantCeilings = options.prune === true || options.setup !== undefined;
  const wantChains = options.macros === true || options.skeletons === true;
  const report = wantCeilings || wantChains ? payoffs(data, rest, { ceilings: wantCeilings, chains: wantChains, measure: options.skeletons ? 10 : 0 }) : undefined;
  const bound = options.prune && report ? upperBound(report) : undefined;
  const macros = options.macros && report ? macroTree(report.steps, report.chains) : undefined;
  const setup = options.setup && report ? setupTable(report) : undefined;
  const tableSeconds = (Date.now() - tBound) / 1000;
  const tSkeletons = Date.now();
  const sk = options.skeletons && report ? skeletons(data, rest, report) : undefined;
  const skeletonSeconds = (Date.now() - tSkeletons) / 1000;
  let t = Date.now();
  const found = searchBeams(data, rest, {
    beams: widths,
    swaps: options.swaps ?? false,
    ...(options.seeds !== undefined ? { seeds: options.seeds } : {}),
    ...(options.percentile !== undefined ? { percentile: options.percentile } : {}),
    ...(options.runs !== undefined ? { runs: options.runs } : {}),
    ...(bound ? { dominance: true, bound } : {}),
    ...(macros ? { macros } : {}),
    ...(setup ? { setup, ...(options.setup === "share" ? { setupShare: true } : {}) } : {}),
    ...(sk ? { skeletons: sk } : {}),
  }, (_r, w) => {
    const now = Date.now();
    seconds.set(w, (now - t) / 1000);
    t = now;
  });
  const total = [...seconds.values()].reduce((a, b) => a + b, 0);
  const states = found.beams.reduce((a, b) => a + b.expanded, 0);
  const seeds = found.seeds.length === 1 ? `seed ${found.seeds[0]}` : `seeds ${found.seeds[0]}–${found.seeds.at(-1)}`;
  const ranked = typeof found.rankedBy === "string" ? "the mean" : `percentile ${found.rankedBy.percentile}`;
  // Played in the search's crit mode (rolled for crit-triggered effects under expected crits: searchCritMode).
  const full = { ...scenario, rotation: found.rotation, options: { ...scenario.options, crit: found.crit } };
  const what = found.random.length > 0 ? `${ranked} of ${found.seeds.length} battles` : "damage";
  const capped = found.beams.filter((b) => b.capped);
  const lines = [
    widths.length === 1
      ? `Searched ${states} states (beam ${widths[0]}) in ${total.toFixed(1)} s.`
      : `Searched beams ${widths.join(", ")} (${states} states, ${total.toFixed(1)} s); the best at beam ${found.beamWidth}:`,
    ...(widths.length === 1 ? [] : [
      ...found.beams.map((b) => `  beam ${String(b.beamWidth).padStart(3)}: ${num(Math.round(b.score), 0)} (${what}; ${b.expanded} states, ${(seconds.get(b.beamWidth) ?? 0).toFixed(1)} s)${b.beamWidth === found.beamWidth ? "  best" : ""}`),
      `  Spread ${(found.beamSpread * 100).toFixed(1)}%: ${found.beamSpread < 0.01 ? "the widths agree within 1%." : "wider beams still found more (each keeps the narrower ones' best and may beat it), so a wider beam may find more again. Treat the best as a lower bound."}`,
    ]),
    ...(bound
      ? [`Pruned (bound table ${tableSeconds.toFixed(1)} s${bound.unbounded ? `, unbounded: ${bound.unbounded}` : ""}): ${found.beams.map((b) => `beam ${b.beamWidth}: ${b.counts.dominated} dominated, ${b.counts.bounded} bounded${b.counts.boundMisses ? `, ${b.counts.boundMisses} states of the guide's line under the bound (it wasn't admissible there; kept)` : ""}`).join("; ")}.`]
      : []),
    ...(report ? [`Payoff table: ${tableSeconds.toFixed(1)} s (${plural(report.chains.length, "chain")}, ${plural(report.ceilings.length, "ceiling")}).`] : []),
    ...(macros && report ? [`Macros (${plural(report.chains.length, "chain")} as one choice each): ${found.beams.map((b) => `beam ${b.beamWidth}: ${b.counts.macros} children`).join("; ")}.`] : []),
    ...(sk ? [`Skeletons (${skeletonSeconds.toFixed(1)} s), guides at every width: ${sk.map((x) => num(Math.round(x.damage), 0)).join(" / ")}.`] : []),
    ...(setup ? [`Setup value (${setup.payoffs.length} payoffs) ${options.setup === "share" ? "ranks the beam's extra share" : "in the score"}.`] : []),
    ...capped.map((b) => `Warning: beam ${b.beamWidth} stopped at the expansion cap (${b.expanded} states) before the fight's end: its rotation is the best found by then.`),
    ...(found.random.length > 0 ? [`Random outcomes (${found.random.join("; ")}): each candidate ranked by ${ranked} of ${found.seeds.length} battle${found.seeds.length === 1 ? "" : "s"} (${seeds}).`] : []),
    "",
    formatResult(data, full, found.result, options.verbose),
    ...(found.spread ? ["", formatSpread(data, full, found.spread, found.result.total)] : []),
  ];
  if (options.out) {
    const doc = scenarioDoc(scenario, found.rotation, found.crit, scenario.durationFrames, `Rotation found by efsim search (beam ${found.beamWidth} of ${widths.join(", ")}${found.random.length > 0 ? `, ranked by ${ranked} of ${found.seeds.length} seeded battles` : ""}); replays with efsim simulate.`);
    writeFileSync(options.out, JSON.stringify(doc, null, 2) + "\n");
    lines.push("", `Wrote ${options.out}.`);
  }
  return lines.join("\n");
}

/** Whether a strict rotation gives back what it took from the fight's start (engine shortfalls), said under its total. */
export function paidLine(data: GameData, scenario: TimelineScenario): string {
  const short = rotationShortfalls(data, scenario);
  if (short.length === 0) return "Pays for itself: it ends with at least the SP, energy and stacks it began with.";
  const what = short.map((s) => `${s.operator === undefined ? "" : `${data.operators[s.operator]?.name ?? s.operator} `}${s.what} ${Math.round(s.start)} → ${Math.round(s.end)}`);
  return `Can't be repeated as it is: it ends with less than it began with (${what.join(", ")}), so its DPS holds for a fight of this length only.`;
}

/** A scenario file's contents for a found rotation (efsim search --out). */
export function scenarioDoc(scenario: TimelineScenario, rotation: readonly RotationAction[], crit: CritMode, durationFrames: number, description: string): Record<string, unknown> {
  return {
    $schema: "../schemas/scenario.schema.json",
    description,
    team: scenario.team,
    target: scenario.target,
    ...(scenario.controlled ? { controlled: scenario.controlled } : {}),
    ...(scenario.comboPriority ? { comboPriority: scenario.comboPriority } : {}),
    ...(scenario.startEnergy ? { startEnergy: scenario.startEnergy } : {}),
    ...(scenario.startStacks ? { startStacks: scenario.startStacks } : {}),
    durationSeconds: durationFrames / FPS,
    crit,
    ...(scenario.options.seed !== undefined ? { seed: scenario.options.seed } : {}),
    ...(scenario.options.dodge ? { dodge: scenario.options.dodge } : {}),
    ...(scenario.options.reachShare !== undefined ? { reachShare: scenario.options.reachShare } : {}),
    ...(scenario.options.teammateAttacks === false ? { teammateAttacks: false } : {}),
    ...(scenario.enemyHp ? { enemyHp: scenario.enemyHp.map((e) => ({ at: e.from / FPS, fraction: e.fraction })) } : {}),
    ...(scenario.enemyActions ? { enemyActions: scenario.enemyActions.map((a) => ({ ...a, ...(a.at ? { at: a.at.map((f) => f / FPS) } : {}), ...(a.every !== undefined ? { every: a.every / FPS } : {}), ...(a.from !== undefined ? { from: a.from / FPS } : {}) })) } : {}),
    rotation: rotation.map((a) => ({ operator: a.operator, skill: a.skill, ...(a.at !== undefined ? { at: a.at / FPS } : {}) })),
  };
}

/**
 * A fixed rotation's steps the simulation started later than their `at` (the earliest legal frame came after it), and
 * how many it started only past the fight's end: what `efsim simulate` says under its total (round 102, the owner: a
 * run says what it played otherwise than asked). A step's cast: the operator's next cast of the skill.
 */
export function lateSteps(scenario: Pick<TimelineScenario, "rotation" | "durationFrames">, r: Pick<TimelineResult, "casts">): { readonly late: readonly { readonly operator: string; readonly skill: string; readonly frame: number; readonly late: number }[]; readonly pastEnd: number } {
  const casts = r.casts.filter((c) => !c.teammate);
  const late: { operator: string; skill: string; frame: number; late: number }[] = [];
  let [from, pastEnd] = [0, 0];
  for (const a of scenario.rotation) {
    const i = casts.findIndex((c, k) => k >= from && c.operator === a.operator && c.skill === a.skill);
    const cast = casts[i];
    if (!cast) continue;
    from = i + 1;
    if (cast.frame > scenario.durationFrames) pastEnd++;
    if (a.at !== undefined && cast.frame > a.at) late.push({ operator: a.operator, skill: a.skill, frame: cast.frame, late: cast.frame - a.at });
  }
  return { late, pastEnd };
}

/** A rotation's skills (every action but basic attacks) with their times, and the basic attacks between them counted. */
function formatActions(data: GameData, actions: readonly RotationAction[]): string[] {
  const out: string[] = [];
  let basics = 0;
  const flush = () => {
    if (basics) out.push(`    … ${basics} basic attack${basics === 1 ? "" : "s"}`);
    basics = 0;
  };
  for (const a of actions) {
    if (data.kits.operators[a.operator]?.skills.find((s) => s.skillId === a.skill)?.kind === "basic") {
      basics++;
      continue;
    }
    flush();
    out.push(`  ${((a.at ?? 0) / FPS).toFixed(2).padStart(6)} s  ${data.operators[a.operator]?.name ?? a.operator}: ${a.skill}`);
  }
  flush();
  return out;
}

/**
 * efsim search --loop: an opener and a loop (searchLoop) at beam w: rounds from a cast of the slowest ultimate to its
 * next, each the best closing plan from where the last ended or the last one replayed, until one plays `repeats` more
 * times exactly; optionally the opener and `loops` plays of the loop saved as a scenario that `simulate` replays.
 */
export function loopCommand(data: GameData, scenario: TimelineScenario, options: { beam: number; swaps?: boolean; sync?: boolean; out?: string; loops?: number; rounds?: number; progress?: (line: string) => void }): string {
  const { rotation: _ignored, ...rest } = scenario;
  const t = Date.now();
  const s = (f: number) => `${(f / FPS).toFixed(1)} s`;
  const n = (x: number) => num(Math.round(x), 0);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const bar = (op: string) => r.ultimates?.find((u) => u.operator === op)?.bar;
  // Per operator: the energy lost while its ultimate was held (share of its bar), and what else was lost to a full bar.
  const lostText = (e: EnergyLost) =>
    Object.entries(e.lost)
      .map(([op, all]) => {
        const held = e.held[op] ?? 0;
        const share = bar(op) ? ` (${((held / (bar(op) as number)) * 100).toFixed(0)}% of a bar)` : "";
        return `${name(op)} ${n(held)}${share}${all - held >= 0.5 ? ` + ${n(all - held)} otherwise` : ""}`;
      })
      .join(", ");
  const r = searchLoop(data, rest, {
    beamWidth: options.beam,
    swaps: options.swaps ?? false,
    sync: options.sync ?? false,
    ...(options.loops !== undefined ? { plays: options.loops } : {}),
    ...(options.rounds !== undefined ? { maxRepetitions: options.rounds } : {}),
    ...(options.progress ? { onRound: (x) => options.progress?.(`round at ${s(x.start)}: ${x.replayed ? "replayed" : x.shifted ? `the last moved ${s(x.shifted)} later` : x.closes !== "no" ? `new plan (plays again from its end${x.closes === "shifted" ? ", moved later" : ""})` : "new plan"}, ${s(x.frames)}, score ${n(x.score)}${x.replayFailure ? ` (the last doesn't replay: ${x.replayFailure.slice(0, 120)})` : ""} (${((Date.now() - t) / 1000).toFixed(0)} s)`) } : {}),
  });
  const rounds = `${r.repetitions.length} round${r.repetitions.length === 1 ? "" : "s"}`;
  const lines = [
    r.ultimates
      ? `Searched ${r.opener ? `an opener to the first moment every ultimate is ready (over ${s(r.horizonFrames)})` : "no opener (every ultimate is ready at the start)"} and ${rounds} (beam ${options.beam}, ${((Date.now() - t) / 1000).toFixed(1)} s).`
      : `Searched an opener over ${s(r.horizonFrames)} and ${rounds} (beam ${options.beam}, ${((Date.now() - t) / 1000).toFixed(1)} s).`,
    ...(r.boundary ? [`Each round runs from ${name(r.boundary.operator)}'s ultimate (${r.boundary.skill}, the slowest to recharge) to its next cast.`] : []),
    ...(r.ultimates ? [`Each round runs from a moment every ultimate is ready (${r.ultimates.map((u) => name(u.operator)).join(", ")}) to the first step after which every one is ready again, each cast at least once.`] : []),
    "",
    table(
      ["round", "starts", "length", "damage", "DPS", "plan", "ultimate energy lost while held"],
      r.repetitions.map((c, i) => [String(i + 1), s(c.start), s(c.frames), n(c.damage), n(c.damage / (c.frames / FPS)), c.replayed ? "the last, replayed" : c.shifted ? `the last, moved ${s(c.shifted)} later` : "new", lostText(c.energyLost) || "none"]),
      ["r", "r", "r", "r", "r", "l", "l"],
    ),
    "",
  ];
  const l = r.loop;
  if (l) {
    lines.push(
      `Loop: rounds ${l.first + 1}–${l.first + l.plays} play the same actions at the same times; ${s(l.frames)}, ${n(l.dps)} DPS over its ${l.plays} plays, their damage per second ${(l.damageApart * 100).toFixed(1)}% apart (${l.agrees ? "within" : "beyond"} ${(r.tolerance * 100).toFixed(0)}%${l.agrees ? "" : ": the enemy's Stagger windows fall in different plays"}).`,
      "",
      `Ultimate energy lost at full bars while held, a play (+ lost otherwise to full bars): ${lostText(l.energyLost) || "none"}.`,
      "",
      `Opener (${s(l.openerFrames)}, ${n(l.openerDamage)} damage):`,
      ...formatActions(data, l.opener),
      "",
      `Loop (${s(l.frames)}, times from its start):`,
      ...formatActions(data, l.actions),
    );
    if (r.reason) lines.push("", `Note: ${r.reason}.`);
  } else lines.push(`No loop: ${r.reason ?? "no plan repeated"}. The rounds above are each the best closing plan from where the last ended; their mean is the sustained DPS to expect.`);
  lines.push("", `Opener and ${l ? `${l.plays} plays of the loop` : "all rounds"}: ${n(r.total)} damage in ${s(r.frames)}, ${n(r.dps)} DPS (simulate replays it).`);
  if (options.out) {
    writeFileSync(options.out, JSON.stringify(scenarioDoc(scenario, r.rotation, scenario.options.crit, r.frames, l ? `Opener and ${l.plays} plays of a ${s(l.frames)} loop found by efsim search --loop${options.sync ? " --sync" : ""} (beam ${options.beam}); replays with efsim simulate.` : `Opener and ${r.repetitions.length} rounds found by efsim search --loop${options.sync ? " --sync" : ""} (beam ${options.beam}, no loop); replays with efsim simulate.`), null, 2) + "\n");
    lines.push("", `Wrote ${options.out}.`);
  }
  return lines.join("\n");
}

export function formatResult(data: GameData, scenario: TimelineScenario, r: TimelineResult, verbose: boolean): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const { late, pastEnd } = lateSteps(scenario, r);
  const worst = [...late].sort((a, b) => b.late - a.late)[0];
  const out = [
    `Total ${num(Math.round(r.total), 0)} damage in ${(r.lastHitFrame / FPS).toFixed(2)} s (last hit) → ${num(Math.round(r.dps), 0)} DPS` +
      ` vs ${data.enemies[scenario.target.enemy]?.name ?? scenario.target.enemy} Lv${scenario.target.level}, crit: ${scenario.options.crit}` +
      (scenario.options.crit === "rolled" ? ` (seed ${scenario.options.seed ?? 1}: ${r.hits.filter((h) => h.crit).length} of ${r.hits.filter((h) => h.crit !== undefined).length} hits crit)` : "") +
      (scenario.options.dodge ? `, perfect dodges ${r.casts.filter((c) => c.skill === "dodge").length} (chance ${scenario.options.dodge.chance})` : ""),
    `Steps: all ${scenario.rotation.length} played (one that can't start refuses the whole run); ${worst ? `${late.length} started later than its \`at\` (the most ${(worst.late / FPS).toFixed(2)} s: ${name(worst.operator)} ${worst.skill.replace(/^chr_\d+_[a-z]+_/, "")} at ${(worst.frame / FPS).toFixed(2)} s)` : "none started later than its `at`"}${pastEnd ? `; ${pastEnd} only after the fight's end` : ""}.`,
    ...(scenario.rotation.length > 0 ? [paidLine(data, scenario)] : []),
    "",
    table(
      ["operator", "damage", "share"],
      Object.entries(r.perOperator).map(([op, d]) => [name(op), num(Math.round(d), 0), r.total ? `${((d / r.total) * 100).toFixed(1)}%` : "-"]),
      ["l", "r", "r"],
    ),
    "",
    table(
      ["time", "operator", "skill", "SP after", "energy after"],
      r.casts.map((c) => [`${(c.frame / FPS).toFixed(2)} s`, name(c.operator), c.skill.replace(/^chr_\d+_[a-z]+_/, "") + (c.teammate ? " (own)" : ""), c.spAfter.toFixed(0), c.energyAfter.toFixed(1)]),
      ["r", "l", "l", "r", "r"],
    ),
  ];
  const reactions = r.reactions.filter((e) => e.kind !== "combustionTick");
  if (reactions.length) {
    const what = (e: (typeof reactions)[number]) =>
      e.kind === "burst" ? `${e.element} burst`
      : e.kind === "reaction" ? `${e.status} level ${e.level}${e.consumed ? ` (consumed ${e.consumed})` : " (forced)"}`
      : e.kind === "consumed" ? `consumed ${e.stacks} ${e.element}`
      : e.kind === "statusConsumed" ? `consumed ${e.status} level ${e.level}`
      : e.kind === "physical" ? `${e.status} level ${e.level}${e.forced ? " (forced)" : ""}`
      : e.kind === "vulnerable" ? `vulnerable ${e.stacks} stack${e.stacks === 1 ? "" : "s"}`
      : e.kind === "shatter" ? `shatter (solidification level ${e.level})`
      : e.kind === "control" ? `${e.status} (${(e.frames / FPS).toFixed(2)} s)` : "";
    const ticks = r.hits.filter((h) => h.skillId === "reaction:combustionTick");
    out.push(
      "",
      table(["time", "operator", "arts reaction"], reactions.map((e) => [`${(e.frame / FPS).toFixed(2)} s`, name(e.operator), what(e)]), ["r", "l", "l"]),
      ...(ticks.length ? [`Combustion ticks: ${ticks.length}, ${num(Math.round(landedTotal(ticks)), 0)} damage`] : []),
    );
  }
  if (verbose) {
    out.push("", table(["time", "operator", "hit", "damage"], r.hits.map((h) => [`${(h.frame / FPS).toFixed(2)} s`, name(h.operator), `${h.skillId.replace(/^chr_\d+_[a-z]+_/, "")} ${h.hitId}`, num(h.damage, 0)]), ["r", "l", "l", "r"]));
  }
  out.push("", "Assumptions (v1 timeline):", ...r.assumptions.map((a) => `  - ${a}`));
  return out.join("\n");
}

const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
