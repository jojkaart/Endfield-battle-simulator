# Round 55, Laevatain's cut and jumps (2026-12-06)

Task: agent A of accuracy round 55 (base 9f17737). The work had three parts: a tail cut whose cast's own actions run
on (1a77's lost Melting Flame use-up), one rule for what a jump skips, and f00d's Twilight. Branch
`worktree-agent-a69d84f79b01df05c`. Both behaviour changes made the hold-outs worse and were held back; the mechanism
(ReplayCastOptions.whiffFrom, schedule.ts skippedBy) was kept.

## 1. Premerge killed by the 2 h limit while waiting for the lock a second time

- **What happened:** `node scripts/premerge.ts` ran in background mode with the 2 h limit, as CLAUDE.md asks. Its
  default suite passed after 3972 s, a figure that counts that suite's own lock wait. Premerge then queued again for
  the logs suite and waited 25 min ("the test lock's turn came after 25 min"). The Bash tool stopped it
  (`EFSIM-DONE premerge killed`) a few minutes into that suite. The rerun reused the passed suite (`test pass 0 s,
  passed at this tree already`) and took another 35 min, about 1 h of wall time lost. Earlier the same afternoon,
  smoke, identity, team-ab and snapshots:update each waited 27–39 min in the queue before running a few minutes.
- **Cause:** premerge takes the lock once per suite and goes to the back of the queue each time. The Bash
  background limit counts every wait, and "the maximum, 2 h, is always safe" holds only for one wait. Nothing
  warns before the kill, so the agent finds out from the notification.
- **Suggestion:** two changes.
  - A premerge whose first suite passed keeps its place for the next suite: with-lock gives the next ticket the
    same priority, or premerge holds the lock across both suites, as one "tests" ticket.
  - Failing that, premerge checks its elapsed time plus the next suite's estimate before queuing. When that passes
    ~110 min, it ends cleanly with `EFSIM-DONE premerge partial` and the line "rerun: the passed suites are reused",
    rather than being killed mid-suite.
- **Files:** scripts/premerge.ts, scripts/with-lock.ts (the ticket's priority), tests/premerge.test.ts.
- **Why it helps:** an agent's final step stops costing an extra hour on a busy afternoon. The risk is a premerge
  holding the lock longer at a stretch; a premerge is already the main lane's longest job.

## 2. A new PendingHit field forces an edit in the planning tree (another agent's file)

- **What happened:** I added `readonly whiffFrom?: number` to `PendingHit` (packages/engine/src/timeline/state.ts).
  The typecheck then failed in packages/engine/src/planning/search.ts: `SCHEDULED_KEY.hit` is a `KeyRules<…>`,
  `{ readonly [K in keyof T]-?: KeyRule<T[K]> }`, which needs a rule for every field. The planning tree was agent C's
  this round and not on my may-touch list. I committed a one-line entry (`whiffFrom: "a replayed cast's whiff …,
  which no search sets"`) with state.ts and flagged it in the hand-back.
- **Cause:** the search's state-key rules for timeline records live in the planner. Every new field of a timeline
  record (TimelineState, PendingHit, ActiveBuff, …) therefore touches planning/search.ts. Lead-files `--record
  state` covers a TimelineState field (CLAUDE.md names its STATE_KEY rule), but a PendingHit field isn't a
  TimelineState field, so neither the brief nor the tools named search.ts.
- **Suggestion:** two parts.
  - Move `SCHEDULED_KEY` and `BUFF_KEY`, the rules for records defined in timeline/state.ts, next to those records,
    in a timeline/statekey.ts the planner imports. The planner keeps `STATE_KEY`, or that moves too. A record's
    author then edits their own tree.
  - Until then, `node scripts/lead-files.ts --record scheduled[:<field>]` prints search.ts beside state.ts, and a
    brief whose files include state.ts lists planning/search.ts SCHEDULED_KEY as "may touch with a note".
- **Files:** packages/engine/src/planning/search.ts, packages/engine/src/timeline/state.ts (or a new
  timeline/statekey.ts), scripts/lead-files.ts, tests/state-key.test.ts.
- **Why it helps:** a field added by the replay side needs no edit in the planner's files, and parallel briefs stop
  overlapping on one constant. The cost is one move, behaviour-preserving (identity.ts confirms it).

## 3. The two leads only moved 1a77 together, and nothing showed why the first one did nothing

- **What happened:** the brief suggested the whiff "no-enemy case first". I built it (whiffFrom, ReplayedCast.whiffs,
  TAIL_WHIFF `no-enemy`) and measured it: 1a77 didn't move. Finding out why took a second look with `zmdlogs stack
  chr_0016_laevat:melting_flame 1a77 --at-cast normal_skill` (4 → 4) and `zmdlogs decisions 1a77 --kind
  TAILCUT,JUMPDROP`, and there were two reasons:
  - 1a77's cut isn't a no-enemy cut: Si hits at 61.98 s.
  - At the base, the battle skill's 30 → 80 jump was already dropped by JUMPDROP for a Magma Fragment tick, so the
    extra hit that consumes Melting Flame was never on the cast's path.

  That cost one full measure (about 40 min with the lock's queue) and a third variant.
- **Cause:** the `stack --at-cast` row says the count but not which of the kit's paths the cast took. The JUMPDROP
  line sits in another view, keyed by the jump, not by the consumption it removes. The brief's leads were written
  separately, though 1a77's chain needs both.
- **Suggestion:** two parts.
  - `zmdlogs stack <owner:stack> --at-cast <re>` adds per cast the jumps it took and those JUMPDROP dropped,
    `{path: 30→80 dropped (JUMPDROP)}`, from the replay record's decisions, where the stack's consumer
    (StackRequirement `consumeAt: "hit"`) sits on a skipped part.
  - A brief that splits one log's case into two leads names the case's chain once ("1a77 needs both"), from
    open-problems' text.
- **Files:** packages/cli/src/commands/zmdlogs/stack.ts, packages/logs/src/decisionsview.ts (the JUMPDROP lines it
  reads), tests/stack-view.test.ts.
- **Why it helps:** the first measure of a consumption fix shows whether the consumer is even on the path, before
  the lock's queue. The risk is a longer row; the note is only for a consumer on a skipped part.

## 4. TAILCUT doesn't say whether a cut whiffs

- **What happened:** with TAIL_WHIFF on, `zmdlogs decisions --kind TAILCUT` printed the same line for a cut that ends
  its cast (`endsAt`) and one that whiffs (`whiffFrom`). To check which casts whiffed in 9847, 0eef and 9c6e, I
  read `ReplayedCast.whiffs` in a scratch script.
- **Cause:** `ReplayedCast.whiffs` (castassembly.ts) is set by replayrun.ts cutTails, but the decision record behind
  TAILCUT (buffreplay.ts / views.ts) has no field for it, and decisionsview.ts prints none.
- **Suggestion:** the TAILCUT decision carries `whiff: true` from cutTails. decisionsview.ts prints `whiffs from
  <s>` rather than `ends at <s>`, and measure's decision counts split TAILCUT into `TAILCUT` and `TAILCUT:whiff`.
  Under today's TAIL_WHIFF `none` nothing prints differently.
- **Files:** packages/logs/src/replayrun.ts (cutTails), packages/logs/src/buffreplay.ts, packages/logs/src/views.ts,
  packages/logs/src/decisionsview.ts, tests/decisions.test.ts.
- **Why it helps:** the next whiff rule (one read from the log, open-problems "Time gates" item 5) can be judged from
  `decisions --all --kind TAILCUT` alone, with no scratch script. The cost is small; it is a describing field.

## 5. A held-back committed change: tried.ts's help reads as if `--commits` needs an ancestor

- **What happened:** the behaviour was already committed (b6765d4). I held it back in d1f8883, then edited the
  comments naming the tried diffs (ad2b656). `node scripts/tried.ts refresh <diff>` then refused ("hunks that
  don't merge"), since the comment commit touched the diff's own hunk. My workaround cost about 15 minutes and a
  reset of my branch:
  1. Checked out the old files.
  2. Made a temporary commit.
  3. Ran `refresh --commits ad2b656..HEAD`.
  4. Ran `git reset --soft HEAD~1` and checked the files out again.

  `tried.ts new <slug> --commits ad2b656..b6765d4 -- <paths>` would have written the right diff directly, because
  `git diff <a> <b>` needs no ancestry. The help says "a change already in a WIP commit", which reads as if <ref>
  must come after <base>.
- **Cause:** the help describes only the WIP-commit case, not the hold-back case: the change sits in an earlier
  commit, and HEAD has reverted it.
- **Suggestion:** tried.ts's help, under `new … --commits`, adds: "a held-back change: `--commits HEAD..<the commit
  that had it>` (git diff needs no ancestry; Base: HEAD)". `refresh --commits` gets the same note. Optionally,
  `tried.ts holdback <slug> --from <ref> -- <paths>` writes that diff and reverts the paths to HEAD's in one step.
- **Files:** scripts/tried.ts (its header and `new`), tests/tried.test.ts.
- **Why it helps:** holding back a measured change is the normal ending of a lead whose hold-outs get worse, and
  it becomes one command with no history surgery.

## What worked well

- `node scripts/identity.ts --base <ref>`: one line ("0 of 100 development logs differ; hold-outs: 0 of 29")
  proved the held-back tree a move. It also let team-ab skip its 32-seed runs.
- `npm run measure -- --set 'file:CONST=value'` as variants beside the plain tree split my three variants in one run.
  It showed that the hold-outs' loss came from the no-enemy tails alone ("Variant 1 against the plain tree").
- `zmdlogs gating --kit-buff … --all --long` answered the Twilight lead in one run, with brackets per window.
- The bash guard's refusal message named the safe form at once.

## Outcome (round 56)

- 1 (Premerge killed by the 2 h limit while waiting for the lock a second time): done (7126f60): premerge queues once
  for its suites and keeps a budget, ending "partial" rather than killed (agent A).
- 2 (A new PendingHit field forces an edit in the planning tree (another agent's file)): done (6c0d2b9, 11e4a42): the
  search's key rules sit beside their records in timeline/statekey.ts; `lead-files --record scheduled` names a Pending*
  or ActiveBuff field's files (agent B).
- 3 (The two leads only moved 1a77 together, and nothing showed why the first one did nothing): done (e21a68c):
  `stack --at-cast` prints `{path: …}` where the cast's consumer of the stack sits on a skipped part (agent B).
- 4 (TAILCUT doesn't say whether a cut whiffs): done (4f9473f): BuffReplay.tailCuts and the TAILCUT detail carry
  `whiff` (agent B).
- 5 (A held-back committed change: tried.ts's help reads as if `--commits` needs an ancestor): done (9ea83b0): the help
  says `--commits HEAD..<x>` keeps a held-back change with Base HEAD, and an empty diff says why (agent C).
