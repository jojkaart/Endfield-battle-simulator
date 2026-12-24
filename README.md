# Endfield Battle Simulator

A command-line battle simulator for *Arknights: Endfield*. It computes an
operator's stats and per-hit damage from a build, plays a team's rotation on
a frame-accurate timeline, and searches for rotations and gear. Its numbers
are checked hit by hit against real battle logs.

**Useful if you want to:**
- compare builds of one operator (weapons, gear, potentials, skill levels);
- see what a team's rotation deals, hit by hit, and why, and how much of
  the team's damage each operator is responsible for, its buffs, debuffs,
  statuses and Stagger on its teammates' hits and the SP its skills give
  included (`efsim rules --contribution`);
- find a strong rotation, or a simple rule list a player can follow, for a
  fixed team;
- see which gear suits each operator, from the logs' loadouts or the
  whole game's gear, with the rule list re-searched for it and played by
  a simulated casual player (`efsim gear-loop`).

Worked examples, a page per team: [docs/teams/](docs/teams/), the newest
[Si, Mimino, Rossi, Akekuri](docs/teams/si-mimino-rossi-akekuri.md) with every
owned operator ranked in one slot.

**Not (yet) for:** searching across team compositions on its own, which is
planned but not built (a slot's candidates are compared by hand, one search
each). There is no web interface. The rankings are not yet verified
enough to trust blindly (see Accuracy).

## Status (December 2026)

In active development, data for game versions 1.6 and 1.7 (and 1.7.2,
the 2026-12-16 update that added Mimino).

- **Kits:** every playable operator (35, Kay and Mimino included), weapon
  and gear set (Argent Flow, out since the 2026-12-16 update too, not
  yet).
  Each kit is compiled from the game's own skill and buff data and then
  hand-checked.
- **Engine:**
  - Damage and status systems: the full damage formula, Arts reactions and
    bursts, physical statuses, Stagger, buffs and debuffs with their stacking
    rules.
  - Fight resources: SP, ultimate energy, Link, cooldowns, time stops,
    slow-downs and a kit's own hit-stops, enemy attacks and dodges (since
    round 82 a simulated enemy attacks and charges on its own skills'
    timing at the logs' rhythm, so attack-lit combos light), food.
  - Assumptions: mechanics the data and logs don't settle are named
    assumptions you can switch (`efsim assumptions`).
