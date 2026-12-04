## 2026-12-04: Round 45 operator bias: the twin mark, 04d4's promotions, the Swordmancer's order, Ember's layers

**Goal:** fix what round 43's operator bias ranks (base 19e74c0; the brief's items in order: the twin mark,
Snowshine, Ember, Purrchena, Avywenna / Lifeng / Chen / the Endministrator, the hold-outs' aggregate).

**Done** (each measured against the commit before it; docs/open-problems.md "Operator bias" has the evidence):

- **The twin mark** (d72417c): bias.ts left out a landing key on several targets, but every part of a landing the
  totals count again carries the landing's own target, so that inference saw none of the real twins and left out
  distinct landings sharing a key instead (9c6e 51.23 s: Arcane's attack4 projectiles on targets 3 and 4, each its
  own logged hit, all within 1%). operatorBias reads TotalPart.twin. Only several-targets `bias operator` keys move:
  that group's mean −0.51 → −0.95%, mean |bias| 1.88 → 1.49%, beyond ±2% 10 → 8; Lifeng −1.47 → −2.63% (f574),
  Ardelia +1.33 → +0.85%, Chen Qianyu −1.23 → −1.00%. No verdict moved.
- **04d4's level-80 operators at promotion 4** (111e13f, buildOverrides): the export has neither promotion nor weapon
  level; the import takes promotion 3 at level 80 (zmdlogs.ts promotionFor, the lower of the two possible, against
  its own comment). `fit-build --levels --no-foods` gives Snowshine, Purrchena and Catcher their best fit at promotion
  4 with a lower weapon level (80, 80, 1): Snowshine 0 → 203 of 213 hits (round 9's open offset, ×0.9624), 04d4
  mismatch 282 → 3. Snowshine +2.30 → +0.35%. Purrchena's −4.0% is 99fb's −7.9% (paired landings in a 0.8%-share
  fight); her 04d4 reads −0.07%.
- **The Swordmancer hit lands as its status's handler runs** (d72fe31, suit_phy01 `now`): its DamageAction is
  inside the abilityEvent 102 handler, which runs before the applying skill's DamageAction under status-hit-order
  `first`; scheduled at the same frame it landed after Chen's Slashing Edge layer. 15 hits assumed → plain (Chen's
  d4fb, de6a, a27b; Ember's 04d4; a swapped proc and skill hit in 0c14 and c7dd), 2 plain → assumed; development 2
  better, 1 worse (25db 0 → 0.1%), hold-outs 2 better, 0 worse.
- **Ember's layers in the totals** (c2606b2, enginecheck.ts engineReadings): a layered kit buff the replay can't judge, listed
  once whatever its layers, is counted at the `layers` reading nearest the logged value where the log gives the
  crit; Ember −2.25 → −1.13% (04d4 damage −1.3 → +0.1%). A simulation gives her layers only from the scenario's
  enemy attacks on her (`enemyActions`); none, none.

**The hold-outs' aggregate:** +1.67% at the base; +1.68% after the Swordmancer change, the rest left it; mean |bias|
2.58%, 21 of 116 beyond ±2% throughout.

**team-ab:** both teams' fights the same as 19e74c0's (no Swordmancer, Ember or the 04d4 operators in them).

**Open:** Avywenna's 9847 runs are Gilberta's Arts Susceptibility at the log's 0.36 against the replay's 0.30
(×1.043 exactly; two Vulnerable stacks at the field's entry the replay hasn't); Lifeng and Chen's means are f574's
(several targets); the Endministrator's c703 bursts a Stagger timing question; 7e19's −4.7% for Ember one finisher
hit the log lists no ferric entry on.
