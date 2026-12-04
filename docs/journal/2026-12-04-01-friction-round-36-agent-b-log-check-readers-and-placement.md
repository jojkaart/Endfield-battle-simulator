## 2026-12-04: Friction round 36, agent B: log-check readers and placement records

**Goal.** Agent B of friction round 36 (base b5f93e4; agent A did scripts, the queue and the paperwork). Ten
points from round 35-friction-b and the round-38 several-targets, slow-downs, stages and window-element reports.
Every change had to be behaviour-preserving.

**Done.**

- **Whiff verdict.** onesided.ts ownEffects / whiffVerdict, shown by `zmdlogs totals --whiffs` (round 38's hand
  tabulation reproduced). The view reads:
  - a several-targets fight's Stagger against a fresh target's full bar;
  - an untestable "not seen".
- **Check value.** One accessor for a landing's check value, enginecheck.ts landingCheckValue, plus
  `TotalsComparison.recordedValues`. `zmdlogs record` prints a burst's totals value. tests/landing-value-readers.test.ts
  allowlists every `.exact` reader.
- **Leave-out.** A damage-only leave-out: fight-opening reading `damage`, totalsLeaveOuts, `TotalsComparison.leftOut`.
- **Probe options.** ReplayOptions.probe (ReplayProbe: cutCasts, orderAt), forwarded whole.
- **Held start.** The placement's held start reads combo-operator-hold through clock.ts operatorHeldStops (a
  checkReaders entry). It leaves the default unchanged.
- **Logged press.** LoggedCast.pressedAt flows to castSkill's CastSkillOptions, which reads nothing of it yet.
- **Windows view.** `replay --windows <op> --json|--all` gives windowsview.ts WindowPress records.
- **Buff carriers.** targets.ts enemyBuffCarriers, shown by `zmdlogs targets --carriers`.
- **Stage loaders.** The stageRules.ts loaders return StageLoad { rules, notRead } through readEach. A refused entry
  is left out, so the build goes on, and `gamedata enemy` and the census print it.
- **Test builder.** tests/helpers/placement.ts twinContext, whose defaults hold no rule.

**Checks.**

- Identity at b5f93e4: the same (100 development logs, the hold-outs a count, the compiled data).
- `npm run smoke`: pass.
- team-ab: every team's own fight the same.
- snapshots:update: no log's verdicts moved.

**Decisions.**

- owneffects.ts became the tail of onesided.ts. A new module needs a family in scripts/lead-files.ts, agent A's file
  this round; see this round's friction report b.
- The CLI options went in one hunk per branch, as agent A's backlog point 1 asks.

**Left for the accuracy list.** Each is a measure, not done here:

- the fight-opening `damage` reading;
- the combo-operator-hold readings now that the placement reads them;
- a "logged press" window rule over CastSkillOptions.pressedAt.