- **Accuracy:** 133 ZMDLogs battle logs replay against the engine, 55 of
  them from game 1.7 (two refreshes in December 2026, being debugged, and
  Mimino's first four). The
  current numbers are in [docs/accuracy.md](docs/accuracy.md) (Accuracy below),
  split into kit fights (the kits' own error) and stage fights (December
  2026: the hold-outs' kit fights 1.7% off on average, their stage fights
  3.3%; the 5.6% before round 53 counted replay-only shots in the last
  0.15 s before a boss leaves, which the log can't place).
- **Team numbers were redone** (2026-12-23) after three rules changed: a
  controlled melee operator's attacks take as long as in the logs, a combo
  trigger during its cooldown is lost, and pressing a combo uses its icon
  up. The last one cost a list written before it up to 9% of its damage, so
  most example lists were searched again; what the pages under docs/teams/
  still hold from before says of which day it is.
- **A faster core** (`packages/lean`, Rust) is replacing the simulation
  engine step by step, checked against it fight by fight. Reports on rule
  lists, the search for better ones and gear for them play on it: ten
  searches ended with the same lists as before, for 0.42 of the CPU time.
- **Next steps:** [docs/roadmap.md](docs/roadmap.md). What was done and why:
  [docs/journal.md](docs/journal.md).

## Accuracy

Each logged fight is replayed with the logged casts, and every logged hit is
compared with the engine's.

| Logs | Fights | Hits matched | Mean fight-total error | Fights within ±5% |
|---|---|---|---|---|
| Development (debugged against) | 103 | 93.6% | 1.4% | 97 |
| … kit fights | 52 | 96.1% | 0.9% | 51 |
| … stage fights | 45 | 90.7% | 1.5% | 42 |
| … several enemies under one id | 6 | 93.0% | 3.8% | 4 |
| Hold-out (only ever measured) | 30 | 86.8% | 2.5% | 26 |
| … kit fights | 15 | 95.3% | 1.7% | 14 |
| … stage fights | 15 | 81.4% | 3.3% | 12 |

- **Hold-outs:** these logs are never debugged, so their row is the honest
  estimate.
- **Missed hits:** the fight totals leave out a replay-only hit the log
  shows as missed (its own Stagger or buff absent at its time), unless it
  may be the replay's own error (a twin, a trigger's hit, an unconfirmed
  press, a miscount, an undecided roll); hits with nothing testable stay
  counted.
- **Kit and stage fights:** each fight's category is decided from its stage
  and enemy alone, before any error is read. A kit fight is against an
  ordinary enemy on a stage that adds nothing beyond the enemy's stats, so
  its error is the operators' kits' and the engine's general rules': the
  rows to read for team simulations. A stage fight (a high-difficulty
  stage, a stage's team buff, status rules, shields, enrage or revival, or
  a boss mechanic no game table holds) may carry the stage's own error.
  Fights against several enemies of one id are their own row (how the log
  is reconstructed). Details: [docs/accuracy.md](docs/accuracy.md), "By
  fight category".
- **Game 1.7:** the 25 logs imported for 1.7 brought new stage mechanics
  and builds to fit; their builds are fitted (three misread or missing skill
  levels, two operators' nodes), and Tower 24's Vulnerability conversions and
  the bosses' phase and guard factors are modelled (2026-12-01); what these
  logs have left is in [docs/open-problems.md](docs/open-problems.md). The
  second 1.7 refresh (2026-12-03, 23 logs) brought a new stage, Tower 25,
  whose team buff (combo damage +50%, and per combo a cooldown layer and
  10 SP) is now modelled for simulations and the log check alike.
- **Kills:** a physical status that kills the enemy hides its skill's own
  hit from the log; the check now places that cast from the status
  (2026-12-03: the hold-outs' mean fight-total error 6.4 → 5.2%, with more
  unlogged cast tails cut).
- **Several targets:** fights against several enemies of one id (slugs, two
  Heavy Rams) are logged once per target a landing reached; every such twin
  now counts as a landing on its own target (2026-12-03: these six fights'
  mean fight-total error 6.1 → 4.9%, their log-only share 7.9 → 1.9%);
  shots that hit nothing between targets now use their arrows, and a
  burst logged on two slugs counts on both (4.9 → 4.1%); a damage-recording
  burst records only the targets its mark is on, and shots into a gap
  where a target was left hit it (2026-12-04: 4.1 → 3.7%, hits matched
  91.3 → 92.8%); a hit's effects on its second target, and what it consumed
  there, are that target's own (2026-12-04: 3.7 → 3.2%, the worst of them,
  a slug fight, −7.8 → −3.0%).
- **Same-instant order:** within one frame, an operator whose hit consumes
  an Arts infliction lands before the others (2026-12-04: one Typhoeus and
  Arcane fight 4.0 → 0.7%, the hold-outs' mean fight-total error 3.6 →
  3.5%); a rule that fits the logs, not a known game order.
- **A series' late remainder:** a projectile series whose last hits are
  logged after a long stretch of stops now stays on the cast it belongs to,
  where the check used to invent a new cast for it (2026-12-04: Tangtang's
  one-sided share 9.1 → 4.2%, development mismatch 3.1 → 2.6%).
- **Stage shields:** a boss whose opening number shield makes every hit
  deal 0 (Gloomwald's Rage, Tower 19, Hard 32) is read from its data for the
  log check, and a damage-recording burst counts the stage's shield factors
  in its record (2026-12-03: Hard 18's fight +6.5 → +1.1%); simulations
  don't model the opening shield yet, and a rule list isn't played against
  such a boss.
- **Operator bias:** each operator's signed error on the hits it matches,
  per fight (the scoreboard's Bias columns), so an operator the engine gets
  high or low every time shows apart from noise; Arcane's burst-made weapon
  debuffs now count on the burst's own hit (2026-12-04: her mean −1.2 →
  −0.4%, every operator-fight's −0.3 → −0.1%, beyond ±2% 68 → 58; one
  several-targets fight went outside ±5%).
- **Combo windows:** Arcane's combo touch takes the element of the reaction
  that opened her window, unless she presses it at the reaction's own instant
  (within 10 frames), when it takes the infliction the reaction consumed
  (2026-12-03: the hold-outs' mean fight-total error 4.0 → 3.6%).
- **In-game checks:** one Laevatain build matches the game exactly on 10
  stat-panel values and 25 hits.
- **Open questions:** questions no log can answer go to the owner as in-game
  tests ([docs/in-game-tests.md](docs/in-game-tests.md)).
- **Known gaps:** listed with what is ruled out in
  [docs/open-problems.md](docs/open-problems.md).

## Quick start

Node 22 or newer. To work on the code also Rust ([rustup](https://rustup.rs)): the new core in `packages/lean` is
written in it, and only its own tests use it so far.

```sh
node scripts/fetch-data.ts    # the game tables the code reads (~60 MB, seconds; git)
npm install
npm run efsim -- find laevatain                                           # IDs by name
npm run efsim -- template chr_0016_laevat --weapon wpn_sword_0006 > my-build.json
npm run efsim -- calc examples/laevatain-forgeborn.json                   # stat panel, damage per hit
npm run efsim -- compare examples/laevatain-forgeborn.json examples/laevatain-umbral-torch.json
npm run efsim -- simulate examples/typhoeus-arcane-liino-kay.scenario.json --verbose   # a rotation, hit by hit
npm run efsim -- search examples/laevatain-solo.scenario.json             # beam search for a rotation
npm run efsim -- rules examples/typhoeus-arcane-liino-kay.scenario.json examples/typhoeus-arcane-liino-kay.rules.json
npm run efsim -- gear examples/typhoeus-arcane-liino-kay.scenario.json    # gear from logged loadouts
npm run efsim -- gear-loop examples/typhoeus-arcane-liino-kay.scenario.json examples/typhoeus-arcane-liino-kay.rules.json --out scratch/kay.rules.json   # gear and rules in turn, a casual player (minutes)
npm run efsim -- zmdlogs check fixtures/zmdlogs-40d9a3c1da37.json         # a logged fight against the engine
npm run efsim -- --help                                                   # every command and option
```

- **Rule lists:** `rules` plays a rule list ("when cue X is visible, do Y")
  as a simulated player with a reaction delay over a long fight. It reports
  sustained DPS, the spread over seeds and how hard the list is to learn;
  `--by-kind` splits the damage by operator and skill kind, and
  `--contribution` credits each operator with its own hits and the share
  of every hit its buffs, debuffs, statuses and Stagger made, then shares
  the battle skills' damage by the team's SP income (each skill's SP to
  its operator, the passive and the controlled operator's attacks to the
  team), with the SP rate and what choosing another controlled operator
  would change.
- **Examples:** [examples/](examples) holds about 75 builds, scenarios and
  rule lists.

## Inputs

- **Builds** ([schemas/build.schema.json](schemas/build.schema.json)):
  - operator: level, promotion, potential, skill levels;
  - weapon: its level and skill levels;
  - up to four gear pieces with each stat line's artificing level;
  - optional food.
- **Scenarios** ([schemas/scenario.schema.json](schemas/scenario.schema.json)):
  a team, an enemy, the fight length and optionally a rotation.
- **Rule lists:** [schemas/rules.schema.json](schemas/rules.schema.json).

## Data and licences

- **Game data:** read from two independent community extractions of the
  game's tables, pinned as git submodules under [data/](data/README.md) and
  cross-checked. No game data is copied into this repository.
- **Battle logs:** come from [ZMDLogs](https://zmdlogs.com). The repository
  keeps no player names or account IDs.
- **Sources:** reference simulators and their licences:
  [reference/README.md](reference/README.md). The source evaluation:
  [docs/data-sources.md](docs/data-sources.md).
- **Licence:** MIT ([LICENSE](LICENSE)).

## Development

```sh
npm run check                 # typecheck, lint, all tests (npm test: the default suite)
node scripts/premerge.ts      # before merging a branch
```

- **Packages:**
  - [packages/engine](packages/engine): the simulator and planners, no
    dependencies;
  - [packages/data](packages/data): tables, the kit compiler, kits;
  - [packages/logs](packages/logs): log import and the log check;
  - [packages/cli](packages/cli): the `efsim` command.
- **Design:** [docs/design.md](docs/design.md). Working rules, mostly for
  the AI agents that do much of the work: [CLAUDE.md](CLAUDE.md).
- **Tech:** TypeScript. A much faster simulation core in Rust is being
  built and checked against it hit by hit
  ([docs/design/lean-core.md](docs/design/lean-core.md)); what plays rule
  lists already uses it.
