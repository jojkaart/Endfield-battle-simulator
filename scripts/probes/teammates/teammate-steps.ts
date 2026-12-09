// Accuracy round 67 (agent B, teammates' own attacks): each development fight's logged teammate attacks, step by step,
// against what the engine's teammate model (packages/engine/src/timeline/teammates.ts) plays in the same free time.
// packages/logs teammatesteps.ts teammateSteps: the log check's replay's presses forced at their logged frames
// (ungated), so who is controlled when and each operator's own skills are the log's; an operator's free time is when
// it is neither controlled nor in its own action (a skill's exclusive time and its own hits) and the enemy is there.
// Per operator: its free seconds, the log's steps (the replay's teammate casts), hits and damage, the model's, and the
// model's share over the log's; then the same by free stretch length, by what came before the stretch (a skill's
// kind, a swap away, the fight's start) and by the operator's reach class (its attack 1's, timeline/reach.ts
// reachClass: melee, ranged, far). `--against <id>=<r>[,<id>=<r>…]` (repeatable) plays the model under other readings
// on the same replays, a column each: the count before and after a teammate reading's change.
// 2026-12-09 (round 67, the 94 one-target development fights): under the old readings (teammate-start `at-once`,
// teammate-pause 6.5 s) the model played +41% steps, +39% damage in the log's free time; the excess sat in the
// stretches under 8 s (a teammate attacked at once on becoming free, the logs' a median 2 s later), in long ones
// within 6%.
//
// Usage: node scripts/probes/teammates/teammate-steps.ts [ids…] [--assume <id>=<r>]… [--against <id>=<r>[,…]]… [--fights] [--json]
//
// Development logs only (devFixtures: verified and pending; never fixtures/holdout/); several-targets fights left out.
// Every fight's replay: about ten minutes for all of them, so run it under the lock in the background
// (`node scripts/with-lock.ts --name teammate-steps --kind single --at worktree node scripts/probes/teammates/teammate-steps.ts > scratch/x.txt`).
// --json: one line per fight and reading (its TeammateStepsRun, the step lists left out).

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { reachClass, type GameData } from "@efsim/engine";
import { devFixtures, logBuffReplay, stretchLengthClass, tallyTeammates, teammateSteps, type TeammateStepsRun, type TeammateTally } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** The arguments: fixture ids, readings to play under, readings to compare. */
export interface StepsArgs {
  readonly ids: readonly string[];
  readonly assume: Readonly<Record<string, string>>;
  readonly against: readonly Readonly<Record<string, string>>[];
  readonly fights: boolean;
  readonly json: boolean;
}

export function parseArgs(argv: readonly string[]): StepsArgs {
  const ids: string[] = [];
  const assume: Record<string, string> = {};
  const against: Record<string, string>[] = [];
  let fights = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--fights") fights = true;
    else if (a === "--json") json = true;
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
  return { ids, assume, against, fights, json };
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
  const cols = tallies.map((t) => (t ? `${String(t.model.steps).padStart(6)} ${shareWords(t.model.steps, t.log.steps).padStart(7)} dmg ${shareWords(t.model.damage, t.log.damage).padStart(7)}` : "     —"));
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
  const lines = [`Readings, a model column each: ${readings.join(" | ")}`, "  key                    rows   free   the log                              the model: steps, share of the log's steps and damage"];
  for (const [title, key] of sections) {
    const tallies = runs.map((r) => tallyTeammates(r, (row, w) => key(row, w)));
    const keys = [...new Set(tallies.flatMap((t) => [...t.keys()]))].sort((a, b) => (tallies[0]?.get(b)?.freeFrames ?? 0) - (tallies[0]?.get(a)?.freeFrames ?? 0));
    lines.push(`${title}:`);
    for (const k of keys) lines.push(tallyLine(k, tallies.map((t) => t.get(k))));
  }
  return lines.join("\n");
}

function main(argv: readonly string[]): number {
  const args = parseArgs(argv);
  const data = loadGameData();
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
      if (args.json) process.stdout.write(`${JSON.stringify({ reading: r.label, ...run, rows: run.rows.map((x) => ({ ...x, log: { ...x.log, list: undefined }, model: { ...x.model, list: undefined } })) })}\n`);
      if (run.failed.length) process.stderr.write(`${short} (${r.label}): ${run.failed.length} press(es) the engine refused, left out\n`);
    }
    process.stderr.write(`${short} done\n`);
    if (args.fights && !args.json) process.stdout.write(`${short}:\n${report(data, readings.map((r) => r.label), runs.map((r) => r.slice(-1)))}\n`);
  }
  if (!args.json) process.stdout.write(`${report(data, readings.map((r) => r.label), runs)}\n`);
  return 0;
}

// The entry guard: run as a script, it answers --help and runs main; imported, it runs nothing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
