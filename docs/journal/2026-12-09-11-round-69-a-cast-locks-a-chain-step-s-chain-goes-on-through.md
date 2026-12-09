## 2026-12-09: Round 69 A: cast locks, a chain step's chain goes on through its action

**Goal.** The unaided simulation's cast-lock holds (docs/open-problems.md "The unaided simulation of the logs",
point 5): count the roots against the drift, find each root kind's cause, fix what the logs prove (Typhoeus first,
then Arcane and Si).

**Done.**
- scripts/probes/timing/lock-roots.ts: the lock holds split into roots (the previous press on its logged frame ±2,
  this one judged from its own) and drift, the roots by kind, every hold by its run's root, per operator and per
  skill pair with the log's gap; `--chains` the evidence below. At d099c54: 2807 holds (2098 s), 769 roots (565 s).
- The largest root kind was the engine's: a logged next step past its step's chain window (120 roots, 153 s; 572
  holds, 515 s with their runs). timing.ts chainAfter ended the chain with the window; the logs go on with the next
  step while the step's action runs (past the window, inside the action, 448 the next step against 68 a chain head;
  after the action 5 against 12). The chain now lasts to the step's durationFrames (a step whose timing picks
  between two next steps keeps its window), commit e2d34a9.
- That made a named chain head wait for the action's end: three examples stopped and ink-melt's rules lost 4.1% in
  team-ab. ChainStep.windowEnd (c70d842) keeps the window's end: an attack input until `until` is the step, a chain
  head named past the window starts then, the reset the engine had before. team-ab: every team's own fight the same
  as at d099c54; Ember Guard's rotation −0.4% (an attack1 named after a skill that now keeps the chain).
- unaided.ts withChainReset: a logged chain press whose way starts at a chain head drops the operator's chain first
  (the dash no log records); without it, the first version took the 8-fight sample's mean −20.6% → −30.7%.
- Results at c70d842: 2001 holds (1105 s), 777 roots (327 s); the unaided total's mean −23.8% → −22.9% (mean |·|
  25.6% → 24.9%), Si −23.9 → −22.0%, Typhoeus −27.4 → −25.4%, Arcane −6.6 → −7.0%; the scoreboard neutral
  (development 87.3% plain and 0.8% |damage error| unchanged, 2 better and 2 worse by one hit; the hold-outs
  unchanged in aggregate, one mixed and closer).
- In-game test 133: which step a dash leaves the chain at (the logs repeat a step 110 times, Typhoeus's attack4
  three times in 2.7 s in 00ae).

**Not fixed, and why.** The rest is the log's: Zhuang Fangyi's attack4 shares attack2's key (logged 3 frames after
attack3); Arcane's doubled attack4 casts (16 hits a cast in eight fights); Si's attack4 → skill → attack4 (12 of 14
with the skill before attack4's window: a dash); Arcane's ultimate → combo 32 frames apart, the combo placed from a
seal buff that lands with the ultimate's first hit; chain steps 1–3 frames before their windows (the placement's
grain). Attack 1 after a final strike 4–19 frames before its window in many fights (Wulfgard 36 of 42) is a
player's timing spread, likely a dash: left with test 133. Extending a chain-keeping skill's keep to its action
(13 kept against 12 not past exclusive + 30) has no rule the logs show.

**Files outside the brief's list:** state.ts (the new ChainStep field) and clock.ts shiftOperator (shifts it), both
the field's own; unaided.ts withChainReset is one new function, committed alone with the timing change.
