# Round 126: every team's list again after a rule change, and its pages (2026-12-25)

Task: search the rule lists of six teams and the stand-ins of two slots again
under round 124's rule, and write the team pages with every number from one
commit. Result: merged at f2feac88. Branch: worktree-agent-a658bfb056211be43,
base d263f94e. About 11.5 h and 575 calls from the run's own record; the
lists were found in the first 7 h, the rest was builds, numbers, pages and
waiting for round 128.

## 1. A team page is filled in by hand, and a changed rule or build fills it in again

- **What happened:** the five team pages hold several hundred measured numbers
  (DPS by player and start, paired changes, ablations, contribution, DPS by
  reaction, who is controlled, weapons). None could be made again from what is
  committed. I built that in scratch/: `final.ts` (some 40 jobs in two
  processes, about half an hour each), `forms.ts` and eleven files of ablation
  forms, and a template per page with tokens (`{{G kay.p.old>kay.p.new
  tight}}`) that `fill.ts` fills in. The whole set was then made three times: a
  rehearsal at the old engine, at round 128's first commits, and at the merge.
  With the templates each new filling took minutes; the page before that took
  hours. All of it goes with the worktree, so the next rule change starts
  from nothing again.
- **Cause:** a page holds results and not where they come from.
  scripts/probes/planning/page-numbers.ts knows every list and compares two
  commits, but gives one number a list, for the player it is made for, and
  writes to a file, not to a page. The ablation forms behind a page's "what
  each part is worth" are committed nowhere.
- **Suggestion:** `node scripts/team-pages.ts [--check] [<team>…]`, as
  readme-accuracy.ts does the README's tables:
  (a) a team's cases in one committed file beside its page (lists, scenarios,
  the ablation forms, variants, seeds);
  (b) the page keeps its text, a number stands behind a marker naming its
  token, and the script writes the numbers, never the words;
  (c) the page's head says the commit and seeds, and `--check` (no fights
  played) says which pages were made with other lists, builds or engine code.
  page-numbers.ts becomes a part of it. The scratch files named above are a
  working start: the lead can still take them from the worktree.
- **Files:** scripts/team-pages.ts (new), scripts/probes/planning/page-numbers.ts, scripts/readme-accuracy.ts, docs/teams/README.md, docs/design/rules.md
- **Weight:** 6
- **Why it helps:** a rule change then costs machine time for the pages, and a
  stale page says so itself. Markers make a page's source harder to read; that
  is the price.

Closed by round 130: scripts/team-pages.ts, a page's cases in docs/teams/<page>.forms (docs/design/rules.md "The team
pages' numbers"). page-numbers.ts is gone.

## 2. Rule runs are played again although nothing they read has changed

- **What happened:** round 128's last commits touched flight times of Liino's,
  Yvonne's and Zhuang Fangyi's and a stage. I played all cases of the pages
  again at the merge. In the filled pages only the teams with Liino had moved:
  Gilberta's, Mimino's and Estella's pages came out the same to the digit.
- **Cause:** measure keeps its answers by code and fixture; rule runs keep
  nothing. "Everything at one commit" can then only be shown by playing it.
- **Suggestion:** keep each fight's DPS under the compiled model's text (what
  `lean.ts models` compares), the list, the player, the start, the seed and a
  hash of the core's Rust and of the player's code. A kit change then replays
  only teams with that kit; a change of the core replays all. First use:
  page-numbers.ts and the pages' script of point 1. Before building it, count
  over the last ten engine rounds how many left the core alone: that is what it saves.
- **Files:** packages/cli/src/ruleruns.ts, packages/lean/src/build.ts, scripts/answer-cache.ts, scripts/probes/planning/page-numbers.ts
- **Weight:** 4
- **Why it helps:** the second and third payment of a round like this one get
  small, and the numbers stay provably of one commit.

Closed by round 130, counted and not built: over the last ten merges that touched the core, the engine or a kit (rounds
118 to 128) the core's Rust was the same in 5, comments aside, and 60 of 140 replays (14 page scenarios a merge) would
have been spared, 43%; over the last 18 merges 116 of 252, 46%. Under half, and nothing at all in a round that changes
the core. All pages are one command and 27 min of one thread; `--check` names those that need it.

