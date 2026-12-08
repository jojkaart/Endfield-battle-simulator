# Round 63 C: Gilberta's and Camille's bias spreads (2026-12-08)

Task: round 63's agent C. Gilberta's and Camille's bias by skill kind and fight, Gilberta's Vulnerable and
Susceptibility as her teammates read them, and Camille's one-sided landings. Fix a mechanism a simulation reads, and
send a log-only class to docs/open-problems.md. Branch `worktree-agent-a19b3ae8ae1da414e`, base 2737b5a. Outcome:
the log check now reads a capped layer's replacement at its hit (enginecheck.ts `replacedAtTheHit`; Camille's combo
pooled bias −1.16% → −0.06%, development plain 87.2 → 87.3%), plus an open-problems section.

## 1. A bias the totals count hid in hits whose verdict was "fallback", which the mismatch probe never reads

- **What happened:** the bias probe (`node scripts/probes/bias/operator-bias.ts --operator Camille --fights`) put
  Camille's combo at about −1.2% pooled, the same in most fights. CLAUDE.md sends an operator's error to `node
  scripts/probes/kits/mismatch-causes.ts <op>` next. That probe classifies only `zmdlogs hits` class "mismatch", and
  these hits weren't mismatches. They were "fallback": a counterfactual (a boundary `talent1_atkup` layer taken the
  log's way) fit the logged value, so the verdict passed. The totals and the bias count the primary reading, though,
  and that reading was one layer short. The cause was the listing: at a capped stack's refresh, the log ends one layer
  and starts its replacement at the same ms (4e5e 58883 combo_skill_2: sinces 30769, 58883, 58883). The check took
  the ended entry as gone and the started one as not yet in. I found it only by dumping `hits --json` for the
  largest parts and reading `primaryParts` in packages/logs/src/enginecheck.ts. That took about an hour of the round,
  with two dead ends on Camille's own kit timing first.
- **Cause:** the views and probes sort a matched hit's error by verdict class. A passing class whose counted value is
  the primary reading (fallback, and an assumed match) can carry a consistent bias that no tool classifies. The bias
  probe's `--fights` shows a part's verdict class, but nothing groups the fallback parts by which counterfactual
  rescued them.
- **Suggestion:** give mismatch-causes.ts a `--class mismatch,fallback` option (default `mismatch`, as now). For a
  fallback hit, its cause is the counterfactual that passed it (HitRecord.counterfactuals, the same classes: own,
  teammate, crit, stagger, listing layers), with a line per cause: the counted ÷ logged of the hits it rescued. In the
  bias probe, add a line per operator and kind giving the share of the kind's |counted − logged| that fallback hits
  carry. A kind where most of the bias is fallback hits is a check reading the primary way wrongly (as here), not a
  kit value.
- **Files:** scripts/probes/kits/mismatch-causes.ts, scripts/probes/bias/operator-bias.ts, packages/logs/src/bias.ts
- **Weight:** 2
- **Why it helps:** the bias columns are what the round-63 briefs ranked kits by. A bias that the passing verdicts
  hide reads as a kit error and sends the next agent into the kit first, as it sent me. Cost: one more class in a
  probe that already reads the counterfactuals.

## 2. Waiting on locked jobs from a sub-agent: foreground loops time out, and Monitors pile up

- **What happened:** measure, snapshots:update and premerge each waited on the test lock for tens of minutes. I first
  waited with foreground `until grep -q '^EFSIM-DONE …'` loops. Each one hit the Bash tool's 10 min ceiling, moved to
  the background, and I lost track of which was which. I then started a Monitor per wait, and after a context
  summary started more Monitors on files whose job I had already stopped. The redundant waits cost little CPU but
  many turns and some confusion over which run was live.
- **Cause:** CLAUDE.md says "wait with Monitor" but not that one Monitor per run's output file is enough, and nothing
  lists the waits a session holds. `node scripts/runstate.ts` names the runs in flight, not the waits watching them.
