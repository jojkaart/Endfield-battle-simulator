// Measures a change on the log checks without rewriting anything: runs the checks the log verdict snapshots record
// (the verified, pending and hold-out logs, or a selection) on worker threads, writes what the snapshot files and the
// scoreboard would become into a scratch directory, and prints the scoreboard's change and each log's direction
// (better / worse by the fit measure) against the snapshots committed at a ref, as `npm run snapshots:update` does at
// its end. Nothing tracked is written: run it as often as an idea needs, then `npm run snapshots:update` once for the
// final commit. A library too: an export another script imports says so in its doc comment ("Also imported by …",
// tests/measure-importers.test.ts; round 64, the round-62-measure-reach report point 5).
//
// Logs not measured (with a selection) keep the reference snapshot's entry on both sides, so the comparison shows
// only the measured logs' moves; the scoreboard written is then an estimate (exact when every log is measured).
// Hold-out logs are measured like the others and only ever counted in aggregate: never named, never printed.
//
// Usage: node scripts/measure.ts [options]                         (npm run measure -- [options])
//   --at <ref>          measure that commit's code (a worktree under scratch/at/: scripts/at-commit.ts), not the
//                       working tree; commit work in progress, then `--at HEAD` keeps the working tree editable
//   --against <ref>     compare with the snapshots committed at <ref> (default: the --at ref, else HEAD); when the code
//                       changed since those snapshots were written, the summary's first line says so (it then mixes
//                       those commits' changes in: --base HEAD measures the tree's change alone). With none of
//                       --against, --base and --at named and the snapshots at HEAD not the code's own up to the merge
//                       base with main, that merge base's code is measured as --base (round 15: the first measure of a
//                       task compared against stale snapshots); the summary's first line names the reference
//   --against-snapshots compare with the snapshots at HEAD even when they aren't the code's own (no base run)
//   --base <ref>        measure <ref>'s code too, on the same logs, and compare the two measurements (A/B of two
//                       commits' code, whatever their committed snapshots say)
//   --with <operator>   only logs whose team has it (operator id, or part of the id or name; repeatable: any of them)
//   --enemy <id>        only the development logs against that enemy (its id or part of it, e.g. hdg011 or eny_0090;
//                       repeatable: any of them), and every hold-out whatever its enemy (enemyKeys: no hold-out's enemy
//                       is read, round 66): a stage or enemy change's first answer (round 31, the round-32-stages report
//                       point 4); a long queue names it for a diff that names enemy ids (narrowerLines)
//   --logs <id,…>       only these logs (ids or unique parts of them; never a hold-out)
//   --several-targets   only the logs whose fixture is marked severalTargets (the several-targets row: 6339, 7b54,
//                       9c6e at round 20), for a change gated on the mark; the final measure stays full (round 20,
//                       the twins report point 2)
//   --changed placement only logs whose placed casts (placeHits) differ between the measured code and the --base /
//                       --against ref's code (seconds per log, then only those are checked); prints, per
//                       development log, the casts that moved (~, paired as packages/logs/src/castpairs.ts does), those
//                       placed only before (-) and only now (+)
//   --assume <id>=<r>   replay under another reading of a kit's or the engine's open assumption (e.g.
//                       control-immunity=bosses; repeatable): the reading's effect against the reference
//   --variant <id>=<r>[,<id>=<r>…]  measure once per --variant (repeatable; each on top of --assume), all of the
//                       same code and against the same reference, in one run and one snapshot: the summary per
//                       variant, files under <out>/variant-<n>/ (separating two readings' effects without chaining
//                       measures, each taking its own snapshot); the same code without any variant is measured too
//                       (round 11), and each variant's summary also says what it moves against that plain tree, the
//                       question an idea on top of the tree asks (--no-plain: skip that run). An entry
//                       <file>:<CONST>=<value> is a --set of that variant alone (its own patched worktree): a
//                       constant's values side by side, `--variant x.ts:WIDE=30 --variant x.ts:WIDE=60`. The plain
//                       tree's verdicts go into <out>/plain.json
//   --variants-read-by <id,…>  the named logs (as --logs: at most SMALL_MEASURE_LOGS run outside the lock), their
//                       plain run first, then every other reading of each assumption (a kit's or the engine's) that
//                       plain run read, as a --variant each against the plain tree (round 33, the round-35-several-
//                       targets report point 1: Camille's vesperwings-move-cast `battle` was kept by an argument a later
//                       commit had broken; one `--variant …=none` showed it). Ends with a line per reading: the named
//                       logs it moves against the plain tree, better or worse. Run it after a rule or kit change that
//                       moved a log, on the logs it moved. Not with --variant, --variant-patch, --split or --no-plain
//   --only-decided <KIND[:detail]>,…  with --variant (a --set constant's or a --variant-patch's, beside the plain
//                       tree): measure each variant only on the logs whose plain run has a decision line of one of these
//                       kinds (`zmdlogs decisions`' kinds; `:detail` its sub-kind, TAILKEPT:rounds, MISSED:made), the
//                       rest the plain tree's (round 34, the round-36-error-kinds report point 1: TAIL_CUT_ROUNDS at
//                       12, 16 and 32 replayed all 129 logs each, though only the logs with a tail kept by `rounds`
//                       could move). A log without that record (an answer kept from before it) is measured. The
//                       constant must act only through those decisions: one read elsewhere is under-measured, so the
//                       run's first line says what it restricted. `ORDER:meets` and `ORDER:tiered` (round 42, the
//                       round-41-several-targets report point 5: an order rule's variants replayed every log for over
//                       an hour of lock): the logs with a frame where two operators' acting landings meet that neither
//                       the log's ms nor the bars order (scripts/order-meets.ts: flip-batches.ts' candidate frames; most
//                       logs have one), and of those the frames where a landing consumes an infliction or forces a
//                       reaction, the only ones a FIRST_IN_FRAME variant reorders: `--variant
//                       packages/engine/src/timeline/schedule.ts:FIRST_IN_FRAME='"forced"' --only-decided ORDER:tiered`
//                       (a log whose plain answer predates the counts is measured)
//   --plain-from <dir>  with --variant: take the plain tree from an earlier --variant run's <dir>/plain.json instead of
//                       measuring it again, where its code (the git trees of packages/, scripts/, fixtures/), --assume
//                       readings, logs and --hits match; else it is measured again and the summary says why (round 23,
//                       the combo-hold report point 2: two variant runs back to back measured the same plain tree twice)
//   --trust-plain       with --plain-from: reuse it though the code differs (a new reading's branch that the default
//                       readings never run): each variant's own-effect lines say so; `node scripts/identity.ts --base
//                       <that run's commit>` checks the default readings replay the same
//   --variant-patch <file>  a --variant whose code is the measured code with this diff applied (repeatable; round 22,
//                       the needed-pairing report point 3: three patch measures on one base queued apart and ran the
//                       base three times): each in a worktree of its own, all against the one base run and beside the
//                       plain tree, in one queue slot. With --set the variant's code has both (on different files);
//                       not with --patch (put both diffs in one file). Each diff is copied at queue time and must apply
//                       to the code measured (--at, else the tree as queued). A diff of kit files only (an operator's,
//                       a weapon's or a gear set's JSON under packages/data/kits/) is measured on the logs whose team
//                       has one of those kits, the rest taken from the plain tree (round 25: a kit variant replayed
//                       every log; the summary says how many)
//   --no-totals-job     replay every code variant on its own tree. By default a --variant-patch's or a --set
//                       variant's (no reading) whose change reaches only the totals' rules (which landings the totals
//                       count: scripts/measure-totals.ts decides it, a line per variant says how) takes its entries
//                       from the plain tree's check: one totals job per log for every such variant
//                       (scripts/measure-jobs/totals.ts; round 62, the backlog-after-round-60 point 2: three --set
//                       values of LEAVING_EDGE_MS replayed every log three times)
//   --set <file>:<CONST>=<value>  measure the code with the constant's one-line declaration (`[export] const CONST
//                       = …;`, exactly one in the file) set to the value (repeatable; round 18, the status-pairing
//                       report point 2: a constant's value took a commit, an edit, a diff and a revert each): a
//                       --patch made from the code measured (with --patch too: both, on different files), kept under
//                       scratch/measure/patches/ for docs/tried/ and named in the summary. Not with --live. The value
//                       is source text, pasted as it is: a string needs its quotes inside the argument,
//                       `--set 'x.ts:MODE="any"'` (round 20, the break-placement report point 4)
//   --split files|commits|hunks  after the whole change against --base (default: HEAD for a working tree with
//                       changes, the merge base with main for a clean one; refused where that is the code itself), the
//                       share of each part (round 11: "which change moved this log" took three more measures): files,
//                       each changed file's diff alone on --base (`--group a,b` puts the files under these path
//                       prefixes into one part; repeatable; `--only a,b` instead: those files one part and every
//                       other file one more, two parts for "did these move it"); commits, each commit of --base..the
//                       code against its parent (the working tree's own changes the last); hunks, each diff hunk
//                       alone on --base (round 18, the replay-only report point 1: three rules in one file took a
//                       hand-made reverse patch and a measure each), the hunks whose lines carry one `split:<name>`
//                       marker (a comment) one part, at most MAX_HUNK_PARTS parts (`--only a,b`: the hunks of
//                       those files apart, every other file one part). Files that import a name
//                       another changed file adds go in one part on their own (importLinks: a new export and its
//                       users can't run apart; round 16; hunks: a part that doesn't run alone is named). Each part is
//                       measured only on the logs the whole change moved, so a split costs about one measure of those
//                       per part; per part, of the hold-outs the whole change moved, how many it moves the same way
//                       alone (counts only). Not with --variant, --patch, --set or --live
//   --patch <file>      measure the code with this diff applied on top (git apply; the code at --at, else the tree
//                       as queued): one half of a change, or the old reading of a log tool's rule, without editing
//                       and reverting the tree (round 8). The diff is copied at queue time; with --base HEAD the
//                       patch's own effect. Not with --live
//   --patch-edits <file>, --variant-edits <file>  --patch / --variant-patch with the diff a scripts/edit.ts edits file
//                       makes over the code measured (--at's files, else the working tree's), written under
//                       scratch/measure/patches/ at queue time, nothing in the tree edited (round 35, the round-37-stage
//                       report point 2: a held-back change in another agent's files without copies of them); keep one
//                       with `node scripts/tried.ts new <slug> --edits <file>`
//   --no-negative       skip the negative control (by default the verified logs measured are also checked with
//                       every value ×0.97 and ×1.03, as tests/slow/negative-control.test.ts does, and a count over
//                       its bound is flagged: a reading fitted to the data it is judged on shows at the first
//                       measure, not at premerge; seconds)
// The summary also counts the logs whose listed effects carry no since / source (imported before 2026-11-16; hold-outs
// as a count only): a change that rests on the log's lanes can't move them, so "unchanged" there means untested.
//   --no-smoke-first    queue a change to the engine's timeline (packages/engine/src/timeline/) or assumptions.ts
//                       even where an example stops playing: by default measure runs `smoke --examples` (outside the
//                       lock, seconds) on the working tree before it queues such a change and refuses when one fails
//                       (smokeFirstFiles; round 70, the round-69-cast-locks report point 1: a first measure of a cast-lock
//                       rule queued before smoke, which then failed an example); with --at it only says so
//   --with-smoke        after the replays, smoke (scripts/smoke.ts --at) at the measured code, in the same ticket;
//   --with-team-ab <ref>  and team-ab (scripts/team-ab.ts --base <ref> --now) there: a reading's or kit's whole
//                       evaluation after one queue wait instead of three (round 50, the round-49-combo-gates report
//                       point 1). Their EFSIM-DONE lines (smoke, team-ab) print before measure's own; measure's
//                       pass/fail is its own. The run is then never outside the lock (a --logs or kept measure too),
//                       and its ticket is a long job in the main lane, its estimate measure's and each such job's
//                       recorded runs (measureTicket; round 68, the round-66-log-views report point 1: as a short job
//                       with measure's ~8 min it held the side lane 18 min, an exclusive bench waiting unannounced)
//   --with-team-ab-variant <id>=<r>[,…]  (repeatable) and team-ab --variant there (scripts/team-ab.ts --variant …
//                       --now): a reading's team cost in the measure's ticket, beside --with-team-ab or alone (round
//                       54, the round-53-combo-windows report point 6: five tickets of one worktree waited one after
//                       another); its readings checked at queue time with the measure's own
//   --with-named-tests  and the test files naming the development logs this run moved, with those naming what the
//                       change's code changed (smoke --named's list: scripts/smoke.ts --only-named --moved-from <this
//                       run's folder>, at the measured code), in the same ticket (round 62, the round-61-liino report
//                       point 4: a change that moved logs found the tests it broke only at premerge). Beside
//                       --with-smoke one smoke runs both. Measure's EFSIM-DONE line then names the failing files:
//                       `EFSIM-DONE measure pass (named tests failed: tests/a.test.ts, …)`; its pass/fail stays its own
//   --with-identity <ref>  and identity (scripts/identity.ts --base <ref> --tree <the measured code>) there
//   --with-rule-runs <ref>  and the rule driver's runs at <ref> and at the measured code (scripts/probes/planning/
//                       rule-runs.ts --base <ref> --all --zero --quiet, through with-lock --at <the code>): a speed
//                       change's whole sameness proof in one ticket with --with-smoke --with-team-ab (round 58, the
//                       round-57-speed report point 1: four tickets, two of which ran the wrong code)
//   --logs-moved-by "<view> [args]"  with one --variant-patch: `zmdlogs <view> <id> [args]` per development log at
//                       the measured code and at the patched code, at queue time and outside the lock (a view that
//                       reads the log, no replay: control, casts, raw; scripts/measure-gate.ts); the variant measured
//                       only on the logs whose output differs and on every hold-out (never run through the view); at
//                       most SMALL_MEASURE_LOGS moved: a --logs measure of them at once, outside the lock, none: no
//                       run (round 50, the round-49-statuses report point 4: a two-line castassembly.ts variant
//                       waited 45 min in the queue for a handful of logs)
//   --workers <n>       worker threads (default 3, as test:logs)
//   --hits              also list, for each development log whose entry moved, the hits whose verdict changed
//                       (time, operator, event, verdict and logged ÷ primary before and after; the reference's code
//                       is measured for those logs when there is no --base: the code of the commit that wrote the
//                       reference's snapshots, not a later code-only commit, which would be the measured code
//                       itself and show no hit changed): a few per change in the summary, every
//                       one in <out>/hits.txt. Hold-outs never. A log new since the reference (or --base) commit
//                       is measured there on this tree's copy of the fixture. Also, per such log, the placed hidden
//                       holds' units that moved (zmdlogs holds' unit lines: placed, earliest, latest), the commonest
//                       cause of a small worse log ("the holds placed again"); and per log the hits whose replay
//                       landing moved, counted by how (`landings:` lost it, with the replay view's NOLAND reason;
//                       gained one; took another logged hit's landing, a slot shift; round 23, the combo-hold report
//                       point 1: a reading that moves only what the replay doesn't pin). With --variant, also each variant's own
//                       changed hits: against the plain tree (the same code without it), for the logs it moved there.
//                       A second pass (round 40, the round-39-combo-hold report point 1): every log is measured plain
//                       first, so a plain measure's kept answers (the lead's base run) serve it, then the moved
//                       development logs' rows on both sides; the queue line says how many plain answers are kept
//   --explain-worse     --hits, and then per worse or mixed development log one digest of why (round 36, the
//                       round-38-slow-downs report point 1: seven logs' causes took a cli-ab run each, most of an
//                       hour): the hits whose verdict or primary reading moved, counted by verdict change; the
//                       modifiers that differ on them, counted by kit buff (else source) and zone (+ gained, − lost,
//                       ~ value moved: cli-ab --hits-zones' lines tallied); the landings' moves; the counted landings
//                       of the totals that moved most. From the two sides' replays the run already made; hold-outs never
//   --help, -h          this text. The options are checked before the run queues for the lock (the readings against
//                       the registered assumptions too): a typo fails in seconds
//   --live              read the working tree when the run starts (after the queue's wait), not as it was queued
//   --repoint [<pid>]   alone: this worktree's queued measure that hasn't started yet measures the working tree as it
//                       is now, its place in the queue kept (round 42, the round-41-tangtang report point 1: a fix found
//                       while a measure waited cost the queue place, three waits for one answer): a new snapshot of the
//                       tree replaces its --snapshot, printed "re-pointed: snapshot <old> → <new>, queue place kept";
//                       refused once its run started (a run never mixes two snapshots), for a measure of --at's commit,
//                       and for a --split after HEAD moved (its base was pinned at queue time). <pid> (from
//                       with-lock --status) picks one of several queued measures
//   --no-kit-reach      measure every log on the code even when the change from --base edits only kit files (round 46,
//                       the round-45-bias report point 1: a one-node gear change replayed all 129 logs, 40 min under
//                       load): by default such a plain --base run measures the code on the logs whose team has a
//                       changed kit (kitReach, teamReaches: an operator, a weapon or a gear set worn) and takes the
//                       base's entries for the rest, which can't move; no --assume, variant, --patch, --set, --split,
//                       --changed or --live. Queued, a measure says first what it will replay and about how long
//                       (costLine: the logs not kept, their CPU seconds from tests/slow/pending-costs.json over the
//                       workers at the load now)
//   --no-wait-peer      replay at once the answers another live measure ticket is computing. By default a measure
//                       whose plain entries (at the code under its readings, at the base under none) a queued or
//                       running measure ticket of a whole plain run computes too (its --at/--snapshot or --base the
//                       same commit, the same readings) waits for that ticket to end, then reads the answer cache again
//                       (round 64, the round-63-estella-akekuri report point 4: an agent's measure replayed 55 base
//                       logs the lead's base measure, still running, was computing); it says how many and the ticket's
//                       expected end, and doesn't wait past PEER_WAIT_MAX_MS
//   --fresh             measure every log again, without the answer cache (scripts/answer-cache.ts, round 25: each
//                       log's answer kept by the measured code, the fixture, the readings and the job, shared by every
//                       worktree, so a base run any measure made before, the merge base with main for one, costs
//                       nothing; the "measured n logs" line says how many came from it)
//   --unaided           also run the unaided simulation (`zmdlogs unaided`'s run, its defaults) on every development log
//                       measured, at the code and at --base, kept in the answer cache (scripts/measure-jobs/unaided.ts;
//                       never a hold-out), and print each side's fights' mean error: `zmdlogs unaided --all --kept-from
//                       <ref>` then reads that commit's runs with no replay and no lock (round 68, the
//                       round-67-teammates report point 3: the lead's round-start `measure --at <base> --unaided`
//                       computes the base once for every agent). Each side compared with the other by fight and
//                       operator (packages/logs measuredrecords.ts compareUnaided: the moved fights, the operators
//                       whose mean moved more than a point, the combos held or dropped); with --variant /
//                       --variant-patch / --variant-edits each variant's runs too (its own tree and readings; a kit-only
//                       patch on its teams' fights), against the plain tree; with --split each part's runs on the
//                       fights whose unaided run the whole change moved, against the side before it, even where no
//                       verdict moved (round 70, the round-69-census report point 1, the round-69-team-chains report
//                       point 1). A run whose other answers are all kept queues as the unaided runs alone: a short
//                       job labelled "measure.ts unaided", estimated from their work until that label has runs
//                       (measureTicket, keptWork; round 70, the round-68-unaided report point 5)
// The hold-outs a run moved also get the replay's decision lines counted by kind on both sides (packages/logs
// decisionsview.ts: SKIP, TAILCUT, TAILKEPT, JUMPDROP, …), their net changes summed per direction: whether a replay
// rule acted there, without a log, an operator or a skill named (round 18, the placement-cases report point 2). The
// reference side is --base's code, else the code that wrote the snapshots, measured for those hold-outs alone. No
// split of the hold-outs' change by cast, skill, operator or rule kind beyond that (docs/design/tests.md "What a
// hold-out output may say"; round 20 declined the moved hold-outs' casts by kind and shift).
// Beside the one-sided kinds, the summary gives the replay-only damage by the owner's whiff verdict (landed, whiff,
// undecided) and what the totals leave out by damage alone per reason (a leave-out reading's, against the plain tree
// for a variant): per group, the development fights by id, the hold-outs as means and counts (round 40, the
// backlog-after-round-36 points 2 and 3; whiffLines, leftOutLines).
// A variant of code alone (a --variant-patch or --set entries, no reading) measured over every log writes its own
// measured-code.json (its worktree's code key) beside its files, so `snapshots:update -- --from-measure <its folder>`
// takes them once the tree holds that code (round 52, the round-49-held-back report point 1); two patches kept together
// are measured as a third --variant-patch of both.
// With --variant, the plain tree's own summary against the reference comes first (round 20, the break-placement
// report point 3). A summary of two or more sections (variants, --split's parts) ends with their index: each
// section's heading and its line in summary.txt, its groups' lines by their short names, never a folder (round 52, the
// round-51-holds report point 3: an 830-line variant run was read by grep, and a grep naming the hold-out group's
// folder was refused; summaryIndex).
//   --out <dir>         where to write (default scratch/measure/<time>/): log-verdicts.json,
//                       log-verdicts-pending.json, log-verdicts-holdout.json (never diff it by eye), accuracy.md,
//                       summary.txt, moved.json (when it was queued, its code, the development logs it moved and
//                       how many hold-outs)
//
// Each measure is against the committed snapshots, so two changes measured side by side don't see each other: the
// summary's "Moved by an earlier measure too" line names the development logs this run moved that a measure queued in
// the INTERACT_HOURS before it moved too (their moved.json; hold-outs as a count), where the two changes may interact
// (cooldown-clock report point 1: b7b3 better under each alone, mixed under both). Measure one on top of the other.
//
// The working tree is measured as it was when the run was queued: a snapshot commit of it (tracked changes and new
// files, scripts/at-commit.ts snapshotCommit; the branch and index untouched) in its own worktree under scratch/at/,
// removed after; so edits during the queue's wait don't reach the run (round 5). Run it in the background (CLAUDE.md
// "Long runs") and keep working.
//
// It takes the test lock as a short job (scripts/testlock.ts: the side lane, beside a long rule search but not beside a
// premerge or test suite; a measure of at most SMALL_MEASURE_LOGS logs named with --logs takes none), writes its run state to scratch/runs/measure.json and ends with `EFSIM-DONE measure pass`
// (or `fail`; `killed` when a signal stopped it, waiting included). A full run takes the pending suite's check time over the workers
// (about 1.5–2 min on 3 workers when the machine is quiet); `--with` or `--changed` a fraction of it.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, loadavg, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { Worker } from "node:worker_threads";
import { allLogs, categoryOf, compare, direction, GROUPS, groupOf, HOLDOUT_PART_MIN, holdoutEntry, isHoldoutKey, operatorNames, pairKey, perOperator, readSplit, render, snapshotsAt, stageLabels, SP_SHORT, ENERGY_SHORT, splitPending, withSeveralTargets, type Entries, type Entry, type Snapshots, type Split } from "./accuracy.ts";
import { atCommit, removeAtCommit, snapshotCommit, treeDataLine } from "./at-commit.ts";
import { extraCommands, gatePlan, viewId, viewMovedLogs, viewWords } from "./measure-gate.ts";
import { costOf } from "./pending-costs.ts";
import { threwNote } from "./code-errors.ts";
import { editsDiff } from "./edit.ts";
import type { EntryAnswer, HitRow, HoldsSig, HoldUnit, MeasureAnswer, MeasureJob, NegativeCount, PartRow, PerHit, Rolls, ShareKind, Shares } from "./measure-worker.ts";
import { endRun, startRun } from "./runstate.ts";
import { commandMs, measuredCommits, recordedMs, type Past, type Ticket, type TicketAnswers } from "./lockqueue.ts";
import { liveQueue, liveTickets, lockHistory, queueDir, queueEstimate, repointTicket, runLockedAsync, testLockFile, ticketEndsIn, waitForTickets } from "./testlock.ts";
import { movedLogTestLines } from "./test-inputs.ts";
import { answerCache, commitAnswerCache, commitBlobs, treeCodeKey, type AnswerCache } from "./answer-cache.ts";
import { applyFileHunks, diffSections, totalsOnly, totalsOnlyOf, treeSources, workerCallerTexts, type TotalsVerdict } from "./measure-totals.ts";
import { codeKey, codeKeyAt, MEASURED_CODE } from "./snapshots.ts";
import { printHelp } from "./usage.ts";
import { FPS } from "../packages/engine/src/units.ts";
import { pairCasts } from "../packages/logs/src/castpairs.ts";
import { gateRowKey, leastExplained, type GateRow } from "../packages/logs/src/gatesview.ts";
import { landingMoveCounts, landingMoves } from "../packages/logs/src/landingmoves.ts";
import { formatSnapshot } from "../tests/snapshot.ts";
import { applySets, combinedPatch, isSetEntry, parseSet, type SetEntry } from "./set-constants.ts";
import { unaidedJob } from "./measure-jobs/unaided.ts";
import { compareUnaided, entryJobOf, keptReplaySeconds, unaidedComparisonLines, type UnaidedCompared } from "../packages/logs/src/measuredrecords.ts";
type DecisionCounts = Readonly<Record<string, number>>;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** An entry's totals record (packages/logs SNAPSHOT_TOTALS_KEY). */
const TOTALS_KEY = "totals";
const VERIFIED = "log-verdicts.json";
const PENDING = "log-verdicts-pending.json";
const HOLDOUT = "log-verdicts-holdout.json";

/**
 * The logs a checkout's verdict snapshots cover, as keys under fixtures/: verified, pending, hold-out.
 * Also imported by scripts/identity.ts, scripts/probes/totals/totals-route.ts (tests/measure-importers.test.ts).
 */
export function logKeys(tree: string): string[] {
  const dir = (sub: string) => {
    const d = join(tree, "fixtures", sub);
    if (!existsSync(d)) return [];
    return readdirSync(d)
      .filter((f) => f.startsWith("zmdlogs-") && f.endsWith(".json"))
      .map((f) => (sub ? `${sub}/${f}` : f));
  };
  return [...dir(""), ...dir("pending"), ...dir("holdout")].sort();
}

let rootSplit: Pick<Split, "holdout"> | undefined;
/** Whether a key in either form is a hold-out's, by this checkout's split (accuracy.ts isHoldoutKey). */
const isHoldout = (key: string) => {
  rootSplit ??= existsSync(join(ROOT, "fixtures/holdout/holdout.json")) ? readSplit() : { holdout: new Set<string>() };
  return isHoldoutKey(key, rootSplit);
};
const idOf = (key: string) => (key.split("/").pop() as string).replace(/\.json$/, "");

/** How far back (hours) a measure looks for earlier measures that moved the same logs (interactLines). */
const INTERACT_HOURS = 12;

/** A measure's moved logs (moved.json; the hold-outs only as a count on disk). */
export interface MovedRecord {
  readonly queued: string;
  readonly code: string;
  readonly moved: readonly string[];
  readonly holdouts: readonly string[];
}

/**
 * The development logs this run moved that a measure queued in the INTERACT_HOURS before it moved too (scratch/measure/
 * <dir>/moved.json), a line per such measure: the two changes, each measured against the snapshots alone, may interact
 * there (cooldown-clock report point 1). Hold-outs as counts only.
 */
export function interactLines(out: string, mine: MovedRecord): string[] {
  const root = dirname(out);
  const at = Date.parse(mine.queued);
  const lines: string[] = [];
  for (const d of existsSync(root) ? readdirSync(root) : []) {
    const dir = join(root, d);
    if (dir === out || !existsSync(join(dir, "moved.json"))) continue;
    let other: { queued?: string; code?: string; moved?: string[]; holdouts?: number };
    try {
      other = JSON.parse(readFileSync(join(dir, "moved.json"), "utf8")) as typeof other;
    } catch {
      continue;
    }
    const t = Date.parse(other.queued ?? "");
    if (!Number.isFinite(t) || t > at || at - t > INTERACT_HOURS * 3600_000) continue;
    const shared = (other.moved ?? []).filter((k) => mine.moved.includes(k));
    if (shared.length) lines.push(`  ${d} (queued ${other.queued}, ${other.code ?? "?"}): ${shared.map(idOf).join(", ")}${mine.holdouts.length && other.holdouts ? `; hold-outs moved: ${mine.holdouts.length} here, ${other.holdouts} there` : ""}`);
  }
  return lines.length ? [`Moved by an earlier measure too (queued in the ${INTERACT_HOURS} h before this one; each is against the snapshots alone, so where both change a log they may interact: measure one on top of the other, --patch or --base):`, ...lines] : [];
}

/**
 * `--logs` values matched to keys: each must name exactly one log, and never a hold-out. A part matches the start of
 * an id first ("9c0b" is 9c0b…, not 489c0be3…: the docs name a log by its first four hex digits, as resolveFixture
 * does), and only where no id starts with it anywhere inside one; a part inside a hold-out's id still refuses.
 */
export function selectLogs(keys: readonly string[], wanted: readonly string[], holdoutIds: ReadonlySet<string>): string[] {
  const bare = (id: string) => id.replace(/^zmdlogs-/, "");
  return wanted.map((w) => {
    const id = w.replace(/\.json$/, "").split("/").pop() as string;
    if ([...holdoutIds].some((h) => h.includes(id)) || keys.some((k) => isHoldout(k) && idOf(k).includes(id))) throw new Error(`--logs ${w}: names a hold-out log (never measured by name: docs/accuracy-plan.md, "Choosing logs"); give more of the id`);
    const prefixed = keys.filter((k) => bare(idOf(k)).startsWith(bare(id)) || idOf(k).startsWith(id));
    const hits = prefixed.length ? prefixed : keys.filter((k) => idOf(k).includes(id));
    if (hits.length !== 1) throw new Error(`--logs ${w}: ${hits.length ? `${hits.length} logs match (${hits.join(", ")})` : "no development or verified log matches"}`);
    return hits[0] as string;
  });
}

