// Accuracy round 67 (agent B, teammates' own attacks): each development fight's logged teammate attacks, step by step,
// against what the engine's teammate model (packages/engine/src/timeline/teammates.ts) plays in the same free time.
// packages/logs teammatesteps.ts teammateSteps: the log check's replay's presses forced at their logged frames
// (ungated), so who is controlled when and each operator's own skills are the log's; an operator's free time is when
// it is neither controlled nor in its own action (a skill's exclusive time and its own hits) and the enemy is there.
// Per operator: its free seconds, the log's steps (the replay's teammate casts), hits and damage, the model's, and the
// model's share over the log's; then the same by free stretch length, by what came before the stretch (a skill's
// kind, a swap away, the fight's start) and by the operator's reach class (its attack 1's, timeline/reach.ts
// reachClass: melee, ranged, far). `--against <id>=<r>[,<id>=<r>…]` (repeatable) plays the model under other readings
// on the same replays, a column each: the count before and after a teammate reading's change. `--log-timing`: the log's
// own timing in the first reading's free stretches, by reach class, by what came before and by both: the first step's
// delay into a stretch of 4 s or more that has one (quartiles), the gap after a full chain to the next step inside the
// stretch, and the stretches of 2–4, 4–8 and 8–16 s with no step.
// A grid over the pause or one start delay (the round-67 fit ran these counts under temporary readings): their free
// values, `--against teammate-pause=5.5s --against teammate-pause=6.5s,teammate-start=3s` (the readings' numeric
// ranges, round 68: engine assumptions.ts EngineAssumption.numeric). The opening's or one class's delay alone is a
// constant: `node scripts/with-lock.ts --name teammate-steps --kind single --at worktree --set
// 'packages/engine/src/timeline/teammates.ts:TEAMMATE_OPENING_FRAMES=180' node scripts/probes/teammates/teammate-steps.ts`
// (TEAMMATE_START_FRAMES takes an object's source text).
// 2026-12-09 (round 67, the 94 one-target development fights, 7710 logged steps): under the old readings
// (teammate-start `at-once`, teammate-pause 6.5 s) the model played +41.8% steps, +40.9% damage in the log's free time;
// the excess sat in the stretches under 8 s and at the fight's start (a teammate attacked at once on becoming free,
// the logs' a median 1.3 s later ranged, 2.7 s melee, 4.8 s at the opening). The defaults since (reach: melee 3.5 s,
// ranged and far 2 s, 4 s more at the opening; pause 6 s): docs/design/assumptions.md "teammate-start".
//
// Usage: node scripts/probes/teammates/teammate-steps.ts [ids…] [--assume <id>=<r>]… [--against <id>=<r>[,…]]… [--fights] [--log-timing] [--json] [--rows <file.jsonl>] [--compare <before.jsonl>]
//        node scripts/probes/teammates/teammate-steps.ts --from <file.jsonl> [--fights] [--log-timing] [--compare <before.jsonl>]
//
// --compare <before.jsonl>: another code's (or reading's) rows file against this run's (or --from's) first reading,
// the change a teammate-model or pre-fight change made: per operator its free seconds and the model's steps before →
// after (the log's beside), then each fight and operator whose model steps or free frames moved, and the fights only
// one side has (round 71, the round-70-unaided-variants report point 5: two runs' --rows files had been joined by a
// scratch script). Both sides' rows: `--rows` at each code (`with-lock --at <ref>`), then `--from <after> --compare
// <before>` in seconds.
//
// --rows <file.jsonl>: each fight's and reading's whole run (its TeammateStepsRun, step lists included), one line
// each, written as the replays go; --from <file.jsonl> prints the same tables from such a file with no replay
// (seconds, no lock), its readings and fights as the run that wrote it had them. A number a doc quotes from this probe
// names the rows file's command, so it is printed again in seconds (round 68, the round-67-teammates report point 6:
// a median quoted from an earlier run of the probe, after its stretch filter changed, took a locked run to correct).
//
// Development logs only (devFixtures: verified and pending; never fixtures/holdout/); several-targets fights left out.
// Every fight's replay: about ten minutes for all of them, so run it under the lock in the background
// (`node scripts/with-lock.ts --name teammate-steps --kind single --at worktree node scripts/probes/teammates/teammate-steps.ts > scratch/x.txt`).
// --json: one line per fight and reading (its TeammateStepsRun, the step lists left out).

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { reachClass, type GameData } from "@efsim/engine";
import { devFixtures, logBuffReplay, stretchLengthClass, tallyTeammates, teammateSteps, type TeammateStep, type TeammateStepsRun, type TeammateTally } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** The arguments: fixture ids, readings to play under, readings to compare. */
export interface StepsArgs {
  readonly ids: readonly string[];
  readonly assume: Readonly<Record<string, string>>;
  readonly against: readonly Readonly<Record<string, string>>[];
  readonly fights: boolean;
  readonly logTiming: boolean;
  readonly json: boolean;
  /** --rows: the file each run's line is written to. */
  readonly rows?: string;
  /** --from: a rows file the tables are printed from, nothing replayed. */
  readonly from?: string;
  /** --compare: a rows file whose first reading is the "before" side against this run's first reading. */
  readonly compare?: string;
}

