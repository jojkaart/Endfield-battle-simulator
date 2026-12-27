# Backlog after round 152 (2026-12-27)

Task: no open point; two are parked. A point is here only if doing it keeps a wrong number from passing, or saves clearly
more than it costs.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## Parked

Carried through several rounds, and no new report hit them. Both are about how the old engine places and replays a log. A new
report that hits one brings it back with its full text from there.

- **No test that the placement expects a hit where the engine lands it**: [the backlog after round
  133](../friction-done/2026-12-26-backlog-after-round-133.md) point 11.
- **The unaided simulation counts the placement's own errors against a right rule** (its mean with and without the fights
  where the placement lays two ultimates over each other): the same file, point 12.

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): a hold-out's output is aggregates only, no split by
  mechanism and no stable label for a hold-out, hashed or not, since either points an agent at which rule to tune
  against the hold-outs (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is
  traced on development logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates
  as the check.
- **lint:changed naming the placement check for a changed kit mark** (declined, round 152;
  docs/friction-done/2026-12-26-round-134-a-field-s-hidden-readers.md point 3): it needs a list of the fields
  packages/logs reads, which goes stale without a word. [The kit process](../kit-process.md) says when to run it.
- **A probe that holds each placed cast's start against the buffs it gives itself** (declined as tooling, round 152; the same
  report, point 2): it is the first step of an accuracy task, and stands there (docs/open-problems.md "Three combos placed
  about 11 frames late").

## Outcome (round 155)

- (no numbered points): the two parked ones and the declined list are in the new backlog.
