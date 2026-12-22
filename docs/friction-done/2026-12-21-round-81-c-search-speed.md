# Round 81 C: the rule searches' repeated fights (2026-12-21)

Task: the speed brief's suspicion 4: whole fights played more than once, by
the example checks' re-plays and by search candidates played in full on every
seed. Count it on the Si team's `rules --guided` and `gear-loop`, bound the
CPU, build only above 10%, and prove the change with guided-ab. Result: a
staged screen (a candidate's last 3 of 6 seeds skipped when its first 3 put
it clearly below the bar). It plays 16% fewer runs with the same final lists
and costs 13–24% less CPU on the Si guided searches. Branch: the worktree
agent-a65f1aa6b02937505, base 17c275af.

## 1. Every example list is at its optimum, so guided-ab can't show a search change

- **What happened:** the first guided-ab of the staged screen on the five
  example teams gave the same final list on both sides, with nothing kept
  on either. The example lists are the searches' own output (CLAUDE.md:
  "the searches keep improving" them), so a search starting from one finds
  no edit. "Same lists" therefore proved nothing about whether the change
  still finds the edits it should. I had to weaken four lists by hand
  (scratch/weak/{si,estella,ink,kay}.rules.json; Si without Rossi's combo
  rule, and so on), and check that the base search kept an edit from each.
  Then I added guided-ab `--rules <team>=<file>` to start from them. That
  cost a second round of guided-ab tickets before the proof meant anything.
- **Cause:** guided-ab's only inputs are the example teams, and nothing in
  the repository is a list that a search is known to improve.
- **Suggestion:** keep a weakened list per example team, each one rule
  removed or loosened so that the base search keeps a known edit. Put them
  under scripts/probes/planning/weak/ with a line each on what was removed
  and what the search keeps at the base. Add a guided-ab `--weak` flag that
  runs every team from its weakened list next to the example run. Its report
  names, per team, whether each side kept the known edit.
- **Files:** scripts/probes/planning/guided-ab.ts, scripts/probes/planning/weak/ (new), docs/design/rules.md
- **Weight:** 2
- **Why it helps:** any change to the guided search (screen, confirm, guard,
  candidate generation) gets a proof that can fail, in one command. The cost
  is that a list kept there must be re-checked when a kit change moves its
  team's optimum: the flag can say so when the base keeps nothing.

## 2. guided-ab prints wall seconds only, and they are noise under the shared lock

- **What happened:** guided-ab's side lines give `runs in N s` from
  GuidedResult.secondsTaken (wall time). With the side lane busy, Estella's
  search read 159 s → 166 s although the tree played fewer runs. The
  search's speed claim had to come from a separate `npm run bench -- --lock
  --at …` ticket: three commands, n=1 each, most of an hour of exclusive
  lock. `gear-loop --rounds 2` still read ×1.04, which is noise, since the
  tree plays strictly fewer runs.
- **Cause:** the search's cost is CPU spread over pool workers. Wall time
  depends on what else holds the machine, and the probe doesn't record CPU.
- **Suggestion:** guided-ab records `process.cpuUsage()` around each side's
  guidedSearch and prints it next to the wall seconds and runs. The worker
  threads are in the same process, so the process's CPU counts them, which
  scripts/probes/speed/search-census.ts relies on too. Add a total line
  "CPU a → b (×r), runs a → b" over teams. Then a search change's speed claim
  is guided-ab's own line, and bench is needed only for a claim about wall
  time.
- **Files:** scripts/probes/planning/guided-ab.ts
- **Why it helps:** one ticket instead of two, and a number that the load
  doesn't move much. The risk is low: CPU still varies with the machine's
  clock, so the runs count remains the exact measure.

## 3. Half of gear-loop's CPU sat in a file no agent of the round held

- **What happened:** the census (scripts/probes/speed/search-census.ts
  `--search loop`) put 46% of a one-round gear-loop's CPU in the gear
  ascent, and 54% of a two-round one. That is gearrules.ts gearOnRules and
  diagnose.ts's marginal values. Neither was in my file list, so the
  largest share of the command I was asked to speed up was out of reach.
  I could only name it under "not done" in docs/design/rules.md.
- **Cause:** the brief's file list came from the suspicion's words
  ("search candidates", "example checks"), not from where the commands
  spend their time.
- **Suggestion:** for a speed brief about a command, the lead runs the
  census first (`node scripts/probes/speed/search-census.ts --search both`,
  under the lock) or `node scripts/profile.ts` on the command.
  The files of every phase above ~20% go into the brief, as "may touch with
  a note" where another agent holds them. Add one sentence to CLAUDE.md's
  lead paragraph, beside "a speed brief's file list comes from a base
  profile": for a search command, the census's phase lines.
- **Files:** CLAUDE.md
- **Why it helps:** the agent that finds the largest share can act on it in
  the same round, instead of it waiting a round in a "not done" line.

## 4. with-lock `--at HEAD` drops what the command writes under a relative path

- **What happened:** I ran `node scripts/with-lock.ts --at HEAD … node
  scripts/probes/speed/search-census.ts … --out scratch/census-1.json`.
  The probe wrote the JSON into the at-commit copy, and with-lock then
  removed the copy, so the census kept only its stdout log.
  CLAUDE.md says that relative paths are the copy's, but only for inputs
  ("copied in at queue time").
- **Cause:** with-lock copies git-ignored inputs into the copy, and nothing
  copies outputs back out.
- **Suggestion:** before removing the copy, with-lock lists the git-ignored
  files that the command created under the copy's scratch/ and copies them
  back to the same paths in the worktree, saying so on stderr. An existing
  file isn't overwritten unless `--outs-back` is given; it is named
  instead. Failing that, warn at queue time when an argument after `--out`
  or `-o` is a relative path.
- **Files:** scripts/with-lock.ts, CLAUDE.md
- **Why it helps:** a long locked run's file output survives without the
  agent knowing which form to write. Copying back only new scratch/ files
  keeps it from touching tracked files.

## What worked well

- `npm run bench -- --lock --names … --at <ref> '<cmd>' --at worktree
  '<cmd>' …`: three A/B pairs in one exclusive ticket, and its "to quote"
  line went straight into the doc.
- `node scripts/runstate.ts wait <file> <job> --limit 9.5` made the
  sub-agent's waits on locked runs painless.
- `node scripts/tried.ts new <slug> --commits <base>..<ref>` kept the
  dropped confirm stage as a diff in one command.

- The rule pool's single `run` entry made a census of every batch a ten-line
  observer (rulespool.ts observeBatches), with no change to the callers.

## Outcome (round 84)

- 1 (Every example list is at its optimum, so guided-ab can't show a search change): done (9417984e): agent C: scripts/probes/planning/weak/, a weakened list per example team with the edit it should win back; guided-ab `--weak` says whether each side kept it.
- 2 (guided-ab prints wall seconds only, and they are noise under the shared lock): done (9417984e): agent C: guided-ab gives each side's CPU and runs per search and in total.
- 3 (Half of gear-loop's CPU sat in a file no agent of the round held): carried (2026-12-22-backlog-after-round-84.md point 20)
- 4 (with-lock `--at HEAD` drops what the command writes under a relative path): done (291765a7): agent B: with the round-74-d-si-rossi report's point 3; what would overwrite another file goes under scratch/from-copy/.