export function parseArgs(argv: readonly string[]): StepsArgs {
  const ids: string[] = [];
  const assume: Record<string, string> = {};
  const against: Record<string, string>[] = [];
  let fights = false;
  let logTiming = false;
  let json = false;
  let rows: string | undefined;
  let from: string | undefined;
  let compare: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--fights") fights = true;
    else if (a === "--log-timing") logTiming = true;
    else if (a === "--json") json = true;
    else if (a === "--rows" || a === "--from" || a === "--compare") {
      const v = argv[++i];
      if (!v || v.startsWith("--")) throw new Error(`${a} takes a file`);
      if (a === "--rows") rows = v;
      else if (a === "--from") from = v;
      else compare = v;
    }
    else if (a === "--assume" || a === "--against") {
      const v = argv[++i];
      const pairs = (v ?? "").split(",").map((p) => /^([^=]+)=(.+)$/.exec(p));
      if (!v || pairs.some((m) => !m) || (a === "--assume" && pairs.length > 1)) throw new Error(`${a} takes <id>=<reading>${a === "--against" ? "[,<id>=<reading>…]" : ""}`);
      const readings = Object.fromEntries(pairs.map((m) => [m?.[1] as string, m?.[2] as string]));
      if (a === "--assume") Object.assign(assume, readings);
      else against.push(readings);
    } else if (a.startsWith("--")) throw new Error(`unknown option ${a}`);
    else ids.push(a);
  }
  if (from !== undefined && (ids.length || Object.keys(assume).length || against.length || json || rows !== undefined)) throw new Error("--from prints a rows file's tables: no fixtures, readings, --json or --rows with it (its readings and fights are the file's)");
  if (compare !== undefined && json) throw new Error("--compare prints a table: not with --json");
  return { ids, assume, against, fights, logTiming, json, ...(rows !== undefined ? { rows } : {}), ...(from !== undefined ? { from } : {}), ...(compare !== undefined ? { compare } : {}) };
}

/** One fight and operator whose model steps or free frames moved between two runs (--compare). */
export interface StepsMove {
  readonly log: string;
  readonly operator: string;
  readonly free: readonly [number, number];
  readonly model: readonly [number, number];
  /** The log's steps in its free stretches, each side (they move only with the free time). */
  readonly logged: readonly [number, number];
}

/** The fights and operators whose model steps or free frames differ between two runs of the same fights, in fight order. */
export function movedRows(before: readonly TeammateStepsRun[], after: readonly TeammateStepsRun[]): StepsMove[] {
  const old = new Map(before.map((r) => [r.log, r]));
  const out: StepsMove[] = [];
  for (const run of after) {
    const b = old.get(run.log);
    if (!b) continue;
    for (const row of run.rows) {
      const was = b.rows.find((x) => x.operator === row.operator);
      if (!was) continue;
      if (was.freeFrames === row.freeFrames && was.model.steps === row.model.steps) continue;
      out.push({ log: run.log, operator: row.operator, free: [was.freeFrames, row.freeFrames], model: [was.model.steps, row.model.steps], logged: [was.log.steps, row.log.steps] });
    }
  }
  return out;
}

