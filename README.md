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
- see who else of your operators would fit a slot of a team, each with a
  rule list searched for them (`efsim slot`);
- see which gear suits each operator, from the logs' loadouts or the
  whole game's gear, with the rule list re-searched for it and played by
  a simulated casual player (`efsim gear-loop`).

Worked examples: [the best team for each damage type](docs/teams/by-damage-type.md),
[what each step of a hand-built rotation is for](docs/explained-rotations.md),
and a page per team, [docs/teams/](docs/teams/), the newest
[Si, Mimino, Rossi, Akekuri](docs/teams/si-mimino-rossi-akekuri.md) with every
owned operator ranked in one slot, and
[Last Rite, Si, Arcane, Liino](docs/teams/lastrite-si-arcane-liino.md).

**Not (yet) for:** searching across whole team compositions, which is
planned but not built (one slot at a time is). There is no web interface. The rankings are not yet verified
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
- **Accuracy:** 133 battle logs from ZMDLogs, 55 of them from game 1.7, are
  replayed against the engine. In the fights nobody debugs against, a
  fight's total is 3.0% off on average (Accuracy below).
- **Team numbers were redone** (2026-12-23) after three rules changed: a
  controlled melee operator's attacks take as long as in the logs, a combo
  trigger during its cooldown is lost, and pressing a combo uses its icon
  up. The last one cost a list written before it up to 9% of its damage, so
  most example lists were searched again. Two operators' ultimates no longer
  overlap since 2026-12-25 (the logs show them one after the other), and all
  six teams under docs/teams/ have new lists for it, one for a casual player
  and most one for fast reactions; what a page still holds from before says so.
- **A faster core** (`packages/lean`, Rust) plays every rule list, the
  search for better lists and gear for them, checked fight by fight against
  the first engine; a search takes a third of the time it took. The first
  engine still replays the logs and plays fixed rotations.
- **Next steps:** [docs/roadmap.md](docs/roadmap.md). What was done and why:
  [docs/journal.md](docs/journal.md).

## Accuracy

Each logged fight is replayed with the logged casts, and every logged hit is
compared with the engine's.

| Logs | Fights | Hits matched | Mean fight-total error | Fights within ±5% |
|---|---|---|---|---|
| Development (debugged against) | 103 | 93.6% | 1.4% | 97 |
| … kit fights | 52 | 96.1% | 1.2% | 50 |
| … stage fights | 45 | 90.7% | 1.5% | 43 |
| … several enemies under one id | 6 | 92.9% | 3.2% | 4 |
| Hold-out (only ever measured) | 30 | 86.8% | 3.0% | 25 |
| … kit fights | 15 | 95.6% | 1.7% | 14 |
| … stage fights | 15 | 81.2% | 4.4% | 11 |

- **Hold-outs** are never debugged against, so their row is the honest
  estimate.
- **Kit fights** are against an ordinary enemy: the rows to read for team
  simulations. In a **stage fight** the stage adds rules or the boss has
  shields or phases, which bring errors of their own.
- **What it tests:** the replay presses each button when the log did. So
  these numbers say how well the simulator knows damage, buffs and statuses,
  not whether it would have allowed the presses.
