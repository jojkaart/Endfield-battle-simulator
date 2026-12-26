# Roadmap details

The leads and open questions behind [roadmap.md](roadmap.md)'s steps, in its
order, then what stands behind them all. Only what is open: done work is in
the [journal](journal.md), an error's evidence in
[open-problems.md](open-problems.md). An item whose question another document
holds is a line and a link here, never a copy. (Cut down on 2026-12-26; the
long text of before: `git show d4b2a98d:docs/roadmap-details.md`.)

## The lean core takes over the log check

Stage 5 of [the migration](design/lean-core.md#the-migration), the last one.
Whatever plays a rule list plays on the new core: the reports, the guided
search, gear, the example checks. The log check, a single rotation
(`efsim simulate`), the timeline search (stage 4's open part), some probes
and tests still play on the old engine. [The plan](design/lean-core-stage5.md)
(round 136): a driver outside the core can do it, with eight inputs told to
the core; on a prototype 79% of the hits are exact against the old check's
89%. Next: one round with both checks side by side, comparing their states,
not only their hits; its section 5 is that round's brief and says by which
numbers it decides.

- What the core refuses until then, and who meets it:
  [the table "What is refused"](design/lean-core.md).
- Reading for its plan: the accuracy list of
  [the backlog after round 84](friction-done/2026-12-22-backlog-after-round-84.md).
  Nearly all of it is about how a log is replayed and placed: one model of a
  fight's lives, hidden holds per stretch, a tail cut whose cast runs on, one
  rule for what a jump skips, the own-stop rule, a whole situation per
  target, chances read from the log. Better built right than mended twice.

## What a failed dodge or a hit costs

Every rules run meets the enemy's typical attacks, all dodged at no cost
(round 82). The owner (2026-12-22): a heavy hit on the controlled operator is
"at worst several seconds of being unable to perform skills".

- **How long** is the enemy's data: what its attacks do to an operator they hit.
- **How often** is the player profile's.
- **The check** is the logs' gaps where nobody casts and the controlled chain
  breaks off.
- A team with Typhoeus or a shield gains from it, so today's comparisons
  leave out part of what they are played for.
- In the same round: `--dodge` for a list (the core refuses it), the cues
  `attack` and `rhythm`, an enemy that moves, a look at a corner bar that
  costs a missed dodge, whether a perfect dodge lights Ember's and
  Purrchena's combos ([test 53](in-game-tests.md#test-53)), and what to mind
  in a search's rollouts ([rules.md](design/rules.md), "A player who
  anticipates, a failed dodge that costs time").

## What is made while a stop runs

What is made on the world's clock while a stop runs should wait out the
stop's rest, one rule in both engines, read on the logs where they can tell
(their listed ends after an ultimate's hits). Buffs, reactions and bursts do
it. These don't ([lean-core.md](design/lean-core.md), "Changes on their
way", with the test the rule should pass):

- an infliction, Vulnerable, a combo's window, a trigger's own hit;
- a Link, in the old engine alone;
- the wait before the attacks of an operator the player lets go of, inside
  the stop of the ultimate that took control;
- Arcane's reset of the combos' slow-downs, which gives such things back
  time they never waited; once they wait, it becomes a step of her cast.

Small ones of the old engine, found by the core's random teams, which go
with it at the latest: `holdNewStatuses` misses a reaction with by chance the
start, end and level of the one it replaces; a buff kept for a whole cast
(Aspirant, Glorious Memory: `whileCasting.until`) isn't held with the cast by
a teammate's stop; `exclusiveUntil` frees a teammate from the jump, not from
the skill's moved start (no kit has it).

## Engine and kit leads

What makes one operator or one mechanism wrong in every simulation, the
larger first. The evidence is in [open-problems.md](open-problems.md) under
the words in quotes.

- **Combo cooldowns that end too late** ("Time gates" 12): the end fits the
  logs best 0.1 s sooner, 0.4 s beside a teammate's stop; 25 shut windows of
  the unaided simulation hang on it. A teammate's combo slow-down moving the
  others' ready frames ("Time gates" 8) may be the same question.
- **Laevatain** ("Time gates" 1; "Laevatain's Twilight runs longer than its
  model"): her combo frees her about 12 frames before its exclusive frame
  ([test 121](in-game-tests.md#test-121)); Twilight's length scatters ±1.5 s
  around the model, and in f00d ours is at least 1.1 s too long.
- **Resources** ("Resources"): a boss rush's starting SP
  ([test 123](in-game-tests.md#test-123): c3c7, 543f and b657 are short from
  200 and paid from 300), what the Si boss's combo reset resets
  ([test 122](in-game-tests.md#test-122)), Wulfgard's gain up to 18% high (six
  presses, more logs decide).
- **`own-slowdown`** ("Rossi's combo Crit DMG window"): her crit buff's logged
  ends fit `holds` since her combo is placed 10 frames sooner; the hold-outs'
  listed buffs say the default. Perhaps the slow-down holds what her second
  sequence makes and not a plain combo's buffs.
- **Flights**: Zhuang Fangyi's attack 2 (22 frames by 58 casts, held back:
  the hold-outs get worse); Ardelia's, Mimino's and Xaihi's once more logs
  have them; whether Liino's volley outlives her own ultimate.
- **Rules nobody doubted**: the [ASSUMED] lines no reading names ("Time gates"
  15), those a simulation meets often first.
- **Unaided simulation** ("The unaided simulation of the logs"): no one cause
  is left; perhaps 3 to 6 of the 21 points are a simulation's own error. Si's
  two combos it can't press ("Time gates" 16), Typhoeus's aerial combo behind
  an older icon ([test 131](in-game-tests.md#test-131)).
- **Operator bias** ("Operator bias"): the hold-outs' mean of +1.2%;
  dbae's Xaihi (her hitless ultimate's start), 9847's Vulnerable expiry, the
  order of the other burst buffs' triggers (wpn_lance_0017, 0018), a bias that
  leaves out matches valued at another landing; a hold inside a Stagger that
  isn't a combo's ([test 125](in-game-tests.md#test-125)). Measured by
  `node scripts/probes/bias/operator-bias.ts --fights`.
- **In the engine, seen by few logs**: `launch` delays the next cast, a
  `beside` cast's too (timing.ts `ownHitsLanded`); the landing phases that
  read only the first of several targets
  ([the table](design/timeline.md#a-landings-phases)).
- **Tests that decide a value**: [71](in-game-tests.md#test-71)
  (Solidification), [111](in-game-tests.md#test-111) (perfect dodges and
  buffs), [98](in-game-tests.md#test-98) (food's DEF).
- **More open readings as kit assumptions** where an in-game test waits
  (architecture review, action 10: tests 101, 102, 108).

## The team pages' slots

`efsim slot` ([rules.md](design/rules.md#who-fits-this-slot-round-125)); its usage
says how long it takes.

- Which slots: Mimino's in the owner's Si team, whose sweep of 26 is older
  than round 97, Wulfgard's in Ink Melt (four rows of the page's table are from
  before round 124's rule), then the slots of the other pages.
- **Laevatain in Mimino's slot**: her row was an artefact: her ultimate takes
  control, and the player neither made her attacks nor swapped back, so no
  basic attack came for the rest of the fight. Since round 97 he does both.
  Without her ultimate she was 11.5% behind Mimino.
- **What it can't find yet**: against the best lists known, Liino in
  Wulfgard's slot (0.3 s) ends 6% short and Gilberta in Mimino's (casual) 8%.
  A row that matters and stands within 10% is worth a search of its own.
- The Endministrator's team (docs/teams/si-mimino-rossi-endmin.md) and its
  sweep still have lists from before round 124's rules. That page is
  replaced, so only if someone asks.
- "The team without them" is no table of the pages (the owner, 2026-12-25: a
  search per operator is more than it's worth there).

## The gear loop under today's player

`efsim gear-loop` ([gear.md](design/gear.md#the-gear-loop-round-71)) under
`casual` and `logs`, for the player of round 119, from round 126's lists:

- the Typhoeus teams first, their gear last measured in November and December;
  Estella's team and Ink Melt never under `casual`;
- **Arcane in INT mode**: beside Perlica better for the casual player, worse
  for the precise one with the team's list, no list searched for it; beside
  Kay not tried;
- the loop with starting lists that wait for the ultimates
  ([gear.md](design/gear.md#ultimates-ready-together-round-104)): the Kay
  team's, stopped unfinished, against the loop without them, and a third
  team; off by default until a loop is shorter;
- a profile file of the owner's own, as they learn the SP gauge and the
  enemy's icons;
- a cheaper worth for the stats that move the timeline (Ultimate Gain
  Efficiency, what flips a mode): ±1 to 2% a line at 4 seeds;
- foods per operator as candidates.

## The searches

- **How much is luck**: point 4 of
  [the backlog](friction/2026-12-26-backlog-after-round-133.md). Until it is
  known, 5% between two teams is "can't tell".
- A list judged at more than one reaction: at 0.3 s alone the search finds a
  rhythm ([rules.md](design/rules.md), "It stops early"; the backlog's
  point 9).
- More plain versions beside the strong lists: 0.4% a point of complexity is
  one "probably" of the owner's; ask about another team's.
- The timeline search (`efsim search`), little used since rule lists do the
  comparing: it loses the better order of two ultimates
  (open-problems.md "The timeline search"); its beams disagree by 4 to 14%;
  cheaper macros, a setup value that doesn't overvalue held pieces, skeletons
  that aren't greedy, a start from the found rotation
  ([search.md](design/search.md#payoffs-and-chains)). It still plays on the
  old engine, so stage 4 has to say whether it moves or goes.
- The contribution report is settled: one step only, and no rule brought its
  credit nearer to what an operator adds
  ([round 131](journal/2026-12-25-14-round-131-is-the-contribution-report-s-credit-the-damage-a.md)).
- Kay's snacks as a choice with a cost: designed
  ([her batch notes](kit-batches/batch-5/chr_0040_sweetpie.md), G1), built when
  [test 115](in-game-tests.md#test-115) gives a trip short enough to pay
  (about 0.9 s at full energy, 4 s from zero).

## New content and game versions

- **Argent Flow** (out since the 2026-12-16 update): the only playable
  operator without a kit; 10 of the 20 exports screened for Mimino had her, so
  there are logs. [kit-process.md](kit-process.md).
- **Mimino**: [tests 137](in-game-tests.md#test-137),
  [138](in-game-tests.md#test-138) and [139](in-game-tests.md#test-139).
- **At each patch**: a new kept version (data/README.md "Adding a version at a
  patch"), `efsim gamedata diff`, a log refresh. **1.6 retires** once its logs
  are replaced (data/README.md "Retiring a version").
- **Logs wanted**: Estella (with a Razorhorn for her Lift, on JET, beside
  Akekuri; towers 21 and 24 have some), Arcane in INT mode, Yvonne, Da Pan or
  Antal, Liino beside a melee controlled operator, Laevatain and Liino
  together.
- **Stages** a simulation could be asked about: the mechanics no reader models
  (`efsim gamedata stages --census`), Tower 22's jade orbs first (open-problems
  "Mimino": the boss's BuffData), the bigents' opening shield in a
  simulation, whether 1.6's Tower 19 opens with 5 shield stacks or 3, bosses'
  phases only the log times (Rhodagn's refill, test 100; the Abyss boss's ×0.1
  until its Stagger in c6d8, the fixture's stageFactors).
- **Fought enemies whose modifiers can't be told** (`efsim gamedata enemy`,
  round 135), for their files aren't fetched: SkillData `<template>_*` of
  eny_0023_aghornb, eny_0027_agscorp, eny_0046_lbshamman, eny_0058_agdisk,
  eny_0068_lbtough2, eny_0075_lbroshan, eny_0081_ruanyi, eny_0102_hstiger2,
  eny_0133_inklion; BuffData `buff_eny_klcommon_mech` (Tower 15's klbear, 17
  logs), `buff_eny_0121_klbud_tdcapeye`, `buff_eny_0125_fdcentur_camera`,
  `buff_eny_0023_aghornb_*`, `buff_eny_0027_agscorp_*`.

## Errors only a log's replay has

Worth a round only where one hides a kit's value or blocks measuring it (the
owner's focus), and most would be built anew with stage 5. Each has its
section in [open-problems.md](open-problems.md), where the ruled-out causes
are; the live ones by their words there:

- **The README's rows without a cause**: Tower 22's orbs (above), 4aa7's
  Pogranichnik (an ultimate that hit nothing), Akekuri's Heat Burst in 1a77.
- **Holds**: "The enemy's clock: a combo holds every clock more than its stop
  list says" (a constant per episode; which casts take it), "The hold at a
  Stagger break" (a press inside a hold), "The buff clock", "Buffs through
  stops", 1a77's whiffed tail ("Laevatain and Wulfgard, round 63").
- **Several targets**: an assignment that searches (e2db 32.60 s, 9c6e
  79.85 s), 9c6e's arrow fractions, the slug shield's tags; "Several targets,
  round 41".
- **One-sided landings**: "The hold-outs' one-sided kinds", "The hold-outs'
  stage fights", "Log-only landings", "Replay-only and log-only trigger
  landings", "The placement cases the one-sided rounds left", "Casts made
  before their cooldown".
- **Reactions and order**: "Arcane's WILL combo touch" (fc63 84.13 s,
  2495's Solidification; test 33), 9a80's 35.05 s burst, "Corrosion's
  growth: 2 frames late?".
- **Clocks and values of one log**: "Logged crits no landing takes" (what is left
  there), "Trigger-made landings off their logged hits by a shared offset",
  "Misprediction statistics", "Smaller, not yet diagnosed".

## Standing

- **The owner's favourites**: Typhoeus, Arcane, Si, Gilberta, Liino, Estella,
  Laevatain, Rossi, Kay. The owner tests Typhoeus, Arcane, Liino and Kay. A
  build nobody states: 6-stars at P0 (Gilberta P2, the only limited one with
  dupes), 4- and 5-stars at P5; no swaps by default.
- **The team pages after a changed rule, kit or build**: `node
  scripts/team-pages.ts --check` names those left behind
  ([rules.md](design/rules.md#the-team-pages-numbers-round-130)).
- **Kit values from the data** ([data.md](design/data.md), "Kits and the game
  data"): launch frames, applications and bonuses the kits still write by hand.
- **From setup, still open**: a `Result` schema; `NOTICE` when MIT code is
  first copied; which mechanics are verified against real data and which only
  against the engine's own reading, as a generated table.

## Later

- Account import from the SKPORT capture ([player-data.md](player-data.md)),
  only once the system finds useful new rotations (the owner, 2026-10-18).
- Searching whole teams under constraints (who must be in, who never, the
  weapons and gear there are).
- A web interface to browse and compare results.
