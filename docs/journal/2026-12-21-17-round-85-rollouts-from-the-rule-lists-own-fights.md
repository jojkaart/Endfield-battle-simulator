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
  examples/variants/si-mimino-rossi-akekuri-rollouts.rules.json: +7.8% ±
  0.7 on 48 seeds from 4001, the example checks passing.
STAGE3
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
- The example check on Rossi's `ult_crit_damage` (a press in the
  ultimate's recovery while a later hit still reads the buff) fails by
  chance on one or two runs of six for nearly every list of this team, the
  committed one included; the `since` guards it asks for cost −4.7% (the
  Lift list +4.9% unguarded, +0.2% guarded, 32 seeds from 1001).

**Left.** A rule reads two cues at most; what `improve` changes most on the
Akekuri team is when Rossi's battle skill takes the SP (a fifth of its
gains), which no pair of cues separated. The headroom left after the found
list wasn't measured again.
