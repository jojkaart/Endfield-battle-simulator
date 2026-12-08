# Round 63 A: Laevatain's and Wulfgard's error classes (2026-12-08)

Task: round 63's agent A, the Ink Melt team's kits. Laevatain's bias by skill kind, her matched and one-sided error,
and Wulfgard's one-sided landings: fix a mechanism a simulation reads, and send a log-only class to
docs/open-problems.md. Branch `worktree-agent-af50c3dec3787da3d`, base 2737b5a. Outcome: no kit change, an
open-problems section, in-game test 130, and a test fix.

## 1. A guard test failed at the base because the lead's measure kept records for its code

- **What happened:** the first `node scripts/premerge.ts` failed one test,
  tests/edit-guard.test.ts "refuses a foreground zmdlogs view that takes the test lock …": `expected +0 to be 2`
  at `hook(false).status`. My branch changed docs only. The test failed alone too (`npx vitest run
  tests/edit-guard.test.ts -t …`). The hook spawns scripts/bash-guard.ts with `npm run -s efsim -- zmdlogs decisions
  --all`, and since round 62 the guard asks the view's `replays` (bash-guard.ts viewLogsLeft) how many logs it would
  still replay. The lead had run `npm run measure -- --at 2737b5a` at the round's start, as CLAUDE.md asks, so that
  code had kept records. `decisions --all` would then replay nothing: no lock, no refusal, exit 0. The test passes on
  a tree whose code no measure kept, and fails on every tree of a round's base. Agents B and C hit the same failure.
  Cost: one failed premerge (about 2 min), reading the guard to find the cause (about 10 min), then a fix in a file
  outside my brief (9821ccd: the hook case asks `decisions --all --fresh`).