/** Snapshots with the measured entries put in place of the reference's (a hold-out under its current key only). */
export function overlay(base: Snapshots, measured: ReadonlyMap<string, Entry>, split = base.split): Snapshots {
  const verified = new Map(Object.entries(base.verified));
  const pending = new Map(Object.entries(base.pending));
  for (const [k, e] of measured) {
    if (!k.includes("/")) verified.set(k, e);
    else {
      if (isHoldout(k)) pending.delete(k.replace(/^holdout\//, "pending/"));
      pending.set(k, e);
    }
  }
  // The several-target logs as the overlaid entries mark them (a measured entry may carry the key or drop it).
  return { verified: Object.fromEntries(verified), pending: Object.fromEntries(pending), split: withSeveralTargets(split, Object.fromEntries(pending)) };
}

/**
 * Runs jobs on worker threads loading `tree`'s code; each answer to `done` as it comes. With a `cache`
 * (scripts/answer-cache.ts: the tree's code, the job and its fixture, the readings), a kept answer is passed on without
 * a worker and each new one (not an error) is kept. The worker script is this checkout's scripts/measure-worker.ts
 * unless `worker` names another (identity.ts --worker: each tree's own, to compare a worker change's answers).
 * Also imported by scripts/identity.ts, scripts/probes/totals/totals-route.ts (tests/measure-importers.test.ts).
 */
export async function pool(tree: string, jobs: readonly MeasureJob[], workers: number, done: (a: MeasureAnswer) => void, assume: Readonly<Record<string, string>> = {}, cache?: AnswerCache, worker?: URL): Promise<void> {
  const byKey = new Map(jobs.map((j) => [j.key, j]));
  const queue = cache ? jobs.filter((j) => {
    const kept = cache.get(j) as MeasureAnswer | undefined;
    if (kept === undefined) return true;
    done(kept);
    return false;
  }) : [...jobs];
  const url = worker ?? new URL("./measure-worker.ts", import.meta.url);
  await Promise.all(
    Array.from({ length: Math.min(workers, queue.length) }, () => {
      const w = new Worker(url, { workerData: { tree, assume } });
      return new Promise<void>((res, rej) => {
        const next = () => {
          const job = queue.shift();
          if (job) w.postMessage(job);
          else void w.terminate().then(() => res());
        };
        w.on("message", (m: MeasureAnswer | { ready: true }) => {
          try {
            if (!("ready" in m)) {
              const job = byKey.get(m.key);
              if (cache && job && !("error" in m)) cache.put(job, m);
              done(m);
            }
          } catch (e) {
            queue.length = 0;
            void w.terminate();
            rej(e);
            return;
          }
          next();
        });
        w.on("error", rej);
      });
    }),
  );
}

/** The cost of checking a log, for the largest-first order: its time in the last balanced run, else its hit count. */
function costs(tree: string, keys: readonly string[]): Map<string, number> {
  const file = join(tree, "tests/slow/pending-costs.json");
  const measured = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, number>) : {};
  return new Map(keys.map((k) => [k, costOf(measured, k) ?? (JSON.parse(readFileSync(join(tree, "fixtures", k), "utf8")) as { hits: unknown[] }).hits.length / 20]));
}

/** The teams of the logs (operator ids), read from the fixtures themselves. */
const teamOf = (tree: string, key: string) => (JSON.parse(readFileSync(join(tree, "fixtures", key), "utf8")) as { team: { operator: string }[] }).team.map((b) => b.operator);
/** Whether a log's fixture is marked severalTargets (measure --several-targets). */
/** A fixture's enemy id (its `enemy.id`; "" without one). */
const enemyOf = (tree: string, key: string) => (JSON.parse(readFileSync(join(tree, "fixtures", key), "utf8")) as { enemy?: { id?: string } }).enemy?.id ?? "";
const severalTargetsOf = (tree: string, key: string) => (JSON.parse(readFileSync(join(tree, "fixtures", key), "utf8")) as { severalTargets?: unknown }).severalTargets !== undefined;

/**
 * The options, parsed and checked as far as they can be without the code or git (round 13, damage-factors report
 * point 2: a typo or `--help` waited 5 min in the lock's queue before it failed): the entry point calls this before it
 * queues, main again inside the lock. Throws on an unknown option or a bad value.
 */
export function measureOptions(argv: readonly string[]) {
  const { values } = parseArgs({
    args: argv,
    options: {
      at: { type: "string" },
      against: { type: "string" },
      "against-snapshots": { type: "boolean", default: false },
      base: { type: "string" },
      with: { type: "string", multiple: true, default: [] },
      enemy: { type: "string", multiple: true, default: [] },
      logs: { type: "string", multiple: true, default: [] },
      "several-targets": { type: "boolean", default: false },
      "variants-read-by": { type: "string", multiple: true, default: [] },
      changed: { type: "string" },
      assume: { type: "string", multiple: true, default: [] },
      workers: { type: "string", default: String(Math.min(3, Math.max(1, cpus().length - 1))) },
      out: { type: "string" },
      hits: { type: "boolean", default: false },
      "explain-worse": { type: "boolean", default: false },
      variant: { type: "string", multiple: true, default: [] },
      "variant-patch": { type: "string", multiple: true, default: [] },
      negative: { type: "boolean", default: true },
      live: { type: "boolean", default: false },
      fresh: { type: "boolean", default: false },
      snapshot: { type: "string" },
      "snapshot-head": { type: "string" },
      queued: { type: "string" },
      patch: { type: "string" },
      plain: { type: "boolean", default: true },
      "plain-from": { type: "string" },
      "trust-plain": { type: "boolean", default: false },
      "only-decided": { type: "string", multiple: true, default: [] },
      split: { type: "string" },
      group: { type: "string", multiple: true, default: [] },
      only: { type: "string" },
      set: { type: "string", multiple: true, default: [] },
      "kit-reach": { type: "boolean", default: true },
      "with-smoke": { type: "boolean", default: false },
      "with-named-tests": { type: "boolean", default: false },
      "with-team-ab": { type: "string" },
      "with-team-ab-variant": { type: "string", multiple: true, default: [] },
      "with-identity": { type: "string" },
      "with-rule-runs": { type: "string" },
      "logs-moved-by": { type: "string" },
      "moved-logs": { type: "string" },
      "totals-job": { type: "boolean", default: true },
      "wait-peer": { type: "boolean", default: true },
      unaided: { type: "boolean", default: false },
      "smoke-first": { type: "boolean", default: true },
    },
    allowNegative: true,
  });
  if (values.changed !== undefined && values.changed !== "placement") throw new Error("--changed takes placement");
  if (values["variants-read-by"].length && (values.variant.length || values["variant-patch"].length || values.split !== undefined || !values.plain)) throw new Error("--variants-read-by makes its own variants against the plain tree: not with --variant, --variant-patch, --split or --no-plain");
  // --variant-patch: a variant of its own each (`patch:<file>`, isPatchEntry), after the --variant ones.
  for (const p of values["variant-patch"]) {
    if (!existsSync(resolve(p))) throw new Error(`--variant-patch ${p}: no such file`);
    values.variant.push(`patch:${resolve(p)}`);
  }
  if (values["variant-patch"].length && values.patch !== undefined) throw new Error("--variant-patch goes on the measured code: not with --patch (one diff file with both)");
  if (values["variant-patch"].length && values.live) throw new Error("--variant-patch applies to a commit (--at, or the tree as queued): not with --live");
  const variantSets = values.variant.flatMap((x) => x.split(",")).filter(isSetEntry);
  // --explain-worse reads --hits' rows (round 36).
  if (values["explain-worse"]) values.hits = true;
  if (values.split !== undefined) {
    if (values.split !== "files" && values.split !== "commits" && values.split !== "hunks") throw new Error("--split takes files, commits or hunks");
    if (values.variant.length || values.patch !== undefined || values.set.length || values.live) throw new Error("--split measures the code's own parts: not with --variant, --patch, --set or --live");
    if (values.at !== undefined && values.base === undefined) throw new Error("--split with --at needs --base <ref> (the commit the parts are split against)");
    // The working tree's change (the snapshot taken at queue time) against HEAD, unless --base names another commit.
    values.base ??= "HEAD";
  }
  if (values.group.length && values.split !== "files") throw new Error("--group goes with --split files");
  if (values.only !== undefined && values.split !== "files" && values.split !== "hunks") throw new Error("--only goes with --split files or hunks");
  if (values.only !== undefined && values.group.length) throw new Error("--split files: --only or --group, not both");
  const workers = Number(values.workers);
  if (!(Number.isInteger(workers) && workers >= 1)) throw new Error("--workers must be a whole number ≥ 1");
  if (values.patch !== undefined && values.live) throw new Error("--patch applies to a commit (--at, or the tree as queued): not with --live");
  if ((values.set.length || variantSets.length) && values.live) throw new Error("--set (and a --variant's <file>:<CONST>=<value>) patches a commit (--at, or the tree as queued): not with --live");
  for (const s of [...values.set, ...variantSets]) parseSet(s);
  parseReadings([...values.assume, ...values.variant.flatMap((x) => x.split(",")).filter((x) => !isSetEntry(x) && !isPatchEntry(x))]);
  if (values.patch !== undefined && !existsSync(resolve(values.patch))) throw new Error(`--patch ${values.patch}: no such file`);
  const onlyDecided = values["only-decided"].flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
  if (onlyDecided.length) {
    if (!values.variant.length || values["variants-read-by"].length) throw new Error("--only-decided restricts a --variant (a --set constant's or a --variant-patch's) to the logs with such decisions: it goes with --variant");
    if (!values.plain) throw new Error("--only-decided reads the plain run's decisions: not with --no-plain");
    // The kinds as `zmdlogs decisions` prints them (decisionsview.ts DECISION_KINDS; not imported: options are checked before the code is read).
    for (const d of onlyDecided) if (!/^[A-Z]+(:\S+)?$/.test(d)) throw new Error(`--only-decided ${d}: a decision kind as zmdlogs decisions prints it (TAILKEPT), or KIND:detail (TAILKEPT:rounds)`);
  }
  if (values["plain-from"] !== undefined) {
    if (!values.variant.length) throw new Error("--plain-from reuses a --variant run's plain tree: it goes with --variant");
    if (!values.plain) throw new Error("--plain-from and --no-plain: one or the other");
    if (!existsSync(join(resolve(values["plain-from"]), PLAIN_RECORD))) throw new Error(`--plain-from ${values["plain-from"]}: no ${PLAIN_RECORD} there (a --variant run from round 23 on writes it into its --out folder)`);
  }
  if (values["trust-plain"] && values["plain-from"] === undefined) throw new Error("--trust-plain goes with --plain-from");
  if (values["logs-moved-by"] !== undefined) {
    if (values["variant-patch"].length !== 1 || values.variant.length !== 1) throw new Error("--logs-moved-by gates one --variant-patch (alone: no other --variant)");
    if (values.logs.length || values.with.length || values.enemy.length || values["several-targets"]) throw new Error("--logs-moved-by picks the logs itself: not with --logs, --with, --enemy or --several-targets");
    if (!values.plain || values["plain-from"] !== undefined || values["only-decided"].length) throw new Error("--logs-moved-by measures the variant beside the plain tree: not with --no-plain, --plain-from or --only-decided");
    viewWords(values["logs-moved-by"]);
  }
  if (values["moved-logs"] !== undefined && values["variant-patch"].length !== 1) throw new Error("--moved-logs (set by --logs-moved-by at queue time) goes with one --variant-patch");
  return { values, workers };
}

/** The summaries written so far and the run's folder: what the entry point prints when a later part of the run fails. */
let finished: { readonly lines: readonly string[]; readonly out: string } | undefined;

/** The lines a failed run prints before its error: the summaries of the variants that finished (none: nothing). */
export function finishedLines(lines: readonly string[], out: string): string[] {
  if (!lines.length) return [];
  return ["", `measure: a later part of the run failed (below); what finished before it (also in ${join(out, "summary.txt")}):`, "", ...lines, ""];
}

/**
 * An error as measure prints it: its message and the first `frames` frames of its stack (round 54, the round-53-stage
 * report point 2: an EISDIR three calls down printed its message alone, and only an edited catch found its line).
 */
export function errorText(e: unknown, frames = 4): string {
  if (!(e instanceof Error)) return String(e);
  const at = (e.stack ?? "").split("\n").filter((l) => /^\s+at /.test(l)).slice(0, frames);
  return [e.message, ...at.map((l) => `  ${l.trim()}`)].join("\n");
}

/** The facts of one section's folder that decide its records (folderRecords). */
export interface FolderFacts {
  /** The section's index (0: the first variant or the plain run). */
  readonly vi: number;
  /** Every log the tree has, and those this section measured (or took from the plain tree where they can't differ). */
  readonly logs: number;
  readonly keys: number;
  readonly measured: number;
  /** The run's code is a commit (--at, or the queue-time snapshot), and the run's own --patch, --live and --base. */
  readonly atCommit: boolean;
  readonly patch: boolean;
  readonly live: boolean;
  readonly base: boolean;
  /** The section's variant: its readings, its --set entries, its --variant-patch, and the run's variant count. */
  readonly readings: number;
  readonly sets: number;
  readonly variantPatch: boolean;
  readonly variants: number;
  /** The variant's code is a tree of its own (a patch or --set entries over the run's code). */
  readonly ownTree: boolean;
  /** The folder, as the lines name it. */
  readonly dir: string;
}

/**
 * Which code record a section's folder gets and the summary lines about its files (round 54, the round-52-tools report
 * point 3: the decision sat inline in main's loop, tested only by a locked measure over every log). `commit`: a
 * complete measure of a commit's code (every log, the default readings, no variant, patch or --set: round 26);
 * `variant`: a variant of code alone over every log (round 52). `same` says whether the log verdict snapshots stay
 * byte for byte (read only where every log was measured against no --base). `recordLine` goes in only once the record
 * is written; `lines` always.
 */
export function folderRecords(f: FolderFacts, same: () => boolean): { record?: "commit" | "variant"; lines: string[]; recordLine?: string } {
  const all = f.keys === f.logs;
  const complete = all && f.atCommit && !f.patch && !f.live && !f.readings && !f.sets && !f.variantPatch && f.variants === 1;
  const variant = f.ownTree && !f.live && !f.readings && f.measured === f.logs && all;
  const lines: string[] = [];
  if (all && !f.base) lines.push(same() ? "The log verdict snapshots would stay as they are (byte for byte)." : `The log verdict snapshots would change: \`npm run snapshots:update${complete ? ` -- --from-measure ${f.dir}` : ""}\` before committing${complete ? " (its pending logs' files from this measure: the tree must hold this code)" : ""}.`);
  else if (complete) lines.push(`This measure's files can be the snapshots of its code: \`npm run snapshots:update -- --from-measure ${f.dir}\` (the tree must hold this code).`);
  if (complete) return { record: "commit", lines };
  if (variant) return { record: "variant", lines, recordLine: `Variant ${f.vi + 1}'s files can be the snapshots of its code: \`npm run snapshots:update -- --from-measure ${f.dir}\` once the tree holds the measured code with ${f.variantPatch ? "its patch" : "its constants"} applied, nothing else (two kept patches: their combination is its own --variant-patch).` };
  return { lines };
}

async function main(argv: string[]): Promise<number> {
  const { values, workers } = measureOptions(argv);
  const say = (l: string) => process.stdout.write(l + "\n");
  // The workers' answers kept by code, job, fixture and readings (scripts/answer-cache.ts, round 25): a base run some
  // measure made before costs nothing. Off with --fresh and for --live (the tree may change while it runs).
  const caches = new Map<string, AnswerCache | undefined>();
  const cacheOf = (t: string, readings: Readonly<Record<string, string>>): AnswerCache | undefined => {
    if (values.fresh || values.live) return undefined;
    const id = JSON.stringify([t, readings]);
    if (!caches.has(id)) caches.set(id, answerCache(t, readings));
    return caches.get(id);
  };

  // --set: a patch of the constants made from the code measured (and --patch's own diff, on other files), kept for docs/tried/.
  const codeRef = values.at ?? values.snapshot ?? "HEAD";
  const userPatch = values.patch;
  const setsPatch = (sets: readonly string[], label: string): string => {
    const diff = combinedPatch(userPatch !== undefined ? readFileSync(resolve(userPatch), "utf8") : "", sets.map(parseSet), (f) => gitShow(codeRef, f));
    const dir = join(ROOT, "scratch/measure/patches");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `set-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${process.pid}-${label}.diff`);
    writeFileSync(file, diff);
    return file;
  };
  // A --variant-patch's diff with the --set constants (combinedPatch: on other files), kept beside them.
  const variantDiff = (file: string, sets: readonly string[], vi: number): string => {
    const diff = combinedPatch(readFileSync(file, "utf8"), sets.map(parseSet), (f) => gitShow(codeRef, f));
    const dir = join(ROOT, "scratch/measure/patches");
    mkdirSync(dir, { recursive: true });
    const out = join(dir, `variant-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${process.pid}-${vi + 1}.diff`);
    writeFileSync(out, diff);
    return out;
  };
  if (values.set.length) values.patch = setsPatch(values.set, "base");
  const patchLabel = [...(userPatch !== undefined ? [userPatch] : []), ...values.set.map((x) => `--set ${x}`)].join(" and ");

  // The code: --at's commit, the snapshot taken when the run was queued (the entry point below), or the tree as it is now;
  // with --patch, that commit with the diff applied in a worktree of its own (removed after).
  const at = values.at ?? values.snapshot ?? (values.patch !== undefined ? "HEAD" : undefined);
  const tree = at ? resolve(ROOT, "scratch/at", `${values.at && values.patch === undefined ? "" : "measure-"}${git(["rev-parse", "--short=9", "--verify", `${at}^{commit}`])}${values.patch !== undefined ? `-patch-${process.pid}` : ""}`) : ROOT;
  const ownTree = (values.patch !== undefined || (values.at === undefined && values.snapshot !== undefined)) && !existsSync(tree);
  if (at) atCommit(at, tree, values.patch);
  if (ownTree) {
    // The snapshot's worktree goes when the run ends, a signal included (testlock.ts passes a kill on).
    process.on("exit", () => removeAtCommit(tree));
    for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"] as const) process.on(sig, () => process.exit(1));
  }
  const short = (ref: string) => git(["rev-parse", "--short=9", ref]);
  // No reference named: the merge base with main's code when the snapshots aren't the code's own (defaultReference).
  let defaulted: { readonly base?: string; readonly lines: readonly string[] } | undefined;
  if (values.base === undefined && values.against === undefined && values.at === undefined && !values["against-snapshots"]) {
    const ref = values["snapshot-head"] ?? "HEAD";
    const writer = snapshotWriter(ref);
    defaulted = defaultReference(ref, writer, writer.changed ? mainBase(ref, writer.commit) : null, short);
    if (defaulted.base) values.base = short(defaulted.base);
  }
  const against = values.base ?? values.against ?? values.at ?? values["snapshot-head"] ?? "HEAD";
  // A split whose base is the measured code's own tree splits nothing (the round-32-control-end report point 1).
  if (values.split !== undefined && values.base !== undefined && git(["rev-parse", "--verify", `${values.base}^{tree}`]) === git(["rev-parse", "--verify", `${values.at ?? values.snapshot ?? "HEAD"}^{tree}`])) {
    throw new Error(`--split: the base ${values.base} has the measured code's own tree, so there is nothing to split: name --base <ref> (the merge base with main is ${(spawnSync("git", ["merge-base", values.at ?? values.snapshot ?? "HEAD", "main"], { cwd: ROOT, encoding: "utf8" }).stdout ?? "").trim().slice(0, 9) || "none"})`);
  }
  const baseTree = values.base ? resolve(ROOT, "scratch/at", git(["rev-parse", "--short=9", "--verify", `${values.base}^{commit}`])) : undefined;
  if (values.base && baseTree) atCommit(values.base, baseTree);
  // The game data each side reads: its own commit's versions (at-commit.ts linkTreeData; the Kay report point 1: a pin
  // bump measured as "nothing moved" while both sides read the main checkout's data). Said first, in the summary too.
  const dataLines = [treeDataLine("measured", tree), ...(values.base && baseTree ? [treeDataLine(`at the base ${values.base}`, baseTree)] : [])];
  // The tree as it is now against the snapshot measured (round 29, the round-30 team-buffs report point 5: two measures
  // queued, the placement changed while they waited, and nothing said they would measure the code as queued).
  if (values.snapshot !== undefined && values.at === undefined && !values.live) {
    try {
      const now = snapshotCommit(ROOT, { quiet: true }).commit;
      dataLines.push(...staleLines(git(["diff", "--name-only", values.snapshot, now]).split("\n").filter((f) => f && !NOT_CODE(f) && !f.startsWith("fixtures/holdout/"))));
    } catch {
      // The tree couldn't be read (a git error): nothing said.
    }
  }
  const assume = parseReadings(values.assume);
  const snapshot = values.snapshot && !values.at ? values.snapshot : undefined;
  const code = values.at
    ? `the code at ${values.at}`
    : snapshot
      ? snapshot === values["snapshot-head"]
        ? `the code at HEAD (${short(snapshot)}; the tree was clean when queued)`
        : `the working tree as queued (snapshot ${short(snapshot)} on ${short(values["snapshot-head"] ?? "HEAD")})`
      : "the working tree";
  const patched = values.patch !== undefined ? `${code} with ${patchLabel} applied` : code;
  const what = `${patched}${values.assume.length ? ` under ${values.assume.join(", ")}` : ""}${values.base ? ` against the code at ${values.base}${defaulted?.base ? " (the merge base with main)" : ""}` : ` against the snapshots at ${against}`}`;
  // The reference's own code (placement-leads report point 3): after a code commit the snapshots at HEAD aren't HEAD's
  // code, so "against the snapshots" mixes those commits' changes into this tree's. Said first, in the summary too.
  const referenceLine = defaulted ? [...defaulted.lines] : values.base ? [] : referenceNote(against, snapshotWriter(against), short);

  // The selection.
  const split = readSplit(readFileSync(join(tree, "fixtures/holdout/holdout.json"), "utf8"));
  const ops = values.with.length ? ((await import("@efsim/data")).loadGameData().operators as Record<string, { name?: string }>) : {};
  let keys = selectKeys(logKeys(tree), values, treeReaders(tree, split.holdout, (op) => ops[op]?.name ?? ""));
  if (values.changed === "placement") {
    const other = baseTree ?? resolve(ROOT, "scratch/at", git(["rev-parse", "--short=9", "--verify", `${against}^{commit}`]));
    if (!baseTree) atCommit(against, other);
    const sig = async (t: string) => {
      const out = new Map<string, { placement: string; casts?: readonly string[] }>();
      await pool(t, keys.map((key) => ({ key, what: "placement" as const, ...(isHoldout(key) ? {} : { hits: true }) })), workers, (a) => {
        if ("error" in a) throw new Error(`placement of ${isHoldout(a.key) ? "a hold-out log" : a.key}: ${a.error}`);
        if ("placement" in a) out.set(a.key, a);
      }, {}, cacheOf(t, {}));
      return out;
    };
    const [now, then] = [await sig(tree), await sig(other)];
    const before = keys.length;
    keys = keys.filter((k) => now.get(k)?.placement !== then.get(k)?.placement);
    say(`measure: ${keys.length} of ${before} logs' placed casts differ from ${values.base ?? against}'s code`);
    for (const l of movedCasts(keys.filter((k) => !isHoldout(k)), new Map([...then].map(([k, v]) => [k, v.casts ?? []])), new Map([...now].map(([k, v]) => [k, v.casts ?? []])))) say(l);
  }
  if (!keys.length) {
    say("measure: no log selected");
    return 0;
  }

  const out = resolve(values.out ?? join(ROOT, "scratch/measure", new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)));
  mkdirSync(out, { recursive: true });
  const shown = keys.filter((k) => !isHoldout(k)).length;
  say(`measure: ${what}: ${keys.length} logs (${keys.length - shown} of them hold-outs, counted only), ${workers} workers; writing to ${out}`);
  for (const l of [...dataLines, ...referenceLine]) say(`measure: ${l}`);

  // A plain --base run of a kit-only change (round 46, the round-45-bias report point 1): the code measured on the logs
  // whose team has a changed kit, the base's entries for the rest (kitBaseReach; they can't move).
  const kitBase = at !== undefined && baseTree !== undefined && values.base !== undefined && kitBaseEligible(values, assume) ? kitBaseReach(values.base, at) : null;
  const kitWhich = kitBase ? kitReachKeys(keys, kitBase, isHoldout, (k) => readFileSync(join(tree, "fixtures", k), "utf8")) : null;
  if (kitBase && kitWhich) {
    const held = keys.filter(isHoldout).length;
    say(`measure: ${kitReachLine(kitBase, values.base as string, keys.length - held, kitWhich.length - held, held)}`);
  }

  const cost = costs(tree, keys);
  const order = [...keys].sort((a, b) => (cost.get(b) as number) - (cost.get(a) as number) || a.localeCompare(b));
  // The logs whose listed effects have no `since` / `source` (imported before 2026-11-16): a change resting on the
  // lanes can't move them, so "unchanged" there means untested (buff-clock report point 5). Hold-outs only counted.
  const untimed = new Set<string>();
  const untimedLine = (): string[] => {
    const hold = [...untimed].filter(isHoldout).length;
    const dev = [...untimed].filter((k) => !isHoldout(k)).sort();
    return untimed.size ? [`Logs whose effects carry no since / source (a change resting on the lanes can't move them): ${hold} of ${keys.filter(isHoldout).length} hold-outs measured${dev.length ? `; ${dev.join(", ")}` : ""}`] : [];
  };
  // Each slot's answers per log beyond its entry (SlotAnswers; round 48, the round-46-measure report point 1: a dozen
  // parallel per-slot maps, which a copy between slots had to name one by one). `field` reads one field over a slot.
  const answers = new Map<string, AnswerSlot>();
  const field = <F extends keyof SlotAnswers>(slot: string | undefined, f: F) => slotField(slot === undefined ? undefined : answers.get(slot), f);
  // A log's answers taken from another slot (a reach's logs it didn't measure: the same replay), copied whole.
  const takeAnswers = (from: string, to: string, k: string) => {
    const x = answers.get(from)?.logs.get(k);
    if (x) answers.get(to)?.logs.set(k, { ...x });
  };
  // Each slot's tree, readings and label, for the --hits pass on its moved logs (hitsPass).
  const slotSource = new Map<string, { readonly t: string; readonly label: string; readonly readings: Readonly<Record<string, string>>; readonly measured: Set<string> }>();
  // A log's job on a tree: a log new since that commit (an import on this branch) is read from the measured tree's copy.
  const entryJob = (t: string, key: string, hits: boolean): MeasureJob => entryJobOf(key, { hits, ...(t !== tree && !existsSync(join(t, "fixtures", key)) ? { fixtures: join(tree, "fixtures") } : {}) });
  // Per tree and readings (`slot`: a --variant's measurements of the same tree apart). Plain entries only: --hits' rows
  // are a second pass over the logs that moved (hitsPass; round 40, the round-39-combo-hold report point 1: a hits job
  // keyed apart from the plain one, so the lead's plain base measure served no --hits or --explain-worse run).
  // `given`: the answers already computed for the slot (a totals job's, from the plain tree's check), no worker run.
  const measureTree = async (t: string, label: string, which: readonly string[] = order, readings: Readonly<Record<string, string>> = t === tree ? assume : {}, slot = t, given?: ReadonlyMap<string, EntryAnswer>) => {
    const got = new Map<string, Entry>();
    const logsAt = answers.get(slot)?.logs ?? new Map<string, SlotAnswers>();
    answers.set(slot, { logs: logsAt });
    const measured = new Set([...(slotSource.get(slot)?.measured ?? [])]);
    slotSource.set(slot, { t, label, readings, measured });
    const start = performance.now();
    // A log new since that commit (an import on this branch): its code reads the measured tree's copy of the fixture.
    const fresh = new Set(t === tree ? [] : which.filter((k) => !existsSync(join(t, "fixtures", k))));
    if (fresh.size) say(`measure: ${label}${fresh.size} log(s) new since that commit, read from the measured tree: ${[...fresh].map((k) => (isHoldout(k) ? "a hold-out log" : k)).join(", ")}`);
    const take = (a: MeasureAnswer) => {
      if ("error" in a && fresh.has(a.key)) {
        // The older code can't read a newer fixture (its schema, say): the log stays "new" on that side.
        say(`measure: ${label}${isHoldout(a.key) ? "a hold-out log" : a.key} not measured (new since that commit and its code can't read it: ${a.error.split("\n")[0]})`);
        return;
      }
      if ("error" in a) throw new Error(`${isHoldout(a.key) ? "a hold-out log" : a.key}: ${a.error}`);
      if (!("entry" in a)) return;
      // A hold-out's entry as its snapshot holds it (accuracy.ts holdoutEntry: no operator's own split).
      got.set(a.key, isHoldout(a.key) ? holdoutEntry(a.entry) : a.entry);
      measured.add(a.key);
      if (a.untimed) untimed.add(a.key);
      // An answer's fields over what the slot had for the log (a reference slot measured twice keeps the first's).
      logsAt.set(a.key, { ...logsAt.get(a.key), ...slotAnswersOf(a) });
      if (!given) say(`[${got.size}/${which.length}] ${label}${isHoldout(a.key) ? "a hold-out log" : `${a.key} ${a.seconds.toFixed(1)} s`}`);
    };
    if (given) {
      for (const k of which) {
        const a = given.get(k);
        if (a) take(a);
      }
      say(`measure: ${label || "measured "}${got.size} logs from the totals job (the plain tree's replay and check)`);
      return got;
    }
    await pool(t, which.map((key) => entryJob(t, key, false)), workers, take, readings, cacheOf(t, readings));
    const kept = cacheOf(t, readings)?.stats;
    say(`measure: ${label || "measured "}${got.size} logs in ${((performance.now() - start) / 1000).toFixed(0)} s${kept?.hits ? ` (${kept.hits} answer(s) so far from the answer cache: this code, fixture and readings measured before; --fresh measures them again)` : ""}`);
    return got;
  };
  // --hits: the rows (hits, holds' units, counted landings) of a slot's development logs that lack them, a hits job each
  // on the slot's own tree and readings; nothing else of the answer is taken (its entry is the plain one's).
  const hitsPass = async (slot: string | undefined, wanted: readonly string[]) => {
    const src = slot === undefined ? undefined : slotSource.get(slot);
    if (!src || slot === undefined) return;
    const logsAt = answers.get(slot)?.logs as Map<string, SlotAnswers>;
    const which = [...new Set(wanted)].filter((k) => !isHoldout(k) && src.measured.has(k) && !logsAt.get(k)?.hits);
    if (!which.length) return;
    const start = performance.now();
    let n = 0;
    await pool(src.t, which.map((key) => entryJob(src.t, key, true)), workers, (a) => {
      if ("error" in a) throw new Error(`${a.key} (--hits): ${a.error}`);
      if (!("entry" in a)) return;
      logsAt.set(a.key, { ...logsAt.get(a.key), ...(a.hits ? { hits: a.hits } : {}), ...(a.holds ? { holds: a.holds } : {}), ...(a.parts ? { parts: a.parts } : {}) });
      say(`[${++n}/${which.length}] ${src.label}hits: ${a.key} ${a.seconds.toFixed(1)} s`);
    }, src.readings, cacheOf(src.t, src.readings));
    say(`measure: ${src.label || "measured "}hit rows of ${which.length} moved log(s) in ${((performance.now() - start) / 1000).toFixed(0)} s`);
  };
  // The negative control (tests/slow/negative-control.test.ts) on the verified logs measured: a reading fitted to the
  // data it is judged on shows here at the first measure, not at premerge's test:logs (hold-clocks report point 4).
  const negativeLines = async (readings: Readonly<Record<string, string>>, label: string): Promise<string[]> => {
    const verified = keys.filter((k) => !k.includes("/"));
    if (!values.negative || !verified.length) return [];
    const counts = new Map<string, readonly NegativeCount[]>();
    await pool(tree, verified.map((key) => ({ key, what: "negative" as const, factors: NEGATIVE_FACTORS })), workers, (a) => {
      if ("error" in a) throw new Error(`negative control of ${a.key}: ${a.error}`);
      if ("negative" in a) counts.set(a.key, a.negative);
    }, readings, cacheOf(tree, readings));
    say(`measure: ${label}negative control on ${counts.size} verified log(s)`);
    return negativeControl(counts);
  };
  const variantsOf = (list: readonly string[]) => (list.length ? list.map((v) => ({ text: v, readings: { ...assume, ...parseReadings(v.split(",").filter((x) => !isSetEntry(x) && !isPatchEntry(x))) }, sets: v.split(",").filter(isSetEntry), patch: v.split(",").find(isPatchEntry)?.slice("patch:".length) })) : [{ text: "", readings: assume, sets: [] as string[], patch: undefined }]);
  let variants = variantsOf(values.variant);
  // A variant with --set entries or a --variant-patch: the measured code with them, in a worktree of its own (removed after).
  const variantPatches = new Map<number, string>();
  const variantTrees = new Map<number, string>();
  const variantTree = (sets: readonly string[], vi: number, diff?: string): string => {
    if (!sets.length && diff === undefined) return tree;
    const made = variantTrees.get(vi);
    if (made !== undefined) return made;
    const dir = resolve(ROOT, "scratch/at", `measure-${short(codeRef)}-set${vi + 1}-${process.pid}`);
    variantTrees.set(vi, dir);
    const patch = diff === undefined ? setsPatch([...values.set, ...sets], `variant-${vi + 1}`) : variantDiff(diff, [...values.set, ...sets], vi);
    variantPatches.set(vi, patch);
    atCommit(codeRef, dir, patch);
    process.on("exit", () => removeAtCommit(dir));
    return dir;
  };
  const entryOf = (s: Snapshots, k: string) => (k.includes("/") ? s.pending[k] : s.verified[k]);
  const reference = snapshotsAt(against);
  let before: Snapshots | undefined;
  // The base's own entries (measureTree's), for a kit-only change's logs without the kit (kitBaseReach).
  let baseGot: Map<string, Entry> | undefined;
  // The per-hit reference (mixed logs, --hits): --base's code, else the code that wrote the snapshots at `against`
  // (hold-clocks report point 2: after a code-only commit, HEAD's code is the measured code itself).
  let refTree = baseTree;
  let refLabel = values.base ?? against;
  const allLines: string[] = [];
  // What a later failure prints first (round 31, the round-32-control-end report point 2: variant 1's results were
  // left without a summary when variant 2's kit failed to load).
  finished = { lines: allLines, out };
  // With --variant: the same code under --assume alone, each variant's summary also against it (placement-leads report
  // point 3: a first --variant run compared against the snapshots mixed the tree's own change into each variant's).
  let plain: Snapshots | undefined;
  let whole: Snapshots | undefined;
  // The plain tree measured, or reused from an earlier --variant run's record (--plain-from; round 23, the combo-hold
  // report point 2: two variant runs queued back to back each measured the same plain tree again, 35 min of wall time).
  let plainNote: string | undefined;
  const plainTree = async (): Promise<Map<string, Entry>> => {
    const slot = `${tree}#plain`;
    const code = at ? codeOf(at) : null;
    if (values["plain-from"] !== undefined) {
      const from = resolve(values["plain-from"]);
      const rec = JSON.parse(readFileSync(join(from, PLAIN_RECORD), "utf8")) as PlainRecord;
      const r = plainReuse(rec, { code, assume, keys: order });
      if (r.ok || (r.codeOnly && values["trust-plain"])) {
        plainNote = r.ok ? `The plain tree is ${from}'s (the same code, readings and logs: not measured again).` : `The plain tree is ${from}'s, not measured again (--trust-plain) though ${r.why}: each variant's own effect assumes the default readings replay as they did there (scripts/identity.ts checks that).`;
        say(`measure: ${plainNote}`);
        // The record's fields alone (plainRecordSlot); a later --hits pass fills the rows it lacks on this tree (hitsPass).
        answers.set(slot, plainRecordSlot(rec));
        slotSource.set(slot, { t: tree, label: "plain (no variant): ", readings: assume, measured: new Set(Object.keys(rec.entries)) });
        return new Map(Object.entries(rec.entries));
      }
      say(`measure: the plain tree measured again: ${r.why}${r.codeOnly ? " (--trust-plain would reuse it)" : ""}`);
    }
    const got = await measureTree(tree, "plain (no variant): ", order, assume, slot);
    if (code) {
      const record: PlainRecord = { code, assume, keys: [...order].sort(), entries: Object.fromEntries(got), hits: Object.fromEntries(field(slot, "hits") ?? new Map()), decisions: Object.fromEntries(field(slot, "decisions") ?? new Map()), decisionDetails: Object.fromEntries(field(slot, "details") ?? new Map()), holds: Object.fromEntries(field(slot, "holdsSig") ?? new Map()), reads: Object.fromEntries(field(slot, "read") ?? new Map()) };
      writeFileSync(join(out, PLAIN_RECORD), JSON.stringify(record));
    }
    return got;
  };
  let plainGot: Map<string, Entry> | undefined;
  const plainOnce = async () => (plainGot ??= await plainTree());
  // --variants-read-by: the plain run first, then a variant per other reading of each assumption it read (round 33).
  const readByMode = values["variants-read-by"].length > 0;
  const ownMoves: { readonly text: string; readonly moved: readonly string[] }[] = [];
  if (readByMode) {
    await plainOnce();
    const [{ loadGameData }, { allAssumptions }] = await Promise.all([import("@efsim/data"), import("@efsim/engine")]);
    const made = readVariants(field(`${tree}#plain`, "read") ?? new Map(), assume, allAssumptions(loadGameData()));
    say(`measure: --variants-read-by: the plain run of ${keys.length} log(s) read ${made.ids.length} assumption(s)${made.ids.length ? ` (${made.ids.join(", ")})` : ""}: ${made.variants.length} other reading(s) measured as variants${made.unregistered.length ? `; read but not registered here: ${made.unregistered.join(", ")}` : ""}`);
    values.variant.push(...made.variants);
    variants = variantsOf(values.variant);
  }
  // A variant of code whose change reaches only the totals' rules (round 62, the backlog-after-round-60 point 2:
  // scripts/measure-totals.ts decides it): no replay of its own; one totals job per log on the plain tree's code gives
  // every such variant's entry from that one check (scripts/measure-jobs/totals.ts). The others replay their own tree.
  const totalsGot = new Map<number, Map<string, EntryAnswer>>();
  {
    const { routed, lines } = routeVariants(variants, { assume, totalsJob: values["totals-job"], live: values.live }, (v, vi) => {
      const vtree = variantTree(v.sets, vi, v.patch);
      return { tree: vtree, verdict: totalsOnly(tree, vtree) };
    });
    for (const l of lines) say(l);
    if (routed.length) {
      for (const r of routed) totalsGot.set(r.vi, new Map());
      const start = performance.now();
      const trees = routed.map((r) => r.vtree);
      const codes = trees.map((t) => treeCodeKey(t));
      let n = 0;
      await pool(tree, order.map((key): MeasureJob => ({ key, what: "totals", variants: trees, variantCodes: codes })), workers, (a) => {
        if ("error" in a) throw new Error(`${isHoldout(a.key) ? "a hold-out log" : a.key} (the totals job): ${a.error}`);
        if (!("totals" in a)) return;
        for (const [i, r] of routed.entries()) totalsGot.get(r.vi)?.set(a.key, { ...(a.totals[i] as Omit<EntryAnswer, "seconds">), seconds: a.seconds });
        say(`[${++n}/${order.length}] totals job (${routed.length} variant(s)): ${isHoldout(a.key) ? "a hold-out log" : `${a.key} ${a.seconds.toFixed(1)} s`}`);
      }, assume, cacheOf(tree, assume));
      say(`measure: the totals job: ${routed.length} variant(s) on ${order.length} logs in ${((performance.now() - start) / 1000).toFixed(0)} s, one replay per log (--no-totals-job replays each variant's own tree)`);
    }
  }
  for (const [vi, v] of variants.entries()) {
    const label = variants.length > 1 || values.variant.length ? `variant ${vi + 1} (${v.text}): ` : "";
    const dir = variants.length > 1 ? join(out, `variant-${vi + 1}`) : out;
    mkdirSync(dir, { recursive: true });
    // The logs the variant is measured on (variantReach: a kit-only patch's teams, a reading's readers, --only-decided,
    // --logs-moved-by), the plain run measured first where it needs it (variantNeedsPlain).
    const reachRun: ReachRun = { order, assume, plain: values.plain, plainFrom: values["plain-from"] !== undefined, onlyDecided: values["only-decided"].flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean), movedLogs: values["moved-logs"], kitWhich, variantsNamed: values.variant.length > 0, isHoldout, fixtureText: (k) => readFileSync(join(tree, "fixtures", k), "utf8"), patchText: (f) => readFileSync(f, "utf8") };
    if (variantNeedsPlain(v, reachRun)) await plainOnce();
    const plainSlotNow = `${tree}#plain`;
    const reached = variantReach(v, reachRun, plainGot ? { read: field(plainSlotNow, "read"), decisions: field(plainSlotNow, "decisions"), details: field(plainSlotNow, "details"), extras: field(plainSlotNow, "extras") } : undefined);
    for (const l of reached.lines) say(`measure: ${label}${l}`);
    const which = reached.which;
    const slot = `${tree}#${vi}`;
    const vtree = variantTree(v.sets, vi, v.patch);
    const measured = await measureTree(vtree, label, which, v.readings, slot, totalsGot.get(vi));
    if (reached.takesPlain && plainGot) {
      const plainSlot = `${tree}#plain`;
      for (const k of order) {
        if (which.includes(k) || !plainGot.has(k)) continue;
        measured.set(k, plainGot.get(k) as Entry);
        // Its --hits rows, when asked for, from the variant's own tree (the same replay: it can't differ there).
        slotSource.get(slot)?.measured.add(k);
        takeAnswers(plainSlot, slot, k);
      }
    }
    if (before === undefined) {
      baseGot = baseTree ? await measureTree(baseTree, `base ${values.base}: `) : undefined;
      before = baseGot ? overlay(reference, baseGot) : reference;
    }
    // A kit-only change's logs without the kit: the base's entries and records (kitBaseReach; the same replay).
    if (kitWhich && baseGot && baseTree && !values.variant.length) {
      for (const k of order) {
        if (kitWhich.includes(k) || !baseGot.has(k)) continue;
        measured.set(k, baseGot.get(k) as Entry);
        slotSource.get(slot)?.measured.add(k);
        takeAnswers(baseTree, slot, k);
      }
    }
    if (values.variant.length && values.plain && !plain) plain = overlay(before, await plainOnce(), split);
    const after = overlay(before, measured, split);
    if (readByMode && plain) {
      const p = plain;
      ownMoves.push({ text: v.text, moved: keys.filter((k) => !isHoldout(k)).flatMap((k) => {
        const [a, b] = [entryOf(p, k), entryOf(after, k)];
        return a !== undefined && b !== undefined && direction(a, b) !== "same" ? [`${idOf(k).replace(/^zmdlogs-/, "").slice(0, 4)} ${direction(a, b)}`] : [];
      }) });
    }
    whole ??= after;
    // The mixed logs' per-hit fit on both sides (the reference's code measured for them alone when it wasn't already).
    const mixed = keys.filter((k) => {
      const [a, b] = [entryOf(before as Snapshots, k), entryOf(after, k)];
      return a !== undefined && b !== undefined && direction(a, b) === "mixed";
    });
    // --hits: the development logs whose entry moved, hit by hit.
    const moved = values.hits ? keys.filter((k) => !isHoldout(k) && JSON.stringify(entryOf(before as Snapshots, k)) !== JSON.stringify(entryOf(after, k))) : [];
    if ((mixed.length || moved.length) && !baseTree) {
      if (!refTree) {
        const writer = snapshotWriter(against);
        if (writer.commit !== git(["rev-parse", `${against}^{commit}`])) {
          say(`measure: the snapshots at ${against} were written at ${short(writer.commit)}, and ${writer.changed} code file(s) changed since: the per-hit reference runs ${short(writer.commit)}'s code (--base <ref> for another)`);
          refLabel = short(writer.commit);
        }
        refTree = resolve(ROOT, "scratch/at", short(writer.commit));
        atCommit(writer.commit, refTree);
      }
      const done = field(refTree, "perHit") ?? new Map();
      const which = [...new Set([...mixed, ...moved])].filter((k) => !done.has(k));
      if (which.length) {
        say(`measure: ${which.length} log(s) mixed${values.hits ? " or moved (--hits)" : ""}: their per-hit fit at ${refLabel}'s code`);
        await measureTree(refTree, `reference ${refLabel}: `, which);
      }
    }
    // The moved hold-outs' decisions at the reference (round 18): --base's, the plain tree's for a variant, else the
    // snapshots' writer's code measured for them alone (refTree, as the mixed logs').
    // A variant's against the plain tree (the same code without it), as its own effect; else against the reference.
    const decisionRef = plain ? `${tree}#plain` : baseTree ? baseTree : undefined;
    const fromSnap = plain ?? (before as Snapshots);
    const holdMoved = keys.filter((k) => {
      if (!isHoldout(k)) return false;
      const [a, b] = [entryOf(fromSnap, k), entryOf(after, k)];
      return a !== undefined && b !== undefined && direction(a, b) !== "same";
    });
    if (holdMoved.length && !decisionRef) {
      if (!refTree) {
        const writer = snapshotWriter(against);
        refTree = resolve(ROOT, "scratch/at", short(writer.commit));
        refLabel = short(writer.commit);
        atCommit(writer.commit, refTree);
      }
      const done = field(refTree, "decisions") ?? new Map();
      const which = holdMoved.filter((k) => !done.has(k));
      if (which.length) {
        say(`measure: ${which.length} hold-out(s) moved: their replay decisions at ${refLabel}'s code`);
        await measureTree(refTree, `reference ${refLabel}: `, which);
      }
    }
    const decisionRefMap = field(decisionRef ?? refTree ?? "", "decisions") ?? new Map<string, DecisionCounts>();
    const holdDecisionLines = decisionLines(holdMoved.map((k) => ({ direction: direction(entryOf(fromSnap, k) as Entry, entryOf(after, k) as Entry), before: decisionRefMap.get(k), after: field(`${tree}#${vi}`, "decisions")?.get(k) })), plain ? "against the plain tree" : baseTree ? `against base ${values.base}` : `against ${refLabel}'s code`);
    // The rolls the log doesn't decide (round 26, the Purrchena report point 1): re-dealt ones on the moved logs.
    const rollRef = field(decisionRef ?? refTree ?? "", "rolls") ?? new Map<string, Rolls>();
    const rollNow = field(`${tree}#${vi}`, "rolls") ?? new Map<string, Rolls>();
    const movedNow = (k: string) => {
      const [a, b] = [entryOf(fromSnap, k), entryOf(after, k)];
      return a !== undefined && b !== undefined && direction(a, b) !== "same";
    };
    const rollSides = (k: string) => ({ key: k, ref: rollRef.get(k), now: rollNow.get(k) });
    // The after side's name in the sections' "before → after" headings (round 60, the round-59-combo-windows report
    // point 8: in a variant section "measured" read as the plain tree; it is the variant).
    const afterLabel = v.text ? `variant ${vi + 1} (${v.text})` : "measured";
    const rerolled = rerolledLines(keys.filter((k) => !isHoldout(k) && movedNow(k)).map(rollSides), holdMoved.map(rollSides), { beforeLabel: plain ? "the plain tree" : baseTree ? `base ${values.base}` : `${refLabel}'s code`, afterLabel });
    // Each section's sides (Sides): this variant's slot against --base's, or against the plain tree's where the
    // section compares a variant's own effect (plainOrBase).
    const baseSide = baseTree ? { slot: baseTree, label: `base ${values.base}` } : undefined;
    const plainOrBase = plain ? { slot: `${tree}#plain`, label: "the plain tree" } : baseSide;
    const sidesOf = <F extends keyof SlotAnswers>(f: F, ref: { readonly slot: string; readonly label: string } | undefined): Sides<Exclude<SlotAnswers[F], undefined>> => ({ after: field(`${tree}#${vi}`, f) ?? new Map(), split: after.split, afterLabel, ...(ref ? { before: field(ref.slot, f), beforeLabel: ref.label } : {}) });
    const mixedLines = mixedPerHit(mixed, (refTree && field(refTree, "perHit")) || new Map(), field(`${tree}#${vi}`, "perHit") ?? new Map());
    // The hidden holds a variant (against the plain tree) or the tree (against --base) moved: every clock of a fight
    // is coupled through them, so a rule on one clock moves others' hits (round 29, the own-buff holds report point 1).
    const holdsRef = plain ? field(`${tree}#plain`, "holdsSig") : baseTree ? field(baseTree, "holdsSig") : undefined;
    const holdsMoved = holdsRef ? holdsMovedLines(keys, holdsRef, field(`${tree}#${vi}`, "holdsSig") ?? new Map(), plain ? `variant ${vi + 1} against the plain tree` : `against base ${values.base}`, (k) => isHoldout(k)) : [];
    // The second pass (hitsPass): the moved logs' rows on both sides, and on the plain tree's for a variant's own.
    const ownMoved = values.hits && plain ? keys.filter((k) => !isHoldout(k) && JSON.stringify(entryOf(plain as Snapshots, k)) !== JSON.stringify(entryOf(after, k))) : [];
    if (values.hits) {
      await hitsPass(refTree, moved);
      await hitsPass(`${tree}#${vi}`, [...moved, ...ownMoved]);
      if (plain) await hitsPass(`${tree}#plain`, ownMoved);
    }
    const hitLines = values.hits ? hitChanges(moved, (refTree && field(refTree, "hits")) || new Map(), field(`${tree}#${vi}`, "hits") ?? new Map()) : undefined;
    const holdLines = values.hits ? holdChanges(moved, (refTree && field(refTree, "holds")) || new Map(), field(`${tree}#${vi}`, "holds") ?? new Map()) : undefined;
    const partLines = values.hits ? partChanges(moved, (refTree && field(refTree, "parts")) || new Map(), field(`${tree}#${vi}`, "parts") ?? new Map()) : undefined;
    // A variant's own hits (round 13, holds-and-placement report point 3: which hits a reading moved took two `zmdlogs
    // hits` runs and a diff per log): against the plain tree, the same code without the variant, measured beside it.
    const ownLines = values.hits && plain ? hitChanges(ownMoved, field(`${tree}#plain`, "hits") ?? new Map(), field(`${tree}#${vi}`, "hits") ?? new Map()) : undefined;
    // --explain-worse (round 36, the round-38-slow-downs report point 1): per worse or mixed development log, why.
    const worseLogs = values["explain-worse"] ? moved.filter((k) => ["worse", "mixed"].includes(direction(entryOf(before as Snapshots, k) as Entry, entryOf(after, k) as Entry))) : [];
    const worseLines = values["explain-worse"] ? explainWorse(worseLogs.map((k) => ({ key: k, direction: direction(entryOf(before as Snapshots, k) as Entry, entryOf(after, k) as Entry) })), (refTree && field(refTree, "hits")) || new Map(), field(`${tree}#${vi}`, "hits") ?? new Map(), (refTree && field(refTree, "parts")) || new Map(), field(`${tree}#${vi}`, "parts") ?? new Map()) : [];
    if (hitLines?.full.length || holdLines?.full.length || ownLines?.full.length || partLines?.full.length) writeFileSync(join(dir, "hits.txt"), [...(hitLines?.full ?? []), ...(holdLines?.full.length ? ["", "Hidden holds:", ...holdLines.full] : []), ...(partLines?.full.length ? ["", "Counted landings whose totals damage moved:", ...partLines.full] : []), ...(ownLines?.full.length ? ["", "Against the plain tree (the variant's own effect):", ...ownLines.full] : [])].join("\n") + "\n");

    writeFileSync(join(dir, VERIFIED), formatSnapshot(after.verified as Entries, true));
    const files = splitPending(after.pending);
    writeFileSync(join(dir, PENDING), formatSnapshot(files.pending, true));
    writeFileSync(join(dir, HOLDOUT), formatSnapshot(files.holdout, true));
    const biasNames = await operatorNames();
    writeFileSync(join(dir, "accuracy.md"), render(after, biasNames, await stageLabels(after)));
    const lines = [
      ...(vi === 0 ? [...dataLines, ...referenceLine] : []),
      // A code error caught per cast reads as lost landings (round 21): said before the numbers it makes.
      ...((n) => (n ? [`The replay threw a code error, caught per cast, so these numbers are no measurement: ${n}`] : []))(threwNote(field(`${tree}#${vi}`, "threw") ?? new Map(), keys.length)),
      // The tree's own change first, when variants are measured beside it (round 20: it was measured, not printed).
      ...(vi === 0 && plain ? [`The plain tree (${what}, no variant) against the reference:`, ...(plainNote ? [`  ${plainNote}`] : []), ...compare(before, plain).map((l) => `  ${l}`), ""] : []),
      // With the plain tree beside it, this section is the tree's change and the variant's together against the
      // reference, said in its heading and indented (round 24, the overlap-clock report point 1: a variant that undid
      // the tree's change printed an unindented "No log's verdicts moved" here, read as the plain tree's verdict).
      ...(plain
        ? [`Variant ${vi + 1} (${v.text}) against the reference (${values.base ? `base ${values.base}'s code` : `the snapshots at ${against}`}): the tree's change and the variant's together (${keys.length} logs measured${keys.length < logKeys(tree).length ? "; the rest as the reference has them" : ""}):`, ...compare(before, after).map((l) => `  ${l}`), ...variantUndoNote(movedCount(before, plain), movedCount(before, after), vi + 1).map((l) => `  ${l}`)]
        : [`Accuracy of ${what}${v.text ? `, variant ${vi + 1} under ${v.text}` : ""} (${keys.length} logs measured${keys.length < logKeys(tree).length ? "; the rest as the reference has them" : ""}):`, ...compare(before, after)]),
      ...(plain ? [`Variant ${vi + 1} against the plain tree (the same code${values.assume.length ? ` under ${values.assume.join(", ")}` : ""}, no variant): the variant's own effect`, ...compare(plain, after).map((l) => `  ${l}`)] : []),
      ...mixedLines,
      ...holdsMoved,
      ...(hitLines ? [...hitLines.summary, ...(hitLines.full.length ? [`  (every changed hit: ${join(dir, "hits.txt")})`] : [])] : []),
      // Round 23 (the break-combo report point 3: the hits a change moved were looked for in four views): say where they are.
      ...(!values.hits && keys.some((k) => !isHoldout(k) && JSON.stringify(entryOf(before as Snapshots, k)) !== JSON.stringify(entryOf(after, k))) ? ["(Which hits moved, and how their landings did: measure again with --hits, or --explain-worse for one digest per worse or mixed log, or `zmdlogs hits <fixture> --against <id>=<r>` for one log and a reading.)"] : []),
      ...(holdLines?.summary ?? []),
      ...(partLines?.summary ?? []),
      ...worseLines,
      ...(ownLines ? [`Variant ${vi + 1}'s own hits, against the plain tree:`, ...ownLines.summary.map((l) => `  ${l}`)] : []),
      ...sharesLines(sidesOf("shares", baseSide)),
      ...kindLines(sidesOf("shares", baseSide), new Set(keys.filter((k) => ((e) => e !== undefined && categoryOf(e) === "stage")(entryOf(after, k))))),
      // Against the plain tree for a variant (its own leave-outs), else --base.
      ...leftOutLines(sidesOf("shares", plainOrBase)),
      ...whiffLines(sidesOf("shares", baseSide)),
      // A variant's own bias against the plain tree, else against --base; the development operators by name (round 43).
      ...biasLines(sidesOf("shares", plainOrBase), { before: (plain ?? before) as Snapshots, after, names: biasNames }),
      ...gatesLines(sidesOf("shares", plainOrBase)),
      ...shutPressLines(sidesOf("shutPresses", plainOrBase), biasNames),
      ...olderIconLines(sidesOf("olderIcons", plainOrBase), biasNames),
      // Kept answers from a worker before an extra (round 42, the backlog-after-round-40 point 2): counted, not silent.
      ...predatesLines(field(`${tree}#${vi}`, "shares") ?? new Map(), field(`${tree}#${vi}`, "extras") ?? new Map(), { leaveOuts: Object.keys(v.readings).length > 0 }),
      ...(baseTree ? offsetLines(field(`${tree}#${vi}`, "shares") ?? new Map(), after.split, field(baseTree, "shares") ?? new Map()) : []),
      ...spShortLines((plain ?? before) as Snapshots, after, keys, after.split),
      ...holdDecisionLines,
      ...rerolled,
      ...(await negativeLines(v.readings, label)),
      ...(vi === 0 ? untimedLine() : []),
      ...(values.patch !== undefined && values.set.length && vi === 0 ? [`The --set patch (for docs/tried/): ${values.patch}`] : []),
      ...(variantPatches.has(vi) ? [`Variant ${vi + 1}'s patch (${v.patch !== undefined ? "its --variant-patch" : "its --set"} diff, for docs/tried/): ${variantPatches.get(vi) as string}`] : []),
    ];
    // A complete measure of a commit's code (every log, the default readings, no variant, patch or --set): its files
    // are what snapshots:update would write, so it records the code (round 26, backlog after round 25 point 5).
    // A variant of code alone (a --variant-patch or --set entries, no reading) over every log, measured or the plain
    // tree's where it can't differ: its files are what snapshots:update would write for its tree, so it records that
    // tree's code, read from its worktree on disk (round 52, the round-49-held-back report point 1: a kept variant
    // committed as it was paid for every log again in snapshots:update). The decision: folderRecords.
    const records = folderRecords(
      { vi, logs: logKeys(tree).length, keys: keys.length, measured: measured.size, atCommit: at !== undefined, patch: values.patch !== undefined, live: !!values.live, base: !!baseTree, readings: Object.keys(v.readings).length, sets: v.sets.length, variantPatch: v.patch !== undefined, variants: variants.length, ownTree: vtree !== tree, dir: relative(ROOT, dir) },
      () => [VERIFIED, PENDING, HOLDOUT].every((f) => readFileSync(join(dir, f), "utf8") === readTracked(tree, `tests/snapshots/${f}`)),
    );
    lines.push(...records.lines);
    // The summary is written before the record, so a failure there costs the record alone (round 54, the
    // round-53-combo-windows and round-53-laevatain reports' point 2: an EISDIR in codeKey lost a variant's summary).
    writeFileSync(join(dir, "summary.txt"), lines.join("\n") + "\n");
    try {
      if (records.record === "commit") {
        const commit = git(["rev-parse", "--verify", `${at}^{commit}`]);
        const k = codeKeyAt(commit);
        writeFileSync(join(dir, MEASURED_CODE), JSON.stringify({ commit, key: k.key, paths: [...k.paths] }) + "\n");
      } else if (records.record === "variant") {
        const k = codeKey(vtree);
        writeFileSync(join(dir, MEASURED_CODE), JSON.stringify({ commit: git(["rev-parse", "--verify", `${codeRef}^{commit}`]), variant: v.text, key: k.key, paths: [...k.paths] }) + "\n");
      }
      if (records.recordLine) lines.push(records.recordLine);
    } catch (e) {
      lines.push(`${vi ? `Variant ${vi + 1}'s` : "This measure's"} code record (${MEASURED_CODE}) wasn't written, so snapshots:update --from-measure can't take this folder: ${errorText(e)}`);
    }
    writeFileSync(join(dir, "summary.txt"), lines.join("\n") + "\n");
    allLines.push(...(allLines.length ? [""] : []), ...lines);
  }
  // This run's moved logs on record, and the earlier measures' that moved the same ones (moved.json; never a hold-out's name).
  if (before && whole) {
    const queued = values.queued ?? new Date().toISOString();
    const movedKeys = keys.filter((k) => JSON.stringify(entryOf(before as Snapshots, k)) !== JSON.stringify(entryOf(whole as Snapshots, k)));
    const record: MovedRecord = { queued, code: what, moved: movedKeys.filter((k) => !isHoldout(k)), holdouts: movedKeys.filter(isHoldout) };
    writeFileSync(join(out, "moved.json"), JSON.stringify({ ...record, holdouts: record.holdouts.length }, null, 1) + "\n");
    // The hold-outs' keys stay in memory only: a count of the shared ones is printed.
    // The tests replaying the moved development logs (round 56, the round-55-typhoeus-team report point 3: a replay rule
    // that moved no verdict broke tests/replay-only.test.ts, 9c6e's, found only in premerge). Never a hold-out's key.
    const named = movedLogTestLines(record.moved);
    const lines = [...interactLines(out, record), ...named, ...(named.length && !values["with-named-tests"] ? ["(--with-named-tests runs them, with the files naming what the change changed, in the measure's own ticket)"] : [])];
    if (lines.length) {
      allLines.push("", ...lines);
      writeFileSync(join(out, "summary.txt"), allLines.join("\n") + "\n");
    }
  }
  // --unaided (round 68): the development logs' unaided runs at the code and the base, kept for `zmdlogs unaided
  // --kept-from`; round 70 (the round-69-census report point 1, the round-69-team-chains report point 1): each
  // variant's too, against the plain tree, and each --split part's, each compared by fight and operator.
  const devKeys = keys.filter((k) => !isHoldout(k));
  const unaidedOn = async (t: string, label: string, readings: Readonly<Record<string, string>>, which: readonly string[] = devKeys) => {
    const runs = new Map<string, UnaidedSummed>();
    const start = performance.now();
    await pool(t, which.map((key) => ({ ...unaidedJob(key), ...(t !== tree && !existsSync(join(t, "fixtures", key)) ? { fixtures: join(tree, "fixtures") } : {}) })), workers, (a) => {
      if ("error" in a) throw new Error(`unaided run of ${a.key} (${label}): ${a.error}`);
      if ("unaided" in a) runs.set(a.key, a.unaided);
    }, readings, cacheOf(t, readings));
    say(`measure: unaided runs of ${runs.size} development log(s), ${label}, in ${((performance.now() - start) / 1000).toFixed(0)} s`);
    return runs;
  };
  const unaidedSides: UnaidedSide[] = [];
  if (values.unaided) {
    const codeLabel = `${values.variant.length ? "the plain tree" : "the code"}${at !== undefined ? ` (${short(at)})` : ""}`;
    const baseLabel = values.base ? `base ${values.base}` : undefined;
    const codeRuns = await unaidedOn(tree, codeLabel, assume);
    unaidedSides.push({ label: codeLabel, runs: codeRuns, ref: at !== undefined && values.patch === undefined && !values.set.length ? short(at) : undefined, ...(baseLabel && baseTree ? { against: baseLabel } : {}) });
    if (baseTree && baseLabel) unaidedSides.push({ label: baseLabel, runs: await unaidedOn(baseTree, baseLabel, {}), ref: short(values.base as string) });
    // Each variant on its own tree and readings (a kit-only patch on the fights whose team has one of its kits, the
    // rest the plain tree's runs: a kit acts only in its team's fights), against the plain tree.
    for (const [vi, v] of variants.entries()) {
      if (!v.text) continue;
      const label = `variant ${vi + 1} (${v.text})`;
      const kits = v.patch !== undefined && !v.sets.length && JSON.stringify(v.readings) === JSON.stringify(assume) ? kitReach(readFileSync(v.patch, "utf8")) : null;
      const which = kits ? kitReachKeys(devKeys, kits, isHoldout, (k) => readFileSync(join(tree, "fixtures", k), "utf8")) : devKeys;
      const runs = await unaidedOn(variantTree(v.sets, vi, v.patch), label, v.readings, which);
      for (const k of devKeys) if (!runs.has(k) && codeRuns.has(k)) runs.set(k, codeRuns.get(k) as UnaidedSummed);
      unaidedSides.push({ label, runs, against: codeLabel });
    }
  }
  if (values.split !== undefined && baseTree && before && whole) {
    const [codeSide, baseSide] = unaidedSides;
    const lines = await splitParts(values.split as "files" | "commits" | "hunks", { base: values.base as string, baseTree, code: values.at ?? snapshot ?? snapshotCommit(ROOT).commit, groups: values.group, ...(values.only !== undefined ? { only: values.only } : {}), keys: order, before, whole, split, measure: async (t, label, which) => {
      const got = await measureTree(t, label, which, assume, `${t}#split`);
      // A part whose replay threw (a name only another hunk declares) is no measurement: "not measured alone" (round 21).
      const note = threwNote(field(`${t}#split`, "threw") ?? new Map(), which.length);
      if (note) throw new Error(note);
      return got;
    }, ...(codeSide && baseSide ? { unaided: { before: baseSide.runs, whole: codeSide.runs, run: (t: string, label: string, which: readonly string[]) => unaidedOn(t, label.replace(/: $/, ""), assume, which) } } : {}) });
    writeFileSync(join(out, "summary.txt"), [...allLines, "", ...lines].join("\n") + "\n");
    allLines.push("", ...lines);
  }
  if (readByMode) allLines.push("", ...readVariantLines(ownMoves, keys.filter((k) => !isHoldout(k)).map((k) => idOf(k).replace(/^zmdlogs-/, "").slice(0, 4))));
  if (unaidedSides.length) {
    allLines.push("", ...unaidedMeasureLines(unaidedSides, await operatorNames()));
    writeFileSync(join(out, "summary.txt"), allLines.join("\n") + "\n");
  }
  // A run of several sections (a variant's, a split's) ends with their index (round 52, the round-51-holds report point 3).
  const index = summaryIndex(allLines, relative(ROOT, join(out, "summary.txt")));
  if (index.length) allLines.push("", ...index);
  if (variants.length > 1 || readByMode || index.length) writeFileSync(join(out, "summary.txt"), allLines.join("\n") + "\n");
  say("");
  for (const l of allLines) say(l);
  return 0;
}

