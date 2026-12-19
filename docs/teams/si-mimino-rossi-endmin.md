# Si, Mimino, Rossi, the Endministrator (the owner's team, 2026-12-19)

The team the owner tests now (game 1.7). Rhodagn Lv90, expected crits,
with full ultimate energy at the start and from zero, as the other
example teams. Examples:
[si-mimino-rossi-endmin.scenario.json](../../examples/si-mimino-rossi-endmin.scenario.json),
[si-mimino-rossi-endmin-zero.scenario.json](../../examples/si-mimino-rossi-endmin-zero.scenario.json)
(no timeline rotation: the rule list plays the team),
[si-mimino-rossi-endmin.rules.json](../../examples/si-mimino-rossi-endmin.rules.json).

## Builds

The owner's (2026-12-19): level 90, promotion 4, each operator on its
signature weapon at level 90 with maxed essences ([9, 9, 4]; each dupe
one more level on the third skill).

| Slot | Operator | Potential | Skills | Weapon |
|---|---|---|---|---|
| 1 | Si | P0 | 12/12/12/12 | Jade Vessel 9/9/4 |
| 2 | Mimino | P0 | 9/12/12/12 | Star of Tomorrow 9/9/4 |
| 3 | Rossi | P0 | 12/12/12/12 | Lupine Scarlet, one dupe: 9/9/5 |
| 4 | Endministrator | P4 | 12/12/12/12 | Prominent Edge 9/9/4 |

The Endministrator is the female kit (chr_0003_endminf; the owner: the
gender makes no difference to the kit). Mimino's skills are her
simulation levels (the owner: 9, 11, 11, 11 now, going to 9, 12, 12, 12).
**Gear and artifice are placeholders** (the owner: use the placeholder
builds for now): the gear of examples/si-jade-vessel.json,
mimino-p5.json, rossi-p5.json and endministrator-p5.json, full artifice.

**Team order** is the owner's. It matters beyond combo icons that come
up together: Si's ultimate cuts the first slot's combo cooldown (her own
here), and her battle skill inflicts Heat instead of Cryo when the first
slot is a Heat operator.

## How the team works

