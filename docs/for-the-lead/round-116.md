# For the lead: round-116

Rule lists play on the lean core or are refused: `efsim rules` no longer falls back on the old engine.

"Code layout", the lean core's paragraph:

```
@@@ CLAUDE.md
<<<<<<<
committed). `efsim rules` plays its report and tables on it (cli
  ruleruns.ts `listPlayer`, packages/lean `RuleFight`), or all of them on
  the old engine where it refuses one, as their first line says
  (docs/design/rules.md "Which engine plays it"); the guided search, `gear
  --rules`, `gear-loop` and `diagnose` play on it
  alone (ruleruns.ts `SearchRuns`) and refuse a team or list it can't play,
  naming what it lacks; what a kept list misses is still
  the old engine's; a table
=======
committed). Every rule list plays on it (cli ruleruns.ts `CorePlayer`,
  packages/lean `RuleFight`; a search through `SearchRuns`), and what it
  can't play is refused before the first fight, in one line saying what to
  do instead (`CorePlayer.refuse`; docs/design/rules.md "What can't be
  played"; round 116); what a kept list misses is still
  the old engine's; a table
>>>>>>>
```

The same paragraph, the contribution report, which is refused like any other:

```
@@@ CLAUDE.md
<<<<<<<
tests/lean-contribution.test.ts); a team
  the core refuses has no contribution report, which says so;
  a search's new number gets
=======
tests/lean-contribution.test.ts);
  a search's new number gets
>>>>>>>
```

"Correctness", the tests' paragraph: team-ab reads records alone, and refuses a base from before round 103:

```
@@@ CLAUDE.md
<<<<<<<
objective across starts, `efsim rules --compare`'s words, from `rules
--per-seed`; `npm run measure
=======
objective across starts, `efsim rules --compare`'s words; a `--base`
before round 103, whose lists the old engine played, is refused; `npm run measure
>>>>>>>
```

The same paragraph, the lists compared on one tree:

```
@@@ CLAUDE.md
<<<<<<<
verdict; seconds in one thread, so no lock, but where its first line says
it played on the old engine; never two numbers from two engines beside
each other: a record's `engine`, round 103): 32 common seeds
=======
verdict; seconds in one thread, so no lock): 32 common seeds
>>>>>>>
```

"Worktrees and sub-agents", the long runs:

```
@@@ CLAUDE.md
<<<<<<<
  `diagnose`, take seconds to a minute of one thread: no lock, unless its
  first line says it played on the old engine. Minutes of
=======
  `diagnose`, take seconds to a minute of one thread: no lock. Minutes of
>>>>>>>
```

"Correctness", the lists compared on one tree: which readings `--variant` takes, there and in team-ab:

```
@@@ CLAUDE.md
<<<<<<<
combo priority order; `--variant <id>=<r>[,…]` and `--scenario-variant
<file>`, repeatable: every list under a reading or on a scenario, a
gear loadout, too, each case paired against the first;
=======
combo priority order; `--variant <id>=<r>[,…]` and `--scenario-variant
<file>`, repeatable: every list under a reading or on a scenario, a
gear loadout, too, each case paired against the first; a kit's reading
always, the engine's only of the seven the lean core plays in any
(packages/lean checks.ts ANY_READING), another refused before the first
fight, by team-ab's `--variant` before its queue: whoever reopens one
builds it in the core, round 116;
>>>>>>>
```
