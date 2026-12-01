# Improvement round 26 itself (2026-12-01)

Task: improvement round 26 over seven open friction reports and round 25's backlog, every file free; branch
worktree-agent-a9f490515fd21a03c on main at 02d180d.

## 1. `friction.ts outcomes` reads every parenthesised From entry as "done but"

- **What happened:** the new backlog's From lines name the part a point carries, as the README asks ("<file> point 1
  (the KEPTPAST line)"). `friction.ts outcomes` turned each into "done but the KEPTPAST line (carried: …)", though
  nothing of the Kay combo-paths report's point 1 was done (the line is the point's only view part; the rest went to
  the accuracy list). Three of the eight skeletons' filled lines had to be rewritten by hand, and a quick reader of
  the skeleton would have recorded work that wasn't done.
- **Cause:** the parenthesis means two things: "the part carried, the rest done" and "which part of a point this
  backlog entry is, the rest elsewhere"; the tool can't tell them apart.
- **Suggestion:** a second form in the From line, "<file> point n (carried whole: <words>)" or "(the rest: accuracy
  list)", filled as "carried (<backlog> point k; <words>)"; the README's step 5 names both forms.
- **Files:** scripts/friction.ts (outcomes), tests/friction.test.ts, docs/friction/README.md.
- **Why it helps:** the skeleton's filled lines are true as written; an outcome never claims work by its format.

## 2. `friction.ts carry` can't extend a From line or amend an accuracy entry

- **What happened:** point 1 of round 25's backlog was hit again by round 25's own report point 3, so its From line
  needed that report added; and the accuracy list's build-offset entry had a closed half (Purrchena's 99fb level, fixed
  by the Purrchena round). carry copies both verbatim, so I wrote scratch/assemble-backlog.ts with string replacements
  that throw when their needle is missing, then an edit.ts pass to make the entry read well.
- **Cause:** carry renumbers and extends From lines with the old backlog's label only; it has no way to add a source or
  mark part of an entry closed, and --drop removes whole entries.
- **Suggestion:** `carry … --from-add <n>="<file> point k (…)"` (repeatable) appended to point n's From line, and
  `--close-part "<entry words>"="<sentence>"` appending a "Closed in part by …" sentence to an accuracy entry.
- **Files:** scripts/friction.ts (carry), tests/friction.test.ts.
- **Why it helps:** the paperwork stays a sequence of commands, no scratch assembly script per round.

## 3. identity.ts is silent for minutes while it hashes the tree's side

- **What happened:** `node scripts/identity.ts --base 02d180d` printed "at 02d180d: 82 item(s) hashed" and then nothing
  for several minutes; `with-lock --status` showed it "holding for 5 min (expected ~4 min)", and only the log's last
  lines at the end said the second side had run. I checked the status three times to tell a slow run from a hang.
- **Cause:** identity's per-side pool prints only its total, while measure prints `[n/m]` per log.
- **Suggestion:** identity's pool prints measure's `[n/m] <log>` progress line per answer (hold-outs as "a hold-out
  log"), and a line when each side starts.
- **Files:** scripts/identity.ts.
- **Why it helps:** a waiting agent sees progress, not silence, during the move check every refactor runs.

## What worked well

- `node scripts/with-lock.ts --history 96` ranked the queue's causes at once, so the round could pick snapshots and
  single-threaded jobs with numbers behind them.
- tests/holdout-blindness.test.ts caught measure's three new exports and made the re-dealt-rolls printer prove it
  never names a hold-out.
- `node scripts/edit.ts` for every multi-block change, and `friction.ts check` on the new backlog.

## Outcome (round 27)

- 1 (`friction.ts outcomes` reads every parenthesised From entry as "done but"): done (e784669): a From parenthesis
  that starts "carried whole" or "the rest" ("<file> point 1 (carried whole: the KEPTPAST line)", "(the rest:
  accuracy list)") is filled as "carried (<backlog> point k; <its words>)"; the README's step 5 names both forms;
  tests/friction.test.ts.
- 2 (`friction.ts carry` can't extend a From line or amend an accuracy entry): done (e784669): `carry --from-add
  <n>="<text>"` (repeatable) adds a source before the label, `--lists --close-part "<entry words>"="<sentence>"`
  appends a wrapped sentence to one accuracy entry (round 27's own backlog used --from-add); tests/friction.test.ts.
- 3 (identity.ts is silent for minutes while it hashes the tree's side): done (e784669): a line when each side
  starts and `[n/m] <side>: <log>` per item (a hold-out as "a hold-out log", the answer cache said);
  identity.ts progressLine, run by tests/holdout-blindness.test.ts.