/** What unaidedMeasureLines reads of a fight's unaided run (UnaidedRun's totals). */
export type UnaidedSummed = UnaidedCompared;

/** One side of measure --unaided's lines: its label, runs, the commit whose kept runs they are, and the side it is compared against. */
export interface UnaidedSide {
  readonly label: string;
  readonly runs: ReadonlyMap<string, UnaidedSummed>;
  readonly ref?: string | undefined;
  /** The label of the side this one is compared against (packages/logs measuredrecords.ts compareUnaided): the base, the plain tree. */
  readonly against?: string;
}

/**
 * measure --unaided's lines (round 68, the round-67-teammates report point 3): per side the fights against one target
 * (zmdlogs unaided's own summary: the fight's total simulated ÷ logged − 1, mean and mean |·|) and the command that
 * reads the kept runs; then each side with an `against` compared with that side by fight and operator
 * (unaidedComparisonLines: round 70, the round-69-census report point 1 and the round-68-unaided report point 5: the
 * moved fights, the operators whose mean moved, the combos held or dropped). Development logs only (the runs of
 * hold-outs are never made). `names`: operator id → name.
 */
export function unaidedMeasureLines(sides: readonly UnaidedSide[], names: ReadonlyMap<string, string> = new Map()): string[] {
  const pct = (r: UnaidedSummed) => (r.logged.total > 0 ? 100 * (r.simulated.total / r.logged.total - 1) : null);
  const words = (p: number) => `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`;
  const errs = (runs: ReadonlyMap<string, UnaidedSummed>) => [...runs.values()].filter((r) => !r.several).map(pct).filter((e): e is number => e !== null);
  const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const out = ["Unaided simulation (zmdlogs unaided's defaults: --holds pauses, short ultimates topped up; development logs only):"];
  for (const s of sides) {
    const e = errs(s.runs);
    const several = [...s.runs.values()].filter((r) => r.several).length;
    out.push(`  ${s.label}: ${e.length} fights against one target${several ? ` (${several} several-targets left out)` : ""}, the fight's total simulated ÷ logged − 1: mean ${words(mean(e))}, mean |·| ${mean(e.map(Math.abs)).toFixed(1)}%${s.ref ? `; \`zmdlogs unaided --all --kept-from ${s.ref}\` reads these runs, nothing replayed` : ""}`);
  }
  for (const s of sides) {
    const other = s.against === undefined ? undefined : sides.find((x) => x.label === s.against);
    if (other) out.push(...unaidedComparisonLines(compareUnaided(other.runs, s.runs), { beforeLabel: other.label, afterLabel: s.label, id: shortFight, name: (op) => names.get(op) ?? op }));
  }
  return out;
}

/** A scoreboard group's line in a summary (accuracy.ts GROUP_LABEL's words): its group's short name, or undefined. */
const GROUP_LINE = /^\s*(Verified|Development|Hold-out|Earlier pending|Several targets)\b[^:]*(?::|$)/;

/** A summary's heading with any parenthesis naming a folder (`(fixtures/…)`) left out, cut to `max` characters. */
const indexHeading = (l: string, max = 110) => {
  const t = l.trim().replace(/\s*\([^()]*fixtures\/[^()]*\)/g, "").replace(/:$/, "");
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/**
 * The index of a summary of several sections (round 52, the round-51-holds report point 3: an 830-line variant run was
 * read by grepping its headings, and a grep for the hold-out group's heading was refused for the folder it names):
 * each section's heading (a line at the margin ending with ":" or naming the variant's own effect) and its line in the
 * summary file (`file`, counted from 1), with its groups' lines inline by their short names, never a folder. Empty for
 * a summary of fewer than two sections (a plain run reads in one pass).
 */
export function summaryIndex(lines: readonly string[], file: string): string[] {
  const sections: { line: number; text: string; groups: string[] }[] = [];
  lines.forEach((l, i) => {
    const group = GROUP_LINE.exec(l);
    if (/^\S/.test(l) && (/:$/.test(l) || /: the variant's own effect$/.test(l) || /^Part \d+: /.test(l)) && !group) sections.push({ line: i + 1, text: indexHeading(l), groups: [] });
    else if (group && sections.length && !/: (?:kit|stage) fights:/.test(l)) (sections.at(-1) as { groups: string[] }).groups.push(`${group[1]} ${i + 1}`);
  });
  const big = sections.filter((s) => /^(?:The plain tree|Variant \d+|Accuracy of|Part \d+)/.test(s.text)).length;
  if (big < 2) return [];
  return [`Index of ${file} (each section's line; grep a heading by its first words, never a folder: the bash guard refuses the hold-out folder's name):`, ...sections.map((s) => `  line ${s.line}: ${s.text}${s.groups.length ? ` (groups: ${s.groups.join(", ")})` : ""}`)];
}

/**
 * One summary section's two sides (round 62, the round-60-measure-records report point 3: each printer took them as
 * a growing list of optional positional parameters, one more per round): the measured slot's per-log answers, the
 * reference's when there is one (--base, or the plain tree for a variant), their names in the "before → after"
 * headings, and the run's split. measure's report loop builds one per section (sidesOf); a new label is one field.
 */
export interface Sides<T> {
  readonly after: ReadonlyMap<string, T>;
  readonly split: Split;
  readonly before?: ReadonlyMap<string, T> | undefined;
  /** The reference's name ("base x", "the plain tree"). */
  readonly beforeLabel?: string | undefined;
  /** The measured side's name: "measured" when absent, the variant's in a variant section. */
  readonly afterLabel?: string | undefined;
}

/**
 * The measured fights' totals by where the error lives (TotalsShares: matched scale, replay-only and log-only landings,
 * as % of each fight's logged total), averaged per scoreboard group: the hold-outs' only view of it (never per log).
 * With `before` (a --base measurement) each mean as before → after. `zmdlogs totals --all` gives the development rows.
 */
export function sharesLines(s: Sides<Shares>): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (!after.size) return [];
  const agg = (m: ReadonlyMap<string, Shares>, g: string) => {
    const xs = [...m].filter(([k]) => groupOf(k, split) === g).map(([, x]) => x);
    const mean = (f: (x: Shares) => number) => (xs.length ? xs.reduce((a, x) => a + f(x), 0) / xs.length : 0);
    return { n: xs.length, error: mean((x) => Math.abs(x.error)), matched: mean((x) => Math.abs(x.matched)), replayOnly: mean((x) => x.replayOnly), logOnly: mean((x) => -x.logOnly), oneSided: xs.filter((x) => x.replayOnly - x.logOnly > Math.abs(x.matched)).length };
  };
  const out = [`Totals by where the error lives (mean shares of each fight's logged total: |error|, |matched|, replay-only, log-only; one-sided: replay-only + log-only over |matched|; zmdlogs totals --all for the development rows)${before ? `, ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}:`];
  for (const g of GROUPS) {
    const a = agg(after, g);
    if (!a.n) continue;
    const b = before ? agg(before, g) : undefined;
    const f = (k: "error" | "matched" | "replayOnly" | "logOnly") => `${b && b.n ? `${b[k].toFixed(1)} → ` : ""}${a[k].toFixed(1)}%`;
    out.push(`  ${g}: ${a.n} fight(s), |error| ${f("error")}, |matched| ${f("matched")}, replay-only ${f("replayOnly")}, log-only ${f("logOnly")}, one-sided ${b && b.n ? `${b.oneSided} → ` : ""}${a.oneSided}`);
  }
  return out;
}


/**
 * The jobs --with-smoke, --with-named-tests and --with-team-ab run after a locked measure's replays: at its --at or
 * --snapshot code. `out` is the run's folder (its moved.json: --with-named-tests' logs), `failedOut` where smoke writes
 * its failing files (namedTestsSuffix reads it).
 */
export function extraJobsOf(argv: readonly string[], out?: string, failedOut?: string): { readonly name: string; readonly argv: readonly string[] }[] {
  const { values } = measureOptions(argv);
  const code = values.at ?? values.snapshot;
  const named = values["with-named-tests"] && out !== undefined;
  const jobs: { name: string; argv: readonly string[] }[] = extraCommands({ smoke: values["with-smoke"] || named, teamAb: values["with-team-ab"], code }, dirname(fileURLToPath(import.meta.url))).map((j) =>
    // --with-named-tests (round 62): smoke's named files are this run's moved logs' (--moved-from), alone unless --with-smoke.
    j.name === "smoke" && named ? { ...j, argv: [...j.argv, values["with-smoke"] ? "--named" : "--only-named", "--moved-from", out, ...(failedOut !== undefined ? ["--failed-out", failedOut] : [])] } : j,
  );
  // --with-team-ab-variant (round 54, the round-53-combo-windows report point 6: a reading's team cost took a ticket of
  // its own, an hour's wait behind the measure's): team-ab --variant at the measured code, in this ticket.
  const variants = values["with-team-ab-variant"];
  if (variants.length) jobs.push({ name: "team-ab", argv: [process.execPath, join(dirname(fileURLToPath(import.meta.url)), "team-ab.ts"), ...variants.flatMap((v) => ["--variant", v]), ...(code !== undefined ? ["--now", code] : [])] });
  // --with-identity, --with-rule-runs (round 58, the round-57-speed report point 1): a speed change's proof in this ticket.
  const scripts = dirname(fileURLToPath(import.meta.url));
  const identity = values["with-identity"];
  if (identity !== undefined) jobs.push({ name: "identity", argv: [process.execPath, join(scripts, "identity.ts"), "--base", identity, ...(code !== undefined ? ["--tree", code] : [])] });
  const ruleRuns = values["with-rule-runs"];
  if (ruleRuns !== undefined) jobs.push({ name: "rule-runs", argv: [process.execPath, join(scripts, "with-lock.ts"), "--name", "rule-runs", ...(code !== undefined ? ["--at", code] : []), process.execPath, "scripts/probes/planning/rule-runs.ts", "--base", ruleRuns, "--all", "--zero", "--quiet"] });
  return jobs;
}

/** The minutes a --with-* job never recorded in the lock's history counts in a measure ticket's estimate (measureTicket). */
export const WITH_JOB_UNKNOWN_MIN = 10;

/**
 * The lock ticket a queued measure takes (round 68, the round-66-log-views report point 1: a measure with
 * `--with-smoke --with-team-ab --with-identity --with-rule-runs` queued as a short job with measure's own ~8 min, held
 * the side lane 18 min, and an exclusive bench waited for it unannounced): a plain measure a short job (the side lane) by
 * its label's recorded runs; one whose --with-* jobs run in its ticket (extraJobsOf) a long job in the main lane, its
 * label naming them (its own history key), and, until that key has runs, its estimate measure's recorded median plus
 * each job's (lockqueue.ts commandMs, WITH_JOB_UNKNOWN_MIN for one never recorded), with the line saying so.
 */
export function measureTicket(argv: readonly string[], history: readonly Past[], work?: KeptWork | null): { readonly kind: "short" | "job"; readonly label: string; readonly expected?: number; readonly lines: readonly string[] } {
  const label = measureLabel(argv);
  const extra = extraJobsOf(argv, "<out>");
  if (!extra.length) {
    // Round 70 (the round-68-unaided report point 5: a 5 min unaided job waited 30 min behind measures' 8 min median):
    // an --unaided run whose other answers are kept (the lead's round start keeps the base's) is the unaided runs
    // alone, its estimate their work over the workers until its label ("unaided") has recorded runs: a quick short
    // job (lockqueue.ts QUICK_MS) goes ahead of longer short ones.
    if (work && work.unaidedLeft > 0 && work.left - work.unaidedLeft <= 0 && recordedMs(history, `short:${label}`) === undefined) {
      const expected = Math.round(((work.unaidedLeft / Math.max(1, work.workers)) + 30) * 1000);
      return { kind: "short", label, expected, lines: [`measure: only the unaided runs are left (${work.found} of ${work.jobs} answers kept): a short job expected ~${Math.max(1, Math.round(expected / 60_000))} min (their work, UNAIDED_COST_FACTOR × the logs' check costs, over ${work.workers} worker(s)) until "${label}" has recorded runs`] };
    }
    return { kind: "short", label, lines: [] };
  }
  const own = recordedMs(history, `short:${label}`) ?? 8 * 60_000;
  const parts = extra.map((j) => ({ name: j.name, ms: commandMs(history, j.argv.join(" "))?.ms }));
  const expected = own + parts.reduce((s, p) => s + (p.ms ?? WITH_JOB_UNKNOWN_MIN * 60_000), 0);
  const min = (ms: number) => `~${Math.max(1, Math.round(ms / 60_000))} min`;
  const names = [...new Set(extra.map((j) => j.name))];
  return {
    kind: "job",
    label: `${label} with ${names.join(",")}`,
    expected,
    lines: [`measure: ${names.map((n) => `--with-${n}`).join(", ")} run in this measure's ticket: it queues as a long job (the main lane, not the side lane's short jobs), expected ${min(expected)} until its label has recorded runs (measure ${min(own)}${parts.map((p) => ` + ${p.name} ${p.ms !== undefined ? min(p.ms) : `${min(WITH_JOB_UNKNOWN_MIN * 60_000)} (never recorded)`}`).join("")})`],
  };
}

/**
 * The changed files that make a measure play the examples before it queues (round 70, the round-69-cast-locks report
 * point 1): the engine's timing rules, packages/engine/src/timeline/ and assumptions.ts (a default reading), as
 * CLAUDE.md's "after a change to the engine's timing rules: npm run smoke" names them.
 */
export function smokeFirstFiles(changed: readonly string[]): string[] {
  return changed.filter((f) => f.startsWith("packages/engine/src/timeline/") || f === "packages/engine/src/assumptions.ts");
}

/** At most how many logs a measure may name with --logs and run outside the test lock (smallMeasure). */
export const SMALL_MEASURE_LOGS = 3;

/**
 * Why a measure runs outside the test lock, or null: `--logs` naming at most SMALL_MEASURE_LOGS logs (never a
 * hold-out: --logs refuses one), without --with, --split or --several-targets (which select or measure more): a few
 * seconds of CPU per run, base and variants included, beside whatever holds the lock.
 */
export function smallMeasure(argv: readonly string[]): string | null {
  const named = argv.flatMap((a, i) => (a === "--logs" || a === "--variants-read-by" ? (argv[i + 1] ?? "").split(",") : a.startsWith("--logs=") ? a.slice("--logs=".length).split(",") : a.startsWith("--variants-read-by=") ? a.slice("--variants-read-by=".length).split(",") : [])).filter(Boolean);
  if (!named.length || named.length > SMALL_MEASURE_LOGS) return null;
  if (argv.some((a) => a === "--with" || a.startsWith("--with=") || a === "--split" || a.startsWith("--split=") || a === "--several-targets")) return null;
  // --with-smoke / --with-team-ab: one ticket for the three (round 50), never outside the lock.
  if (argv.some((a) => a === "--with-smoke" || a === "--with-named-tests" || /^--with-(team-ab|team-ab-variant|identity|rule-runs)(=|$)/.test(a))) return null;
  return `${named.length} log(s) named with --logs (at most ${SMALL_MEASURE_LOGS}: SMALL_MEASURE_LOGS), seconds of CPU`;
}

/**
 * The words measure's EFSIM-DONE line ends with after --with-named-tests (round 62): the failing test files smoke wrote
 * to `failedOut` (a JSON list), "" when none failed or smoke wrote nothing.
 */
export function namedTestsSuffix(failedOut: string): string {
  let failing: readonly string[];
  try {
    failing = JSON.parse(readFileSync(failedOut, "utf8")) as string[];
  } catch {
    return "";
  }
  return failing.length ? ` (named tests failed: ${failing.join(", ")})` : "";
}

/**
 * The kits a diff edits, when it edits nothing but kit files (packages/data/kits/operators/<id>.json,
 * packages/data/kits/equipment/<id>.json: an operator, a weapon, a gear set), else null: measure's kit-variant scope
 * (round 25). A kit only acts in a fight whose team has it (an operator in the team, a weapon or a gear set worn).
 */
export function kitReach(diff: string): string[] | null {
  const files = new Set<string>();
  for (const m of diff.matchAll(/^(?:---|\+\+\+) (?:[ab]\/)?(\S+)/gm)) if (m[1] !== "/dev/null") files.add(m[1] as string);
  if (!files.size) return null;
  const kits: string[] = [];
  for (const f of files) {
    const k = /^packages\/data\/kits\/(?:operators|equipment)\/([a-z0-9_]+)\.json$/.exec(f);
    if (!k) return null;
    kits.push(k[1] as string);
  }
  return [...new Set(kits)].sort();
}

/**
 * The kits a change edits when its code files are kit files only (kitReach's rule over file names), else null:
 * NOT_CODE files (docs, tests) and scripts/ (the worker is this checkout's on both sides) aren't code here.
 */
export function kitReachOfFiles(files: readonly string[]): string[] | null {
  const code = files.filter((f) => f && !NOT_CODE(f) && !f.startsWith("scripts/"));
  if (!code.length) return null;
  const kits: string[] = [];
  for (const f of code) {
    const k = /^packages\/data\/kits\/(?:operators|equipment)\/([a-z0-9_]+)\.json$/.exec(f);
    if (!k) return null;
    kits.push(k[1] as string);
  }
  return [...new Set(kits)].sort();
}

/**
 * Whether a run is a plain --base run a kit-only change's reach may narrow (round 46): the readings the base is
 * measured under (none), one tree, no variant or patch of its own, and code that is a commit.
 */
export function kitBaseEligible(values: { readonly "kit-reach": boolean; readonly variant: readonly string[]; readonly "variants-read-by": readonly string[]; readonly patch?: string | undefined; readonly set: readonly string[]; readonly split?: string | undefined; readonly changed?: string | undefined; readonly live: boolean }, assume: Readonly<Record<string, string>>): boolean {
  return values["kit-reach"] && !values.variant.length && !values["variants-read-by"].length && values.patch === undefined && !values.set.length && values.split === undefined && values.changed === undefined && !values.live && !Object.keys(assume).length;
}

/** The kits the change from `base` to `code` edits when it edits nothing but kit files (git diff --name-only), else null. */
export function kitBaseReach(base: string, code: string): string[] | null {
  const out = spawnSync("git", ["diff", "--name-only", base, code], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  return out.status === 0 ? kitReachOfFiles(out.stdout.split("\n")) : null;
}

/**
 * The line a kit-only change's plain --base run says: the development logs' counts, and every hold-out measured at
 * the code whatever its team (no hold-out's team is read for a reach: kitReachKeys), a count.
 */
export function kitReachLine(kits: readonly string[], base: string, dev: number, reached: number, held: number): string {
  return `the change from ${base} edits only the kits ${kits.join(", ")}: the code measured on the ${reached} of ${dev} development log(s) whose team has one and on every hold-out (${held}, counted only), the other ${dev - reached} the base's entries (they can't move; --no-kit-reach measures every log)`;
}

/**
 * The logs a kit-only change's code side measures (kitBaseReach): a development log whose team has one of the kits
 * (teamReaches), and every hold-out, whose team no reach reads (the run says nothing per hold-out team).
 */
export function kitReachKeys(keys: readonly string[], kits: readonly string[], holdout: (key: string) => boolean, text: (key: string) => string): string[] {
  return keys.filter((k) => holdout(k) || teamReaches(text(k), kits));
}

/**
 * The queue-time estimate of a run's own work (round 46, the round-45-bias report point 1: a 40-minute measure said
 * "about a minute"): the plain entries the answer cache lacks at the code and the base (a kit-only change's code side
 * only its reached logs), their CPU seconds on one worker (tests/slow/pending-costs.json, else a log's hits ÷ 20) over
 * the workers, slowed by the load beside them (the 1-minute load average plus the workers over the cpus, at least 1).
 * Counts and minutes only.
 */
export function costLine(jobs: { readonly code: number; readonly base: number | null }, cpuSeconds: number, workers: number, load: number, cores: number, extra: readonly string[] = []): string {
  const slow = Math.max(1, (load + workers) / Math.max(1, cores));
  const minutes = (cpuSeconds / Math.max(1, workers)) * slow / 60;
  const n = jobs.code + (jobs.base ?? 0);
  const where = `${jobs.code} at the code${jobs.base !== null ? `, ${jobs.base} at the base` : ""}`;
  return `measure: this run replays ${n} log(s) the answer cache lacks (${where})${n ? `: ~${minutes < 1 ? "<1" : Math.round(minutes)} min of work on ${workers} worker(s) at the load now (${load.toFixed(1)} on ${cores} cpus, ×${slow.toFixed(1)})` : ""}${extra.length ? `; ${extra.join("; ")}` : ""}`;
}

/**
 * Whether a fixture's team has one of the kits (kitReach): an operator id, a weapon id, or a gear set (a gear piece's
 * id names its set: item_equip_t4_suit_criti01_body_06 is suit_criti01), as a whole word of the team's JSON.
 */
export function teamReaches(fixtureText: string, kits: readonly string[]): boolean {
  const team = JSON.stringify((JSON.parse(fixtureText) as { team?: unknown }).team ?? []);
  return kits.some((k) => new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`).test(team));
}

/**
 * When the working tree's code moved on while a measure queued (the code files differing from its snapshot, hold-outs
 * left out by the caller): a line saying the run measures the code as queued, and how to measure the tree instead.
 */
export function staleLines(changed: readonly string[]): string[] {
  if (!changed.length) return [];
  const shown = changed.slice(0, 5).join(", ");
  return [`the tree moved on since this run was queued: ${changed.length} code file(s) differ from the snapshot measured (${shown}${changed.length > 5 ? ", …" : ""}); this run measures the code as queued. To measure the tree as it is when the run starts, queue with --live (it keeps no snapshot)`];
}

/**
 * How a run will measure one of its variants, decided at queue time as the run decides it (round 64, the
 * backlog-after-round-62 point 2: the estimates priced a totals-routed variant as a replay of its own): `totals`, a
 * code variant whose change reaches only the totals' rules (scripts/measure-totals.ts totalsOnlyOf on the texts the
 * run's variant tree would have; one totals job per log serves every such variant); `own`, a replay of its own tree
 * (`why` says why it isn't routed); `readings`, a variant of readings alone (only the logs whose plain run read one).
 */
export interface VariantRoute {
  readonly text: string;
  readonly route: "totals" | "own" | "readings";
  readonly why: string;
}

/**
 * The run's variants' routes (VariantRoute) from its options: `show`, a file's text in the code measured (the commit,
 * else the tree), "" or a throw where it has none; `verdict`, totalsOnlyOf over the measuring checkout's sources (a test
 * passes its own). A variant this can't decide here (a file its patch can't be applied to, a --patch's file) is `own`:
 * the estimate errs high, and the run decides on its own trees.
 */
export function variantRoutes(argv: readonly string[], show: (file: string) => string, verdict: (files: readonly string[], read: (side: "plain" | "variant", file: string) => string) => ReturnType<typeof totalsOnlyOf> = (files, read) => totalsOnlyOf(files, read, () => treeSources(ROOT), workerCallerTexts())): VariantRoute[] {
  const { values } = measureOptions(argv);
  const assume = parseReadings(values.assume);
  const topSets = values.set.map(parseSet);
  const patchFiles = values.patch !== undefined && existsSync(resolve(values.patch)) ? new Set(diffSections(readFileSync(resolve(values.patch), "utf8")).keys()) : new Set<string>();
  return values.variant.map((text): VariantRoute => {
    const parts = text.split(",");
    const sets = parts.filter(isSetEntry).map(parseSet);
    const patch = parts.find(isPatchEntry)?.slice("patch:".length);
    const readings = parseReadings(parts.filter((x) => !isSetEntry(x) && !isPatchEntry(x)));
    const queueVerdict = (): VariantRoute => {
      try {
        const sections = patch !== undefined ? diffSections(readFileSync(resolve(patch), "utf8")) : new Map<string, string[]>();
        const files = [...new Set([...sections.keys(), ...sets.map((s) => s.file)])].sort();
        const known = files.filter((f) => patchFiles.has(f));
        if (known.length) return { text, route: "own", why: `not decided at queue time: the --patch changes ${known.join(", ")} too` };
        const base = new Map<string, string>();
        const textOf = (f: string) => {
          if (!base.has(f)) {
            let t = "";
            try {
              t = show(f);
            } catch {
              // a file the code hasn't: a new one
            }
            base.set(f, t);
          }
          return base.get(f) as string;
        };
        const own = (f: string, list: readonly SetEntry[]) => list.filter((s) => s.file === f);
        const read = (side: "plain" | "variant", f: string): string => {
          if (!f.endsWith(".ts")) return "";
          const plain = textOf(f);
          if (side === "plain") return applySets(f, plain, own(f, topSets));
          const hunks = sections.get(f);
          return applySets(f, hunks ? applyFileHunks(plain, hunks) : plain, own(f, [...topSets, ...sets]));
        };
        const v = verdict(files, read);
        return v.ok ? { text, route: "totals", why: `its change reaches only the totals' rules (${v.changed.join(", ")})` } : { text, route: "own", why: v.why };
      } catch (e) {
        return { text, route: "own", why: `not decided at queue time: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}` };
      }
    };
    return variantRoute({ text, sets, patch, readings }, { assume, totalsJob: values["totals-job"], live: values.live }, queueVerdict);
  });
}

