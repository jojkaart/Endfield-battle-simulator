# Friction: accuracy round 30, team buffs and Arts readings (Arcane, Tangtang, Xaihi)

Branch worktree-agent-ad0b47a48631193c9, base main 13c7fd2. The round's fixes (Tangtang's dive that hit nothing,
Xaihi's crystal before the log): docs/journal/2026-12-01-12-round-30-team-buffs-tangtang-s-dive-that-hit-nothing-xaihi-s.md.

## 1. commit-hunks put a hunk at its pre-edit line numbers (a broken commit)

- **What happened:** logcasts.ts had three hunks: a new import at the top, one in `groupsOf`, one in `choose`. `node
scripts/commit-hunks.ts packages/logs/src/logcasts.ts --function choose -F scratch/msg2.txt` committed a0ede44 with the
`choose` hunk's three lines inserted after the loop's closing braces, outside the loop (`r` out of scope: the commit
didn't compile). The next commit (the rest of the file) "moved" them back. I had to `git reset --soft HEAD~2` and commit
both functions together.
- **Cause:** apparently the hunk is applied to HEAD's text at the working tree's line numbers, without the offset of the
earlier hunk (the import line) that it left out.
- **Suggestion:** apply the chosen hunks with `git apply --cached --recount` from a diff built per hunk (or let git
compute offsets: `git diff -U0` hunks applied to the index in order), then typecheck the staged tree (or at least
compare the staged file with the working file minus the other hunks) before committing; refuse when they differ.
- **Why it helps:** "one function, committed alone" is the rule for shared files; the tool that makes it easy must never
produce a commit that doesn't build.
- **Files:** scripts/commit-hunks.ts.

## 2. The brief's "may touch" list missed the unheld files the fixes live in

- **What happened:** the brief listed buffreplay.ts, logcasts.ts, landing.ts, actions.ts as "may touch with a note".
Both fixes belonged elsewhere: castassembly.ts (a cast inferred before the log, next to castsBeforeLog), replayrun.ts
(one line: the log-driven events) and replaysteps.ts (an `only` filter on an event step). No agent held them; I touched
each in one function with a note naming both other agents, but had to decide that myself against the brief's letter.
- **Cause:** the lead's split names hot files from earlier leads (`lead-files.ts`); the cast-assembly passes and the
replay's step list weren't among this lead's earlier fixes.
- **Suggestion:** CLAUDE.md "The lead" already says a question-first brief lists unheld files as "may touch with a note";
make `lead-files.ts --split` print the unheld files of the families `replay` and `placement` always (castassembly.ts,
replayrun.ts, replaysteps.ts are where any "the log shows a cast/event the replay lacks" fix lands), and say in the brief
template that an unheld file is "may touch with a note" by default.
- **Files:** scripts/lead-files.ts, CLAUDE.md ("The lead").

## 3. A differences line read "engine [] log [x]" where the engine had x and the log listed it twice

- **What happened:** 94e2 at 41.83 s: `zmdlogs hits --json` showed `wpn_funnel_0016.will_susc: engine [] log [damageTaken
0.096]` while the landing's modifiers carried will_susc 0.096. The log listed buff_wpn_funnel_0016_will_dmg ×2 (one
lane with effects 1 and one with effects 0, per application), so the "difference" was the second entry. The brief
quoted the line as "the log lists it and the replay doesn't", and I spent a while looking for why the replay lacked a
buff it had. The real cause of the ×1.11–1.18 was elsewhere (a trigger's hits placed as a battle skill).
- **Cause:** the difference is a multiset difference printed without the common part.
- **Suggestion:** print a differing count as "engine 1×, log 2× [damageTaken 0.096]" (or "log +1"), and note in the
differences view's header when a log entry has `effects 0` (ZMDLogs lists a zero-effect twin of some lanes).
- **Files:** packages/logs/src/logeffects.ts (the difference), packages/logs/src/views.ts (the line).

## 4. `zmdlogs hits --json` prints a non-JSON first line

- **What happened:** `zmdlogs hits 94e2 --json | jq …` failed with "Invalid numeric literal at line 1": the first stdout
line is `hits /path/to/fixture.json`. With `| head -3 | jq` it had worked by luck of the line order. I filtered with
`grep '^{'`.
- **Suggestion:** send that line to stderr when `--json` is given (stdout only JSON lines), as the CLAUDE.md example `jq
'.hits[0]'` suggests for fixtures.
- **Files:** packages/cli/src/commands/zmdlogs.ts (the hits command), packages/logs/src/views.ts.

## 5. Two measures queued at a code that changed while they waited

- **What happened:** a full `measure --base 13c7fd2` and a `--variant` run waited ~15 min in the lock's queue; meanwhile I
changed the placement (world-time anchor, pinned trigger landings), so both would have measured stale code. I stopped
them and re-queued, losing the queue position.
- **Suggestion:** `measure` could print, when it finally starts, whether the working tree's code differs from its queued
snapshot ("the tree moved on since queued: 3 files"), and a `--requeue-if-stale` flag that swaps in the current tree's
snapshot keeping its place in the queue.
- **Files:** scripts/measure.ts, scripts/with-lock.ts.

## What worked well

- `zmdlogs raw --buffs/--events` and `zmdlogs casts --from/--to` found both causes in minutes: Xaihi's Amp lane at 4.12 s
  before any battle-skill event, and the 17.5× "stare" that was an early rogue wave.
- `measure --logs a,b,c` (three logs, outside the lock) for every step: 30 s per try.
- The log-driven event step (replaysteps.ts ReplayEventStep, engine replayEvent with `only`) took a new kind of logged
  event with a dozen lines, as round 20 intended.

## Outcome (round 29)

- 1 (commit-hunks put a hunk at its pre-edit line numbers (a broken commit)): done (414ff69): reproduced at the base
  (an import hunk left out above a loop's insertion: the insertion landed after the loop's brace, `git apply
  --unidiff-zero` placing it by its working-tree line); the chosen hunks are now applied here by the index's line
  numbers alone (applyHunks), all hunks must rebuild the working file, and the staged file must typecheck with no
  error the working file lacks (fileErrors, about a second; `--no-typecheck` skips it).
- 2 (The brief's "may touch" list missed the unheld files the fixes live in): done (7bb0bf4): `lead-files --split`
  ends with the replay and placement families' files no agent holds, "may touch with a note" by default; the brief
  template's line is proposed for the lead (round 29's "For the lead").
- 3 (A differences line read "engine [] log [x]" where the engine had x and the log listed it twice): done (785cea8):
  an entry both sides have by other counts prints both, "log [damageTaken 0.096 +1 (2× against the replay's 1×)]"
  (94e2 41.83 s). The effects-0 note isn't: the fixtures keep no such mark of the detail's lane, so the view can't
  tell a zero-effect twin from a second application.
- 4 (`zmdlogs hits --json` prints a non-JSON first line): already so: at the base `zmdlogs hits 94e2 --json
  2>/dev/null | head -c 120` starts `{"fixture":…`; the `hits <path>` line is progress on stderr (a `2>&1`, or the
  tool's merged output, shows it first). `| jq` reads stdout alone.
- 5 (Two measures queued at a code that changed while they waited): done (89be955): a snapshot run says at its start
  when the tree's code moved on since it was queued and that `--live` (which keeps the queue's place and reads the
  tree at the start) measures the current tree. `--requeue-if-stale` not built: `--live` is that run.
