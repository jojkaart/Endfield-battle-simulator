## 2026-12-24: Round 114: the lean core's tools

**Goal:** share 1 of the backlog after round 110, themes 1 to 7: what made work on the lean core slow, or let an error by.
No rule of the core changes.

**Done**, a commit a theme:

- *A built core is kept once*, in the main checkout's cache, for every worktree and `--at` copy; before, each built its
  own, some 40 s. No lock: whoever finds none builds in their own folder and renames the result into place, so two at
  once cost one build twice and never a wait. Four builds at once from two copies ended with the same bytes.
- *`lean.ts`'s long commands end with a done line*, after an error too.
- *`break` says what holds a line*: a rule's test, a comparison only, or nothing. `--tests` asks some files alone.
- *`random` plays on after a difference* and lists every seed; one that is meant to differ is known by its seed (`MEANT` in
  lean-made-up.ts) and no failure; the last line says what the fights had, so that 100 equal ones without the thing they
  were run for show it.
- *`same --against <ref>`*: both commits' compiler, player and core over 305 fights, exactly equal, in about a minute.
  *`speed --against <ref>,…`* does what the lean-cost probe did, which is gone.
- *The mutation test names the fight* that has an entry nothing shows, and takes some entries alone: seconds in place of
  five minutes.
- *"To add a feature"* has the generator's line, the count of instructions, and a small grid over a rule's own numbers,
  with a helper that names the first cell in which the engines part.

**Found on the way:**

- The probe that played the examples' rotations on both engines had stopped working in round 107: every example but one
  "differed", since the comparison had begun to ask for what the probe didn't record. Nobody had run it since. As a test
  it can't happen again. All the examples are equal, the three that differed in round 96 too.
- A finisher can come again after a later Stagger (stagger.rs `take`, `finished = false`): only the example teams' whole
  fights notice when that line goes, no rule's own test. Open; it wants a small test on a made-up kit.
- lean-core.md named three seeds that differ for a meant reason and were equal by now. It names the list instead.

**Decided against:** a parameter for the advice in bench-noise.ts (bench and lean.ts have different options, a sentence each
is less); a helper that finds a frame with a quick or slow draw (one test needed it).