/**
 * The routing reasons the queue-time estimate (variantRoutes) and the run both read, in this order (round 66, the
 * round-64-measure-identity-friction report point 4: the run's list was mirrored at queue time by reading it, and the
 * two could drift): a variant of neither `--set` entries nor a patch is `readings`; one whose readings differ from the
 * run's (`assume`) replays its own tree, as every code variant does under --no-totals-job or --live; any other is
 * `decide()`'s: the totals verdict, on texts at queue time (measure-totals.ts totalsOnlyOf) or on the built trees in
 * the run (totalsOnly). `readings`: the variant's own, or merged over `assume` (the same answer).
 */
export function variantRoute(v: { readonly text: string; readonly sets: readonly unknown[]; readonly patch?: string | undefined; readonly readings: Readonly<Record<string, string>> }, o: { readonly assume: Readonly<Record<string, string>>; readonly totalsJob: boolean; readonly live: boolean }, decide: () => VariantRoute): VariantRoute {
  if (!v.sets.length && v.patch === undefined) return { text: v.text, route: "readings", why: "a variant of readings alone" };
  if (Object.entries(v.readings).some(([id, r]) => o.assume[id] !== r)) return { text: v.text, route: "own", why: "its readings differ from the plain tree's" };
  if (!o.totalsJob || o.live) return { text: v.text, route: "own", why: o.live ? "--live" : "--no-totals-job" };
  return decide();
}

/**
 * The work a --variant run queues (round 29, the own-buff holds report point 3: three variants ran ~50 min, planned as
 * one measure): each variant and the plain tree replay every selected log, so about (variants + 1) × a plain measure's
 * minutes (the lock history's median for `measure.ts`; the plain tree's part left out with --plain-from). Round 64 (the
 * backlog-after-round-62 point 2): the variants `routes` routes to the totals job (variantRoutes) take one replay of
 * every log between them, not one each.
 */
export function variantWorkLine(argv: readonly string[], plainMs: number | undefined, routes: readonly VariantRoute[] = []): string[] {
  const n = argv.filter((a) => a === "--variant" || a.startsWith("--variant=") || a === "--variant-patch" || a.startsWith("--variant-patch=")).length;
  if (!n) return [];
  const reused = argv.some((a) => a === "--plain-from" || a.startsWith("--plain-from=")) || argv.includes("--no-plain");
  const routed = routes.filter((r) => r.route === "totals").length;
  const trees = n - routed + (routed ? 1 : 0) + (reused ? 0 : 1);
  const per = plainMs !== undefined ? Math.max(1, Math.round(plainMs / 60_000)) : undefined;
  const totals = routed ? `, ${routed} of them routed to the totals job (their change reaches only the totals' rules: one replay of every selected log for all ${routed}, scripts/measure-totals.ts)` : "";
  return [`measure: ${n} variant(s)${reused ? "" : " beside the plain tree"}${totals}: ${trees} replays of every selected log${per !== undefined ? `, ~${per} min each (a plain measure's median), ~${trees * per} min of work` : ""}; a first look per variant: \`--logs a,b,c\` (at most ${SMALL_MEASURE_LOGS}, outside the lock), or \`--plain-from <an earlier variant run's out>\` to skip the plain tree`];
}

/**
 * The run's routing of its variants (round 68, the round-66-tests-reach report point 3: main's loop, matched by its
 * source text before): variantRoute's reasons first (the same as variantRoutes' at queue time), then `build` (a
 * variant's tree and totalsOnly's verdict on it) for the rest. A variant variantRoute settles without building is
 * replayed as before (no line here: the variants loop says how); `routed` the variants for the totals job, `lines`
 * one per built variant.
 */
export function routeVariants<V extends Parameters<typeof variantRoute>[0]>(variants: readonly V[], o: Parameters<typeof variantRoute>[1], build: (v: V, vi: number) => { readonly tree: string; readonly verdict: TotalsVerdict }): { routed: { vi: number; vtree: string }[]; lines: string[] } {
  const routed: { vi: number; vtree: string }[] = [];
  const lines: string[] = [];
  for (const [vi, v] of variants.entries()) {
    let vtree: string | undefined;
    const route = variantRoute(v, o, () => {
      const b = build(v, vi);
      vtree = b.tree;
      return b.verdict.ok ? { text: v.text, route: "totals", why: `its change reaches only the totals' rules (${b.verdict.changed.join(", ")})` } : { text: v.text, route: "own", why: b.verdict.why };
    });
    if (vtree === undefined) continue;
    lines.push(`measure: variant ${vi + 1} (${v.text}): ${route.route === "totals" ? `${route.why}: its entries from the plain tree's check (a totals job)` : `replayed on its own tree: ${route.why} (scripts/measure-totals.ts)`}`);
    if (route.route === "totals") routed.push({ vi, vtree });
  }
  return { routed, lines };
}

/**
 * The queue-time cost line of a run's variants (round 64, the backlog-after-round-62 point 2): a replay of every log per
 * variant of its own tree (`own`), at most one per variant of readings (only the logs whose plain run read one), and
 * one between all the variants routed to the totals job (a check per log, each variant's totals from it); `passSeconds`,
 * one replay of the run's logs (CPU seconds, pending-costs). Empty without variants.
 */
export function variantCostLine(routes: readonly VariantRoute[], logs: number, passSeconds: number, workers: number, load: number, cores: number): string[] {
  if (!routes.length) return [];
  const count = (r: VariantRoute["route"]) => routes.filter((x) => x.route === r).length;
  const [totals, own, readings] = [count("totals"), count("own"), count("readings")];
  const passes = own + readings + (totals ? 1 : 0);
  const parts = [...(totals ? [`${totals} routed to the totals job (one replay of each of the ${logs} log(s) for them all, scripts/measure-totals.ts)`] : []), ...(own ? [`${own} replayed on their own tree${own === routes.length ? "" : ` (${routes.filter((x) => x.route === "own").map((x) => x.why).join("; ")})`}`] : []), ...(readings ? [`${readings} of readings (at most every log: only those whose plain run read one)`] : [])];
  return [`measure: its ${routes.length} variant(s): ${parts.join(", ")}: ${passes} replay(s) of the ${logs} log(s) at most, ~${workMinutes(passes * passSeconds, workers, load, cores)} min of work on ${workers} worker(s) at the load now`];
}

/** CPU seconds as minutes of work on `workers` at a load (costLine's slow-down), "<1" under a minute. */
function workMinutes(cpuSeconds: number, workers: number, load: number, cores: number): string {
  const slow = Math.max(1, (load + workers) / Math.max(1, cores));
  const minutes = (cpuSeconds / Math.max(1, workers)) * slow / 60;
  return minutes < 1 ? "<1" : String(Math.round(minutes));
}

/**
 * The estimated wait (ms) past which a measure queued for the lock offers its narrower form (narrowerLines); 10 min
 * since round 33 (the round-35-freezes report point 4: a three-variant measure waited 27 min, and the `--logs` first
 * look gave the direction in 3).
 */
export const LONG_WAIT_MS = 10 * 60_000;

/**
 * The development logs this worktree's latest measure moved (its newest moved.json under scratch/measure/ with any),
 * at most SMALL_MEASURE_LOGS, by their short ids: the general narrower form's `--logs` (round 33). Never a hold-out
 * (moved.json lists development logs only).
 */
export function lastMovedLogs(root = join(ROOT, "scratch/measure")): string[] {
  if (!existsSync(root)) return [];
  for (const d of readdirSync(root).sort().reverse()) {
    const f = join(root, d, "moved.json");
    if (!existsSync(f)) continue;
    try {
      const moved = (JSON.parse(readFileSync(f, "utf8")) as { moved?: string[] }).moved ?? [];
      if (moved.length) return moved.slice(0, SMALL_MEASURE_LOGS).map((k) => idOf(k).replace(/^zmdlogs-/, "").slice(0, 4));
    } catch {
      // being written: the next older one
    }
  }
  return [];
}

/**
 * What a measure facing a long queue could run instead (round 26, backlog after round 25 point 11 and the game-1.7
 * report point 6: a data change that moved a handful of logs waited 42 min for a full measure, while `--logs` of those
 * would have run at once): for a kit-only change (kitReach of `diff`), the development logs whose team has the kit,
 * as a `--logs` form (outside the lock at SMALL_MEASURE_LOGS or fewer); else the general narrower forms. `logs`: the
 * development fixtures (key, text); a hold-out is never named. Empty when the wait is short or the run already narrow.
 */
export function narrowerLines(waitMs: number, argv: readonly string[], diff: string, logs: readonly { readonly key: string; readonly text: string }[], recent: readonly string[] = []): string[] {
  if (waitMs < LONG_WAIT_MS) return [];
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (has("logs") || has("with") || has("enemy") || has("several-targets") || has("changed") || has("variants-read-by")) return [];
  const wait = `measure: the test lock's queue is estimated at ~${Math.round(waitMs / 60_000)} min`;
  // A change that names enemies and no kit (a stage rule, an enemy fact; round 31, the round-32-stages report point 4):
  // the development logs against those enemies.
  const enemies = enemyReach(diff);
  if (enemies.length && !kitReach(diff)) {
    const reached = logs.filter((l) => enemyMatches((JSON.parse(l.text) as { enemy?: { id?: string } }).enemy?.id ?? "", enemies)).map((l) => idOf(l.key).replace(/^zmdlogs-/, "").slice(0, 4));
    if (reached.length) {
      return [`${wait}; the change names the enemies ${enemies.join(", ")}, fought in ${reached.length} development log(s): \`npm run measure -- --enemy ${enemies.join(" --enemy ")}\` (those and every hold-out: still queued, but a fraction of the run; \`--logs ${reached.join(",")}\` for the development logs alone${reached.length <= SMALL_MEASURE_LOGS ? ", at once outside the lock" : ""}), then the full measure once at the end`];
    }
  }
  const kits = kitReach(diff);
  if (kits) {
    const reached = logs.filter((l) => teamReaches(l.text, kits)).map((l) => idOf(l.key).replace(/^zmdlogs-/, "").slice(0, 4));
    if (reached.length) {
      const now = reached.length <= SMALL_MEASURE_LOGS ? "runs at once, outside the lock" : `${reached.length} logs: still queued, but a fraction of the run`;
      return [`${wait}; the change edits only the kit(s) ${kits.join(", ")}, which act in ${reached.length} development log(s): \`npm run measure -- --logs ${reached.join(",")}\` (${now}), then the full measure once at the end (the hold-outs)`];
    }
  }
  const named = recent.length ? `\`--logs ${recent.join(",")}\` (the logs this worktree's last measure moved; at most ${SMALL_MEASURE_LOGS} logs run outside the lock)` : `\`--logs a,b,c\` (at most ${SMALL_MEASURE_LOGS} logs, outside the lock)`;
  return [`${wait}; a first look can run at once: ${named}, or \`--changed placement\` (only the logs whose casts moved); the full measure once at the end`];
}

/**
 * This worktree's measures still waiting in the queue whose code is an ancestor of this one's (round 36, the
 * round-38-stages report point 2: two measures of stacked commits waited 26 and 71 min, two tickets, where `--split
 * commits` measures both in one run): a line each naming the one run for both. `tickets`: the queue's (worktree and
 * command); `isAncestor(a, b)`: git merge-base --is-ancestor. Empty when none.
 */
export function stackedLines(tickets: readonly { readonly worktree: string; readonly command: string; readonly arrival: number }[], worktree: string, code: string, isAncestor: (a: string, b: string) => boolean, now = Date.now()): string[] {
  const out: string[] = [];
  for (const t of tickets) {
    if (t.worktree !== worktree || !/\bmeasure\.ts\b/.test(t.command)) continue;
    const words = t.command.split(/\s+/);
    const arg = (name: string) => {
      const i = words.indexOf(`--${name}`);
      return i < 0 ? undefined : words[i + 1];
    };
    const theirs = arg("at") ?? arg("snapshot");
    if (!theirs || theirs === code || code.startsWith(theirs) || theirs.startsWith(code) || !isAncestor(theirs, code)) continue;
    const base = arg("base");
    out.push(`measure: this worktree's measure of ${theirs.slice(0, 9)} (queued ${Math.round((now - t.arrival) / 60_000)} min ago${base ? `, --base ${base.slice(0, 9)}` : ""}) is still waiting, and its code is under this one's: \`npm run measure -- --split commits${base ? ` --base ${base.slice(0, 9)}` : ""}\` measures both commits in one run (one wait); this one queues behind it`);
  }
  return out;
}

/**
 * `--enemy`'s selection (round 66, the backlog-after-round-64 point 1, the lead's decision): the development logs
 * against one of `wanted`, and every hold-out whatever its enemy, its fixture never read (`enemy(key)` is asked of
 * development logs only), as kitReachKeys takes every hold-out for a kit: a count of the hold-outs selected by the enemy
 * fought would say how many hold-outs face a boss.
 */
export function enemyKeys(keys: readonly string[], wanted: readonly string[], holdout: (key: string) => boolean, enemy: (key: string) => string): string[] {
  return keys.filter((k) => holdout(k) || enemyMatches(enemy(k), wanted));
}

/** What selectKeys reads of a fixture or the game data, each asked only where its option is given. */
export interface KeyReaders {
  /** The hold-out split's ids (`--logs` refuses a part of one). */
  readonly holdoutIds: ReadonlySet<string>;
  readonly isHoldout: (key: string) => boolean;
  /** Whether a fixture is marked severalTargets: asked of development logs only. */
  readonly severalTargets: (key: string) => boolean;
  /** A fixture's team's operator ids (`--with`: round 9's exception, docs/design/tests.md). */
  readonly team: (key: string) => readonly string[];
  /** A fixture's enemy id: asked of development logs only (enemyKeys). */
  readonly enemy: (key: string) => string;
  /** An operator id's name, for `--with`'s name match. */
  readonly operatorName: (op: string) => string;
}

/**
 * The logs a run measures (round 68, the round-66-tests-reach report point 3: main's selection, matched by its source
 * text before): `--logs` (selectLogs), `--several-targets` (development logs only), `--with` (a team's operator, by id or
 * part of its id or name) and `--enemy` (enemyKeys: every hold-out unread), applied in that order to `keys`.
 */
export function selectKeys(keys: readonly string[], values: { readonly logs: readonly string[]; readonly "variants-read-by"?: readonly string[]; readonly "several-targets"?: boolean; readonly with: readonly string[]; readonly enemy: readonly string[] }, r: KeyReaders): string[] {
  let out = [...keys];
  const named = namedLogs(values);
  if (named.length) out = [...new Set(selectLogs(out, named, r.holdoutIds))];
  // --several-targets: the fixtures marked severalTargets (never a hold-out: the mark is read from development fixtures only).
  if (values["several-targets"]) out = out.filter((k) => !r.isHoldout(k) && r.severalTargets(k));
  if (values.with.length) {
    const matches = (op: string) => values.with.some((w) => op === w || op.includes(w) || r.operatorName(op).toLowerCase().includes(w.toLowerCase()));
    out = out.filter((k) => r.team(k).some(matches));
  }
  if (values.enemy.length) out = enemyKeys(out, values.enemy, r.isHoldout, r.enemy);
  return out;
}

/** selectKeys' readers over a tree's fixtures (`names`: the operators' names, for `--with`). */
function treeReaders(tree: string, holdoutIds: ReadonlySet<string>, names: (op: string) => string = () => ""): KeyReaders {
  return { holdoutIds, isHoldout, severalTargets: (k) => severalTargetsOf(tree, k), team: (k) => teamOf(tree, k), enemy: (k) => enemyOf(tree, k), operatorName: names };
}

/** Whether an enemy id matches one of `wanted` (an id or part of one). */
export function enemyMatches(id: string, wanted: readonly string[]): boolean {
  return id !== "" && wanted.some((w) => id === w || id.includes(w));
}

/** The enemy ids (`eny_0090_wgabyss_hdg011`) a diff's changed lines name, sorted, without the BuffData prefix. */
export function enemyReach(diff: string): string[] {
  const ids = new Set<string>();
  for (const line of diff.split("\n")) {
    if (!/^[-+]/.test(line) || /^(?:---|\+\+\+) /.test(line)) continue;
    for (const m of line.matchAll(/(?<![a-z0-9])eny_\d{4}_[a-z0-9]+(?:_[a-z]*\d+[a-z0-9]*)?/g)) ids.add(m[0]);
  }
  return [...ids].sort();
}

/**
 * A measure's job name in the test lock's history, by its shape (round 25: every measure shared one median, 4 to 22
 * min, so a variant run's wait estimate behind it was off by its size): `measure.ts` plus ` split`, ` variants`
 * (variants, patches of their own), ` some logs` (--logs, --with, --several-targets), ` hits`, ` unaided` (round 70:
 * an unaided-only run is minutes; each its own runs).
 */
export function measureLabel(argv: readonly string[]): string {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  return ["measure.ts", ...(has("split") ? ["split"] : []), ...(has("variant") || has("variant-patch") || has("variants-read-by") ? ["variants"] : []), ...(has("logs") || has("with") || has("enemy") || has("several-targets") || has("variants-read-by") ? ["some logs"] : []), ...(has("hits") || has("explain-worse") ? ["hits"] : []), ...(has("unaided") ? ["unaided"] : [])].join(" ");
}

/**
 * The most work (CPU seconds on one worker, by tests/slow/pending-costs.json) a measure may have left to run outside the
 * lock. Round 36 (the round-38-several-targets report point 2: a --several-targets measure of six logs waited 40 min):
 * 60, not 20: a --logs measure of SMALL_MEASURE_LOGS logs runs outside the lock whatever they cost (the three costliest
 * pending logs: about 75 s a side).
 */
export const KEPT_MEASURE_SECONDS = 60;

/**
 * A run's trees as the answer cache sees them at queue time, by git alone (commitAnswerCache): the code (--at, else the
 * snapshot taken at queue time) under --assume and the --base (or the merge base main would default to) under no
 * readings (as measureTree reads it), the logs it measures and a lookup per tree; null where the code isn't a commit.
 */
function cachePlan(argv: readonly string[]) {
  const { values } = measureOptions(argv);
  const code = values.at ?? values.snapshot;
  if (!code) return null;
  const sha = (ref: string) => git(["rev-parse", "--verify", `${ref}^{commit}`]).trim();
  let base = values.base;
  if (base === undefined && values.against === undefined && values.at === undefined && !values["against-snapshots"]) {
    const ref = values["snapshot-head"] ?? "HEAD";
    const writer = snapshotWriter(ref);
    base = defaultReference(ref, writer, writer.changed ? mainBase(ref, writer.commit) : null).base;
  }
  const split = readSplit(readFileSync(join(ROOT, "fixtures/holdout/holdout.json"), "utf8"));
  // --with and --enemy are left out: the callers refuse them or price the whole selection.
  const keys = selectKeys(logKeys(ROOT), { ...values, with: [], enemy: [] }, treeReaders(ROOT, split.holdout));
  const assume = parseReadings(values.assume);
  const codeSha = sha(code);
  const codeBlobs = commitBlobs(codeSha, ["fixtures"]);
  const cacheFor = (commit: string, readings: Readonly<Record<string, string>>): AnswerCache => {
    const blobs = commit === codeSha ? codeBlobs : commitBlobs(commit, ["fixtures"]);
    const cache = commitAnswerCache(commit, readings, (j) => blobs.get(`fixtures/${j.key}`) ?? codeBlobs.get(`fixtures/${j.key}`) ?? "none");
    if (!cache) throw new Error("the answer cache is off");
    return cache;
  };
  const codeCache = cacheFor(codeSha, assume);
  const baseCache = base === undefined ? undefined : cacheFor(sha(base), {});
  return { values, keys, code, base, codeCache, baseCache, entries: keys.map((key): MeasureJob => entryJobOf(key)) };
}

/**
 * Why a measure runs outside the test lock because its answers are kept already, or null (round 25): with no
 * variant, patch, --set, split, --changed, --live or --with (whose code or logs aren't known here; --several-targets
 * since round 36: the working tree's marked development fixtures),
 * and --hits only with --base, the trees it measures are cachePlan's; the jobs are each log's entry on both and the
 * negative control on the code's verified logs, and with --hits (a second pass since round 40) the moved development
 * logs' hits jobs on both, the moved ones read from the kept entries (any entry not kept: queued). What is left, at
 * most KEPT_MEASURE_SECONDS of work, runs at once.
 */
export function keptMeasure(argv: readonly string[]): string | null {
  const work = keptWork(argv);
  if (!work || work.left > KEPT_MEASURE_SECONDS) return null;
  return `${work.found} of its ${work.jobs} answers kept in the answer cache (this code, fixture and readings measured before), ~${Math.round(work.left)} s of work left (at most ${KEPT_MEASURE_SECONDS}: KEPT_MEASURE_SECONDS)`;
}

/**
 * An unaided run's work against its log's check (UNAIDED_COST_FACTOR × the log's pending cost): the check's replay and
 * the simulation (round 70: 94 one-target fights' runs about 3.5 to 5 min of workers against 208 s of checks).
 */
export const UNAIDED_COST_FACTOR = 2;

/** What keptWork counts: the jobs, those kept, and the seconds of work left (one worker), the unaided runs' part apart. */
export interface KeptWork {
  readonly jobs: number;
  readonly found: number;
  readonly left: number;
  readonly unaidedLeft: number;
  readonly workers: number;
}

/**
 * The answers a measure's run needs and those the answer cache keeps (keptMeasure's count, and measureTicket's for an
 * unaided-only run), or null where the run's work isn't known at queue time (a variant, patch, --set, split, --changed,
 * --live, --with, --enemy, --fresh, a --with-* job; --hits without --base; a moved entry not kept under --hits).
 */
export function keptWork(argv: readonly string[]): KeptWork | null {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["variant", "variant-patch", "variants-read-by", "patch", "set", "split", "changed", "live", "with", "enemy", "fresh", "with-smoke", "with-named-tests", "with-team-ab", "with-team-ab-variant", "with-identity", "with-rule-runs"].some(has)) return null;
  const plan = cachePlan(argv);
  if (!plan) return null;
  const { values, keys, codeCache, baseCache, entries } = plan;
  if (values.hits && baseCache === undefined) return null;
  const cost = costs(ROOT, keys);
  let left = 0;
  let unaidedLeft = 0;
  let jobs = 0;
  let found = 0;
  // An unaided run's own kept seconds at another code (this tree's, HEAD's or main's: keptReplaySeconds job
  // "unaided"; round 71, the round-70-measure-records report point 6), else UNAIDED_COST_FACTOR × its check's cost.
  const unaidedKept = values.unaided ? keptReplaySeconds(keys.filter((k) => !isHoldout(k)).map((k) => join(ROOT, "fixtures", k)), {}, { job: "unaided" }) : undefined;
  const look = (cache: AnswerCache, list: readonly MeasureJob[], factor = 1, unaided = false) => {
    for (const j of list) {
      jobs++;
      if (cache.has(j)) found++;
      else {
        const s = (unaided ? unaidedKept?.get(join(ROOT, "fixtures", j.key))?.seconds : undefined) ?? (cost.get(j.key) ?? 5) * factor;
        left += s;
        if (unaided) unaidedLeft += s;
      }
    }
  };
  look(codeCache, entries);
  if (baseCache) look(baseCache, entries);
  if (values.unaided) {
    const dev = keys.filter((k) => !isHoldout(k)).map((k) => unaidedJob(k));
    look(codeCache, dev, UNAIDED_COST_FACTOR, true);
    if (baseCache) look(baseCache, dev, UNAIDED_COST_FACTOR, true);
  }
  if (values.negative) look(codeCache, keys.filter((k) => !k.includes("/")).map((key): MeasureJob => ({ key, what: "negative", factors: NEGATIVE_FACTORS })), NEGATIVE_FACTORS.length);
  if (values.hits && baseCache) {
    if (found < jobs) return null;
    const entryOf = (cache: AnswerCache, key: string) => JSON.stringify((cache.get(entryJobOf(key)) as { entry?: unknown } | undefined)?.entry);
    const moved = keys.filter((k) => !isHoldout(k) && entryOf(codeCache, k) !== entryOf(baseCache, k)).map((key): MeasureJob => entryJobOf(key, { hits: true }));
    look(codeCache, moved);
    look(baseCache, moved);
  }
  return { jobs, found, left, unaidedLeft, workers: Number(values.workers) };
}

/**
 * The queue line of how many of a run's plain entries the answer cache holds already, per tree cachePlan knows (round
 * 40, the round-39-combo-hold report point 1: "29 answer(s) from the answer cache" was said only after the queue's
 * wait), or nothing where the code isn't a commit (--live, --patch, --set: their code exists only at the run). Counts
 * only, hold-outs among them.
 */
export function cacheCoverageLine(argv: readonly string[]): string[] {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["patch", "set", "live", "fresh", "changed", "with", "enemy"].some(has)) return [];
  const plan = cachePlan(argv);
  if (!plan) return [];
  const count = (cache: AnswerCache) => plan.entries.filter((j) => cache.has(j)).length;
  const sides = [`${count(plan.codeCache)} of ${plan.keys.length} at the code (${git(["rev-parse", "--short=9", plan.code]).trim()})`, ...(plan.baseCache ? [`${count(plan.baseCache)} of ${plan.keys.length} at base ${plan.base}`] : [])];
  const extra = [...(plan.values.hits ? ["--hits' rows are a second pass over the moved development logs"] : []), ...(plan.values.variant.length || has("variant-patch") || has("variants-read-by") ? ["the variants' own runs not counted"] : [])];
  // Round 68 (the round-66-engine report point 4: the round's base had no kept measure, so a first full measure
  // replayed both sides): a base side short of every log says what keeps it for the next measure against it.
  const baseShort = plan.baseCache && plan.base !== undefined && count(plan.baseCache) < plan.keys.length ? [`measure: base ${plan.base} isn't measured whole yet: this run keeps it; a measure of it alone (\`npm run measure -- --at ${plan.base}\`, the lead's round start) serves every later one (\`node scripts/answer-cache.ts --count --at ${plan.base}\` counts it)`] : [];
  return [`measure: the answer cache holds ${sides.join(" and ")} of the plain entries${extra.length ? ` (${extra.join("; ")})` : ""}`, ...baseShort];
}

/**
 * The queue-time cost line of a run cachePlan knows (costLine), a kit-only change's reach applied to the code side
 * (kitBaseReach); nothing where the code isn't a commit or the run's work isn't the plain entries (--split, --changed,
 * --variants-read-by: their own lines). With variants (round 64, the backlog-after-round-62 point 2), the plain entries'
 * line (none with --plain-from or --no-plain) and the variants' (variantCostLine, by `routes`: variantRoutes).
 */
export function queuedCostLines(argv: readonly string[], routes: readonly VariantRoute[] = []): string[] {
  const has = (name: string) => argv.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (["patch", "set", "live", "changed", "split", "variants-read-by"].some(has)) return [];
  const plan = cachePlan(argv);
  if (!plan) return [];
  const { values, keys, codeCache, baseCache, code, base } = plan;
  const variants = values.variant.length > 0;
  const kits = !variants && base !== undefined && kitBaseEligible(values, parseReadings(values.assume)) ? kitBaseReach(base, code) : null;
  const reached = kits ? new Set(kitReachKeys(keys, kits, isHoldout, (k) => readFileSync(join(ROOT, "fixtures", k), "utf8"))) : null;
  const cost = costs(ROOT, keys);
  const lacking = (cache: AnswerCache, which: readonly string[]) => which.filter((key) => !cache.has(entryJobOf(key)));
  const plainRuns = !(variants && (has("plain-from") || argv.includes("--no-plain")));
  const atCode = plainRuns ? lacking(codeCache, reached ? keys.filter((k) => reached.has(k)) : keys) : [];
  const atBase = baseCache ? lacking(baseCache, keys) : null;
  const seconds = [...atCode, ...(atBase ?? [])].reduce((s, k) => s + (cost.get(k) ?? 5), 0);
  const extra = [...(kits && reached ? [`the change edits only the kits ${kits.join(", ")}: ${reached.size} of ${keys.length} log(s) measured at the code (every hold-out among them), the rest the base's (--no-kit-reach: every log)`] : []), ...(values.hits ? ["--hits' rows a second pass over the moved logs"] : []), ...(variants && !plainRuns ? ["the plain tree not measured (--plain-from / --no-plain)"] : [])];
  const { workers } = measureOptions(argv);
  const [load, cores] = [loadavg()[0] ?? 0, cpus().length];
  const pass = keys.reduce((s, k) => s + (cost.get(k) ?? 5), 0);
  return [costLine({ code: atCode.length, base: atBase ? atBase.length : null }, seconds, workers, load, cores, extra), ...(variants ? variantCostLine(routes, keys.length, pass, workers, load, cores) : [])];
}

/**
 * The plain entries a measure ticket's command computes (round 64, the round-63-estella-akekuri report point 4): every
 * log at its code (`--at`, else `--snapshot`) under its `--assume` readings, and at its `--base` under none; null for a
 * ticket that isn't such a whole run (a subset of the logs, its code patched, the plain tree skipped).
 */
export function ticketAnswers(command: string): { readonly code: string; readonly assume: Readonly<Record<string, string>>; readonly base?: string } | null {
  if (!/\bmeasure\.ts\b/.test(command)) return null;
  const words = command.split(/\s+/);
  const has = (name: string) => words.some((w) => w === `--${name}` || w.startsWith(`--${name}=`));
  if (["logs", "with", "enemy", "several-targets", "changed", "split", "patch", "set", "live", "plain-from", "no-plain", "moved-logs"].some(has)) return null;
  const arg = (name: string) => {
    const i = words.indexOf(`--${name}`);
    return i < 0 ? undefined : words[i + 1];
  };
  const code = arg("at") ?? arg("snapshot");
  if (!code) return null;
  const assume: Record<string, string> = {};
  for (const [i, w] of words.entries()) {
    if (w !== "--assume") continue;
    const [id, r] = (words[i + 1] ?? "").split("=");
    if (id && r) assume[id] = r;
  }
  const base = arg("base");
  return { code, assume, ...(base !== undefined ? { base } : {}) };
}

/**
 * The answers a measure writes on its own ticket (Ticket.answers; round 66, the round-64-measure-identity report point
 * 5): ticketAnswers of its own command, its code and base resolved to full commits here, where its refs mean what it
 * meant (another worktree's HEAD doesn't); null for a measure that computes no whole set.
 */
function ownTicketAnswers(command: string, sha: (ref: string) => string | null): TicketAnswers | null {
  const a = ticketAnswers(command);
  if (!a) return null;
  return { ...a, code: sha(a.code) ?? a.code, ...(a.base !== undefined ? { base: sha(a.base) ?? a.base } : {}) };
}

/** One side of a run's plain entries the answer cache lacks: its commit, readings and how many entries. */
export interface LackingSide {
  readonly sha: string;
  readonly assume: Readonly<Record<string, string>>;
  readonly lacking: number;
}

/**
 * The live measure tickets computing entries this run lacks (each ticket's own Ticket.answers, round 66; a ticket of
 * older scripts without the field by ticketAnswers of its command; against `sides`; `sha` resolves a ticket's ref to a
 * full commit, null when git doesn't know it), each with how many of the lacking entries it computes.
 */
export function coveringPeers(tickets: readonly Ticket[], sides: readonly LackingSide[], sha: (ref: string) => string | null): { readonly ticket: Ticket; readonly covers: number }[] {
  const same = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  return tickets.flatMap((ticket) => {
    const a = ticket.answers !== undefined ? ticket.answers : ticketAnswers(ticket.command);
    if (!a) return [];
    const theirs = [{ sha: sha(a.code), assume: a.assume }, ...(a.base !== undefined ? [{ sha: sha(a.base), assume: {} }] : [])];
    const covers = sides.filter((s) => s.lacking > 0 && theirs.some((t) => t.sha === s.sha && same(t.assume, s.assume))).reduce((n, s) => n + s.lacking, 0);
    return covers ? [{ ticket, covers }] : [];
  });
}

