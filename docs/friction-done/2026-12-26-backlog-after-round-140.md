# Backlog after round 140 (2026-12-26)

Task: 5 small points and four about the old engine's replay. A point is here only if doing it keeps a wrong number from passing, or saves
clearly more than it costs; the order is by worth. What was dropped, and why, stands in each report's "Outcome (round
140)" in docs/friction-done/.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. "No change beyond the noise" doesn't say what the gear search could have missed

- **What happened:** the ascent once decided on so few seeds that no gain under 4% could ever be taken, and reported "no
  change", which reads as "nothing better exists". It plays up to 128 seeds now, and the line is the same.
- **Suggestion:** beside that line, per operator, the smallest gain its seeds could have told from the noise (twice the
  standard error of the change).
- **Needs:** packages/cli/src/gearrules.ts, tests/rule-searches.test.ts
- **Weight:** 1
- **Why it helps:** the roadmap's gear loop under today's player is read by this line.
- **From:** docs/friction-done/2026-12-26-backlog-after-round-133.md point 5 (the smallest gain)

Closed by round 147 A: per operator beside every gear search's result (gearrules.ts `leastSeen`).

## 2. The roster doesn't say which builds the owner named

- **What happened:** Arcane's build in examples/roster.json was a wrong copy, and behind it a page's row said −2.8% where
  the right one says +9.3%. The test since round 135 finds copies that differ, not which of them is right.
- **Cause:** an owner's fact and an assumption look the same; only a placeholder is noted ("a default").
- **Suggestion:** a field `confirmed` (date and journal entry) for each build the owner named; `efsim slot`'s "What to know
  of a build" says "not confirmed by the owner" of the rest.
- **Needs:** examples/roster.json, packages/cli/src/slot.ts, tests/slot.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-135-silent-numbers.md point 3
- **Closed by** worktree-agent-ab41b9d6286f873eb, 62a8599e (round 147): `confirmed` in examples/roster.json, for the
  weapon and the gear apart; potentials and dupes follow the owner's rule for all, which tests/slot.test.ts holds.

## 3. A page's fill can't be stopped by the usual signal

- **What happened:** a fill sent SIGTERM played on until SIGKILL. A stopped one that goes on writes its page minutes later,
  over whatever was edited since.
- **Cause:** done-line.ts `doneJob` takes the signals over, and team-pages.ts works in the same process without a pause, so
  the handler never gets its turn.
- **Suggestion:** team-pages.ts starts its fill as a child through the `run` that `doneJob` hands its body. Not tried.
- **Needs:** scripts/team-pages.ts, tests/team-pages.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-140-b-a-fill-that-names-its-code-too-late.md point 2
- **Closed by** worktree-agent-ab41b9d6286f873eb, 0f024977 (round 147): as suggested. No other job that `doneJob` runs
  plays in its own process.

## 4. A study's document names a command that doesn't print its numbers

- **What happened:** the failed dodge's table had its error (±) from a scratch script; the probe the page named printed
  neither the difference nor the error. Mending it showed two enemies the page had left out.
- **Suggestion:** one sentence in docs/review.md: before a study is handed in, run each command its document names and find
  the document's numbers in what it prints.
- **Needs:** docs/review.md
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-137-failed-dodge.md point 3 (the sentence in docs/review.md)
- **Closed by** worktree-agent-ab41b9d6286f873eb, 97eb6cc2 (round 147): the sentence stands under the table of which
  changes are reviewed, since a study's code isn't.

## 5. A list a search wrote is mended by hand before it is an example

- **What happened:** for each of seven lists the schema path was corrected (`--out` writes `../schemas/…` into any folder,
  wrong in examples/variants/) and an older search's "Found by …" sentence taken out of the description.
- **Suggestion:** rules.ts `ruleListText` gets the path from the folder it is written to; guided.ts `writeGuided` replaces a
  "Found by efsim rules --guided" sentence that is there already.
- **Needs:** packages/cli/src/rules.ts, packages/cli/src/guided.ts, tests/rules-cli.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-135-silent-numbers.md point 6 (the schema path and the "Found by" sentence)

Closed by round 147 A, f49f2479: the schema path is the written file's, and one "Found by" sentence stands (rules.ts `writeRuleList`).

## Points again since round 138's decision

Four points about how the old engine places and replays a log. That code stays
([round 138](../design/lean-core-stage5.md)), so they are points again. In full:
[the backlog after round 133](../friction-done/2026-12-26-backlog-after-round-133.md) points 11 (a test that the placement
expects a hit where the engine lands it) and 12 (the unaided mean with and without the placement's own overlaps), and [the
round 134 report](../friction-done/2026-12-26-round-134-a-field-s-hidden-readers.md) points 2 (a placed cast against the
buffs it gives itself) and 3 (a kit field the placement reads names its check).

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): a hold-out's output is aggregates only, no split by
  mechanism and no stable label for a hold-out, hashed or not, since either points an agent at which rule to tune
  against the hold-outs (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is
  traced on development logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates
  as the check.

## Outcome (round 152)

- 1 ("No change beyond the noise" doesn't say what the gear search could have missed): done by round 147 A, the line under it
- 2 (The roster doesn't say which builds the owner named): done by round 147 (62a8599e)
- 3 (A page's fill can't be stopped by the usual signal): done by round 147 (0f024977)
- 4 (A study's document names a command that doesn't print its numbers): done by round 147 (97eb6cc2)
- 5 (A list a search wrote is mended by hand before it is an example): done by round 147 A (f49f2479)

The four about the old engine's replay: points 11 and 12 of the backlog after round 133 are parked, as no new report hit them; points 2
and 3 of the round 134 report are two paragraphs in docs/kit-process.md (73ed651c), their tools declined (the new backlog says why).