- **The harder test** is the same presses under the simulator's own rules for
  SP, cooldowns, animations and combo icons. There a fight comes out 21% low
  on average (2026-12-29). About 13 of those points come from the test: it
  follows the log's script, so a combo whose icon lights a second later than
  it did in the game is dropped instead of pressed late, with all that hung on
  it. With every press made on time it is 8% low, of which 2 to 4 points at
  most have no known cause, and combos light almost as often as in the game
  (−3%). A rotation the simulator plays itself presses when the icon lights,
  so it doesn't pay the 13
  ([the causes known so far](docs/open-problems.md#the-unaided-simulation-of-the-logs-round-65-2026-12-08)).
- **Left out** of a fight's total: a hit of the replay's that the log shows
  to have missed.
- One Laevatain build matches the game itself exactly on 10 stat-panel values
  and 25 hits.

More: [docs/accuracy.md](docs/accuracy.md) (every table),
[docs/open-problems.md](docs/open-problems.md) (each known gap and what is
ruled out), [docs/in-game-tests.md](docs/in-game-tests.md) (what no log can
answer).

### By operator

How far off each operator's own damage is in those replays, over the 103
development logs (the hold-outs are never split by operator or by stage, or
they would soon be debugged against too). Most operators are
within 2%. Where one isn't, it is mostly something a log doesn't record
(where people stand, which of several enemies a hit struck) or one boss,
Maned Measure in Tower 22. "Average error" takes a fight 5% too high and one
5% too low as 5%; "Leans" says where the fights mostly err to one side. Under
five fights the number means little, and one bad fight can make the average:
"Middle fight" is the typical one.

<details>
<summary>All operators, the largest error first</summary>

<!-- accuracy:operators -->

| Operator | Fights | Average error | Middle fight | Leans | Where the error comes from |
|---|---|---|---|---|---|
| Mimino | 3 (few) | 10.7% | 10.6% |  | Two of the three fights are against Maned Measure (Tower 22), whose jade orbs take off nine tenths of a hit until the boss is Staggered. The simulator doesn't know the orbs, and the log doesn't say which hits they stopped. Mimino's other hits are right to about 1%. ([more](docs/open-problems.md#mimino-game-172-her-first-logs-batch-6-2026-12-18)) |
| Liino | 31 | 9.0% | 3.1% | 8.7% too high | Beats of the Cosmovoice song and volleys of the Vocalist Stance that didn't reach the enemy. They start from where Liino stands, beside the controlled operator, and positions aren't in the logs. The hits that land are right to 1%. ([more](docs/open-problems.md#liino-her-one-sided-landings-and-her-medicant-layers-round-61-2026-12-08)) |
| Lifeng | 5 | 5.0% | 0.7% |  | One fight against Maned Measure's jade orbs (17% too high, see Mimino). In a Tower 19 fight an ultimate and the hits around it are too low, after an ultimate of Pogranichnik's that the log doesn't show: perhaps what it gave the team. ([more](docs/open-problems.md#tangtangs-and-pogranichniks-one-sided-landings-what-round-41-left-2026-12-04)) |
| Endministrator | 11 | 4.8% | 1.5% |  | One fight against Maned Measure's jade orbs (36% too high, see Mimino). Without it 1.7%. ([more](docs/open-problems.md#mimino-game-172-her-first-logs-batch-6-2026-12-18)) |
| Pogranichnik | 11 | 4.4% | 1.1% |  | Two fights against Maned Measure's jade orbs (see Mimino). In a Tower 19 fight his first ultimate hit nothing, so the log doesn't show it, and the replay lacks its Shieldguards. ([more](docs/open-problems.md#tangtangs-and-pogranichniks-one-sided-landings-what-round-41-left-2026-12-04)) |
| Yvonne | 2 (few) | 3.6% | 3.6% |  | In one of the two fights the replay lands some shots of the ultimate that the log doesn't have. Whether they missed can't be told from the log. ([more](docs/open-problems.md#missed-hits-which-whiffs-the-totals-leave-out-round-49-2026-12-05)) |
| Tangtang | 10 | 3.2% | 1.4% |  | Waterspouts and shots that miss an enemy on the move: positions aren't in the logs. And spouts that a teammate's combo holds longer in the game than in the replay. In one Tower 24 fight the boss's guard. ([more](docs/open-problems.md#tangtangs-and-pogranichniks-one-sided-landings-what-round-41-left-2026-12-04)) |
| Laevatain | 18 | 3.2% | 1.1% |  | Two fights against the slugs of Hard 33, eight enemies the log gives one name, so which slug a hit struck has to be guessed. Without them 1.2%, a different cause in each fight. ([more](docs/open-problems.md#laevatain-and-wulfgard-round-63-the-ink-melt-teams-kits-2026-12-08)) |
| Akekuri | 5 | 3.0% | 0.5% |  | One Heat Burst in one fight that the log doesn't have (not understood yet), and two combo hits among the slugs of Hard 33. The other three fights are within half a percent. ([more](docs/open-problems.md#estella-and-akekuri-round-63-estellas-bias-by-kind-akekuris-one-sided-landings-and-resources-2026-12-08)) |
| Alesh | 5 | 2.7% | 0.6% |  | One hit in one fight: whether the combo hooks a Rare Fin is chance, and the log doesn't say what it hooked. ([more](docs/open-problems.md#missed-hits-which-whiffs-the-totals-leave-out-round-49-2026-12-05)) |
| Perlica | 14 | 1.9% | 0.6% |  | An ultimate that crit where the log doesn't mark it. In one Tower 24 fight Electrification comes out too strong: not understood yet. ([more](docs/open-problems.md#mismatched-kits-avywenna-ardelia-zhuang-fangyi-chen-qianyu-perlica-round-49-2026-12-05)) |
| Camille | 14 | 1.8% | 0.3% |  | Explosions on a slug already dead (Hard 33), and one hit in the same instant as two ultimates, where the log doesn't say which came first. ([more](docs/open-problems.md#gilberta-and-camille-round-63-the-widest-bias-spreads-2026-12-08)) |
| Estella | 6 | 1.6% | 1.1% |  | In two of sixteen combos the Type 50 Yinglung set gave fewer stacks than the simulator counts: not understood yet. ([more](docs/open-problems.md#estella-and-akekuri-round-63-estellas-bias-by-kind-akekuris-one-sided-landings-and-resources-2026-12-08)) |
| Kay | 14 | 1.6% | 0.8% |  | One Nature Burst in one Tower 24 fight that the log doesn't have: not understood yet. The rest is noise. ([more](docs/open-problems.md#replay-only-and-log-only-trigger-landings-series-out-of-order-hits-held-into-combo-slow-downs-round-37-2026-12-03)) |
| Ardelia | 11 | 1.6% | 0.6% |  | In one fight the ATK that Liino's healing gives: whom the song reaches depends on where they stand. In another one combo hit among several enemies, not understood yet. ([more](docs/open-problems.md#mismatched-kits-avywenna-ardelia-zhuang-fangyi-chen-qianyu-perlica-round-49-2026-12-05)) |
| Arcane | 71 | 1.6% | 0.6% |  | Bursts, lasers and explosions that land at another moment than in the fight, because time stops hold them and the log doesn't show every stop. One fight comes out too high and another too low; over all fights they even out. ([more](docs/open-problems.md#arcane-round-61-her-one-sided-landings-by-kind-her-bias-spread-2026-12-08)) |
| Rossi | 16 | 1.6% | 0.5% |  | One Tower 21 fight, where the crit buff of her second combo ends just before the hits of her ultimate: a time stop the log doesn't show held it a little longer. Without it 0.5%. ([more](docs/open-problems.md#the-buff-clock-unlogged-world-holds-keep-buffs-past-their-end-2026-11-22-test-111)) |
| Wulfgard | 10 | 1.5% | 0.4% | 1.4% too high | Combustion ticks and Heat Bursts at another moment than in the fight, held by time stops the log doesn't show. ([more](docs/open-problems.md#laevatain-and-wulfgard-round-63-the-ink-melt-teams-kits-2026-12-08)) |
| Arclight | 3 (few) | 1.4% | 0.2% |  | Noise; nothing known. |
| Si | 48 | 1.4% | 0.6% |  | One combo's last hit in one fight, which lacked Arcane's Arts Susceptibility: why it had ended isn't understood yet. Otherwise noise. ([more](docs/open-problems.md#fight-totals-what-moves-them-2026-11-23)) |
| Ember | 4 (few) | 1.2% | 0.1% |  | One hit of a finisher in one fight, 9% below the log: not understood yet. ([more](docs/open-problems.md#operator-bias-the-signed-error-of-each-operators-matched-landings-round-43-2026-12-04)) |
| Last Rite | 10 | 0.9% | 0.5% |  | Noise; nothing known. |
| Purrchena | 2 (few) | 0.9% | 0.9% |  | Noise; nothing known. |
| Xaihi | 12 | 0.9% | 0.6% |  | Noise; nothing known. |
| Typhoeus | 25 | 0.9% | 0.5% |  | In one fight Xaihi's Amp starts 1.3 s late in the replay, after two arrow bursts that had it; in another, which of two enemies an arrow struck. Otherwise noise. ([more](docs/open-problems.md#operator-bias-the-signed-error-of-each-operators-matched-landings-round-43-2026-12-04)) |
| Mi Fu | 6 | 0.8% | 0.4% |  | Noise; nothing known. |
| Zhuang Fangyi | 7 | 0.8% | 0.7% |  | Noise; nothing known. |
| Catcher | 1 (few) | 0.7% | 0.7% |  | Noise; nothing known. |
| Gilberta | 22 | 0.7% | 0.3% |  | Single hits, a different cause in each fight. ([more](docs/open-problems.md#gilberta-and-camille-round-63-the-widest-bias-spreads-2026-12-08)) |
| Chen Qianyu | 8 | 0.7% | 0.6% |  | One fight against the slugs of Hard 33; without it 0.6%. ([more](docs/open-problems.md#hard-33s-woodcraft-slugs-eight-targets-under-one-id-7b54-6339)) |
| Snowshine | 2 (few) | 0.6% | 0.6% |  | Noise; nothing known. |
| Fluorite | 1 (few) | 0.5% | 0.5% |  | Noise; nothing known. |
| Avywenna | 2 (few) | 0.5% | 0.5% |  | Noise; nothing known. |

In no log yet, so never checked: Antal, Da Pan.

<!-- /accuracy:operators -->

</details>

### By stage

How far off the fight's total is, for the same logs. The average is 1 to 2%
on every kind of stage; the exceptions are Tower 22 and the slugs of Hard 33.
A rule list can't be simulated yet against a boss whose rules the faster core
doesn't know: Towers 19, 24 and 25, Hard 10, 11, 18, 32 and 33, and
Gloomwald's Rage in the boss rush
([what is refused](docs/design/lean-core.md)).

<details>
<summary>The kinds of stage, and the stages with several logs or a larger error</summary>

<!-- accuracy:stages -->

| Stage | Fights | Average error | Middle fight | Leans | Rule lists play there | Where the error comes from |
|---|---|---|---|---|---|---|
| **Boss rushes**, all 7 | 27 | 1.3% | 0.6% |  | 6 of 7 | Mostly the operators in each fight, not the stages. ([more](docs/open-problems.md#stages-that-err-one-way-what-round-38-found-2026-12-03)) |
| Fragment Extension: Craghowler | 2 (few) | 3.3% | 3.3% |  | yes | One fight too high and one too low by their operators' errors; nothing of the stage's is known. ([more](docs/open-problems.md#stages-that-err-one-way-what-round-38-found-2026-12-03)) |
| Crisis Pandemonium: Rhodagn (Rhodagn the Bonekrushing Fist) | 11 | 1.6% | 0.9% |  | yes | Two fights by single hits: Si's combo and Yvonne's shots (see the operators). Nothing of the stage's. ([more](docs/open-problems.md#stages-that-err-one-way-what-round-38-found-2026-12-03)) |
| Crisis Calamity: Si | 9 | 0.3% | 0.3% |  | yes | Noise; nothing known. |
| **Hard stages (Agony)**, all 11 | 20 | 1.6% | 1.0% | 1.3% too high | 7 of 11 | Fights against several enemies of one name. The replay knows the stage rules met so far, some of them with their start taken from the log. ([more](docs/open-problems.md#the-hold-outs-stage-fights-what-round-53-found-2026-12-06)) |
| 33, Critters That Dig: Agony (Woodcraft Slug) | 3 (few) | 4.5% | 6.1% |  | no | Eight slugs under one name in the log, some of them shielded: which slug each hit struck has to be guessed. ([more](docs/open-problems.md#hard-33s-woodcraft-slugs-eight-targets-under-one-id-7b54-6339)) |
| **Towers**, all 9 | 56 | 1.4% | 0.6% |  | 5 of 9 | Tower 22, and one fight of Tower 21; without them 0.8%. ([more](docs/open-problems.md#mimino-game-172-her-first-logs-batch-6-2026-12-18)) |
| 22, Codex File: Measurer-B (Maned Measure) | 2 (few) | 12.3% | 12.3% |  | no | The boss's jade orbs take off nine tenths of the hits they stop until it is Staggered. The simulator doesn't know them, so a simulation there reads too high as well. ([more](docs/open-problems.md#mimino-game-172-her-first-logs-batch-6-2026-12-18)) |
| 19, Construct File: Geist - Brutal (Gloomwald's Rage) | 5 | 1.6% | 0.5% | 1.6% too low | no | One fight 5% too low, in Lifeng's and Pogranichnik's ultimates: one of Pogranichnik's hit nothing, and the log doesn't show it. The others average 0.8%. ([more](docs/open-problems.md#tangtangs-and-pogranichniks-one-sided-landings-what-round-41-left-2026-12-04)) |
| 24, Siege File: Heavy Armor-B (Bonekrusher Siegeknuckles) | 7 | 1.4% | 1.8% |  | no | The boss's guard cuts hits from one side to a fifth, and the log doesn't say from which side a hit came; one fight's bursts come at other moments. ([more](docs/open-problems.md#the-hold-outs-stage-fights-what-round-53-found-2026-12-06)) |
| 21, Dominance File: Howler-B (Craghowler) | 13 | 1.4% | 0.4% |  | yes | One fight, 13% too low: Rossi's crit buff ends just before the hits of her ultimate (see Rossi). Without it 0.4%. Nothing of the stage's. ([more](docs/open-problems.md#the-buff-clock-unlogged-world-holds-keep-buffs-past-their-end-2026-11-22-test-111)) |
| 25, Pierced File: Ballista-B (Bonekrusher Ballista) | 6 | 0.9% | 0.9% |  | no | Noise; nothing known. The replay knows the stage's team buff. |
| 15, Blightshade File: Thunderclap - Brutal (Blitzcrash Blightshade) | 17 | 0.7% | 0.7% |  | yes | Noise; nothing known. |

<!-- /accuracy:stages -->

Every stage: [docs/accuracy.md](docs/accuracy.md), "By stage".

</details>

## Quick start

Node 22 or newer. For rule lists and work on the code also Rust ([rustup](https://rustup.rs)): the core that plays rule
lists (`packages/lean`) is written in it, and the commands that play them build it on first use.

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
npm run efsim -- slot examples/ink-melt.scenario.json examples/ink-melt.rules.json --slot Wulfgard --with Liino --with Akekuri   # who fits his slot? (without --with the whole roster)
npm run efsim -- gear examples/typhoeus-arcane-liino-kay.scenario.json    # gear from logged loadouts
npm run efsim -- gear-loop examples/typhoeus-arcane-liino-kay.scenario.json examples/typhoeus-arcane-liino-kay.rules.json --out scratch/kay.rules.json   # gear and rules in turn, a casual player (minutes)
npm run efsim -- rules examples/typhoeus-arcane-liino-kay-zero.scenario.json --guided --to-stagger --also none --out scratch/kay-stagger.rules.json   # a rotation for a short fight: everything lined up with the first Stagger (minutes)
npm run efsim -- zmdlogs check fixtures/zmdlogs-40d9a3c1da37.json         # a logged fight against the engine
npm run efsim -- --help                                                   # every command and option
```

- **Rule lists:** `rules` plays a rule list ("when cue X is visible, do Y")
  as a simulated player with a reaction delay over a long fight. It reports
  its DPS, the spread over seeds and how hard the list is to learn;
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
  - [packages/lean](packages/lean): the faster core that plays rule lists;
  - [packages/logs](packages/logs): log import and the log check;
  - [packages/cli](packages/cli): the `efsim` command.
- **Design:** [docs/design.md](docs/design.md). Working rules, mostly for
  the AI agents that do much of the work: [CLAUDE.md](CLAUDE.md).
- **Lessons** from building it with AI agents, for other projects:
  [docs/lessons-learned.md](docs/lessons-learned.md).
- **Tech:** TypeScript, and Rust for the core that plays rule lists
  ([docs/design/lean-core.md](docs/design/lean-core.md)).
