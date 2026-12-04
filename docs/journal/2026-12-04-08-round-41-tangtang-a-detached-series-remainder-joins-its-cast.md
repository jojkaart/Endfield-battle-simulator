## 2026-12-04: Round 41: Tangtang, a detached series' remainder joins its cast

**Goal.** Round 41's Tangtang and Pogranichnik leads (base d8505f7): Tangtang's one-sided landings (own one-sided
9.1%, matched 1.6%, ten fights), Pogranichnik's (7.9%, matched 0.5%), Arcane's if time was left.

**Done.**

- **A detached series' remainder joins its running cast** (logcasts.ts placeWith, PlacedJoin `remainder`;
  placementwords.ts; tests/placement-remainder.test.ts). A logged landing past its running cast's span, where that
  cast has only detached slots left, joins it instead of opening a new cast of its key when:
  - the new cast's own (not detached) landings are unlogged around it;
  - the running cast's slots to come hold the key's logged landings still to place;
  - its value fits the running cast's next slot against the cast's last landing (fitsNextSlot, keptByValue's first
    test).

  The cases: 6271's twelfth riot spout at 69.16 s (no hit 68.03–69.16 s) had opened a battle skill at 68.40 s with no
  logged shot, which spent her Whirlpool, so the 72.13 s battle skill made spout2 where the log has projhit_2; cb92's
  112.28 s battle skill's last 14 spouts, logged at 122.49–124.78 s across three ultimates' stops, had opened one at
  121.72 s; c28e's twelve riot spouts after her combo's stop (60.14–60.76 s) had taken the battle skill's spout2
  slots, a path it never took. The value test came after a first version also joined Laevatain's Magma Fragment
  explosions (6339 31.62 s, 8555 133.12 s: ×11 the tick before) to earlier casts as ticks.
- **Measured** (snapshots:update against d8505f7):
  - development plain 86.5 → 87.0%, mismatch 3.1 → 2.6%, |damage error| 0.9% unchanged;
  - 3 better, 0 worse: 6271 plain 604 → 761 and mismatch 187 → 24, c28e 833 → 839, cb92 823 → 836 and mismatch 19 → 5;
  - hold-out, earlier and several-targets unchanged; `cli-ab --placement`: only those three logs' placements moved.
- **Tangtang** on the scoreboard: own one-sided 9.1 → 4.2%, mismatch 7.3 → 3.1%.

**Not changed, and why.**

- **Riot spouts after a logged dive** land at their kit frames, 0.3–5 s before the log's (6271, c703, c28e). These are
  the combo slow-down hold of trigger hits (round 37 item 2, the hold agents' files). Pinning them as valuefirings.ts
  pins a value firing's would hide the timing.
- **Pogranichnik's Decisive Assault**, 0.4–0.7 s late: nothing new in the data. A frame of 11 or 18 is a fit with no
  mechanism, so the variant measure was stopped unread and nothing went to docs/tried/. His early harass twins are the
  same hold.
- **a8fc's Cryst bursts**, held past his ultimate's stop: the ultimate's start, a placement question in the hold
  agents' files.
- **Arcane** (lead 3): her largest rows in eight of her logs are bursts beside stops (2495), the same hold question.
  No change.

Open points: docs/open-problems.md "Tangtang's and Pogranichnik's one-sided landings: what round 41 left".
