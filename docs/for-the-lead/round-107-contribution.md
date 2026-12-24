# For the lead: round-107-contribution

"Rules lists against each other", the player profiles: `diagnose` has `--player` now.

```
@@@ CLAUDE.md
<<<<<<<
--rules` and `gear-loop` (`diagnose` has none yet); `efsim player [<rules.json>…]` prints the profiles and a
=======
--rules`, `diagnose` and `gear-loop`; `efsim player [<rules.json>…]` prints the profiles and a
>>>>>>>
```

"Code layout", the `packages/lean` paragraph: contribution is worked out from the core's record.

```
@@@ CLAUDE.md
<<<<<<<
  naming what it lacks; what a kept list misses, the rollouts and
  `rules --contribution` are still the old engine's; a table of `diagnose`
  comes from what the core recorded (packages/lean diagnosis.ts), its test
  on a fight small enough to count by hand (tests/lean-diagnosis.test.ts);
=======
  naming what it lacks; what a kept list misses and the rollouts are still
  the old engine's; a table of `diagnose` or of `rules --contribution`
  comes from what the core recorded (packages/lean diagnosis.ts,
  contribution.ts), its test on a fight small enough to count by hand
  (tests/lean-diagnosis.test.ts, tests/lean-contribution.test.ts); a team
  the core refuses has no contribution report, which says so;
>>>>>>>
```

"Worktrees and sub-agents", what needs the lock: `--contribution` no longer plays on the old engine. A team the core refuses still
does.

```
@@@ CLAUDE.md
<<<<<<<
  `diagnose`, take seconds to a minute of one thread: no lock, unless it
  plays on the old engine (`--contribution`). Minutes of
=======
  `diagnose`, take seconds to a minute of one thread: no lock, unless its
  first line says it played on the old engine. Minutes of
>>>>>>>
```
