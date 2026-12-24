# For the lead: round-113

The guided search has no part on the old engine any more: one thread, about
a minute, `--rollouts`, `--edits` and `--workers` gone; one probe compares whole
searches.

"Correctness", the paragraph on rules lists: the probe's new shape, the
rollouts of every round.

```
@@@ CLAUDE.md
<<<<<<<
the guided search is measured on the example teams with `node
scripts/probes/planning/guided-ab.ts --a <json> --b <json> --weak` (the
example lists are at their optimum: `--weak` also searches from each
team's weakened list, whose known edit each side should keep; its last
lines each side's CPU and runs, a search's speed claim; round 84; under
`with-lock --workers 3 --at worktree`; a code change: `--out` at the
base through at-commit, `--with` here; round 72); `--guided` also asks
the list's own fights with other decisions tried along them
(`--rollouts stuck|every|none`, default the round after one that kept
nothing; docs/design/rules.md "Rollouts from the list's own fight"; a
=======
the guided search is measured by whole searches at both commits' code, `node
scripts/probes/planning/guided-ab.ts --cases <names> --out <file>` here
and through at-commit at the base (finished, weakened and bare lists; both
final lists on 96 fresh seeds, each search's CPU; one search is mostly
chance, so 20 lists and more; round 113); in every round `--guided` also asks
the list's own fights with other decisions tried along them
(docs/design/rules.md "Rollouts from the list's own fight"; a
>>>>>>>
```

"Worktrees and sub-agents", the long runs: a search is one thread now.

```
@@@ CLAUDE.md
<<<<<<<
  `diagnose`, take seconds to a minute of one thread: no lock. Minutes of
  CPU (`rules --guided`, `gear-loop`): `node scripts/with-lock.ts --name <job>
=======
  `diagnose`, take seconds to a minute of one thread: no lock; `rules --guided`
  a minute or two (round 113). Minutes of
  CPU (`gear-loop`, a searches' batch: `--kind single`): `node scripts/with-lock.ts --name <job>
>>>>>>>
<<<<<<<
  the side lane too (round 72: `with-lock --workers 3 --expect 3 npm run -s
  efsim -- gear-loop …`; a plain job says so; `--history 72 --what-if` plays the
=======
  the side lane too (round 72; a plain job says so; `--history 72 --what-if` plays the
>>>>>>>
```

"Worktrees and sub-agents", the proof of a change to the rule driver: the
guided search's analysis is no part of rule-runs any more.

```
@@@ CLAUDE.md
<<<<<<<
  --check --guide --quiet` (both sides, every "all" digest side by side,
  a difference named by part (play, check, guide), the CPU of each part
=======
  --check --quiet` (both sides, every "all" digest side by side,
  a difference named by part (play, check), the CPU of each part
>>>>>>>
```