## 3. The lists were searched while the rules they are searched for still moved

- **What happened:** round 128 ran beside this one and changed the same
  engine. The lead warned early, so I put the final tables last; still, the
  numbers were made ahead at a trial merge, then again, and from 12:59 to 14:28
  I mostly waited for the merge. After it came a build correction's
  consequences, a known error found by round 129, and four more searches.
- **Cause:** a round that depends on the engine's timing was started beside one
  that changes it. The order "rules and builds first, then lists, then pages"
  is written nowhere. And a sub-agent has no way to wait for a commit: I wrote
  a loop of 9.5 min calls.
- **Suggestion:** (a) docs/design/rules.md and the lead's brief: lists and
  pages start once no open round changes packages/engine, packages/lean/core or
  the owner's builds; what must start earlier hands back lists only, and one
  small round makes the numbers for everything. (b) What worked is written down
  beside it: `git merge-tree --write-tree HEAD <branch>`, `git commit-tree` on
  the result and at-commit.ts on that hash give a trial merge's numbers without
  touching a branch. (c) `node scripts/runstate.ts wait --merged <commit>
  --limit 9.5`.
- **Files:** docs/design/rules.md, scripts/runstate.ts
- **Weight:** 2
- **Why it helps:** about two hours of this round.

## 4. The searches start too near the old list; hand forms were the way out

- **What happened:** after the rule, `--guided` from an old list mostly stayed
  beside it. The gains came from short lists written by hand with an answer to
  the new rule, and neighbour-walk.ts from the best of them: Ink Melt's went
  from complexity 86 to 52 and gained 17 to 21%. That took 61 calls of a scratch
  script that reads a list in one line a rule
  (`8 u:Typhoeus & s:electrification > Typhoeus.u`), copies another form and
  replaces, drops or moves a rule, and plays all of them paired. Round 118
  wrote the like (its point 1: 60 to 130 forms a team).
- **Cause:** every search climbs from one list. The committed way to try a form
  is a whole JSON file each.
- **Suggestion:** (a) commit the short notation as `efsim rules --forms <file>`
  (scratch/forms.ts, 104 lines, is a working start); point 1's ablations use the
  same files. (b) neighbour-walk.ts takes several starts, gives each one step,
  and goes on with the best two. (c) A `bare` start (guided-ab.ts bareList: each
  press once, no conditions) is always among them.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts, scripts/probes/planning/neighbour-walk.ts, scripts/probes/planning/guided-ab.ts, docs/design/rules.md
- **Weight:** 4
- **Why it helps:** two rounds in a row found their lists this way, each with
  scripts of its own.

Closed by round 130 but for (b): `efsim rules --forms <file>` (docs/design/rules.md "Many lists in one file"), and
`--bare` on neighbour-walk.ts. (b), several starts in one walk, stays open.
Closed by round 133, 09fa2648, for (b): `rules --guided` takes several lists, searches from each quickly and walks on from
the best; without a list it begins with the team's simple ones (cli searchstarts.ts). neighbour-walk.ts is gone.

## 5. A fast player's list tuned to 0.3 s

- **What happened:** precise lists that led at 0.3 s fell behind at 0.45 s; I
  found it only when the lead asked for the numbers by reaction. From then on
  the walks ran with `--reactions 0.2,0.3,0.4,0.5`. The last one, Liino's in
  Wulfgard's slot, still gains 4.1% at 0.2 s, 3.8% at 0.3 s and nothing at 0.6 s.
- **Cause:** 0.3 s alone is the default of neighbour-walk.ts, and `--guided`
  has no other choice; the warning is in the walk's header.
- **Suggestion:** `--reactions` becomes the walk's default for `tight`, and
  `rules --guided` learns it. Its final line prints the list against its start
  at 0.2, 0.3 and 0.45 s whatever it was judged at.
- **Files:** scripts/probes/planning/neighbour-walk.ts, packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts
- **Weight:** 2
- **Why it helps:** no player has 0.3 s to the frame. A step costs no more: the
  seeds are shared out among the reactions.