- **Suggestion:** (a) In CLAUDE.md's "Long runs" paragraph, add one sentence: one Monitor per run's output file;
  after a summary, `node scripts/runstate.ts --where` first, and stop the Monitors of finished or stopped runs before
  starting new ones. (b) In `runstate.ts --where`, mark a run whose output file has no EFSIM-DONE line and whose
  process is gone as "stopped" (it prints the tail already), so a wait on it is plainly pointless.
- **Files:** CLAUDE.md, scripts/runstate.ts
- **Why it helps:** every agent of a round waits on the lock several times; a summary mid-wait is common. Cost: a
  sentence and a status word.

## 3. A snapshots:update queued before main moved had to be stopped and run again

- **What happened:** I queued the final `npm run snapshots:update` after my one merge of main. While it waited for
  the lock, the coordinator merged two other branches into main and asked me to merge main again. I stopped the run
  (TaskStop), merged main (conflicts in docs/open-problems.md and the journal), and queued it again with
  `--from-measure scratch/measure/2026-12-08T09-47-44`. The first run's queue time (about 20 min) was lost.
- **Cause:** snapshots:update and premerge know whether the tree's code changed since they were queued, but not
  whether main moved past the branch's merge base meanwhile, which in a round's end phase means another merge is due.
- **Suggestion:** when snapshots.ts and premerge.ts start (after the lock's wait), compare the branch's merge base
  with main's current commit. If main has commits the branch lacks that change code or snapshots, print one line
  ("main moved by n commits since this branch's merge: a merge of main is due before this run counts") and, with
  `--stop-if-main-moved`, end `EFSIM-DONE snapshots killed` before any work.
- **Files:** scripts/snapshots.ts, scripts/premerge.ts
- **Why it helps:** the end phase is where every agent queues its two longest locked runs. A run that will be redone
  stops before it spends the lock. Risk: a false alarm on docs-only commits; the line counts code and snapshot
  commits only.

## 4. The guard's refusal of a commit naming the hold-out verdicts did not say the accepted form

- **What happened:** my snapshots commit named `tests/snapshots/log-verdicts-holdout.json` among other pathspecs in
  `git commit -F scratch/msg.txt -- …`. The bash guard refused it (the command names the hold-out verdict file). The
  accepted form, a `git add` of that file alone and then a quiet commit by the other pathspecs, I found by trying
  forms with `node scripts/bash-guard.ts --check`.
- **Cause:** CLAUDE.md lists `git add` and a quiet commit among the exceptions, but the refusal message names only
  what it refused, not the form that passes.
- **Suggestion:** in scripts/bash-guard.ts, when a refused `git commit` names the verdict snapshot, the message gives
  the two commands that pass: `git add tests/snapshots/log-verdicts-holdout.json`, then `git commit -q -F <msg> --
  <the other paths>` (the file is already staged and committed with them).
- **Files:** scripts/bash-guard.ts
- **Why it helps:** every agent whose round moves a hold-out verdict commits that file once. Cost: one message.

## What worked well

- The bias probe reading measure's kept answers: per-kind, per-fight bias over every development log in seconds,
  after one measure.
- `zmdlogs hits --listed <re>` with its sinces made the cap replacement visible once I knew where to look.
- `npm run snapshots:update -- --from-measure <dir>` skipped the pending logs' step after a complete measure.
- team-ab's identity step: a change to the log check alone came back "all teams unchanged" without the seed runs.

## Outcome (round 64)

- 1 (A bias the totals count hid in hits whose verdict was "fallback", which the mismatch probe never reads): done (0001f1d): agent A: the bias's fallback share per kind, and `mismatch-causes --class fallback`
- 2 (Waiting on locked jobs from a sub-agent: foreground loops time out, and Monitors pile up): done (6b3eea0): agent B: `runstate --where` marks a run gone without an EFSIM-DONE line as STOPPED
- 3 (A snapshots:update queued before main moved had to be stopped and run again): done (2dd7dae): agent B: premerge and snapshots:update say when main moved; `--stop-if-main-moved`; `premerge --preflight`
- 4 (The guard's refusal of a commit naming the hold-out verdicts did not say the accepted form): done (2bbcedd): agent B: the guard's refusal of a commit naming a hold-out path gives the quiet form that passes
