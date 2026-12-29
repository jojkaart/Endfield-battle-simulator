## 2026-12-29: Round 162: what the 21% of the unaided simulation is made of

**Goal:** the owner's "work on timing gap": a logged fight's presses under the
simulator's own rules come out 21.0% low on average (97 fights against one
target). Find what of that is a simulator's error, and fix it.

**Result:** no engine rule or kit was changed: none was found wrong. The gap
is measured now where round 128 had estimated it, and that estimate was wrong
in its main point (docs/open-problems.md "How much of the 21%…").

**What was measured** (each a probe in scripts/probes/, about 1 to 4 minutes on
four threads):

- **Grain** (unaided/noise-floor.ts): the simulation's own legal presses,
  moved at random and played again, lose 2.7% at 2 frames, 6.3% at 4, 14.9%
  at 8. A log's presses are known to 1 or 2 frames, so grain is about 3 of the
  21 points, 2 with every press forced on time.
- **Which refusals cost** (unaided/first-causes.ts `--sizes`; unaidedRun
  `waive` now says how long a gate would hold a press): making every hold of
  30 frames or less on time recovers nothing; making the 400 dropped presses
  recovers 12 points, as much as making all. Round 128 blamed presses a few
  frames early.
- **A player who waits for the icon** (unaidedRun `keep`): stage fights −20.5
  → −14.3%, kit fights −21.5 → −20.0%. Not a replacement for the plain run:
  the log's later presses are timed for the fight that happened.
- **Leaning one way** (unaided/landing-balance.ts, window-balance.ts): combo
  windows 1650 → 1599; hits landing less often lean one way mostly at a cap.
- **Crits** (crits/logged-against-model.ts): 9.3% logged, 9.0% modelled over
  26,912 hits; worth 1.6% of damage, the big hits of uploaded runs.

**False leads, all artefacts of a comparison:** Liino's beats at half value in
24 of 24 fights (the simulation weighs them by their chance to land); Rossi's
stabs at 99.8% crits (the replay infers the crits a log leaves out and not
the others: 465 of 585 known, 79% of all, the model says 81%); Zhuang
Fangyi's blades fewer in 6 of 7 fights (one fight, 4d60; the others by one,
at the cap of nine); Rossi's perfect combo late in 19 of 46 casts (the logs'
perfect presses come 48 to 68 frames after the first sequence where no stop
is between, the ring is up from 52 to 64: the grain at its edges).

**Rossi's ultimate slashes** crit 43 of 44 times against a modelled 79%, worth
most of her 10%. Taken for the runs people upload, not a rule: the second
slash alone is 13 to 20% of a fight, the stabs of the same cast crit 79%, and
the skill's data names no sure crit. The logs flag no crit of that ultimate,
so all are inferred from the values.

**What is left isn't even:** against the logged damage with every press on time
(fights at least 5) the medians are Last Rite −11% (short in 8 of 10, over in
none), Rossi −10%, Gilberta −10%, Arcane −8% (66 fights), Typhoeus −4%, Si
−3%, Laevatain −3%, Kay 0%, Estella +2%. Arcane's own attacks off the field
come fewer (short in about 45 of 65 fights) but are under 3% of her damage.
Last Rite's are her combo's hits, which read what the enemy carries at that
moment (Corrosion at level 4, Si's Amp, a Stagger).

**Decision:** no hidden bias big enough to hold back a search of whole teams;
a gap between two teams under about 5% stays "can't tell", as it was.

**Left open:** hits inside a combo's own slow-down that the logs show together
at its end, and the entities that hit early on average (landing-offsets.ts),
both small.
