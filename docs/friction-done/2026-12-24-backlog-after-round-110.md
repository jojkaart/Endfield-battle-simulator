# Backlog after improvement round 110 (2026-12-24)

Task: the 38 themes round 110 left to do, in six shares of 12, 11, 10, 12, 11, 10 weighted points (66), each share one
agent's brief. The shares come in the order of what they save per weight, and so do the themes in a share. Three
documents are in two shares each: docs/design/tests.md (1, 3), scripts/probes/README.md (2, 5), docs/design/rules.md (3,
4); no other file is.

The themes are [the triage's](../friction-done/2026-12-23-round-110-triage.md), in its words; it also has what was
closed, and why. A theme's From line names its points by the report's file name without the date: the reports, with
every episode and the suggestions in full, are in docs/friction-done/. "Hit" counts the reports that name a theme's
cause. A new tool, option or guard is worth it only where it was missed at least twice or cost hours once.

Not read by the triage, so still beside this file: the reports of rounds 104 and 106 (ten points), and those of round
109 and later. A branch that closes a theme adds a line under it: "Closed by <branch>, <commit>: how".

## Share 1: the lean core's tools (12)

Nothing waits for it, nothing holds it.

## 1. Keep the built core for every checkout

Hit once, by every locked job on the core. build.ts `KEPT` is under the checkout's own node_modules, so each worktree
and `--at` copy runs cargo again, some 40 s under the lock. Keep it in the main checkout's cache, by the hash of the
core's files as now. Round 110's A left `--at worktree` off as with-lock's default for this reason among others.

- **Needs:** packages/lean/src/build.ts
- **Weight:** 1
- **From:** round-105-lean-searches p2

Closed by round 114, 3ce25d38: kept in the main checkout, built aside and renamed into place, without a lock.

## 2. Done lines for `match`, `builds` and `random`

Hit once, each wait of 6 to 8 minutes polled by hand. scripts/lean.ts prints no `EFSIM-DONE`, so `runstate.ts wait`
can't wait for them.

- **Needs:** scripts/lean.ts, docs/design/tests.md
- **Weight:** 1
- **From:** round-96-a-hits p3

Closed by round 114, db4e4c7f: `EFSIM-DONE lean-<what> pass|fail` from whatever compares, breaks or times.

## 3. `break` says what holds a line

Hit twice. It prints test names or "NO TEST NOTICES"; end each place with "a rule's test", "a comparison only" or
"nothing", and take `--tests <file>`.

- **Needs:** scripts/lean-break.ts, scripts/lean.ts
- **Weight:** 1
- **From:** round-96-d-player p1, round-100-lean-removing p4

Closed by round 114, a81d0ff9: each place ends with what holds it; `--tests`.

## 4. Random fights that report everything

Hit three times. `playRandom` returns at the first difference and the made-up fights after three; its last line says
only how many were equal. List every differing seed and go on; play given seeds; print a meant difference's seed as
known (the slow test has 72 and 195); count what happened in the fights (ultimates cast, control taken and given back),
since 50 equal fights had never met the rule they were run for; let the shrinker keep only what differs in the first
difference's kind (`smallest` follows any).

- **Needs:** scripts/lean-made-up.ts, scripts/lean-made-up-paths.ts, scripts/lean-random.ts, scripts/lean.ts,
  tests/slow/lean-random-lists.test.ts, docs/design/lean-core.md
- **Weight:** 2
- **From:** round-96-c-casts p2, p3, p5, round-96-d-player p5, round-100-lean-removing p3

Closed by round 114, c02d299d: every seed, `--seed n,m,…`, the meant ones in lean-made-up.ts `MEANT`, and a last line of
what the fights had.

## 5. "The same fights as that commit", and one tool that times

Hit three times. `lean.ts same --against <ref>`: the example teams, builds and random lists of both commits' cores,
exactly equal. `speed --against` takes several refs, gives a run and a landing with intervals, takes `--pairs`, and says
what each side played; its advice names options it has (`verdictWords` offers `-n` and `--lock`, which lean.ts lacks).
lean-cost.ts folds into it.

- **Needs:** scripts/lean.ts, scripts/bench-noise.ts, scripts/probes/speed/lean-cost.ts, docs/design/lean-core.md
- **Weight:** 3
- **From:** round-100-lean-removing p1, p2, round-92-lean-stage-2-preparation p6, round-96-d-player p7

Closed by round 114, 024439f5: `same --against <ref>`, and `speed --against <ref>,…` in place of the probe. bench-noise.ts
stays as it is, bench's own advice; lean-speed.ts words its own.

## 6. The mutation test names the fight

Hit three times, 9 to 12 minutes a run. For each unseen place print the first fight that has it and its value; take a
regex of places; give the command with the progress reporter in the header, whose done line it then has.

- **Needs:** tests/slow/lean-mutations.test.ts, tests/helpers/lean.ts, docs/design/lean-core.md
- **Weight:** 2
- **From:** round-96-a-hits p2, round-96-b-kits p4, round-96-d-player p2

Closed by round 114, bbbb0a33: the first test whose fight has the entry, with both values; `EFSIM_LEAN_PLACES`.

## 7. "To add a feature" says all of it, and made-up kits are easier to write

Hit four times. The section's five steps lack the generator's line (`Maker`), the instruction count, and a small grid
over a timing rule's own numbers (a helper `grid`: 180 such fights found in one go what 10,509 random ones didn't).
lean-kits.ts's header gives the default skill's frames and a trigger that never acts. The rotations probe becomes a case
of the comparison test.

