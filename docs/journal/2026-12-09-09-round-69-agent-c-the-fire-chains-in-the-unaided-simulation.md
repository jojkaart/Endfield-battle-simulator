## 2026-12-09: Round 69 agent C: the fire chains in the unaided simulation

**Goal.** Why the unaided simulation loses Laevatain's Melting Flame, her
Twilight and Si's and Camille's consumed-fire combo windows (round 65's
point 3), and fix what a log proves.

**Done.**
- Si's (39 of her check-side openers) and Camille's (20 of 20)
  consumed-fire windows are Laevatain's Final Strike absorbs, so the three
  chains are one: her Melting Flame.
- unaidedRun records stacks at each press, watched triggers' firings and
  refusals, and the status events (packages/logs unaided.ts, a probe's
  detail; nothing it computed before moved). The probe
  scripts/probes/kits/unaided-stack.ts compares the stack per press
  against the check's.
- The check has 22 empowered battle skills the simulation lacks, the
  simulation 1 the check lacks; 3 of the 22 are fight-end artifacts.
- Each traced absorb the simulation lacks is upstream timing:
  - a basic chain held by a lock (A's area)
  - a teammate's combo dropped (8056 8.40 s, Wulfgard's cooldown) or burst missing (012a 31.67 s)
  - a plain battle skill dropped with its +1 MF (8555 9.80 s)
  - Twilight played plain (42 enhanced presses)
- No kit trigger or status rule is wrong for Laevatain, Si or Camille.
- Twilight's gating over every log is mixed (3 inside, 8 short, 3 long,
  10 undecided), and the logs press plain battle skills while her sword
  attacks still run: the battle skill's change may have its own clock.
  In-game test 135 asks.

**Dead ends.**
- The change on ChangeSkillAction's own 15 s timer: FORCED casts 3 → 8,
  docs/tried/2026-12-09-laevatain-battle-skill-change-timer.diff.
- A change extended by the combo's re-creation fails 9c0b.
- Twilight less the combo's extensions fails db87.
- A jump shortening pause_ult's cut was a wrong lead: remainingOf adds the jump's `skipped`.

**Result.** No kit or engine change was kept, so the scoreboard and the
unaided error (94 fights −23.8%, mean |·| 25.6%) stay at the base's.
docs/open-problems.md round 65's point 3 carries the round's ruled-out
and still-possible items.