/** --compare's lines: per operator (and all) before → after over the fights both runs have, the moved rows, the fights only one has. */
export function compareLines(data: GameData, labels: readonly [string, string], before: readonly TeammateStepsRun[], after: readonly TeammateStepsRun[]): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const both = new Set(before.map((r) => r.log).filter((l) => after.some((r) => r.log === l)));
  const [b, a] = [before.filter((r) => both.has(r.log)), after.filter((r) => both.has(r.log))];
  const [tb, ta] = [b, a].map((runs) => tallyTeammates(runs, (row) => name(row.operator))) as [Map<string, TeammateTally>, Map<string, TeammateTally>];
  const [allB, allA] = [b, a].map((runs) => tallyTeammates(runs, () => "all").get("all")) as [TeammateTally | undefined, TeammateTally | undefined];
  const sec = (f: number) => (f / 30).toFixed(0);
  const line = (k: string, x: TeammateTally | undefined, y: TeammateTally | undefined) =>
    `  ${k.padEnd(22)} free ${sec(x?.freeFrames ?? 0).padStart(5)} → ${sec(y?.freeFrames ?? 0).padStart(5)} s  model ${String(x?.model.steps ?? 0).padStart(5)} → ${String(y?.model.steps ?? 0).padStart(5)} steps (those with a hit ${shareWords(x?.model.landed ?? 0, x?.log.landed ?? 0)} → ${shareWords(y?.model.landed ?? 0, y?.log.landed ?? 0)} of the log's ${y?.log.landed ?? 0})`;
  const keys = [...new Set([...tb.keys(), ...ta.keys()])].sort((p, q) => (ta.get(q)?.freeFrames ?? 0) - (ta.get(p)?.freeFrames ?? 0));
  const moved = movedRows(b, a);
  const only = (xs: readonly TeammateStepsRun[]) => xs.filter((r) => !both.has(r.log)).map((r) => r.log);
  return [
    `Before → after: ${labels[0]} → ${labels[1]}, the ${both.size} fight(s) both runs have`,
    "by operator:",
    ...keys.map((k) => line(k, tb.get(k), ta.get(k))),
    line("all", allB, allA),
    `Moved (model steps or free frames): ${moved.length} fight-operator(s) in ${new Set(moved.map((m) => m.log)).size} fight(s)${moved.length ? ":" : ""}`,
    ...moved.map((m) => `  ${m.log} ${name(m.operator).padEnd(20)} free ${sec(m.free[0])} → ${sec(m.free[1])} s  model ${m.model[0]} → ${m.model[1]} steps  log ${m.logged[0]}${m.logged[1] !== m.logged[0] ? ` → ${m.logged[1]}` : ""}`),
    ...(only(before).length ? [`Only before: ${only(before).join(" ")}`] : []),
    ...(only(after).length ? [`Only after: ${only(after).join(" ")}`] : []),
  ];
}

/** --compare: the before file's first reading against these runs (the first reading's). */
function compareReport(data: GameData, file: string, label: string, after: readonly TeammateStepsRun[]): string {
  const { readings, runs } = readRows(readFileSync(file, "utf8"));
  if (!readings.length) throw new Error(`${file}: no rows`);
  return compareLines(data, [`${file} (${readings[0]})`, label], runs[0] ?? [], after).join("\n");
}

/** One line of a rows file (--rows): a reading's label and one fight's whole run. */
export interface RowsLine {
  readonly reading: string;
  readonly run: TeammateStepsRun;
}

/** A rows file's text read back (--from): the readings in their first line's order, each with its runs in fight order. */
export function readRows(text: string): { readonly readings: string[]; readonly runs: TeammateStepsRun[][] } {
  const readings: string[] = [];
  const runs: TeammateStepsRun[][] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line) as RowsLine;
    let i = readings.indexOf(r.reading);
    if (i < 0) {
      i = readings.push(r.reading) - 1;
      runs.push([]);
    }
    runs[i]?.push(r.run);
  }
  return { readings, runs };
}

/** One free stretch's log-side timing (frames): the first step's delay, the gaps after a full chain, its steps. */
export interface StretchTiming {
  readonly operator: string;
  readonly after: string;
  readonly length: number;
  readonly first: number | null;
  readonly gaps: readonly number[];
  readonly steps: number;
}

/** Every free stretch's log-side timing in some runs. */
export function stretchTimings(runs: readonly TeammateStepsRun[]): StretchTiming[] {
  return runs.flatMap((run) => run.rows.flatMap((row) => row.free.map((w): StretchTiming => {
    const steps = row.log.list.filter((s) => w.from <= s.frame && s.frame < w.to);
    const gaps = steps.flatMap((s, i) => (s.final && steps[i + 1] ? [(steps[i + 1] as TeammateStep).frame - s.last] : []));
    return { operator: row.operator, after: w.after, length: w.to - w.from, first: steps[0] ? steps[0].frame - w.from : null, gaps, steps: steps.length };
  })));
}

