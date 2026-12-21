## 2026-12-21: Round 78 B: the rule run path's speed

**Goal.** The owner asked for a much faster simulator; round 78 optimises
the TypeScript. Agent B's part: the rule run path (`efsim rules`, `rules
--guided`, gear-loop): checkRuleRun, the rule driver (policy.ts), timing.ts's
gates and advance.ts as the driver calls them. Every change the same
numbers to the last digit.

**Done.**
- checkRuleRun (policydiag.ts) cost twice the play it checks (the lead's
  profile: 30% of a rules run against playRules' 25%). Its own replay loop
  is simulate's (init, apply each press, advance to the end), so `replays`
  now reads that loop's end state instead of running simulate again; a
  press's counterfactual with the press is the replay itself (the state
  before the first press past the 2 s horizon, advanced there); the run
  without the press is played only where some buff of the ultimate isn't
  live with it. The checks' CPU ×0.33–0.36 (scratch probe, the Si team's
  seeds 1001–1008 and an Estella list without its guard, 1–8, both
  starts); the verdicts the same.
- The rule-runs probe takes `--check` (checkRuleRun's verdicts in each
  digest), `--guide` (the run through guideRules, its record in the
  digest) and `--rules <file>` (another list for one team): the checks and
  the guided search's analysis had no digest of their own. Every example
  list, both starts, 3 seeds, `--check --guide`, and the unguarded Estella
  list's 8 seeds `--check`: the same as at 17fc5628.
- policy.ts compileCue: each cue's test built once per cue object (the
  kind dispatch was a chain of `in` checks at every read; the guided
  search's analysis reads about 45 cues at every frame). Guided runs' CPU
  9.50 → 9.17 s (×0.965).
- guided.ts: candidates are played without guide records (guideRules'
  analysis costs ×1.20 a run's CPU: bench, rule-runs `--guide` against
  plain); only the current list's are read, so the list a round keeps gets
  them by playing its runs again with them (withGuides, which checks each
  run's sustained DPS). The search's output the same but its run count and
  time.

**Numbers** (`npm run bench -- -n 2 --lock` at 17fc5628 and 8e46415f): `efsim
rules` on the Si team's example (32 seeds and their checks, the 0.6 s and
bot runs) CPU 29.08 → 23.50 s (×0.81); a small guided search (the Si list
without Rossi's combo rule, `--guided --rounds 2 --edits 6 --random 2
--screen-seeds 4 --confirm-seeds 8 --check-seeds 0 --verify-seeds 0`, one
round kept) CPU 209.2 → 141.3 s (×0.68), wall 119 → 55 s. Proof: `npm run
measure -- --base 17fc5628 --with-smoke --with-team-ab 17fc5628
--with-identity 17fc5628 --with-rule-runs 17fc5628` (identity same,
team-ab unchanged, rule-runs every list the same, smoke passed); rule-runs
`--base 17fc5628 --all --zero --seeds 3 --check --guide` every list the
same (CPU 59.7 → 43.6 s); the guided search's output the same (cli-ab).

**Dropped** (docs/tried/): sharing the run without a press between the 2 s
check and readAfter (2026-12-21-check-run-chain-sharing.diff: 15.05 →
15.67 s, noise; readAfter runs on few presses); copying the guide's cue
answers over frames the driver didn't visit
(2026-12-21-guide-quiet-frames.diff: 8.83 → 8.88 s; the driver visits most
frames, a basic attack pressed makes the next frame a visit). Found on the
way: the guide record differs between the `frames` and `events` steppings
at the base already, in its buff givers' counts alone (the frames
stepping's states are new objects every frame, so guideRules' `seen` set
counts a buff applied the frame before twice); the cue bits agree.

**What's left.** A rule run's play is the timeline's own work: in a 4-seed
Si profile of playRules, advance (stateAt) 50% and applyNow 17.5%, landHit
alone a third of the play; the driver's own judgements (startsNow and
gatesFrom, nextChangeAfter, comboIcon, buttonSkill, its loop) about a
quarter, spread over functions rounds 55, 57 and 65 already cut, none above
10%. checkRuleRun is now about one simulation (its replay, which `replays`
needs) and a fifth more (the runs without a press).
