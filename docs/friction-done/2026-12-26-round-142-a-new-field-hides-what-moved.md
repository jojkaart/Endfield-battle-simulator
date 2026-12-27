# Round 142: a new field hides what moved (2026-12-26)

Task: a status's own crit heard by the triggers on crits, in both engines. Branch: worktree-agent-aa6e4fc95594d72f4,
merged at ac6d6bc0.

Two points, by what they cost me.

## 1. `lean.ts same` calls every fight different once an event has a new field

- **What happened:** the brief asked that a fight without a crit trigger stay the same. The crit is a field of the core's
  event, so `node scripts/lean.ts same --against <base>` found `"crit":null` in nearly every fight ("suffered", "schedule at
  the end") and said "different" of 123 of 240 made-up fights and 58 of 60 random lists. To learn which had really moved
  (36 and 26) I put a serde attribute on the field that leaves it out when empty, ran the comparison again and took it off.
- **Cause:** scripts/lean-same.ts compares each part of what a version tells as one text. A part only one version tells
  is left out and named (`mayLack`); a field inside a part isn't.
- **Suggestion:** where a part differs, compare it once more without the fields that are null in one version and absent in
  the other, and say so in the "not compared" line ("suffered: crit, here alone, null"). A field with a value stays a
  difference. Its test is beside "is so for a version that plays the same, whatever else it tells" in
  tests/lean-tools.test.ts. Not tried.
- **Files:** scripts/lean-same.ts, tests/lean-tools.test.ts
- **Why it helps:** whoever adds a field to an event or to the state asks this question, and today the answer is a
  patched core or a guess from the list of parts.
- **Closed by** worktree-agent-ab41b9d6286f873eb, 08572228 (round 147): an event's fields were covered by the
  round-138 report's point 3; the line now also says in how many fights the new field isn't empty. A field with a
  value and nothing else changed is still "the same": it is counted there. Against d3b2a76b it says 26 random lists
  and 36 made-up fights moved, as the patched core did, and one of each more for a field of the scheduled burst that
  was called something else.

## 2. The made-up kits have few of a trigger's options, and adding one loses their pinned seeds

- **What happened:** 1500 made-up kits were equal, and the code review then found two differences by hand: two `linkGained`
  triggers `by: anyone` acted in another order, and `maxPerCast` was ignored for a burst's crit. Each took a fix and a
  test after the premerge had passed. The other side of it: when I gave the kits their crit trigger, the seeds that are meant to
  differ (`MEANT`) had to be looked at and pinned again one by one.
- **Cause:** scripts/lean-made-up.ts has one `linkGained` trigger, always the operator's own, and no `maxPerCast` at all.
  Every draw comes from one stream, so a new option deals all kits anew.
- **Suggestion:** draw `by` for that trigger too, and `maxPerCast`, `maxCount`, `cooldownPer` where they can stand, from a
  stream of their own (the seed and the option's name), so that kits without the option stay as they are and `MEANT`
  keeps its seeds. Put the two faults back with `lean.ts break` to see that they are found: `if !on_crit.is_empty()` made `if true` in
  triggers.rs, `cast: None` in afflict.rs `burst`. Not tried; each seed that then differs has to be judged.
- **Closed by** worktree-agent-a0743e2db211a9f6a (round 150): scripts/lean-made-up-options.ts adds 23 options of triggers and their
  actions, the ones kits use and nothing drew, to the hits', applying and paths' fights. Each has a stream of its own and is in one
  fight of ten, so a new one leaves the other nine as they are. Both faults are found now, each by two seeds the slow
  suite plays (92 and 195; 46 and 103), and by none before. The seeds 1 to 2000 were judged by what had to be taken
  out of a differing fight's kits for the two engines to be equal; three differences are written down and not judged
  (docs/design/lean-core.md "Meant differences").
- **Weight:** 2
- **Files:** scripts/lean-made-up.ts, tests/lean-made-up-fights.test.ts
- **Why it helps:** the made-up kits are what finds rules no example team has. Here they found the wrong order of the crit
  itself, and would have found these two.

## Outcome (round 152)

- 1 (`lean.ts same` calls every fight different once an event has a new field): done by round 147 (08572228)
- 2 (The made-up kits have few of a trigger's options, and adding one loses their pinned seeds): done by round 150, the line under it
