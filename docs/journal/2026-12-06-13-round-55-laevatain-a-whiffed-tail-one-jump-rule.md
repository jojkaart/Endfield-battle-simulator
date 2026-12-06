## 2026-12-06: Round 55, Laevatain: a whiffed tail, one jump rule

Agent A of accuracy round 55 (base 9f17737). Goal: the round-53-laevatain report's points 1 and 3. Point 1 is a tail
cut that lets the cast's own actions run on (1a77's lost Melting Flame use-up). Point 3 is one rule for what a jump
skips. If time was left, f00d's Twilight.

**Built and kept (behaviour-preserving):**
- `PendingHit.whiffFrom` / `ReplayCastOptions.whiffFrom`: from that frame the cast's landings find no target. In
  landing.ts landHit only their `usesUp` applies; the cast plays on, so its jumps, Link and own buffs happen.
- `ReplayedCast.whiffs`, set by replayrun.ts tailCuts under `TAIL_WHIFF` (`none`, `no-enemy`, `cast-bound`).
- schedule.ts `skippedBy(jump, item)`: jumpCast's predicate as one function, which replayCast's kept-jump check also
  reads.
- Tests: tests/timeline.test.ts (a whiffed Laevatain battle skill uses its Melting Flame up; under `endsAt` it
  doesn't) and tests/schedule.test.ts (skippedBy on a launched, a detached and a cast-bound item).

**Measured and held back** (scratch/measure/2026-12-06T14-33-57, against 9f17737):
- JUMPDROP by skippedBy alone: round 53's result again. The development logs are unchanged; the hold-outs' plain
  goes 76.1 → 76.0% (kit fights 88.9 → 88.6%), with one mixed fight.
- With `cast-bound` (a tail whiffs unless a landing the cut would stop had the enemy there): 1a77's Melting Flame goes
  4 → 0 at 60.47 s (plain 305 → 316, damage −0.7 → 0.0%), and the development plain goes 87.3 → 87.4%. But the
  hold-outs' plain goes 76.1 → 75.3% and stage fights 67.4 → 66.2%; mean |bias| goes 2.06 → 2.17%.
- `no-enemy`: the same hold-outs, and no development log moved. So the loss comes from the no-enemy tails playing on.
- The brief said to keep this only if the scoreboard agrees, so both are held back: TAIL_WHIFF is `none`, and JUMPDROP
  goes back to the landing's frame.
- The diffs: docs/tried/2026-12-06-tail-whiff-cast-bound.diff and
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff (round 53's diff, remade on skippedBy).

**Twilight (lead 3):** `zmdlogs gating --kit-buff chr_0016_laevat:twilight --all --long` over 18 logs brackets
24 windows. f00d's (12.80, 13.93] s and 9c0b's (19.30, 19.90] s don't overlap, so no duration fits every bracket and
the kit is unchanged (open-problems, the Twilight section's round-55 paragraph).

**Dead ends:**
- The first whiff (no-enemy only) did nothing for 1a77, for two reasons. Its cut isn't a no-enemy one (Si hits at
  61.98 s). And at the base the 30 → 80 jump is dropped for a Magma Fragment tick, so the extra hit is never on the
  path. The two leads only help 1a77 together.
- Under `cast-bound`, four test files moved: burst-applied (0eef), tail-cuts (9847 Liino's guard), replay-only (the
  kill-gap hover) and buffreplay-typhoeus (9c6e). Each was a tail now playing on, not a 1a77-like case.

**The kept tree:** `node scripts/identity.ts --base 9f17737` says every replay record and the compiled data are the
same as at 9f17737 (0 of 100 development logs, 0 of 29 hold-outs differ). snapshots:update: no log's verdicts moved,
and the scoreboard is unchanged. team-ab: every team's own fight is the same. smoke passed.

**Still possible:** a whiff read from the log rather than from where the enemy was: a listed use-up or buff that the
cast's own unlogged action gives, as 1a77's 82.04 s Scorching Heart restart shows.
