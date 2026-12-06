## 2026-12-06: Round 55, Typhoeus's team (agent B): a shot's Sign on its other target, Tide Surge before the damage

**Goal** (base 9f17737, beside agent A's Laevatain and agent C's rule driver): the owner's team (Typhoeus, Arcane,
Liino, Kay). Typhoeus's three shut presses left, Arcane's bias spread, then Liino's one-sided share.

**Found and done:**
- **9c6e 53.98 s (52fe4f5).** The replay didn't refuse Arcane's 47.73 s Nature burst: talent_sign_team took it as
  her 5th Sign. `gates --openers` showed only talent_sign_own's `by self` refusal, so it read as refused. The Sign the
  replay lacked was her 49.95 s plain shot's. It landed on T4 (its first target, no Nature) and T3 (one stack). A
  landing's stack gains read only the first target's consumption, but each target's projectile hit makes its own
  consumption check in the data, and buffer_2's 0.2 s adding cooldown keeps it to one Sign a shot.
  landing.ts gainsOnOthers now adds such a gain once per landing. The 5th shot's burst then brings the 8th Sign and
  opens the window. This is a several-targets mechanism only.
- **TriggerRefusal `openCombo` (b69cdd5).** A watched trigger that fired while its openCombo's own condition failed
  is now recorded. `gates --openers` prints it as "fired on …, its openCombo refused".
- **00ae 54.97 s: a placement, left.** The logged press is inside the window. The cast is placed from its first
  arrow, 0.96 s of world time after the event. Her combo events come 0.6–1.8 s of world time before the placed
  start in 6 of 39 casts. Still possible: an input buffer, with the window judged at the press.
- **9c6e 26.13 s: open.** Ruled out:
  - a window paused while the enemy is away (86 unused windows ran out inside away stretches; none was pressed shut
    after the return)
  - the leaving-battle Sign reset (it adds no Sign at 8)
- **Arcane's bias (1928204).** Outside 2495 (Tower 24's stage item) her kinds pool within ±0.5%, except the battle
  skill at −1.37%. That came from nine hits in 00ae, c77c and af7c, each ×1.13–1.17 low. Each hit made the second
  Nature stack, and Tide Surge's Arts DMG (abilityEvent 102) came after its damage. The trigger is now
  `beforeDamage`, as Pulser Labs', Hot Work's and P3's are. Everything else is scatter:
  - Arcane's mismatches: 1d91's Medicant reach, 2495's guard
  - Typhoeus's and Kay's bias spreads: single fights, several targets, the pause fixture
- **Liino's 8bca:** replay-only Cosmovoice beats while Typhoeus was controlled (the reach: follower-reach covers
  simulations) and her pre-fight stance. These are log artefacts, not kit hits the game doesn't make, so nothing
  changed.

**Measured:**
- The gains rule against 9f17737: no verdict or total moved. Shut presses for several targets 6 → 5; development
  stays at 20 of 1202, hold-outs at 10 of 566.
- Tide Surge against b69cdd5:
  - development: plain 87.3 → 87.4%, 6 logs better, 1 worse (94e2 1.8 → 2.1%: the offset undone, since Last Rite's
    matched part moved −0.5 → −0.2%)
  - development kit fights' mean |damage error| 0.8 → 0.7%, stage fights' 1.0 → 0.9%
  - hold-outs: aggregates unchanged (1 better, 1 worse)
  - Last Rite's mean bias −0.37 → −0.28%
- Smoke: only lastrite-si's snapshot moved (Tide Surge on Last Rite). Team numbers: team-ab against 9f17737
  found no team's own fight moved (its example's hits and a 300 s rules seed, full energy and from zero), so the team
  pages' 32-seed numbers stand.

- **Test 127's strict reading (dropped).** I measured Typhoeus's window triggers with openCombo `onCooldown: "shut"`:
  no verdict moved, and shut presses went development 20 → 28, hold-outs 10 → 12 (hers 9 → 18). Nine logged presses
  need the Sign from the cooldown (docs/tried/2026-12-06-typhoeus-combo-shut.diff), so `trigger` stays.
- **Test 126 (FIFO), for the record.** At 9f17737's gates order lines, her team's presses made while an older icon
  was up are: Typhoeus 15, Arcane 39, Kay 12, Liino 19. Under FIFO the game wouldn't have fired those. Not changed
  here: combo-queue is a separate task.

**Problems:** the test lock's queue (three agents' measures). The brief's "refused burst" came from the view's
by-source refusal line; the new refusal reason closes that gap.