Closed by round 133, 09fa2648, but for the default and the last line: `rules --guided --reaction 0.2,0.3,0.4,0.5` judges
every list at each in turn. One delay stays the default, and the report doesn't print the list at others.

## 6. One build stands in many files

- **What happened:** "every 5-star weapon at full dupes" was one sentence. It
  became 13 scenario files, the roster, three pages' build tables and the
  examples' snapshot, and a script to find every use. The variants repeat the
  whole team, and each -zero file repeats it again.
- **Cause:** only examples/roster.json can say `"from"`; a scenario can't, so
  nothing holds two copies of an operator's build together.
- **Suggestion:** a scenario's team member may be `{ "roster": "Wulfgard" }`
  with overrides, and a -zero file names its full one and the start energy
  alone. Until then a test: a build that differs from the roster's in an owner's
  team says why, by name.
- **Files:** examples/roster.json, schemas/scenario.schema.json, packages/cli/src/simulate.ts, packages/cli/src/slot.ts, tests/examples.test.ts
- **Weight:** 3
- **Why it helps:** the owner corrects a build now and then; it was asked for in
  the middle of the final numbers here.

## 7. A test read the example lists that searches replace

- **What happened:** five tests of tests/slot.test.ts, a round old, failed with
  the new lists. They read fixed copies now (tests/helpers/rules/). This is
  point 21 of the backlog after round 110, hit again.
- **Cause:** CLAUDE.md has the rule, nothing checks it.
- **Suggestion:** a source scan as the other registries have: a test file that
  reads `examples/**/*.rules.json` is in a list with its reason, or fails.
- **Files:** tests/slot.test.ts, tests/helpers/rule-lists.ts, scripts/registry-checks.ts
- **Weight:** 1
- **Why it helps:** whoever searches a list isn't the one who wrote the test.

Closed by round 130: tests/example-list-readers.test.ts, a line of why per reader.

## 8. A page's 60 s total goes stale unseen

- **What happened:** round 124's point 4, once more: Estella's page said
  3,548,272 after round 128 had changed the timeline to 3,529,716. I found it
  only because I had written it on my list.
- **Cause:** and **suggestion:** as there; or a token of point 1.
- **Files:** scripts/check-links.ts, docs/teams/estella-si-akekuri-arcane.md
- **Weight:** 1
- **Why it helps:** the owner reads these pages.

Closed by round 130: a marker of point 1 (`<!--ink-melt 60s-->`), compared by `--check` and written without a fight.

## What worked well

- neighbour-walk.ts: 3 to 8 minutes to "none of 1,300 kept", a clear end.
- at-commit.ts: the final numbers ran at a fixed commit while I edited here.
- `rules` without the lock, seconds a list: 512 seeds are cheap enough that no
  gain had to be guessed.
- `premerge --preflight` said that no log snapshots were due; one premerge, passed.
- The lead's early word on round 128, and the hand-back after two teams.

## Outcome (round 133)

- 1 (A team page is filled in by hand, and a changed rule or build fills it in again): done by round 130: scripts/team-pages.ts
- 2 (Rule runs are played again although nothing they read has changed): dropped by round 130, counted: under half the replays would be spared
- 3 (The lists were searched while the rules they are searched for still moved): the order carried (2026-12-26-backlog-after-round-133.md point 13); the rest dropped: the lead's briefs give the order now, and a sub-agent isn't left waiting for a merge
- 4 (The searches start too near the old list; hand forms were the way out): done by round 130 (`--forms`) and round 133, 09fa2648 (several starts)
- 5 (A fast player's list tuned to 0.3 s): done by round 133, 09fa2648 (`--reaction` with several delays), but the last lines at other delays: carried (2026-12-26-backlog-after-round-133.md point 9)
- 6 (One build stands in many files): carried (2026-12-26-backlog-after-round-133.md point 7); the test alone, no new form of scenario file
- 7 (A test read the example lists that searches replace): done by round 130: tests/example-list-readers.test.ts
- 8 (A page's 60 s total goes stale unseen): done by round 130: a marker of the pages' script