/** The longest a measure waits for a peer ticket (its expected end, ms): past it, it replays at once and says so. */
export const PEER_WAIT_MAX_MS = 90 * 60_000;

/** The queue-time line on the peers computing a run's lacking answers: what it does about them (wait, or not and why). */
export function peerLines(peers: readonly { readonly ticket: Ticket; readonly covers: number }[], lacking: number, endsInMs: number, wait: boolean): string[] {
  if (!peers.length) return [];
  const covers = Math.min(lacking, peers.reduce((n, p) => n + p.covers, 0));
  const who = peers.map((p) => `${p.ticket.worktree}'s measure (${p.ticket.claimed !== undefined ? "running" : "queued"}; ${measuredCommits(p.ticket.command) ?? "its code"})`).join(" and ");
  const eta = `expected to end in ~${Math.max(1, Math.round(endsInMs / 60_000))} min`;
  const what = !wait ? "replayed here anyway (--no-wait-peer)" : endsInMs > PEER_WAIT_MAX_MS ? `replayed here anyway: that is past PEER_WAIT_MAX_MS (${PEER_WAIT_MAX_MS / 60_000} min)` : "waiting for it, then the answer cache is read again (--no-wait-peer replays them at once)";
  return [`measure: ${covers} of the ${lacking} plain entries this run lacks are being computed by ${who}, ${eta}: ${what}`];
}

/** How many logs' entries differ between two snapshot sets (the keys of either). */
export function movedCount(a: Snapshots, b: Snapshots): number {
  let n = 0;
  for (const side of ["verified", "pending"] as const) {
    for (const k of new Set([...Object.keys(a[side]), ...Object.keys(b[side])])) if (JSON.stringify(a[side][k]) !== JSON.stringify(b[side][k])) n++;
  }
  return n;
}

/**
 * The line a variant's against-the-reference section ends with where the plain tree and the variant disagree about
 * moving anything (round 24, the overlap-clock report point 1): the plain tree moved logs against the reference and
 * the variant none (its reading is the reference's behaviour on these logs: it undoes the tree's change), or the reverse
 * (the variant alone moves them). Empty where both moved logs or neither did.
 */
export function variantUndoNote(plainMoved: number, variantMoved: number, n: number): string[] {
  if (plainMoved > 0 && variantMoved === 0) return [`(The plain tree moved ${plainMoved} log(s) against the reference and variant ${n} none: on these logs the variant is the reference's behaviour, it undoes the tree's change; the plain tree's section above is the tree's own effect.)`];
  if (plainMoved === 0 && variantMoved > 0) return [`(The plain tree moved no log against the reference and variant ${n} moved ${variantMoved}: the variant's own effect, as its section against the plain tree says.)`];
  return [];
}

/** The plain tree's record a --variant run writes into its --out folder, for a later run's --plain-from. */
export const PLAIN_RECORD = "plain.json";

/**
 * A --variant run's plain tree (the measured code under --assume alone), for --plain-from: its code's identity (the git
 * trees of packages/, scripts/ and fixtures/ at the measured commit), readings, logs and entries, the --hits rows and
 * the decision counts (hold-outs' among them, as the run's own snapshot files have them: never printed from here).
 */
export interface PlainRecord {
  readonly code: Readonly<Record<string, string>>;
  readonly assume: Readonly<Record<string, string>>;
  readonly keys: readonly string[];
  /** Whether the run had --hits (records before round 40; read by nothing since: hitsPass fills the rows a run lacks). */
  readonly withHits?: boolean;
  readonly entries: Readonly<Record<string, Entry>>;
  /** The --hits rows the run had when the record was written (a reuse's hitsPass measures the moved logs' others). */
  readonly hits?: Readonly<Record<string, readonly HitRow[]>>;
  readonly decisions?: Readonly<Record<string, DecisionCounts>>;
  /** The decision lines by sub-kind per log (MeasureAnswer.decisionDetails; from round 34 on): --only-decided's reach. */
  readonly decisionDetails?: Readonly<Record<string, DecisionCounts>>;
  /** The placed hidden holds in brief per log (from round 29 on). */
  readonly holds?: Readonly<Record<string, HoldsSig>>;
  /** The assumptions each log's plain run read (MeasureAnswer.read; from round 30 on): a variant of readings alone replays only the logs that read one. */
  readonly reads?: Readonly<Record<string, readonly string[]>>;
}

/**
 * What one log's answer on one measure slot (a tree under its readings: the measured code, the base, a variant, the
 * reference) carries beyond its entry (round 48, the round-46-measure report point 1: these were a dozen parallel
 * per-slot maps, and a copy of a log's answers between slots, the kit-only reach's, named each). measureTree writes a
 * record whole (slotAnswersOf), hitsPass adds its rows, the printers read one field over a slot (slotField), and a log
 * taken from another slot is one copy. A new describing extra of an entry answer is one field here and in slotAnswersOf.
 */
export interface SlotAnswers {
  readonly perHit?: PerHit;
  readonly hits?: readonly HitRow[];
  readonly holds?: readonly HoldUnit[];
  readonly parts?: readonly PartRow[];
  readonly shares?: Shares;
  readonly decisions?: DecisionCounts;
  /** The decision lines by sub-kind (MeasureAnswer.decisionDetails, `<KIND>:<detail>`): --only-decided's reach. */
  readonly details?: DecisionCounts;
  /** The replay's code errors (MeasureAnswer.threw), absent where none: a split part's means "not measured alone". */
  readonly threw?: readonly string[];
  /** Absent where that code records no rolls (older code): nothing compared there. */
  readonly rolls?: Rolls;
  /** The placed hidden holds in brief (round 29): a variant's line of the logs whose holds it moved. */
  readonly holdsSig?: HoldsSig;
  /** The assumptions the log's run read (round 30): a variant of readings alone replays only the logs that read one. */
  readonly read?: readonly string[];
  /** The describing extras the answer's worker computed (round 42): null for a worker before round 42 (predatesLines). */
  readonly extras?: readonly string[] | null;
  /** A development log's combo presses with the window shut (shutPressesOf its view records; round 56): shutPressLines. */
  readonly shutPresses?: readonly string[];
  /** A development log's older icons up at a press by class and operator (olderIconsOf its view records; round 60): olderIconLines. */
  readonly olderIcons?: readonly string[];
}

/** A slot's answers by log, and the fields it has for them (a --plain-from slot: its record's alone; absent: every field). */
export interface AnswerSlot {
  readonly logs: Map<string, SlotAnswers>;
  readonly has?: ReadonlySet<keyof SlotAnswers>;
}

/** An entry answer's describing parts as a slot record (only the fields it has; `extras` always, null where none). */
export function slotAnswersOf(a: EntryAnswer): SlotAnswers {
  return {
    ...(a.perHit ? { perHit: a.perHit } : {}),
    ...(a.hits ? { hits: a.hits } : {}),
    ...(a.holds ? { holds: a.holds } : {}),
    ...(a.parts ? { parts: a.parts } : {}),
    ...(a.shares ? { shares: a.shares } : {}),
    ...(a.decisions ? { decisions: a.decisions } : {}),
    ...(a.decisionDetails ? { details: a.decisionDetails } : {}),
    ...(a.threw?.length ? { threw: a.threw } : {}),
    ...(a.rolls ? { rolls: a.rolls } : {}),
    ...(a.holdsSig ? { holdsSig: a.holdsSig } : {}),
    ...(a.read ? { read: a.read } : {}),
    ...((p) => (p ? { shutPresses: p } : {}))(shutPressesOf(a.records)),
    ...((p) => (p ? { olderIcons: p } : {}))(olderIconsOf(a.records)),
    extras: a.extras ?? null,
  };
}

/** One field over a slot's logs (those that have it); undefined for no slot, or a slot without that field. */
export function slotField<F extends keyof SlotAnswers>(slot: AnswerSlot | undefined, f: F): Map<string, Exclude<SlotAnswers[F], undefined>> | undefined {
  if (!slot || (slot.has && !slot.has.has(f))) return undefined;
  const out = new Map<string, Exclude<SlotAnswers[F], undefined>>();
  for (const [k, a] of slot.logs) if (a[f] !== undefined) out.set(k, a[f] as Exclude<SlotAnswers[F], undefined>);
  return out;
}

/** A --plain-from record's slot: its rows, decisions, holds and reads per log; no shares, rolls, per-hit fits or extras. */
export function plainRecordSlot(rec: PlainRecord): AnswerSlot {
  const logs = new Map<string, SlotAnswers>();
  const put = <F extends keyof SlotAnswers>(f: F, xs: Readonly<Record<string, SlotAnswers[F]>> | undefined) => {
    for (const [k, x] of Object.entries(xs ?? {})) logs.set(k, { ...logs.get(k), [f]: x });
  };
  put("hits", rec.hits);
  put("decisions", rec.decisions);
  put("details", rec.decisionDetails);
  put("holdsSig", rec.holds);
  put("read", rec.reads);
  return { logs, has: new Set(["hits", "holds", "parts", "decisions", "details", "holdsSig", "read"]) };
}

/**
 * The line saying a variant of readings alone is measured on the logs whose plain run read one of them (round 30):
 * counts only (hold-outs among them a count), and how many logs had no record of what they read (measured anyway).
 */
/** The logs a measure names (--logs and --variants-read-by), split at commas. */
export function namedLogs(values: { readonly logs: readonly string[]; readonly "variants-read-by"?: readonly string[] }): string[] {
  return [...values.logs, ...(values["variants-read-by"] ?? [])].flatMap((x) => x.split(",")).filter(Boolean);
}

/**
 * --variants-read-by's variants (round 33): every other reading of each assumption the plain run read (`reads`: per
 * log, the assumption ids it read), against the reading the run is under (`assume`, else the assumption's default),
 * sorted by id; `unregistered`: ids read that no registered assumption has (an older tree's).
 */
export function readVariants(reads: ReadonlyMap<string, readonly string[]>, assume: Readonly<Record<string, string>>, known: readonly { readonly id: string; readonly default: string; readonly readings: Readonly<Record<string, unknown>> }[]): { readonly ids: readonly string[]; readonly variants: readonly string[]; readonly unregistered: readonly string[] } {
  const ids = [...new Set([...reads.values()].flat())].sort();
  const variants: string[] = [];
  const unregistered: string[] = [];
  for (const id of ids) {
    const a = known.find((x) => x.id === id);
    if (!a) {
      unregistered.push(id);
      continue;
    }
    const current = assume[id] ?? a.default;
    for (const r of Object.keys(a.readings).sort()) if (r !== current) variants.push(`${id}=${r}`);
  }
  return { ids, variants, unregistered };
}

/** --variants-read-by's last lines: per reading, the named logs it moves against the plain tree (development logs only). */
export function readVariantLines(moves: readonly { readonly text: string; readonly moved: readonly string[] }[], logs: readonly string[]): string[] {
  if (!moves.length) return [`Readings read by ${logs.join(", ")}: none has another reading (--variants-read-by measured no variant).`];
  return [`Readings read by ${logs.join(", ")}, each other reading against the plain tree (--variants-read-by; a reading kept by an argument a later change broke moves a log here):`, ...moves.map((m) => `  ${m.text}: ${m.moved.length ? m.moved.join(", ") : "moves none of them"}`)];
}

/**
 * Whether a log's plain run has a decision line of one of `wanted` (`KIND`, or `KIND:detail`): true where its record
 * lacks what the entry asks (an answer kept from before decisionDetails, or code without decisions), so it is measured.
 */
export function decidedIn(decisions: DecisionCounts | undefined, details: DecisionCounts | undefined, wanted: readonly string[]): boolean {
  return wanted.some((w) => {
    const counts = w.includes(":") ? details : decisions;
    return counts === undefined || (counts[w] ?? 0) > 0;
  });
}

/** The line saying a variant is measured on the logs whose plain run has the --only-decided decisions (round 34). */
export function decidedReachLine(wanted: readonly string[], all: number, reached: number, heldOut: number, unknown: number): string {
  return `--only-decided ${wanted.join(",")}: measured on the ${reached} of ${all} log(s) whose plain run has such a decision line${unknown ? ` (the ${unknown} without a record of their decision details among them)` : ""} (${heldOut} of them hold-outs, counted only), the other ${all - reached} the plain tree's: the variant's code is assumed to act only through those decisions (a constant read elsewhere is under-measured)`;
}

export function readingReachLine(ids: readonly string[], all: number, reached: number, heldOut: number, unknown: number): string {
  return `its readings (${ids.join(", ")}) are read by the plain run of ${reached - unknown} of ${all} log(s): measured on those${unknown ? ` and the ${unknown} without a record of what they read` : ""} (${heldOut} of them hold-outs, counted only), the other ${all - reached} the plain tree's (a reading never read runs the very same replay and check)`;
}

/** A variant as measure's loop holds it (variantsOf): its text, readings, --set entries and --variant-patch file. */
export interface ReachVariant {
  readonly text: string;
  readonly readings: Readonly<Record<string, string>>;
  readonly sets: readonly string[];
  readonly patch?: string | undefined;
}

/** What variantReach reads of the run: its options and logs, beside the variant. */
export interface ReachRun {
  /** Every log measured, in the run's order. */
  readonly order: readonly string[];
  /** The run's --assume readings (the plain tree's). */
  readonly assume: Readonly<Record<string, string>>;
  /** The plain tree is measured beside the variants (not --no-plain), and not reused from --plain-from. */
  readonly plain: boolean;
  readonly plainFrom: boolean;
  /** --only-decided's kinds (split on commas). */
  readonly onlyDecided: readonly string[];
  /** --moved-logs (--logs-moved-by's development logs, set at queue time). */
  readonly movedLogs?: string | undefined;
  /** A kit-only --base run's reached logs (kitBaseReach), with no --variant named: the code side's logs. */
  readonly kitWhich: readonly string[] | null;
  readonly variantsNamed: boolean;
  readonly isHoldout: (key: string) => boolean;
  /** A development fixture's text (teamReaches; never asked of a hold-out: kitReachKeys). */
  readonly fixtureText: (key: string) => string;
  /** A --variant-patch file's text (kitReach). */
  readonly patchText: (file: string) => string;
}

/** The plain run's records variantReach reads (measure's plain slot: SlotAnswers' read, decisions, details, extras). */
export interface ReachPlain {
  readonly read?: ReadonlyMap<string, readonly string[]> | undefined;
  readonly decisions?: ReadonlyMap<string, DecisionCounts> | undefined;
  readonly details?: ReadonlyMap<string, DecisionCounts> | undefined;
  readonly extras?: ReadonlyMap<string, readonly string[] | null> | undefined;
}

/** The kits a kit-only --variant-patch edits, beside the plain tree under its readings (variantReach's first rule), else null. */
const variantKitReach = (v: ReachVariant, r: ReachRun) => (v.patch !== undefined && !v.sets.length && r.plain && !r.plainFrom && JSON.stringify(v.readings) === JSON.stringify(r.assume) ? kitReach(r.patchText(v.patch)) : null);

/** The assumptions a variant reads otherwise than the plain tree. */
const changedReadingsOf = (v: ReachVariant, r: ReachRun) => Object.keys(v.readings).filter((id) => v.readings[id] !== r.assume[id]);

/**
 * Whether variantReach needs the plain run measured first (round 70, the round-68-measure-lock report point 4): a kit
 * reach (the rest takes the plain tree's entries), a reading reach (its `read` records), --only-decided (its decisions)
 * or --logs-moved-by's logs (the rest the plain tree's).
 */
export function variantNeedsPlain(v: ReachVariant, r: ReachRun): boolean {
  if (variantKitReach(v, r)) return true;
  if (!v.sets.length && v.patch === undefined && r.plain && changedReadingsOf(v, r).length) return true;
  return r.onlyDecided.length > 0 || (r.movedLogs !== undefined && v.patch !== undefined);
}

/**
 * The logs a variant is measured on, and the lines saying why (round 70, the round-68-measure-lock report point 4:
 * main decided it inline, about 70 lines interleaved with the plain run's awaits; a test of when a variant is measured
 * on every log had to run a measure). `takesPlain`: the logs left out take the plain tree's entries. In turn:
 *   - a kit-only --variant-patch (round 25): the development logs whose team has one of its kits and every hold-out
 *     (kitReachKeys: no hold-out's team is read), beside the plain tree under its readings;
 *   - else a variant of readings alone (round 30): the logs whose plain run read an assumption it changes, or has no
 *     record of what it read (a reading never read runs the very same replay and check);
 *   - --only-decided (round 34), unless a reading reach applied: of those, the logs whose plain run has such a
 *     decision (or no record of them; ORDER:… a log whose plain answer predates its count);
 *   - --logs-moved-by's logs (round 50): of those, every hold-out and the development logs the view moved.
 * Without any, a kit-only --base run's reached logs (kitBaseReach) when no --variant is named, else every log.
 * `plain` is the plain run's records where variantNeedsPlain said so (undefined otherwise: none is read). Lines name
 * no hold-out: counts only.
 */
export function variantReach(v: ReachVariant, r: ReachRun, plain: ReachPlain | undefined): { readonly which: readonly string[]; readonly takesPlain: boolean; readonly lines: readonly string[] } {
  const { order, isHoldout } = r;
  const lines: string[] = [];
  const reach = variantKitReach(v, r);
  let which: readonly string[] = r.kitWhich && !r.variantsNamed ? order.filter((k) => (r.kitWhich as readonly string[]).includes(k)) : order;
  if (reach) {
    which = kitReachKeys(order, reach, isHoldout, r.fixtureText);
    const held = which.filter(isHoldout).length;
    lines.push(`its patch edits only the kits ${reach.join(", ")}: measured on the ${which.length - held} development log(s) whose team has one and on every hold-out (${held}, counted only), the other ${order.length - which.length} the plain tree's (they can't move)`);
  }
  const changedReadings = changedReadingsOf(v, r);
  let readingReach = false;
  if (!reach && !v.sets.length && v.patch === undefined && r.plain && changedReadings.length) {
    const reads = plain?.read ?? new Map<string, readonly string[]>();
    const reached = order.filter((k) => {
      const x = reads.get(k);
      return x === undefined || changedReadings.some((id) => x.includes(id));
    });
    if (reads.size && reached.length < order.length) {
      readingReach = true;
      which = reached;
      lines.push(readingReachLine(changedReadings, order.length, reached.length, reached.filter(isHoldout).length, order.filter((k) => !reads.has(k)).length));
    }
  }
  let decidedReach = false;
  if (r.onlyDecided.length && !readingReach) {
    // ORDER:meets is a count a worker from round 42 on records (WORKER_EXTRAS orderMeets): an older answer's log is measured.
    const meetsUnknown = (k: string) => r.onlyDecided.some((w) => w.startsWith("ORDER:")) && !plain?.extras?.get(k)?.includes("orderMeets");
    const reached = order.filter((k) => decidedIn(plain?.decisions?.get(k), plain?.details?.get(k), r.onlyDecided) || meetsUnknown(k));
    decidedReach = true;
    which = which.filter((k) => reached.includes(k));
    lines.push(decidedReachLine(r.onlyDecided, order.length, which.length, which.filter(isHoldout).length, order.filter((k) => !plain?.details?.has(k) || meetsUnknown(k)).length));
  }
  let gateReach = false;
  if (r.movedLogs !== undefined && v.patch !== undefined) {
    const moved = new Set(r.movedLogs.split(",").filter(Boolean));
    which = which.filter((k) => isHoldout(k) || moved.has(k));
    gateReach = true;
    const held = which.filter(isHoldout).length;
    lines.push(`--logs-moved-by: measured on the ${which.length - held} development log(s) whose view output the patch moved and on every hold-out (${held}, counted only), the other ${order.length - which.length} the plain tree's`);
  }
  return { which, takesPlain: reach !== null || readingReach || decidedReach || gateReach, lines };
}

/**
 * The logs whose placed hidden holds differ between two runs (HoldsSig): development logs named, each with its total,
 * units, dropped bounds and their asks on both sides; hold-outs as a count; and the run-wide sums of the dropped bounds
 * and their asks (what the own-buff holds round's 70-minute scratch probe printed). Empty when nothing differs or a
 * side recorded no holds (older code).
 */
export function holdsMovedLines(keys: readonly string[], ref: ReadonlyMap<string, HoldsSig>, now: ReadonlyMap<string, HoldsSig>, against: string, isHoldout: (k: string) => boolean): string[] {
  if (!ref.size || !now.size) return [];
  const both = keys.filter((k) => ref.has(k) && now.has(k));
  const moved = both.filter((k) => (ref.get(k) as HoldsSig).hash !== (now.get(k) as HoldsSig).hash || (ref.get(k) as HoldsSig).dropped !== (now.get(k) as HoldsSig).dropped);
  if (!moved.length) return [];
  const sum = (m: ReadonlyMap<string, HoldsSig>, f: (h: HoldsSig) => number) => both.reduce((s, k) => s + f(m.get(k) as HoldsSig), 0);
  const s = (ms: number) => (ms / 1000).toFixed(2);
  const dev = moved.filter((k) => !isHoldout(k));
  // The dropped bounds a Stagger's flatness dropped (HoldsSig.stills, round 54: the backlog-after-round-52 point 4),
  // where every log on both sides has the count (an answer kept before it reads as unknown).
  const stillsKnown = both.every((k) => (ref.get(k) as HoldsSig).stills !== undefined && (now.get(k) as HoldsSig).stills !== undefined);
  const stillsRun = stillsKnown ? ` (${sum(ref, (h) => h.stills ?? 0)} → ${sum(now, (h) => h.stills ?? 0)} inside a Stagger)` : "";
  const out = [
    `Hidden holds placed again (${against}; every clock of a fight is coupled through them, so a rule on one clock moves other operators' hits): ${moved.length} of ${both.length} logs; dropped bounds over the run ${sum(ref, (h) => h.dropped)} → ${sum(now, (h) => h.dropped)}${stillsRun}, asking ${sum(ref, (h) => h.asks).toFixed(2)} → ${sum(now, (h) => h.asks).toFixed(2)} s${moved.length > dev.length ? `; ${moved.length - dev.length} hold-out(s) among them (a count)` : ""}`,
  ];
  for (const k of dev) {
    const [a, b] = [ref.get(k) as HoldsSig, now.get(k) as HoldsSig];
    const stills = a.stills !== undefined && b.stills !== undefined ? `, ${a.stills} → ${b.stills} inside a Stagger` : "";
    out.push(`  ${idOf(k)}: total ${s(a.total)} → ${s(b.total)} s, ${a.units} → ${b.units} units${a.hash !== b.hash ? " (placed elsewhere)" : ""}, dropped bounds ${a.dropped} → ${b.dropped} (asking ${a.asks.toFixed(2)} → ${b.asks.toFixed(2)} s${stills})`);
  }
  out.push(`  (which units and bounds: \`zmdlogs holds <fixture>\` under each side, or measure --hits; a hit that moved there may be the holds', not the rule's)`);
  return out;
}

/** The measured code's identity for --plain-from: the commit and the git trees of the folders the measurement reads. */
function codeOf(commit: string): Record<string, string> {
  const rev = git(["rev-parse", `${commit}^{commit}`]);
  return { commit: rev, ...Object.fromEntries(["packages", "scripts", "fixtures"].map((d) => [d, git(["rev-parse", `${rev}:${d}`])])) };
}

/**
 * Whether an earlier run's plain tree stands for this run's (--plain-from): the same code (packages/, scripts/,
 * fixtures/ trees), readings and logs (--hits' rows a second pass fills, round 40). `codeOnly`: only the code differs (--trust-plain may
 * reuse it); `why` says what differs, folders only (a fixture's name never: hold-outs are among them).
 */
export function plainReuse(rec: PlainRecord, now: { readonly code: Readonly<Record<string, string>> | null; readonly assume: Readonly<Record<string, string>>; readonly keys: readonly string[] }): { readonly ok: boolean; readonly codeOnly: boolean; readonly why: string } {
  const same = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const other: string[] = [];
  if (!same(rec.assume, now.assume)) other.push("other --assume readings");
  if (JSON.stringify([...rec.keys].sort()) !== JSON.stringify([...now.keys].sort())) other.push("other logs");

  if (now.code === null) other.push("the measured code isn't a commit (--live)");
  const code = now.code ? ["packages", "scripts", "fixtures"].filter((d) => rec.code[d] !== now.code?.[d]) : [];
  if (code.includes("fixtures")) other.push("the fixtures differ");
  const codeWords = code.filter((d) => d !== "fixtures").map((d) => `${d}/`);
  const why = [...other, ...(codeWords.length ? [`the code in ${codeWords.join(" and ")} differs from that run's (${(rec.code["commit"] ?? "").slice(0, 9)})`] : [])];
  return { ok: why.length === 0, codeOnly: other.length === 0 && codeWords.length > 0, why: why.length ? why.join("; ") : "the same code, readings and logs" };
}

/**
 * The SP the replay's own team SP lacked at the logged casts (the snapshots' describing `sp short` / `sp short casts`
 * keys: BuffReplay.spTopUps), per scoreboard group over the logs measured: logs short, casts, SP, before → after, and
 * the development logs whose shortfall moved (round 23, the team-SP report point 1: each count was a probe replaying
 * every log). The hold-outs as their group's sums only. Nothing when neither side has the keys. Round 43 (resources):
 * the same for the ultimate energy the replay lacked at the logged ultimates after each operator's first (the
 * snapshots' `energy short` keys: BuffReplay.ultimates; `zmdlogs resources` per operator).
 */
export function spShortLines(before: Snapshots, after: Snapshots, keys: readonly string[], split: Split): string[] {
  const of = (s: Snapshots, k: string) => (k.includes("/") ? s.pending[k] : s.verified[k])?.[TOTALS_KEY];
  const kinds = [
    { amount: SP_SHORT.sp, casts: SP_SHORT.casts, unit: "SP", title: `Team SP the replay lacked at logged casts (the snapshots' sp short keys; zmdlogs replay <fixture>'s TOPUP lines), before → after:` },
    { amount: ENERGY_SHORT.energy, casts: ENERGY_SHORT.casts, unit: "energy", title: `Ultimate energy the replay lacked at logged ultimates after each operator's first (the snapshots' energy short keys; zmdlogs resources per operator), before → after:` },
  ];
  const out: string[] = [];
  for (const kind of kinds) {
    const has = (s: Snapshots) => keys.some((k) => of(s, k)?.[kind.amount] !== undefined);
    if (!has(before) && !has(after)) continue;
    const sum = (s: Snapshots, ks: readonly string[]) => {
      const xs = ks.map((k) => of(s, k)).filter((t) => t?.[kind.amount] !== undefined && t?.[kind.amount] !== null);
      return { logs: xs.length, casts: xs.reduce((a, t) => a + Number(t?.[kind.casts] ?? 0), 0), amount: xs.reduce((a, t) => a + Number(t?.[kind.amount] ?? 0), 0) };
    };
    const words = (x: ReturnType<typeof sum>) => `${x.logs} log(s), ${x.casts} cast(s), ${x.amount} ${kind.unit}`;
    out.push(kind.title);
    for (const g of GROUPS) {
      const ks = keys.filter((k) => groupOf(k, split) === g);
      if (!ks.length) continue;
      const [b, a] = [sum(before, ks), sum(after, ks)];
      const moved = g === "holdout" ? [] : ks.filter((k) => !isHoldoutKey(k, split) && of(before, k)?.[kind.amount] !== of(after, k)?.[kind.amount]);
      const names = moved.slice(0, 8).map((k) => `${basename(k).replace(/^zmdlogs-|\.json$/g, "").slice(0, 4)} ${of(before, k)?.[kind.amount] ?? 0} → ${of(after, k)?.[kind.amount] ?? 0}`);
      out.push(`  ${g}: ${words(b)} → ${words(a)}${names.length ? `; moved: ${names.join(", ")}${moved.length > names.length ? `, … ${moved.length - names.length} more` : ""}` : ""}`);
    }
  }
  return out;
}

/** How many kinds per group kindLines shows. */
const KIND_LINES = 8;

/**
 * The measured fights' one-sided landings by kind (Shares.kinds, packages/logs onesided.ts: where they sit, and where
 * they sit · nature), as the mean % of a fight's logged total per scoreboard group: gross (replay-only + |log-only|),
 * replay-only, log-only, largest gross first. The hold-outs' only view of which landings are one-sided: by kind, never
 * a log, an operator or a key (docs/design/tests.md "What a hold-out output may say"). With `before` each gross as
 * before → after. With `stage` (the log keys whose entry has the `category stage` key: packages/logs
 * fightcategory.ts), two more lines per group split by category (not the several targets): where they sit over its
 * stage fights alone, and there where they sit · flag (ShareKind.flagged, OneSided.flags: `end`, `away`, `kill`, `stop`,
 * `cut`, `next cast`; a landing with two flags in both rows; each row's share in the replay-only column) (round 53:
 * the hold-outs' stage fights err 5.6% against their kit fights' 1.5%, and hold their cast tails; a fight category is
 * an aggregate docs/accuracy.md prints).
 */
export function kindLines(s: Sides<Shares>, stage?: ReadonlySet<string>): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (![...after.values()].some((x) => x.kinds)) return [];
  type Rows = (k: ShareKind) => readonly (readonly [label: string, replay: number, log: number])[];
  const agg = (m: ReadonlyMap<string, Shares> | undefined, g: string, by: Rows, only?: ReadonlySet<string>) => {
    const xs = [...(m ?? new Map<string, Shares>())].filter(([k, x]) => groupOf(k, split) === g && x.kinds && (!only || only.has(k))).map(([, x]) => x.kinds as readonly ShareKind[]);
    const out = new Map<string, { replay: number; log: number }>();
    for (const f of xs)
      for (const k of f)
        for (const [label, replay, log] of by(k)) {
          const a = out.get(label) ?? { replay: 0, log: 0 };
          out.set(label, a);
          a.replay += replay / xs.length;
          a.log += log / xs.length;
        }
    return { n: xs.length, kinds: out };
  };
  const out = [`One-sided landings by kind (mean % of a fight's logged total: gross = replay-only + |log-only|, then replay-only / log-only; onesided.ts; zmdlogs totals --all --kinds for the development rows)${before ? `, gross ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}:`];
  const ways: [string, Rows, ReadonlySet<string>?][] = [
    ["where they sit", (k) => [[k.context, k.replay, k.log]]],
    ["where they sit · nature", (k) => [[`${k.context} · ${k.nature}`, k.replay, k.log]]],
    ...(stage
      ? ([
          ["where they sit, its stage fights", (k) => [[k.context, k.replay, k.log]], stage],
          ["where they sit · flag, its stage fights", (k) => Object.entries(k.flagged ?? {}).map(([f, v]) => [`${k.context} · ${f}`, v, 0] as const), stage],
        ] as [string, Rows, ReadonlySet<string>][])
      : []),
  ];
  for (const g of GROUPS)
    for (const [name, by, only] of ways) {
      if (only && g === "targets") continue;
      const a = agg(after, g, by, only);
      if (!a.n || !a.kinds.size) continue;
      // The hold-outs split only where each category has HOLDOUT_PART_MIN fights (accuracy.ts categoryRows' rule).
      if (only && g === "holdout" && (a.n < HOLDOUT_PART_MIN || agg(after, g, by).n - a.n < HOLDOUT_PART_MIN)) continue;
      const b = before ? agg(before, g, by, only) : undefined;
      const ranked = [...a.kinds].sort((x, y) => y[1].replay - y[1].log - (x[1].replay - x[1].log));
      const line = ([k, v]: [string, { replay: number; log: number }]) => {
        const was = b?.n ? b.kinds.get(k) : undefined;
        return `${b?.n ? `${was ? (was.replay - was.log).toFixed(2) : "0.00"} → ` : ""}${(v.replay - v.log).toFixed(2)}% (+${v.replay.toFixed(2)} / ${v.log.toFixed(2)}) ${k}`;
      };
      out.push(`  ${g}, by ${name} (${a.n} fight(s)): ${ranked.slice(0, KIND_LINES).map(line).join("; ")}`);
    }
  return out;
}

/**
 * The kept answers whose worker predates a describing extra a printer reads (round 42, the backlog-after-round-40
 * point 2: `measure --logs 9d9b --variant fight-opening=damage` printed neither the whiff nor the leave-out line, every
 * answer kept from before them, and the printers skip a missing field like an empty one): per extra, how many of the
 * slot's answers lack its field and don't name it in their MeasureAnswer.extras (null: a worker before round 42, which
 * recorded none), and that `--fresh` measures them again. The whiff verdicts: an answer with shares and no `whiff`;
 * the leave-outs, only for a run under readings (`leaveOuts`; none under the defaults): an answer of a worker before
 * round 42 without `leftOut`, which may have computed none or predate them. Counts only (hold-outs among them).
 */
export function predatesLines(shares: ReadonlyMap<string, Shares>, extras: ReadonlyMap<string, readonly string[] | null>, opts: { readonly leaveOuts: boolean }): string[] {
  const named = (k: string, extra: string) => extras.get(k)?.includes(extra) === true;
  const all = [...extras.keys()];
  const whiff = all.filter((k) => shares.has(k) && !shares.get(k)?.whiff && !named(k, "whiff")).length;
  const leftOut = opts.leaveOuts ? all.filter((k) => extras.get(k) === null && !shares.get(k)?.leftOut?.length).length : 0;
  const line = (n: number, what: string, verb: string) => `${n} of ${all.length} answer(s) ${verb} ${what}, kept from an older measure worker (the answer cache): the line above leaves them out; measure again with --fresh for them`;
  const flags = all.filter((k) => shares.get(k)?.kinds?.length && !named(k, "kindFlags")).length;
  return [...(whiff ? [line(whiff, "the whiff verdicts (round 40)", "predate")] : []), ...(flags ? [line(flags, "the one-sided kinds' flags (round 53)", "predate")] : []), ...(leftOut? [line(leftOut, "a record of whether the totals left anything out under these readings (round 40's leave-outs; workers before round 42 record no extras)", "may predate")] : [])];
}

/** How far (points of %) a development operator's mean bias must move for biasLines to name it. */
const BIAS_MOVED_POINTS = 0.05;

/**
 * The operators' signed bias on the hits they match (Shares.bias: the totals' `bias operator <id>` keys, packages/logs
 * bias.ts; round 43): per scoreboard group the operator-fights, the mean bias, the mean |bias| and how many lie beyond
 * ±2%, before → after where `before` has them; with both sides' snapshots, the development operators whose mean bias
 * moved (accuracy.ts perOperator), by name. The hold-outs as the group's one aggregate (docs/design/tests.md "What a
 * hold-out output may say": never per operator). Nothing when no fight has them (older code).
 */
export function biasLines(s: Sides<Shares>, snaps?: { readonly before: Snapshots; readonly after: Snapshots; readonly names?: ReadonlyMap<string, string> }): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (![...after.values()].some((x) => x.bias)) return [];
  const agg = (m: ReadonlyMap<string, Shares> | undefined, g: string) => {
    const xs = [...(m ?? new Map<string, Shares>())].filter(([k, x]) => groupOf(k, split) === g && x.bias).map(([, x]) => x.bias as NonNullable<Shares["bias"]>);
    const n = xs.reduce((a, x) => a + x.n, 0);
    return { n, mean: n ? xs.reduce((a, x) => a + x.sum, 0) / n : 0, abs: n ? xs.reduce((a, x) => a + x.abs, 0) / n : 0, beyond: xs.reduce((a, x) => a + x.beyond, 0) };
  };
  const sg = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(2)}%`;
  const out = [`Operator bias on the hits they match (packages/logs bias.ts: counted ÷ logged − 1 per operator-fight; mean, mean |bias|, beyond ±2%${before ? `; ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}):`];
  for (const g of GROUPS) {
    const a = agg(after, g);
    if (!a.n) continue;
    const b = before ? agg(before, g) : undefined;
    const part = (f: (x: typeof a) => string) => `${b?.n ? `${f(b)} → ` : ""}${f(a)}`;
    out.push(`  ${g} (${part((x) => String(x.n))} operator-fights): mean ${part((x) => sg(x.mean))}, mean |bias| ${part((x) => `${x.abs.toFixed(2)}%`)}, beyond ±2% ${part((x) => String(x.beyond))}`);
  }
  if (snaps) {
    const dev = (s: Snapshots) => [...allLogs(s)].filter(([k, l]) => l.group !== "holdout" && !isHoldoutKey(k, split)).map(([, l]) => l.entry);
    const [was, now] = [perOperator(dev(snaps.before)), perOperator(dev(snaps.after))];
    const moved = [...now].flatMap(([op, a]) => {
      const [p, q] = [was.get(op)?.bias?.mean, a.bias?.mean];
      return p !== undefined && q !== undefined && Math.abs(q - p) >= BIAS_MOVED_POINTS ? [{ op, p, q }] : [];
    });
    moved.sort((x, y) => Math.abs(y.q - y.p) - Math.abs(x.q - x.p));
    if (moved.length) out.push(`  development operators whose mean bias moved: ${moved.map((m) => `${snaps.names?.get(m.op) ?? m.op} ${sg(m.p)} → ${sg(m.q)}`).join(", ")}`);
  }
  if (before && ![...before.values()].some((x) => x.bias)) out.push(`  (${beforeLabel ?? "the base"}: no bias recorded, its code before round 43's \`bias operator\` key)`);
  return out;
}

/** How far (points of a fight's logged total) a development fight's whiff verdict share must move for whiffLines to name it. */
const WHIFF_MOVED_POINTS = 0.05;

/**
 * The replay-only rows by the owner's whiff verdict (Shares.whiff: onesided.ts whiffShares; round 40, the
 * backlog-after-round-36 point 3): per scoreboard group the mean share of a fight's logged total and the rows per
 * verdict (landed, whiff, undecided), before → after where `before` has them; the development fights whose verdict
 * shares moved, by their short ids. The hold-outs as the group's means and counts only (docs/design/tests.md "What a
 * hold-out output may say"). Nothing when no fight has them (older code).
 */
