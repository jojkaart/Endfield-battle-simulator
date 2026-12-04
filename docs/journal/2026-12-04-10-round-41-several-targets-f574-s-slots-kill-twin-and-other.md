## 2026-12-04: Round 41 several targets: f574's slots, kill twin and other targets' triggers; a consumption per target

**Goal.** Round 41's several-targets leads (base d8505f7, beside the Si's record and Tangtang / Pogranichnik agents):
(1) f574 (−7.8%, the worst development fight): kill caps, shields or weakness behind the counted values; (2) 6339's
Combustion on the shielded slug (29.26 s, Laevatain's combo `if` on T5); (3) the batch order's next rule ("forced
reaction first"), kept only if it beats round 39's consumer rule on the development and hold-out aggregates; (4)
9c6e's 94.32 s burst on T7, if time allows.

**Done.**
- **f574: three causes, none a cap or a shield.** Its enemy is Woodcraft Slugs (eny_0129_slwood_hdg033), not the
  babyents the brief named. (a) A landing's other targets run the before-damage triggers of the statuses it put there
  (timeline/landing.ts, 28d7d72): 34.69 s, Lifeng's slam's Knock Down on a fresh slug is a first Vulnerable stack, and
  its turbid_susceptibility, which the log lists from 34.687 s, ran only on the first target (which had a stack). f574
  −7.8 → −6.2%, plain 72 → 83. (b) A cast's lone landing of a key takes the slot its value fits against the group's
  other casts (logcasts.ts realignByValue's lone-landing pass, f16b913): Mi Fu's attack 4 on its first slot (×0.35)
  for the second's. −6.2 → −3.5%. (c) A used-up cast's landing a flush after its last landing's kill, nearer that
  landing's value than a new cast's first hit's, is the same landing on the next target (twins.ts killLaterRule,
  7e5f229): 31.75 s, Mi Fu's attack 3 after its final killed a slug. −3.5 → −3.0%.
- **A consumption per target** (lead 4; landing.ts 68aef6c, enginecheck.ts atItsTarget 21d0bed): a landing on several
  targets records what its applications consumed on each other target (a delayed hit's damage through
  PendingHit.deferred.others), and the check reads a twin's hit with its own target's. 9c6e 94.32 s: the Power Shot's
  burst on the Wanderer without Nature, 89,125 against its twin's 115,862 (the ×1.3 of the consumption), plain; 9c6e
  +1.6 → +0.8%. e2db −0.2 → −2.6%, an offset undone: the assignment opens a third target at the 32.60 s kill for the
  Ram it called T1 until then, and the replay's "T2" has no Nature (open-problems).
- **Forced reaction first: measured, dropped** (lead 3; schedule.ts FIRST_IN_FRAME, ec0525e, the consumer rule the
  default). The flip probe at d8505f7 (466 frames, 57 decided): forced reaction first right 11, wrong 3. As variants
  (measure --set): `forced` development plain 86.5 → 86.1%, 9 better / 13 worse (fc63 685 → 574: round 39's fix
  undone); `forced-consumer` 9 / 11; `consumer-forced` 86.4%, 7 / 8; the hold-outs level each time.
  docs/tried/2026-12-04-first-in-frame-forced.diff, …-consumer-forced.diff.
- The order probes answer `--help` (6b09142): flip-batches.ts started a full run on it.
- Measured, the batch (`--split commits --base d8505f7`): only the several-targets row moved, plain 84.5 → 85.4%,
  mean |damage error| 3.7 → 3.2%; f574 better, 9c6e better, e2db worse; every other group and the hold-outs unchanged.
  The scoreboard (docs/accuracy.md): the several-targets row plain 84.5 → 85.4%, mean |damage error| 3.7 → 3.2%,
  within ±5% 4 → 5, as other kit hit 17 → 14; all but the hold-outs mean |damage error| 1.2 → 1.1%, within ±5% 97 →
  98. Smoke passed; team-ab: every team's own fight the same as at d8505f7.

**Decisions.** Lead 2 isn't decidable from the local data: the slug number shield's buff (buff_common_eny_numshield)
has a −9999 ProdCalcZone damage modifier and seven applyTags whose meaning is in
Json/GameplayConfig/GameplayTagPredefineTable and ForbidByGameplayTagTable (not fetched). The per-target consumption
is kept with e2db's loss: 9c6e's two bursts are the mechanism's direct evidence (each target's value its own arrow's),
and e2db's loss is the assignment's third target (T1 350,773 with no kill, then T2 from the kill on, one Ram).
`fromStart` on e2db would fix it (+2.1%) but costs aff7 plain 270 → 148, so it isn't the rule; not kept.

**Dead ends.** e2db/aff7 `fromStart` (above). Chen's f574 hits ×0.94 from 39.9 s: the replay holds Slashing Edge and
Æthertech layers the listing doesn't show; `clock --by-damage` decides no end (open-problems).