/** A sample's quantile (nearest rank; NaN when empty). */
export function quantile(xs: readonly number[], p: number): number {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.min(s.length - 1, Math.floor(p * s.length))] as number) : NaN;
}

/** The log's timing lines by a key of each stretch. */
export function timingLines(rows: readonly StretchTiming[], key: (r: StretchTiming) => string): string[] {
  const groups = new Map<string, StretchTiming[]>();
  for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  const sec = (f: number) => (f / 30).toFixed(2);
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([k, rs]) => {
    const firsts = rs.filter((r) => r.first !== null && r.length >= 4 * 30).map((r) => r.first as number);
    const gaps = rs.flatMap((r) => r.gaps);
    const empty = (lo: number, hi: number) => {
      const x = rs.filter((r) => r.length >= lo * 30 && r.length < hi * 30);
      return `${x.filter((r) => r.steps === 0).length}/${x.length}`;
    };
    return `  ${k.padEnd(18)} ${String(rs.length).padStart(5)} stretches  first step ${String(firsts.length).padStart(4)}: median ${sec(quantile(firsts, 0.5))} s (${sec(quantile(firsts, 0.25))}–${sec(quantile(firsts, 0.75))})  after a full chain ${String(gaps.length).padStart(4)}: median ${sec(quantile(gaps, 0.5))} s (${sec(quantile(gaps, 0.25))}–${sec(quantile(gaps, 0.75))})  none in 2–4 s ${empty(2, 4)}, 4–8 s ${empty(4, 8)}, 8–16 s ${empty(8, 16)}`;
  });
}

/** A share of the model's over the log's, in words. */
export function shareWords(model: number, log: number): string {
  if (log === 0) return model === 0 ? "—" : "+∞";
  const p = (model / log - 1) * 100;
  return `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`;
}

/** One table line: a key, its free seconds, the log's steps, then each reading's steps and damage share. */
export function tallyLine(key: string, tallies: readonly (TeammateTally | undefined)[]): string {
  const first = tallies.find((t) => t !== undefined);
  if (!first) return `  ${key}`;
  // The share is of the model's steps with a hit: a log shows no other (TeammateSide.landedSteps).
  const cols = tallies.map((t) => (t ? `${String(t.model.steps).padStart(6)} ${`(${t.model.landed} landed)`.padStart(13)} ${shareWords(t.model.landed, t.log.landed).padStart(7)} dmg ${shareWords(t.model.damage, t.log.damage).padStart(7)}` : "     —"));
  return `  ${key.padEnd(22)} ${String(first.rows).padStart(4)} ${(first.freeFrames / 30).toFixed(0).padStart(6)} s  log ${String(first.log.steps).padStart(5)} steps ${String(first.log.hits).padStart(6)} hits ${(first.log.damage / 1e6).toFixed(2).padStart(6)} M  model ${cols.join("  |")}`;
}

/** The tables of one or more readings' runs (each the same fights). */
export function report(data: GameData, readings: readonly string[], runs: readonly (readonly TeammateStepsRun[])[]): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const sections: [string, (row: TeammateStepsRun["rows"][number], w: TeammateStepsRun["rows"][number]["free"][number]) => string | null][] = [
    ["by operator", (row) => name(row.operator)],
    ["by free stretch length", (_row, w) => stretchLengthClass(w)],
    ["by what came before the stretch", (_row, w) => w.after],
    ["by reach class", (row) => reachClass(data, row.operator) ?? "none"],
    ["all", () => "all"],
  ];
  const lines = [`Readings, a model column each: ${readings.join(" | ")}`, "  key                    rows   free   the log                              the model: steps, those with a hit, their share of the log's steps with a hit, and damage"];
  for (const [title, key] of sections) {
    const tallies = runs.map((r) => tallyTeammates(r, (row, w) => key(row, w)));
    const keys = [...new Set(tallies.flatMap((t) => [...t.keys()]))].sort((a, b) => (tallies[0]?.get(b)?.freeFrames ?? 0) - (tallies[0]?.get(a)?.freeFrames ?? 0));
    lines.push(`${title}:`);
    for (const k of keys) lines.push(tallyLine(k, tallies.map((t) => t.get(k))));
  }
  return lines.join("\n");
}

