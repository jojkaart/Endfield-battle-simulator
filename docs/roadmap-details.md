# Roadmap details

The leads and open questions behind [roadmap.md](roadmap.md)'s steps, in its
order, then what stands behind them all. Only what is open: done work is in
the [journal](journal.md), an error's evidence in
[open-problems.md](open-problems.md). An item whose question another document
holds is a line and a link here, never a copy. (Cut down on 2026-12-26; the
long text of before: `git show d4b2a98d:docs/roadmap-details.md`.)

## Two engines

Round 138 played every kept log on the lean core beside the old check: not
equal, so both engines stay ([the numbers and what would reopen
it](design/lean-core-stage5.md)). Whatever plays a rule list plays on the
new core; the log check, a single rotation (`efsim simulate`), the timeline
search (stage 4's open part), some probes and tests on the old engine.

- What the core still gets wrong on a log, small things:
  "Where the lean core and the old check part on a log" there.
- What the core refuses, and who meets it:
  [the table "What is refused"](design/lean-core.md).
- Reading for whoever works on the old check: the accuracy list of
  [the backlog after round 84](friction-done/2026-12-22-backlog-after-round-84.md).
  Nearly all of it is about how a log is replayed and placed: one model of a
  fight's lives, hidden holds per stretch, a tail cut whose cast runs on, one
  rule for what a jump skips, the own-stop rule, a whole situation per
  target, chances read from the log.

## Dodges that work, and an enemy that moves

What a failed dodge costs is answered, and what an enemy that moves costs.
Neither is worth a mechanism: [failed-dodge.md](design/failed-dodge.md) and
[moving-enemy.md](design/moving-enemy.md) have the numbers and what would
reopen them. Left:

- A dodge that works gives 7 SP and breaks off a cast; a rules run has
  neither, 6 attacks a minute at most. First the size, as a throwaway: does it
  differ between teams? If not, nothing to build here either.
- The cues `attack` and `rhythm`, once a list wants to wait for an attack.
- Whether a perfect dodge lights Ember's and Purrchena's combos:
  [test 53](in-game-tests.md#test-53).

## Engine and kit leads

What makes one operator or one mechanism wrong in every simulation, the
larger first. The evidence is in [open-problems.md](open-problems.md) under
the words in quotes.

- **Laevatain** ("Time gates" 1; "Laevatain's Twilight runs longer than its
  model"): her combo may free her about 12 frames before its exclusive frame,
  3% of her team's DPS, which only the game can say
  ([test 121](in-game-tests.md#test-121)); Twilight's length scatters ±1.5 s
  around the model, and in f00d ours is at least 1.1 s too long.
- **Resources** ("Resources"): a boss rush's starting SP
  ([test 123](in-game-tests.md#test-123): c3c7, 543f and b657 are short from
  200 and paid from 300), what the Si boss's combo reset resets
  ([test 122](in-game-tests.md#test-122)), Wulfgard's gain up to 18% high (six
  presses, more logs decide).
- **Flights**: Zhuang Fangyi's attack 2 (22 frames by 58 casts, held back:
  the hold-outs get worse); Ardelia's, Mimino's and Xaihi's once more logs
  have them; whether Liino's volley outlives her own ultimate.
- **Rules nobody doubted**: the [ASSUMED] lines no reading names ("Time gates"
  15), those a simulation meets often first.
- **Unaided simulation** ("The unaided simulation of the logs"): 13 of the 21
  points are the test's own (dropped presses), 2 to 4 have no known cause:
  Last Rite's combo hits first, then Arcane's own attacks and lasers. Si's
  two combos it can't press ("Time gates" 16), Typhoeus's aerial combo behind
  an older icon ([test 131](in-game-tests.md#test-131)).
- **Operator bias** ("Operator bias"): the hold-outs' mean of +1.2%;
  dbae's Xaihi (her hitless ultimate's start), 9847's Vulnerable expiry, the
  order of the other burst buffs' triggers (wpn_lance_0017, 0018), a bias that
  leaves out matches valued at another landing; a hold inside a Stagger that
  isn't a combo's ([test 125](in-game-tests.md#test-125)). Measured by
  `node scripts/probes/bias/operator-bias.ts --fights`.
- **Small ones of the old engine**, which go with it at the latest: a buff
  kept for a whole cast (Aspirant, Glorious Memory: `whileCasting.until`)
  isn't held with the cast by a teammate's stop; `exclusiveUntil` frees a
  teammate from the jump, not from the skill's moved start (no kit has it).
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

- Which slots: Mimino's in the owner's Si team, Wulfgard's in Ink Melt (round 151), the
  three beside Estella (round 154) and the three beside Typhoeus (round 153) are ranked for both players. None is left
  that a page recommends. Of the Perlica team's only the eleven who came nearest beside Kay were tried.
- **Two at once** was tried beside Estella and Si alone: Rossi and Last Rite, each better than whoever they replace, are worse
  together (round 156: both want the same SP). Typhoeus's teams and Mimino's are open.
- **Last Rite's best team**: controlled, with Arcane in slot 1 (round 156). The owner's Sundered Prince (2026-12-28) puts it
  8% behind Rossi and Akekuri. Estella does 6% of it, so who belongs in Estella's place is open; the slot tables of the Estella,
  Ink Melt, Si and Typhoeus pages have Last Rite with Khravengger, which flatters the row, most with Last Rite controlled.
- **A search for damage drops a favourite's skills** though keeping them costs nothing: with Rossi and Akekuri every search left out
  Estella's battle skill and combo, and one that had to keep them found a list 1.7% better for a casual player (round 159). `rules --guided`
  can't be told to keep an operator's presses; whoever asks for a team around somebody needs that. Estella's teams with Kay and with the
  Endministrator haven't been through the gear loop.
- **A row over 10% behind gets its search from simple lists only with `--reach 20`** (round 157: worth it at 0.3 s, in
  the owner's Si team, the Kay team and Ink Melt it hid nobody). Not done: Estella's and the Perlica team's.
- **Laevatain controlled, in Mimino's slot**, is about 5% ahead of Mimino for a casual player (round 157), 10% behind Gilberta:
  only if the owner wants to play Laevatain there.
- **A sweep plays one controlled operator and one team order, the scenario's.** For Estella's team that
  hid 7% (casual): Si controlled with the same list. For Last Rite in Akekuri's slot it hid 10%: Last Rite
  controlled, only with a list searched for that, and Arcane, not the newcomer, in slot 1. No other page's sweep
  asked it either; Mimino's page has the table for its own teams. A `--controlled-variant` of the best list takes
  seconds and finds the first kind, not the second.
- **What it can't find by itself**: against the best lists known, Liino in
  Wulfgard's slot (0.3 s) ended 6% short and Gilberta in Mimino's (casual) 8%. So hand it the
  lists there are (`--lists`), as round 151 did. A row that matters and stands within 10% is worth
  a search of its own.
- The sweep of the Endministrator's old slot (docs/teams/si-mimino-rossi-endmin.md) is
  round 80's but for Akekuri, Arcane and Perlica. That page is
  replaced, so only if someone asks.
- "The team without them" is no table of the pages (the owner, 2026-12-25: a
  search per operator is more than it's worth there).

## The gear loop under today's player

### The owner's weapons

The owner's list (2026-12-28) is [examples/owned-weapons.json](../examples/owned-weapons.json): the 6★ ones, one copy each, with
its dupes. Every 4★ and 5★ weapon is the owner's too, at full dupes (the same day).
**One build an operator, the same in every team** (the owner, the same day): the weapon has to be switched by hand with every change
of team, so one that is better in one team alone isn't worth recommending, however clear its gain there; the same goes for gear.
An operator can be in any number of teams (the owner, 2026-12-29): that another team has them is no reason against them, and no page says so.
**Who the owner doesn't play** (the same day): the male operators, which by the game's profiles are Alesh, Antal, Catcher, Da Pan, Lifeng,
Pogranichnik and Wulfgard. No page recommends a team with one of them, and no sweep spends a search on them.
Every owned weapon was tried on every operator of the pages' teams with the lists as they are (24 seeds from 400001, both starts):

- **Arcane: Detonation Unit 9/9/9** for Solemn Phalanx: +6.2% beside Kay and +3.6% beside Perlica for a casual player, +3.9% and
  +2.3% at 0.3 s. Beside Estella it is level (+0.3%). WILL mode stays, with room (Intellect 448, Will 606). At five dupes its debuff
  is 25.2% Arts DMG Taken against the Phalanx's 9.6% + 9.6%, for 15 s instead of 25. **The owner keeps Solemn Phalanx**: Arcane is
  in many teams.
- Nobody else wears the wrong one: Si, Rossi, Akekuri, Typhoeus, Liino, Kay, Laevatain, Estella and Mimino each have the best of what
  there is, and so has Gilberta. Wulfgard's Star of Tomorrow is known (+2.3%).
- **Laevatain, Liino, Typhoeus and Gilberta wear their signatures**, as the owner said of every limited operator.
- **The Endministrator wears Grand Vision without dupes** (the owner, 2026-12-28; until then our files had Prominent Edge). No other
  sword of the owner's is better by more than 0.6% in the four lists there are; Eminent Repute is level.
- **Everyone else of the roster has the best one nobody else of it wears** (round 158, every owned weapon of their type in the lists of round
  157's slot searches, three Kay team slots, Wulfgard's and Mimino's). Four got a better one: Xaihi (Chivalric Virtues, +3%), Fluorite
  (Wedge, +2%), Arclight (Fortmaker, +2%) and Avywenna (Valiant, +1%). Ember, whose
  Thunderberge the owner doesn't have, does as well with any 5★ one. Perlica, Purrchena and Snowshine had their best. Xaihi would
  have 6% with Stanza of Memorials, which is Perlica's. No 4★ one does better than what they wear (2026-12-28).
  **Avywenna's and Perlica's are the wrong ones where the two deal the damage** (round 163, [the Electric team](teams/by-damage-type.md)): there it is JET
  for Avywenna (Valiant 13 to 16% behind in the team's damage; Estella wears the one JET) and Detonation Unit for Perlica (Stanza of Memorials 16
  to 18% behind). Every slot table undersells Avywenna: no simple list calls her lances back, and no cue can read them until her buff is marked
  visible (`KitBuff.visible`; do lances left standing show on the owner's screen?).
  Perlica's is the best only while she supports: as the controlled damage dealer Wild Wanderer is 5 to 12% ahead of it, and Oblivion, Flickers
  in the Mist and Lone Barge, which the owner's list doesn't have, 5 to 43%
  ([journal](journal/2026-12-28-06-weapons-for-perlica-and-chen-qianyu-flickers-in-the-mist-and.md)).
- **Chen Qianyu: Eminent Repute, the owner's choice** (2026-12-28): the owner would keep it for a supporter, and nobody the owner plays makes
  better use of it. Crush and Breach alone trigger it: the Endministrator's, who wears Grand Vision, else Lifeng's, Da Pan's, Pogranichnik's
  and Mi Fu's. On her only its plain stats count (+20% ATK, +43% Physical DMG). In four Physical teams with the Endministrator (round 159's
  simple lists, the team's damage) Sundering Steel, whose bonus her Lifts trigger, is 1 to 3% ahead of it in three and level beside Rossi;
  Rapid Ascent is 1 to 3% behind in all four, with her skills not kept for the Stagger, which it wants. Only Rossi's Lupine Scarlet
  is clearly better, by 4 to 9% on Sundering Steel.
  **A comparison of weapons in teams that don't use the operator says little: look at whether the weapon's skill can trigger at all.**

- **[Last Rite's team](teams/lastrite-si-arcane-liino.md)** (2026-12-28), open: the teams with Rossi,
  Xaihi, Akekuri, Perlica or Ardelia in Liino's slot, level with it so far, have only `slot`'s searches (their lists:
  scripts/probes/planning/found-round-161/lastrite-slot/).

### The loop

`efsim gear-loop` ([gear.md](design/gear.md#the-gear-loop-round-71)) under
`casual` and `logs`, for the player of round 119:

- the stand-ins' gear: Liino, Arcane and Akekuri in Ink Melt were looped
  once each (round 154: nothing worth it);
- **Arcane in INT mode** beside Perlica: +4% for the casual player, −7% for
  the precise one, no list searched for the latter;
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

- **Luck** ([known since round 141](design/rules.md#how-much-of-it-is-luck-round-141)):
  5% between two searched teams for the casual player and 10% at 0.3 s is "can't tell".
  Not tried: `efsim slot`'s close rows searched twice (its margin at 0.3 s is the
  widest).
- **Every list behind a page was searched again in round 151**, with two or three lucks, after the
  rule on combos inside an operator's own skills; the lists found in rounds 133 to 147 are in the
  examples or were beaten. One waits for the owner: the fast Gilberta list,
  scripts/probes/planning/found-round-151/. A list goes with its page's `.forms`.
- Two kinds of change the search doesn't find, and that it doesn't pay to look for:
  [rules.md](design/rules.md#how-much-of-it-is-luck-round-141). For a team worth
  the time, by hand: a movement taken apart, two ultimates' conditions changed together.
- A list judged at more than one reaction: at 0.3 s alone the search finds a
  rhythm ([rules.md](design/rules.md), "It stops early").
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
- More of datafield.cc's rotations [explained step by step](explained-rotations.md) (the owner, 2026-12-30: their purpose, not a
  list to learn by rote): those of the owner's operators whose steps all play here first; then steps that belong together
  left out together (a volley and the combo that refills it), the phases found by the script rather than by hand, and the same
  for our own rule lists.
- The fewest rules that play like the best repeating rotation (the owner, 2026-12-31). For Typhoeus, Perlica, Liino and Arcane with
  datafield.cc's builds [fifteen rules](explained-rotations.md#is-the-corrosion-worth-it) that save arrows and SP for the Stagger
  reach 89,500 of the fixed order's 99,980 DPS. Open: the same for a team of the owner's whose fixed order beats its list (none is
  known: only this team's was searched).
- Random changes to a whole list found 89,500 DPS for datafield.cc's Typhoeus team where guided searches from the same rules ended at 81,200
  (round 169), but no better than they do on the example teams in equal time (round 170): a list written from a plan's purposes is what
  made the difference. Open: a search that begins from such a list for any team. Lists scored on one Stagger bar and one reaction time were
  8 to 10% better there and worse everywhere else, so score over several.
- [A fight with one Stagger](design/rules.md#a-fight-with-one-stagger) (`--to-stagger`, round 171): open are other windows in which a
  boss takes more (a stage's or a skill's own; the search knows the Stagger alone), weapons tuned along with the gear, and the same
  question put to datafield.cc's builds under its conditions.
- The search behind that number for any team: `scripts/probes/datafield/cycle.ts` changes a whole rotation step by step and only asks
  that it [pays for itself](design/search.md), but knows these four operators and the site's fight alone; `efsim search --loop` takes
  any team, but wants an exact repeat from one ultimate's cast to its next. Its `closingScore` also marks down a round that ends with
  more stacks than it began with, which the rule allows.
- Which piece of gear makes Corrosion pay (Arcane's changes the most).
- Kay's thrown weapons picked up by walking over them, as a choice with a cost: worth a third more damage in a rotation of
  [datafield.cc's](datafield-comparison.md#what-each-difference-turned-out-to-be); what it is worth in the owner's own team,
  whose list salvages with her battle skill, isn't measured.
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
owner's focus). Each has its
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
