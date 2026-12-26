# Round 118: new rotations for the owner's teams (2026-12-24)

Task: a casual and a precise list for four teams, whom to control, the pages.
Result: eight lists, about 290,000 lists searched, hundreds made by hand. Branch:
worktree-agent-a91329a6655ec7c8f, base 4ab95d65.

## 1. Making a found list plain is hand work, and it is what won

- **What happened:** in all four teams the casual winner is a list cut down by
  hand from what a walk ended on (a rule left out, a sign dropped or swapped
  for an easier one, two rules joined). Each took 60 to 130 hand forms in
  scratch scripts that build rules from short names and pair them on common
  seeds.
- **Cause:** the searches price complexity but stop at the first list no single
  step improves; dropping two or three small gains at once never comes up, and
  nothing offers "the plainest list within 2 se of this one".
- **Suggestion:** a `--plainer` turn of scripts/probes/planning/neighbour-walk.ts
  (or of `rules --guided`): from the end list, take the step that lowers the
  complexity most among those within a given loss (`--within 1%`), again and
  again, and print the ladder of complexity against DPS ± se for a person to
  pick from.
- **Files:** scripts/probes/planning/neighbour-walk.ts, packages/cli/src/guided.ts
- **Weight:** 3
- **Why it helps:** the owner reads the lists; "how much does each step of
  difficulty buy" is the question every page answers by hand now.

## 2. Sustained DPS and an opener that can't start

- **What happened:** two walks and one published gain were partly the
  measure's: an opener that isn't playable from empty bars is waited for 6 s,
  and sustained DPS leaves the seconds before the opener's end out. Every
  final table was played again over the whole fight with a scratch script.
- **Cause:** docs/design/rules.md says so since this round; the commands
  don't. No option prints whole-fight DPS.
- **Suggestion:** a search's objective counts the seconds an opener that was
  given up took; `efsim rules` says "the opener never started from zero" on
  that start's row, and gives the whole fight's DPS beside the sustained.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/ruleruns.ts
- **Weight:** 2
- **Why it helps:** the searches keep adding such openers, and a reader takes
  the gain for play.

## Outcome (round 133)

- 1 (Making a found list plain is hand work, and it is what won): done by round 123, 45c52bd2: the ladder
- 2 (Sustained DPS and an opener that can't start): done by round 123, 870aa994: every DPS is the whole fight's, so an opener that waits costs what it costs
