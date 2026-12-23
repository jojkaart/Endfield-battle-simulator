# For the lead: round-103-lean-rules

Stage 3's first step: `efsim rules` plays its report and its tables on the lean core.

Code layout, the lean core's entry:

```
@@@ CLAUDE.md
<<<<<<<
  committed). No command plays on it before stage 3. `node
  scripts/lean.ts match|builds|census|speed|build|lint`; `npm run lint`
=======
  committed). `efsim rules` plays its report and tables on it (cli
  ruleruns.ts `listPlayer`, packages/lean `RuleFight`), or all of them on
  the old engine where it refuses one, as their first line says
  (docs/design/rules.md "Which engine plays it"); searches, `diagnose` and
  `gear-loop` still play on the old engine. `node
  scripts/lean.ts match|builds|census|speed|build|lint`; `npm run lint`
>>>>>>>
```

The rules command: who checks a run, no lock for it, `--search` gone.

```
@@@ CLAUDE.md
<<<<<<<
operator and skill kind; every report prints the example checks'
verdict, engine checkRuleRun): 32 common seeds from 1001 and both starts in
=======
operator and skill kind; every report prints the example checks'
verdict; seconds in one thread, so no lock, but where its first line says
it played on the old engine; never two numbers from two engines beside
each other: a record's `engine`, round 103): 32 common seeds from 1001 and both starts in
>>>>>>>
<<<<<<<
tight|logs|casual|<profile.json>` on `rules` (but `--search`), `gear
=======
tight|logs|casual|<profile.json>` on `rules`, `gear
>>>>>>>
<<<<<<<
  the side lane too (round 72: `with-lock --workers 3 --expect 3 npm run -s
  efsim -- rules …`; a plain job says so; `--history 72 --what-if` plays the
=======
  the side lane too (round 72: `with-lock --workers 3 --expect 3 npm run -s
  efsim -- diagnose …`; a plain job says so; `--history 72 --what-if` plays the
>>>>>>>
```