export function whiffLines(s: Sides<Shares>): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (![...after.values()].some((x) => x.whiff)) return [];
  const verdicts = ["landed", "whiff", "undecided"] as const;
  const agg = (m: ReadonlyMap<string, Shares> | undefined, g: string) => {
    const xs = [...(m ?? new Map<string, Shares>())].filter(([k, x]) => groupOf(k, split) === g && x.whiff).map(([, x]) => x.whiff as NonNullable<Shares["whiff"]>);
    return { n: xs.length, mean: Object.fromEntries(verdicts.map((v) => [v, xs.reduce((s, x) => s + x[v].share, 0) / (xs.length || 1)])) as Record<(typeof verdicts)[number], number>, rows: Object.fromEntries(verdicts.map((v) => [v, xs.reduce((s, x) => s + x[v].n, 0)])) as Record<(typeof verdicts)[number], number> };
  };
  const out = [`Replay-only damage by the owner's whiff verdict (onesided.ts whiffVerdict; mean % of a fight's logged total, rows summed; zmdlogs totals --all --whiffs for the development rows)${before ? `, ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}:`];
  for (const g of GROUPS) {
    const a = agg(after, g);
    if (!a.n) continue;
    const b = before ? agg(before, g) : undefined;
    const part = (v: (typeof verdicts)[number]) => `${v} ${b?.n ? `${b.mean[v].toFixed(2)} → ` : ""}${a.mean[v].toFixed(2)}% (${b?.n ? `${b.rows[v]} → ` : ""}${a.rows[v]})`;
    const moved = g === "holdout" || !b?.n ? [] : [...after].filter(([k, x]) => groupOf(k, split) === g && !isHoldoutKey(k, split) && x.whiff && before?.get(k)?.whiff && verdicts.some((v) => Math.abs((x.whiff as NonNullable<Shares["whiff"]>)[v].share - (before.get(k)?.whiff as NonNullable<Shares["whiff"]>)[v].share) > WHIFF_MOVED_POINTS));
    // Each by the verdict whose share moved most.
    const names = moved.slice(0, 8).map(([k, x]) => {
      const [was, now] = [before?.get(k)?.whiff as NonNullable<Shares["whiff"]>, x.whiff as NonNullable<Shares["whiff"]>];
      const v = [...verdicts].sort((p, q) => Math.abs(now[q].share - was[q].share) - Math.abs(now[p].share - was[p].share))[0] as (typeof verdicts)[number];
      return `${basename(k).replace(/^zmdlogs-|\.json$/g, "").slice(0, 4)} ${v} ${was[v].share.toFixed(2)} → ${now[v].share.toFixed(2)}%`;
    });
    // Of the whiffs, those the totals left out (totals-whiffs `left-out`: Shares.leftOut's `whiff`, round 49).
    const leftOut = (m: ReadonlyMap<string, Shares> | undefined) => {
      const xs = [...(m ?? new Map<string, Shares>())].filter(([k, x]) => groupOf(k, split) === g && x.whiff);
      const ws = xs.flatMap(([, x]) => x.leftOut?.filter((l) => l.reason === "whiff") ?? []);
      return ws.length ? { share: ws.reduce((s, l) => s + l.share, 0) / (xs.length || 1), rows: ws.reduce((s, l) => s + l.landings, 0) } : null;
    };
    const [lo, lb] = [leftOut(after), before ? leftOut(before) : null];
    const left = lo || lb ? `; whiffs left out of the totals ${lb || before ? `${(lb?.share ?? 0).toFixed(2)} → ` : ""}${(lo?.share ?? 0).toFixed(2)}% (${lb || before ? `${lb?.rows ?? 0} → ` : ""}${lo?.rows ?? 0})` : "";
    out.push(`  ${g} (${a.n} fight(s)${b?.n && b.n !== a.n ? `, ${b.n} before` : ""}): ${verdicts.map(part).join(", ")}${left}${names.length ? `; moved: ${names.join(", ")}${moved.length > names.length ? `, … ${moved.length - names.length} more` : ""}` : ""}`);
  }
  if (before && ![...before.values()].some((x) => x.whiff)) out.push(`  (${beforeLabel ?? "the base"}: no verdicts recorded, its answers kept from before round 40 or its code without them)`);
  return out;
}

/**
 * The time gates (Shares.gates: packages/logs gatesview.ts gateSummary; round 43, cast lengths and time gates): per
 * scoreboard group, the logged casts the replay judged against their operator's previous cast and how many came before
 * the kit's lock allowed (by cast kind), the cooldown pairs and early ones, the combo presses with the window shut;
 * before → after where `before` has them. Counts summed over the group's fights, the hold-outs' too (never per fight
 * or operator: `zmdlogs gates --all` gives the development logs per operator). Nothing when no fight has them.
 */
export function gatesLines(s: Sides<Shares>): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (![...after.values()].some((x) => x.gates)) return [];
  const kinds = ["basic", "battle", "combo", "ultimate"];
  const agg = (m: ReadonlyMap<string, Shares> | undefined, g: string) => {
    const xs = [...(m ?? new Map<string, Shares>())].filter(([k, x]) => groupOf(k, split) === g && x.gates).map(([, x]) => x.gates as NonNullable<Shares["gates"]>);
    const sum = (f: (x: NonNullable<Shares["gates"]>) => number) => xs.reduce((s, x) => s + f(x), 0);
    return {
      n: xs.length,
      lock: Object.fromEntries(kinds.map((k) => [k, { n: sum((x) => x.lock[k]?.n ?? 0), early: sum((x) => x.lock[k]?.early ?? 0) }])),
      cooldown: { n: sum((x) => x.cooldown.n), early: sum((x) => x.cooldown.early) },
      shut: { n: sum((x) => x.windowShut.n), shut: sum((x) => x.windowShut.shut) },
      // The presses with an older icon up (GateSummary.older, round 60), over the fights whose summary has them.
      older: xs.some((x) => x.older) ? Object.fromEntries(["n", ...OLDER_WHY_KEYS].map((k) => [k, sum((x) => x.older?.[k] ?? 0)])) : undefined,
    };
  };
  // Round 60 (the round-59-cooldowns report point 2): each count names its counter (docs/design/tests.md "The time-gate
  // counters"): the gates rows' own judging, not `gates --windows-in-cooldown`'s stretches nor COOLDOWN decision lines.
  const out = [`Time gates (gatesview.ts gateSummary over the gates rows: logged casts earlier than the replay's kit allows, early/judged summed over the group's fights; "cooldown early" a cast before its row's ready frame, "older icon up" the combo presses with another operator's older icon up by the least explained one, as scripts/probes/timing/combo-order.ts classes them; zmdlogs gates --all per operator for the development logs)${before ? `, ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}:`];
  for (const g of GROUPS) {
    const a = agg(after, g);
    if (!a.n) continue;
    const b = before ? agg(before, g) : undefined;
    const pair = (x: { n: number; early: number }, y?: { n: number; early: number }) => `${y && b?.n ? `${y.early}/${y.n} → ` : ""}${x.early}/${x.n}`;
    const locks = kinds.filter((k) => (a.lock[k]?.n ?? 0) > 0).map((k) => `${k} ${pair(a.lock[k] as { n: number; early: number }, b?.lock[k])}`);
    const num = (k: string, x: Record<string, number>, y?: Record<string, number>) => `${y ? `${y[k] ?? 0} → ` : ""}${x[k] ?? 0}`;
    const older = a.older ? `; older icon up ${num("n", a.older, b?.older)} (${OLDER_WHY_KEYS.filter((k) => (a.older?.[k] ?? 0) || (b?.older?.[k] ?? 0)).map((k) => `${OLDER_WHY_WORDS[k]} ${num(k, a.older as Record<string, number>, b?.older)}`).join(", ")})` : "";
    out.push(`  ${g} (${a.n} fight(s)): lock ${locks.join(", ")}; cooldown early ${pair(a.cooldown, b?.cooldown)}; combo window shut ${pair({ n: a.shut.n, early: a.shut.shut }, b ? { n: b.shut.n, early: b.shut.shut } : undefined)}${older}`);
  }
  if (before && ![...before.values()].some((x) => x.gates)) out.push(`  (${beforeLabel ?? "the base"}: no time gates recorded, its answers kept from before round 43 or its code without them)`);
  return out;
}

/** GateSummary.older's classes in order (gatesview.ts OLDER_WHY, then `unknown`: a row kept without them), and their words. */
export const OLDER_WHY_KEYS = ["pressed", "slow-down", "cooldown", "other", "unknown"] as const;
const OLDER_WHY_WORDS: Readonly<Record<string, string>> = { pressed: "a pressed window's", "slow-down": "inside one slow-down", cooldown: "opened inside its cooldown", other: "other", unknown: "unclassed" };

/**
 * A development log's combo presses with an older icon up, as `<class>:<older operator>` per older icon of its least
 * explained class (SlotAnswers.olderIcons; gatesview.ts leastExplained, PressIcons.why), from its answer's view records;
 * undefined where the answer has no records (a hold-out, an older worker) or its rows predate PressIcons.why.
 */
export function olderIconsOf(records: { readonly gates?: readonly Pick<GateRow, "icons">[] } | undefined): string[] | undefined {
  const rows = records?.gates;
  if (!rows || rows.some((r) => r.icons?.older.length && !r.icons.why)) return undefined;
  return rows.flatMap((r) => {
    const why = leastExplained(r.icons);
    return why && r.icons ? r.icons.older.filter((_, i) => r.icons?.why?.[i] === why).map((op) => `${why}:${op}`) : [];
  });
}

/**
 * Under the Time gates lines: the development logs' older icons up at a press by class and the older icon's operator,
 * before → after, the pairs that moved (round 60, the round-59-combo-windows report point 1: Liino's "other" 18 → 1
 * took a scratch parser of combo-order.ts --list); the hold-outs never (their records aren't kept). Nothing where
 * neither side kept them or none moved.
 */
export function olderIconLines(s: Sides<readonly string[]>, names: ReadonlyMap<string, string> = new Map()): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (!before) return [];
  const tally = (m: ReadonlyMap<string, readonly string[]>) => {
    const t = new Map<string, number>();
    for (const [k, xs] of m) if (!isHoldoutKey(k, split) && before.has(k) && after.has(k)) for (const x of xs) t.set(x, (t.get(x) ?? 0) + 1);
    return t;
  };
  const [a, b] = [tally(after), tally(before)];
  const moved = [...new Set([...a.keys(), ...b.keys()])].filter((x) => (a.get(x) ?? 0) !== (b.get(x) ?? 0));
  if (!moved.length) return [];
  const byWhy = OLDER_WHY_KEYS.flatMap((why) => {
    const xs = moved.filter((x) => x.startsWith(`${why}:`)).sort();
    return xs.length ? [`${OLDER_WHY_WORDS[why]} ${xs.map((x) => { const op = x.slice(why.length + 1); return `${names.get(op) ?? op} ${b.get(x) ?? 0} → ${a.get(x) ?? 0}`; }).join(", ")}`] : [];
  });
  return [`  development older icons up at a press, by class and the older icon's operator (${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}, the ones that moved, from the logs' kept gates records): ${byWhy.join("; ")}`];
}

/**
 * A development log's combo presses with the window shut (SlotAnswers.shutPresses), each by its row's key
 * (gatesview.ts GateRow.key, `<operator>@<frame>`; gateRowKey for a row kept before round 58), from its answer's view
 * records (MeasureAnswer.records.gates: GateRow, `window` false); undefined where the answer has no records (a
 * hold-out, an older worker).
 */
export function shutPressesOf(records: { readonly gates?: readonly Pick<GateRow, "key" | "kind" | "operator" | "frame" | "window">[] } | undefined): string[] | undefined {
  return records?.gates?.filter((r) => r.kind === "combo" && r.window === false).map((r) => r.key ?? gateRowKey(r));
}

/** The most presses shutPressLines names before it counts the rest. */
export const SHUT_PRESSES_LISTED = 20;

/**
 * Under the Time gates lines: each development log's combo press the change turned shut or open, as log, time and
 * operator, at most SHUT_PRESSES_LISTED, then a count (round 56, the round-55-typhoeus-team report point 6: which
 * presses a window edge decides took two `zmdlogs gates --all` runs and a diff of their lines). From the view records
 * the answers keep for the development logs only; a hold-out is never named (isHoldoutKey; it has no records anyway),
 * its group stays the counts of gatesLines. Nothing where neither side kept records or no press moved.
 */
export function shutPressLines(s: Sides<readonly string[]>, names: ReadonlyMap<string, string> = new Map()): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  if (!before) return [];
  const moved: { key: string; press: string; to: "shut" | "open" }[] = [];
  for (const [k, now] of [...after].sort(([a], [b]) => a.localeCompare(b))) {
    if (isHoldoutKey(k, split)) continue;
    const was = before.get(k);
    if (!was) continue;
    const [w, n] = [new Set(was), new Set(now)];
    for (const p of now) if (!w.has(p)) moved.push({ key: k, press: p, to: "shut" });
    for (const p of was) if (!n.has(p)) moved.push({ key: k, press: p, to: "open" });
  }
  if (!moved.length) return [];
  moved.sort((a, b) => a.key.localeCompare(b.key) || Number(a.press.split("@")[1]) - Number(b.press.split("@")[1]));
  const count = (to: string) => moved.filter((m) => m.to === to).length;
  return [
    `  development combo presses whose window turned (${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}, from the logs' kept gates records): ${count("shut")} shut, ${count("open")} open${moved.length > SHUT_PRESSES_LISTED ? `; the first ${SHUT_PRESSES_LISTED}` : ""}:`,
    ...moved.slice(0, SHUT_PRESSES_LISTED).map((m) => {
      const [op, frame] = m.press.split("@") as [string, string];
      return `    ${basename(m.key).replace(/^zmdlogs-|\.json$/g, "").slice(0, 4)} ${(Number(frame) / FPS).toFixed(2)} s ${names.get(op) ?? op}: ${m.to === "shut" ? "open → shut" : "shut → open"}`;
    }),
    ...(moved.length > SHUT_PRESSES_LISTED ? [`    … ${moved.length - SHUT_PRESSES_LISTED} more`] : []),
  ];
}

/**
 * The replay-only landings the totals left out by their damage alone (Shares.leftOut: TotalsComparison.leftOut, a
 * reading such as fight-opening `damage`; round 40, the backlog-after-round-36 point 2: measure's kind table counted
 * the one-sided landings, not what the totals leave out, so a leave-out reading moved the totals with no line saying
 * where): per scoreboard group and reason, the mean share of a fight's logged total, the landings and the fights with
 * any, before → after; the development fights by their short ids, the hold-outs as the group's means and counts only.
 * Nothing when neither side left anything out (every run under the default readings).
 */
export function leftOutLines(s: Sides<Shares>): string[] {
  const { after, split, before, beforeLabel, afterLabel } = s;
  const any = (m: ReadonlyMap<string, Shares> | undefined) => [...(m ?? new Map<string, Shares>()).values()].some((x) => x.leftOut?.length);
  if (!any(after) && !any(before)) return [];
  const agg = (m: ReadonlyMap<string, Shares> | undefined, g: string) => {
    const xs = [...(m ?? new Map<string, Shares>())].filter(([k]) => groupOf(k, split) === g);
    const out = new Map<string, { share: number; landings: number; fights: number }>();
    for (const [, x] of xs)
      for (const l of x.leftOut ?? []) {
        const a = out.get(l.reason) ?? { share: 0, landings: 0, fights: 0 };
        out.set(l.reason, a);
        a.share += l.share / xs.length;
        a.landings += l.landings;
        a.fights++;
      }
    return { n: xs.length, reasons: out };
  };
  const out = [`Left out of the totals by their damage alone, their effects kept (enginecheck.ts totalsLeaveOuts; mean % of a fight's logged total, landings and fights summed; zmdlogs totals <fixture> for one fight)${before ? `, ${beforeLabel ?? "base"} → ${afterLabel ?? "measured"}` : ""}:`];
  for (const g of GROUPS) {
    const [a, b] = [agg(after, g), agg(before, g)];
    if (!a.n) continue;
    for (const reason of [...new Set([...a.reasons.keys(), ...b.reasons.keys()])].sort()) {
      const [x, y] = [a.reasons.get(reason) ?? { share: 0, landings: 0, fights: 0 }, b.reasons.get(reason)];
      const fights = g === "holdout" ? [] : [...after].filter(([k, s]) => groupOf(k, split) === g && !isHoldoutKey(k, split) && s.leftOut?.some((l) => l.reason === reason)).map(([k, s]) => `${basename(k).replace(/^zmdlogs-|\.json$/g, "").slice(0, 4)} ${(s.leftOut?.find((l) => l.reason === reason)?.share ?? 0).toFixed(2)}%`);
      out.push(`  ${g}, ${reason}: ${before ? `${(y?.share ?? 0).toFixed(2)} → ` : ""}${x.share.toFixed(2)}% (${before ? `${y?.landings ?? 0} → ` : ""}${x.landings} landing(s) in ${before ? `${y?.fights ?? 0} → ` : ""}${x.fights} fight(s))${fights.length ? `: ${fights.slice(0, 8).join(", ")}${fights.length > 8 ? `, … ${fights.length - 8} more` : ""}` : ""}`);
    }
  }
  return out;
}

/** How far a fight's |total error| must rise and its one-sided gross fall (points of its logged total) for offsetLines. */
export const OFFSET_UNDONE_POINTS = 0.1;

/**
 * The development fights whose |total error| rose while their one-sided gross (replay-only + |log-only|) fell (round
 * 27, the shielded-slugs report point 3: 7b54's +2.7 → −5.9% was its shielded replay-only landings, rightly uncounted,
 * no longer offsetting its log-only twins, found by hand sums of `totals --json`): per such fight the replay-only kind
 * that fell most and the log-only kind it had offset (the largest left), from the two runs' one-sided kinds (where a
 * side has none, the snapshots' share keys: the replay-only and log-only totals, snapshots.ts's caller). A rule
 * that is right but exposes another error reads as "worse" otherwise. Development logs only: a hold-out's kinds are a
 * split of its change by mechanism (docs/design/tests.md "What a hold-out output may say"), so none is printed.
 * Also imported by scripts/snapshots.ts (tests/measure-importers.test.ts).
 */
export function offsetLines(after: ReadonlyMap<string, Shares>, split: Split, before: ReadonlyMap<string, Shares>): string[] {
  const kindOf = (k: ShareKind) => `${k.context} · ${k.nature}`;
  const sum = (kinds: readonly ShareKind[] | undefined, side: "replay" | "log") => {
    const out = new Map<string, number>();
    for (const k of kinds ?? []) out.set(kindOf(k), (out.get(kindOf(k)) ?? 0) + k[side]);
    return out;
  };
  const out: string[] = [];
  for (const [key, a] of after) {
    if (isHoldoutKey(key, split)) continue;
    const b = before.get(key);
    if (!b) continue;
    const gross = (x: Shares) => x.replayOnly - x.logOnly;
    if (!(Math.abs(a.error) > Math.abs(b.error) + OFFSET_UNDONE_POINTS && gross(a) < gross(b) - OFFSET_UNDONE_POINTS)) continue;
    const head = `  ${key}: |error| ${Math.abs(b.error).toFixed(1)} → ${Math.abs(a.error).toFixed(1)}% while its one-sided gross fell ${gross(b).toFixed(1)} → ${gross(a).toFixed(1)}%: offset undone`;
    // Without kinds (the snapshots' share keys: scripts/snapshots.ts, round 35, the round-37-several-targets report
    // point 2): the sides' totals, the side that shrank most no longer offsetting the other (7b54's log-only twins
    // counted, −8.2 → −1.4%, its replay-only 6.8% left).
    if (!b.kinds || !a.kinds) {
      const [replayFell, logFell] = [b.replayOnly - a.replayOnly, a.logOnly - b.logOnly];
      if (replayFell >= logFell && replayFell > OFFSET_UNDONE_POINTS && a.logOnly < -OFFSET_UNDONE_POINTS) out.push(`${head}: replay-only ${b.replayOnly.toFixed(1)} → ${a.replayOnly.toFixed(1)}% no longer offsets log-only ${a.logOnly.toFixed(1)}%`);
      else if (logFell > replayFell && logFell > OFFSET_UNDONE_POINTS && a.replayOnly > OFFSET_UNDONE_POINTS) out.push(`${head}: log-only ${b.logOnly.toFixed(1)} → ${a.logOnly.toFixed(1)}% no longer offsets replay-only ${a.replayOnly.toFixed(1)}%`);
      continue;
    }
    const [rb, ra] = [sum(b.kinds, "replay"), sum(a.kinds, "replay")];
    const fell = [...rb].map(([k, v]) => [k, (ra.get(k) ?? 0) - v] as const).sort((x, y) => x[1] - y[1])[0];
    const logged = [...sum(a.kinds, "log")].sort((x, y) => x[1] - y[1])[0];
    if (!fell || fell[1] >= 0 || !logged || logged[1] >= 0) continue;
    out.push(`${head}: replay-only ${fell[0]} ${fell[1].toFixed(2)} points no longer offsets log-only ${logged[0]} ${logged[1].toFixed(2)}`);
  }
  return out.length ? [`Fights worse only by an offset undone (|total error| up, one-sided gross down; development logs only: a rule that is right can expose another error):`, ...out] : [];
}

/**
 * The moved hold-outs' replay decisions (MeasureAnswer.decisions) as net changes per kind, summed per direction (round
 * 18, the placement-cases report point 2: a data-right change cost one hold-out 23 plain and nothing said whether a
 * replay rule acted there): "worse (1): JUMPDROP −3, MADE +1". Kinds and counts only, never a log. Nothing where no
 * hold-out moved; a direction whose hold-outs lack a side says so.
 */
export function decisionLines(moved: readonly { readonly direction: string; readonly before: DecisionCounts | undefined; readonly after: DecisionCounts | undefined }[], against = "against the reference"): string[] {
  if (!moved.length) return [];
  const by = new Map<string, { n: number; missing: number; net: Map<string, number> }>();
  for (const m of moved) {
    const d = by.get(m.direction) ?? { n: 0, missing: 0, net: new Map<string, number>() };
    by.set(m.direction, d);
    d.n++;
    if (!m.before || !m.after) {
      d.missing++;
      continue;
    }
    for (const k of new Set([...Object.keys(m.before), ...Object.keys(m.after)])) d.net.set(k, (d.net.get(k) ?? 0) + (m.after[k] ?? 0) - (m.before[k] ?? 0));
  }
  const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
  const out = [`The moved hold-outs' replay decisions, ${against} (zmdlogs decisions' kinds: net change per kind, summed per direction; counts only):`];
  for (const [dir, d] of by) {
    const parts = [...d.net].filter(([, n]) => n !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k, n]) => `${k} ${signed(n)}`);
    out.push(`  ${dir} (${d.n}): ${parts.length ? parts.join(", ") : "no decision kind's count moved"}${d.missing ? ` (${d.missing} without decisions on a side: that commit's code has none)` : ""}`);
  }
  return out;
}


/** One moved log's undecided rolls on the reference's code and the measured code (absent: not measured there, or that code records none). */
export interface RollSides {
  readonly key: string;
  readonly ref?: Rolls | undefined;
  readonly now?: Rolls | undefined;
}

/**
 * The moved logs whose chance outcomes the log doesn't decide were re-dealt (round 26, the Purrchena report point 1: a
 * placement rule that removed one cast re-dealt every later Prezzie roll of seed 1's stream, and the measure's −31
 * plain was read as the rule's effect; at seeds 7 and 13 it was +1 and −30 the other way): a line per development log
 * whose undecided rolls' sequence differs between the two codes, those with rolls but no reference side apart, and the
 * moved hold-outs as a count only. Nothing where no moved log has an undecided roll.
 */
export function rerolledLines(dev: readonly RollSides[], hold: readonly RollSides[], labels: Pick<Sides<Rolls>, "beforeLabel" | "afterLabel">): string[] {
  const against = labels.beforeLabel ?? "the reference";
  const afterLabel = labels.afterLabel ?? "measured";
  const rolls = (s: RollSides) => (s.ref?.n ?? 0) + (s.now?.n ?? 0) > 0;
  const differs = (s: RollSides) => s.ref !== undefined && s.now !== undefined && s.ref.hash !== s.now.hash;
  const devRolled = dev.filter(rolls);
  const holdRolled = hold.filter(rolls);
  if (!devRolled.length && !holdRolled.length) return [];
  const out = [`Rolls the log doesn't decide (seed 1's chance stream: a draw added or removed before one re-deals every later one), on the moved logs, ${against} → ${afterLabel}:`];
  for (const s of devRolled.filter(differs)) {
    const id = idOf(s.key).replace(/^zmdlogs-/, "");
    out.push(`  ${s.key}: re-dealt (${s.ref?.n} → ${s.now?.n} undecided draws, not the same outcomes): its move may be the rolls, not the change (\`node scripts/cli-ab.ts <ref> -- zmdlogs decisions ${id.slice(0, 4)} --kind ROLL\` lists both sides')`);
  }
  const same = devRolled.filter((s) => s.ref !== undefined && s.now !== undefined && !differs(s));
  if (same.length) out.push(`  ${same.length} moved development log(s) with undecided rolls dealt as before: ${same.map((s) => idOf(s.key).replace(/^zmdlogs-/, "").slice(0, 4)).join(", ")}`);
  const open = devRolled.filter((s) => s.ref === undefined || s.now === undefined);
  if (open.length) out.push(`  ${open.length} moved development log(s) with undecided rolls not compared (no reference side measured: --base <ref>, or --hits): ${open.map((s) => idOf(s.key).replace(/^zmdlogs-/, "").slice(0, 4)).join(", ")}`);
  if (holdRolled.length) out.push(`  hold-outs: ${holdRolled.filter(differs).length} of the ${holdRolled.length} moved with undecided rolls re-dealt (counts only)`);
  return out;
}

/** Whether a --variant entry is a --variant-patch's `patch:<file>` (measureOptions adds them). */
export const isPatchEntry = (x: string) => x.startsWith("patch:");

/** The checks of --set (and a --variant's sets) on the working tree, before the run queues: each declaration found once. */
export function setsProblem(values: { readonly set: readonly string[]; readonly variant: readonly string[] }, root = ROOT): string | null {
  for (const x of [...values.set, ...values.variant.flatMap((v) => v.split(",")).filter(isSetEntry)]) {
    try {
      const e = parseSet(x);
      const path = join(root, e.file);
      if (!existsSync(path)) return `measure: --set ${x}: no file ${e.file}`;
      applySets(e.file, readFileSync(path, "utf8"), [e]);
    } catch (err) {
      return `measure: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  return null;
}

/** One hunk of a unified diff: its file, the file's header lines, the hunk's text, its `split:<name>` marker, a label. */
export interface DiffHunk {
  readonly file: string;
  readonly header: string;
  readonly text: string;
  readonly marker?: string;
  readonly label: string;
}

/**
 * A unified diff's hunks (`git diff` output): per file its header (diff --git … +++ b/…) and each `@@` hunk; a file
 * section with no hunk (binary, a mode change) is one hunk of its own. A hunk's marker is the first `split:<name>` on
 * one of its changed lines (a comment the author puts there: the hunks of one rule measured as one part).
 */
export function diffHunks(diff: string): DiffHunk[] {
  const out: DiffHunk[] = [];
  const sections = diff.split(/^(?=diff --git )/m).filter((x) => x.startsWith("diff --git "));
  for (const sec of sections) {
    const lines = sec.replace(/\n$/, "").split("\n");
    const file = /^diff --git a\/(.+?) b\//.exec(lines[0] as string)?.[1] ?? "?";
    const first = lines.findIndex((l) => l.startsWith("@@"));
    if (first < 0) {
      out.push({ file, header: lines.join("\n"), text: "", label: file });
      continue;
    }
    const header = lines.slice(0, first).join("\n");
    let cur: string[] = [];
    const flush = () => {
      if (!cur.length) return;
      const marker = cur.slice(1).find((l) => /^[-+]/.test(l) && /\bsplit:[\w.-]+/.test(l))?.match(/\bsplit:([\w.-]+)/)?.[1];
      const at = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(cur[0] as string)?.[1] ?? "?";
      out.push({ file, header, text: cur.join("\n"), ...(marker ? { marker } : {}), label: `${file}:${at}` });
      cur = [];
    };
    for (const l of lines.slice(first)) {
      if (l.startsWith("@@")) flush();
      cur.push(l);
    }
    flush();
  }
  return out;
}

/** The most parts --split hunks measures (each about one measure of the moved logs): more needs markers or --only. */
export const MAX_HUNK_PARTS = 24;

/**
 * --split hunks' parts: the hunks of one marker together, every other hunk alone; with `only` (comma-separated path
 * prefixes) only those files' hunks apart, every other file's together as "the rest". Hold-out fixtures are one part,
 * named by their count. Each part's patch: its files' headers with their hunks.
 */
export function hunkParts(hunks: readonly DiffHunk[], only?: string): { readonly label: string; readonly patch: string }[] {
  const ps = only?.split(",").map((p) => p.trim()).filter(Boolean);
  const apart = (f: string) => !ps || ps.some((p) => f === p || f.startsWith(p));
  const parts = new Map<string, { label: string; hunks: DiffHunk[] }>();
  const add = (key: string, label: string, h: DiffHunk) => {
    const p = parts.get(key) ?? { label, hunks: [] };
    p.hunks.push(h);
    parts.set(key, p);
  };
  for (const h of hunks) {
    if (h.file.startsWith("fixtures/holdout/")) add("holdout", "", h);
    else if (!apart(h.file)) add("rest", "", h);
    else if (h.marker) add(`marker:${h.marker}`, `split:${h.marker}`, h);
    else add(`hunk:${h.label}`, h.label, h);
  }
  const holdFiles = new Set(parts.get("holdout")?.hunks.map((h) => h.file) ?? []).size;
  const restFiles = new Set(parts.get("rest")?.hunks.map((h) => h.file) ?? []).size;
  if (parts.has("holdout")) (parts.get("holdout") as { label: string }).label = `fixtures/holdout/ (${holdFiles} file(s))`;
  if (parts.has("rest")) (parts.get("rest") as { label: string }).label = `the rest (${restFiles} file(s))`;
  const patchOf = (hs: readonly DiffHunk[]) => {
    const byFile = new Map<string, DiffHunk[]>();
    for (const h of hs) byFile.set(h.file, [...(byFile.get(h.file) ?? []), h]);
    return [...byFile.values()].map((fh) => [(fh[0] as DiffHunk).header, ...fh.map((h) => h.text).filter(Boolean)].join("\n")).join("\n") + "\n";
  };
  const out = [...parts.values()].map((p) => ({ label: p.label, patch: patchOf(p.hunks) }));
  if (out.length > MAX_HUNK_PARTS) throw new Error(`--split hunks: ${out.length} parts, over ${MAX_HUNK_PARTS} (each about a measure of the moved logs): mark the hunks of one rule with a \`split:<name>\` comment, or name the files with --only`);
  return out;
}

/** `<id>=<reading>` pairs as readings (--assume, --variant). */
/**
 * The readings of --assume and --variant checked against the kits' and the engine's registered assumptions (a
 * misspelt id or reading fails here, before the queue, not after it). Loads the game data: seconds.
 */
export async function readingsProblem(values: { readonly assume: readonly string[]; readonly variant: readonly string[] }): Promise<string | null> {
  const list = [...values.assume, ...values.variant.flatMap((x) => x.split(",")).filter((x) => !isSetEntry(x) && !isPatchEntry(x))];
  if (!list.length) return null;
  const [{ loadGameData }, { allAssumptions, readingProblem }] = await Promise.all([import("@efsim/data"), import("@efsim/engine")]);
  const known = allAssumptions(loadGameData());
  for (const [id, reading] of list.map((x) => Object.entries(parseReadings([x]))[0] as [string, string])) {
    // A timer reading's free value inside its numeric range is a reading too (round 68: EngineAssumption.numeric); the
    // engine's one check (round 70, the round-68-engine report point 2, agent E's: a note).
    const problem = readingProblem(known, id, reading);
    if (problem) return `measure: ${problem}`;
  }
  return null;
}

function parseReadings(list: readonly string[]): Record<string, string> {
  return Object.fromEntries(list.map((a) => {
    const [id, reading] = a.split("=");
    if (!id || !reading) throw new Error(`--assume / --variant take <id>=<reading> (got ${a})`);
    return [id, reading];
  }));
}

/**
 * The commit whose code wrote the verdict snapshots `ref` has: the last commit at or before it that changed
 * tests/snapshots/, and how many code files changed from it to `ref` (docs, Markdown and snapshots aside).
 */
function snapshotWriter(ref: string): { readonly commit: string; readonly changed: number } {
  const commit = git(["log", "-1", "--format=%H", ref, "--", "tests/snapshots/"]) || git(["rev-parse", `${ref}^{commit}`]);
  return { commit, changed: codeFilesChanged(commit, ref) };
}

/** How many code files differ between two commits (docs, Markdown and snapshots aside). */
function codeFilesChanged(from: string, to: string): number {
  return git(["diff", "--name-only", from, to]).split("\n").filter((f) => f && !f.startsWith("docs/") && !f.startsWith("tests/snapshots/") && !f.endsWith(".md")).length;
}

/** The merge base of `ref` and main, with how many code files changed from the snapshots' writer to it; null without a main. */
function mainBase(ref: string, writer: string): { readonly commit: string; readonly changedFromWriter: number } | null {
  const r = spawnSync("git", ["merge-base", ref, "main"], { cwd: ROOT, encoding: "utf8" });
  const commit = r.status === 0 ? r.stdout.trim() : "";
  return commit ? { commit, changedFromWriter: codeFilesChanged(writer, commit) } : null;
}

/**
 * The reference of a measure that names none (no --base, --against, --at; alesh-rare-fin report point 1: the first
 * measure of a task, against snapshots 51 code files older than main's code, mixed main's unmeasured merges into the
 * task's change, and only a second measure with --base gave the change alone). The snapshots at `against` when its own
 * code wrote them, or when they are the code's own at the merge base with main (the branch's commits are then the change
 * measured); otherwise the merge base's code, measured as --base (a base run: the measure's CPU doubles, the price of a
 * first measure that means what it says). `--against-snapshots` keeps the snapshots (referenceNote then says so).
 */
export function defaultReference(against: string, writer: { readonly commit: string; readonly changed: number }, base: { readonly commit: string; readonly changedFromWriter: number } | null, short: (ref: string) => string = (r) => r.slice(0, 9)): { readonly base?: string; readonly lines: readonly string[] } {
  if (!writer.changed) return { lines: [] };
  if (!base) return { lines: referenceNote(against, writer, short) };
  if (!base.changedFromWriter) return { lines: [`Reference: the snapshots at ${against} are the code's own at the merge base with main (${short(base.commit)}; written by ${short(writer.commit)}): the comparison is this branch's change.`] };
  return { base: base.commit, lines: [`Reference: the snapshots at ${against} were written by ${short(writer.commit)}'s code, and ${base.changedFromWriter} code file(s) changed from it to the merge base with main: that commit's code (${short(base.commit)}) is measured as --base, so the comparison is this branch's and tree's change alone (--against-snapshots compares with the snapshots instead).`] };
}

/**
 * The summary's first line when the snapshots at `against` weren't written by its own code (snapshotWriter): the
 * comparison then holds every code commit since the snapshots' too, which a reader takes for this tree's change alone.
 */
export function referenceNote(against: string, writer: { readonly commit: string; readonly changed: number }, short: (ref: string) => string = (r) => r.slice(0, 9)): string[] {
  if (!writer.changed) return [];
  return [`Reference: the snapshots at ${against} were written by ${short(writer.commit)}'s code, and ${writer.changed} code file(s) changed since: the comparison holds those changes too. \`--base ${against}\` measures this code against ${against}'s code alone.`];
}

/** Files a split leaves out: they change no measured code (docs, Markdown, the snapshots, tests). */
const NOT_CODE = (f: string) => f.startsWith("docs/") || f.endsWith(".md") || f.startsWith("tests/");

/**
 * --split files: the changed files in parts: each `--group` value (comma-separated path prefixes) one part of the
 * files under them, every other file a part of its own; files that change no measured code (NOT_CODE) left out.
 * Hold-out fixtures are one part, named by their count only. With `only` (--only a,b: comma-separated path prefixes),
 * two parts: the files under them and every other code file (0c14-and-operator-curve report point 4: which of two files
 * moved 9c6e took five parts, 35 minutes).
 */
export function splitGroups(files: readonly string[], groups: readonly string[], only?: string, links: readonly (readonly string[])[] = []): { readonly label: string; readonly files: readonly string[] }[] {
  const code = files.filter((f) => !NOT_CODE(f));
  if (only !== undefined) {
    const ps = only.split(",").map((p) => p.trim()).filter(Boolean);
    const named = code.filter((f) => ps.some((p) => f === p || f.startsWith(p)));
    const rest = code.filter((f) => !named.includes(f));
    if (!named.length) throw new Error(`--only ${only}: no changed code file under it (changed: ${code.filter((f) => !f.startsWith("fixtures/holdout/")).join(", ") || "none"})`);
    const restLabel = rest.some((f) => f.startsWith("fixtures/holdout/")) ? `the rest (${rest.filter((f) => !f.startsWith("fixtures/holdout/")).length} file(s), hold-out fixtures among them)` : `the rest (${rest.length} file(s))`;
    return [{ label: ps.join(", "), files: named }, ...(rest.length ? [{ label: restLabel, files: rest }] : [])];
  }
  const prefixes = groups.map((g) => g.split(",").map((p) => p.trim()).filter(Boolean));
  const out: { label: string; files: string[] }[] = prefixes.map((ps) => ({ label: ps.join(", "), files: [] }));
  const hold: string[] = [];
  const alone: { label: string; files: string[] }[] = [];
  // Files linked by a new export (importLinks), none of them under a --group: one part, its files named.
  const linked = new Map<string, { label: string; files: string[] }>();
  for (const f of code) {
    const g = prefixes.findIndex((ps) => ps.some((p) => f === p || f.startsWith(p.endsWith("/") ? p : `${p}/`) || f.startsWith(p)));
    if (g >= 0) (out[g] as { files: string[] }).files.push(f);
    else if (f.startsWith("fixtures/holdout/")) hold.push(f);
    else {
      const link = links.find((l) => l.includes(f));
      if (!link) {
        alone.push({ label: f, files: [f] });
        continue;
      }
      const key = link.join("|");
      const part = linked.get(key) ?? { label: "", files: [] };
      part.files.push(f);
      linked.set(key, part);
      if (part.files.length === 1) alone.push(part);
    }
  }
  for (const part of linked.values()) part.label = part.files.length > 1 ? `${part.files.join(" + ")} (linked by a new export)` : (part.files[0] as string);
  return [...out.filter((g) => g.files.length), ...alone, ...(hold.length ? [{ label: `fixtures/holdout/ (${hold.length} file(s))`, files: hold }] : [])];
}

/** The names a TypeScript text exports by declaration (export function / const / class / interface / type / enum), and from `export { … }`. */
export function exportedNames(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1] as string);
  for (const m of text.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) for (const n of (m[1] as string).split(",")) {
    const name = n.trim().split(/\s+as\s+/).pop()?.replace(/^type\s+/, "").trim();
    if (name) out.add(name);
  }
  return out;
}

