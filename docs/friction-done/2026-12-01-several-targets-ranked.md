# Several targets: the one-sided landings ranked (2026-12-01)

Task: rank the several-targets row's log-only and replay-only landings by cause (6339, 7b54, 9c6e, f574), fix what is
clear and general. Lead "Several targets", worktree branch on base 52d6ea2.

## 1. A twin is three things in three modules, and one of them forgets it

- **What happened:** 6339's 11.31 s twin final, once placed right, still read and counted as a slash (7,461 for
  98,788): the placement (logcasts.ts PlacedHit.sameAs) said "twin", BuffReplay.landing would give the twin's landing,
  but pairKitLandings (landingpairs.ts) ran first and paired the twin with a free unlogged slash 8 frames away. Then
  tailCuts' `free` guard (replayrun.ts) counted twins as "a logged hit no cast holds" and kept 9c6e's 77.70 s tail.
  Finding each took a `zmdlogs hits --json` dump and reading the landing's hitId by hand (about 40 minutes for the
  two). Restricting the pairing fix to per-target fights then took a second measure (207f's single-target twins are
  placement guesses the free pairing corrects).
- **Cause:** "a logged hit's landing" is decided in three places (placement refs, pairKitLandings' free pairing,
  BuffReplay.landing's sameAs fallback), and "held by a cast" in a fourth (tailCuts' heldBy of refs), none of which
  shares the twin set; the meaning of a twin also differs by fight (per-target reading or a guess).
- **Suggestion:** one function in landingpairs.ts, `loggedLanding(hit)`: pinned ref, else the twin's (per-target fights),
  else the free pairing; BuffReplay.landing, loggedShownLandings and tailCuts' heldBy all read it. And `zmdlogs hits
  --json`'s `landing` could say how it was found (`ref`, `twin`, `free`).
- **Files:** packages/logs/src/landingpairs.ts, buffreplay.ts, replayrun.ts, views.ts.
- **Why it helps:** a twin rule changes one place; a pairing like 6339's shows in one line instead of a JSON dig.

## 2. The brief's file split put the largest cause in another lead's file

- **What happened:** the largest single cause (f574's Akekuri combo on a shielded slug, about 25 points) lives in
  castassembly.ts (castsFromHitBuffs's neighbourhood), the "Purrchena" lead's file; its fix had to be a held-back
  diff measured as a variant, and the replayrun.ts guard change likewise. landingpairs.ts was nobody's file and
  unlisted; I touched it with a note.
- **Cause:** the split was by files before the cause was known; the brief asked a question ("what are the landings, by
  cause") whose answers can land anywhere in the replay family.
- **Suggestion:** for a question-first brief, list the replay family's unclaimed files (landingpairs.ts, replayrun.ts)
  as "may touch with a note" too, and say which files another agent holds, so a found cause in a free file isn't
  held back by default. `node scripts/lead-files.ts --family replay` already prints the family.
- **Files:** docs/friction/README.md (the lead's brief), CLAUDE.md's lead paragraph (the lead's).
- **Why it helps:** fixes in unclaimed files land in the branch, measured with everything else, instead of waiting a
  merge.

## 3. `totals --side` leaves out the several-target fights

- **What happened:** the brief named `zmdlogs totals --all --side log|replay`, which skips several-target fights by
  design; I used `totals <four> --json` and grouped with jq by fight, side and context.
- **Cause:** --side answers "what is still one-sided outside them".
- **Suggestion:** `--side log|replay --skip none` (or `--only several`) to rank the several-target fights' landings.
- **Files:** packages/cli/src/commands/zmdlogs/totals.ts.
- **Why it helps:** the row's own ranking in one command.

## What worked well

`zmdlogs differences <fixture>` named f574's cause in one call (Akekuri's Thermite and Frontiers "log only" on 43 hits
at ×1.207); a scratch copy of the fixture with one added cast event tested the hypothesis in a minute; measure's
`--variant-patch` measured both held-back diffs beside the branch in one run, and the answer cache made the final
`--split commits` free for all but one commit.

## Outcome (round 26)

- 1 (A twin is three things in three modules, and one of them forgets it): carried (2026-12-01-backlog-after-round-26.md point 9)
- 2 (The brief's file split put the largest cause in another lead's file): done: `lead-files --split` prints, per term, the source files its earlier fixes touched that no agent holds, for every brief's "may touch with a note" (unclaimedFiles); the replay family gains landingpairs.ts, statuspairs.ts, choices.ts, entityevents.ts, targets.ts, replayclock.ts, counterfactual.ts, the views family the *view.ts modules. The brief's wording is CLAUDE.md's lead paragraph: proposed for the lead
- 3 (`totals --side` leaves out the several-target fights): done: `zmdlogs totals --side log|replay --several` ranks the several-target fights' own landings (reports.ts oneSidedRanking; tests/lead-tools.test.ts)
