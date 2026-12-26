# Round 104: gear that brings the ultimates ready together (2026-12-23)

Task: teach the gear search whole-team gear for matched ultimates, and find
out whether it pays; branch worktree-agent-a30210b105f8c97e7. The most
costly points come first.

## 1. A search's seed counts outlive the price they were set for

- **What happened:** the gear ascent decided a noisy gain on 16 seeds and
  screened set builds on 2, numbers from when a fight took 0.2 to 1 s. On 16
  seeds, gear that changes the ultimates' timing has an error of about 2%, so
  no gain under 4% could ever be taken. Nobody saw it: the report said "no
  change beyond the noise", which reads as "nothing better exists". I found it
  only because probes had already found better gear by another way.
- **Cause:** the counts are defaults in the code, and a report doesn't say
  what it could have missed.
- **Suggestion:** the ascent's report gives, per operator, the smallest gain
  its seeds could have told from the noise (twice the largest standard error
  among the loadouts not taken): "a gain under 1.4% would not have shown". The
  guided search the same for its rounds.
- **Files:** packages/cli/src/gearrules.ts, packages/cli/src/guided.ts
- **Weight:** 2
- **Why it helps:** "unchanged" is the commonest result of a search, and the
  reader can't tell a settled team from a blind search.

## 2. No way to check a search against a better answer that is known

- **What happened:** "does the loop find what the probes found?" was asked
  after the parts were built and tested. The first whole run missed by six
  points. Every unit test had passed.
- **Suggestion:** a probe that takes a scenario, a list and a known better
  setup (examples/variants has some now: `*-new-gear`), runs a search from the
  first, and plays both ends on fresh seeds, paired. Run once a round that
  changes a search, on more than the team it was built on.
- **Files:** scripts/probes/planning/guided-ab.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** guided-ab does this for lists (`--weak`); gear has nothing.

## 3. `--gear-file` drops an operator it doesn't know

- **What happened:** candidates in the file match by the operator's id. Mine
  said "Si"; the search ran without them and said nothing, and I read the
  result as "it had the loadout and didn't want it".
- **Suggestion:** names as well as ids (`operatorId`), and an operator who
  isn't on the team, or a piece that isn't in the game, is refused by name.
- **Files:** packages/cli/src/gear.ts (gearCandidates)
- **Weight:** 1

## 4. A result per half-finished state has no command

- **What happened:** what the owner can use is not the best end but the way
  there: which piece first, which one alone makes the team worse, when to
  change the rotation. `efsim rules` compares setups only as files, so each
  question was another script writing scenarios (writeSetup, six scratch
  files).
- **Suggestion:** `efsim rules --gear-variant <op>=<piece>[,…]`, repeatable:
  the scenario with those pieces in, against the first case.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts
- **Weight:** 1

## 5. `diagnose` can't play the player the lists are for

- **What happened:** the owner's lists are casual ones; `diagnose` refuses
  `--player`, though its options carry one (PlayOptions.player), so the new
  line about ultimates coming ready can't be read for a casual player.
- **Suggestion:** pass `--player` through, as `rules` does.
- **Files:** packages/cli/src/commands/diagnose.ts
- **Weight:** 1

## What worked well

- The lean core: 512 seeds on 14 states in minutes, in one thread, without
  the queue. Most of this round's answers would not have been asked for before.
- Seeds no choice was made on, and saying the bar before the run: both kept
  numbers off the page that would have been luck.
- examples/variants/ with policy-checks: a list on the page is one the tests
  play.

## Outcome (round 133)

- 1 (A search's seed counts outlive the price they were set for): carried (2026-12-26-backlog-after-round-133.md point 5)
- 2 (No way to check a search against a better answer that is known): carried (2026-12-26-backlog-after-round-133.md point 5)
- 3 (`--gear-file` drops an operator it doesn't know): carried (2026-12-26-backlog-after-round-133.md point 2)
- 4 (A result per half-finished state has no command): dropped: `rules --build-variant`, `--scenario-variant` and `--forms` compare setups without a file each
- 5 (`diagnose` can't play the player the lists are for): done by round 107, b86f8c90: `diagnose --player`
