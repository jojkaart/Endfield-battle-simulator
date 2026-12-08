# Typhoeus, Arcane (WILL), Liino, Kay (the owner's team, 2026-12-07)

The team the owner plays now (the roadmap's "the owner tests Typhoeus,
Arcane, Liino and Kay", 2026-11-28; game 1.7). The Perlica team
([typhoeus-arcane-liino-perlica.md](typhoeus-arcane-liino-perlica.md))
with Kay in Perlica's place, under the same conditions: Rhodagn Lv90,
expected crits, with full ultimate energy at the start and from zero.
Examples:
[typhoeus-arcane-liino-kay.scenario.json](../../examples/typhoeus-arcane-liino-kay.scenario.json),
[typhoeus-arcane-liino-kay-zero.scenario.json](../../examples/typhoeus-arcane-liino-kay-zero.scenario.json)
(no timeline rotation: the rule list plays the team),
[typhoeus-arcane-liino-kay.rules.json](../../examples/typhoeus-arcane-liino-kay.rules.json).

## Builds

Level 90, skills 12, weapons at level 90, full artifice, all P0 with
their signature weapons at [9, 9, 4] (the Perlica team's assumptions).
**Kay's build is a placeholder** (the owner, 2026-12-07: use the
placeholder builds for now): her potential and weapon are the owner's
(P0, Sweet Deal 9/9/4, confirmed 2026-12-01), her gear and artifice are
not. Typhoeus's and Liino's builds are the Perlica team's (gear from
`efsim gear`: the logs' loadouts and EndfieldHub's, that page's tables);
Arcane is the owner's build (WILL mode: Intellect 472.44 / Will 473.50,
both accessories' Intellect line at 0).

| Slot | Operator | Weapon | Gear | From |
|---|---|---|---|---|
| 1 | Typhoeus | Umbra of Frigid Eventide | Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter | `efsim gear` (the Perlica team's page) |
| 2 | Arcane | Type 42: Solemn Phalanx | Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2 | the owner's |
| 3 | Liino | Bedazzling Night Debut | LYNX Gauntlets T1, LYNX Slab ×2; Eternal Xiranite Light Armor | `efsim gear` (the Perlica team's page) |
| 4 | Kay | Sweet Deal | Frontiers Armor T1, Frontiers Compressed Slab ×2; Grizzled Edge Gauntlets T1 | a placeholder: `efsim gear --rules` (2026-11-28, +3.55% ± 0.70 over the logs' common Frontiers HVY + Hot Work Power Bank loadout) |

**Kay's gear on the guided list** (round 57 before rule 4 below; `efsim
gear --rules`, the other three kept; 2 passes, 852 runs, 8.5 min): the
placeholder stays within
0.2% of the best loadout tried. Bonekrusha Wristband in place of the
Grizzled Edge Gauntlets is +0.17% ± 0.02 (6 seeds; +0.18% on 6 fresh
ones, +0.16% from zero), too small to change a placeholder for; the
logs' Frontiers HVY loadouts lose 5.0–6.4%, Qingbo 6.6%, Hot Work
10–12%. Her best line is main attribute (+2.95% for +26.9%), then Arts
Intensity (+2.0%); Typhoeus's main attribute is worth +13.1%. On that
list Kay's ultimate sat ready 116 s of 300 (held by the cue of rule 7
below) and lost 40% of her energy at a full bar, so her Ultimate Gain
Efficiency was worth nothing (−0.63% ± 0.72 a line); rule 4 now presses
it on every Stagger, which may change that (not re-run).

**Gear to farm, on the round-61 list** (`efsim gear --rules`, every
operator varied, both starts; 2 passes, 1,442 runs, 10 min on 3 workers;
each change then measured alone on 32 fresh seeds, 1001–1032, both
starts, the objective across starts):

| Change | Gain (objective) | Full energy | From zero |
|---|---|---|---|
| **Typhoeus:** Deep Rampart Gauntlets + Qingbo Bamboo Cutter → a second Deep Rampart Comms + Rift Trekker HVY Gauntlets (Deep Rampart Armor, Comms ×2 + Rift Trekker HVY Gauntlets, a loadout of 6 logs) | **+2.43% ± 0.00** | 96,813 → 99,190 | 97,320 → 99,665 |
| **Kay:** Grizzled Edge Gauntlets T1 → Bonekrusha Wristband | +0.23% ± 0.00 | 96,813 → 97,027 | 97,320 → 97,552 |
| Arcane (the owner's own): one Auxiliary Arm → an Eternal Xiranite Bracing Slab (Will 473 → 616, still WILL mode) | +0.49% ± 0.65 (noise) | +1.10% ± 0.72 | +0.01% ± 0.93 |
| Typhoeus's and Kay's together | **+2.66% ± 0.00** | 96,813 → 99,404 | 97,320 → 99,898 |
| All three | +3.15% ± 0.67 | 96,813 → 100,360 | 97,320 → 99,767 |

The ± 0.00 changes keep every press where it was (a stat change without
a timing change), so their seeds agree to the hundredth; Arcane's moves
her ultimate's timing and with it the fight. **Only gear to farm:**
Typhoeus's second Deep Rampart Comms and the Rift Trekker HVY Gauntlets
(+2.4%, both starts), then Kay's Bonekrusha Wristband (+0.2%: a
placeholder's). Liino keeps hers (the best alternative −0.06% ± 0.95).
The examples keep their gear: Typhoeus's is also the Perlica team's,
whose list hasn't been played with it. Marginal values on the list:
Typhoeus's main attribute +13.2% a line, DMG to Staggered +7.9%, Nature
DMG +7.3%; Arcane's Ultimate Gain Efficiency +3.76% ± 0.88 (her ultimate
energy is a bottleneck; 36% of it is lost at a full bar), then her
Will +2.5%; Liino's and Kay's efficiency lines are worth nothing (their
ultimates wait for their rules' Stagger conditions).

Kay's Picnic Snacks and talent 2's waffles aren't eaten (kit assumption
`kay-pickups` `none`, the owner 2026-12-01: a pickup is a rare detour);
`all`, eating each as it lands, is the upper bound.

**Controlled operator: Typhoeus**, as in the Perlica team: her hover's
aerial shots deal most of the damage (71% at seed 1001 with the list
below).

**Team order** matters only for combo icons that come up on the same
frame: no kit of this team reads team slots, but one press of the shared
combo key fires the oldest icon up, and icons that come up together fire
in team slot order unless the game's combo priority setting (the
scenario's `comboPriority`) orders them (in-game test
[126](../in-game-tests.md#test-126), round 55). Kay's and Arcane's combos
both light up on a Nature infliction, and Liino's on a teammate's
reaction, so their icons often come up together. tests/team-order.test.ts
checks every team order gives the same hits once the priority is kept.

## Combo order and priority (round 57)

Round 55 made the simulation's combo key the game's (`combo-queue`
`queue`): a press of one operator's combo waits while an older icon is
up. This team lost 4.4% (full energy) and 7.9% (from zero) by it, not
because the team is worse but because its list never pressed Liino's
combo: her icon, lit 65 s of 300 (`efsim diagnose`), held every newer
icon behind it until it ran out, and Kay's combo sat lit and unused 79 s.
Under "any combo in any order" (`free`, before round 55) an unpressed
icon cost nothing, so the list had never needed Liino's combo.

**The combo priority setting:** with the old list, putting Kay ahead of
Liino was worth +2.3% (60 s screen; the tie between their icons), but
once the list presses Liino's combo no order of the 24 beats team order
beyond the noise (8 seeds, both starts; the best +0.49% ± 0.30). The
example keeps no `comboPriority`: the game's default, team slot order
(Typhoeus, Arcane, Liino, Kay).

## Rules: what to play (2026-12-07; re-searched 2026-12-08)

A rotation to learn rather than a timeline (docs/design/rules.md
"Rule-based rotations"; `efsim rules`). Typhoeus controlled, no swaps.
Start with **Liino's battle skill** (her stance); then at every moment do
the first of these that applies:

1. When Liino's ultimate is ready, Typhoeus is hovering and the enemy's
   Stagger bar is at least 70% full: Liino's ultimate.
2. When Arcane's ultimate is ready and Typhoeus is hovering: Arcane's
   ultimate (her second part too, when its button lights up).
3. When Typhoeus's ultimate is ready and she's hovering: Typhoeus's
   ultimate.
4. When Kay's ultimate is ready and the enemy is Staggered: Kay's
   ultimate.
5. When Typhoeus's combo lights up and she's hovering: Typhoeus's combo.
6. When Arcane's ultimate gauge is below half: Typhoeus's ultimate (if
   it's ready).
7. When Kay's combo lights up: Kay's combo.
8. When Liino's combo lights up: Liino's combo.
9. When Kay has no weapon in hand: Kay's battle skill (the three Hot
   Edgy Naives are out: the forced Combustion).
10. When the enemy's Stagger bar is below half: Liino's battle skill, but
    only if her button shows it (never End Stance).
11. When Arcane's combo lights up: Arcane's combo.
12. When Typhoeus is on the ground: Typhoeus's battle skill (take
    flight).
13. When Typhoeus is on the ground: Typhoeus's combo (if it's ready).

Otherwise Typhoeus's basic attacks (her aerial shots while she hovers).
Arcane presses only her combo and ultimate. Kay's ultimate goes only on
a Stagger (rule 4). Learnability: 1 opener press, 13 rules (13
presses), cue cost 59, complexity 73 (round 57's list: 14 rules, 15
presses, cue cost 60, complexity 76); the hardest cue is Arcane's gauge
(rank 5), then the "ultimate ready" ones (rank 4). Rule numbers in
"What changed" below are the round-57 list's, whose rule 7 was "When
Typhoeus's combo lights up (she's on the ground): Kay's ultimate, then
Typhoeus's combo".

**Re-searched under the new cue (round 61, 2026-12-08).** `efsim rules
--guided` from the round-57 list under the objective across starts (3
rounds, 1,288 runs, 8 min on 3 workers) kept one edit in round 1 (a
random move that put rule 7 under a Corrosion-only set, where it never
fired, so `--out` left it out): **rule 7 is gone**. Kay's ultimate is
then kept for the Stagger (rule 4), and Typhoeus's ultimate lands on a
Staggered enemy more often (20% → 57% of its damage; `efsim diagnose`,
5 seeds, full energy). A player keeps Kay's ultimate for the Staggers
rather than spending it on Typhoeus's grounded combo. On 32 fresh seeds
(1001–1032) against the round-57 list (under round 59's cue):
**+0.84% ± 0.38** under the objective (full energy 95,327 → 96,813,
+1.56% ± 0.78; from zero 97,185 → 97,320, +0.14% ± 0.08); on 48 other
seeds (2001–2048) **+1.18% ± 0.33** (+2.55% ± 0.69 / −0.17% ± 0.12).
A bare "Typhoeus's combo when lit" in rule 7's place: +0.36% ± 0.38
against the new list (noise; the list keeps the shorter form). Rounds 2
and 3 kept nothing.

**What changed (round 57; the list of 2026-11-28 was the Perlica team's
with Kay's presses, never searched):**

1. **Rule 9, Liino's combo when lit** (by hand, from the diagnosis; it
   plays the same at any place in the list, since her combo runs beside
   her stance): **+15.4% ± 2.0** on the screening seeds 1–8 under the
   objective across starts (+5.8% full energy, +29% from zero; 60 s
   fights), +18.5% on two fresh 300 s seeds. Liino's own combo is small
   (2% of the team's damage after the search), but it gives her 20
   ultimate energy, and it frees the queue behind it.
2. **The guided search** (`efsim rules --guided` under the objective
   across starts, docs/design/rules.md "The objective across starts"; 4
   rounds, 1,800 runs, 34 min) from that list kept one merged edit in
   round 2: **Arcane's battle skill leaves the Stagger rule** (a random
   move; alone +9.39% ± 0.67 on seeds 1–32) and **Liino's ultimate waits
   for the Stagger bar at 70%** (together +11.17% ± 0.80; +9.56% /
   +12.83% by start). Typhoeus's grounded basic attacks fall from 4,377
   to 1,130 DPS and her aerial shots rise from 44,384 to 54,983: the
   100 SP Arcane's battle skill took now goes to Typhoeus's flight and
   Kay's bash (each 100 SP), so Typhoeus spends less time on the ground. On 32 fresh seeds
   (1001–1032) the final list against the Liino-combo list: **+10.76% ±
   0.79** (full energy 84,820 → 92,776, +9.38% ± 1.02; from zero 82,010
   → 92,005, +12.19% ± 1.20). Rounds 3 and 4 kept nothing (`shows` on
   Typhoeus's combo +0.40% ± 0.47; Liino's ultimate at 85% Stagger
   −0.04%; holding Typhoeus's flight for a multiplier −13% to −88%).
3. **Rule 4, Kay's ultimate on a Stagger** (by hand: her ultimate sat
   ready 116 s of 300 on the guided list, waiting for rule 7's cue):
   **+4.39% ± 0.74** on 32 fresh seeds against the guided list (full
   energy 92,776 → 95,216, +2.77% ± 0.91; from zero 92,005 → 97,491,
   +6.14% ± 0.95; +2.90% ± 0.69 on the screening seeds 1–16). Pressed
   whenever ready (seventh or twelfth): +0.47% ± 0.88; while Typhoeus
   hovers (fourth): +0.49% ± 0.56 (seeds 1–16). Her ultimate's bonus is worth most on the Staggered enemy.
4. **Sequences guarded against an older icon: no.** Rule 7 (Kay's
   ultimate, then Typhoeus's combo) can start its first press while an
   older icon holds Typhoeus's combo back; guarding it with "no other
   combo lit" and a bare Typhoeus combo after it loses 1.10% ± 1.47,
   the bare combo alone 4.89% ± 1.07 (seeds 1–8, both starts). Since
   round 59 the cue itself waits: "Typhoeus's combo lights up" holds only
   while hers is the combo the shared key fires next (docs/design/rules.md
   "The combo cue under the queue"): −0.10% ± 0.36 on this list (32 fresh
   seeds, both starts; full energy 95,216 → 95,327, from zero 97,491 →
   97,185), so the list stays as it is. The rules check now passes on it
   (Arcane's array ending into Gloompurge Arcana is no cut), and the team
   is in tests/policy-stepping.test.ts.

| Simulated player, 0.3 s reaction ± 50%, 32 fresh seeds (1001–1032) | Full energy | From zero |
|---|---|---|
| Sustained DPS over 300 s (sd over seeds), the list of 2026-11-28 at 525a2a9 | 72,224 (2,767) | 68,090 (2,762) |
| The same, the round-57 list | 95,216 (3,513) | 97,491 (3,044) |
| The round-57 list under round 59's combo cue | 95,327 | 97,185 |
| The round-61 list (rule 7 gone) | **96,813** (3,589) | **97,320** (3,714) |
| The list of 2026-11-28 under `free` (round 55's base, eea9c69) | 75,524 | 73,932 |

The round-57 list is well above what the old one played even under
`free` (+26.1% / +31.9%): the gain is the list's, not the combo order's.
From zero it now plays a little above full energy: rule 1's Stagger gate
and rule 4 time the ultimates to the Staggers whatever the start bar.

Kay's own share: 17.4% with the old list (seed 1001), 17.9% with the
new.
