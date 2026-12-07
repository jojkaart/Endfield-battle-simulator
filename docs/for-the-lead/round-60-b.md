# For the lead: round-60-b

Round 60 agent B (the lock, team-ab and rules lists).

The team-ab sentence in "Correctness" (the paragraph on smoke and team numbers): team-ab now takes one short ticket for
the default teams (the round-59-combo-windows report point 2) and prints the paired change ± se per start and the
objective across starts (the round-59-rule-driver report point 1); the "team-ab compares trees, never readings"
sentence is stale since `--variant` (round 52); several rules lists compare in one `efsim rules` call (the
round-57-teams report point 1).

```
@@@ CLAUDE.md
<<<<<<<
identity check first: the 32-seed runs only when a team's own fight
changed, as a short slot when one or two teams changed; it prints the
table;
=======
identity check first: the 32-seed runs only when a team's own fight
changed, identity and seeds in one short ticket for the default teams;
it prints the table, with each start's paired change ± se and the
objective across starts, `efsim rules --compare`'s words, from `rules
--per-seed`;
>>>>>>>
<<<<<<<
names a ticket another of the worktree's makes redundant). team-ab
compares trees, never readings: a reading's team cost is `efsim rules
<team>.rules.json --assume <id>=<r>` over its 32 seeds (until team-ab
takes `--variant`). team-ab's default teams
=======
names a ticket another of the worktree's makes redundant). Rules lists
against each other on one tree: `efsim rules <scenario> <a.rules.json>
<b.rules.json>…` (or a folder; `--priorities`: one list under each
combo priority order): 32 common seeds from 1001 and both starts in
one batch, the paired change ± se against the first list by start and
on the objective; the fight a list plays is engine `rulesFight` (300 s,
no rotation), never an example's 60 s; `rules --format` (and the
searches' `--out`) writes a list in the examples' form. team-ab's default teams
>>>>>>>
```

The with-lock line in "Worktrees and sub-agents" ("Long runs"): `--at` checks the command's own files at queue time
(the round-59-rule-driver report point 2 and the round-59-cooldowns report point 5).

```
@@@ CLAUDE.md
<<<<<<<
  made at queue time, removed after; relative paths in the command are
  the copy's;
=======
  made at queue time, removed after; relative paths in the command are
  the copy's: a git-ignored file it names (a scratch/ script) is copied
  in at queue time, one the commit lacks refused before the queue;
>>>>>>>
```

The tests paragraph ("Shared test builders live in `tests/helpers/`"): the fixed-shape rules lists (the round-57-teams
report point 5).

```
@@@ CLAUDE.md
<<<<<<<
Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history;
=======
Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a rules list of a fixed shape:
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving;
>>>>>>>
```

The examples paragraph (`efsim repair` in "Correctness"): a scenario at a commit (the round-57-teams report point 6).

```
@@@ CLAUDE.md
<<<<<<<
playing: `npm run -s efsim -- repair examples/<file> --write`
=======
playing: `npm run -s efsim -- repair examples/<file> --write`
(`simulate` and `repair` read `<ref>:examples/<file>`, its builds at
that commit, under scratch/at-files/: an example's earlier version)
>>>>>>>
```
