# Improvement round 29 itself (2026-12-02)

Task: improvement round 29 over four open friction reports, round 28's backlog and one theme of the lead's own (a
fetch breaking every worktree's skillTypes test), every file free, no network; branch worktree-agent-ab7f50afbe64f254f
on main at 6662aa0.

## 1. A change to the measure worker recomputes every cached answer, base included

- **What happened:** adding a field (HoldsSig) to scripts/measure-worker.ts's entry answers changed the answer
  cache's code key (the worker's own text is part of it), so `node scripts/identity.ts --base 6662aa0` replayed all
  107 logs on both sides (about 4 min each side) instead of reading the base from the cache, and after the merge every
  agent's next measure of main's merge base will replay it once more. A field that only describes (no verdict, no
  hash identity reads) costs the whole queue a round of base runs.
- **Cause:** answer-cache.ts keys an answer by the worker's whole text, because the worker computes it; it can't tell
  a new describing field from a change to how an entry is computed.
- **Suggestion:** split the key: the entry's computation (snapshotEntry, verdicts) keyed by the code and the parts of
  the worker that build `entry`, and the describing extras (shares, decisions, rolls, holdsSig) stored per extra with
  their own small key, so a new extra fills in lazily (missing → computed for that log only, the entry kept). Or, at
  least, an `EXTRAS_VERSION` constant in the worker that the key reads instead of the extras' code, bumped by hand.
- **Files:** scripts/answer-cache.ts, scripts/measure-worker.ts, tests/answer-cache.test.ts.
- **Why it helps:** describing extras are the commonest measure change in friction rounds (rounds 18, 23, 26, 29); each
  now costs every worktree a base replay.

## 2. The README's "rerun the quoted command at the base" has no cheap form for a report's piped command

- **What happened:** the team-buffs report's `zmdlogs hits 94e2 --json | jq …` failure didn't reproduce: stdout was
  JSON. The likely cause was the agent's tool merging stderr (the progress line `hits <path>`) into what it read, which
  only shows with `2>&1`. I spent a few minutes trying cache on/off, filters, before reading where progress goes.
- **Cause:** progress lines go to stderr by design (zmdlogs.ts `progress`), but nothing in a view's output or usage
  says so, and an agent's Bash tool shows both streams together.
- **Suggestion:** CLAUDE.md's views paragraph (or zmdlogs' usage header): "progress lines go to stderr; `--json`
  stdout is JSON lines only (`2>/dev/null` when the tool merges them)". One line.
- **Files:** packages/cli/src/commands/zmdlogs.ts (usage header), CLAUDE.md (the lead's).
- **Why it helps:** the next agent with a `| jq` error doesn't chase a non-bug; small.

## 3. Five reports' outcomes typed by hand with commit hashes

- **What happened:** `friction.ts outcomes` gave the skeletons, but every "done (<commit>)" needed the commit hash
  looked up and pasted (eight commits, twenty-odd outcome lines), and two reports' points were done across two
  commits each.
- **Cause:** the outcomes tool knows the backlog's From lines but not which commits touched which point.
- **Suggestion:** `friction.ts outcomes --commits <base>..HEAD`: for each point, the commits whose message names its
  report file and point ("the round-30 team-buffs report point 3", the form round commits already use) filled in as
  "done (<hash>, …): " for the round to complete.
- **Files:** scripts/friction.ts, tests/friction.test.ts.
- **Why it helps:** saves ten minutes of hash pasting per round and catches a point a commit claimed but the outcome
  forgot.

## What worked well

- scripts/edit.ts for every multi-block edit, `<<<<<<< end` for appending outcomes to five reports in one file.
- `friction.ts carry --lists --park --drop --from-add` built the new backlog's carried points and lists in one call.
- `measure --logs a,b,c --variant …` outside the lock checked the new holds line end to end in 30 s.
- tests/holdout-blindness.test.ts forced each new measure export to be classified, so the hold-out side of the holds
  line was tested from the first run.

## Outcome (round 30)

- 1 (A change to the measure worker recomputes every cached answer, base included): done (0f34d46): the answer cache's
  key reads scripts/measure-format.ts ANSWER_FORMAT in place of the worker's text; tests/answer-cache.test.ts pins
  the worker's blob and says to bump the format for an answer computed differently, not for a new describing extra
  (kept answers lack it, as an older commit's would; measure's lines skip such a log). The per-extra lazy fill wasn't
  built: an extra needs the replay, the costly part, so a missing one is left absent instead.
- 2 (The README's "rerun the quoted command at the base" has no cheap form for a report's piped command): done
  (ab80630): zmdlogs' usage says progress lines go to stderr and --json's stdout is JSON lines only (`2>/dev/null`
  where a tool merges them); a line for CLAUDE.md in the round's "For the lead".
- 3 (Five reports' outcomes typed by hand with commit hashes): done (0b7df56): `friction.ts outcomes … --commits
  <base>..HEAD` fills "done (<hashes>)" from the commits naming a report's points by its slug or file; this round's
  outcomes came from it (a commit whose message quotes the convention as an example is matched too: checked by hand).