- **Needs:** docs/design/lean-core.md, scripts/lean-kits.ts, scripts/lean-made-up.ts, tests/helpers/lean-rules.ts,
  scripts/probes/timing/lean-rotations.ts, tests/lean-comparison.test.ts
- **Weight:** 2
- **From:** round-96-a-hits p1, p4, round-96-b-kits p1, p3, round-96-d-player p4, round-100-lean-removing p5

Closed by round 114, a029ef49: the three steps, `grid`, `never`, the rotations as a test. No helper finds a frame with a
quick or a slow draw: one test needed it.

## Share 2: the review's text and small tools (11)

Nothing waits for it, nothing holds it.

## 8. docs/review.md gets four rules

Hit five times; rounds 91 and 93 made their tables twice. Team tables, searches, snapshots and the journal's numbers
come after the review's fixes; an agent hands back "ready for review" and is resumed; before old code goes, its answers
are saved as JSON lines and compared with; a list or team round doesn't run beside a rule change of the same operators,
and a player or engine brief first runs `runstate.ts --touching`.

- **Needs:** docs/review.md
- **Weight:** 1
- **From:** round-91-melee-hit-stops p3, p4, round-93-player-delays p1, round-95-late-cooldowns p5, round-96-d-player
  p3, round-107-lean-diagnosis p2

Closed by round 112, 6ae9363a: steps 3 and 4 and the paragraphs after the steps say all four.

## 9. Does any test notice?

