## 2026-12-09: Round 69 agent D: what the unaided simulation's hits miss

**Goal.** Round 69's per-hit lead: which modifiers the unaided simulation's
hits lack against the log check's (docs/open-problems.md "The unaided
simulation of the logs", point 1), fix the ones that are a kit or engine
error, and Mi Fu's, Yvonne's, Rossi's and Akekuri's gaps.

**Done.**
- scripts/probes/unaided/modifier-census.ts: each logged hit's primary
  reading (enginecheck.ts readingBasis) matched one to one to an unaided
  landing of its skill and hit, both valued with expected crits; per key
  (a kit buff by owner:id, a log-only game buff, a status, Stagger, Link)
  the damage it explains, its operator and kind, and whether the
  simulation ever makes it in the fight. One run over the 94 fights
  against one target, under the lock (`--rows`, then `--from` with no
  replay). unaided.ts unaidedRun takes `keepInputs` for it.
- At d099c54: the count is the larger part (6668 logged hits, 120.80 M,
  with no unaided landing; 9516 unaided landings, 33.94 M, with no logged
  hit); the 41191 matched hits are −10.8% (395.55 M against 352.64 M),
  48.80 M of it explained key by key: Stagger +12.20 M, Corrosion level 4
  +4.15 M, Rossi's combo_crit +3.63 M, Arcane's susceptibilities +3.29 M,
  the stage factors the unaided run doesn't apply −5.57 M.
- Yvonne: her enhanced chain after her ultimate (abfd 28.78–37.65 s) was
  read as her own teammate attacks, Si controlled, though her ultimate
  takes control (KitSkill.takesControl) and the chain is the player's
  held repeats 5082 shows controlled. castassembly.ts controlSwaps now
  counts a takesControl cast as control evidence from its start, the
  swap away at the next shown operator's first basic cast after the
  taker's last one; `zmdlogs control` says "taking control". The
  scoreboard didn't move (no log's verdicts); unaided abfd −21.4 →
  −14.0%, f978 (Laevatain's Twilight, the same rule) −34.3 → −3.1%,
  Yvonne −53.3 → −43.6%, Laevatain −22.8 → −20.5%, the 94 fights' mean
  −23.8 → −23.4% (mean |·| 25.6 → 25.2%; `measure --unaided` against
  d099c54).
- Team numbers: team-ab against d099c54, every team's fight the same.

**Decisions.** The rest of the top keys are cascades, not kit errors:
each missing buff follows a dropped or held press (the queue and windows:
agent A's; Arcane's chain: B's; the fire statuses: C's) or a status the
simulation didn't reach. Camille's talent ATK (a log-only buff no kit
models, 0.78 M) is agent C's. Mi Fu's dropped battle skills follow her
combo's (a 3-stack Vulnerable window), the check's hidden holds only +4.7
points of her −51.2%. Akekuri's windows follow the simulation's Stagger,
which comes from fewer presses' poise.

**Dead ends.** The enemy's own Stagger refills the log shows (Rodin's
phase move, 14 fights) as unaided enemy actions `recover`: 10 of the 12
fights it moved got worse (4e5e −10.3 → −27.2%): the simulation already
lacks Stagger, and refillPoise ends a running Stagger
(docs/tried/2026-12-09-unaided-stagger-recover.diff, reverted). A
teammate's chain head as the enhanced basic attack its state maps the
input to (Laevatain swapped out in Twilight): no log moved and no log
decides it (no enhanced attack in the logs is a teammate's once a
takesControl cast counts), two examples moved
(docs/tried/2026-12-09-teammate-enhanced-chain-head.diff, reverted).

**Open.** In-game test 136 (Rossi's sequence 2 behind an older icon);
the unaided run applying the fixture's stage factors (8915 +31%, 8bca
+34%).