Si's battle skill Immobilizes and inflicts Cryo, Rossi's Lifts: either
lights Mimino's combo while her Portable Defender sticks (her battle
skill, MOVE 1). The combo sets the Defender off: the Armed DEF-Zone
(team Physical Amp, 10 s; kit assumption `mimino-zone-reach`) and a
Vulnerable stack, which with Si's Cryo on the enemy lights Rossi's
combo. Every teammate's combo hit lights the Endministrator's, whose
Originium Crystals the next Lift, Crush or Vulnerable shatters (her
talent's ATK, half of it to the team at P2). Rossi deals about half the
damage, Si a third (5 seeds, full energy: Rossi 53.3%, Si 37.0%,
Mimino 5.2%, the Endministrator 4.5%).

## Rules: what to play (2026-12-19)

Open with **the Endministrator's ultimate, then Si's battle skill** (from
zero the ultimate isn't ready: it is given up after 6 s; Si's battle
skill alone as the opener is −0.66% ± 0.98, noise). Then at every moment
the first of these that applies:

1. Si's ultimate when ready.
2. Rossi's ultimate when ready.
3. The Endministrator's ultimate when ready.
4. Mimino's ultimate when ready.
5. Mimino's combo when it lights up.
6. Rossi's combo when it lights up (both sequences).
7. Si's combo when it lights up.
8. The Endministrator's combo when it lights up.
9. From 100 SP: Mimino's battle skill, only if her button shows MOVE 1
   (Zone Marking; no Defender stuck).
10. When Si hasn't Artful Intent up: Si's battle skill.
11. From 100 SP: Rossi's battle skill.

Otherwise the controlled operator's basic attacks. Never pressed: Si's
Initial and Final Stroke, Mimino's MOVE 2, the Endministrator's battle
skill. Learnability: 2 opener presses, 11 rules, cue cost 31,
complexity 44.

**How it was found.** A hand list (ultimates when ready, combos when
lit, MOVE 1 from 100 SP, Si's battle skill from 115 SP, Rossi's from
100 SP, the Endministrator's from 200 SP) played 52,055 / 47,184 (full /
zero, Si controlled). Screened by hand (16 seeds, Rossi controlled): Si's
battle skill from 100 SP with Initial Stroke after it +7.53% ± 1.01;
Rossi's battle skill only from 200 SP −8.93% ± 1.09; the Endministrator's
from 100 SP −27.28% ± 1.37 (likely her Crush spending the Vulnerable
stacks Rossi's combo window and battle skill read; not followed); combos before ultimates +0.64% ± 0.69 and
Rossi's ultimate right after Mimino's combo +0.14% ± 0.14 (noise; his
ultimate is Heat, which her Physical Amp doesn't raise). Then `efsim
rules --guided` (both starts, Rossi controlled; 3 rounds kept): Initial
Stroke gone, the opener, Si's battle skill without an SP condition:
+6.10% ± 0.50 on 32 fresh seeds, +7.00% ± 0.69 on 48 seeds from 2001.
Guided searches from that list with Si, Mimino and the Endministrator
controlled kept nothing confirmed (Mimino's: Si's ultimate waiting for a
Lift, +1.39% in the search, −0.17% ± 0.63 on the 48 seeds); one with Si
controlled from the hand list ended on a worse list (Rossi's battle
skill waiting for a 70% Stagger bar: −7.37% ± 1.22 on this one).
`efsim diagnose`: every combo has a rule (no icon held by one no rule
presses); Rossi's combo sits lit and unused 25.6 s of 300.

## The controlled operator: open

The owner hasn't settled which operator to control (2026-12-19). On the
list above, 32 fresh seeds (1001–1032, 300 s, 0.3 s reaction), each
paired against Si:

| Controlled | Full energy: sustained DPS (300 s total) | From zero | Objective (both starts) | Against Si |
|---|---|---|---|---|
| Si (the example) | 67,681 (20.33 M ± 0.26) | 68,486 (20.31 M ± 0.27) | 68,084 ± 643 | |
| Endministrator | 68,582 (20.53 M ± 0.28) | 68,685 (20.26 M ± 0.24) | 68,633 | +0.81% ± 1.15 (noise; +0.41% ± 0.68 on 2001–2048) |
| Rossi | 66,100 (19.84 M ± 0.13) | 66,512 (19.65 M ± 0.16) | 66,306 | −2.61% ± 1.02 |
| Mimino | 63,353 (19.01 M ± 0.17) | 58,801 (17.33 M ± 0.20) | 61,077 | −10.29% ± 1.31 |

The 300 s total counts the opener (from zero the opener's given-up 6 s),
sustained DPS only what follows it. Si and the Endministrator tie; the
example keeps Si, the operator the owner named first. With the draft
list before the search Rossi had been ahead (+14.3% ± 1.0 over Si, seeds
1001–1032): the searched list, which presses Si's battle skill whenever
her Artful Intent is down, turned that around (why it helps Si
controlled most was not followed).

**Mimino controlled: her basic attack level** (the owner's question; 32
seeds, both starts, paired against level 9; every press stays where it
was, a damage-only change, so the list holds at every level):

| Basic attack | Full energy | From zero | Objective | Against 9 |
|---|---|---|---|---|
| 9 | 63,353 | 58,801 | 61,077 | |
| 10 | 63,630 | 59,083 | 61,356 | +0.46% ± 0.00 |
| 11 | 64,000 | 59,459 | 61,730 | +1.07% ± 0.00 |
| 12 | 64,404 | 59,870 | 62,137 | +1.74% ± 0.00 |

Her basic attacks (the chain, finisher and dive) deal 6.21% of the
team's 300 s total at level 9 (full energy; 6.85% from zero) and 7.59%
at 12 (8.36%): ×1.24 on her basic attacks. With Si controlled they are
1.5% (her own attacks as a teammate).

## Caveats

- **The logs' fit per operator** (docs/accuracy.md By operator, the
  bias probe `node scripts/probes/bias/operator-bias.ts --fights`, both
  at 3b37116e): Si 48 fights, bias +0.33% (median +0.06%, 6 beyond ±2%);
  Rossi 16, −0.27% (2 beyond); the Endministrator (chr_0003_endminf) 7,
  −0.01% (1 beyond; her combo kind +2.71% mean, one fallback hit), the
  virtual one (chr_0002_endminm) 4, −1.02%; Mimino 3, −0.33% (none
  beyond). On the hits it matches each kit fits within ±1%.
- **The unaided simulation** (`zmdlogs unaided --all --kept-from
  3b37116e`: the logs' presses played by the engine, every log's mean
  −25.2%): Rossi −29.0% (his combo −30.6%: sequence 2 dropped behind a
  dropped or queue-held sequence 1, open-problems "The unaided
  simulation of the logs"), Si −22.7% (her combo −32.2%), the
  Endministrator −22.5%, Mimino −4.7% (3 fights). The team's absolute
  numbers are likely low by about as much as the other teams' (the
  timing and Stagger of a simulated fight, not the kits' values); Rossi a
  little more than the mean.
- **Mimino**: three development logs (one account plays two). Her open
  readings, on this list: `mimino-zone-reach` `none` (nobody in her
  DEF-Zones, the lower bound) −2.20% ± 0.02 (48 seeds, both starts); the
  default `team` fits a melee controlled operator (Si, Rossi, the
  Endministrator: the zones sit on the enemy), less so Mimino controlled
  (a ranged operator may shoot from outside the 8 m Armed zone; in-game
  test [139](../in-game-tests.md#test-139)). Tests
  [137](../in-game-tests.md#test-137) (a combo pressed after MOVE 2) and
  [138](../in-game-tests.md#test-138) (one or two Vulnerable stacks) read
  no kit reading: the list never presses MOVE 2, so 137 doesn't reach
  it; 138's second stack would add to a Vulnerable count already on
  99% of Rossi's damage. `si-haste-every-end` moves nothing (the list
  never presses Initial Stroke).
- **Gear** is a placeholder for all four. `efsim diagnose`'s best lines:
  Rossi's main attribute +11.3% a line, DMG to Staggered +8.0%, Crit
  Rate +5.8%; Si's main attribute +4.6%; Rossi's Ultimate Gain
  Efficiency −4.5% ± 1.5 (it moves his ultimates to worse moments for
  this list).
