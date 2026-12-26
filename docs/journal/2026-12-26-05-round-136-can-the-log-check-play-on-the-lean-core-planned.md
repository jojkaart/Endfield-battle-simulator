## 2026-12-26: Round 136: can the log check play on the lean core, planned

**Goal.** Find out, on paper and with throwaway prototypes, whether the log check can move to the lean core through a
driver outside it, so that the old engine and the second copy of every rule go.

**What was done.** The plan is [docs/design/lean-core-stage5.md](../design/lean-core-stage5.md): what the check needs, with
its weight; which views and probes are used; the design; the proof; the one round that decides; the alternative.

- Each thing the replay forces was switched off on the old engine and measured. Hidden holds weigh most (plain 85.0 →
  74.7%), then the landings' logged frames and the logged Stagger; the absent enemy and tails move the damage, not the hits.
- A copy of the core with six inputs (+190 lines) played the old placement's casts of 98 of the 103 development logs. On
  the 59 where nothing is left out 79.4% of the hits lie within ±1 of the log (73.8% before the review): 89.0% on the old
  check, 57.7% with presses alone.

**The review** (a fresh agent, who built the prototype again) and what became of its findings:

- The way a cast went was missing: right, and the largest loss. Most of it was not that the core judged the way wrongly but
  that a given landing was put on a hit the cast skips; it is now found on the way taken. Telling the core the jumps helps
  five fights more and hurts two.
- Damage that shows later than its hit acts, and the order inside a frame: both taken over. The order is in the log after
  all, not in its rows but in the Stagger bars written with the hits.
- Two rules in the prototype that decided things (waiting for a combo's opener, a busy operator): dropped, nothing lost. So
  was "keeps the hits before", which a given landing makes needless.
- Compare states, not only hits: done in the prototype. It names d4fb's first error at frame 1417 instead of 260 hits
  from frame 2600 on. Five of the 59 fights part nowhere; in the others the first difference is mostly energy, Liino's launch
  buff, Rossi's sword or Typhoeus's Signs. That is the round's work list.
- One round and one decision; the stop rule counts missing hits and landings nobody logged; the stages that delete the old
  engine left the plan; the alternative is said with what `match` and the logs' presses test today: all taken over.
- 71 probes to delete: my count was wrong. All but three are the source of a number in a standing doc, a test or the
  code. Two are deleted.

**Decisions.** One round with both checks side by side, then a decision by numbers written down beforehand (the plan's
section 5, also that round's brief). Several targets, Si beside Tangtang and Tower 24 stay out: 15 fights. Stage factors are
put on outside the core, since damage changes nothing in it.

**Problems.** Which engine is right where the states part isn't known. Where the log orders two hits of a frame it
contradicts the core's own order in c4f3 and 802e: the round counts how often. Deleting the old engine takes more than the
log check: 137 test files, `simulate` and the timeline search play on it. The prototype is kept as
[a diff](../tried/2026-12-26-log-check-on-the-lean-core.diff), to have its numbers again.