/** A TypeScript text's named imports: each with the module specifier it comes from. */
export function importedNames(text: string): { readonly from: string; readonly names: readonly string[] }[] {
  return [...text.matchAll(/^import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/gm)].map((m) => ({
    from: m[2] as string,
    names: (m[1] as string).split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]?.trim() ?? "").filter(Boolean),
  }));
}

/**
 * The changed TypeScript files that can't be measured apart (round 16, the slots-and-paths report point 3: a new
 * export in paths.ts used by drivers.ts, timeline.ts and castassembly.ts made three parts "not measured alone", and
 * the `--group` the message named a second run): a file importing a name another changed file adds (exported at the
 * code, not at the base) is linked to it, through a relative import or a package's (`@efsim/<pkg>`: any changed file
 * under packages/<pkg>/src/ adding it). The linked sets, each of two or more files, sorted.
 */
export function importLinks(files: readonly { readonly path: string; readonly text: string; readonly baseText: string | null }[]): string[][] {
  const ts = files.filter((f) => f.path.endsWith(".ts"));
  const added = new Map(ts.map((f) => {
    const before = f.baseText === null ? new Set<string>() : exportedNames(f.baseText);
    return [f.path, new Set([...exportedNames(f.text)].filter((n) => !before.has(n)))] as const;
  }));
  const parent = new Map(ts.map((f) => [f.path, f.path]));
  const find = (x: string): string => {
    const p = parent.get(x) as string;
    return p === x ? x : find(p);
  };
  const unite = (a: string, b: string) => parent.set(find(a), find(b));
  for (const f of ts) {
    for (const imp of importedNames(f.text)) {
      const pkg = /^@efsim\/([a-z]+)/.exec(imp.from)?.[1];
      const targets = imp.from.startsWith(".") ? ts.filter((t) => t.path === resolve("/", dirname(f.path), imp.from).slice(1)) : pkg ? ts.filter((t) => t.path.startsWith(`packages/${pkg}/src/`)) : [];
      for (const t of targets) if (t.path !== f.path && imp.names.some((n) => added.get(t.path)?.has(n))) unite(f.path, t.path);
    }
  }
  const sets = new Map<string, string[]>();
  for (const f of ts) sets.set(find(f.path), [...(sets.get(find(f.path)) ?? []), f.path]);
  return [...sets.values()].filter((s) => s.length > 1).map((s) => s.sort());
}

/**
 * The lines of a split: per part its compare() against what it starts from, then the logs the whole change moved that
 * no part moved alone, and those a part moved that the whole left as they were (parts that act together); hold-outs
 * as counts only.
 */
export function splitLines(parts: readonly { readonly label: string; readonly from: Snapshots; readonly to: Snapshots }[], before: Snapshots, whole: Snapshots): string[] {
  const out: string[] = [];
  const movedBy = (a: Snapshots, b: Snapshots) => {
    const [x, y] = [allLogs(a), allLogs(b)];
    return new Set([...y].filter(([k, l]) => { const w = x.get(k); return !w || direction(w.entry, l.entry) !== "same"; }).map(([k]) => k));
  };
  const wholeMoved = movedBy(before, whole);
  const anyPart = new Set<string>();
  // allLogs keys a hold-out as under pending/ (its key before 2026-11-16): its group says it is one (round 18: by the key
  // alone, a hold-out moved by the whole change and by no part was named among the logs "by no part alone").
  const held = new Set([...allLogs(before), ...allLogs(whole), ...parts.flatMap((p) => [...allLogs(p.to)])].filter(([, l]) => l.group === "holdout").map(([k]) => k));
  const isHeld = (k: string) => isHoldout(k) || isHoldoutKey(k, before.split) || isHoldoutKey(k, whole.split) || held.has(k);
  // The hold-outs the whole change moved, by direction: per part, how many it moves the same way alone (counts only,
  // round 18, the replay-only report point 1: "the hold-out the whole change made worse is this part's" is a count).
  const dirOf = (a: Snapshots, b: Snapshots, k: string) => {
    const [x, y] = [allLogs(a).get(k), allLogs(b).get(k)];
    return x && y ? direction(x.entry, y.entry) : "new";
  };
  const heldWhole = [...wholeMoved].filter(isHeld).map((k) => [k, dirOf(before, whole, k)] as const);
  const heldLine = (p: { readonly from: Snapshots; readonly to: Snapshots }): string[] => {
    if (!heldWhole.length) return [];
    const by = new Map<string, { n: number; same: number }>();
    for (const [k, d] of heldWhole) {
      const x = by.get(d) ?? { n: 0, same: 0 };
      by.set(d, x);
      x.n++;
      if (dirOf(p.from, p.to, k) === d) x.same++;
    }
    return [`  of the hold-outs the whole change moved: ${[...by].map(([d, x]) => `${d} ${x.n} (this part alone: ${x.same} ${d})`).join(", ")}`];
  };
  for (const [i, p] of parts.entries()) {
    const moved = movedBy(p.from, p.to);
    if (!moved.size) {
      out.push(`Part ${i + 1}: ${p.label}: no log's verdicts moved`);
      continue;
    }
    out.push(`Part ${i + 1}: ${p.label}`, ...compare(p.from, p.to).filter((l) => !/: unchanged$/.test(l)).map((l) => `  ${l}`), ...heldLine(p));
    for (const k of moved) anyPart.add(k);
  }
  const name = (ks: readonly string[]) => {
    const hold = ks.filter(isHeld).length;
    return [...ks.filter((k) => !isHeld(k)).sort(), ...(hold ? [`${hold} hold-out(s)`] : [])].join(", ");
  };
  const unexplained = [...wholeMoved].filter((k) => !anyPart.has(k));
  const extra = [...anyPart].filter((k) => !wholeMoved.has(k));
  out.push(unexplained.length ? `Moved by the whole change, by no part alone (parts acting together): ${name(unexplained)}` : "Every log the whole change moved, some part moved alone.");
  if (extra.length) out.push(`Moved by a part, not by the whole change (parts cancelling): ${name(extra)}`);
  return out;
}

/** What splitParts needs of the run: the trees, the logs, the whole change's snapshots, and a measure of some logs. */
interface SplitRun {
  readonly base: string;
  readonly baseTree: string;
  /** The measured code's commit (--at, or the snapshot of the working tree taken at queue time). */
  readonly code: string;
  readonly groups: readonly string[];
  readonly only?: string;
  readonly keys: readonly string[];
  readonly before: Snapshots;
  readonly whole: Snapshots;
  readonly split: Split;
  readonly measure: (tree: string, label: string, which: readonly string[]) => Promise<Map<string, Entry>>;
  /**
   * With --unaided (round 70, the round-69-census report point 1): the development logs' unaided runs at the base and
   * at the code, and a run of some of them on a part's tree; each part is then run on the fights whose unaided total the
   * whole change moved, whether or not a verdict moved.
   */
  readonly unaided?: {
    readonly before: ReadonlyMap<string, UnaidedCompared>;
    readonly whole: ReadonlyMap<string, UnaidedCompared>;
    readonly run: (tree: string, label: string, which: readonly string[]) => Promise<Map<string, UnaidedCompared>>;
  };
}

/** The development logs whose unaided run moved between two sides (its total or a team operator's, the several-targets fights too). */
export function unaidedMovedKeys(before: ReadonlyMap<string, UnaidedCompared>, after: ReadonlyMap<string, UnaidedCompared>): string[] {
  return [...after.keys()].filter((k) => {
    const [b, a] = [before.get(k), after.get(k) as UnaidedCompared];
    return !b || b.simulated.total !== a.simulated.total || JSON.stringify(b.simulated.perOperator) !== JSON.stringify(a.simulated.perOperator);
  }).sort();
}

/**
 * --split --unaided's lines (round 70, the round-69-census report point 1: a batch's unaided mean hid one commit's
 * +14 points behind another's losses): per part, its runs against the side before it (files and hunks: the base;
 * commits: the commit before), on every fight (the fights it wasn't run on as the side before it has them), with
 * unaidedComparisonLines' moved fights and operators. Development logs only.
 */
export function unaidedSplitLines(parts: readonly { readonly label: string; readonly from: ReadonlyMap<string, UnaidedCompared>; readonly to: ReadonlyMap<string, UnaidedCompared> }[], moved: number, name?: (op: string) => string): string[] {
  const out = [`Unaided simulation per part (each part run on the ${moved} development fight(s) whose unaided run the whole change moved; the rest as the side before it has them):`];
  for (const [i, p] of parts.entries()) out.push(...unaidedComparisonLines(compareUnaided(p.from, p.to), { beforeLabel: "the side before it", afterLabel: `part ${i + 1} (${p.label})`, id: shortFight, ...(name ? { name } : {}) }));
  return out;
}

/** A development fixture key's short id in a summary line (its file name without zmdlogs- and .json, 4 characters). */
const shortFight = (k: string) => idOf(k).replace(/^zmdlogs-/, "").slice(0, 4);

/**
 * --split: each part of the change measured on the logs the whole change moved (backlog after round 10 point 3; the
 * stats-candidates report point 5): `files`, each part's diff alone on the base (a patched worktree of its own,
 * removed after); `commits`, each commit against its parent (worktrees under scratch/at/<hash>, kept like --base's).
 * With --unaided (SplitRun.unaided) each part's unaided runs too, on the fights the whole change moved there.
 */
async function splitParts(how: "files" | "commits" | "hunks", r: SplitRun): Promise<string[]> {
  // allLogs keys a hold-out as under pending/ (round 18: by its holdout/ key every hold-out counted as moved).
  const moved = r.keys.filter((k) => {
    const lk = pairKey(k);
    const [a, b] = [allLogs(r.before).get(lk), allLogs(r.whole).get(lk)];
    return !a || !b || direction(a.entry, b.entry) !== "same";
  });
  const unaidedMoved = r.unaided ? unaidedMovedKeys(r.unaided.before, r.unaided.whole) : [];
  const shortRef = (ref: string) => git(["rev-parse", "--short=9", ref]);
  // The refs as the queue pinned them (pinRefs): the split's diff is the whole change's, whatever was committed since.
  const head = `Split by ${how} against ${shortRef(r.base)}, the code at ${shortRef(r.code)} (each part measured on the ${moved.length} log(s) the whole change moved; the rest as the base has them${r.unaided ? `; its unaided runs on the ${unaidedMoved.length} development fight(s) whose unaided run the whole change moved` : ""}):`;
  if (!moved.length && !unaidedMoved.length) return [head, `  nothing to split: the whole change moved no log's verdicts${r.unaided ? " and no fight's unaided run" : ""}`];
  const parts: { label: string; from: Snapshots; to: Snapshots }[] = [];
  const unaidedParts: { label: string; from: ReadonlyMap<string, UnaidedCompared>; to: ReadonlyMap<string, UnaidedCompared> }[] = [];
  const notes: string[] = [];
  // One part's tree measured: its verdicts on the moved logs, its unaided runs on the moved fights (each over its `from`).
  const measurePart = async (dir: string, label: string, partLabel: string, from: { readonly verdicts: Snapshots; readonly unaided?: ReadonlyMap<string, UnaidedCompared> }): Promise<{ readonly verdicts: Snapshots; readonly unaided?: ReadonlyMap<string, UnaidedCompared> }> => {
    const verdicts = moved.length ? overlay(r.before, await r.measure(dir, label, moved), r.split) : from.verdicts;
    if (moved.length) parts.push({ label: partLabel, from: from.verdicts, to: verdicts });
    if (!r.unaided || !unaidedMoved.length || !from.unaided) return { verdicts };
    const unaided = new Map([...from.unaided, ...(await r.unaided.run(dir, label, unaidedMoved))]);
    unaidedParts.push({ label: partLabel, from: from.unaided, to: unaided });
    return { verdicts, unaided };
  };
  const start = { verdicts: r.before, ...(r.unaided ? { unaided: r.unaided.before } : {}) };
  if (how === "files") {
    const files = git(["diff", "--name-only", r.base, r.code]).split("\n").filter(Boolean);
    // A file and the changed files whose new exports it imports: one part (importLinks).
    const show = (ref: string, f: string) => {
      try {
        return execFileSync("git", ["show", `${ref}:${f}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
      } catch {
        return null;
      }
    };
    const links = r.only !== undefined ? [] : importLinks(files.filter((f) => f.endsWith(".ts") && !NOT_CODE(f)).map((f) => ({ path: f, text: show(r.code, f) ?? "", baseText: show(r.base, f) })));
    const groups = splitGroups(files, r.groups, r.only, links);
    const left = files.filter(NOT_CODE).length;
    if (!groups.length) return [head, `  nothing to split: no code file changed (${left} doc or test file(s) left out)`];
    const patches = join(ROOT, "scratch/measure/patches");
    mkdirSync(patches, { recursive: true });
    for (const [i, g] of groups.entries()) {
      const diff = join(patches, `split-${process.pid}-${i + 1}.diff`);
      writeFileSync(diff, execFileSync("git", ["diff", "--binary", r.base, r.code, "--", ...g.files], { cwd: ROOT, maxBuffer: 256 << 20 }));
      const dir = resolve(ROOT, "scratch/at", `measure-${shortRef(r.base)}-split${i + 1}-${process.pid}`);
      atCommit(r.base, dir, diff);
      try {
        await measurePart(dir, `part ${i + 1} (${g.label}): `, `${g.label} alone on ${r.base}`, start);
      } catch (e) {
        // A part that doesn't run alone (it needs another file's change: a new export, say) is named, not fatal.
        notes.push(`  ${g.label}: not measured alone (${(e instanceof Error ? e.message : String(e)).split("\n")[0]}); put it in one part with the files it needs: --group ${[g.label, "<the other files>"].join(",")}`);
      } finally {
        removeAtCommit(dir);
      }
    }
    if (left) notes.push(`  (${left} doc or test file(s) left out: they change no measured code)`);
  } else if (how === "hunks") {
    const files = git(["diff", "--name-only", r.base, r.code]).split("\n").filter(Boolean);
    const code = files.filter((f) => !NOT_CODE(f));
    const left = files.length - code.length;
    if (!code.length) return [head, `  nothing to split: no code file changed (${left} doc or test file(s) left out)`];
    const diff = execFileSync("git", ["diff", "--binary", r.base, r.code, "--", ...code], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 });
    const groups = hunkParts(diffHunks(diff), r.only);
    const patches = join(ROOT, "scratch/measure/patches");
    mkdirSync(patches, { recursive: true });
    for (const [i, g] of groups.entries()) {
      const file = join(patches, `split-${process.pid}-hunk${i + 1}.diff`);
      writeFileSync(file, g.patch);
      const dir = resolve(ROOT, "scratch/at", `measure-${shortRef(r.base)}-hunk${i + 1}-${process.pid}`);
      try {
        atCommit(r.base, dir, file);
        await measurePart(dir, `part ${i + 1} (${g.label}): `, `${g.label} alone on ${r.base}`, start);
      } catch (e) {
        // A hunk that doesn't apply or run alone (another hunk's context, a new export) is named, not fatal.
        notes.push(`  ${g.label}: not measured alone (${(e instanceof Error ? e.message : String(e)).split("\n")[0]}); mark it and the hunks it needs with one \`split:<name>\` comment`);
      } finally {
        removeAtCommit(dir);
      }
    }
    if (left) notes.push(`  (${left} doc or test file(s) left out: they change no measured code)`);
  } else {
    // First parents only: a merge is one step (the branch it brings in measured as a whole), each against the one before.
    const commits = git(["rev-list", "--reverse", "--first-parent", `${r.base}..${r.code}`]).split("\n").filter(Boolean);
    if (!commits.length) return [head, `  nothing to split: no commit between ${r.base} and the measured code`];
    let from: { readonly verdicts: Snapshots; readonly unaided?: ReadonlyMap<string, UnaidedCompared> } = start;
    for (const [i, c] of commits.entries()) {
      const last = i === commits.length - 1;
      const subject = git(["log", "-1", "--format=%s", c]);
      const label = `${shortRef(c)} ${subject.startsWith("a snapshot of the working tree") ? "(the working tree's own changes)" : subject}`;
      if (last) {
        // The last commit is the measured code: its sides are the whole change's, nothing measured again.
        if (moved.length) parts.push({ label, from: from.verdicts, to: r.whole });
        if (r.unaided && unaidedMoved.length && from.unaided) unaidedParts.push({ label, from: from.unaided, to: r.unaided.whole });
        continue;
      }
      const dir = resolve(ROOT, "scratch/at", shortRef(c));
      atCommit(c, dir);
      from = await measurePart(dir, `commit ${i + 1} (${shortRef(c)}): `, label, from);
    }
  }
  const verdictLines = moved.length ? splitLines(parts, r.before, r.whole) : ["  no log's verdicts moved by the whole change: its parts' unaided runs below"];
  const unaidedLines = r.unaided && unaidedMoved.length ? ["", ...unaidedSplitLines(unaidedParts, unaidedMoved.length, ((m) => (op: string) => m.get(op) ?? op)(await operatorNames()))] : r.unaided ? ["", "Unaided simulation per part: the whole change moved no fight's unaided run"] : [];
  return [head, ...notes, ...verdictLines, ...unaidedLines];
}

/**
 * The negative control's lines (tests/slow/negative-control.test.ts: every value ×0.97 and ×1.03, chance matches at
 * most MAX_CHANCE_SHARE of the judged hits, at least 1): one per verified log, its counts per factor, `!` over the bound.
 */
export function negativeControl(counts: ReadonlyMap<string, readonly NegativeCount[]>): string[] {
  const bound = (judged: number) => Math.max(1, Math.ceil(judged * NEGATIVE_MAX_SHARE));
  const over: string[] = [];
  const lines = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([k, cs]) => {
    const parts = cs.map((c) => {
      const bad = c.matches > bound(c.judged);
      if (bad) over.push(`${k} ×${c.factor}`);
      return `×${c.factor} ${c.matches}${bad ? " !" : ""}`;
    });
    return `  ${k}: ${parts.join(", ")} of ${cs[0]?.judged ?? 0} judged (bound ${bound(cs[0]?.judged ?? 0)})`;
  });
  return [`Negative control (verified logs, every value ×${NEGATIVE_FACTORS.join(" / ×")}: chance matches, at most ${100 * NEGATIVE_MAX_SHARE}% of the judged hits; test:logs fails over it): ${over.length ? `over the bound: ${over.join(", ")}` : "within the bound"}`, ...lines];
}

/** tests/slow/negative-control.test.ts FACTORS and MAX_CHANCE_SHARE. */
const NEGATIVE_FACTORS = [0.97, 1.03];
const NEGATIVE_MAX_SHARE = 0.01;

/**
 * The mixed logs (a fit measure better, another worse) by their mean |per-hit error| (logged ÷ the primary reading − 1,
 * every hit with one), before and after: closer or further. Hold-outs only as counts.
 */
export function mixedPerHit(mixed: readonly string[], before: ReadonlyMap<string, PerHit>, after: ReadonlyMap<string, PerHit>): string[] {
  if (!mixed.length) return [];
  const pct = (x: number) => `${(100 * x).toFixed(2)}%`;
  const out = ["Mixed logs by the mean |per-hit error| (logged ÷ the primary reading − 1, over every hit with one; not in the snapshots):"];
  const hold = { closer: 0, further: 0, same: 0 };
  for (const k of mixed) {
    const [a, b] = [before.get(k), after.get(k)];
    if (!a || !b) {
      if (!isHoldout(k)) out.push(`  ${k}: per-hit fit not measured`);
      continue;
    }
    const way = b.meanAbs < a.meanAbs - 1e-6 ? "closer" : b.meanAbs > a.meanAbs + 1e-6 ? "further" : "same";
    if (isHoldout(k)) hold[way]++;
    else out.push(`  ${k}: ${pct(a.meanAbs)} → ${pct(b.meanAbs)} over ${b.n} hits (${way})`);
  }
  if (hold.closer + hold.further + hold.same) out.push(`  hold-out: ${hold.closer} closer, ${hold.further} further, ${hold.same} the same`);
  return out;
}

/**
 * --changed placement: per development log whose placement changed, the casts only the reference's code places (-)
 * and only the measured code's (+), at most `limit` each (a cast whose hits alone moved shows in neither: the
 * signature covers each hit's cast and frame).
 */
export function movedCasts(logs: readonly string[], before: ReadonlyMap<string, readonly string[]>, after: ReadonlyMap<string, readonly string[]>, limit = 8): string[] {
  const out: string[] = [];
  // The worker's signatures ("12.34 s <operator> <skill>", measure-jobs/placement.ts placementOf) as casts, paired as the
  // library pairs placements (packages/logs/src/castpairs.ts: the casts that stay first, then the moved by nearest).
  const parse = (sig: string) => {
    const m = /^(-?[\d.]+) s (\S+) (\S+)$/.exec(sig);
    return { sig, operator: m?.[2] ?? sig, skillId: m?.[3] ?? "", start: m ? Number(m[1]) * 1000 : NaN };
  };
  for (const k of logs) {
    const p = pairCasts((before.get(k) ?? []).map(parse), (after.get(k) ?? []).map(parse));
    const changed = p.moved.length + p.gone.length + p.added.length;
    out.push(`  ${k}: ${changed ? `${p.moved.length} cast(s) moved, ${p.gone.length} only before, ${p.added.length} only now` : "the same casts; some hits moved between them"}`);
    const moved = p.moved.map(([a, b]) => `${a.sig} → ${(b.start / 1000).toFixed(2)} s`);
    for (const [sign, cs] of [["~", moved], ["-", p.gone.map((c) => c.sig)], ["+", p.added.map((c) => c.sig)]] as const) {
      for (const c of cs.slice(0, limit)) out.push(`    ${sign} ${c}`);
      if (cs.length > limit) out.push(`    ${sign} … ${cs.length - limit} more`);
    }
  }
  return out;
}

/**
 * measure --hits: per development log whose entry moved, the hits whose verdict changed (time, operator, event,
 * verdict and logged ÷ primary before and after), counted by change in the summary (a few examples each) and listed
 * in full for hits.txt. Hold-outs are never passed in.
 */
export function hitChanges(logs: readonly string[], before: ReadonlyMap<string, readonly HitRow[]>, after: ReadonlyMap<string, readonly HitRow[]>, examples = 5): { summary: string[]; full: string[] } {
  const summary = [`Hits whose verdict changed (--hits; development logs whose entry moved)${logs.length ? ":" : ": none (no development log's entry moved)"}`];
  const full: string[] = [];
  const ratio = (r: number | null) => (r === null ? "-" : `×${r.toFixed(3)}`);
  for (const k of logs) {
    const [a, b] = [before.get(k), after.get(k)];
    if (!a || !b || a.length !== b.length) {
      summary.push(`  ${k}: per-hit verdicts not comparable (${!a || !b ? "not measured on both sides" : "the fixture's hits differ"})`);
      continue;
    }
    // Each hit's landing on both sides (HitRow's seventh part): lost (and why), gained, a shift onto another logged
    // hit's landing (round 23, the combo-hold report point 1), over every hit, a changed verdict or not.
    const moves = landingMoves(a.map((h) => h[6]), b.map((h) => h[6]));
    const moveOf = new Map(moves.map((m) => [m.index, m]));
    const movesLine = moves.length ? [`    landings: ${landingMoveCounts(moves)}`] : [];
    const changed = b.flatMap((h, i) => (h[3] !== (a[i] as HitRow)[3] ? [{ was: a[i] as HitRow, now: h, move: moveOf.get(i) }] : []));
    if (!changed.length) {
      summary.push(`  ${k}: no hit's verdict changed (only values within a verdict, e.g. the totals)`, ...movesLine);
      if (moves.length) full.push(`${k}:`, ...moves.map((m) => `  ${((b[m.index] as HitRow)[0] / 1000).toFixed(2)} s ${(b[m.index] as HitRow)[1]} ${(b[m.index] as HitRow)[2]}: ${m.words}`));
      continue;
    }
    const kinds = new Map<string, typeof changed>();
    for (const c of changed) {
      const kind = `${c.was[3]} → ${c.now[3]}`;
      kinds.set(kind, [...(kinds.get(kind) ?? []), c]);
    }
    summary.push(`  ${k}: ${changed.length} hits: ${[...kinds].sort((x, y) => y[1].length - x[1].length).map(([kind, cs]) => `${kind} ${cs.length}`).join(", ")}`, ...movesLine);
    const line = (c: (typeof changed)[number]) => `${(c.now[0] / 1000).toFixed(2)} s ${c.now[1]} ${c.now[2]}: ${c.was[3]} ${ratio(c.was[4])} → ${c.now[3]} ${ratio(c.now[4])}${modifierChange(c.was[5], c.now[5])}${c.move ? ` [${c.move.words}]` : ""}`;
    for (const [, cs] of kinds) for (const c of cs.slice(0, examples)) summary.push(`    ${line(c)}`);
    const unchanged = moves.filter((m) => (a[m.index] as HitRow)[3] === (b[m.index] as HitRow)[3]);
    full.push(`${k}:`, ...changed.map((c) => `  ${line(c)}`), ...(unchanged.length ? [`  landings moved under the same verdict:`, ...unchanged.map((m) => `    ${((b[m.index] as HitRow)[0] / 1000).toFixed(2)} s ${(b[m.index] as HitRow)[1]} ${(b[m.index] as HitRow)[2]}: ${m.words}`)] : []));
  }
  return { summary, full };
}

/** One modifier's change on a hit, as modifierChange reads them: its key (kit buff or source, zone) and how. */
function modifierDiffs(was: readonly string[] | undefined, now: readonly string[] | undefined): string[] {
  if (!was || !now) return [];
  const split = (m: string) => {
    const i = m.lastIndexOf(" ");
    return [m.slice(0, i), m.slice(i + 1)] as const;
  };
  const [a, b] = [new Map(was.map(split)), new Map(now.map(split))];
  return [...[...a.keys()].filter((k) => !b.has(k)).map((k) => `− ${k}`), ...[...b.keys()].filter((k) => !a.has(k)).map((k) => `+ ${k}`), ...[...b].filter(([k, v]) => a.has(k) && a.get(k) !== v).map(([k]) => `~ ${k}`)];
}

/**
 * measure --explain-worse (round 36, the round-38-slow-downs report point 1): per worse or mixed development log, one
 * digest of why from the rows --hits already keeps: the hits whose verdict or logged ÷ primary moved (by verdict
 * change), the modifiers that differ on them tallied by key (+ gained, − lost, ~ value moved; the most hits first, at
 * most `top`), the landings' moves (landingMoveCounts) and the counted landings of the totals that moved most
 * (partChanges' lines). Hold-outs are never passed in.
 */