/** The log's own timing lines (--log-timing), from the first reading's runs. */
function timingReport(data: GameData, first: readonly TeammateStepsRun[]): string {
  const rows = stretchTimings(first);
  const cls = (r: StretchTiming) => reachClass(data, r.operator) ?? "none";
  return ["The log's own timing (the first reading's free stretches; the first step in those of 4 s and more with one):", "by reach class:", ...timingLines(rows, cls), "by what came before:", ...timingLines(rows, (r) => r.after), "by both:", ...timingLines(rows, (r) => `${cls(r)} ${r.after}`)].join("\n");
}

/** --from: a rows file's tables, as the run that wrote it printed them, nothing replayed. */
function fromRows(data: GameData, args: StepsArgs, file: string): number {
  const { readings, runs } = readRows(readFileSync(file, "utf8"));
  if (!readings.length) throw new Error(`${file}: no rows`);
  if (args.fights) for (const [i, run] of (runs[0] ?? []).entries()) process.stdout.write(`${run.log}:\n${report(data, readings, runs.map((r) => (r[i] ? [r[i] as TeammateStepsRun] : [])))}\n`);
  process.stdout.write(`${report(data, readings, runs)}\n`);
  if (args.logTiming) process.stdout.write(`${timingReport(data, runs[0] ?? [])}\n`);
  if (args.compare !== undefined) process.stdout.write(`${compareReport(data, args.compare, `${file} (${readings[0]})`, runs[0] ?? [])}\n`);
  return 0;
}

function main(argv: readonly string[]): number {
  const args = parseArgs(argv);
  const data = loadGameData();
  if (args.from !== undefined) return fromRows(data, args, args.from);
  if (args.rows !== undefined) writeFileSync(args.rows, "");
  const readings: { label: string; assume: Readonly<Record<string, string>> }[] = [
    { label: Object.keys(args.assume).length ? Object.entries(args.assume).map(([k, v]) => `${k}=${v}`).join(" ") : "the defaults", assume: args.assume },
    ...args.against.map((r) => ({ label: Object.entries(r).map(([k, v]) => `${k}=${v}`).join(" "), assume: { ...args.assume, ...r } })),
  ];
  const runs: TeammateStepsRun[][] = readings.map(() => []);
  for (const { short, fx } of devFixtures(args.ids.length ? { ids: args.ids } : {})) {
    if (fx.severalTargets) continue;
    const replay = logBuffReplay(data, fx, Object.keys(args.assume).length ? { assume: args.assume } : {});
    let first: TeammateStepsRun | undefined;
    for (const [i, r] of readings.entries()) {
      // Every reading counted in the first one's free stretches.
      const run = teammateSteps(data, short, fx, { replay, assume: r.assume, ...(first ? { freeFrom: first } : {}) });
      first ??= run;
      runs[i]?.push(run);
      if (args.rows !== undefined) appendFileSync(args.rows, `${JSON.stringify({ reading: r.label, run } satisfies RowsLine)}\n`);
      if (args.json) process.stdout.write(`${JSON.stringify({ reading: r.label, ...run, rows: run.rows.map((x) => ({ ...x, log: { ...x.log, list: undefined }, model: { ...x.model, list: undefined } })) })}\n`);
      if (run.failed.length) process.stderr.write(`${short} (${r.label}): ${run.failed.length} press(es) the engine refused, left out\n`);
    }
    process.stderr.write(`${short} done\n`);
    if (args.fights && !args.json) process.stdout.write(`${short}:\n${report(data, readings.map((r) => r.label), runs.map((r) => r.slice(-1)))}\n`);
  }
  if (!args.json) process.stdout.write(`${report(data, readings.map((r) => r.label), runs)}\n`);
  if (args.logTiming && !args.json) process.stdout.write(`${timingReport(data, runs[0] ?? [])}\n`);
  if (args.compare !== undefined) process.stdout.write(`${compareReport(data, args.compare, `this run (${readings[0]?.label ?? "?"})`, runs[0] ?? [])}\n`);
  return 0;
}

// The entry guard: run as a script, it answers --help and runs main; imported, it runs nothing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
