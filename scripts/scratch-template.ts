// A scratch analysis script to start from. Copy it into scratch/ (git-ignored, ignored by lint and typecheck, kept
// through the session) and run it from the repository root:
//
//   cp scripts/scratch-template.ts scratch/my-question.ts      (or write the file with the Write tool)
//   node scratch/my-question.ts [args]
//
// Under scratch/ the workspace packages resolve by name (@efsim/data, @efsim/engine, @efsim/cli), from this checkout
// (in a worktree after `node scripts/setup-worktree.ts`). The game data loads from the cache in about a second.
//
// Time: the engine runs at FPS = 30 frames a second. A fight length goes through `withSeconds(scenario, s)`, any
// other time through `framesOf(s)` / `secondsOf(f)` (@efsim/engine), never a literal `* 60` or `* 30`.
//
// Long runs: start them with the Bash tool's background mode (never `&`), under the shared lock when they take
// minutes of CPU: `node scripts/with-lock.ts node scratch/x.ts` (one job per wrap), output to a new file per run; end
// with a line `EFSIM-DONE <name> pass` so one Monitor until-loop waits for it.
//
// Before writing one, check the commands that already answer the usual questions (docs/design/data.md "Questions and
// the command that answers them"): `npm run measure` (a change's accuracy, every log in a minute); the log itself:
// `efsim zmdlogs instances | lanes | control <fixture>`, `census --select … [--near …]` (counts that cite their
// selection), `buffs` (listed id → kit buff), `cadence --operator --event`; the engine's side: `efsim zmdlogs casts |
// replay | stagger <fixture>`, `differences` / `groups --operator <op>`, `hits <fixture…|--all> --json` (per hit:
// engine modifiers, the log's listing and reading, differences; cached per fixture), `efsim kit <operator>` (compiled
// skills and hit frames), `efsim gamedata find <type>`. Their functions are exported (packages/logs/src/query.ts,
// views.ts) for a script that needs more. Times: the log's are ms, the engine's frames (docs/design/data.md "What the
// log records"; its "Common misreadings" box before counting anything).
//
// Operators: docs name them, scripts need ids, and an id's second part is an internal name (Arcane is chr_0032_lizhiyan,
// Gilberta chr_0013_aglina): `operatorId(data, "Arcane")` from @efsim/data (refuses an unknown or ambiguous name),
// `efsim find --operators` for the table.
//
// Logs: `devFixtures()` (every verified and pending development log, never a hold-out; `ids: ["0c14"]`,
// `withAllOperators: ["Arcane"]`, ids or names): each a DevFixture `{ file, id, short, dir, fx }`, its `.fx` the
// LogFixture the replay takes (`const [{ fx }] = devFixtures({ ids: ["0c14"] }); logBuffReplay(data, fx)`: the entry
// itself fails deep in versions.ts, round 71), and `loggedSkillInstances(data, fx)` for "the casts of X" (combos from hits, an ultimate's
// repeated events grouped, hitless events apart). fixtures/holdout/ is never opened by hand (docs/accuracy-plan.md,
// "Choosing logs"). The log tooling is @efsim/logs (packages/logs).
//
// Hit records (the `zmdlogs hits` numbers) for a tabulation: `await hitsOf(() => data, "0c14")` (@efsim/logs), this
// code's cache or one check; never a scratch/hits-cache/ directory picked by readdir (it may be an older code's).
//
// A raw game table (DungeonTable, I18nTextTable…): `readTable("rmxlinux", "DungeonTable")` (@efsim/data), never
// JSON.parse on the file: the tables' 64-bit ids (−1093930985638891526) lose precision there and a text lookup comes
// back empty (round 29, the round-30 stages report point 3). A file the sparse checkout may not hold: `node
// scripts/data-ls.ts --show <path> --local` (no network; "not local" names the glob the lead adds).
//
// A fixture edited by a script (a field added, a note): `rewriteFixture(file, (raw) => …)` (@efsim/logs), never
// devFixtures' `fx` written back: that one has the buildOverrides applied (round 25 baked them into 76 teams).
//
// World time inside a replay: `worldFramesBetween(replay, a, b)` (@efsim/logs replayclock.ts: the world frames between
// two replay frames, from every slow-down the run applied), never a sum over one state's `slowdowns` (a working list
// that drops the ended ones: round 57 counted too many world frames that way). Between two log moments (ms):
// `heldWorldMs(from, to, replayClockStops(replay), replayHolds(replay))`.
//
// Simulated fights (rule runs, examples): `replayStates(data, { ...scenario, rotation }, { every: 6 })` (@efsim/engine)
// gives the final state, each press's before and after and a grid of states (stacks, readyAt, SP, spGained), in place
// of a hand-written init / apply / advance loop; `readRules(file, data, scenario.team)` (@efsim/cli) reads, checks and
// resolves a rule list for playRules; `rulesScenario(data, scenario)` (@efsim/engine) is the fight a list plays (300 s,
// the rotation emptied: an example's own 60 s is its timeline's; `efsim rules`' crit mode: `rulesFight` alone keeps
// expected crits, which mute Rossi's crit triggers). Several lists on common seeds and both starts, without a script:
// `efsim rules <scenario> <a.rules.json> <b.rules.json>…` (or a folder; `--priorities`); a share by operator and skill
// kind: `efsim rules … --by-kind`.
//
// Types: scratch/ isn't typechecked by `npm run typecheck`, so a call with the wrong shape runs (away-and-presses
// report point 5): `node scripts/typecheck-scratch.ts scratch/x.ts` (the repository's compiler options, the file's own
// errors) before trusting its numbers. logBuffReplay returns { replay, replayed, runs } (LogBuffReplay; the BuffReplay is
// `.replay`), and takes its options as one object: `logBuffReplay(data, fx, { assume: { "hidden-holds": "none" } })`
// (`placement` among them when you have one). Its traced fields (traces, statusTraces, triggerTraces, stackTraces,
// windowTraces) are empty unless asked for: `trace: ["window:<operator>", "buff:<owner:id>", …]` (round 33, the
// round-34-kay report point 2). `replay.landing(hit)` covers placed hits only: a status hit's landing (its stacks
// consumed) is in `hitsOf`'s records (round 33, the round-35-freezes report point 2).
//
// Shape: pure helpers (exported), a `main`, and the entry guard at the end (round 60, the round-58-lock-and-test-tools
// report point 3: a probe written top-level ran every rule list when a test imported it, so it was restructured before
// its new mode could be tested). Keep the work inside `main`: a probe moved from scratch/ is then importable by a test
// as it is (`import { countLine } from "../scripts/probes/<topic>/<file>.ts"`). On the move, the usage import becomes
// "../../usage.ts".
//
// Usage: node scratch/my-question.ts [operator id]      (the template: each development log's hits and casts of one operator)

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { checkLog, devFixtures, engineHits, logBuffReplay, loggedSkillInstances } from "@efsim/logs";
import { printHelp } from "../scripts/usage.ts";

/** A pure helper (no data, no replay): what a test of the probe imports and calls. */
export function countLine(short: string, hits: number, casts: number, name: string): string {
  return `${short}: ${hits} hits and ${casts} casts of ${name}`;
}

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const operator = argv[0] ?? "chr_0036_jsspsi";
  // The development logs with this operator (verified and pending; multi-target logs aren't checked by the engine).
  for (const { short, fx } of devFixtures({ withAllOperators: [operator] })) {
    // Under another reading: logBuffReplay(data, fx, { assume: { "enemy-away": "absent" } }).
    const replay = logBuffReplay(data, fx);
    const verdicts = checkLog(data, fx, { replay, engineHits: engineHits(data, fx, replay) });
    const mine = verdicts.filter((v) => v.hit.operator === operator);
    const casts = loggedSkillInstances(data, fx, { operator }).filter((i) => i.from === "hits");
    process.stdout.write(`${countLine(short, mine.length, casts.length, data.operators[operator]?.name ?? operator)}\n`);
  }
  return 0;
}

// The entry guard: run as a script, it answers --help and runs main; imported, it runs nothing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
