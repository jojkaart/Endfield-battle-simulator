# Round 39, several targets (a record on its carriers, shots in a kept kill gap, the consumer-first order)

## 1. A mixed log's damage move has no view of the counted parts that carry it

- **What happened:** lead 2 left 9c6e "mixed": plain 311 → 356, mismatch 39 → 19, mean |per-hit error| 3.96 → 2.14%,
  but damage +0.3 → +1.6%. measure printed no "offset undone" line, `zmdlogs totals 9c6e` lists only the one-sided
  rows, and `zmdlogs differences` shows ratios of 1.000. I wrote a scratch script over `engineReport(...).totals.parts`
  ranking the matched parts by counted − logged to find that one landing carries Typhoeus's whole +26.6k: the 94.32 s
  burst on T7 (counted 115,862, logged 89,125, its ×1.3 consumption bonus on a target without Nature), present before
  too and offset by her low hits until the fix. About 20 minutes, and `cli-ab … zmdlogs hits` didn't show it either:
  the hit's class didn't change.
- **Cause:** the totals' parts (TotalPart: counted damage beside its logged hit) reach no view; the verdict views read
  the primary reading, the totals read the check's counted value, and a kill-capped or fallback hit differs between
  them.
- **Suggestion:** `zmdlogs totals <fixture> --parts [--top n]`: the matched parts by |counted − logged|, per operator
  summed, with the hit's target and class; with `--against <ref>` (or under cli-ab) the parts whose counted value
  moved. measure's mixed-log digest could print the top three of them per mixed log.
- **Files:** packages/cli/src/commands/ (the totals view's module), packages/logs/src/enginecheck.ts (TotalPart),
  scripts/measure.ts.
- **Why it helps:** "offset undone" is the usual reading of a mixed several-targets log (rounds 34, 36, 38 and this
  one); the view says which landing the offset was, the open-problems line it becomes.

## 2. A replay-only landing carries no link to the buff instance it consumed

- **What happened:** lead 1 (Si's Inksoul record per marked target) needed, for a replay-only burst (7b54 25.77 s), the
  Artful Intent instance it read. The landing has no inputs (a replay-only burst's LandedHit), and the kit buff had
  already ended at `l.frame − 1` (the burst ends it), so `stateAt` found nothing. I found it through
  enemyBuffCarriers (instances with their expiresAt), picking the operator's latest instance with `records` applied
  before the burst, and told the burst apart by a set of kit-hit keys (`operator|skillId|hitId`) built from the kit.
- **Cause:** a landing records its facts (stacks, consumed count, layers) but not which buff instances its trigger or
  its record came from.
- **Suggestion:** LandedHit (or the TriggerFiring it carries) records the kit buff instance a recording burst ends:
  `fromBuff?: { buff: "owner:id"; appliedAt: number }`. recordedBurstRuns then reads it instead of a nearest-instance
  search.
- **Files:** packages/engine/src/timeline/landing.ts, packages/engine/src/timeline/actions.ts, packages/logs/src/enginecheck.ts
  (recordedBurstRuns).
- **Why it helps:** every per-target reading of a recorded or consumed buff (Si's record, a mark's carriers) needs the
  same link; the search is a guess at a death or a refresh.

## 3. "Missed" means two things in the cast search now, spread over three types

- **What happened:** lead 2's shots in a kept kill gap land (their bursts give stacks the log lists), unlike the
  shots that hit nothing. The search that finds them is missedCasts, so the flag had to grow a `landed` sub-flag on
  ReplayedCast.missed (castassembly.ts), Need.spent (replayrun.ts), MissedCast (replayrun.ts, BuffReplay.missed) and
  a condition in makeCast (`missed && !missed.landed` drops the hits); the tests' names ("shots that hit nothing")
  became half wrong.
- **Cause:** the search is named by one outcome of the shots it adds, not by what it adds (casts the log doesn't show).
- **Suggestion:** rename to unlogged casts: `ReplayedCast.unlogged: { skill, at, hits: "none" | "landed" }`, the
  search `unloggedCasts`, BuffReplay.unlogged; makeCast drops the hits on `hits === "none"`.
- **Files:** packages/logs/src/replayrun.ts, packages/logs/src/castassembly.ts, packages/logs/src/buffreplay.ts, the
  views that print MISSED.
- **Why it helps:** the next reading of an unseen cast (a shot on a shielded slug, a hit at an untargetable phase)
  is one more `hits` value, not a fourth flag.

## 4. The batch-order probe missed the frame lead 3 was about

- **What happened:** `node scripts/probes/order/batch-interactions.ts --ids fc63` lists 11 frames, none at 84.13 s,
  the frame the lead named (Typhoeus's Power Shot consumption against Arcane's ultimate array). The array's
  application is `infliction` of element `enemy` under an `if`; `zmdlogs statuses fc63 --inflictions` showed the
  frame at once. I built the rule from the statuses view and measured it as a variant instead.
- **Cause:** the probe reads the frames where both landings are pinned at one logged ms with kit `applies`, and it
  doesn't take that pair (an unpinned side or the conditional `enemy` element: not traced further).
- **Suggestion:** batch-interactions and flip-batches also take the frames the replay's status record shows two
  operators' changes at (BuffReplay.reactions with the landings that made them, as `statuses --inflictions` prints).
- **Files:** scripts/probes/order/batch-interactions.ts, scripts/probes/order/flip-batches.ts.
- **Why it helps:** the probe is the brief's named tool for this question; a frame it can't see is a lead it can't
  score.

## What worked well

- `measure --variant-edits <edits file>`: the order rule measured over a copy while the tree held lead 2's commits; the
  variant's own effect printed apart from the tree's change.
- `node scripts/cli-ab.ts HEAD -- zmdlogs hits 4bfc`: the one worse log of the first order variant explained in one
  call (Zhuang Fangyi's own two hits reordered through a third operator's), which made the by-operator form.
- The answer cache: re-measuring the base cost nothing every time.

## Outcome (round 40)

- 1 (A mixed log's damage move has no view of the counted parts that carry it): done but measure's digest (7ac347c): agent B's `zmdlogs totals <fixture> --parts` (the matched parts by |counted − logged|, per operator, then the largest; TotalPart carries its target); measure's top three parts per mixed or worse development log carried (2026-12-04-backlog-after-round-40.md point 1).
- 2 (A replay-only landing carries no link to the buff instance it consumed): done (9339d04, 0c5652e): agent B. buffEnded `recordedFrom` and TriggerFiring `fromBuff`; recordedBurstRuns takes the carrier by them.
- 3 ("Missed" means two things in the cast search now, spread over three types): done (717b836, 326adaa, 28ebbf1, 810d153): agent B. UnloggedCast `hits: "none" | "landed"`, names only (the views still print MISSED); the three probes' side held back and applied by the lead after B's merge.
- 4 (The batch-order probe missed the frame lead 3 was about): done (373580e): agent A. batch-interactions.ts and flip-batches.ts count an operator's landings where the replay's status record names it at the frame (Typhoeus's Power Shot consumes through its trigger, no kit `applies`); fc63: 11 → 16 frames, 84.13 s among them; flip-batches 15 frames, 84.13 s "same". The full flip count not rerun.
