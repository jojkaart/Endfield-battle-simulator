# For the lead: round-62-b

Round 62 agent B (rules lists, team-ab and the lock). Apply with `node
scripts/edit.ts docs/for-the-lead/round-62-b.md`, then `git rm` this file.

The "Rules lists against each other" sentence: `rules` takes reading and
scenario variants and `--json` (the round-61-teams report point 1), and the
guided search now prints what `--out` carries and confirms it on seeds from
2001 itself (points 2 and 3), so the manual step the sentence asked for is
the tool's.

```
@@@ CLAUDE.md
<<<<<<<
<b.rules.json>…` (or a folder; `--priorities`: one list under each
combo priority order): 32 common seeds from 1001 and both starts in
one batch, the paired change ± se against the first list by start and
on the objective; the fight a list plays is engine `rulesFight` (300 s,
no rotation), never an example's 60 s; `rules --format` (and the
searches' `--out`) writes a list in the examples' form (a guided `--out` leaves out a rule that never fired:
a kept set move can be a deletion, round 61's Kay team rule 7; a kept edit goes into examples/ only after
`efsim rules <scenario> <old> <new> --first-seed 2001 --seeds 48` agrees: round 61's Estella edit lost on
fresh seeds; `efsim search --assume <id>=<r>` searches a timeline under a reading).
=======
<b.rules.json>…` (or a folder; `--priorities`: one list under each
combo priority order; `--variant <id>=<r>[,…]` and `--scenario-variant
<file>`, repeatable: every list under a reading or on a scenario, a
gear loadout, too, each case paired against the first; `--json`: the
per-seed rows, and with one list the report's RulesRecord, which
team-ab reads): 32 common seeds from 1001 and both starts in
one batch, the paired change ± se against the first list by start and
on the objective; the fight a list plays is engine `rulesFight` (300 s,
no rotation), never an example's 60 s; `rules --format` (and the
searches' `--out`) writes a list in the examples' form (a guided run
ends with what `--out` carries against the input list, rule by rule, a
kept edit whose own rule `--out` left out as never fired named as a
deletion (round 61's Kay team rule 7), and writes `--out` only when the
list wins on 48 seeds from 2001 (`--verify-seeds`), else
`<out>.unconfirmed`, its rounds' lists in `<out>.partial`; round 62;
`efsim search --assume <id>=<r>` searches a timeline under a reading).
>>>>>>>
```

The kit-test builders sentence: the round-61-teams report point 6's rule
(docs/design/tests.md "A kit test and the examples").

```
@@@ CLAUDE.md
<<<<<<<
short id: tests/helpers/fixtures.ts devFixture; a kit test plays a
rotation through tests/helpers/rotation.ts playRotation: the step that
can't start, and the readings it plays under, an engine rule's refusal,
not the kit's); a test file's split:
=======
short id: tests/helpers/fixtures.ts devFixture; a kit test plays a
rotation through tests/helpers/rotation.ts playRotation: the step that
can't start, and the readings it plays under, an engine rule's refusal,
not the kit's; it reads an example only relative to the cast it checks,
never at a fixed frame of a rotation a search may replace, round 61's
kit-camille); a test file's split:
>>>>>>>
```

with-lock `--at` copies folders and a JSON spec's paths (the round-61-teams
report point 4), and a short single job takes the side lane (the
backlog-after-round-60 point 3, the lead's decision).

```
@@@ CLAUDE.md
<<<<<<<
  the copy's: a git-ignored file it names (a scratch/ script) is copied
  in at queue time, one the commit lacks refused before the queue;
=======
  the copy's: a git-ignored file or folder it names (a scratch/ script,
  scratch/r61/), and the git-ignored paths a git-ignored JSON file of it
  names, are copied in at queue time (a path in a script's own code
  isn't: give it absolute), one the commit lacks refused before the queue;
>>>>>>>
```

```
@@@ CLAUDE.md
<<<<<<<
  `--kind single` for a single-threaded job: up to three run
  side by side;
=======
  `--kind single` for a single-threaded job: up to three run
  side by side, and one of one thread expected under 10 min (`--expect
  <min>`, else its recorded runs) runs as a short job in the side lane,
  beside a long job (round 62);
>>>>>>>
```
