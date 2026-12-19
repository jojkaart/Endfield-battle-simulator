## 2026-12-19: Round 72 C: the rules tools

Goal: friction round 72, agent C: seven points of the round-71 reports
on the rules searches, the rules command, policydiag and policy (base
1f85bb17). A tooling round: no log moves; one example list (Estella's)
changed within the noise, as the brief allowed.

Done, one commit a point:

- round-71-player-model point 1: diagnose.ts `PlayOptions` (seconds,
  reaction, player, workers) is the record every search's options extend
  and `playOptionsOf` its picker; every `playSettings` call takes it.
  tests/play-options.test.ts scans packages/cli/src for the calls.
- round-71-rossi-combo-ultimate point 3: round 71's narrow rule (an
  `endsWithCast` buff whose modifiers are all `onlyKinds` ultimate, left
  out of `ultimateBuffs`) is replaced by an effect check in
  `checkRuleRun`: a buff only damage modifiers read (`onlyModifiersRead`)
  is a cut only where the run without the press, to the buff's end, lands
  a later hit that reads it. Rossi's three dismissed presses in the 300 s
  runs are the same as before; Akekuri's squad_atk stays a cut.
- round-71-rossi-combo-ultimate point 4: engine `cueSigns` (the kit's
  `visible.why` of a cue's buff and stack parts): a "seen as" line under
  the rule in `efsim rules`' list and an "On screen" block in `efsim
  player <list>`. `efsim player` had printed "Si hasn't artful_intent up"
  for the example list: the cue words now find a visible buff by an
  unresolved list's operator name. `rules --format` writes the list file
  only, so it is left as it is.
- round-71-rossi-combo-ultimate point 5: the rules table's objective
  column is "mean ± se" (`objectiveText`), on every table.
- round-71-rules-searches point 1: `exampleChecks` plays the lists' own
  fight (`rulesScenario`, 300 s, its crit mode, the seed's crits). The
  Estella list then failed (Akekuri's combo cut squad_atk and zone_hold
  in 7 of 16 runs, seeds 1–8 of both starts), so its rule 10 took round
  71's 15 s `since` guard: none fail, and the objective moved +0.22% ±
  0.48 (32 seeds from 1001: 59,744 ± 224 → 59,875 ± 196), within the
  noise. The timer-free guard (not in her ultimate) was −0.28% ± 0.40
  with one Si cut in 16 runs: written in the list and the team page for
  the owner to weigh. tests/policy-checks.test.ts takes about 33 s (54 s
  under a load of 13), near the 40 s split line: not split (14 lines
  cite it as the example checks' test).
- round-71-rules-searches point 2: scripts/probes/planning/guided-ab.ts,
  the guided search per example team at two settings over round 71's
  reduced preset, then the input and final lists paired on seeds from
  3001; a code change as two runs (`--out` at the base via at-commit,
  `--with` here).
- round-71-rules-searches point 4: `controlledVariant` notes that a
  list's filler follows the controlled operator (`variantNotes`), under
  the table and before a `--guided` search. No `keep-filler` form: a
  basic step is the controlled operator's only (policy.ts checkStep).

No snapshot key and no log's verdict moved (the change reaches no log
check). docs/open-problems.md's round-71 item 2 is fixed by this entry.

Problems: a container restart killed a lint:changed run and a queued
`efsim rules` ticket; both ran again (the rules ticket with `--at HEAD`).
