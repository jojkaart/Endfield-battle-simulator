# Round 49: statuses and stacks, Arcane's one-sided landings (2026-12-05)

Task: round 49's "statuses and stacks" agent: the replay's Vulnerable and Cryo counts against the game's (9847,
4a64, 9555), Arcane's one-sided landings split by kind, and the hold-outs' bias as one aggregate. Branch: the
worktree agent-af06c442e5290f556, base 742795d.

## 1. A trigger the replay never fired says nothing about why

- **What happened:** Arcane's Cluster Strike lasers were log-only in b6aa (47.05 s) and c627 (61.92 s).
  `zmdlogs followups --operator Arcane` printed `LOGONLY laser: … no replay-only landing near` and `replay` a NOLAND
  "none of the replay's unpinned landings of its event lies within 16 frames". Neither said which event could have
  fired the trigger, nor which of its conditions failed. Here the condition was `by: "controlled"`: control came from
  the control spans, whose last evidence was before a Stagger. Finding it took `control`, `casts`, `replay
  --trace-buff` on the array, a jq query on the fixture's poise and a scratch census of finishers: about 40 minutes.
- **Cause:** the trigger tracer (`replay --trace-trigger`) lists firings, not the near misses. The log-only line
  names the trigger but not the hits of its `on` event around the logged time less the trigger's delay.
- **Suggestion:** for a LOGONLY series of a trigger group, `followups` prints the hits of the trigger's `on` event
  (its decorations, by operator) within the log's delay window before the first logged landing. For each it gives
  the condition that refused it: `by` (with who the spans had controlled), `if` (the failing leaf), the cooldown, or
  `maxPerCast`. The engine already evaluates these in runTriggers. A probe hook that records refusals per trigger
  would serve both views.
- **Files:** packages/logs/src/followupsview.ts, packages/engine/src/timeline/actions.ts
  runTriggers (a refusal record in ReplayProbe).
- **Why it helps:** a log-only trigger landing is the commonest one-sided kind for trigger-heavy kits (Arcane's
  lasers: 5.5% of her total). The refusal names the cause class (control, a stack, the cooldown) in one line.

## 2. castassembly.ts was nobody's file, so the fix went back as a held-back diff

- **What happened:** the control inference (castassembly.ts controlSwaps) needed a finisher rule: two lines plus
  plumbing `data`. The brief listed neither castassembly.ts nor buffreplay.ts/query.ts for any agent, nor as "may
  touch with a note". So the change went to docs/tried as held back, measured through `--variant-patch`.
- **Cause:** the brief's file lists come from the leads' earlier commits (`lead-files.ts`). A question-first lead
  (Arcane's one-sided landings) reaches files that no earlier fix of the lead touched.
- **Suggestion:** a question-first brief lists `lead-files.ts --split`'s "no agent holds" files for the replay and
  placement families as "may touch with a note" (CLAUDE.md already says so). The brief template could carry that
  line by default, so it isn't left out.
- **Files:** the lead's brief template (docs/kit-process.md or wherever the round briefs are drafted),
  scripts/lead-files.ts (print the default line ready to paste).
- **Why it helps:** a two-line rule with its measure lands in the round instead of waiting for the lead's merge.

## 3. No view decodes a listed buff's value back into the state it read

- **What happened:** checking the Vulnerable count across every fight meant turning Gilberta's listed field rate
  (0.30 × (1 + 0.1 n), or 0.2·min(n+1, 4) from P2) back into n. The result was compared with the replay's
  `facts.enemy.vulnerable` at her ultimate's landing. That took a new probe (scripts/probes/statuses/vulnerable-reads.ts).
  Its first run reported a false disagreement because the P2 rate 0.54 fits both 3 and 4 stacks.
- **Cause:** the check compares values (`differences`: "other values 0.36 against 0.30") but never inverts a value's
  formula to the input the game read.
- **Suggestion:** a kit buff whose value is a formula of one state input (a stack count) declares it
  (KitBuff.valueReads: `{ stack: "vulnerable" }`). `zmdlogs hits --json` then adds the input's decoded set beside a
  differing value (`decoded: [3, 4]`, the replay's 4).
- **Files:** packages/engine/src/model.ts (KitBuff), packages/logs/src/enginecheck.ts (the differences' record),
  Gilberta's kit.
- **Why it helps:** "the rate is right, the count is wrong" becomes one field, not a probe per buff.

## 4. A two-line variant waited 45 minutes in the lock's queue

- **What happened:** `npm run measure -- --variant-patch scratch/finisher.diff` (the replay changes on a handful
  of logs) waited behind five jobs (premerges, team-ab, other agents' measures) for about 45 minutes. A second,
  reading-only variant queued behind it.
- **Cause:** a variant-patch replays every log its kit reach can't exclude. A castassembly.ts change reaches every
  log, and the lock serializes it behind long suites.
- **Suggestion:** a `--logs-moved-by <view>` gate for variant patches: run the view (here `control --all`, no
  replay) at both codes. Then measure only the logs whose output differs, under the "at most three logs" no-lock
  path when that is three or fewer, and every hold-out as now.
- **Files:** scripts/measure.ts, scripts/measure-jobs/.
- **Why it helps:** most held-back rule diffs move a few logs; their measure would take minutes, not the queue.

## What worked well

- `zmdlogs followups` (once read with `casts` and `control`) made the laser timing pattern plain: 19 of 23 fights
  pair the counts at shifted times, so the class (stops, not the kit) was clear quickly.
- `npm run measure -- --variant-edits` and `tried.ts new --edits` kept the held-back changes measured without
  touching the tree.
- `totals --all --json` gave every one-sided landing with its own-effects verdict: one jq per question.

## Outcome (round 50)

- 1 (A trigger the replay never fired says nothing about why): carried (2026-12-05-backlog-after-round-50.md point 3): the refusal record belongs in ReplayProbe, declared in buffreplay.ts, a third agent's file.
- 2 (castassembly.ts was nobody's file, so the fix went back as a held-back diff): done (4e9c92b): `lead-files --split` ends with the may-touch line every brief pastes (the files no agent holds), and `--command` names a command's modules.
- 3 (No view decodes a listed buff's value back into the state it read): carried (2026-12-05-backlog-after-round-50.md point 4): it needs a KitBuff evaluation, a schema field and a kit edit.
- 4 (A two-line variant waited 45 minutes in the lock's queue): done (877c463, bf7e101): `measure --variant-patch <diff> --logs-moved-by <view>` runs the view at both trees on the development logs before it queues: none moved, it stops; at most three, they run at once outside the lock; else the variant runs on the moved logs and every hold-out.
