# Round 42 structure: per-target landing facts, join rules, the own-stop rule (2026-12-04)

Task: friction round 42, agent B ("structure"): the round-41-several-targets report points 1–2 (a landing's
per-target facts, TargetSituation), the round-41-tangtang report point 2 (placeWith's join rules as a list) and the
round-41-si-record report point 3 (the placement's own-stop rule against the timeline's), every change
behaviour-preserving. Worktree agent-a24e3881211eecb1a, base 3abe499.

## 1. cli-ab --placement compares no join rule, so a join-rule refactor needs a second check

- **What happened:** the brief's check for the join-rule list was `node scripts/cli-ab.ts 3abe499 --placement
  --summary` ("the placement of every log (100) is the same"). It compares a CAST's skill, kind, key and choice rule
  and a HIT's cast and slot (scripts/cli-ab.ts recordsAsLines), never PlacedJoin.by or the new PlacedJoin.rule. My
  first rule order put `cooling` before `channel`, which kept every `by` but credited hundreds of ordinary combo joins
  to the cooling rule; the summary said "the same". I found it only with a hand-run `cli-ab 3abe499 -- zmdlogs casts
  c28e9ea4f0fe --joins` on one log (408 changed lines), then reordered.
- **Cause:** the placement records (packages/logs views.ts CastsRecord) carry `joined` on a HIT, but cli-ab's built
  line leaves it out on purpose (a note's words moving nothing); there is no mode that compares a join's rule.
- **Suggestion:** `cli-ab --placement --joins`: the HIT line built with `joined.by` and `joined.rule` (and a cast's
  NotJoined rule ids), so a rule refactor's summary names the logs whose joins changed rule; the default stays as is.
- **Files:** scripts/cli-ab.ts (recordsAsLines, placementDiff), packages/logs/src/views.ts (CastsRecord's `joined`
  already there).
- **Why it helps:** a placement rule move (twin, join, choice) is checked by the record it changes in one command,
  not by reading a text diff of one log.

## 2. identity.ts doesn't hash a landing's per-target record

- **What happened:** the per-target refactor (LandedHit.otherTargets built by landOnOthers, read by the check's
  atTargetSituation) came back "a move" from `node scripts/identity.ts --base 3abe499` in four minutes, but the
  hits part hashes frame, operator, skill, hit, ref, exact and target only (scripts/measure-worker.ts identityOf), so
  a wrong `otherTargets` or a changed check reading would pass it. The real check was the final snapshots:update.
- **Cause:** identity predates LandedHit.otherTargets (round 41) and hashes no log-check output.
- **Suggestion:** add `otherTargets` (target, consumed, a hash of the statuses) to identityOf's hits part, and a
  `check` part: each development log's per-hit verdict classes (the snapshot entry's counts), so a change of the
  check's reading shows before snapshots:update.
- **Files:** scripts/measure-worker.ts (identityOf; bump scripts/measure-format.ts ANSWER_FORMAT per
  tests/answer-cache.test.ts), scripts/identity.ts (the part names in its help).
- **Why it helps:** the quick check covers the several-targets record and the check, which a per-target change
  touches; minutes instead of the snapshots' run.

## 3. landHit's phases share mutable closures, so a phase can't become a function

- **What happened:** the report suggested `landOnOthers(ctx, st, hit, kitHit, others)` as a function. landHit's
  `applyPhase` closes over and mutates landHit's `st` and `consumed` (and reads build, panel, at, kind, castIndex,
  away, late), so the other-target loop could only become a local closure returning its facts; moving it out would
  have meant passing a dozen locals or rewriting applyPhase.
- **Cause:** landHit is one ~320-line function whose phases communicate through two `let`s.
- **Suggestion:** a `LandingScope` object (ctx, hit, kitHit, build, panel, kind, castIndex, late, away, controlled,
  castLink) built once, and each phase a module function `(scope, st, consumed) => { st, consumed, events }`;
  landHit then reads as the phase list docs/design/timeline.md "A landing's phases" now gives. identity.ts and
  team-ab check it as a move.
- **Files:** packages/engine/src/timeline/landing.ts.
- **Why it helps:** the next per-target or per-phase change (HP per target, Stagger per target) edits one phase
  function with its inputs named, not a closure inside the longest function of the timeline.

## What worked well

- twins.ts' TWIN_RULES as the pattern: the join list, its miss record and its words followed it one to one.
- identity.ts with the answer cache: the base side came free, the tree's side in four minutes, hold-outs as a count.
- `team-ab --base`: "every team's own fight is the same" in a few minutes, no 32-seed runs.

## Outcome (round 44)

- 1 (cli-ab --placement compares no join rule, so a join-rule refactor needs a second check): done (3967200, 2d68e27):
  agent B: `cli-ab --placement --joins [--summary]` compares each join's rule and window (CastsRecord.notJoined, the
  refusing rules per cast), a field one side's records lack compared only where both record it.
- 2 (identity.ts doesn't hash a landing's per-target record): done (b09113f, ea57de8): agent B: identityOf's `hits`
  part hashes a landing's otherTargets, and a `check` part the log check's verdicts; JOB_FORMATS.identity 1 → 2
  (only identity's kept answers recomputed); identity.ts's header names its parts.
- 3 (landHit's phases share mutable closures, so a phase can't become a function): carried
  (2026-12-04-backlog-after-round-44.md point 1): agent B read it and didn't attempt it (its own report,
  docs/friction/2026-12-04-round-44-structure.md point 4, gives the shape).
