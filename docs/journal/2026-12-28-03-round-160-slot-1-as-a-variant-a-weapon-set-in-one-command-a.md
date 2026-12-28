## 2026-12-28: Round 160: slot 1 as a variant, a weapon set in one command, a sweep asked again by its folder

**Goal:** the open points of the last three friction reports ([summary](../friction-done/2026-12-28-round-160.md)). No engine, kit,
build or list change.

**Done**

- **`efsim rules --slot1-variant <op>`**, crossed with `--controlled-variant`, and `slot1:` in a `.forms` case. The sentences on slot 1 of
  five team pages are cases now. One was wrong: beside Typhoeus "who stands in slot 1 changes nothing", but **with Kay there the casual list
  deals 5.1% ± 0.4 less**. The order of the team also says which of two combos goes first that light up together; with that order held, it
  is 0.0%. `--settle` doesn't search for that by design, and so couldn't see it.
- **`node scripts/roster.ts set <operator> weapon=<weapon> gear.<n>=<piece>`**: the roster, every scenario held to it, then what the words
  and pages still say of the old one.
- **`efsim slot --go-on <folder>`**: the sweep's own question with today's roster. On a copy of round 157's sweep of Kay's slot with one
  changed weapon: 8 minutes instead of 75.

**Measured, no code:** whether `--settle` can leave out operators for slot 1 by playing the list just found with them there. All 45
such searches of round 158, against that loss: close pairs lose up to 16.4% with the first list (searched 4 to 9% behind), far ones from 13.7%. A
bound that is safe saves 6 of 45, in one team.

**Dropped:** `:<levels>` for the roster's weapon (they follow from what the owner has); `--with` for `--go-on`; a word of it on whether
the page still has the list compared with (the folder doesn't know the page).

**Decided:** with `--go-on`, a changed build of somebody the owner doesn't play is left out rather than searched: 4 of the 12
changed since round 157.
