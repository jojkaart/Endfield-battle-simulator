## 2026-12-04: Round 39 combo hold: Si's hold is every combo's, Liino's beats behind Typhoeus are the reach

**Goal:** round 39's combo-hold agent (base 4283614): lead 1, the world held at Si's combo (round 38's held-back
docs/tried/2026-12-03-si-batched-combo-starts.diff lost db87, 6a02, c7dd, 802e, 2ffa, which read well only with her
stop 8 frames late: a hold of her own?); lead 2, Liino's replay-only beats behind Typhoeus (30 of 38 no-cast beats,
Σ 3.58 points): a clock or trigger rule?

**Found: no hold of Si's own.** Her combo's TimeDilationAction is the ComboSkill curve for 0.8 s (as Ardelia's;
Perlica's 0.833 s, Laevatain's and Camille's 0.6 s), ignoring herself and her spawned objects. Under the batch rule
the teammates' landings after her stop run 232 ms late within 0.8 s of its end, as after Camille's (191), Laevatain's
(179), Arcane's 9-frame combo (210), Liino's (263), Tangtang's (245) (scripts/probes/combo-hold/edges.ts --by-op):
the operators' excess every combo shows ("The enemy's clock"), a constant a combo. The rule re-measured against
4283614 (`measure --explain-worse`, scratch/measure/2026-12-04T04-01-02): the same groups as round 38 (development
8 better, 5 worse, 3 mixed, plain 86.1 → 86.0%, mismatch 3.3 → 3.4%; hold-out 6 better, 3 worse, 4 mixed (closer),
plain 75.9 → 76.0%, mismatch 8.8 → 8.9%, |damage error| 3.6 → 3.7%). db87's loss is that excess (combo-operator-hold
`6f` puts it back, 224 → 234 plain); 6a02's, c7dd's and 802e's are the Corrosion ramp a step off both ways, far from
Si's combos too, the hidden holds placed again. `6f`, `6f-episode` and `flat` on top of the rule: each development 7–8
better, 17–18 worse (b7b3 verified 49 → 43, 2de9 494 → 478), docs/design/assumptions.md. Found on the way, not built:
under an extra-hold reading clock.ts operatorHeldStops adds the frames to a combo inside the caster's own ultimate stop,
which the timeline's ownStop doesn't (b7b3's Si ultimate under `6f`); no default reading has extra frames.

**Found: Liino's beats behind Typhoeus are no clock's** (scripts/probes/onesided/liino-songs.ts). Of her 26
replay-only no-cast beats behind Typhoeus none comes within 1 s after Typhoeus's combo or 0.5 s after her 5th arrow
(the logged beats: 2 and 2 of 47); 10 sit in songs with no logged beat at all; 40 of the 45 replay-only beats lie
between the song's cast events (the log writes one every ~3.3 s while it runs). Her songs behind Typhoeus log 3.1
beats of 10, behind the ranged operators about 5: the reach (`follower-reach` far, 0.51), undecided per hit.

**Decisions:** the batch rule stays held back (its diff refreshed on 4283614 under its old name, the round-39 measures
in its header): the hold-outs' mismatch and |damage error| still rise, and its one loss with a cause in its reach
(db87) needs the operators' excess hold, which as a global reading costs more than it gives. No Liino change: the
beats carry no effect of their own (the owner's whiff rule), and no clock moves them. Lead 3 not started.

**Dead ends:** a Si-only curve (nothing for it in the data or the clocks). `zmdlogs casts` refuses `--assume` though the
placement reads combo-operator-hold (the placement under a hold reading read through `hits --assume`).

**Scoreboard:** no verdict moved (probes, docs and the refreshed diff only).
