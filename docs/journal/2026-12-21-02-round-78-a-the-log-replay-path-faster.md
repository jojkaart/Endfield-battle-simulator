## 2026-12-21: Round 78 A: the log replay path faster

Goal: a faster log replay (`zmdlogs totals`, measure, the suites' replays) with every number the same, base 17fc5628. Proof: `node scripts/identity.ts --base 17fc5628 --full` "same" (0 of 103 development logs, 0 of 30 hold-outs, data the same) at the final commit.

What was done, by profile (`node scripts/profile.ts --no-lock -- zmdlogs totals c77c`):

- resources.ts rebaseCooldowns: the rate buffs compared by identity per operator, not a JSON signature per operator per buff change; the rated list kept per buff list (a WeakMap: state buff lists are never changed in place), an unchanged list returning at once.
- replayrecord.ts sample: one pass for the live buffs, indexed by owner and id for the decided kit ids only; a sample where the buff list and every buff's activity are the same as the last one returns at once; open records reused where their expiry didn't move.
- timing.ts startsBy (agent B's file, its own commit): whether earliestStart's frame is by a limit, without searching past it. replayedSkill, inferredPress and the unlogged step ask it; a refused press's words are made when read.
- Resumable replays: cutTails' reruns (12 of c77c's 20 replays, 32 of d572's 40) start from a snapshot of the run without the cut, taken every 8 cast steps, at the last one before the first step that differs (replayrun.ts resumePoint; the recorder and the landing watch save their state too). A rerun only resumes when the casts differ in cutAt/whiffs alone and the run's inputs, crit mode and holds are the same objects.
- onesided.ts logIndex appended in place (3.5 GB of quadratic allocation on c77c); holds.ts Bellman-Ford by index; holdinputs.ts heldTicks returns before building a buff's key and frames unless it ticks by the frame.

Numbers (bench, base → head): c77c `zmdlogs totals` CPU 60.96 → 19.03 s (×0.31); d572 36.54 → 22.55 s (×0.62); measure's replay seconds over the 103 development logs 581 → 431 s (`zmdlogs list --costs`, both under load). c77c's allocation 15.4 → 9.3 GB.

What is left: of c77c's 16.8 s sampled, replayOnce's casts (castSkill, runTriggers, advanceHeld: the engine's per-frame work, B's and C's files) and GC (about 13%); sample is 1.3 s. The second replayKitBuffs pass (reaction levels) repeats the whole cutTails sequence; sharing it across passes needs the pass's inputs proven equal and was left.

Dead ends: none dropped. The last pair (77eade61, a refused press's lazy words and startsBy for the unlogged step; 1f10f60a, heldTicks' early return) benched ×0.98 CPU on c77c under load, below the round's 3% bar, though the profile put makeCast at 4.17 → 2.95 s: kept, the lead's call.
