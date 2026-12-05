# Round 44 (agent B, "structure"): friction report

The round's agent B: energy in `replay --energy` and `efsim kit`, the lock a press met (BuffReplay.gateAt,
timing.ts lockOnSkill), the JUMPDROP path, the totals parts' own crit and twin, `cli-ab --placement --joins`
and identity's per-target and check parts.

## 1. identity's hashed parts live in the measure worker, another agent's file

- **What happened:** the round-42-structure report point 2 (identity hashes no per-target record) is a change to
  scripts/identity.ts in substance, but the parts are computed in scripts/measure-worker.ts identityOf. The brief had
  to carve out a "may touch with a note" exception, the commit had to go alone, and the change bumped the worker's
  blob (WORKER_BLOB) and JOB_FORMATS, the other agent's files.
- **Cause:** the worker is one module for every job kind (entry, placement, negative, identity, data, data-parts), so
  every job's computation shares one owner, one blob and one format file.
- **Suggestion:** each job kind's computation in a module of its own (`scripts/measure-jobs/identity.ts` exporting
  `identityOf(logs, data, fx, under)`), the worker a dispatcher; answer-cache keys the job kind by its module's blob
  (JOB_FORMATS then only for a change the blob can't see). identity's parts then change in identity's own family.
- **Files:** scripts/measure-worker.ts, scripts/measure-format.ts, scripts/answer-cache.ts, tests/answer-cache.test.ts.
- **Why it helps:** a split by files sees identity and measure as the separate tools they are; a job's change no longer
  forces a format decision on the others.

## 2. A new record field reads as a difference against every older ref

- **What happened:** `cli-ab --placement --joins` compares a CAST's refusing join rules (CastsRecord.notJoined, new
  this round). Against 7d8aeff no CAST record has the field, so every cast with a refusal would have differed; I added
  an ad hoc "compare only when both sides record some" rule in placementOutputsDiff. The text fallback (a ref before
  castsRecords) needed its own exception for the HIT join note.
- **Cause:** placement records carry no schema version; cli-ab infers what a side knows from the fields it happens to
  print.
- **Suggestion:** the HEADER record names its fields' version (`fields: n`, views.ts castsRecords), and recordsAsLines
  builds only the fields both sides' versions have, with one line saying which were left out ("joins: the ref's records
  predate notJoined").
- **Files:** packages/logs/src/views.ts (castsRecords), scripts/cli-ab.ts (placementOutputsDiff, recordsAsLines).
- **Why it helps:** the next field added to a placement record (a twin's rule, a REALIGN's input) compares against old
  refs without another special case, and the reader sees why a field wasn't compared.

## 3. The bias's twin inference and the totals' twin mark disagree, and the snapshots pin the inference

- **What happened:** TotalPart.twin (the totals' own mark of a landing counted more than once) differs from bias.ts'
  key inference in every several-targets fight (9c6e: 24 inferred, 96 marked, 2 both; 7b54: 0 and 59; e2db 8 and 38;
  f574 4 and 37; 6339 0 and 4; aff7 0 and 10; no difference in single-target fights). A tooling round may not move the
  `bias operator` keys, so the mark is carried unread.
- **Cause:** the inference was a stand-in written before the totals exposed what they count; the describing keys then
  froze it.
- **Suggestion:** an accuracy round reads `p.twin` in operatorBias (dropping perLanding / perHit), runs
  snapshots:update, and names the moved `bias operator` keys of the several-targets fights in its journal.
- **Files:** packages/logs/src/bias.ts, tests/bias.test.ts.
- **Why it helps:** the several-targets fights' bias stops counting distinct landings that share a key as twins and
  stops valuing landings counted again on other targets as matched.

## 4. landHit's phases (the round-42-structure report point 3) still share closures

- **What happened:** not attempted this round; read only. `applyPhase` (packages/engine/src/timeline/landing.ts)
  closes over and reassigns landHit's `st` and `consumed`, and reads `late`, `away`, `kitHit`, `build`, `panel`,
  `castIndex`, `kind` and `at(consumed)` (which itself reads `st`, `controlled`, `castLink`). It runs three times (before
  damage, after damage, and both on the other targets' loop at line ~660).
- **Suggestion:** as that report says: a `LandingScope` (ctx, hit, kitHit, build, panel, kind, castIndex, late, away,
  controlled, castLink) built once after the poise-only return, and `applyPhase(scope, st, consumed, afterDamage) =>
  { st, consumed, events }`; landHit threads the two values. identity (now with `hits` carrying otherTargets and the
  `check` part) and team-ab check it as a move, smoke for the timeline tests.
- **Files:** packages/engine/src/timeline/landing.ts.
- **Why it helps:** the per-target loop and the next per-target fact edit one function with its inputs named.

## What worked well

- identity with the answer cache: the base side cost nothing, and the worker being this checkout's on both sides meant
  identity's new parts compared against an old base at once.
- `node scripts/edit.ts` edit files: twelve blocks across two files applied all or nothing, and the file stays as a
  record after a context summary.
- The replay's own state through BuffReplay (runStateAt, checkpoints): gateAt replaced gatesview's hand-built timing
  shim and fixed a wrong lock (4e36 Ardelia, −1.80 → −0.80 s) as a side effect.

## Outcome (round 46)

- 1 (identity's hashed parts live in the measure worker, another agent's file): done (9945ede): scripts/measure-worker.ts is a dispatcher over scripts/measure-jobs/ (context, entry, placement, negative, identity: a module per job kind); WORKER_FILES (scripts/measure-format.ts) gives each module's blob and the job kinds its change decides, in place of WORKER_BLOB. The old and new workers' answers the same for every kind (6339, 7b54), identity at 85b8119 "a move".
- 2 (A new record field reads as a difference against every older ref): done (61341fc): agent B; views.ts CASTS_RECORD_FIELDS / CASTS_RECORD_ADDED version the placement records, written in each log's HEADER; cli-ab --placement compares only the fields both sides have and says so where --joins reads one.
- 3 (The bias's twin inference and the totals' twin mark disagree, and the snapshots pin the inference): done (d72417c): round 45's operator-bias agent; bias.ts operatorBias reads TotalPart.twin.
- 4 (landHit's phases (the round-42-structure report point 3) still share closures): see the backlog's point 1 (docs/friction-done/2026-12-04-backlog-after-round-44.md): done (2a36d39).
