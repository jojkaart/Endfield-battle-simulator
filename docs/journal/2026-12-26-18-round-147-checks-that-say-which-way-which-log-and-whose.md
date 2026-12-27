## 2026-12-26: Round 147: checks that say which way, which log and whose build

**Goal** (agent B): the points on the checking tools in the reports of
[round 138](../friction-done/2026-12-26-round-138-an-answer-told-to-its-own-check.md),
[142](../friction-done/2026-12-26-round-142-a-new-field-hides-what-moved.md) and
[143](../friction-done/2026-12-26-round-143-moved-casts-with-no-direction.md), and points 2, 3 and 4 of
[the backlog](../friction-done/2026-12-26-backlog-after-round-140.md). Under each stands how it was closed.

**Done.**

- **The old replay is no quiet input of the core's check.** A test lists every line of the driver's files that reads
  it, each with why.
- **A new entry of the core's border** is asked by `lint:changed` whether it matters in a fight, not first by premerge.
- **`lean.ts same` compares field by field.** What only one version tells is named, with the number of fights and of
  those where it isn't empty. On round 142's change it now says by itself what took a patched core: 26 random lists and
  36 made-up fights moved. One more of each differs because a field of the scheduled burst got another name.
- **`cli-ab --placement --summary`** says by skill kind how many casts start sooner or later and by how much, and prints
  the `zmdlogs landings` command that checks what a kit times from them. On round 143's change: Si's combo 113 sooner,
  9 frames in the median; the three battle skills beside it only followed.
- **`premerge --only`** counts the logs that differ from their snapshots apart, names what else failed, and passes where
  a kept measure of the commit has the same logs moved. The whole premerge judges as before.
- **examples/roster.json has `confirmed`**: which weapon and gear the owner named, on which day and in which doc.
  `efsim slot` says of every other build that it isn't confirmed.
- **A page's fill stops at SIGTERM**: it played in the process that listens for the signal.
- docs/review.md: each command a study names is run, and the study's numbers found in it, before it is handed in.

**Decisions.** `premerge --only` asks for the measure's verdict, never only "it is a snapshot test", so a change that
moves logs is measured before that run. A log is held against the measure by its name, a hold-out by their number
alone. In `same`, a new field with a value is counted, no difference: the parts only one version tells were that already.

**The docs say more of the owner's builds than the roster marks**; it marks only what this round's brief lists:

- Estella's gear and JET 9/9/5 are "the owner's" on her team's page and in the entries of 2026-11-14 and 2026-11-15.
- The Endministrator's gear is one "the owner reported" on 2026-12-20, its Push Knives a reading.
- The scenario of Si's team still calls Mimino's pieces, plain and not T1, "not confirmed".

**Left.** The owner's word on those three.