- **Cause:** the test reads shared, machine-wide state (scripts/answer-cache.ts, every worktree's) that it doesn't
  set up, and its premerge pass key (scripts/test-inputs.ts) doesn't include that state. So a pass at one moment
  doesn't hold at the next, at the same tree. viewLogsLeft has no switch that takes the kept records out, so a test
  can only dodge them with an argument (`--fresh`) that happens to defeat them.
- **Suggestion:** (a) Give viewLogsLeft (and through it the hook) an environment switch,
  `EFSIM_GUARD_KEPT_RECORDS=off`, that skips the `replays` question, the guard then judging by `--all` alone. Set it
  in edit-guard.test.ts's hook spawn beside `EFSIM_TEST_LOCK_HELD: ""`. Keep one test that runs `replays` against a
  stubbed kept-records answer, so both branches are pinned without the real cache. (b) Add to docs/design/tests.md a
  line: a test that spawns the CLI or a guard pins every cache it can read (answer cache, hit-record cache, kept
  records) by environment, never by the machine's state.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts, docs/design/tests.md
- **Why it helps:** a round's base measure, which CLAUDE.md asks the lead to run, then breaks no premerge. The next
  view given `replays` (round 62 gave resources, decisions and gates theirs) can't bring the failure back. Cost:
  one environment variable and one stubbed test.

## 2. Open-problems cites items by quoted names that don't exist

- **What happened:** the Time gates item on 1a77's Si at 72.50 s (docs/open-problems.md) says "at the base its
  30 → 80 jump is dropped too, for a fragment tick: "Laevatain's Scorching Heart" below". There is no heading or bold
  item of that name anywhere in the file (`grep -n "Laevatain's Scorching Heart" docs/open-problems.md` finds only the
  citation). I first copied the citation into my own section, then spent a few minutes grepping for its target. In
  the end I cited the two docs/tried/ diffs and the Time gates item instead.
- **Cause:** open-problems cross-references its items by quoted names ("The enemy's clock", "Casts made before their
  cooldown") rather than links. scripts/check-links.ts checks relative links only, so a renamed or never-written
  item leaves its citations dangling, and nothing reports it.
- **Suggestion:** in scripts/check-links.ts, for docs/open-problems.md only, check each quoted name that a reference
  word follows or precedes (`below`, `above`, `("…")`, `in "…"`, `its own entry`). It must match a `## ` heading or
  a `**…**` item's opening words in the same file; print the misses as warnings at first and make them failures once
  the existing misses are fixed. A first pass: list every `"[A-Z][^"]{10,80}"` in open-problems.md and count those
  matching no heading or bold item.
- **Files:** scripts/check-links.ts, docs/open-problems.md
- **Weight:** 2
- **Why it helps:** open-problems is the file every accuracy brief starts from, and its items are found by these
  names. A dangling one sends the next agent to a section that isn't there, or worse, makes it repeat a claim whose
  evidence was never written. Risk: false positives on quoted game texts. That is why the check needs the reference
  words, and why it starts as warnings.

## 3. A replay-only "cast gap" landing says nothing about the same skill's other casts

- **What happened:** Laevatain's replay-only battle-skill dots (22 in 5 fights) and attack-4 projectiles (8 in 7)
  all come out of `zmdlogs totals --all --json` as `context: "cast gap"`, own effects none, verdict undecided. To
  tell a path rule (a mechanism) from a whiff by position (log-only), I ran `zmdlogs replay f879 --from 86 --to 89.5`
  and again `--from 93.9 --to 96.2` to compare her two empowered casts in that fight. Only the comparison showed it:
  93.97 s lands every dot, 87.13 s loses 7, so no path rule removes them. The same check for every fight would be a
  replay window per cast. I did it for one fight and called the rest by analogy.
- **Cause:** each one-sided row is judged alone. Neither the totals row nor `zmdlogs landings` says how the same
  skill's same hit fared in the fight's other casts. That is the first fact that separates "this hit never lands
  in this kind of cast" (a kit or path error a simulation reads) from "it missed this once". `zmdlogs which "is a
  replay-only landing at a cast gap a whiff or a cast cut, compared with the same skill's other casts in the fight"`
  names nothing that answers it.
- **Suggestion:** add to each replay-only row of `zmdlogs totals --json` (onesided.ts) a describing field
  `siblings: {casts, landed, replayOnly}`. It counts, for the same operator, skill, hit id and taken path (the
  cast's jumps), the fight's other casts and how many of their landings of that hit matched a logged hit. Print it
  in `totals --whiffs` as "other casts: 9 of 9 land it". The same count over every fight would rank a class whose
  siblings also fail (a mechanism) above one whose siblings land (scatter).
- **Files:** packages/logs/src/onesided.ts, packages/cli/src/commands/zmdlogs/totals.ts
- **Weight:** 2
- **Why it helps:** the brief's question for every operator round, mechanism or reconstruction, becomes one column
  instead of a replay window per cast. Cost: a pass over the fight's landings the totals already hold. No replay is
  added.

## What worked well

- `node scripts/probes/bias/operator-bias.ts --fights --operator <op>`: the bias by kind and fight, with each
  fight's three largest hits listed. That answered "consistent or scatter" at once and named every hit to chase.
- `zmdlogs kit-lanes --kit-buff owner:id --all` with its by-damage verdicts on ENDS DIFFER. It showed c83c's
  Scorching Heart run on through a listing gap, and the 70.06 s restart, in one line.
- `zmdlogs stack chr_0016_laevat:melting_flame --all`, with its `{path: …}` and `{on the next cast's frame: …}`
  notes. 1a77's lost use-up was named outright, with no `decisions --kind JUMPDROP` search.
- `zmdlogs hits <fixture> --from s --to s --json`: each hit's `differences` and `assumptions` read the 8555 hits'
  causes (a Stagger edge, Si's Amp edge) without a counterfactual run.

## Outcome (round 64)

- 1 (A guard test failed at the base because the lead's measure kept records for its code): done (f21f858): agent B: the guard's kept-records question has an environment switch; its test pins both answers by a stub
- 2 (Open-problems cites items by quoted names that don't exist): done (0220d12): agent D: check-links checks open-problems' quoted item names
- 3 (A replay-only "cast gap" landing says nothing about the same skill's other casts): done (86c1778): agent C: `totals --whiffs`: a replay-only row's siblings, its hit in the skill's other casts
