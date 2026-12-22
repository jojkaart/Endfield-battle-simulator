## 2026-12-21: Round 85: rollouts from the rule lists' own fights

**Goal** (the owner): "The tree search could find the rotations that
improve the DPS and then the system could try to match what rules could
produce that result or close to it." The tree search and the guided rule
search had never talked to each other, and round 81 had found every
example list at the guided search's own optimum.

**Done.**
- Engine planning/rollout.ts: a rule list's fight forked at its own
  decisions (policy.ts playRules goes on from a PolicyFork), another
  decision made there, the list playing on; planning/ruleproposals.ts reads
  the deviations for guards, new rules, sequences and drops. The probe
  scripts/probes/planning/rollouts.ts collects, reports, explains, plays
  whole improved fights and searches; cli rolloutedits.ts is the source of
  candidates for a search.
- Stage 1, the headroom: whole fights in which the better decision is made
  at every moment, each picked on futures the fight never plays: +16.5% ±
  2.6 on the Akekuri team, +8.8% ± 3.4 on the Kay team. The beam's best 8 s
  wins its stretch and loses twice as much by the next minute; six sevenths
  of a hindsight pick's gain at 60 s is the seed's future.
- Stage 2, the rules: from the committed Akekuri list (932a3b8d) the guided
  search keeps nothing (385 s of CPU), rollout edits alone +5.3% ± 0.8 (544
  s); on the Endministrator's team +4.95% ± 0.7, on Kay's nothing. Both
  Si teams' lists pressed Rossi's ultimate the moment the gauge filled; it
  belongs after Rossi's second combo, whose crit buff it reads.
- Stage 3, in the guided search (`--rollouts stuck|every|none`, default
  `stuck`: in the round after one that kept nothing). guided-ab over three
  teams' example and weakened lists: +5.8%, +6.7% and +3.8% on three of six
  where the search without them had stopped, the other three the same, for
  2.7 times the CPU. At the command's defaults: the Akekuri team +11.2% ±
  0.8, the Endministrator's +9.8% ± 0.8, Estella's +4.7% ± 0.3 on fresh
  seeds, all passing the example checks; the lists are
  examples/variants/<team>-rollouts.rules.json, the examples unchanged.
  On round 86's Akekuri example (its gear, its list, which eight long
  rounds had kept nothing over): +9.1% ± 0.8 precise, +4.5% ± 1.2 casual.
- docs/design/rules.md "Rollouts from the list's own fight (round 85)" has
  the tables.

**Decisions.** The gear is the variant files' as committed at 932a3b8d
(round 86 changes Akekuri's). The condition of an edit is judged over many
moments with one future each: never picked per moment, it can't see the
future. A candidate is judged by whole fights, not by rollouts: the paired
noise of 300 s stops growing while an edit's gain adds up.

**Problems.**
- The precise player's best list is worse for a casual one (−2.1% ± 1.0):
  a Lift is over before they see it. Searched under `--player casual` the
  rollouts find another edit (Akekuri's ultimate no longer waiting for
  Rossi's: +3.6% ± 0.9 casual, −2.2% ± 0.8 tight).
- First-order estimates mislead: two edits in three lose when played, a
  battle skill on the shared SP pool the worst (−38%).
- The example checks refused most of the found lists until round 84 C's
  fix came with the merge (false cuts of Rossi's `ult_crit_damage`); the
  `since` guards they had asked for would have cost all of the gain.
- An engine error, found and not followed: an Ardelia ultimate lands 13 of
  its 11 planned hits ("…|sheep|323: 13 landings of 11 planned",
  moments.ts hitsMoments; `simulate` replays it): the Ink Melt example
  from zero energy, seed 5001, Ardelia's ultimate pressed at frame 3784. A
  rule run that meets it fails, and the guided search drops such a
  candidate in silence. A rollout no longer works out moments.

**Left.** A round of rollouts is the search's dearest part (about 150 s of
CPU): round 87's lean core would make it nearly free, and `every` round and
three-cue conditions affordable. The new lists were searched for the 0.3 s
player; the owner's own list wants `--player casual` (the Akekuri one gains
+2.4% ± 0.9 there, on the example's gear +4.5% ± 1.2). The headroom left
after the found lists wasn't measured. Ink Melt's and the Perlica team's
searches weren't run with rollouts.