export function explainWorse(logs: readonly { readonly key: string; readonly direction: string }[], before: ReadonlyMap<string, readonly HitRow[]>, after: ReadonlyMap<string, readonly HitRow[]>, partsBefore: ReadonlyMap<string, readonly PartRow[]>, partsAfter: ReadonlyMap<string, readonly PartRow[]>, top = 6): string[] {
  if (!logs.length) return ["Why worse (--explain-worse): no development log worse or mixed"];
  const out = [`Why worse (--explain-worse): per worse or mixed development log, the hits whose verdict or logged ÷ primary moved, the modifiers that differ on them (hits each: + gained, − lost, ~ value moved), the landings' moves, the totals' landings that moved most:`];
  for (const { key, direction: dir } of logs) {
    const [a, b] = [before.get(key), after.get(key)];
    if (!a || !b || a.length !== b.length) {
      out.push(`  ${key} (${dir}): not comparable hit by hit (${!a || !b ? "not measured on both sides" : "the fixture's hits differ"})`);
      continue;
    }
    const movedHits = b.flatMap((h, i) => {
      const w = a[i] as HitRow;
      const ratioMoved = (w[4] === null) !== (h[4] === null) || (w[4] !== null && h[4] !== null && Math.abs(w[4] - h[4]) > 0.0005);
      return w[3] !== h[3] || ratioMoved ? [{ was: w, now: h }] : [];
    });
    const verdicts = new Map<string, number>();
    const mods = new Map<string, number>();
    for (const m of movedHits) {
      const v = m.was[3] === m.now[3] ? `${m.now[3]} (value only)` : `${m.was[3]} → ${m.now[3]}`;
      verdicts.set(v, (verdicts.get(v) ?? 0) + 1);
      for (const d of modifierDiffs(m.was[5], m.now[5])) mods.set(d, (mods.get(d) ?? 0) + 1);
    }
    const byCount = (m: ReadonlyMap<string, number>) => [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
    out.push(`  ${key} (${dir}): ${movedHits.length} hit(s) moved${movedHits.length ? `: ${byCount(verdicts).map(([v, n]) => `${v} ${n}`).join(", ")}` : ""}`);
    const tally = byCount(mods);
    if (tally.length) out.push(`    modifiers: ${tally.slice(0, top).map(([d, n]) => `${d} ×${n}`).join("; ")}${tally.length > top ? `; … ${tally.length - top} more` : ""}`);
    else if (movedHits.length) out.push("    modifiers: none differ on the moved hits (a landing's time, crit or base, not a buff)");
    const moves = landingMoves(a.map((h) => h[6]), b.map((h) => h[6]));
    // The landings' moves, the commonest four kinds, each cut to a line's worth (the --hits lines keep them whole).
    const kinds = landingMoveCounts(moves).split(/; (?=[^;]* \d+(?:;|$))/).map((x) => (x.length > 110 ? `${x.slice(0, 100)}… ${x.split(" ").pop() as string}` : x));
    if (moves.length) out.push(`    landings: ${kinds.slice(0, 4).join("; ")}${kinds.length > 4 ? `; … ${kinds.length - 4} more kind(s) (--hits' lines)` : ""}`);
    const parts = partChanges([key], partsBefore, partsAfter, 3).summary.slice(1);
    out.push(...parts.map((l) => `  ${l.replace(/^ {2}\S+: /, "  totals: ")}`));
    out.push(...topPartLines(partsBefore.get(key), partsAfter.get(key)));
  }
  return out;
}

/**
 * A worse or mixed log's matched parts that carry its offset (round 42, the backlog-after-round-40 point 1: 9c6e's
 * damage move was one landing, Typhoeus's 94.32 s burst on T7, counted 115,862 against 89,125 logged, and the digest
 * named no part, so `zmdlogs totals <fixture> --parts` was a second step per log): the `top` matched parts (PartRow
 * with its logged hit) by |counted − logged| on the measured side, each with its time, operator, skill and hit,
 * target, counted and logged, and the other side's counted for the same landing (operator, key and logged hit) beside
 * it. A side whose rows predate PartRow's logged value (an answer kept from a worker before round 42) says so.
 */
export function topPartLines(before: readonly PartRow[] | undefined, after: readonly PartRow[] | undefined, top = 3): string[] {
  if (!after) return [];
  const matched = after.filter((r) => r[4] !== null);
  if (matched.length && matched.every((r) => r[5] === undefined)) return ["    top parts: its --hits answer predates the parts' logged values (a worker before round 42): measure again with --fresh for them, or `zmdlogs totals <fixture> --parts`"];
  const n = (x: number) => Math.round(x).toLocaleString("en-US");
  const keyOf = (r: PartRow) => `${r[0]}|${r[1]}|${r[4]}`;
  const was = new Map((before ?? []).filter((r) => r[4] !== null).map((r) => [keyOf(r), r]));
  const delta = (r: PartRow) => r[3] - (r[5] ?? 0);
  const rows = matched.filter((r) => typeof r[5] === "number").sort((a, b) => Math.abs(delta(b)) - Math.abs(delta(a)) || a[2] - b[2]).slice(0, top);
  if (!rows.length) return [];
  return [
    `    top parts by |counted − logged| (the totals' matched landings; zmdlogs totals <fixture> --parts for all):`,
    ...rows.map((r) => {
      const b = was.get(keyOf(r));
      return `      ${((r[4] as number) / 1000).toFixed(2)} s ${r[0]} ${r[1]}${typeof r[6] === "number" ? ` [T${r[6]}]` : ""}: counted ${n(r[3])} vs logged ${n(r[5] as number)} (${delta(r) >= 0 ? "+" : "−"}${n(Math.abs(delta(r)))})${before ? `, before ${b ? n(b[3]) : "no such landing"}` : ""}`;
    }),
  ];
}

/**
 * measure --hits: per development log whose entry moved, the placed hidden holds' units before and after (paired by
 * their place in the total: the k-th 0.512 s of hold), those whose placement moved by more than `tolMs`, a few per log
 * in the summary and every one in hits.txt; units gone or new where the total changed. Logs whose commit places no
 * holds on either side are left out.
 */
export function holdChanges(logs: readonly string[], before: ReadonlyMap<string, readonly HoldUnit[]>, after: ReadonlyMap<string, readonly HoldUnit[]>, examples = 3, tolMs = 50): { summary: string[]; full: string[] } {
  const s = (ms: number) => (ms / 1000).toFixed(2);
  const unit = (u: HoldUnit) => `${s(u.mid)} (${s(u.early)}–${s(u.late)})`;
  const summary: string[] = [];
  const full: string[] = [];
  for (const k of logs) {
    const [a, b] = [before.get(k), after.get(k)];
    if (!a && !b) continue;
    if (!a || !b) {
      summary.push(`  ${k}: hidden holds placed on one side only (${a ? "before" : "now"}: ${(a ?? b ?? []).length} units)`);
      continue;
    }
    const moved: string[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const [x, y] = [a[i], b[i]];
      if (x && y && Math.abs(x.mid - y.mid) <= tolMs && Math.abs(x.early - y.early) <= tolMs && Math.abs(x.late - y.late) <= tolMs) continue;
      moved.push(`unit ${i + 1}: ${x ? unit(x) : "-"} → ${y ? unit(y) : "-"} s${pinChange(x, y)}`);
    }
    const head = `  ${k}: hidden holds ${a.length} → ${b.length} units (${s(a.length * 512)} → ${s(b.length * 512)} s), ${moved.length ? `${moved.length} placed elsewhere or new or gone` : "placed as before"}`;
    summary.push(head, ...moved.slice(0, examples).map((m) => `    ${m}`), ...(moved.length > examples ? [`    … ${moved.length - examples} more (hits.txt)`] : []));
    if (moved.length) full.push(`${k}:`, ...moved.map((m) => `  ${m}`));
  }
  return { summary: summary.length ? ["Hidden holds of the logs whose entry moved (--hits; zmdlogs holds' units: placed (earliest–latest), s; the bounds that set a moved unit's earliest or latest, where they changed: holds --verbose's pins):", ...summary] : [], full };
}

/**
 * Per development log whose entry moved, the counted landings of its totals (PartRow) whose damage moved most between
 * the two sides (round 25, the lost-crits report point 1): matched by operator, key and logged hit (else frame; the n-th of equals), a
 * landing on one side only shown as from or to nothing; `examples` per log in the summary, every one over 1 in `full`.
 */
export function partChanges(logs: readonly string[], before: ReadonlyMap<string, readonly PartRow[]>, after: ReadonlyMap<string, readonly PartRow[]>, examples = 3): { summary: string[]; full: string[] } {
  const s = (f: number) => (f / 30).toFixed(2);
  const keyed = (rows: readonly PartRow[]) => {
    const seen = new Map<string, number>();
    const out = new Map<string, PartRow>();
    for (const r of rows) {
      // By its logged hit where it has one (a landing moved a frame stays one pair), else by its frame.
      const base = `${r[0]}|${r[1]}|${r[4] !== null ? `t${r[4]}` : `f${r[2]}`}`;
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      out.set(`${base}|${n}`, r);
    }
    return out;
  };
  const summary: string[] = [];
  const full: string[] = [];
  for (const k of logs) {
    const [a, b] = [before.get(k), after.get(k)];
    if (!a || !b) continue;
    const [x, y] = [keyed(a), keyed(b)];
    const moved = [...new Set([...x.keys(), ...y.keys()])]
      .map((key) => ({ key, was: x.get(key), now: y.get(key) }))
      .map((m) => ({ ...m, d: (m.now?.[3] ?? 0) - (m.was?.[3] ?? 0) }))
      .filter((m) => Math.abs(m.d) > 1)
      .sort((p, q) => Math.abs(q.d) - Math.abs(p.d));
    if (!moved.length) continue;
    const net = moved.reduce((t, m) => t + m.d, 0);
    const line = (m: (typeof moved)[number]) => {
      const r = (m.now ?? m.was) as PartRow;
      return `${s(r[2])} s ${r[0]} ${r[1]}: ${m.was ? m.was[3] : "-"} → ${m.now ? m.now[3] : "-"} (${m.d > 0 ? "+" : ""}${m.d})${r[4] !== null ? `, its logged hit at ${(r[4] / 1000).toFixed(2)} s` : ", no logged hit of its own"}`;
    };
    summary.push(`  ${k}: ${moved.length} counted landing(s) moved, net ${net > 0 ? "+" : ""}${net}`, ...moved.slice(0, examples).map((m) => `    ${line(m)}`), ...(moved.length > examples ? [`    … ${moved.length - examples} more (hits.txt)`] : []));
    full.push(`${k}:`, ...moved.map((m) => `  ${line(m)}`));
  }
  return { summary: summary.length ? ["Counted landings of the totals whose damage moved most, per log whose entry moved (--hits; enginecheck.ts fightTotals' parts: a totals-only move's landings, a replay-only or recorded one included):", ...summary] : [], full };
}

/**
 * The clocks behind a moved hold unit (round 15, low-plain-low-mismatch report point 3: c4f3's units 10–21 moved 30 s
 * and no line said which clock moved them): per side (earliest, latest), the bounds pinning it now that didn't before
 * and those that no longer do (HoldUnit.earlyBy / lateBy; nothing where either side's code lacks them or they agree).
 */
export function pinChange(x: HoldUnit | undefined, y: HoldUnit | undefined): string {
  const side = (name: string, was: readonly string[] | undefined, now: readonly string[] | undefined): string[] => {
    if (!was || !now) return [];
    const [added, gone] = [now.filter((t) => !was.includes(t)), was.filter((t) => !now.includes(t))];
    return added.length || gone.length ? [`${name} ${[...added.map((t) => `+${t}`), ...gone.map((t) => `−${t}`)].join(", ")}`] : [];
  };
  const parts = [...side("earliest held back by", x?.earlyBy, y?.earlyBy), ...side("latest forced by", x?.lateBy, y?.lateBy)];
  return parts.length ? `; ${parts.join("; ")}` : "";
}

/**
 * What changed in a hit's primary reading's modifiers (HitRow's sixth part: "<kit buff or source> <zone> <value>"): the
 * ones gone (−), new (+) and moved in value (a → b), as " [modifiers: …]"; empty when either side lacks them or none moved.
 */
export function modifierChange(was: readonly string[] | undefined, now: readonly string[] | undefined): string {
  if (!was || !now) return "";
  const split = (m: string) => {
    const i = m.lastIndexOf(" ");
    return [m.slice(0, i), m.slice(i + 1)] as const;
  };
  const [a, b] = [new Map(was.map(split)), new Map(now.map(split))];
  const parts = [
    ...[...a].filter(([k]) => !b.has(k)).map(([k, v]) => `−${k} ${v}`),
    ...[...b].filter(([k]) => !a.has(k)).map(([k, v]) => `+${k} ${v}`),
    ...[...b].filter(([k, v]) => a.has(k) && a.get(k) !== v).map(([k, v]) => `${k} ${a.get(k) as string} → ${v}`),
  ];
  return parts.length ? ` [modifiers: ${parts.join("; ")}]` : "";
}

const readTracked =(tree: string, rel: string) => (existsSync(join(tree, rel)) ? readFileSync(join(tree, rel), "utf8") : "");

function git(args: readonly string[]): string {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

/** A file's text at a commit (untrimmed). */
function gitShow(ref: string, file: string): string {
  return execFileSync("git", ["show", `${ref}:${file}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
}

/**
 * --patch-edits / --variant-edits (round 35, the round-37-stage report point 2: a variant in another agent's files was
 * built from copies of them and a hand-made `diff -u`): each scripts/edit.ts file made a diff over the code measured
 * (`read`: a file's text at --at, else in the working tree; edit.ts editsDiff), written to `dir`, and the option
 * replaced by --patch / --variant-patch with that diff, so everything after reads a patch. Nothing in the tree is
 * edited. Throws where an edit block doesn't apply (before the queue).
 */
export function editsArgs(argv: readonly string[], read: (path: string) => string | undefined, dir: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    const m = /^--(patch|variant)-edits(?:=(.*))?$/.exec(a);
    if (!m) {
      out.push(a);
      continue;
    }
    const file = m[2] ?? argv[++i];
    if (file === undefined || file.startsWith("-")) throw new Error(`--${m[1]}-edits takes an edits file (scripts/edit.ts's format)`);
    if (!existsSync(resolve(file))) throw new Error(`--${m[1]}-edits ${file}: no such file`);
    const r = editsDiff(readFileSync(resolve(file), "utf8"), read);
    if (r.errors.length) throw new Error(`--${m[1]}-edits ${file}: ${r.errors.join("; ")}`);
    if (!r.diff) throw new Error(`--${m[1]}-edits ${file}: its edits change nothing in the code measured`);
    mkdirSync(dir, { recursive: true });
    const diff = join(dir, `${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${process.pid}-${i}-${basename(file).replace(/\.[^.]*$/, "")}.diff`);
    writeFileSync(diff, r.diff);
    out.push(m[1] === "patch" ? "--patch" : "--variant-patch", diff);
  }
  return out;
}

/**
 * A `--patch` without `--at` goes on top of the tree as queued, which holds the working tree's changes: a diff that is
 * one of those changes doesn't apply there (physical-statuses report point 1: a split of one batch's effect failed so
 * after waiting in the queue). Refused before queueing, with the form that measures it alone; null when fine.
 */
export function patchProblem(argv: readonly string[], root = ROOT): string | null {
  if (argv.some((a) => a === "--at" || a.startsWith("--at="))) return null;
  // --patch and each --variant-patch (round 22): every diff goes on top of the tree as queued.
  const files = argv.flatMap((a, i) => ((a === "--patch" || a === "--variant-patch") && argv[i + 1] !== undefined ? [[a, argv[i + 1] as string] as const] : []));
  for (const [flag, file] of files) {
    const check = (reverse: boolean) => spawnSync("git", ["apply", "--check", ...(reverse ? ["--reverse"] : []), resolve(file)], { cwd: root, encoding: "utf8" }).status === 0;
    if (check(false)) continue;
    if (check(true))
      return `measure: ${flag} ${file} is already in the working tree (it applies in reverse): without --at the patch goes on top of the tree as queued, which has it. To measure it alone: --at <the commit before it> ${flag} ${file} (that code plus only this diff)`;
    return `measure: ${flag} ${file} doesn't apply to the working tree (git apply --check): without --at it goes on top of the tree as queued; name the commit it was made against with --at <ref>`;
  }
  return null;
}

/**
 * Why the working tree's edited operator kits (against HEAD, untracked ones included) fail the kit loader's checks, or
 * null: loaded as `efsim --kit` loads one (withKitFiles), in seconds at queue time (round 27, the Typhoeus ranking
 * report point 2). `files`: the kit files to load (tests); default the tree's changed ones.
 */
export async function treeKitProblem(files?: readonly string[]): Promise<string | null> {
  const changed =
    files ??
    [...git(["diff", "--name-only", "HEAD", "--", "packages/data/kits/operators"]).split("\n"), ...git(["ls-files", "--others", "--exclude-standard", "--", "packages/data/kits/operators"]).split("\n")].filter((f) => f.endsWith(".json") && existsSync(join(ROOT, f)));
  if (!changed.length) return null;
  const { loadGameData, withKitFiles } = await import("@efsim/data");
  try {
    withKitFiles(loadGameData(), changed.map((f) => resolve(ROOT, f)));
  } catch (e) {
    return `measure: the working tree's kit edits (${changed.join(", ")}) fail the kit loader's checks, so the run would fail after its start: ${e instanceof Error ? e.message : String(e)}`;
  }
  return null;
}

/**
 * Why a --patch or --variant-patch of operator kit files fails the kit loader's checks, or null (round 26, round 25's
 * own report point 2: a Si kit variant was refused by the kit cross-check only after the plain tree's 2.5-min run):
 * the patched kits loaded and checked as `efsim --kit` loads one (@efsim/data withKitFiles), against the newest game
 * version, in seconds at queue time. `source(f)`: a kit file's text in the code measured. A diff that edits code beside
 * operator kits (round 31, the round-32-control-end report point 2: a variant patch's kit action with a `note` failed
 * after the first variant's run): the patched kits against the patched schema (schemaPatchProblem), the loader's own
 * checks when the run loads them. Other diffs: null.
 */
export async function kitPatchProblem(flag: string, file: string, source: (f: string) => string): Promise<string | null> {
  const diff = readFileSync(resolve(file), "utf8");
  const kits = kitReach(diff);
  const files = [...diff.matchAll(/^\+\+\+ (?:b\/)?(packages\/data\/kits\/operators\/\S+\.json)$/gm)].map((m) => m[1] as string);
  if (!kits && files.length) return schemaPatchProblem(flag, file, files, source);
  if (!kits || !files.length) return null;
  const dir = mkdtempSync(join(tmpdir(), "efsim-kit-patch-"));
  try {
    for (const f of files) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), source(f));
    }
    const applied = spawnSync("git", ["apply", "--include=packages/data/kits/operators/*", resolve(file)], { cwd: dir, encoding: "utf8" });
    if (applied.status !== 0) return null; // patchProblem says why
    const { loadGameData, withKitFiles } = await import("@efsim/data");
    try {
      withKitFiles(loadGameData(), files.map((f) => join(dir, f)));
    } catch (e) {
      return `measure: ${flag} ${file}: the patched kit fails the kit loader's checks (as \`efsim --kit\` loads it), so its run would fail after the plain tree's: ${e instanceof Error ? e.message : String(e)}`;
    }
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The kit schema's file (schemas/kit.schema.json) and its id, which the patched kits are checked against. */
const KIT_SCHEMA = "schemas/kit.schema.json";

/**
 * Why a patch's operator kit files fail the kit schema as the patch leaves it (schemas/kit.schema.json, patched where
 * the patch edits it), or null: kitPatchProblem's check of a patch that edits code too, whose loader can't be run
 * before the run builds that code. Errors in words (packages/data schemaErrors.ts).
 */
async function schemaPatchProblem(flag: string, file: string, files: readonly string[], source: (f: string) => string): Promise<string | null> {
  const dir = mkdtempSync(join(tmpdir(), "efsim-kit-schema-"));
  try {
    for (const f of [...files, KIT_SCHEMA]) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      let text = "";
      try {
        text = source(f);
      } catch {
        // a kit file new in the patch: it starts empty
      }
      writeFileSync(join(dir, f), text);
    }
    const applied = spawnSync("git", ["apply", "--include=packages/data/kits/operators/*", `--include=${KIT_SCHEMA}`, resolve(file)], { cwd: dir, encoding: "utf8" });
    if (applied.status !== 0) return null; // patchProblem says why
    const { Ajv2020 } = await import("ajv/dist/2020.js");
    const { schemaErrorText } = await import("../packages/data/src/schemaErrors.ts");
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    const check = ajv.compile(JSON.parse(readFileSync(join(dir, KIT_SCHEMA), "utf8")) as object);
    const bad: string[] = [];
    for (const f of files) {
      const raw = JSON.parse(readFileSync(join(dir, f), "utf8")) as unknown;
      if (!check(raw)) bad.push(`${f}: ${schemaErrorText(check.errors, raw)}`);
    }
    return bad.length ? `measure: ${flag} ${file}: the patched kit fails the kit schema (as the patch leaves it), so its run would fail after its start: ${bad.join("; ")}` : null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The refs a queued run names (--at, --base, --against), pinned to their commits at queue time (round 21, the
 * interrupted-casts report point 2: `--at HEAD --split hunks` measured the whole change at the queued HEAD but split a
 * commit made during the wait). A --split without --base gets `splitBase` (splitBaseDefault) as its base: HEAD's commit
 * when not given. A ref that doesn't resolve is left as it is (main says so). Returns the new argv and a line per pinned
 * ref.
 */
export function pinRefs(argv: readonly string[], resolveRef: (ref: string) => string | null, splitBase?: { readonly base: string; readonly said: string }): { argv: string[]; said: string[] } {
  const out = [...argv];
  const said: string[] = [];
  for (const name of ["at", "base", "against", "with-team-ab", "with-identity", "with-rule-runs"]) {
    for (let i = 0; i < out.length; i++) {
      const a = out[i] as string;
      const eq = a.startsWith(`--${name}=`);
      if (a !== `--${name}` && !eq) continue;
      const ref = eq ? a.slice(name.length + 3) : out[i + 1];
      if (ref === undefined) continue;
      const commit = resolveRef(ref);
      if (!commit || commit.startsWith(ref)) continue;
      if (eq) out[i] = `--${name}=${commit}`;
      else out[i + 1] = commit;
      said.push(`--${name} ${ref} is ${commit.slice(0, 9)}`);
    }
  }
  if (out.some((a) => a === "--split" || a.startsWith("--split=")) && !out.some((a) => a === "--base" || a.startsWith("--base="))) {
    const head = resolveRef("HEAD");
    if (splitBase) {
      out.push("--base", splitBase.base);
      said.push(splitBase.said);
    } else if (head) {
      out.push("--base", head);
      said.push(`--split's base HEAD is ${head.slice(0, 9)}`);
    }
  }
  return { argv: out, said };
}

/**
 * A queued --split's base when none is named (round 31, the round-32-control-end report point 1: `--split commits` on a
 * clean tree took HEAD as its base, measured HEAD against itself for 5 min plus the queue, and ended "nothing to
 * split"). A working tree with changes: HEAD (the tree's change is split). A clean tree: the merge base with main (the
 * branch's commits are the change split, as a plain measure defaults to it). A clean tree on main's commit (or no
 * main): refused, since the split's base would be the measured code itself.
 */
export function splitBaseDefault(o: { readonly dirty: boolean; readonly head: string; readonly mainBase: string | null }): { readonly base: string; readonly said: string } | { readonly refuse: string } {
  if (o.dirty) return { base: o.head, said: `--split's base is HEAD ${o.head.slice(0, 9)} (the working tree's change is split)` };
  if (o.mainBase && o.mainBase !== o.head) return { base: o.mainBase, said: `--split's base is the merge base with main ${o.mainBase.slice(0, 9)} (the tree is clean: the branch's commits since main are the change split)` };
  return { refuse: `measure: --split: the tree is clean and HEAD${o.mainBase ? " is the merge base with main" : " has no merge base with main"}, so the split's base would be the measured code itself: name --base <ref> (the commit the parts are split against)` };
}

/** A TypeScript name a line declares (const, let, var, function, class, interface, type, enum). */
const DECLARED = /\b(?:const|let|var|function\*?|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;

/**
 * --split hunks, at queue time (round 21, the interrupted-casts report point 1): the parts whose added lines use a name
 * that only another part's added lines declare (not the base's text of the files touched), so the part can't run
 * alone. One line per such part: mark the hunks with one `split:<name>` comment.
 */
export function crossHunkNames(parts: readonly { readonly label: string; readonly patch: string }[], baseText: (file: string) => string): string[] {
  const added = (patch: string) => patch.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1));
  const filesOf = (patch: string) => [...patch.matchAll(/^diff --git a\/(.+?) b\//gm)].map((m) => m[1] as string);
  const info = parts.map((p) => {
    const lines = added(p.patch).filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l));
    const declares = new Set(lines.flatMap((l) => [...l.matchAll(DECLARED)].map((m) => m[1] as string)));
    // Identifiers outside strings and comments, roughly: a line's text before a `//`, string literals dropped.
    const uses = new Set(lines.flatMap((l) => [...l.replace(/\/\/.*$/, "").replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "").matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g)].map((m) => m[0])));
    return { label: p.label, declares, uses, files: filesOf(p.patch) };
  });
  const out: string[] = [];
  const base = new Map<string, string>();
  const known = (file: string, name: string) => {
    if (!base.has(file)) base.set(file, baseText(file));
    return new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(base.get(file) as string);
  };
  for (const p of info) {
    const missing = new Map<string, string>();
    for (const n of p.uses) {
      if (p.declares.has(n)) continue;
      const other = info.find((q) => q !== p && q.declares.has(n));
      if (!other || p.files.some((f) => known(f, n)) || other.files.some((f) => known(f, n))) continue;
      missing.set(n, other.label);
    }
    if (missing.size) out.push(`  ${p.label} uses ${[...missing].map(([n, o]) => `${n} (declared in ${o})`).join(", ")}: it can't run alone; mark it and those hunks with one \`split:<name>\` comment`);
  }
  return out;
}

/**
 * A queued measure's command line re-pointed at a new snapshot of the tree (--repoint, round 42): its `--snapshot` and
 * `--snapshot-head` values replaced, every other word kept (the pinned refs, the copied patches, the queue time); or why
 * it can't be: a measure of `--at`'s commit or `--live` (no snapshot to replace), the snapshot the same (nothing to do),
 * a `--split` whose HEAD moved (its base was pinned from the old HEAD at queue time: queue it again).
 */
export function repointArgs(argv: readonly string[], snap: { readonly commit: string; readonly head: string }): { readonly argv: string[]; readonly from: string; readonly to: string } | { readonly refuse: string } {
  const at = (name: string) => argv.indexOf(`--${name}`);
  if (at("at") >= 0 || at("live") >= 0) return { refuse: "it measures --at's commit or --live: no snapshot of the tree to re-point" };
  const [s, h] = [at("snapshot"), at("snapshot-head")];
  if (s < 0 || argv[s + 1] === undefined) return { refuse: "its command has no --snapshot (queued by an older measure.ts?): queue it again" };
  const [from, to] = [argv[s + 1] as string, snap.commit.slice(0, 12)];
  if (snap.commit.startsWith(from)) return { refuse: `the tree is as queued (snapshot ${from.slice(0, 9)}): nothing to re-point` };
  const oldHead = h >= 0 ? argv[h + 1] : undefined;
  if (argv.includes("--split") && oldHead !== undefined && !snap.head.startsWith(oldHead)) return { refuse: `HEAD moved since it was queued (${oldHead.slice(0, 9)} → ${snap.head.slice(0, 9)}) and --split's base was pinned from the old HEAD: queue it again` };
  const out = [...argv];
  out[s + 1] = to;
  if (h >= 0) out[h + 1] = snap.head.slice(0, 12);
  return { argv: out, from, to };
}

/**
 * `npm run measure -- --repoint [<pid>]` (round 42, the round-41-tangtang report point 1): this worktree's waiting
 * measure re-pointed at a new snapshot of the tree, its ticket's place kept (testlock.ts repointTicket); the tree's kit
 * files checked first as at queue time. Waits a few seconds for the waiter to take it, and says whether it did or its
 * run had started first.
 */
async function repointMeasure(rest: readonly string[]): Promise<number> {
  const lock = testLockFile();
  if (!lock) throw new Error("--repoint: no test lock here (EFSIM_NO_TEST_LOCK, or inside a locked run): no queue to re-point in");
  const mine = liveTickets(queueDir(lock)).filter((x) => x.ticket.worktree === basename(ROOT) && /\bmeasure\.ts\b/.test(x.ticket.command));
  const pid = rest[0] !== undefined ? Number(rest[0]) : undefined;
  if (pid !== undefined && !Number.isInteger(pid)) throw new Error(`--repoint takes a pid (with-lock --status names it), not ${rest[0]}`);
  const picked = pid === undefined ? mine : mine.filter((x) => x.ticket.pid === pid);
  const waiting = picked.filter((x) => x.ticket.claimed === undefined);
  if (!waiting.length) throw new Error(picked.length ? `this worktree's measure${pid ? ` (pid ${pid})` : ""} has started: nothing to re-point (queue it again for the new code)` : `no queued measure of this worktree${pid ? ` with pid ${pid}` : ""} (node scripts/with-lock.ts --status)`);
  if (waiting.length > 1) throw new Error(`${waiting.length} queued measures in this worktree: name one, --repoint <pid> (${waiting.map((x) => `pid ${x.ticket.pid}: ${measuredCommits(x.ticket.command) ?? x.ticket.command.slice(0, 60)}`).join("; ")})`);
  const { file, ticket } = waiting[0] as { file: string; ticket: Ticket };
  if (!ticket.argv) throw new Error(`pid ${ticket.pid} was queued by an older testlock.ts (its ticket has no argv): queue it again`);
  const problem = await treeKitProblem();
  if (problem) throw new Error(`--repoint: ${problem}`);
  const snap = snapshotCommit(ROOT);
  const r = repointArgs(ticket.argv, snap);
  if ("refuse" in r) throw new Error(`--repoint: pid ${ticket.pid}: ${r.refuse}`);
  repointTicket(file, r.argv);
  for (let i = 0; i < 20; i++) {
    await new Promise((done) => setTimeout(done, 500));
    const now = liveTickets(queueDir(lock)).find((x) => x.file === file)?.ticket;
    if (!now) break;
    if (now.argv && now.argv.join(" ") === r.argv.join(" ")) {
      process.stdout.write(`measure: re-pointed: snapshot ${r.from.slice(0, 9)} → ${r.to.slice(0, 9)}, queue place kept (pid ${ticket.pid}${snap.dirty ? "" : `, HEAD ${snap.head.slice(0, 9)}: the tree is clean`})\n`);
      return 0;
    }
    if (now.claimed !== undefined) break;
  }
  throw new Error(`--repoint: pid ${ticket.pid} didn't take the new snapshot (its run started first, or it ended): it measures snapshot ${r.from.slice(0, 9)}; queue again for ${r.to.slice(0, 9)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let argv = process.argv.slice(2);
  // The options before anything else: --help prints the header's usage, a bad option fails in a second, not after the
  // queue's wait (round 13). Inside the lock (no lock file) main parses them again.
  if (printHelp(argv, import.meta.url)) process.exit(0);
  if (argv[0] === "--repoint") {
    try {
      process.exit(await repointMeasure(argv.slice(1)));
    } catch (e) {
      process.stderr.write(`measure: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exit(2);
    }
  }
  let problem: string | null = null;
  try {
    // An edits file is a diff from here on (editsArgs), made now over the code measured.
    if (argv.some((a) => /^--(patch|variant)-edits(=|$)/.test(a))) {
      const atRef = argv.find((a, i) => argv[i - 1] === "--at") ?? argv.find((a) => a.startsWith("--at="))?.slice("--at=".length);
      const read = (f: string) => {
        if (!atRef) return existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : undefined;
        const r = spawnSync("git", ["show", `${atRef}:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
        return r.status === 0 ? r.stdout : undefined;
      };
      argv = editsArgs(argv, read, join(ROOT, "scratch/measure/patches"));
      process.stderr.write(`measure: the edits file(s) made diffs over ${atRef ?? "the working tree"}: ${argv.filter((a, i) => argv[i - 1] === "--patch" || argv[i - 1] === "--variant-patch").map((p) => relative(ROOT, p)).join(", ")}\n`);
    }
    measureOptions(argv);
  } catch (e) {
    problem = `measure: ${e instanceof Error ? e.message : String(e)} (npm run measure -- --help for the options)`;
  }
  if (!problem && testLockFile()) problem = setsProblem(measureOptions(argv).values) ?? (await readingsProblem(((v) => ({ assume: v.assume, variant: [...v.variant, ...v["with-team-ab-variant"]] }))(measureOptions(argv).values)));
  if (problem) {
    process.stderr.write(problem + "\n");
    process.stdout.write("EFSIM-DONE measure fail\n");
    process.exit(2);
  }
  if (testLockFile()) {
    // Under the test lock as a job (a queue: premerges and test suites go first), then this script again inside it.
    // A short job: the side lane, beside a long rule search, never beside a premerge or test suite (testlock.ts).
    // The code is fixed now, at queue time (round 5: agents idled through 10-60 min waits because the run would read
    // the tree when its turn came): a commit of the working tree (at-commit.ts snapshotCommit), measured in its own
    // worktree under scratch/at/ and removed after. --at names a commit itself; --live reads the tree at the start.
    const own = argv.some((a) => a === "--at" || a.startsWith("--at=") || a === "--live" || a === "--snapshot" || a.startsWith("--snapshot="));
    let problem = own ? null : patchProblem(argv);
    if (!problem) {
      const atRef = argv.find((a, i) => argv[i - 1] === "--at") ?? argv.find((a) => a.startsWith("--at="))?.slice("--at=".length);
      const source = (f: string) => (atRef ? gitShow(atRef, f) : readFileSync(join(ROOT, f), "utf8"));
      for (const [i, a] of argv.entries()) if ((a === "--patch" || a === "--variant-patch") && argv[i + 1] !== undefined) problem ??= await kitPatchProblem(a, argv[i + 1] as string, source);
    }
    // The working tree's own kit edits, loaded now (round 27, the Typhoeus ranking report point 2: a kit the loader
    // refuses failed the queued measure after its start).
    if (!problem && !own) problem = await treeKitProblem();
    if (problem) {
      process.stderr.write(problem + "\n");
      process.stdout.write("EFSIM-DONE measure fail\n");
      process.exit(2);
    }
    const resolveRef = (ref: string) => {
      const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
      return r.status === 0 ? r.stdout.trim() : null;
    };
    // The refs as they are now (pinRefs): a commit made during the wait doesn't reach the run, its split included. A
    // --split with no --base on the snapshot: splitBaseDefault (HEAD for a changed tree, else the merge base with main).
    const snap = own ? undefined : snapshotCommit(ROOT);
    let splitBase: { readonly base: string; readonly said: string } | undefined;
    if (snap && argv.some((a) => a === "--split" || a.startsWith("--split=")) && !argv.some((a) => a === "--base" || a.startsWith("--base="))) {
      const r = splitBaseDefault({ dirty: snap.dirty, head: snap.head, mainBase: resolveRef("main") ? git(["merge-base", snap.head, "main"]) || null : null });
      if ("refuse" in r) {
        process.stderr.write(r.refuse + "\n");
        process.stdout.write("EFSIM-DONE measure fail\n");
        process.exit(2);
      }
      splitBase = r;
    }
    const pinned = pinRefs(argv, resolveRef, splitBase);
    if (pinned.said.length) process.stderr.write(`measure: pinned at queue time: ${pinned.said.join(", ")}\n`);
    const args = pinned.argv;
    // A --patch file (and each --variant-patch, round 22) as it is now (edits during the wait don't reach the run),
    // under scratch/measure/patches/, named after the original.
    args.forEach((a, pi) => {
      if ((a !== "--patch" && a !== "--variant-patch") || args[pi + 1] === undefined) return;
      const dir = join(ROOT, "scratch/measure/patches");
      mkdirSync(dir, { recursive: true });
      const original = args[pi + 1] as string;
      const copy = join(dir, `${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${process.pid}-${pi}-${basename(original)}`);
      writeFileSync(copy, readFileSync(resolve(original)));
      args[pi + 1] = copy;
    });
    args.push("--queued", new Date().toISOString());
    if (snap) {
      args.push("--snapshot", snap.commit.slice(0, 12), "--snapshot-head", snap.head.slice(0, 12));
      process.stderr.write(`measure: the code is fixed at queue time (${snap.dirty ? `a snapshot of the working tree, ${snap.commit.slice(0, 9)}` : `HEAD ${snap.head.slice(0, 9)}, the tree is clean`}): keep editing while it waits (a fix found meanwhile: npm run measure -- --repoint re-points this run at the tree, its place kept; --live reads the tree when the run starts)\n`);
    }
    // --split hunks: a part that can't run alone, said now rather than as a "not measured alone" after the wait.
    const opt = (name: string) => {
      const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
      return i < 0 ? undefined : (args[i] as string).includes("=") ? (args[i] as string).split("=").slice(1).join("=") : args[i + 1];
    };
    // A timeline/ or assumptions.ts change: the examples played first (smokeFirstFiles), a broken one refused here.
    if (!args.includes("--no-smoke-first")) {
      try {
        const code = opt("at") ?? opt("snapshot") ?? "HEAD";
        const base = opt("base") ?? (git(["merge-base", "main", code]) || "HEAD");
        const timing = smokeFirstFiles(git(["diff", "--name-only", base, code]).split("\n"));
        if (timing.length && opt("at") !== undefined) process.stderr.write(`measure: ${timing.join(", ")} changed: smoke --examples plays the working tree only, not --at ${opt("at")}: \`npm run smoke -- --at ${opt("at")}\` (or --with-smoke) checks the examples there\n`);
        else if (timing.length) {
          process.stderr.write(`measure: ${timing.join(", ")} changed: smoke --examples first (outside the lock; --no-smoke-first skips it)\n`);
          const r = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "smoke.ts"), "--examples"], { cwd: ROOT, stdio: ["ignore", 2, 2] });
          if (r.status !== 0) {
            process.stderr.write("measure: an example stops playing at this code (smoke --examples above; `npm run -s efsim -- repair examples/<file> --write`): not queued; --no-smoke-first queues anyway\n");
            process.stdout.write("EFSIM-DONE measure fail\n");
            process.exit(1);
          }
        }
      } catch (e) {
        process.stderr.write(`measure: smoke --examples wasn't run first (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
    }
    if (opt("split") === "hunks") {
      const [base, code] = [opt("base"), opt("at") ?? opt("snapshot")];
      if (base && code) {
        try {
          const files = git(["diff", "--name-only", base, code]).split("\n").filter((f) => f && !NOT_CODE(f));
          const parts = hunkParts(diffHunks(execFileSync("git", ["diff", base, code, "--", ...files], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 })), opt("only"));
          const show = (f: string) => spawnSync("git", ["show", `${base}:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 }).stdout ?? "";
          const warn = crossHunkNames(parts.filter((p) => !p.label.startsWith("fixtures/holdout/")), show);
          if (warn.length) process.stderr.write(`measure: --split hunks: parts that use a name only another part declares (measured anyway; each will read "not measured alone"):\n${warn.join("\n")}\n`);
        } catch (e) {
          process.stderr.write(`measure: --split hunks: the parts weren't checked at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
        }
      }
    }
    // --logs-moved-by (round 50, the round-49-statuses report point 4): the view per development log at the code and
    // at the patched code, now, outside the lock; the variant then on the moved logs (measure-gate.ts gatePlan).
    const gateView = opt("logs-moved-by");
    if (gateView !== undefined) {
      const code = opt("at") ?? opt("snapshot") ?? "HEAD";
      const patchAt = args.indexOf("--variant-patch");
      const patchFile = args[patchAt + 1] as string;
      const stamp = `${code.slice(0, 9)}-${process.pid}`;
      const [dirA, dirB] = [join(ROOT, "scratch/at", `gate-${stamp}`), join(ROOT, "scratch/at", `gate-${stamp}-patched`)];
      const devKeys = logKeys(ROOT).filter((k) => !isHoldout(k));
      let plan: ReturnType<typeof gatePlan>;
      let moved: string[];
      try {
        atCommit(code, dirA);
        atCommit(code, dirB, patchFile);
        process.stderr.write(`measure: --logs-moved-by "${gateView}": the view on ${devKeys.length} development log(s) at ${code.slice(0, 9)} and with the patch (outside the lock)…\n`);
        const r = await viewMovedLogs(dirA, dirB, devKeys, gateView, 4, (n) => {
          if (n % 20 === 0) process.stderr.write(`measure: --logs-moved-by: ${n} of ${devKeys.length}\n`);
        });
        moved = r.moved;
        plan = gatePlan(r.moved, devKeys.length, r.failed.length, gateView, SMALL_MEASURE_LOGS);
      } finally {
        removeAtCommit(dirA);
        removeAtCommit(dirB);
      }
      process.stderr.write(plan.line + "\n");
      const at = args.findIndex((a) => a === "--logs-moved-by" || a.startsWith("--logs-moved-by="));
      args.splice(at, args[at] === "--logs-moved-by" ? 2 : 1);
      if (plan.next === "none") {
        process.stdout.write(plan.line + "\nEFSIM-DONE measure pass\n");
        process.exit(0);
      }
      if (plan.next === "logs") args.push("--logs", moved.map(viewId).join(","));
      else args.push("--moved-logs", moved.join(","));
    }
    // A measure of a few named logs (seconds of CPU) runs at once, outside the test lock (round 24, the overlap-clock
    // report point 4: a 2-log measure waited 5 min in the queue for a 3 s run): smallMeasure says when.
    // A run whose answers are kept already (scripts/answer-cache.ts; round 25: a measure again after a docs or probe
    // commit, or of a scripts-only change, waited the queue for seconds of work): keptMeasure says when.
    // A peer ticket computing this run's lacking answers (round 64): wait for it, then the cache is read again below.
    if (!smallMeasure(args) && !args.includes("--fresh")) {
      try {
        const plan = cachePlan(args);
        if (plan) {
          const shaOf = (ref: string) => {
            const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
            return r.status === 0 ? r.stdout.trim() : null;
          };
          const count = (cache: AnswerCache) => plan.entries.filter((j) => !cache.has(j)).length;
          const sides: LackingSide[] = [{ sha: shaOf(plan.code) ?? plan.code, assume: parseReadings(plan.values.assume), lacking: count(plan.codeCache) }, ...(plan.baseCache && plan.base !== undefined ? [{ sha: shaOf(plan.base) ?? plan.base, assume: {}, lacking: count(plan.baseCache) }] : [])];
          const { order, history } = liveQueue();
          const peers = coveringPeers(order, sides, shaOf);
          if (peers.length) {
            const endsIn = Math.max(...peers.map((p) => ticketEndsIn(order, p.ticket, history)));
            const wait = !args.includes("--no-wait-peer") && endsIn <= PEER_WAIT_MAX_MS;
            for (const l of peerLines(peers, sides.reduce((n, s) => n + s.lacking, 0), endsIn, !args.includes("--no-wait-peer"))) process.stderr.write(l + "\n");
            if (wait) {
              let beats = 0;
              const waited = await waitForTickets(peers.map((p) => p.ticket.pid), (left) => {
                if (++beats % 6 === 0) process.stderr.write(`measure: still waiting for ${left.map((t) => `${t.worktree}'s measure (${t.claimed !== undefined ? "running" : "queued"})`).join(", ")}\n`);
              });
              process.stderr.write(`measure: the peer measure ended after ${Math.round(waited / 60_000)} min: reading the answer cache again\n`);
            }
          }
        }
      } catch (e) {
        process.stderr.write(`measure: the queue's peer measures weren't checked (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
    }
    // The answers kept and the work left (keptWork), once: measureTicket's unaided-only estimate reads it too.
    let work: KeptWork | null | undefined;
    const keptWorkOrNull = (a: readonly string[]): KeptWork | null => {
      if (work === undefined) {
        try {
          work = keptWork(a);
        } catch {
          work = null;
        }
      }
      return work;
    };
    let kept: string | null = null;
    try {
      kept = smallMeasure(args) ? null : keptMeasure(args);
    } catch (e) {
      process.stderr.write(`measure: the answer cache wasn't checked at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
    }
    const small = smallMeasure(args) ?? kept;
    if (small) {
      process.stderr.write(`measure: ${small}: not queued for the test lock\n`);
      process.env.EFSIM_NO_TEST_LOCK = "1";
    } else {
      // A long queue: the narrower form said while waiting is still a choice (narrowerLines).
      try {
        const ticket = measureTicket(args, lockHistory(), keptWorkOrNull(args));
        for (const l of ticket.lines) process.stderr.write(l + "\n");
        const est = queueEstimate(ticket.kind, ticket.label, Date.now(), ticket.expected);
        // The variants' routes as the run will decide them (variantRoutes), for the estimates' lines.
        let routes: VariantRoute[] = [];
        try {
          const codeAt = opt("at") ?? opt("snapshot");
          routes = variantRoutes(args, (f) => (codeAt ? gitShow(codeAt, f) : readFileSync(join(ROOT, f), "utf8")));
        } catch (e) {
          process.stderr.write(`measure: the variants' routes weren't worked out at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
        }
        for (const l of variantWorkLine(args, queueEstimate("short", "measure.ts")?.runMs, routes)) process.stderr.write(l + "\n");
        try {
          for (const l of [...cacheCoverageLine(args), ...queuedCostLines(args, routes)]) process.stderr.write(l + "\n");
        } catch (e) {
          process.stderr.write(`measure: the answer cache wasn't counted at queue time (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
        }
        const code = opt("at") ?? opt("snapshot") ?? "HEAD";
        const base = opt("base") ?? (git(["merge-base", "main", code]) || "HEAD");
        const dev = logKeys(ROOT).filter((k) => !isHoldout(k)).map((key) => ({ key, text: readFileSync(join(ROOT, "fixtures", key), "utf8") }));
        const lines = est ? narrowerLines(est.waitMs, args, execFileSync("git", ["diff", base, code], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 }), dev, lastMovedLogs()) : [];
        for (const l of lines) process.stderr.write(l + "\n");
      } catch (e) {
        process.stderr.write(`measure: the narrower form wasn't worked out (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
      }
      try {
        const lock = testLockFile();
        const code = opt("at") ?? opt("snapshot");
        if (lock && code) {
          const isAncestor = (a: string, b: string) => spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd: ROOT }).status === 0;
          for (const l of stackedLines(liveTickets(queueDir(lock)).map((x) => x.ticket), basename(ROOT), code, isAncestor)) process.stderr.write(l + "\n");
        }
      } catch {
        // only a hint
      }
    }
    const queued = [process.execPath, fileURLToPath(import.meta.url), ...args];
    const sha = (ref: string) => spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" }).stdout?.trim() || null;
    const ticket = measureTicket(args, lockHistory(), small ? null : keptWorkOrNull(args));
    void runLockedAsync(queued, { kind: ticket.kind, who: "measure", done: "measure", label: ticket.label, ...(ticket.expected !== undefined ? { expected: ticket.expected } : {}), answers: ownTicketAnswers(queued.join(" "), sha) }).then((c) => (process.exitCode = c));
  } else {
    startRun("measure", argv.join(" "));
    main(argv).then(
      (code) => {
        // --with-smoke / --with-team-ab (round 50): smoke and team-ab at the measured code, in this ticket.
        const failedOut = finished ? join(finished.out, "named-tests-failed.json") : undefined;
        const extra = extraJobsOf(argv, finished?.out, failedOut);
        const ran = extra.map((job) => {
          process.stdout.write(`measure: ${job.name} at the measured code (${job.argv.slice(2).join(" ")}), in this measure's ticket\n`);
          const r = spawnSync(job.argv[0] as string, job.argv.slice(1), { cwd: ROOT, stdio: "inherit" });
          return `${job.name} ${r.status === 0 ? "passed" : "FAILED"}`;
        });
        if (ran.length) process.stdout.write(`measure: also ran ${ran.join(", ")} (their EFSIM-DONE lines above); measure's own result below\n`);
        endRun("measure", code === 0 ? "pass" : "fail");
        process.stdout.write(`EFSIM-DONE measure ${code === 0 ? "pass" : "fail"}${failedOut !== undefined ? namedTestsSuffix(failedOut) : ""}\n`);
        process.exitCode = code;
      },
      (e: unknown) => {
        if (finished?.lines.length) {
          try {
            writeFileSync(join(finished.out, "summary.txt"), finished.lines.join("\n") + "\n");
          } catch {
            // the folder went: the lines are printed all the same
          }
          for (const l of finishedLines(finished.lines, finished.out)) process.stdout.write(l + "\n");
        }
        // Its stack's first frames under the message (round 54, the round-53-stage report point 2).
        process.stderr.write(`measure: ${errorText(e)}\n`);
        endRun("measure", "fail");
        process.stdout.write("EFSIM-DONE measure fail\n");
        process.exitCode = 1;
      },
    );
  }
}
