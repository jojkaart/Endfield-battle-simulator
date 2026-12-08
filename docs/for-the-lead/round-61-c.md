# For the lead: round-61-c

The rules-lists sentence in "Correctness" (after `rules --format`): a guided search's `--out` leaves out a rule
that never fired, so a kept "move into a set" can be a deletion (round 61: the Kay team's rule 7 went under a
Corrosion-only set that never held, and `--out` wrote the list without it); a fresh check on other seeds (2001…)
confirms a kept edit before it goes into examples/ (round 61: Estella's kept first rule lost on the fresh seeds).
And `efsim search` now takes `--assume`, as simulate and rules do.

```
@@@ CLAUDE.md
<<<<<<<
searches' `--out`) writes a list in the examples' form. team-ab's default teams are every examples/ team
=======
searches' `--out`) writes a list in the examples' form (a guided `--out` leaves out a rule that never fired:
a kept set move can be a deletion, round 61's Kay team rule 7; a kept edit goes into examples/ only after
`efsim rules <scenario> <old> <new> --first-seed 2001 --seeds 48` agrees: round 61's Estella edit lost on
fresh seeds; `efsim search --assume <id>=<r>` searches a timeline under a reading). team-ab's default teams are every examples/ team
>>>>>>>
```
