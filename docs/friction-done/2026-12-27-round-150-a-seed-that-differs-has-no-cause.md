# Friction: round 150, three friction points on the tools

Task: the logs' answer key without packages/cli and packages/lean, the combo-icon probes' collectors, and more of a
trigger's options in the made-up kits. Points 1 and 2 went smoothly. What cost time was judging the made-up seeds that
differ and checking that two old faults are found.

## 1. `random --made-up` shows how a seed differs, not why

- **What happened:** with the new options some twenty seeds of 2000 differed, and after I changed how the options are drawn
  they were other seeds, to judge again. I judged the first set by reading each one's smallest kit and the state frame by
  frame. For the second I wrote a script that plays the fight's whole kits again with one thing taken out (a buff's worth
  that reads the enemy, `fromKinds`, the enemy's own element, `whileBuff`, a cooldown's change). It named the cause of
  13 of 16 fights in one run.
- **Cause:** the shrinker keeps a fight as long as its first problem is of the same kind (`kindOf`), so it can end at another
  cause than the seed's: seed 109 shrank to a kit about `fromKinds`, and is equal without the enemy's own element and the
  buffs' worth, its `fromKinds` left in. Only the first three seeds are shrunk, and the hash `MEANT` needs is printed only
  for a seed that is pinned already, so new ones took a script too.
- **Suggestion:** for each seed that differs and isn't meant to, `playSeeds` prints its key, and `playMadeUp` the known
  differences without which it is equal: a small table beside `MEANT`, each entry a reason and what it takes out of the
  kits (a `JSON.stringify` replacer is enough; my script was 30 lines). A fight with two causes needs pairs of them, as
  109 did. No entry fits: a finding, and worth the shrinking. The script itself was scratch and goes with the worktree.
- **Weight:** 2
- **Files:** scripts/lean-made-up.ts, scripts/lean-random.ts, tests/lean-tools.test.ts
- **Why it helps:** every new line of the made-up kits and every changed engine rule deals seeds that have to be judged. It
  also tells a known difference from a new one, which is what these fights are for. If the made-up kits are left as they
  are from now on, only the key's line is worth having.

Closed by round 152, 96c6e780: as suggested. It names the noted cause of 14 of the 17 seeds entered; the other three have
none that is a member of a kit.

## 2. `lean.ts break` can't say whether the made-up kits' hits find a fault

- **What happened:** the point I was closing asked to put two faults back with `break`. The fights that could notice them
  (`hits` and `applying`) are in tests/slow/lean-random-lists.test.ts, which `break` neither runs by itself nor takes in
  `--tests`. I wrote a script that breaks a copy of the tree and plays `random --made-up` in it.
- **Cause:** scripts/lean-break.ts runs vitest with the default config, and refuses a run that leaves out a file it was
  asked for: "npm test's files alone".
- **Suggestion:** `--tests` takes files of tests/slow/ too and runs those with vitest.logs.config.ts; the default stays as
  it is, as that file takes 40 s a place. `heldBy` then counts it as a comparison, not as a rule's test. Not tried.
- **Weight:** 1
- **Files:** scripts/lean-break.ts, scripts/lean.ts (the usage lines), tests/lean-tools.test.ts
- **Why it helps:** "would the made-up kits have found this?" is asked whenever a review finds a fault of the core by hand,
  as in round 142. It is a small thing: without it, a script of 30 lines each time.

Closed by round 152, a3a2a0f1: as suggested.

## Outcome (round 152)

- 1 (`random --made-up` shows how a seed differs, not why): done (96c6e780): the known difference and the key
- 2 (`lean.ts break` can't say whether the made-up kits' hits find a fault): done (a3a2a0f1): `--tests` takes tests/slow/ files