Hit twice, and by each reviewer. A script that takes a file of named faults (edit.ts's format), puts each alone into an
at-commit copy, runs the named tests and prints which failed or "NOTHING FAILS": lean-break.ts's `brokenAt` and
`failedTests` for TypeScript. In round 105, 11 faults passed 53 tests.

- **Needs:** a new script in scripts/ (the faults), scripts/edit.ts, docs/review.md
- **Weight:** 2
- **From:** round-93-player-delays p4, round-105-lean-searches p1

Closed by round 112, 7a87708c: scripts/faults.ts, named in docs/review.md.

## 10. bench refuses an option it doesn't know

Hit once, an exclusive ticket estimated at 120 min. `parseArgs` takes any other argument for a command to time.

- **Needs:** scripts/bench.ts
- **Weight:** 1
- **From:** round-93-player-delays p3

Closed by round 112, 4b673ff4: refused, `--runs` with `-n` named.

## 11. `which`'s test runs with the usage lines

Hit once, half an hour of queue. tests/which.test.ts gets a `// scans:` header, so lint:changed runs it for a changed
view.

- **Needs:** tests/which.test.ts
- **Weight:** 1
- **From:** round-84-d-unaided p1

Closed by round 112, ab0a72b6: the header line.

## 12. commit-hunks takes every `--edits`

Hit once, a half commit without a word. It should refuse an unknown option, too.

- **Needs:** scripts/commit-hunks.ts, tests/commit-hunks.test.ts
- **Weight:** 1
- **From:** round-89-ring-hit-stops p5

Closed by round 112, 178992fd: node:util parseArgs reads its options.

## 13. edit.ts takes a deleted line's newline along

Hit once. It is a plain replace now.

- **Needs:** scripts/edit.ts, tests/edit-guard.test.ts
- **Weight:** 1
- **From:** round-92-lean-stage-2-preparation p7

Closed by round 112, 5667df2a: whole lines go with their line break, a part of a line alone.

## 14. The entry guard's short spelling passes

Hit once. tests/script-help.test.ts `isGuard` accepts `import.meta.filename` beside `import.meta.url`.

- **Needs:** tests/script-help.test.ts, scripts/probes/README.md
- **Weight:** 1
- **From:** round-94-combo-cooldown p6

Closed by round 112, bfb069f9: `isGuard` takes both; the probes' README needed nothing.

## 15. profile's test asks the commands

Hit once. tests/profile.test.ts reads their text for `--workers`; it should import their options.

- **Needs:** tests/profile.test.ts
- **Weight:** 1
- **From:** round-107-lean-diagnosis p1

Closed by round 112, 2529ab3e: a `// scans:` header instead. Importing the options isn't enough: lint:changed picks tests
by declared names, and a command is a default export.

## 16. The journal's old links don't hold a document

Hit twice. check-links takes a journal entry's link to a gone heading or docs/tried file as a note, not a failure;
`tried.ts adopt` removes the diff that `refresh` just wrote (`git rm -f`).

- **Needs:** scripts/check-links.ts, scripts/tried.ts
- **Weight:** 1
- **From:** round-101-corrosion-stops p4, round-100-lean-removing p6

Closed by round 112, d1fa890d: a note where the entry had the link before the branch; a branch's own new link still fails.

## 17. The final checks fill themselves in

Hit twice, rounds 73 and 84. `friction.ts summary` reads each agent's checks line from premerge's and snapshots' run
records.

- **Needs:** scripts/friction.ts, tests/friction.test.ts
- **Weight:** 1
- **From:** round-84-paperwork p3

Closed by round 112, 216f1a23: from both records, by the commits of the agent's branch. The verdict lines and identity
have no record and still come from the hand-back.

## Share 3: snapshots, examples, measures (10)

Held for round 110's agents until their merge, free since e62c104d. The triage's fourth theme here (slow lean tests
named as not run) is done: B's 8738e2c0.

## 18. A timing change is asked for its quick test

Hit once, about 1.5 hours and a second round of tables. `smoke --examples` ends with the same `EFSIM-DONE smoke pass` as
the whole; it should end `smoke-examples` and say that the timing tests haven't run. snapshots:update and team-ab print
one line where timeline/ or assumptions.ts changed and no plain smoke passed at that code; measure names the command.

- **Needs:** scripts/smoke.ts, scripts/snapshots.ts, scripts/team-ab.ts, scripts/measure.ts
- **Weight:** 2
- **From:** round-91-melee-hit-stops p1

Closed by round 127, f53ec183: `lint:changed` counts smoke's test files without a pass at this code after a change to the
timing rules and names `npm run smoke`, at every commit, so snapshots:update, team-ab and measure don't say it again;
`smoke --examples` ends `EFSIM-DONE smoke-examples`; smoke plays tests/slow/search-beams.test.ts and records its passes.

## 19. A fight that never ends

Hit once, over an hour of the lock. measure's heartbeat names a job past five times its kept seconds, and `advance`
refuses a frame that isn't finite.

- **Needs:** scripts/measure.ts, scripts/measure-worker.ts, packages/engine/src/timeline/advance.ts
- **Weight:** 2
- **From:** round-89-ring-hit-stops p1

Closed by round 127, 9f8d62ae: `advance` refuses a frame that isn't finite, by name; measure names a job still running
after 5 minutes, again every 5 (a flat limit: no log takes a fifth of it).

## 20. Snapshots of the kits or the examples alone

Hit three times; round 82's code commits all went in with `--no-verify`. `snapshots:update -- --kits` and `--
--examples-only`, no lock, seconds, named by the tests that fail (today `EFSIM_UPDATE_SNAPSHOTS=1`, found by reading
tests/snapshot.ts). A paragraph "Replacing an example team". Since round 110, `lint:changed -- --expect "<words>"` lets
such a commit's other checks run.

- **Needs:** scripts/snapshots.ts, tests/snapshot.ts, tests/kits.test.ts, tests/examples.test.ts, docs/design/rules.md
- **Weight:** 2
- **From:** round-82-enemy-attacks p2, round-86-mimino-slot p6, round-99-typhoeus-icon p3

Closed by round 127, 6b95fc41: no option. The failing test itself names the command that writes its snapshot alone, in
seconds and without the lock (`EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/examples.test.ts` or `tests/kits.test.ts`).

## 21. Tests don't pin an example's list or one seed's frame

Hit twice, met in rounds 86 and 98 too. A rule in docs/design/tests.md: any team, or `fixedRules`; a test of a played
fight asserts its claim's bound. The files that must read an example's list are registered with why.

- **Needs:** docs/design/tests.md, scripts/registry-checks.ts, tests/helpers/rule-lists.ts,
  tests/policy-combo-cue.test.ts
- **Weight:** 2
- **From:** round-88-casual-lists p10, round-99-typhoeus-icon p4

Closed by round 127, b6654e75: with another list for all five teams and another rotation for seven examples, five tests
failed beside the examples' snapshot; they read fixed lists now, and the rule is in docs/design/tests.md "A test and the
examples". No register of the readers: five tests don't pay for one.

## 22. team-ab and one variant file

Hit four times. `--variant-patch` on team-ab, and measure, at-commit, with-lock and team-ab all take an edits file or a
diff; "one seed played is the same" instead of "unchanged", with how many seeds differ; a few seeds played at once,
without the lock, where the core plays them.

- **Needs:** scripts/team-ab.ts, scripts/measure.ts, scripts/at-commit.ts, scripts/with-lock.ts
- **Weight:** 2
- **From:** round-94-combo-cooldown p3, round-101-corrosion-stops p5, round-102-log-account p3, round-103-lean-rules p3

Closed by round 127, d0add953: team-ab plays all 32 seeds at once, without the lock, and says how many differ; its
one-seed check, tickets and four options are gone. An edits file is taken wherever a diff is, and the three options for
edits files alone are gone. No `--variant-patch` on team-ab: `at-commit HEAD --patch <file> --run scripts/team-ab.ts` does that.

## Share 4: rule searches and their reports (12)

With or after stage 4's guided analysis, which rewrites the same files (docs/roadmap.md: the rollouts first, round 111).

## 23. An unconfirmed search leaves what was good

Hit twice; 5 of 12 searches, 1 h 40 min for nothing. Beside `<out>.unconfirmed` it writes the longest prefix of its
edits that is confirmed, and ends with one line `Outcome:` kept, kept nothing, unconfirmed or refused.

- **Needs:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts, tests/rules-cli.test.ts,
  docs/design/rules.md
- **Weight:** 2
- **From:** round-88-casual-lists p3, round-86-mimino-slot p3

## 24. One team's edits tried on its neighbours

Hit twice, edits worth 3 to 17%. `--guided --edits-from <list>` offers the other list's edits as candidates.

- **Needs:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts, tests/rules-cli.test.ts
- **Weight:** 2
- **From:** round-88-casual-lists p2, round-98-searches p2

## 25. From a found list to one a person plays

Hit three times, about 25 scratch scripts. `--guided --simplify`: drop or merge one condition at a time while the loss
stays within the error. `rules --rule-variant <n>.<path>=<v>`. The casual profile limits the hardest cue (`hardestRank`
is printed and limits nothing).

- **Needs:** packages/cli/src/guided.ts, packages/cli/src/rules.ts, packages/cli/src/commands/rules.ts,
  packages/engine/src/planning/policyplayer.ts, tests/rules-cli.test.ts, docs/design/rules.md
- **Weight:** 3
- **From:** round-98-searches p1, round-85-rollouts p5, round-88-casual-lists p6

## 26. Look into a list's runs

Hit five times. `rules --timeline <file>` writes the best run as an example's rotation; presses per fight by skill; a
cut names its frame, the buff's end and the lost hit (`CutUltimate` has them, `checkProblems` prints three words);
`--by-kind` with several cases (refused today); under a table of more than three cases, how many were compared and the
command for the best on unused seeds.

- **Needs:** packages/engine/src/planning/policydiag.ts, packages/cli/src/rules.ts, packages/cli/src/commands/rules.ts,
  tests/rules-cli.test.ts, tests/policy-checks.test.ts
- **Weight:** 3
- **From:** round-98-searches p5, p7, round-91-melee-hit-stops p8, round-86-mimino-slot p5, round-84-c-rules p2,
  round-82-enemy-attacks p6

## 27. A refused edit tries the state before a timer

Hit once; Estella's casual search lost a confirmed +5.3% to it. `guardEdits` knows only a timer (`since`). A new rule
for a press takes the `not` conditions the list's rules for it share, and the guard tried first is "not in the state
that was cut" where the game shows it. On Gilberta's list the same guard, tried by hand, gained nothing: measure on
Estella's first.

- **Needs:** packages/cli/src/rolloutedits.ts, packages/engine/src/planning/policydiag.ts, tests/policy-checks.test.ts,
  tests/rules-cli.test.ts
- **Weight:** 2
- **From:** round-88-casual-lists p5

## Share 5: the log check and its documents (11)

Nothing waits for it, nothing holds it.

## 28. A reading states its base rate

Hit twice; round 49 made a reading the default without one. A line in assumptions.md's head and one in the probes'
README: a count of presses for or against a reading comes with how often the ordinary case is pressed.

- **Needs:** docs/design/assumptions.md, scripts/probes/README.md
- **Weight:** 1
- **From:** round-94-combo-cooldown p2, round-102-log-account p1

## 29. The accuracy list moves to open problems

Hit once; four entries had long been built. The backlog's "Needs an accuracy or search task" (about 35) is checked
against the code once and what is left goes to docs/open-problems.md, where lead-status finds it. The list is still in
the backlog after round 84 (docs/friction-done/), which this file doesn't copy.

- **Needs:** docs/open-problems.md, docs/friction-done/2026-12-22-backlog-after-round-84.md (the list)
- **Weight:** 2
- **From:** round-84-paperwork p4

## 30. One place for the standing answer

Hit three times. A `**Stands:**` line per reading with its default, round and figures; the other documents link it; an
overturned argument shrinks to its journal entry.

- **Needs:** docs/design/assumptions.md, docs/open-problems.md, docs/in-game-tests.md
- **Weight:** 2
- **From:** round-94-combo-cooldown p5, round-95-late-cooldowns p3, round-97-who-may-act p4

## 31. The placement expects a hit where the engine lands it

Hit once, 10 frames on every press of a skill. A test plays each kit's skills alone and compares each hit's frame with
logcasts.ts `landingFrames` plus `loggedDelay`.

- **Needs:** tests/placement-paths.test.ts
- **Weight:** 2
- **From:** round-89-ring-hit-stops p4

## 32. The modifier census has one name for a stage factor

Hit once, two of a stage fight's three largest rows. `censusKey` keys it by its text, which three places word
differently; the fix is tried in the report.

- **Needs:** scripts/probes/unaided/modifier-census.ts, tests/unaided-census.test.ts
- **Weight:** 1
- **From:** round-84-d-unaided p3

## 33. The rule or the placement?

Hit once, by the author and the reviewer apart; a wrong cause was committed. `hits --against <id>=<r> --holds-of plain`
replays the reading with the plain run's hidden holds, and the ramp's readings can leave out the clock's own bounds.
Both needed patched copies or scripts.

- **Needs:** packages/logs/src/logcheck.ts, packages/logs/src/rampsteps.ts, packages/logs/src/views.ts,
  packages/cli/src/commands/zmdlogs/hits.ts
- **Weight:** 3
- **From:** round-101-corrosion-stops p1, p2

## Share 6: the rest (10)

Its first theme waited for A's merge, which is in; its last one is B's, not the triage's.

## 34. Short jobs in the short lane

Hit twice. In 72 hours short jobs waited 4463 min, a median of 8 min; in the last 12, `efsim rules` runs of 2 min waited
up to 54 (`with-lock --history`). Try an order by time waited over time expected with `--history --what-if`, and
premerge's `SHORT_HOLD_MS` (2 min) at five. A took the overrun factor out (212c46d3): in its replay of 72 h the waits
fell from 6,980 to 5,460 min. An order by time waited over time expected is still untried.

- **Needs:** scripts/lockqueue.ts, scripts/premerge.ts
- **Weight:** 2
- **From:** round-84-a-lint-guard-records p1, round-90-lean-core p10

## 35. Who uses this attribute, and does the engine read it?

Hit twice. `efsim gamedata attribute <n|name> [--slot]`: each modifier with its slot and "read by …" or NOT READ, an
enemy's buffs too. `who 100` finds every number 100.

- **Needs:** packages/cli/src/commands/gamedata.ts, packages/cli/src/enemyview.ts
- **Weight:** 2
- **From:** round-95-late-cooldowns p1, backlog-after-round-84 p8

## 36. A press judged ahead starts where it would later

Hit once, a press 5 frames early past every suite. A test that sweeps `earliestStart` from now and from each later
frame, and `mayMove` as a table over the scheduled kinds, so a new kind must be entered.

- **Needs:** packages/engine/src/timeline/timing.ts, a new sweep test in tests/
- **Weight:** 2
- **From:** round-97-who-may-act p1

## 37. One function for a press's cooldown

Hit once, a brief written on a wrong count. cooldownsview.ts gives the rows, `cooldownGroupSets` read, and the three
probes take them.

- **Needs:** packages/logs/src/cooldownsview.ts, scripts/probes/timing/cooldown-triggers.ts,
  scripts/probes/timing/cooldown-triggers-report.ts, scripts/probes/timing/cooldown-ends.ts
- **Weight:** 2
- **From:** round-95-late-cooldowns p2

## 38. Tests that run one command read all of scripts/

81 of the 406 default test files read scripts/ whole, because the CLI they import does: which.ts lists the folder,
repair.ts, viewlock.ts and unaided.ts join a path from it. An edit of any script runs them again, in lint:changed and in
premerge (tests/rules-cli.test.ts alone takes over a minute). A test that needs one command could import that command
alone.

- **Needs:** packages/cli/src/which.ts, packages/cli/src/commands/repair.ts, packages/cli/src/viewlock.ts,
  packages/cli/src/commands/zmdlogs/unaided.ts, the tests that import the CLI whole
- **Weight:** 2 (this file's estimate; neither the triage nor B gave one)
- **From:** round 110's agent B (its journal entry's "Left")

## Waiting

- **For stage 3 step 4, contribution on the core**, which replaces contribution.ts: backlog-after-round-84 p1, p2, p3,
  p4 (who made a modifier; what a cast spent; whose trigger an SP grant is; two comments that mislead).
- **For stage 4, the guided analysis, the rollouts and the tree search on the core**, after which the old rule player,
  rulespool.ts and the driver go: round-84-c-rules p3 (what rule-runs `--base` times), round-85-rollouts p3, p4 (a
  crashed worker of a probe; an engine error dropped in silence), round-86-mimino-slot p2 (one run that throws loses the
  batch; its second half is fixed: 0dbbb4cd), p4 (a chain of searches and the lock), round-91-melee-hit-stops p5
  (wake.ts's reader is the old driver).
- **For stage 3 step 5, the last refusals**: round-92-lean-stage-2-preparation p3 (the census against every enemy).
- **For nothing any more: round 106's icon rule is merged** (03c611f1). It left the reading `ready` of
  combo-window-cooldown as it was (actions.ts openCombo sets the window's end from a future start, which every stop
  moves): drop it or build it on the cooldown's own event, round-99-typhoeus-icon p2 (its report's weight 2). With it: a
  report's rule table against the windows the replay opens, p1 (2), and the three values the kept gate records lack,
  round-94-combo-cooldown p1 (3). The last two edit scripts/probes/timing/cooldown-triggers*.ts, as share 6's fourth
  theme does.

## Parked

Unchanged: the list in [the backlog after round 84](../friction-done/2026-12-22-backlog-after-round-84.md) under
"Parked". A new report that hits an entry brings it back with its full text from there.

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): a hold-out's output is aggregates only, no split by
  mechanism and no stable label for a hold-out, hashed or not, since either points an agent at which rule to tune
  against the hold-outs (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is
  traced on development logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates
  as the check.

## Needs an accuracy or search task (not friction work)

Not carried here: the list (about 35 entries) is in [the backlog after round
84](../friction-done/2026-12-22-backlog-after-round-84.md) until theme 29 checks it against the code and moves what is
left to docs/open-problems.md.

## Outcome (round 133)

- 1 (Keep the built core for every checkout): done by round 114, 3ce25d38
- 2 (Done lines for `match`, `builds` and `random`): done by round 114, db4e4c7f
- 3 (`break` says what holds a line): done by round 114, a81d0ff9
- 4 (Random fights that report everything): done by round 114, c02d299d
- 5 ("The same fights as that commit", and one tool that times): done by round 114, 024439f5
- 6 (The mutation test names the fight): done by round 114, bbbb0a33
- 7 ("To add a feature" says all of it, and made-up kits are easier to write): done by round 114, a029ef49
- 8 (docs/review.md gets four rules): done by round 112, 6ae9363a
- 9 (Does any test notice?): done by round 112, 7a87708c
- 10 (bench refuses an option it doesn't know): done by round 112, 4b673ff4
- 11 (`which`'s test runs with the usage lines): done by round 112, ab0a72b6
- 12 (commit-hunks takes every `--edits`): done by round 112, 178992fd
- 13 (edit.ts takes a deleted line's newline along): done by round 112, 5667df2a
- 14 (The entry guard's short spelling passes): done by round 112, bfb069f9
- 15 (profile's test asks the commands): done by round 112, 2529ab3e
- 16 (The journal's old links don't hold a document): done by round 112, d1fa890d
- 17 (The final checks fill themselves in): done by round 112, 216f1a23
- 18 (A timing change is asked for its quick test): done by round 127, f53ec183
- 19 (A fight that never ends): done by round 127, 9f8d62ae
- 20 (Snapshots of the kits or the examples alone): done by round 127, 6b95fc41
- 21 (Tests don't pin an example's list or one seed's frame): done by round 127, b6654e75; the register of readers by round 130
- 22 (team-ab and one variant file): done by round 127, d0add953
- 23 (An unconfirmed search leaves what was good): dropped: a search takes minutes now, not hours, and its `.unconfirmed` list can be a start of the next one
- 24 (One team's edits tried on its neighbours): done by round 133, 09fa2648: a neighbour's list is a start of its own
- 25 (From a found list to one a person plays): done by round 123, 45c52bd2 (the ladder), and round 130 (`--forms`, a rule changed a line)
- 26 (Look into a list's runs): done in part (timeline-from-list.ts writes a list's best run as a rotation); the rest dropped: `diagnose` and `--forms` answer it
- 27 (A refused edit tries the state before a timer): dropped: one list, since searched again from several starts
- 28 (A reading states its base rate): carried (2026-12-26-backlog-after-round-133.md point 13)
- 29 (The accuracy list moves to open problems): dropped as a task: the list is about replaying and placing logs, which the lean core's stage 5 builds anew; docs/roadmap-details.md names it there and keeps its entries on the engine
- 30 (One place for the standing answer): dropped: a second line to keep in step with the registry's default and the evidence beside it
- 31 (The placement expects a hit where the engine lands it): carried (2026-12-26-backlog-after-round-133.md point 11)
- 32 (The modifier census has one name for a stage factor): carried (2026-12-26-backlog-after-round-133.md point 8)
- 33 (The rule or the placement?): dropped: a tool for the old log check's hidden holds, met in one round
- 34 (Short jobs in the short lane): done by round 133, 5f24f28d: the lane that starts it sooner; the order by time waited made the waits longer
- 35 (Who uses this attribute, and does the engine read it?): the enemy's side carried (2026-12-26-backlog-after-round-133.md point 3); the general view dropped: one question asked for it
- 36 (A press judged ahead starts where it would later): dropped: one episode, in the engine that goes at stage 5
- 37 (One function for a press's cooldown): dropped: the reading its probes were for is settled (round 97)
- 38 (Tests that run one command read all of scripts/): done by round 133, 783e7e2e, f576ff67 and 74171ebe
