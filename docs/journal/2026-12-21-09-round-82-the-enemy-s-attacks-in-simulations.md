## 2026-12-21: Round 82: the enemy's attacks in simulations

**Goal** (the owner): "add enemy attacks so those combos light". A rules
run's enemy attacked no one, so round 80's slot ranking scored Ember,
Catcher, Purrchena and Snowshine with their attack-lit combos dark.

**Done.**
- EnemyData.attacks (packages/data enemyAttacks.ts): an enemy's attack
  skills from its SkillData (each DamageAction's frame from the skill's
  start and its element; Rhodagn ten skills, two of them Heat) and its
  rhythm from the logs. The logs record no enemy action; what attacks set
  off (Ember's listed ATK talent runs, Ember's and Purrchena's combos,
  Snowshine's and Catcher's bashes, Purrchena's blocks, Fluorite's
  Unpredictable) merged within 1 s gives 6.4 attack moments a minute pooled
  over 04d4, 7e19, 99fb and 2fd9 (04d4 6.8, Rhodagn's 7e19 6.6), a lower
  bound; the gap after a skill's last hit is set per enemy to that rate
  (Rhodagn 8.5 s, the Centurion 6.5 s). Charges every 75 s (04d4's Catcher
  combos 74.5 s apart; Rhodagn's interrupted charges one per 84 s, a lower
  bound). Every operator is attacked (04d4's blocks and bashes with Ember
  controlled). scripts/probes/enemy/attack-evidence.ts.
- An EnemyActionSpec `typical` (timeline/enemyattacks.ts): drawn by the
  seed alone, so every list on a seed meets the same attacks; one of each
  kind scheduled at a time (advance.ts schedules the next as one acts).
  rulesFight and the CLI's seedJobs add them unless the scenario times its
  own; engine assumption `enemy-attacks` (`typical`; `none` the old
  engine), simulation-only.
- The attacks are taken, never dodged: the logs agree where they can
  (each of Ember's 8 combos in 04d4 comes 1.8–2.7 s after a hit she took);
  whether a perfect dodge lights them is test 53 (a note added). Being hit
  changes nothing of the player's.
- Snowshine's combo needs her HP below 60%, which a dodging player never
  reaches (the owner): kit assumption `snowshine-combo-hp`, default
  `never` (the old interim trigger is `any-attack`); the snowshine-counter
  example no longer presses it.
- The rule driver's cues `attack` (an attack lands within `within`
  seconds, seen by its wind-up: no earlier than its skill's start, the
  SkillData lead; rank 3, player class `windup`, the Stagger class's fit)
  and `rhythm` (expected by the enemy's rhythm; rank 5, class `timer`),
  in the search's pool where a team kit reads an attack.

**Numbers.** measure --base 434e7538: no log's verdicts moved. team-ab:
all five example teams +0.00% (none reads an attack or charge; Rossi and
Da Pan only have a hit named "charge"). The slot ranking's re-runs (32
seeds from 1001, each list searched with round 80's budget; the reference
70,277 and Akekuri +12.01% as round 80): Ember −12.68 → −10.40%, Purrchena
−15.30 → −13.80%, Catcher −12.14 → −13.77% (her combo on charges adds
0.3%), Snowshine −15.34 → −15.34%, Fluorite −15.83 → −15.80%, Antal −13.85
→ −13.85%; the top five unchanged. Raising Snowshine's or Catcher's shield
on the `attack` cue lands the bash but costs Rossi's SP (−17.22% and
−18.30% with the rule); the searches drop or keep it accordingly.

**Problems.** The guided search, the gear loop and the diagnosis play
their jobs through diagnose.ts seedJobs, not rulesFight: the first Ember
search pressed her combo 0 times. Adding the attacks in playRules instead
broke the run checks (policydiag.ts checkRuleRun replays the job's own
scenario: "its combo trigger hasn't happened"); seedJobs puts them in the
job's scenario, which both read.
