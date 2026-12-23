# For the lead: searches-on-the-core

Round 105. The `packages/lean` paragraph of "Code layout": the searches
play on the core too, and refuse what it lacks.

```
@@@ CLAUDE.md
<<<<<<<
  (docs/design/rules.md "Which engine plays it"); searches, `diagnose` and
  `gear-loop` still play on the old engine. `node
=======
  (docs/design/rules.md "Which engine plays it"); the guided search, `gear
  --rules`, `gear-loop` and `diagnose`'s DPS and marginal values play on it
  alone (ruleruns.ts `SearchRuns`) and refuse a team or list it can't play,
  naming what it lacks; what a kept list misses, the rollouts and the
  diagnosis' tables are still the old engine's; a search's new number gets
  its place in tests/rule-searches.test.ts, compared with the same lists and
  seeds played apart from it. `node
>>>>>>>
```

"Operator kits", the paragraph on the shared combo key: the example checks
moved.

```
@@@ CLAUDE.md
<<<<<<<
icon waited" finding names it. checkRuleRun's ultimateBuffs leaves out a
=======
icon waited" finding names it. The example checks' ultimateBuffs leaves out a
>>>>>>>
<<<<<<<
example checks are policydiag.ts `exampleChecks`, played at the lists'
own fight (`rulesScenario`, 300 s; round 72), which
=======
example checks are ruleruns.ts `exampleChecks`, played on the lean core at
the lists' own fight (`rulesScenario`, 300 s; round 72), which
>>>>>>>
```
