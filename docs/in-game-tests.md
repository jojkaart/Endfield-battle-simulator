# In-game tests

Which of these the logs could decide instead: [in-game-tests-log-triage.md](in-game-tests-log-triage.md) (2026-11-13).

Tests the owner could run while playing, to settle questions only the game
can answer. Each should be simple and take a few minutes. Claude keeps this
list current and mentions new **ready** tests to the owner; results go in
the "Results" section with the date and game version, then into fixtures or
[data-sources.md](data-sources.md).

Status: **ready** (worth doing now, once investigated: below), **later** (waits on the engine or on
choosing a setup), **done**, **not testable by hand** (kept so the question
and the engine's interim stay recorded; don't ask the owner for it).
Link a test by its own anchor, `#test-N` (a new test's heading:
`### <a id="test-N"></a>N. …`), never its heading's slug, which moves with
its status (`node scripts/check-links.ts --fix` rewrites one).

**What a test may ask for** (the owner's feedback, 2026-10-19). Every test
must be something a person can do by hand while playing:

- **Observable by eye only:** whether something happens (a damage number
  appears, an infliction or status icon shows, a skill becomes castable, a
  bar visibly jumps), the damage numbers shown on screen, buff and stack
  counters the game displays, and time differences of a couple of seconds
  or more, measured with a stopwatch or by counting seconds in an ordinary
  phone video. Never frame counts or sub-second timings, never exact SP
  (the game shows only an SP bar, no number), never exact energy or other
  values the game doesn't display.
- **There is no training dummy** (the owner, 2026-12-22: "the game doesn't
  really provide a training dummy. The best option is an enemy with a lot
  HP and whose attacks are easy to dodge, but that still rules out a lot of
  controlled tests. Especially tests that require precise timing like this
  one"). So a test's enemy moves and attacks, and the player dodges in
  between: nothing may hang on a press inside a second or two, on a target
  standing still, or on a run of hits nobody interrupts. Where a test below
  says "dummy", read "a tough enemy with easy attacks"; a test that needs
  more than that is **not testable by hand**. Best is a question ordinary
  play answers in passing ("did an icon come up without …?").
- **Prefer a relative comparison:** do A, then do B, and compare, so a
  baseline cancels reaction time and other errors.
- **Predict each outcome in observable terms** under each hypothesis
  (e.g. "Twilight lasts about 17.6 s vs 22.7 s"), worked out with the
  engine where it can.
- **If it can't be made observable,** say so, keep the engine's interim,
  note how small the impact is, and mark the test **not testable by hand**
  instead of asking for it.
- **Logs first** (the owner, 2026-11-18): never ask the owner for what
  the logs can decide. Timings, durations, paces, damage values and
  anything else ZMDLogs records (per-hit damage and times, cast events,
  listed buffs and their values, Stagger bars) are the logs' job; a test
  goes to the owner only when no log records it (SP, energy, cooldowns,
  icons the log doesn't list, inputs, positions, what the screen shows),
  after the logs were tried ([in-game-tests-log-triage.md](in-game-tests-log-triage.md)).
  Deciding from the logs: [design/data.md](design/data.md) "Common
  misreadings" first, then "Questions and the command that answers them";
  every count cites its selection (the `rerun:` line of `efsim zmdlogs
  census`) and what it rests on (listing only, damage checked, engine
  compared).
- **Investigated first, by a sub-agent** (the owner, 2026-12-22): before a
  question is brought to the owner, one agent has tried to determine the
  answer from the data we have, indirect evidence too (what would differ in
  the presses, their order or the damage under each answer; what separates
  the cases that disagree), and has replayed the logs under each option and
  read the distribution of the errors: its shape can name the cause where
  no option fits exactly. The test's section says so in a line:
  `**Investigated:** round N (journal file): what was tried, why it can't
  decide, what observation would.` A test without that line isn't brought
  up, whatever its status; the older ones get theirs on demand, when the
  answer matters to the work at hand.
- **Honest priorities:** say what a test needs. The owner doesn't use
  Catcher, Ember, Snowshine or Purrchena, so tests that need them are low
  priority; tests that affect every operator come first.

## Oddities to think about with the owner

What the logs show that neither the engine's rules nor the game's data
and texts explain (the owner, 2026-12-22, asked to think along). Not
tests: each says what is seen, what is ruled out, and asks what it could
be. An idea becomes a hypothesis, replayed against the logs; its outcome
goes under the entry, and a solved one moves to "Results".

1. **The same basic attack twice in a row** (asked 2026-12-22;
   [test 133](#test-133)). 110 times in the logs the chain repeats a step
   instead of going on: Typhoeus's attack 4 three times in 2.7 s (00ae,
   79 s), the first two cut before their volleys. The log records no dash.
   **The owner (2026-12-22):** a dash or dodge, the most plausible: it
   happens at once inside a basic attack, and the chain goes on after it;
   Typhoeus's aerial basics are another repeat. **Checked the same day**
   (every development log's placed basics): a log sees a basic only by its
   hits, so every first attack of a pair hit something. Typhoeus's aerial
   shot repeats by design (275 pairs, not among the 110). In the
   grounded chains an attack cut before its usual hits goes on to the next
   step 213 times, back to attack 1 44 times and to the same step 23
   times, only for Typhoeus's, Si's and Laevatain's attack 4 and Zhuang
   Fangyi's attack 2. Typhoeus's attack 4 shows the rule: cut
   after 1 of its 5 hits the same step follows in 10 of 11, cut after 3
   or 4 the next step in 4 of 4. So a dash early in a step repeats it, a
   late one moves on, which is test 133's prediction from the logs.
   **Next:** where the step counts as done, per operator (a frame between
   those hits), for a simulated player who dodges.
2. **Laevatain's ultimate lasts a different time from one use to the
   next** (asked 2026-12-22; [test 21](#test-21)). With every known hold
   counted, her enhanced attacks end after about 13–14 s in some windows
   and after 18–20 s in others (24 windows in 18 logs, the data says 15;
   open-problems "Laevatain's Twilight runs longer than its model").
   Ruled out: any one kind of slow-down counted wrongly, the enemy's
   Stagger, Arcane's ultimate, any other fixed length. **The owner
   (2026-12-22):** (a) her P5 adds 1 s for each enemy she defeats in it,
   7 s at most: ruled out for these, the only P5 window (c83c) has one
   enemy and no kill; (b) an early end may be the player stopping, or hit
   and unable to attack until it is over: the brackets allow for a stop
   (they end at her first plain press), and in the shortest window (f00d
   60.8 s) she attacks throughout, her plain battle skill 1.45 s after an
   enhanced attack 4. **Open:** the other short windows one by one, and
   whether being hit ends or shortens it.
3. **Rhodagn's Stagger bar jumps back to full** (asked 2026-12-22;
   [test 100](#test-100)): 0–9 s after his HP falls below 70%, once
   cutting a Stagger short. What sets the delay is unknown. **The owner
   (2026-12-22):** a scripted cutscene when his HP goes below a certain
   level resets his status. **Checked the same day** (eleven fights'
   hits and bars): it fits, and most of the "delay" was ours. In four of
   the seven fights that went on past 70% nobody hits anything for 3.9–5.7 s
   soon after it (1a77 32.0–35.9 s, 543f 23.2–28.0, a27b 26.0–31.7, abfd
   38.2–43.1), and the next Stagger hit finds the bar full: the log shows
   the bar only on a hit that deals Stagger, so the jump looked later than
   it was. In 7e19 and 4e5e the bar refills at 70% itself, both with the
   bar just emptied: the data's other rule (recoverpoise: a Stagger ends
   at any damage once he is at 70%). Only the bar is reset: his debuffs
   run on through it (c779, a27b). **Open:** c779 and 4e5e show no long
   gap; a simulation to the kill should play the pause.
4. **Typhoeus's combo soon after its cooldown, with no new Sign** (round 94; tests [124](#test-124), [127](#test-127)).
   **Settled as far as the logs go (round 99):** her icon comes up when the cooldown ends if she holds 8 Signs then, for her
   alone (docs/design/assumptions.md combo-window-cooldown): 20 of her 70 logged presses had no icon before, 3 now. What stays
   odd: no other operator's trigger is kept, and the data doesn't say why. What the owner saw is one remembered moment that
   fits the rule too (test 124); don't ask again. What follows is as it stood.
   Her icon should need a Sign added after the cooldown (the owner's answers). In the logs, when she was at 8 Signs before
   the cooldown ended and we see no new Sign after it, she uses her combo anyway in 12 of 16 cases, a median 1.25 s after
   the cooldown's end, however long before it the last Sign came (0.2–8.4 s). No other operator does this. Ruled out: a
   Sign source missing from her kit (her shots on a Nature-inflicted enemy, any Nature burst, the fight's start are all the
   data has), her grounded Final Strike, a teammate's skill adding a Sign, a trigger kept to the cooldown's end (test 127). What
   could light her icon there?
   **What "no new Sign" means** (the owner asked, 2026-12-23): no event that gives one, not only no change of the number; a
   Sign that comes at 8 counts as new. Listed case by case the same day (17 with round 95's cooldowns, 14 of them pressed
   within 6 s of the end): between the end and the press no Nature Burst is made in any, and one (9090, 60.63 s) has aerial
   shots, on an enemy without Nature Infliction. In 13 the enemy carries none at the cooldown's end. In c77c (47.63 s) a
   burst made 0.5 s before the end shows its damage 0.5 s after it. What does happen there: her grounded attacks and her
   teammates' attacks and skills.
5. **Arcane's fourth attack hits twice while Si's Inksoul is out** (round 128, not asked yet). Her attack 4 is four quick
   pairs of hits, and with an Inksoul standing the log often shows each of them twice, at full damage: 30 of 43 casts in
   nine fights, against 3 of 215 without one (all three against Ruan Yi, 94e2). Si's text
   says the opposite: "when dealing DMG or applying effects to both the Inksoul and the host, only 1 instance of the DMG
   or effect is dealt". No other attack does it clearly, not Arcane's own four others, her skills or combo, nor anybody
   else's. In the game's data her attack 4 differs from them: it first gathers the enemies within 5 m of where she
   strikes into a list and then hits the list. Within one Inksoul some of her attacks are doubled and some aren't
   (c83c: 7.2 s yes, 11.5 s no; 6a02: 7.4 yes, 18.1 no), whoever is controlled, early or late in it. It is worth 0.1 to
   0.3% of a fight (1.4% in a7a7), so nothing hangs on it yet. The guess: the attack reaches the Inksoul only when it
   stands near enough to the enemy. What decides it, and is it a bug of the game's?

## The queue: the tests that decide the most now

Only tests no log can decide (2026-11-18: the logs were tried on each;
what they decided is in each test's section). Ranked by how much of the
simulation each answer moves for the teams in work (the owner's team, Ink
Melt, Typhoeus's team) first, then every fight. Taken from the queue on
2026-11-18, decided by the logs: 8, 10, 12, 107, 110, 108's tap, 98's
stew, 100's when (earlier: 18, 19, 101, 102 not testable by hand; 103,
104 answered by the owner on 2026-11-16; 91 and 99 by the logs). Reply
with the number and what you saw, in a line; the formats below are only
suggestions.

The rows' order is the rank, with no number of its own: a new test goes in
as one added row at its place, and nothing else moves (round 70, the
round-69-team-chains report point 4: a rank column made every two agents'
inserts conflict on the whole table).

| test | needs | why only the game | reply, e.g. |
|---|---|---|---|
| [131](#test-131) Typhoeus's aerial combo with a teammate's icon already up | Typhoeus and any combo teammate | the log records no icons, and her presses disagree with the queue (13 of 36) | `131: Typhoeus's aerial combo first` |
| [134](#test-134) three icons at once after Kay's battle skill at three Naives: which fires first? | Kay, Liino and Arcane (the owner's team) | the log records no icons and no priority setting; the presses always put Liino first (19 of 19) | `134: Liino, then Kay, then Arcane; my priority: Liino first` |
| [106](#test-106) Yinglung's Edge after a pause; Final Stroke | Estella and Si with 3 pieces each | leaving combat and presses aren't logged; the buff isn't listed | `106: the phase change clears them; Final Stroke counts` |
| [16](#test-16) a skill pressed during attack 5 | Si (or anyone) | presses aren't logged, and a dropped hit leaves no trace | `16: the Final Strike's number still appears / is gone` |
| [97](#test-97) dive attacks | anyone | jumps and dashes aren't logged; players never dive | `97: ten dives 11 s; jump cuts a skill yes; no air dash` |
| [108](#test-108) a dive on a Staggered enemy | anyone | no logged dive on a Staggered enemy | `108: a dive isn't the Finisher` |
| [54](#test-54) dash cancels a skill | Laevatain; Gilberta or Si | dashes aren't logged | `54: dashes at once, extra hit gone; combo hit gone` |
| [109](#test-109) Si's Haste without Initial Stroke | Si | the log records no Haste | `109: A no icon, B icon` |
| [100](#test-100) what sets off Rhodagn's bar snapping back | anyone, vs Rhodagn | what he does isn't logged (the data: his phase-change move refills it) | `100: yes, at the model change` |
| [98](#test-98) Bottled Milk's DEF on the stat panel | anyone | DEF changes no logged damage | `98: DEF 140 → 167` |
| [111](#test-111) perfect dodges during Si's Amp | Si; a ZMDLogs upload | dodges aren't logged | `111: 4 perfect dodges, uploaded; 0, uploaded` |

| [115](#test-115) what a snack pickup costs in basic attacks | Kay | positions aren't logged, and Kay's logs show no detour | `115: three snacks 3 s, one trip; waffle 2 s; when SP is low` |
| [117](#test-117) Tower 24's boss guard from behind | anyone, on Tower 24 | positions aren't logged | `117: from behind full numbers, from the front small` |
| [121](#test-121) Laevatain's attack after her combo | Laevatain; a ZMDLogs upload | dodges and jumps aren't logged | `121: uploaded, no dodges; 3 outside, 3 in Twilight` |
| [122](#test-122) the Si boss's return: combo cooldowns | anyone, in the Si boss rush | the log records no cooldowns, and every stretch outlasts them | `122: the combo icons ready at once after the cutscene` |
| [123](#test-123) a boss rush's starting SP | anyone, in any boss rush | the log records no SP | `123: three segments at the start` |
| [130](#test-130) Laevatain's combo at 4 Melting Flame: Scorching Heart again? | Laevatain and a Heat teammate (Wulfgard) | the logs disagree (c83c restarts it, 458b doesn't); the stack isn't listed | `130: restarts in Twilight, not outside` |
| [133](#test-133) a dash in the middle of a basic attack: which step comes next? | anyone (Si, Typhoeus or Laevatain best), on a dummy | dashes aren't logged; the logs repeat a step 110 times, not why | `133: early dash the same step, late dash the next, idle attack 1` |
| [135](#test-135) Laevatain's Twilight: does the battle-skill icon turn back before her sword attacks end? | Laevatain, on a dummy, a stopwatch | the log lists neither Twilight nor the button; four logged plain battle skills come before enhanced attacks, seven enhanced ones come later than 15 s | `135: icon back at 15 s, sword attacks to 20 s` |
| [136](#test-136) Rossi's sequence 2 with a teammate's icon already up | Rossi and any combo teammate | the log records no icons; 1 of 52 logged sequence-2 presses had an older icon up | `136: sequence 2 first` |
| [137](#test-137) Mimino: a combo icon lit before MOVE 2, pressed after it: an Armed DEF-Zone? | Mimino and a Lift teammate (Chen Qianyu, Lifeng) | the log lists none of her buffs or icons; the owner's guess decides only the icon without a Defender | `137: combo, no explosion` |
| [138](#test-138) Mimino: one or two Vulnerable stacks from the Armed DEF-Zone's explosion? | Mimino, on a dummy | the log lists no stacks; the Crushes after explosions disagree (5 fit one, 2 read less) | `138: one stack` |
| [139](#test-139) Mimino's DEF-Zones: does a teammate outside one get its Physical Amp? | Mimino and any teammate, on a dummy | the log records no positions; in her three logs every teammate's hit fits as inside | `139: only inside` |

Left out for now: swap tests (15 and parts of 97: the default search
doesn't swap) and tests for operators the owner doesn't use.

Potentials (the owner, 2026-12-19): "None of my 6* operators are at P5.
They're mostly at P0." A dupe of a limited 6★ costs saved pulls or about
$100; the one limited 6★ with dupes is Gilberta, at P2. A test that needs
any other 6★ operator above P0 (Arcane's P5 part of
[test 36](#test-36), Laevatain's P1 in [test 23](#test-23)) is not one to
ask the owner; it waits for a log of such a build. The example teams'
6★ operators are P0 already (Typhoeus, Arcane, Liino, Kay, Si,
Laevatain); the `-p5` build files are single-operator showcases.

## Tests

### <a id="test-1"></a>1. Stat panels (ready; lower priority now)

Laevatain's panel already matches Zero Sanity's in-game screenshot exactly,
and attribute rounding is settled. Still useful for other operators and for
gear with flat ATK (formula slot 7, not yet checked in game).

**Why:** the first fixture checks stat aggregation (base stats + weapon +
gear → ATK, attributes, crit, etc.) against patch 1.6 data. The Zero Sanity
values we have are from March. It also tests whether attributes are rounded
down before the ATK bonus: with real gear, attributes have hidden decimals,
and the shown ATK differs depending on the rule.

**How:** for 2–3 operators you have built, screenshots of:
- the operator's detail screen with the full stat list (level, promotion,
  potential, all attributes, ATK, crit rate, crit DMG, Arts Intensity…);
- the skill levels;
- the weapon (level, refinement / potential, its skills);
- each gear piece (level, main stat, substats, artificing level) and the set
  bonus.

Laevatain is the most useful if you have her (same operator as the Zero
Sanity fixture), but any built operator helps. Builds with different gear
are more useful than the same build twice.

### <a id="test-2"></a>2. Final damage rounding (done, no test needed)

Settled from Zero Sanity's in-game values: damage rounds to the nearest
whole number (1572.75 → 1573, 1952.38 → 1952). See
[data-sources.md](data-sources.md#open-questions).

### <a id="test-3"></a>3. Breach and Arts Intensity (done: answered by the logs, 2026-11-16)

**Why:** game data says Breach's damage-taken bonus scales with the
applier's Arts Intensity (Breach IV at 150 AI → +40%, not +24%); untested.
**How (planned):** apply Breach from an operator with known AI, then
compare another operator's hit with and without Breach.
**Answered by the logs:** Pogranichnik's logged Breach values equal
+12–24% × (1 + 2·AI / (AI + 300)) at his Arts Intensity (31–209) in 9
instances, and each of the other 12 at his AI ± one Fervent Morale layer
(combat-mechanics §3.7). No need to test by hand.

### <a id="test-4"></a>4. Corrosion ramp (decided by the logs, 2026-11-18: the engine's ramp; don't ask)

**Decided by the logs (2026-11-18):** the engine's ramp holds: the level's
start (3.6 / 4.8 / 6 / 7.2 points), + its step (0.84 / 1.12 / 1.4 / 1.68)
at each full second, to the cap (12 / 16 / 20 / 24), all × the applier's
Arts Intensity effect (reactions.ts `corrosionShred`). Every non-crit hit
the log check compares (plain or mismatch) under a Corrosion, from
`efsim zmdlogs hits --json`, gives the shred the log implies (the engine's
shred plus the ratio's gap in resistance points). Of 1,897 such hits in
27 logs under a Corrosion the plain formula describes (8915 left out: its
stage factor), 1,156 are within 0.3 points of the engine's shred (899 of
the 1,571 at 1 s or later); the alternatives reach at most 281 (no ramp
267, the cap at once 84, a continuous ramp 261, the first step at 0 s 104,
steps every 2 s 279, Arts Intensity not on the shred 281). Of 936 hits
under a Corrosion with Arcane's raised cap, a forced Corrosion's scale or
a carried shred, 743 are within 0.3 points. The median gap is 0 at every
elapsed second from 0 to 15+. The misfits gather in logs with known other
causes (8915's stage, fc63's shot placement, 9c6e's Corrosion levels,
9847's Liino misses, 7910 and 4d60 Stagger windows, d9e5's fight-wide
factor: [open-problems.md](open-problems.md)). The evidence below (0eef,
bdf2) is from before the replay's fixes: their hits under Corrosion are
now plain.

**Why:** how the resistance reduction grows over time.
**How (planned):** read the same hit's damage at 0, 5 and 15 s into
Corrosion.
**Evidence so far:** Liino's battle-skill follow-up (a fixed 0.2 × ATK)
needs 5.9 resistance points of shred 0.6 s into Corrosion
(`zmdlogs-0eef2474a26f`) but only 4.5 points 6.5 s in
(`zmdlogs-bdf223db8e49`), where the current model gives at least 11.9; and
her 20 ultimate projectiles in `zmdlogs-d9e59d0fb737` all deal 1160 across
a whole-second tick. Either the ramp is wrong or something (a Nature
burst?) resets it. Si's logs (`zmdlogs-0eef2474a26f`) fit whole-second
ticks that pause while time is dilated (three combos at 3.5 s held the
count at 2 until 4.3 s), which would explain part of it. Arcane's talent
also raises the cap and duration of every Corrosion she applies.

### <a id="test-5"></a>5. Reaction bonus grouping (later)

**Why:** whether "Arts Reaction DMG" bonuses add to element bonuses or
multiply separately.
**How (planned):** a Combustion hit with one bonus, the other, and both.

### <a id="test-6"></a>6. Liino's ultimate (decided by the logs, 2026-11-18: the engine's values hold; don't ask)

**Decided by the logs (2026-11-18): nothing for the owner.** The "2 ×"
below is the data's pairs: the ultimate's entity launches two projectiles
at each of its frames (20 pyrotechnics and the bomb; 20 × `atk_scale` =
`display_atk_scale`), as the kit has. 16 single-target Liino logs record
572 hits of her ultimate (projectiles, bomb, beats, finale): 332 plain, 23
assumed, 90 fallback, 30 unquantified, 97 mismatches; dbae (verified) 25
of 25 plain, 4bfc 51 of 63, 4d60 46 of 62, 9090 34 of 51, d774 32 of 52,
1cd1 19 of 21 (the other logs' are mostly fallbacks and assumed, d9e5's
unquantified: Corrosion). The mismatches aren't her ultimate's:
7910 25 (every hit ×1.143, bomb included: the log's value of Tangtang's
weapon Arts DMG Taken differs from the engine's, 89 mismatches of the
whole team at that ratio), 8915 27 (its stage's shield factor, ×0.2 on
every operator), 9847 23 of 28 team-wide (Avywenna and Perlica at the same
×1.043 within 1.5 s: the Bigents fight's run), 4d60 7 of 12 team-wide,
the rest beats the replay lands at another moment. Her own ultimate buffs
are listed now: Cosmovoice's Electric and Nature Amp in 11 logs (dbae
0.410537 = 0.0004 × Will, the kit's formula) and its ATK (one buff with
the stance's). One kit fix from it: ten beats per Cosmovoice, not nine
(the three Cosmovoices logged with every beat, 4bfc 55.3 s, 4d60 82.6 s,
9847 53.5 s, have ten each, never eleven), and the finale is logged at 3
× a beat. Left for the replay, not the owner: beats it lands at other
moments (logged 1.35–1.55 s apart, the kit's 1.5 s; other operators'
stops; open-problems.md, "Liino's Cosmovoice beats").

**Why (2026-10):** the only log of it (ZMDLogs parser v58) implies each of the 20
small projectiles deals 2 × the ultimate's `atk_scale`, which the data
doesn't explain, and it doesn't record her own ultimate buffs.
**How:** Liino alone against a training dummy (no teammates' buffs, no
Arts reactions): her stat panel (ATK, Will), ultimate level, and the
damage numbers of one ultimate, ideally recorded with the ZMDLogs client.

### <a id="test-7"></a>7. Arcane's INT damage under her own Corrosion (decided by the logs, 2026-11-18: no doubling; the Amp's length fixed; don't ask)

**Decided by the logs (2026-11-18):** 1.6 INT Arcane does not deal twice
the model. Her hits in the 1.6 INT logs (base 9fa151b): 00ae 149 plain,
28 assumed, 0 mismatch; a7a7 229 plain, 20 assumed, 19 mismatch. 8915's
opposite miss (the engine ×1.85 the log) is that log's stage
([open-problems.md](open-problems.md) "8915's stage"): of her 278 hits in
its windows, 238 are within 1% of the window's factor (×0.5 to 37.7 s,
×0.05 at 38.5–39.4 s, ×0.2 at 41.0–85.9 s), as are Si's, Liino's and
Wulfgard's in the same windows (Si 114 of 138, Wulfgard 59 of 71); after
86.8 s (×1) her hits fit but for the Amp below. d9e5 (the old game-1.5
log) keeps its fight-wide ×1.12–1.20 on every operator.

**The Amp (the second question), from the listing:** her talent-1 Amp
(`buff_common_affixes_enhance_spell` from her) lasts the array: listed on
her hits until it ends (00ae 66.32 s, gone by 66.71; the replay's array
ends 66.70; a7a7 53.00 / 53.96 against 53.97; 8915 94.37 / 95.37 against
95.37). Gloompurge Arcana relists it (00ae from 66.71 s) until her second
ultimate's cast replaces it with the ultimate's own (00ae 68.61 s, 8915
97.85 s, a7a7 54.22 s; the game buff has one instance), which is on the
ultimate's hit and the lasers around it and gone by her next basic attack
(00ae 70.83 s, 8915 99.40 s): the data's CreateBuffAction on ultimate 2
with autoFinishByAction and finishWithNextSkillIfNotInherited. The engine
kept the Gloompurge Amp up to 10 s after the second ultimate: 8915's basic
attacks at 99.4–104 s were ×0.84 the log's (0.24 of 1.54 Amp). Arcane's
kit now ends it at the second ultimate's cast and gives the ultimate its
own (`int_amp_ult2`, ended by her next basic attack, at most the skill's
287 frames); those hits are plain or at the 8915 residue of ×0.986. In
a7a7 her battle skill right after the second ultimate (56.34 s) still has
it, so only a basic attack is written to end it; whether a combo or
battle skill does is open (no log has one before a basic attack there).

**Why:** in the only INT log (btl_upload_d9e59d0fb737, possibly still game
1.5) all damage after her ultimate is about twice the model; WILL logs from
1.6 match exactly. This tells whether 1.6 INT Arcane really does that.
**How:** with Arcane at Intellect ≥ Will, on a training dummy: basic attack
1 a few times, then her ultimate, then basic attack 1 again within a few
seconds. Screenshots of the damage numbers before and after, plus her stat
panel (ATK, Intellect, Will, Arts Intensity) and skill levels.
Also watch her Arts Amp buff icon after the ultimate: does it stay for the
array's 20 s (as the engine now assumes) or end with the animation? The
same log suggests it ends with the animation; if it really lasts 20 s, it
explains about ×1.24 of the ×1.9.

### <a id="test-8"></a>8. Where Link comes from, and its values (decided by the logs, 2026-11-18: as the data; the two-stack value waits for a log; don't ask)

**Decided by the logs (2026-11-18, every development log):** ordinary
combos give no Link. 714 battle skills and ultimates landing within 5 s of
another operator's combo, with no Camille, Lifeng or Akekuri combo in the
20 s before, fit without Link: 327 plain, 60 assumed, 99 fallback; of their
220 mismatches only 20 lie at ×1.18–1.24 (the rest spread from ×0.14 to
×20: other causes). The data's sources do give it: Laevatain's battle
skill after Camille's combo 34 plain (and 13 assumed) with Link 0.30 (one
stack, battle skill); Chen's battle skills after Lifeng's combo 2 plain
with 0.30; Rossi's ultimates after Camille's 79 assumed with 0.20 (one
stack, ultimate). Not checked apart: Camille's combo with and without
Vesperwings (c against d). The two-stack value: 14 hits carry two stacks
(Chen's ultimate, d4fb 147 s), mismatched for other reasons (his ultimate
is off in that log with or without it), so a log with a clean case decides
it; the owner isn't asked.

**Why:** Link boosts the next battle skill or ultimate (+20% for one
stack on an ultimate, from a log). Until 2026-10-20 the engine gave Link
after every combo; the game data gives it only from a few sources
(Lifeng's combo, Camille's combo and Hunter Pursuit, Akekuri's talent), and five logs agree: ordinary combos left no Link on
the next skill. The engine now follows the data. This test confirms it.
**How:** on a training dummy, Gilberta's ultimate (a single hit), lower
of two damage numbers each time (crits):
- (a) with no combo in the last 20 s;
- (b) right after Estella's combo (anyone but Camille or Lifeng);
- (c) right after Camille's combo on a dummy with hovering Vesperwings
  (her battle skill first, talent 1 learned);
- (d) right after Camille's combo without them;
- optionally (e) right after Lifeng's combo, and (f) after two Link
  combos (Camille and Lifeng) for the two-stack value.
Data and logs (engine now): a = b = d, c = e ≈ 1.20 × a. The old rule
(every combo gives Link) would give b = d ≈ 1.20 × a and c ≈ 1.30 × a.

### <a id="test-9"></a>9. Typhoeus's burst with and without a Nature infliction (decided by the logs, 2026-11-18: ×1.3 as the engine has; don't ask)

**Decided by the logs (2026-11-18):** the engine's ×1.3 (`enchence_burst_damage_rate`
when the Power Shot's arrow consumed a Nature Infliction) fits. In all 16 Typhoeus logs
(`efsim zmdlogs hits --json`, her `buff_common_natural_natural_triggered_typhoea` hits):
the bursts the replay reads with ×1.3 match 41 plain, 5 assumed and 9 log-listing
fallback in 11 logs, and none is ×1/1.3 the engine's; the bursts it reads without
match plain 91 times. The three ×1.3 mismatches are other causes: 1cd1 37.97 s is
exactly ×1.502 over the engine's, Liino's Cosmovoice Amp (the burst, held by her
ultimate's stop, landed inside Cosmovoice), and 9c6e 52.8 s is the two-target log. Two
bursts the replay read without ×1.3 are logged ×1.300 (1cd1 40.12 s) and ×1.286 (4bfe,
two targets): consumptions of a Nature Infliction the replay didn't have, which side
with the ×1.3 too. The other no-×1.3 mismatches are known placement and multi-target
runs (fc63 87–106 s, 9c6e 29–31 s) or a ×1.035 run (1d91 6.6–9.3 s). No test needed.

**Why:** her enhanced floating shot's own Nature burst appears to deal
×1.3 more when the target already has a Nature infliction for the arrow to
consume (`enchence_burst_damage_rate`), seen in one log only.
**How:** on a training dummy: one enhanced floating shot on a clean dummy,
then one right after a teammate applied a Nature infliction (Gilberta's
battle skill or ultimate). Screenshots of the burst's damage number both
times (no crits).

### <a id="test-10"></a>10. Si's combo by stacks consumed (decided by the logs, 2026-11-18, but for "highest or latest", which waits for a log; don't ask)

**Decided by the logs (2026-11-18):** the final hit is `atk_scale2 +
n × atk_scale2_1` with n the stacks the trigger consumed, +1 at P5, as the
engine has it: of the 86 logged final hits in 36 logs, 63 fit the engine's
n exactly (n = 1 to 5 all seen), and the rest are hits other factors blur
(crit not logged, 7b54's slug, 8915's slashes at ×0.5) or within a stack.
"Highest or latest" isn't decided: under the engine assumption
`combo-window-count=latest` no verdict moves in any of the 36 logs (`npm
run measure -- --with chr_0036_jsspsi`), so no logged window was reopened
with a different count before the cast. A log with that case decides it
(its final hit is logged); the owner isn't asked. Si's kit is unchanged.

**Why:** her combo's final hit is `atk_scale2 + n × atk_scale2_1`,
n = the infliction stacks consumed by the trigger, +1 at P5 (the data and
one log agree on the +1). When several consumptions open the window, the
engine takes the highest count, as her description says ("highest
stacks"); the latest count is the other reading. The final hit is 62–74%
of the combo's damage.
**How:** trigger her combo after consuming 1, then 2, then 3 stacks of Cryo
or Heat Infliction (e.g. a reaction onto 1–3 stacks); screenshot the final
hit each time (no crits). Without P5, 1 stack should give 3.5 + 1.0 (× ATK)
at combo level 12. Then, with the combo off cooldown, consume 3 stacks,
then 1 stack within 6 s, and cast the combo: a final hit for 3 stacks
(4 at P5) means the highest count wins (engine); one for 1 stack (2 at P5)
means the latest.

### <a id="test-11"></a>11. Estella's combo on a target that isn't Solidified (ready, if you have Estella)

**Why:** on a Solidified target it uses the larger `atk_scale2` and applies
Physical Susceptibility; otherwise the smaller `atk_scale`, without
Susceptibility. The kit now models both (the data's IfElse per target); no
log has the second one yet. Expected at combo level 12, with no other
Susceptibility on the enemy: the late combo's number is about 0.50 of the
early one's (3.6 against 6.3 × 1.15).
**How:** with her combo window open, wait until Solidification ends (about
6 s after a level I Solidification), then cast the combo; compare its
damage with a cast right after Solidification, and check for the Physical
Susceptibility icon. On the non-Solidified target the combo should still
show a Lift damage number and add a Vulnerable stack (it forces Lift), but
no Shatter.

### <a id="test-12"></a>12. Gilberta's Arts Susceptibility value and duration (decided by the logs, 2026-11-18: the data's formula, 5 s; don't ask)

**Decided by the logs (2026-11-18):** the value is the data's `rate × (1 +
0.1 × Vulnerable stacks)`, × 1.2 from P2: below P2 the logs list 0.30,
0.33, 0.36, 0.39 and 0.42 (0–4 stacks), and 40d9 (P3) 0.36 with none.
Where the engine's value differs from the listed one (its Vulnerable count
when the ultimate lands is one or two low: 0.39 against 0.42 in 489c and
d572, 0.30 against 0.36 in 9847, 0.33 against 0.39 in 4360), the damage
follows the listing: 86 hits fit the log's value, 24 the engine's
(open-problems "Gilberta's Susceptibility: the engine's Vulnerable count").
489c and d572 were the replay's (2026-11-22: Rossi's sequence-2 perfect
hit landed beside its late variant, which consumed the infliction its
extra Vulnerable needs); they read 4 now. 4360 and 9847 remain: their
stacks outlive the 20 s by 0.4–1.6 s of world time (the logs decide it,
not a test).
The duration fits 5 s held by the stops: over 16 bracketed windows the
log's end is a median +0.4 s from the engine's (from about −1 to +2 s, the
same scatter as the Stagger's, test 110), the late listed hits' damage
with it. Not seen: P2+ with stacks (the "3 or fewer" check): a log with it
decides it.

**Why:** the data says her ultimate's Arts Susceptibility is `rate` × 1.2
from potential 2 (0.36 at ultimate level 10–12) and the plain rate below
(0.30), for 5 s; one log showed 0.36 at P3, another 0.30 at P1. It also
grows with the enemy's Vulnerable stacks when the ultimate lands (the
engine follows the data's formula, untested). It boosts the whole team's
Arts damage, so a wrong step is 3–6 points of Susceptibility on every
Arts hit for 5 s.
**How:** her ultimate on a training dummy with no physical teammates; read
the Arts Susceptibility value on the enemy, if the game shows it, and time
how long the icon stays (5 s expected). If the value isn't shown, compare a
teammate's Arts hit (same skill, no crits) just before her ultimate and
during the Susceptibility: the second number divided by the first is about
1 + the value (e.g. 1.30 or 1.36).
Then repeat with 1, 2, 3 and 4 Vulnerable stacks on the dummy (from Lift or
Knock Down; her own combo's Lift gives one), comparing the before and
during hits with the same Vulnerable stacks each time. Expected at ultimate
level 12 below P2: 0.30, 0.33, 0.36, 0.39, 0.42 for 0–4 stacks (hits ×1.30
… ×1.42). From P2: 0.36, 0.42, 0.48, 0.54, 0.54. A 0.48 at 3 stacks from
P2 would mean the data's check is "fewer than 3", not "3 or fewer".

### <a id="test-106"></a>106. Type 50 Yinglung's Edge: does leaving combat clear the stacks, does Final Stroke give one (partly decided by the logs, 2026-11-22; ready, if a team member wears 3 pieces; higher priority: the owner's team has two wearers)

**Why:** the set gives its wearer a stack when a battle skill is cast (up
to 3), and the wearer's next combo deals +20% per stack and clears them.
The logs don't list the buff; the combo damage, per combo, says how many
stacks it had (open-problems, "Type 50 Yinglung's Edge").
**Decided by the logs (2026-11-22, 68 combos of Si and Bounda):** any
team member's battle skill gives a stack to every wearer (ad7f, abfd: both
wearers count the same casts); stacks don't expire inside a fight (an
18–24 s old stack still counts: c83c, 0c14); one wearer's combo leaves the
other's stacks; ultimates give none; Si's periodic battle-button events
give none, except her first press after her battle skill (Initial Stroke,
under Artful Intent). Don't ask (a)–(c) of the old version.
**Left (what no log shows):** (e) the logs fit one stack fewer after the
boss Si's (eny_0134) half-HP pause (3f78, 4a64: about 21 s with no hit,
her Stagger bar back to full and most debuffs gone after it); 7b54's 6 s
pause fits two fewer but its combo's reading is ambiguous; abfd's 5 s
pause keeps them (2026-11-23). The game data has no clear for the set on
leaving battle (its buffs handle no battle exit; only six buffs in the
data do, Si's Artful Intent among them), so what the pause does is the
question. (d) Whether Si's Final Stroke gives a stack too: in every log
the stack it would add is cut by the cap of 3 or falls before the same
combo as another, so no log tells.
**How:** Estella and Si both wearing 3 pieces (as your team). (e) Build 3
stacks on Estella (three battle skills) before the boss Si (or any boss
with a phase change) reaches half HP, then let her phase change play
out: is the Edge icon's number still 3 when the fight resumes? If you
can, also walk away from an enemy until the fight ends (the combat music
/ HUD goes) and come back. (d) With Estella at 0 (after her combo), cast
Si's battle skill, then Initial Stroke, then Final Stroke: Estella's
count after each (expected 1, 2, then 3 if Final Stroke counts).
**Reply, e.g.:** `106: the phase change clears them; Final Stroke counts`.

### <a id="test-105"></a>105. Arcane on the mode line: INT's cooldown with WILL's skills? (answered, 2026-11-13: no; 0206 is game 1.5)

**Answered (the owner, game 1.6):** 0206's exact loadout shows Intellect
472, Will 473 (the engine's 472.44 / 473.50), WILL mode, combo cooldown
18 s on the display. 0206 is the only game-1.5 log of hers (2026-10-04,
parser v57); every game-1.6 WILL gap is 16.9 s or more. So its 12.15 s
is game 1.5 (a shorter WILL cooldown, or the talent's cut in both modes
then). Still untested: a whole-parts tie (b6aa's 431.44 / 431.50) without
the Qingbo set, if one check floors and the other doesn't; low priority.


**Why:** 0206's Arcane had INT's 12 s combo cooldown while her skills ran
in WILL (open-problems, "Arcane's Array Arcana on a knife edge"). The game
decides her mode in two places (a skill condition for the talent's cut,
her passive buff for her skills); a build on the line may come out
differently in each. With Solemn Phalanx her Intellect always ends in .44
and her Will in .50 (gear adds whole points), so builds sit at a whole
number − 0.06. 0206: Intellect 472.44 / Will 473.50 (P0; Solemn Phalanx
skill 1 at 9; Eternal Xiranite Wraps [3,0,3], Light Armor [3,3,0],
Auxiliary Arm [3,3,3] ×2). b6aa: 431.44 / 431.50 (P2; skill 1 at 4;
Qingbo Gloves [0,3,3], Eternal Xiranite Light Armor [3,3,0], Qingbo Cask
[0,3,3] ×2). Attribute nodes and potentials add the same to both, so only
the weapon and the gear move the difference.
**How:** with gear and weapons you own (free to swap), copy 0206's
loadout if you can; else list your pieces and `efsim edge <build.json>
<pool.json>` finds the loadouts nearest the line (a "split candidate":
whole parts tie, raw Intellect below Will). For each loadout tried: (a)
Intellect and Will on her character screen (against the engine's values),
(b) the mode the toast announces, (c) her combo cooldown by stopwatch
(12 s INT, 18 s WILL; ×0.85 with 3 Qingbo pieces), (d) after her
ultimate, a Susceptibility icon on the enemy (WILL) or Arts Amp on her
(INT).
**Reply, e.g.:** `105: 0206 copy, 472/473, toast WILL, cooldown 12 s, Susceptibility`.

### <a id="test-13"></a>13. Arcane's combo cooldown in WILL mode (decided, 2026-11-13: 18 s as the data; confirmed in game by the owner, test 105; 0206 is game 1.5)

**Decided (haiku over every operator's combo gaps, then a check):** no
common offset: clean gaps sit 0.1–0.5 s above the cooldown for nine
operators, and Arcane's WILL gaps cluster just above 18 s (5082 18.45,
8318 18.49, db87 18.25, 9555 18.96): WILL is 18 s, as the data and the
engine. 0206's 12.15 s is INT's 12 s + 0.15: her build sits on the mode
line (our panel: Intellect 472.4, Will 473.5), so she counted as INT when
that cooldown was set (our panel a point off, or the mode flipping
mid-fight when something briefly raises an attribute; her ultimate's
Susceptibility elsewhere shows WILL). A cooldown food (Echoing Remedy,
13.4 s) fits worse (−1.2 s, which no operator shows). Open from it: how
the game picks the mode on a knife edge (b6aa: 0.1 points), and whether
the Qingbo / Frontiers set's ×0.85 applies to her (69e7 and b6aa, both
with the set, show nothing under 17.35 s against 15.3).


**The logs (sonnet, 38 logs, 2026-11-13):** 0206 (P0, WILL by its own
Susceptibility values, no cooldown set) has two of her combo presses
12.2 s apart, against the engine's 18 s; 3f78 and e989 (WILL, P0) 16.9 s.
Every other WILL gap is 17.4 s or more (late presses say nothing). The
data gates both of talent 1's −6 cuts (paramType 2 and 4) on
`lizhiyan_wisd` (INT). So either the cut applies in WILL too (then every
WILL Arcane combos every 12 s, 10.2 s with the cooldown set: a large
change for her teams), or 0206 has a cut nobody's data shows. One
stopwatch reading decides it. Not Si's ultimate (the owner's idea: it
resets the combo cooldown of the operator in team slot 1, which the
engine has): 0206 has no Si, and in 3f78 and e989 Arcane is in slot 3
(slot 1: Si herself, Camille). 0206's team: Laevatain, Camille, Antal,
Arcane; between the two presses (81.1 and 93.3 s) Antal's combos come
right after each of hers (81.5, 93.7 s), Camille's and Laevatain's at
89.5–90.4 s; her ultimate (sequence 2) at 78.9 s, before the first.
From the battle's detail (2026-11-13; 0206 is an older import without
casts): her presses at 3.4, 30.3, 52.2, 81.0, 93.1, 110.4 s (the entries
6–7 s after each are her Imprisonment's end), so gaps 26.8, 21.9, 28.8,
**12.15** and **17.3** s, on the log's clock (real battle time, running
through time stops, like the engine's cooldowns: a stop can only lengthen
a real gap). Nothing in the team's data cuts another operator's
cooldown: the only cooldown action is her own ultimate 2's (WILL and
cd_minus > 0, i.e. P5; she's P0). Builds: Laevatain P2, Forgeborn Scathe
9/9/9, Hot Work ×3 + LYNX Slab; Camille P2, Blessing of Lustrous Carmine
9/9/4, Frontiers ×3 + Redeemer Seal; Antal P5, Detonation Unit 9/9/4,
Qingbo ×3 + Redeemer Seal; Arcane P0, Type 42: Solemn Phalanx 9/9/4,
Eternal Xiranite ×4. Enemy: Bonekrusher Ballista (several enemies).
The owner's idea (2026-11-13): a cooldown food. Echoing Remedy (attribute
47 ×0.742: 13.4 s) or Bottled Milk [A] (×0.821: 14.8 s); logs never show
foods that don't touch damage. 12.15 s is still 1.2 s under 13.4, but
3f78 and e989 are ~1.05 s under 18 s too: if logged gaps run ~1 s short
of the cooldown in general, Echoing Remedy fits 0206. Being checked across
every operator's combo gaps (haiku).

**Why:** a talent shortens her combo cooldown by 6 s only in INT mode
(data: `activeCondition lizhiyan_wisd`); the engine now follows the data
(the cut only with Intellect ≥ Will), and this confirms it.
**How:** with Will > Intellect, cast her combo and time the cooldown:
18 s expected (12 s would mean the cut applies in WILL mode too).

### <a id="test-14"></a>14. Si's battle skill element with a Heat operator in slot 1 (done: decided by the logs, 2026-11-18; don't ask)

**Decided by the logs (2026-11-18): Heat with a Heat operator first, Cryo
otherwise, as the engine has.** Every Arts Burst credited to Si in the
development logs (`checkReactions`, the kits' inflictions replayed in the
log's team order): Heat first (Laevatain 458b, 9c0b; Wulfgard c83c, 632c,
67d8; Camille db87) gives 11 `fire_fire` bursts, 6 of them predicted by
the engine as Heat bursts, the other 5 0.9–2.5 s after her battle-skill
hit where the replay has no earlier Heat stack to burst on (458b 173755,
209526; 9c0b 43169; c83c 96750; db87 13775); Si, Arcane or Gilberta first
(9555, abfd, ad7f, 69e7, c3c7) gives 9 `cryst_cryst`, 8 predicted as Cryo
bursts. No log has a Cryo burst of hers with a Heat operator first or a
Heat one without (4f7e, Si first: a `cryst_fire` reaction, her Cryo onto
Heat). Her hit's own element field stays `cryst` (the damage element).

**Why:** her description says the battle skill applies Heat instead of Cryo
Infliction when a Heat operator is in Team Position 01. The data settles it
(an enabled SpellInfliction branch on team slot index 0, i.e. the first
slot); this would only confirm it.
**How:** put a Heat operator in the first team slot, cast Si's battle skill
and look at the infliction icon on the enemy; repeat with a Cryo or Nature
operator first.

### <a id="test-15"></a>15. Swapping and casting during a battle skill (ready, if you have Gilberta; the logs can't decide it, 2026-11-18)

**The logs (2026-11-18): not decidable; Gilberta is never the controlled
operator in any development log.** A basic-attack hit that deals Stagger
is the controlled operator's only (a Final Strike's, KitHit
`poiseControlledOnly`; castassembly.ts `controlledFromLog`). Her Final
Strike would deal Stagger, but none of her 371 Final-Strike hits in the
20 logs with her and Stagger data does (her battle skill's explosion does,
in 9 of them, so the field is recorded); before each of her 20 battle
skills the controlled operator is someone else (Chen, Wulfgard, Mi Fu,
Typhoeus …), and that operator's Final Strikes go on inside her 3.7 s
(c4f3: Chen's at +1.8–2.5 s after five of her six casts). So every cast
was a teammate's, and the lock (cantSwitchPosition / cantCastSkill: her
switching and casting while she's the one in control) never had anything
to hold. The re-triage's "another operator's fresh basic chain starts
inside the 3.7 s" (16 of 19) are the controlled operator's and teammates'
own attacks (teammates attack on their own: test 101), not swaps. The
field keeping all five hits fits both readings (she's off-field anyway).
So the test stays as written: it needs her controlled.

**Why:** the data forbids switching for the first 3.7 s of Gilberta's
battle skill (`cantSwitchPosition`); the engine now lets you swap at any
other moment, even mid-skill, and the skill goes on. Whether the game
agrees decides how fast swap-heavy rotations are.
**How:** cast Gilberta's battle skill and press another operator's swap
key at once, holding it: note roughly when the swap happens (about 3.7 s
expected). Then try swapping during one of her basic attacks: it should
swap at once, and the attack's hit should still land.
*Higher priority since 2026-10-25 for swapping rotations only:* the default search doesn't swap since the owner's call that day (`efsim search --swaps` does); swapping searches lean on that last part.
The 4-operator team's search with `--swaps` swaps between two operators'
basic-attack steps, so both chains run at once (Laevatain's enhanced
attacks and Si's chain; the example itself has the no-swap rotation since
2026-10-25).
Also check, with any two operators: start a basic attack, swap at once,
and attack with the other: do both attacks' hits land, and does the
swapped-out one's chain go on if you swap back within its window?
The same 3.7 s of the data also forbid her casting another skill
(`cantCastSkill`); the engine now holds all of her casts until it ends,
ultimates included (the data doesn't say whether they're an exception).
So also: with her energy full (or her combo just lit by a reaction), press
her ultimate (or combo) right after the battle skill. Does it start at
once, or only after about 3.7 s? Does a teammate's combo still fire
meanwhile? Liino's stance has the same question (test 28).

### <a id="test-16"></a>16. Does a skill cancel the basic attack it interrupts? (ready; optional variant with Ardelia; the logs: partly, 2026-11-18)

**The logs (2026-11-18): partly.** The re-triage's case (Si's Final
Strike, kit frame 25 = 833 ms, landing 106–694 ms after her own
battle-skill cast event in 15 of 370 events, 9 more at the same ms) isn't
a skill cutting into the attack: none of those 24 events (28 within 1 s)
is followed by her battle skill's hit (`normal_skill_abilityrange_1`, kit
frame 15, logged 400–650 ms after the event for a real cast). They are her
hitless battle-button events (282 of her 370 events have no battle-skill
hit within 1.5 s; most come 2.8–4.9 s after the previous one: test 106's
open part, open-problems "Type 50 Yinglung's Edge"). What the logs do
settle: (1) those events don't end her basic attack: the Final Strike
lands after them; (2) of her 73 real battle skills, none has a basic hit
of hers between the event and the skill's hit, so a started battle skill
never ran beside an attack's hit; (3) the one real cast with a Final
Strike after its event (a7a7 16792: Final Strike +426, the skill's hit
+1273 ms, 770 ms later than usual) started about 350 ms after that Final
Strike landed: the press waited for the hit rather than cutting it, or
the event was a hitless one and the real press came later (one case
either way). What they can't: whether a press before the attack's hit drops that
hit (a dropped hit leaves no trace, and the log has no press times). The
engine's rotations don't depend on it much: an action without a time
waits for the current skill's own hits (timing.ts `ownHitsLanded`), the
reading (3) fits. Still for the owner as written (press the battle skill
right after attack 5 starts: does the Final Strike's number appear?).
Data aside: Si's Final Stroke (`normal_skill_2`) has a
`switchToBuffConfig` with `asSkillCast` and a buff (xianjing_inkboom),
like Last Rite's beside cast, so it may play no timeline and leave the
attack alone; the engine ends the attack (not changed: no log separates
it, as the strokes can't be told from the hitless events).

**Why:** the engine assumes a battle skill, combo or ultimate can start at
any moment of a basic attack and cancels the attack's hits that haven't
landed (except projectiles). If the hit lands anyway, the engine
under-counts damage and SP for players who cancel early.
**How:** with any operator whose 5th basic attack (Final Strike) is a
melee hit, start the 5th attack and press the battle skill immediately:
does the Final Strike's damage number appear? (Its SP isn't visible on the
bar; the damage number answers both.)

With Ardelia (optional; batch 4, her kit): her attack 4 sends out Mr.
Dolly, whose Final Strike lands about 0.8 s in. In the data the Dolly is
removed when attack 4 ends early, so the engine drops that hit, its SP and
her combo window if a skill cuts attack 4 before it lands. Basic chain to
attack 4, then press her battle skill as soon as attack 4 starts. Does the
Dolly's Final Strike number still appear, and does her combo light (a
Final Strike on a clean dummy opens it)? Engine: neither. Both: the
Dolly's hit is on its way once it's sent.

### <a id="test-17"></a>17. Do the jumps in Laevatain's battle skill skip time? (decided by the logs, 2026-11-18: they skip, as the engine has; don't ask)

**Laevatain's variant decided by the logs (2026-11-18):** the jumps skip. From the
empowered battle skill's explosion (its first hit, frame 22) to its big extra hit (frame
104): 0.97–1.17 s in most of 40 casts in 18 logs (median 1.07 s; 458b 70.95 → 72.07,
f879 87.85 → 88.98, c83c 16.00 → 16.99, 2b01 37.07 → 38.13 s), longer only across a stop
(1.6–3.4 s: 7b54, 3440, f879 128.8, 9c0b 54.8 s); the skip model gives about 1.1 s, no
skip about 2.7 s. And from a plain battle skill's cast to her next basic attack: 1.20–1.38
s in 7 of 13 (the rest later, by choice), against about 1.3 s with skips and 3.8 s
without. (Scripts: the placed casts of `efsim zmdlogs casts`.) The Twilight windows
agree: with her battle skill's pause at its full 115 frames (no skips), four of the six
closed windows with a battle skill would end after the log's first plain attack (test
21's entry below).

**Wulfgard variant decided by the logs (2026-11-13):** 4e36, cast to his big shot 1.87, 2.16, 1.74 and 1.88 s: the jumps skip (about 1.8 s with the flight; about 4.7 s without), as the engine has (frame 54 = 1.8 s). The "about 2.4 s to his next attack" sign isn't checked; Laevatain's own variant stays open.

**Why:** her battle skill's data has jumps: the timeline skips ahead, on
one path when she has 4 Melting Flame (empowered) and on another when
not. Since batch 2 (S1) the engine takes jumps as skipping time, because
Catcher's battle-skill data only makes sense that way. In Twilight her
enhanced battle skill pauses Twilight's timer (it "does not shorten the
duration of the ultimate") for as long as the skill holds her: with skips
about 1.3 s plain and 2.1 s empowered; without, about 3.8 s either way.
That's 1.7–2.5 s of rotation time per battle skill, and every buff window
after it moves (laevatain-solo: 22.4 s with skips, 29.2 s without).
**How:** compare Twilight's total length, timed from pressing the ultimate
to Twilight's end (its icon disappears, or her attacks turn back to normal
ones), with a stopwatch or a phone video. SP bar at least two-thirds full
(each battle skill costs a third), no combo and no teammates' skills during
Twilight (a combo adds about 1.9 s, test 21).
1. Baseline: ultimate, then only basic attacks until Twilight ends.
   Expected: about 15.0 s in both models.
2. Ultimate, basic attacks, one battle skill about 4 s in, basic attacks
   again, a second battle skill about 10 s in, then basic attacks to the
   end. Space the battle skills: keep pressing basic attack for a few
   seconds between them. (Pressing the battle skill twice in a row cuts
   the first one's pause short in both models, so it would hide the
   difference.) Note whether each cast was plain or empowered (the big
   extra hit with forced Combustion; the second may reach 4 Melting Flame
   from the first one and the Final Strikes).
   Expected: two plain casts **about 17.6 s** with skips, **about 22.7 s**
   without; one plain and one empowered about 18.4 s with skips, 22.7 s
   without. (One plain cast only: 16.3 s vs 18.8 s.) If the baseline
   isn't 15 s (test 18), compare the differences instead: about +2.6 s
   (skips) vs +7.7 s (no skips) for two plain casts.

A supporting sign in the same run: after each plain battle skill, while
you keep pressing basic attack, she attacks again about 1.3 s after the
cast with skips, but stands about 3.8 s without.

Outside Twilight (optional): a plain battle skill on a dummy, then keep
pressing basic attack. From the explosion's damage number to the next
basic attack's number: under 1 s (about 0.7 s) with skips, about 3.4 s
without. With 4 Melting Flame, from the explosion's number to the big
extra hit: about 1.1 s vs 2.7 s (closer to the limit of what a video shows;
the Twilight run above is the clearer test).

With Wulfgard instead (optional; batch 3, Wulfgard W2: the same question
on a 5-star everyone has): on a Combusted dummy (right after his ultimate,
while it burns), cast his battle skill and time from the cast to the big
additional shot's damage number. With skips **about 1.8 s** (plus the
shot's flight), without **about 4.7 s**. A second sign: with skips he
attacks again about 2.4 s after the cast (test 61's Combusted run),
without about 5.3 s.

### <a id="test-18"></a>18. What an ultimate's time stop freezes (not testable by hand; the logs: cooldowns run, Estella's buff held, Twilight held by her own stop)

**Not testable by hand (the owner, 2026-11-16):** too hard to record accurately without special tools. The logs decide it instead where they can (in-game-tests-log-triage.md); the engine's interim above stays until then.

**What the logs decided (2026-11-16, 54 development logs):**
- *Cooldowns run during others' ultimate time stops* (the engine's rule):
  58 pairs of an operator's combos come back between their cooldown (less
  0.3 s) and their cooldown plus the others' ultimate stops between, and
  none needs the stops added: Typhoeus 17.1 s apart with a 17 s cooldown
  across 4.9 s of stops (9c6e), Gilberta 19.2 / 19 s across 4.8 s (fc63),
  Chen 12.2 / 12 s across 3.3 s (d4fb). Settled.
- *SP regen runs through them:* settled by the logs earlier (2026-11-12).
- *The caster's own buffs in its own time stop:* Estella's Physical
  Susceptibility fits being held by her own ultimate's stop (the engine's
  rule) in c4f3, whose listing is exact without an ultimate (6416 ms: 10.26
  s logged, 10.29 s predicted): with her ultimate after the combo, 5 of 6
  listings end at the held end (81311 ms to 6 ms), none at the unheld one
  (1.1–1.8 s short). a9d7 and 4e5e are noisier (another source of the same
  common buff).
- *A buff created inside a running stop* (2026-11-18): held by the rest of
  it, as the buffs already running are. Laevatain's Twilight, created at her
  ultimate's frame 0: in all 7 closed Twilight windows the game's Twilight
  outlasts 15 s from the press plus every hold the engine counts, by 2.1–6.6
  s, so her own stop holds it (+2.03 s; test 21's entry has the windows and
  what is still longer, 2026-11-22: the clock of all her buffs, not Twilight's). Typhoeus's Hail of Arrows window, created at her
  ultimate's frame 61 inside Gilberta's and Arcane's stops: d9e5's 5th rain
  needs it held by them (test 46). Now the engine's rule for every buff
  (engine assumption `buff-in-stop`, reading `held`; `runs` is the old
  rule); it replaces the kit assumption `laevatain-twilight-own-stop`.
- Still open, the overlapping-ultimates question above.

**Why:** the engine now freezes everyone but the caster for an ultimate's
time stop (Laevatain's first 2 s, Gilberta's 1.7 s): the enemy's statuses
and Combustion ticks, all buffs and combo windows, but **not**
skill cooldowns (Endaxis's rule, from its unit tests only) or SP regen
(the logs, 2026-11-12).
**How:** time a teammate's combo cooldown with a stopwatch, from the combo
cast until its button is ready again: once with nothing else happening,
once with an ultimate with a long time stop cast during it (Laevatain's
2 s or Gilberta's 1.7 s; two operators' ultimates in the same cooldown
make the difference clearer). The same length means cooldowns run during
the time stop (engine); about 2 s (or 3.7 s with both) longer means they're
frozen. Also, in a video: is the SP bar (not full) visibly higher at the
animation's end than at its start (regen runs: about a twentieth of the
bar over 2 s), or unchanged (frozen, engine)?

Two ultimates pressed together (since 2026-10-26): round 124 reads from the
logs that the second one starts when the first one's cinematic has ended
([ultimate-in-stop](design/assumptions.md#ultimate-in-stop)). All pairs but
one fit that; 2ca3's Kay and Typhoeus at 15.8 s are 1.1 s short of the time
it needs. **Investigated:** round 124, every pair by hand; that log has more
time stops nobody explains, so it doesn't settle it. A video of two ready
ultimates pressed as fast as possible would: does the second one's cinematic
begin while the first one's still plays, and is a press made during the
first one kept or ignored?

The caster's own buffs are a second question. The engine freezes them too
(only the caster's hits and action are exempt), but the data exempts the
caster from its own time stops and slow-downs, and one Estella log fits
neither rule cleanly. (Since 2026-11-18 the engine holds Laevatain's
Twilight by her own stop too, from the logs: about 17 s from the press.) It decides up to 2 s of Twilight per ultimate and up to
1.8 s of Estella's team-wide Physical Susceptibility (+15%) per ultimate:
- Laevatain: time Twilight from pressing the ultimate to its end, with
  only basic attacks (test 17's baseline): about 15 s means her own time
  stop doesn't freeze Twilight (her kit), about 17 s means it does. Her
  combo's 0.6 s slow-down is too short to see on its own; test 21 covers
  the combo.
- Estella (P1+): combo on a Solidified enemy, her ultimate right after,
  and time the Physical Susceptibility icon from the combo hit: about 9 s
  means her own time stop doesn't freeze it, about 10.8 s means it does
  (1.8 s apart: a video is safer than a stopwatch).

### <a id="test-19"></a>19. What Haste speeds up (not testable by hand; decided by the logs, 2026-11-16: not attacks)

**Not testable by hand (the owner, 2026-11-16):** too hard to record accurately without special tools. The logs decide it instead where they can (in-game-tests-log-triage.md); the engine's interim above stays until then.

**What the logs decided (2026-11-16): Haste doesn't speed up attacks.** In
the 12 Si fights with an Inksoul-path burst (34 bursts; Si at full
promotion, so 30%), the 111 basic-attack steps (attack k to k+1) of 12
operators that fall in the 5 s after a burst are 0.995× as far apart as
the same operator's same steps elsewhere in that fight (bootstrap 95%
0.95–1.02; at 30% they'd be 0.77×, at 15% 0.87×); the window shifted 1 s
earlier gives 0.997. Multi-hit casts' hit spreads under it: 1.07× (34
casts). So the engine no longer plays hasted casts faster (2026-11-16);
Haste is taken as movement speed, which isn't modelled. Cooldowns: too few
combos inside a 5 s window to tell; the engine leaves them unchanged.
**The owner (2026-11-17):** has never noticed Haste in play and would
notice if it made attacks faster, which agrees with the logs.

**Why:** Si's talent gives the team Haste (`ratio_speed` 15% / 30%) for
5 s after her Inksoul ends. The data says only "speed +x" (attribute 92);
the engine assumes it plays skills faster (hits, cancel windows, the
locked part) but not cooldowns. Nobody's simulator models it yet.
**How:** a phone video. While the Haste icon is up (5 s), keep pressing a
teammate's basic attack, and count its damage numbers; then count them in
5 s of the same chain without Haste. About 15% / 30% more numbers (e.g. 13
instead of 10 at 30%) means Haste speeds up skills; the same count means it
doesn't. (Timing one chain wouldn't work: 15% of a chain is under a
second.) Cooldowns: at 30% only, start a teammate's combo cooldown just as
the Haste begins and time it with a stopwatch against one without Haste:
about 1.5 s shorter if Haste speeds up cooldowns too (the engine says no);
at 15% the difference (0.75 s) is too small to see.

### <a id="test-20"></a>20. Laevatain's battle-skill multipliers (decided by the logs, 2026-11-13: the owner to confirm the change)

**Decided by the logs (sonnet, 9 logs, each hit under both readings):**
the data's reading fits, the kit's (Zero Sanity's game-~1.1 values) none.
Enhanced hits 1–2 without `ratio`: 12 of 12 exact in e989 (P5), 3440
(P3), 064b (P2), the kit's ×0.57–0.83. Empowered extra = `atk_scale_3 ×
ratio`: 6 exact in e989, 3440, 064b, 6339, the kit's ×0.72–0.82. 0206
fits neither but is nearer the data on hits 1–2 and 6 of 7 extras; 458b
and 012a are P0 (ratio 1, no difference). db87, which had pointed the
other way, has a ×1.3 on its 8 hits under buff_wpn_sword_0006_valid in
both readings (the extra too, which reads `ratio` either way): a separate
factor. No in-game run needed unless you want to confirm.


**Why:** the empowered battle skill's extra hit is her largest hit. The
data multiplies it by `ratio` (1.2 from P1); Zero Sanity's in-game number
fits `extra_scaling` instead (1.5 from P3), and the kit follows Zero
Sanity. At P5 that's 46,040 against 57,552 in Zero Sanity's build: 25%
of the hit. The reverse question is on the enhanced battle skill's first
two hits in Twilight: the kit multiplies them by `ratio` (×1.2), the data
doesn't.
**How:** on a training dummy, no crits. With 4 Melting Flame, cast the
battle skill and compare the extra hit with the same cast's explosion. At
skill level 12 the extra hit should be 5.5× the explosion at P0; 6.6×
(×1.2) means the data is right; 8.25× (×1.5) at P3+ means Zero Sanity is.
Then, in Twilight with the Scorching Heart icon off, compare the enhanced
battle skill's first hit with a plain battle skill's explosion from just
before the ultimate: about 2.8× means `ratio` applies (kit), about 2.4×
means it doesn't (data).

### <a id="test-21"></a>21. Twilight's length with combos and cut-short battle skills (partly decided by the logs, 2026-11-18: Twilight runs longer than the model; the cut-short case isn't in any log)

**Partly decided by the logs (2026-11-18):** the 22 Twilight windows in 18 logs, each
bracketed by her last enhanced cast and her first plain cast after it (the placed casts),
against the replay's Twilight (`efsim zmdlogs replay --kit-buff chr_0016_laevat:twilight`).
Two placement fixes first: her ultimate's cast event comes at the end of her 2.03 s stop
in nearly every log (the last hit before it 2.0–2.9 s earlier), and the replay now starts
the ultimate 2.03 s before it in 17 of the 22 (11 before; castassembly.ts `loggedCastStart`:
another's hit within 0.5 s after the event, not only at it, says the stop ended there);
and a window's holds are counted with Twilight long enough not to end early (an early end drops the later combos' and pauses' holds). Then, in the 7 closed
windows (458b ×2, f879 ×2, c83c, e49e, 0206), the game's Twilight is longer than 15 s from
the press plus every hold the engine counts (her battle skills' pauses, her combos' 1.9 s,
others' stops) by 2.1–6.6 s in all 7: her own ultimate's stop holds Twilight too (test
18's entry, now the engine's rule). With that, it is still 0.1–4.6 s short in all 7 and
never too long (458b 0.6–2.6 and 1.8–2.4 s, f879 0.1–1.2 and 1.8–2.5 s, c83c 3.1–4.6 s,
0206 2.2–2.7 s, e49e 0.6–1.6 s with its first combo, logged at 54.86 s before the
ultimate, left out: the replay counts it inside). No single further term fits all seven: a constant, show_weapon's 16 s, the
battle skill's full 115-frame pause (no skips: four windows would end after the log's
first plain cast) or a smaller combo hold each leave some windows outside their brackets.
**What the rest is (2026-11-22): not Twilight's.** Her weapon's 20 s Forgeborn Scathe buff,
created by the same ultimate and listed on her hits, has none of Twilight's own pauses and
runs past the replay by about as much in the same windows (0.9–2.8 s in the closed ones;
458b 156.3 s 0.9–1.3, c83c 1.7–2.8, f879 45.4 s 1.3–2.3): Twilight less Forgeborn contains 0
in five of nine windows and misses it by 0.09–0.43 s in four, both ways. So the model of
Twilight itself (her stop, the combo's 1.9 s, the battle skill's pause with skips) holds; the
excess is her buffs' clock in those windows (holds the log can't show: perfect dodges' world
slow-down, pauses), open-problems "Laevatain's Twilight runs longer than its model" (the
table, and each term ruled out). The kit stays; kit assumption `laevatain-twilight-clock`
(reading `forgeborn`, +1.8 s) shows what rides on it. Nothing here for the owner to time. The
cut-short case (a combo pressed during her enhanced battle skill, ending its pause) isn't
in any log: her combos come 2.1–3.5 s after an enhanced battle skill (17 cases), after its
2.13 s pause. That half stays the test below; a log of it would decide it too.
**Round 53 (2026-12-06):** with the replay's placed hidden holds, Forgeborn now ends with the
replay in 8 of those 10 logs, and Twilight's 14 closed windows scatter about ±1.5 s both ways
around the model (best constant 17.39 s against 17.03 s); no rule of which stops hold it fits
better (open-problems, the Twilight section's round 53). The first two timings below (no
skills; one combo) would say whether the scatter is her own holds or the logs' placement.

**Why:** Twilight is her highest-damage state. The engine holds its timer
for 1.9 s per combo cast (it reads the data's re-created buff as "add
time"), and for an enhanced battle skill's pause only until the skill
ends (her kit since 2026-10-18): a combo that cuts the skill short ends the
pause too, as the data says (otherwise up to about 3 s too much Twilight
each time).
**How:** time Twilight from her ultimate to its end (the icon, or when
enhanced attacks stop): once with no battle skills or combos (15 s
expected); once with one combo in it (about 16.9 s if the engine is
right); once with an enhanced battle skill cancelled by her combo at once.
If the last one is as long as the combo alone, the pause ends with the
skill (data, and the engine); if it's about 3 s longer, it doesn't.

### <a id="test-22"></a>22. Scorching Heart's 20 s (decided by the logs, 2026-11-18: a capped gain doesn't restart it, as the engine has; don't ask)

**Decided by the logs (2026-11-18):** first, what a listed effect's `since` is: the
latest (re)application, not the first. Scorching Heart's `since` moves to each new
start the replay has (458b 67.94, 90.90, 108.64 … s, each within 20 ms of the replay's
window start), and in f879 at 92.49 s it moves while the old instance, from 84.11 s, had
12 s left: the re-creation shows. Then the test: at each empowered battle skill outside
Twilight, the explosion's Melting Flame comes while she is at 4 (a capped gain). In 25
such casts with Scorching Heart listed on her hits between the explosion and the extra
hit (13 logs), `since` stays at the earlier start every time (458b 70.95 s: since 67.94;
f879 19.01 s: 15.47; c83c, e989, 2b01, 3440, e49e, 0206, 064b, 012a, 7b54, 9c0b, f978); never
at the gain. Two lanes that changed `since` around a cast (79cc 31.5 s, c83c 36.8 s)
changed it before the cast's first hit, at a new reach of 4. So a capped gain doesn't
restart the 20 s. The replay's windows (no restart) against the listing lanes: 41 end
where the log's lane does, 4 short by 0.2–1.05 s (458b 38.14 and 174.21 s, f879 15.47 s,
e49e 11.32 s: open-problems "Laevatain's Twilight"), the rest off where the replay's
Melting Flame count runs out of step (0206, 064b, 2b01, c83c 51.9 s, f879 92.5 s, 6339,
7b54).

**Why:** on reaching 4 Melting Flame her damage ignores 20 Heat RES (talent
level 2) for 20 s. The engine starts the window only when she reaches 4,
and again when she reaches 4 anew after spending them; a gain while
already at 4 (her empowered cast's own explosion) doesn't restart it.
That fits Zero Sanity's in-game extra hit (57,552, no RES ignore), but
the data only says "on a stack change": up to 20 s more of the RES ignore
per empowered cast if a capped gain counts.
**How:** reach 4 Melting Flame, wait 15 s, then cast the empowered battle
skill. Watch the Scorching Heart icon: does its 20 s start again, or does
it end about 5 s later as before? (Or: reach 4, wait 25 s, cast the
empowered battle skill: does the icon come back?)

### <a id="test-23"></a>23. Laevatain's P1 SP (optional confirmation, if you have Laevatain at P1+)

**Why:** the data gives P1's +20 SP only on the empowered extra hit, so a
plain battle skill gives none. The engine follows the data.
**How:** the game shows no SP number, so look for a jump instead, in a
phone video with the SP bar not full. After a battle skill the bar drops a
third and SP regen pauses (about 0.5 s), then fills smoothly.
With 4 Melting Flame: does the bar jump up by about a fifteenth (20 of
300) at the moment the big extra hit lands? Then a plain battle skill: no
jump expected anywhere. If the jump is too small to see, leave this one:
the data settles it.

### <a id="test-24"></a>24. Heat absorption by Final Strike and Finisher (optional confirmation, if you have Laevatain)

**Why:** her talent absorbs Heat Infliction from the enemy for Melting
Flame when a Final Strike or a Finisher hits. The data agrees, and her
new kit does both (a finisher's two landings 37 frames apart can both
absorb, past the 1 s cooldown); worth up to 4 Melting Flame per stagger
(one empowered battle skill). The engine takes only what's missing to
reach 4.
**How:** (1) with 3 Melting Flame and 3 Heat stacks on the dummy, land one
Final Strike: 4 Melting Flame and 2 Heat stacks should be left. (2) On a
Staggered enemy with Heat Infliction on it, use any operator's finisher:
does Laevatain's Melting Flame go up?

### <a id="test-25"></a>25. Liino's weapon stacks on each teammate (decided by the logs, 2026-11-27: 4 each, overheals count; don't ask)

**Decided by the logs (2026-11-13, restated 2026-11-18): 4 per teammate,
whoever heals.** In 18 Liino logs (~4,500 teammates' hits with the
engine's 4 layers) the damage fits a cap of 4 per recipient, shared by
every heal of hers; the listing's counts of up to 13 are a habit of the
log (stackingType-11 buffs are over-listed alike). Layers rise within 4 s
of her heals and end 20 s later (median 19.9 s). How often: with her heals,
as the engine has (open-problems.md, "Liino's weapon").
**Re-checked by value (2026-11-27):** 19 Liino logs, 6,500 teammates' hits
listing 1–13 entries: the value implies min(entries, 4) layers for every
count (entries 9: 369 of 412 hits imply 4, 2 imply 9; entries 5–13 together
3,097 of 3,434 imply exactly 4); entries listed 20–35 s after their `since`
still count (the buff clock's holds). **Overheals count (2026-11-27):** in
six logs Liino's stance heals before the fight's first logged hit, when
nobody has been hit yet (the team at full HP): 1cd1 three heals by 11.0 s,
Typhoeus and Arcane a layer at each, and Typhoeus's hits from 11.95 s carry
the 3 by value; 9c6e Typhoeus 2 by 8.5 s, 2 by value; multi-target 4bfe
4 of 4 listed on Typhoeus and Perlica; 9847 Avywenna and Perlica 2 by
6.85 s. The teammates a heal misses there are misses at full HP too
(1cd1's Ardelia 1 of 3, 4bfe's Arcane 1 of 4 listed; 9847's Gilberta none
to 20 s, c6d8's Arcane none to 25 s, by value): the
soundwave's reach (positions, not logged), not HP. Nothing left for the
game.

**Why:** when her skills heal a teammate, that teammate gets ATK +9.8%
(weapon level 9) for 20 s, up to 4 stacks. The engine gives each teammate
its own 4 (up to +39% each), one per heal of hers that reaches them (her
3 s soundwave in Vocalist Stance, her combo's heal of the controlled
operator, her ultimate's heals), overheals included. One log already shows
9 stacks on three teammates at once, so "4 each" is likely; what's left is
how they build up. This is her loadout's largest damage effect.
**How (not needed now):** Liino and three teammates at full HP. Cast her
battle skill and watch for 15 s: does each teammate's ATK icon count up on
its own, to 4 each? Does it count up while they're at full HP (does an
overheal count)? How often does it rise: every 3 s soundwave, or only when
the teammate is near her?

### <a id="test-26"></a>26. What fires Liino's volley (decided by the data and the logs, 2026-11-18: a plain 10 s timer; don't ask)

**Decided by the logs (2026-11-18): a 10 s timer from the battle skill's
frame 45, no reaction needed.** The data: buff
spelllnfliction_extraattack ticks every `atk_trigger` (10 s), the first at
once, and launches the volley at a marked enemy within 20 m; its tick's
reaction check (CheckBuffIdInContext spelllnfliction_hit) has `isEnable
false` (`efsim gamedata tree` printed disabled actions as live until
2026-11-18). The logs agree: 103 volleys in 24 Liino logs come 10.0–11.7 s
of world time apart, also with no time stop between (1d91 11.29, 4bfe
10.70, 8915 11.67, a7a7 10.02, c6d8 10.70 s); a stance's first comes 1.6–2.4
s after its first projectile (the kit: 1.9 s) with no reaction before it
(9090's first, before any reaction; its 15.2 s one with none in the 2 s
before). Neither the engine's old reading (a reaction, then 10 s) nor the
other one below (a tick that fires only after a reaction). The kit now
ticks every 10 s; the replay takes each tick from its logged volley, as
the game's clock for it runs ~5% slower than world time
(open-problems.md, "Liino's volleys").

**Why (2026-10):** in Vocalist Stance, an Arts Reaction near her fires a volley (six
small Electric hits, 1.2 × ATK in all, 1.44 at P5), at most once per 10 s.
The engine fires it at the reaction, then waits 10 s. The other reading:
a 10 s tick from the cast that fires only if a reaction happened shortly
before. The two give different numbers of volleys, and at different times.
**How:** Liino plus two teammates who apply different Arts Inflictions.
Cast her battle skill, then let nobody attack for 12 s: do any volleys
appear? (If yes, it's a plain 10 s timer.) Next, trigger one Arts
Reaction: does a volley follow within about a second (engine), or only at
the next 10 s mark after the cast (tick)? Trigger a second reaction 3 s
later: no volley is expected.

### <a id="test-27"></a>27. Liino's combo and energy during Cosmovoice (partly decided by the logs: she can use a combo lit before it, none lights in it; left: energy and acting after it; ready, if you have Liino)

**Decided by the logs (2026-11-18): she can use her combo in Cosmovoice.** d774
logs it at 22.23 and 22.47 s, 7.6 s into her ultimate, under the name of
the Cosmovoice variant (buff_chr_0035_liino_comboskill_ultskill_hit, which
the data runs only during Cosmovoice); both hits match the engine plainly,
and the stance's beats go on after it. One instance (the re-triage's five
counted combos after a repeat of the ultimate's event, not inside one).
**Rounds 59 and 124:** that combo's window came from Zhuang Fangyi's reaction at
8.90 s, in Vocalist Stance before the ultimate, and was still up at the
press; a reaction in Cosmovoice lights none ([test 129](#test-129)).
**Left for the game:** the energy block (1 s or the whole 15 s: energy
isn't logged) and whether she can basic attack or swap right after that
combo (inputs; d774's Liino did neither). Ask only these two.

**Why:** the engine blocks her energy for all 15 s of Cosmovoice,
the likely reading of the data, though the block buff's own duration says
1 s. That decides
whether her 20-energy combo during Cosmovoice counts toward her next
ultimate.
**How:** have a teammate cause a reaction in Vocalist Stance, so her combo
icon is up, then cast her ultimate and right after it the combo:
does her ultimate gauge rise at once (block
of about 1 s), or only after Cosmovoice ends (about 15 s)? Also, right
after that combo, can she basic attack or swap at once? The data runs the
combo beside the ultimate's action, so the engine says no: she stays in
the ultimate until it ends.

### <a id="test-28"></a>28. What Liino can do in Vocalist Stance (ready, if you have Liino; lower priority)

**Why:** the data blocks her skills for the first 3 s after her battle
skill (and 2 s at Cosmovoice's start); the engine follows that block (as
with Gilberta, test 15) and holds her ultimate too. In the stance's action
(and after a combo in it) the engine lets her cast only End Stance, her
combo and her ultimate until the stance ends. After End Stance from
Vocalist it puts her battle skill on a 3 s cooldown. Small for damage;
it's about which rotations are legal.
**How:** with Liino controlled in Vocalist Stance: (a) does a basic attack
come out? (b) In the first 3 s after the battle skill, can you cast End
Stance or her combo, or does it wait until about 3 s? (c) Right after her
combo, can she basic attack? (d) After End Stance from Vocalist, how long
until her battle skill can be cast again? The data says 3 s (the first
report said 5). (e) After End Stance from Vocalist, how long does the
team's ATK buff icon stay? The data says 5 s more (atkup_finishtime); one
log suggests under 2 s.
**Checked against the logs (2026-11-18): none of it is decided.** (a):
her 10 basic-attack strings in 8 logs all fall between stances (no beat
event in the 6 s before, no stance ATK listed on the first hit, a new
stance after), so players don't attack in the stance, which fits the
engine but doesn't show the game forbids it. (b)–(d) are inputs and
cooldowns. (e): no log records an End Stance press, and the one stance
end with teammates' hits after it (0eef) has no linger
(open-problems.md, "Liino's stance ATK ends early"). Still for the game.

### <a id="test-29"></a>29. Do sub-skills count as a battle skill? (ready, if you have Si, Liino or Mi Fu)

**Why:** Si's Initial and Final Stroke and Liino's End Stance are
battle-type skills in the data, but not the main battle skill. The engine
counts them as battle-skill casts for everything: Type 50 Yinglung's
stacks (up to 2 too many per Si cycle, +20% combo DMG each), Link (used
up by a hitless stroke, losing ×1.2–1.5 on the real battle skill or
ultimate; see test 8), and Liino's talent-2 SP.
**How:**
- Si wearing 3 Type 50 Yinglung pieces: cast her battle skill, Initial
  Stroke, Final Stroke, then read the Yinglung's Edge stacks: 1 means the
  strokes don't count, 3 means they do.
- After Camille's or Lifeng's combo (Link up; see test 8), cast Si's
  Initial Stroke: is Link used up?
- Liino: with Link up, cast End Stance, then her battle skill: does the
  battle skill still get the Link bonus? And after her combo (talent 2
  active), cast End Stance: is Starry Boost used up (its icon gone)? Its
  SP (5 in the data) is too small to see on the SP bar, so the icon is
  the sign. And in Vocalist Stance, cast
  her combo: when the stance's action resumes after it (the game casts it
  by itself), is Starry Boost used up?
- Typhoeus's part is decided by the logs (2026-12-01; don't ask): her
  hover's idle and end steps (floating_loop / floating_end, cast by her
  skills themselves) don't trigger Umbra of Frigid Eventide's battle-skill
  buffs. pending/zmdlogs-2ca3fd1b7041 has her ultimate's hover at
  16.2–31.6 s with no battle skill before 61.1 s, and no hit of hers lists
  the weapon's Arts Intensity or Arts DMG until 61.28 s (her hits there fit
  the listing without them); the kit's trigger now takes only casts the
  player makes (`followUp: false`, as Liino's Starry Boost).
- Mi Fu (optional; batch 4, her row 37): Trail and Mangle is a
  battle-type sub-skill too. After Camille's or Lifeng's combo (Link up),
  cast Trail and Mangle from the state her combo or ultimate leaves (not
  right after Cloudtrapper, which would use the Link itself): is Link used
  up? Engine: yes.

### <a id="test-30"></a>30. Arcane's talent-1 Susceptibility duration (decided by the logs, 2026-11-18: 10 s; don't ask)

**Decided by the logs (2026-11-18):** 10 s from the ultimate's hit (the
ultimate's own stop comes before the hit), as the engine has it, not 20 s.
Her listed Nature and Cryo Susceptibility whose `since` is an ultimate's
hit (55 windows in the 29 verified and pending logs that list it): of the windows
neither a refresh nor the fight's end cuts, the tightly bracketed ones end
10.4–10.6 s (9090 at 131.6 s; the replay 10.4 s), 10.8–10.9 s (3aa6 at
87.2 s), 11.2–11.6 s (c6d8), 11.7–11.8 s (9c0b at 16.9 s) and 14.9–15.1 s
(f978, with ultimates' stops in it; the replay 14.97 s) after the hit; none
lasts 20 s plus its stops. The engine's end and the log's differ by −1.1
to +3 s in some windows (c83c at 32.3 s +2.9 s, fc63 at 84.1 s ≥ +2.5 s,
9c0b at 31.5 s −0.7 to −1.1 s): what holds an enemy's timers (her
Imprisonment, combos' slow-downs; tests 37 and 110), not the duration.

**Why (optional confirmation):** in WILL mode her ultimates give the
enemy Nature and Cryo Susceptibility (up to 12.8%, +7% at P5). A closer
read of the data says 10 s: the ultimates take the talent buff's
`duration` into their own `duration_vul`. One log has it still on 10.9 s
after the hit, which fits 10 s plus the time stop.
**How:** Will > Intellect, her ultimate on a dummy: time the Nature
Susceptibility icon from the ultimate's hit. About 10 s or 20 s, plus the
ultimate's 1.6 s time stop if it's frozen.

### <a id="test-31"></a>31. Finishers inside Arcane's array (decided by the logs, 2026-11-18: yes; don't ask)

**Decided by the logs (2026-11-18):** a finisher by the controlled
operator inside the array is a Cluster Strike: four lasers (and the
energy). Five laser clusters follow a finisher with no Final Strike near
(pending 00ae 61.60 → 62.02 s, 4d60 57.21 → 57.59, a7a7 49.92 → 50.35,
multi-target 2b01 110.36 → 110.79 and c516 49.68 → 50.10), each four
lasers about 0.4 s after the finisher's first hit, the finisher path's
frames 12/16/20/24 (4d60: logged 57.59 / 57.70 / 57.89 / 57.98, the
replay 57.60 / 57.73 / 57.87 / 58.00). The engine already had this half
(trigger `cluster_strike_finisher`, Arcane's kit; the text below was
stale): its replay lands all four lasers of all five clusters. A finisher
and a Final Strike at the same moment give one strike, not two (b6aa
46.63 s: Arcane's attack 5 and Si's finisher, four lasers at 47.05–47.40,
the finisher path's frames). Left: only the 8 SP of her own finisher,
which no log records (a fortieth of the bar; not testable by hand). Seen
with `efsim zmdlogs replay <fixture>` (the laser and power_attack lines).

**Why:** in the data, Cluster Strike (four lasers and half her energy)
comes from a Final Strike by the controlled operator or from a finisher.
The engine has only the Final Strike half, so rotations that stagger and
finish inside the array lose lasers and the route to her second ultimate
(14.4 × ATK in INT).
**How:** inside her array, stagger the enemy and finish it with the
controlled operator: do the four lasers come?
**Not testable by hand:** whether a finisher and a Final Strike within
0.4 s count once or twice (the inputs can't be timed that closely; at most
four lasers once per stagger), and whether her own finisher gives 8 SP
beyond the enemy's finisher SP (a data default no action reads; her kit
now gives none). 8 SP is a fortieth of the bar, about 1 s of regen per
stagger, too small to see.

### <a id="test-32"></a>32. Gloompurge Arcana window (done: answered by the data and the logs, 2026-12-04)

**Answered (round 43, resources):** ultimate_skill2's frames 0–3 run
FinishBuffAdvanced (finishAll) on buff_chr_0032_lizhiyan_ultimate_skill_listener
and its _layer: casting the second ultimate ends the window, its energy
block and its clear at once, and her bar refills from the cast (the kit's
`ult2_ends_arcana`). The logs agree: with the window kept its 10 s, 11 of
her later ultimates were short in the replay (fc63 82.57 s at 56.6 of 100);
with it ended at the cast fc63's has 100.4 and 6a02's 74.50 s 104.1, the
players pressing at a full bar. The button's 10 s without a cast stays the
data's ChangeSkillAction.

**Why:** after her second Cluster Strike, her second ultimate is castable
in a 10 s window. The engine keeps it 10 s. Whether casting it early ends
the window (and so frees her energy to refill) is unknown; it moves her
next ultimate.
**How:** after the second Cluster Strike, how long does the second
ultimate's button stay (10 s expected)? Then cast it early: does her energy
bar start refilling right after, or only when the 10 s are over?

### <a id="test-33"></a>33. Arcane's WILL combo: the element of the touch's stack (ready, if you have Arcane)

**Partly answered (2026-11-12, by the logs):** with no infliction on the
enemy at the touch, it still applies one: the element the reaction that
opened the window consumed (Cryst after a Nature-onto-Cryst Corrosion; in
21 of 94 touches in 30 logs a later hit consumes it, e.g. Rossi's combo
at 1.5–1.7× in 9a80, 3f78, 4a64, 489c). The engine now does that
(`element: "window"`). Earlier (2026-10-28): the bursts credited to her
1–1.5 s after the touch are the touch's own, after the standard 1 s
burst delay plus time stops.

**Why:** in WILL mode her combo's touch adds a stack of an Arts element.
The data switches on `EntityBB_consumed_type`, which the game sets: the
engine takes the latest event that opened (or would have opened) her
window. (2026-11-24: the replay's wrong bursts after her touch that the
kit-buff round pointed here were her burst's clock, her own ultimate's
stop holding it, fixed from the logs; none left depends on the element:
docs/open-problems.md, "Arcane's Will burst buff". Lower priority now.) No log has a touch where the enemy's infliction differs from that
event's element, so which one wins then is open: one burst (1.6 × her
ATK) more or less. (2026-11-25: one single-target log, fc63, says the
other way for a reaction opener: after her Nature onto Perlica's
Electric (Corrosion), the enemy had Nature after her touch, not
Electric; 9a80's touches fit the consumed element better. Engine
assumption `window-reaction`. The simpler test below now decides it.
2026-11-26: 9a80's and fc63's openers are the same kind, her own Nature
forming Corrosion, so no log tells the two apart by the reaction.
2026-12-01: the 13 game-1.7 logs with Arcane don't decide it either. One
of them, e30b, has two touches after the same kind of Corrosion: the first
gave Cryo, the second Nature; the first's window also had a teammate's
Cryo hit before the Corrosion. So "the window's first opener" is a third
candidate, and the test below asks exactly that. 2026-12-02, round 31: the logs rule "the first opener" out (489c,
c627: windows refreshed by a later Cryo, the touch Cryo), and fit best "what last opened or refreshed the window
before her press, a reaction giving the element it applied" (engine reading `window-reaction` `press`), all but one
touch whose reaction landed in the same instant as her press; not the default yet. So the simpler case below is the
one that decides: after a reaction, consumed or applied element. 2026-12-02, round 32: 543f asks one more thing, an
event while her combo is on cooldown: the log needs Nature from her 32.18 s touch (her 35.46 s Nature burst), while
the last event that opened her window was a Cryo at 11.73 s; the Nature-onto-Cryo Corrosion at 30.02 s came 1.5 s
before her cooldown ended. The engine counts no event the cooldown kept out (1cd1 says so for a Nature 1.6 s before a
press); if the touch took the latest event even then, 543f fits. 2026-12-02, round 34: it does fit, but only with the
reaction's applied element: taking the latest event the cooldown kept out, 543f's touch gives Nature under `press`
and its chain lands as logged, while under the consumed element it gives Cryo and the replay makes a Corrosion the log
hasn't. One more fight for "applied", e30b's first touch still against it; the simpler case below decides. 2026-12-03,
round 36: the 15 logs of the 2026-12-03 refresh, Arcane in all of them, don't decide it either: `press` against the
default reads c28e plain 549 → 739 but its total −2.3 → −5.6%, and beff plain 658 → 483, −1.5 → −7.0%; plain `applied`
is worse in three (beff, 6a02, c7dd). 2026-12-03, round 37: the three apart fit one rule, "the last opener before
the press; a reaction gives the element it applied, but one at the press's own instant the infliction it consumed"
(beff 68.85 s and e30b 11.25 s: Corrosion at the press's ms, the touch Cryo; c28e 80.13 s: its press 226 ms after the
Corrosion, the touch Nature); measured over every log it is better (development plain 84.9 → 86.0%), held back for the
lead (docs/tried/2026-12-03-window-reaction-same-instant.diff). 2026-12-03, round 38: adopted as the engine's default
(`window-reaction` `press`, a reaction within 10 frames of the placed cast giving the infliction it consumed). The
instant's bound isn't the press's logged ms: 6a02's touch gave Cryo with her press logged 510 ms after the Corrosion,
2495's its own Cryo with the press at the Solidification's ms; 17 presses in 15 logs sit 1–9 frames (consumed) or
17–42 frames (applied) after their reaction, by the replay's placement from the touch. Two things only the screen
shows would settle it: the simpler case below (a reaction well before the press: applied, the engine says), and the
same with her combo pressed the instant the reaction's number shows (consumed, the engine says). Still ready.)
**How:** Will > Intellect. A teammate applies Cryo (opening the window),
then a Heat hit consumes it (Solidification: the enemy now has none),
then a third teammate applies Electric (a new infliction, which opens the
window again), then Arcane's combo: does the touch apply Electric (the
latest; engine), Cryo (the first opener), or nothing? About 1 s after the
touch, an Electric burst number means Electric. Simpler (the case the
logs show): Cryo, then the Heat hit, then her combo: a Cryo icon on the
enemy after the touch confirms the consumed element.

### <a id="test-34"></a>34. Arcane's INT combo without the battle skill (ready, if you have Arcane; lower priority)

**Why:** when her INT Imprisonment ends on its own (one explosion), the
next battle skill on that enemy gives SP and a second explosion. The data
suggests no lasers then (the clone that fires them is gone); the engine
gives none.
**How:** Intellect ≥ Will. Combo, let Imprisonment end (one explosion),
then her battle skill on the same enemy within a few seconds: does a
second explosion appear, and lasers? Does the SP bar jump up by about a
tenth (30 SP) at its hit, after the third the battle skill spent?

### <a id="test-35"></a>35. Combo windows opened by a reaction (ready, if you have Gilberta, Arcane or Wulfgard)

**Why:** two open questions about the same moment. Gilberta's combo opens
on any Arts Reaction; the engine also opens it when her own battle skill
causes the reaction. Arcane's combo opens on an infliction; the engine
counts an infliction that turns into a reaction at once (since 2026-10-22, the owner's reading). Each is
one combo more or less per such reaction.
**How:** a Heat teammate applies Heat Infliction to a dummy; then a Nature
hit forms Corrosion (Gilberta's battle skill explosion if you have her,
otherwise any Nature skill). Is Gilberta's combo button lit? Is Arcane's
(both INT and WILL modes, if you can)?

With Wulfgard (optional; batch 3, Wulfgard W4): his combo opens when an
Arts Infliction is applied; the engine counts one that forms a
reaction at once (as for Arcane). A teammate applies a non-Heat infliction
(his combo lights); wait about 7 s until the button goes dark again (the
window is 6 s; the infliction lasts 20 s); then a second teammate applies
a different element, forming a reaction. Does Wulfgard's combo light up?
Engine: no.

### <a id="test-36"></a>36. Cooldowns cut by a percentage (the Typhoeus part answered by the owner, 2026-12-19: one shared cooldown; the rest ready, if you have Da Pan; Arcane's part needs P5, not the owner's)

**Answered, the Typhoeus part (the owner, 2026-12-19):** "the game only shows one combo cooldown bar per operator."
Her ground and aerial combos sit in one combo slot (the hover swaps the slot's skill) under one bar, so a cast of
either puts both on her full cooldown: the engine's reading (both combos in the kit's `cooldownGroup: "combo"`, and
1.0 read as "set to 100% of full"). Nothing changes. The question of what the fraction means stays open for Arcane's
P5 (30%) and Da Pan's Prep Ingredients (40%), below.

**Why:** one data action sets a cooldown by a fraction, and its meaning is
unclear. Arcane's P5: casting her second ultimate in WILL mode cuts her
combo cooldown by 30%: 5.4 s off the full 18 s, 30% of what's left, or
"set to 30% of full"? Typhoeus's two combos use the same action with 1.0
for their shared cooldown, which only works as "set to 100% of full".
That's about one earlier Arcane combo per second ultimate.
**How:**
- Typhoeus: cast one of her combos, then look at the other: is it on the
  full cooldown too (engine)?
- Arcane at P5, Will > Intellect: cast her combo and start a stopwatch;
  cast the second ultimate about 5–6 s later; stop when the combo is ready
  again. About 12.6 s means 5.4 s off; about 14.3 s, 30% off what was left;
  about 11 s, set to 5.4 s left; 18 s, no cut. (Casting the ultimate at
  5–6 s keeps the four readings at least 1.5 s apart.) Repeat with
  Intellect ≥ Will (data: no cut, 18 s).
- Da Pan with talent 2 (optional; batch 3, Da Pan C): his ultimate's Prep
  Ingredients cuts his combo cooldown by 40% when the combo hits. Cast his
  ultimate, then his combo (the ultimate's two forced statuses help reach
  4 Vulnerable stacks), and time from the combo's cast until it's ready
  again. 40% of the full 19 s off (engine): about 11.4 s; set to 40% of
  full: about 8.4 s; no cut: 19 s. (40% of what's left gives about
  11.7 s, too close to 11.4 s; the Arcane part separates that one.)
  Without the ultimate first: 19 s.

### <a id="test-37"></a>37. Enemy timers while Imprisoned or Immobilized (ready, if you have Last Rite or Tangtang; the Arcane part decided from the logs; the Si part is not testable by hand)

(Since 2026-10-31 the engine assumes Bosses ignore these freezes: test
104; since 2026-11-13 a freeze on a Boss still holds the freezing
operator's own debuffs, e.g. Si's Artful Intent. The parts below are
about enemies that do freeze.)

**Why:** the engine freezes every debuff on the enemy while Si's
Immobilization freezes it (1 s, 1.5 s at P1), which fits one log for
Artful Intent; not the Arts reaction statuses (Corrosion's ramp and end,
Combustion's ticks), which the logs show running on through it
(2026-11-25, engine assumption `freeze-ramp`). The data skips the freeze on control-immune enemies
(likely bosses); there the logs fit Si's own Artful Intent and Jade
Vessel's debuff held by her freeze, teammates' debuffs (Arcane's) not. Arcane's WILL
Imprisonment (6.6 s) slows the enemy's clock instead; if statuses follow
it, each combo adds about 2.5 s to every status on the enemy (Corrosion's
ramp and duration, Electrification, teammates' Susceptibility). The
engine doesn't do that yet. This may also explain part of test 4.
**The Arcane part is decided from the logs (2026-11-26): no.** The enemy's
Combustion and bleed ticks after her Imprisonment come on their period
(docs/open-problems.md "The enemy's clock"); don't run it.
**How:**
- Arcane: a teammate applies a timed status to a dummy (Electrification,
  or her own Corrosion), then Arcane's WILL combo: does the status run out
  later than without the combo, by about 2–3 s?
- Si: **not testable by hand.** The engine gives Artful Intent 20 s plus
  the Immobilization (21–21.5 s), and Jade Vessel's debuff 30 s plus the
  freezes that come after it, bosses included; teammates' debuffs are
  stretched by her freeze on ordinary enemies only. Each reading differs from the next by only 1–1.5 s on a 20–30 s
  timer, too close for a stopwatch or a phone video. Impact: 1–1.5 s of
  Artful Intent or Jade Vessel's debuff per battle skill, on bosses only.
- Last Rite (optional; batch 4, her report D): her combo freezes the
  enemy for 2 s in the data; the engine doesn't model that freeze. Run A:
  put a timed debuff of 10 s or more that isn't an Arts Infliction or an
  Arts reaction status on a dummy (not Corrosion: since 2026-11-25 the
  logs show freezes don't hold those; e.g. the Arts Susceptibility of
  Tangtang's battle skill after a combo, 15 s, as in her part below),
  then bring it to 3 Cryo stacks with teammates' hits, and
  time the debuff's icon from when it appears until it goes. Run B: the
  same, plus Last Rite's combo as soon as it lights (at 3 Cryo stacks).
  Keep everything else the same in both runs. B about 2 s longer than A:
  her freeze holds the enemy's timers. The same: it doesn't (engine). Her
  combo's cooldown is 8 s, so a 2 s freeze per combo would stretch every
  enemy timer by about a quarter.
- Tangtang (optional; batch 4, her U3): her ultimate (OLDEN STARE)
  Immobilizes the enemy for 4 s; the data stops the enemy's clock for
  it, as for Si (the engine since round 32 doesn't: below). On a dummy, her battle skill after one combo (two
  Waterspouts: an Arts Susceptibility icon, 15 s). Start a stopwatch when
  the icon appears. Run A: do nothing more; the icon goes at about 15 s.
  Run B: her ultimate right after the battle skill, without diving.
  Engine (reading `none`): about 17–18 s; under `dive` (the data) about 21–22 s (her ultimate's 2.7 s time stop, test 18, plus
  the 4 s Immobilization); about 19 s if only the Immobilization stops the
  enemy's timers; about 17–18 s if only the time stop does; 15 s if
  neither.
  The logs (rounds 31 and 32, 2026-12-02) answer the variant with a dive on
  three bosses: where a dive ends the stare after 1.2–1.4 s (9c13, 2495,
  c703), the spout Susceptibility's logged ends allow a hold of at most
  0.12, 0.51 and 0.43 s, so the stare held it not even to the dive. The
  engine now takes it as holding nothing (Tangtang's kit assumption
  `tangtang-stare-freeze`, default `none`; `dive` is the data's dilation,
  ended at the dive). Run B (no dive, on a dummy) is still open and is
  what decides it: about 17–18 s (only the time stop holds the icon) means
  `none`; about 21–22 s means the stare holds the enemy's timers on an
  enemy that can be frozen (then the bosses of those logs are immune). No
  development log has a stare without a dive.

### <a id="test-38"></a>38. Two Arts Susceptibility sources (ready, if you have Gilberta and Ardelia, or Avywenna and Antal)

**Why:** the engine adds two sources of Arts Susceptibility on one enemy.
The game may count only the larger. With both up, the team's Arts damage
is off by the smaller one (Gilberta's alone is 0.30). Estella's
Physical Susceptibility has the same open question.
**How:** Gilberta's ultimate and Ardelia's battle skill on one dummy:
read the Arts Susceptibility value (or a teammate's Arts hit) with each
alone and with both: the sum or the larger?

With Avywenna and Antal (optional; batch 3, Avywenna U6): the same
question for Electric Susceptibility. Her ultimate gives the enemy
Electric Susceptibility (talent 2: 10% for 10 s), and so does Antal's
Focus. A teammate's Electric hit (same skill, no crits) with each alone
and with both: is the gain with both the sum of the two gains (engine) or
the larger one?

### <a id="test-39"></a>39. Swordmancer's extra hit (ready, if you have 3 Swordmancer pieces, Chen with Sundering Steel, or Lifeng)

**Why:** the 3-piece set deals an extra Physical hit when the wearer
applies a Physical status, at most once per 15 s. Its scale (2.5 × ATK
assumed, with no Arts Intensity term) and what counts (Vulnerable alone
shouldn't) are unchecked.
**How:** three Swordmancer pieces on Gilberta (or any operator with a
Lift), one combo on a clean dummy. The extra Physical hit's number against
her ATK gives the scale (2.5 expected). Her combo's cooldown (17–20 s) is
longer than the set's 15 s, so each of her combos should proc; the "not
again within 15 s" part needs a wearer with two Physical statuses less
than 15 s apart (no hit expected on the second). Optionally: a
Vulnerable-only hit (no hit expected), and a Shatter by the wearer
(unknown).

The Vulnerable-only part matters beyond Swordmancer (batch 3, P1; higher
priority): Sundering Steel, Grizzled Edge, OBJ Arts Identifier and
Antal's combo listen for the same "applies a physical status" event. On
an enemy without Vulnerable, a Lift or Knock Down that isn't forced only
adds a Vulnerable stack; the engine doesn't count that as applying a
physical status. With Chen and Sundering Steel instead of Swordmancer
(batch 3, Chen C2): her battle skill on a dummy with no Vulnerable stacks.
Does the weapon's ATK buff icon appear? Then a second battle skill (now a
real Lift): 1 or 2 stacks on the icon? Engine: no icon after the first, 1
stack after the second. If it shows 1 then 2, a Vulnerable-only status
counts.

With Lifeng (optional; batch 4, her U1): her talent 2 deals an extra
Physical hit (0.5 / 1.0 × ATK by talent level, below P5) on each Knock
Down she causes. It listens to a different event from the effects above,
so the answer may differ. Her battle skill on a dummy with no Vulnerable
stacks: its Knock Down only adds a stack, so no Knock Down damage number
comes. Does a separate small Physical number (about a third of the slam's
or less) appear at the slam anyway? Engine: no. A second battle skill (now
a real Knock Down) shows it in both readings, as the control.

### <a id="test-40"></a>40. Messenger's Song (ready, if you have Gilberta; lower priority)

**Why:** her talent gives Guard, Caster and Supporter teammates Ultimate
Gain Efficiency +4% / 7% (+5% at P3); Strikers and Vanguards get nothing.
The engine applies it from the start of the fight. It sets how fast their
ultimates come.
**How:** a Guard, Caster or Supporter teammate's Ultimate Gain Efficiency
on the stat panel with and without Gilberta in the team, and the same for
a Striker or Vanguard (unchanged expected).

### <a id="test-41"></a>41. Jade Vessel's combo bonus after Si's ultimate (done: decided by the logs, 2026-11-18; don't ask)

**Decided by the logs (2026-11-18): as the engine has: her ultimate or
her Immobilization gives it, for 20 s (held by stops), and her next combo
takes it.** The bonus isn't listed, so the combo's final hit (its largest)
is the evidence: over the 86 Si combos in the verified and pending logs
where she wears Jade Vessel (`zmdlogs hits --operator`), 37 final hits
match plain with the engine's bonus on and 4 with it off. *The ultimate
alone:* 6 combos with only her ultimate since the previous combo (no
battle-skill hit, the Immobilization) match plain with it, 1.8–18.1 s
after the ultimate (458b 93.2, 172.1, 233.3 s; 79cc 52.3 s; f978 52.0 s;
c3c7 115.2 s). *Its end and its consumption:* the 4 without come after a
combo that took it (9c0b 36.8 s: 14.9 s after one, 28.9 s after her
ultimate) or long after the last source (8915 89.7 s: her battle skill
32.6 s before, no combo between; 458b 132.1 s, 4e36 38.7 s: nothing since
the previous combo); 458b 198.3 s, 24.6 s after her battle skill, fits
without it (an assumed match), and abfd 106.9 s, 21.1 s after one with a
stop between, fits with it (plain). No final hit that isn't a plain match
(44, crits allowed) fits with the bonus toggled within 0.4%, so nothing
says the engine has it at the wrong combo. The owner's two-step test
would show the same.

**Why:** the weapon's next-combo DMG bonus (+25–70% by level) comes from
Immobilization and from the wielder's ultimate, for 20 s, and only on the
next combo. The engine now follows the data; the old kit had it always on.
**How:** cast only her ultimate (no battle skill), wait 10 s, then cast
her combo: its slashes should carry the bonus. Again, waiting 25 s
instead: they shouldn't.

### <a id="test-42"></a>42. Typhoeus's hover end and stack lifetime (answered 2026-11-15)

**Why:** the data ends her hover about 1.9 s after shots 1–3 (1.5 s after
shot 4) if you give no input, and her new kit does the same; until then
the engine kept the floating shots, floating combo and P1's ATK +18% on
after a short hover. Separately, her Signs and arrows may expire after
24 s held. 2026-11-15 (the Typhoeus, Arcane, Liino, Perlica team): logs
9090 and 1cd1 keep her hover's ATK listed, and the damage fits it, 3–8 s
past the point where the engine's idle hover ends after her last logged
shot (open-problems "Typhoeus's hover outlasts her logged shots"): either
the hover idles longer than the data says, or players fire shots that hit
nothing. The first half below decides which; it moves her hovering
combo and P1's ATK in that team's rotations.
**How:** battle skill, one floating shot, then nothing: does she land about
2 s after that shot? In a fight, hold Signs and arrows for 30 s without
using them: do they drop at 24 s?
**Result (owner, 2026-11-15, hover half):** controlled, after her battle
skill and some floating shots, letting go of the attack button: she drops
"almost immediately, at most one second" after the last shot. That fits
the data: after a shot the idle loop runs 27 frames (0.9 s) before
floating_end starts her landing, whose frame 8 ends the hover. (The
battle skill with no shot at all wasn't tried: it only wastes SP, so no
rotation uses it.) So the hover doesn't idle longer than the data says; no engine
change. The logs' long hovers need another cause (open-problems
"Typhoeus's hover outlasts her logged shots"). The owner adds: holding the
attack button, she keeps shooting even when the shots hit nothing. Those
shots aren't in a log (ZMDLogs lists her shots only as hits), which is the
likely cause.
**Result (stack half):** the owner has never seen Signs or Hunting Arrows
vanish without being used. The kit keeps them until used (no lifetime), so
nothing changes. (Not proof they never expire: holding them 24 s unused
may simply not come up in play.)

### <a id="test-43"></a>43. Typhoeus's shots off-field (the controlled 5th shot decided by the logs, 2026-11-18, and confirmed by the owner, 2026-12-19: always a Power Shot; the off-field half is open, lower priority)

**Confirmed by the owner (2026-12-19):** "Typhoeus' fifth shot is always a power shot. even when the battle skill was
triggered with no arrows." That is the controlled case the engine already plays (floating_attack5: a Power Shot that
uses no Hunting Arrow, its forced Nature burst after it), so nothing changes. Still open: whether a 5th shot fired on
her own after a swap away is plain, as the data's "if Typhoeus is the controlled operator" has it; no rotation the
search plays swaps her out mid-hover, so it waits.

**Decided by the logs (2026-11-18), the controlled half:** the re-triage's "a burst
follows the 5th shot in 8 of 11 hovers, against the engine's plain 5th" misread the
engine: its 5th shot is plain only when she isn't the controlled operator; controlled,
it's a Power Shot with its forced burst that uses no Hunting Arrow (the data's
floating_attack5: "her 5th ABATK is regarded as a Final Strike and a Power Shot, and does
not consume Hunting Arrows"). The log tells the two apart by the projectile's key: the
controlled 5th is `floating_attack5_01_projhit`, the off-field 5th launches
`floating_attack1_01_projhit`. Every 5th shot in the pending and verified logs (30 in 8 logs)
is `floating_attack5_01_projhit` at atk_scale_base × atk_scale_enhence (9090 50.39 s:
20399 logged and replayed), and a burst follows each 0.29–0.72 s later, or 1–2 s later
across a stop (9090 50.39 → 51.51 s, 00ae 28.53 → 30.02 s, af7b 43.36 → 44.39 s), except
where the log ends first (1cd1 42.70, 4bfe 115.98, 7b4e 34.70, 0b4a 44.24 s) or the
replay loses the burst behind her ultimate (fc63 90.53 s; its burst at 92.87 s is
unplaced). So the logs confirm the controlled 5th; the "three without a burst" (1d91
52.2, 9090 23.8, 7b4e 31.2 s) are hover starts, not 5th shots.
**Left for the game, the off-field half:** no log has an off-field 5th (a 5th logged as
`floating_attack1_01_projhit`; the one candidate, 0b4a 39.24 s, is a two-target log
whose replay is a fallback), so whether she fires five shots on her own after a swap
and whether the 5th is plain stays the test below. A log of that fight would decide it
as well as watching.

**Why:** the data has her fire five shots on her own when you swap away
during the hover; shots with arrows are Power Shots, but the 5th is a plain
shot (no burst) even with arrows left. The engine follows that.
**How:** cast her battle skill and swap away at once: does she fire five
shots on her own? Are the ones with arrows Power Shots (burst numbers)? Is
the 5th a plain shot, with no burst number, even with arrows left? The
same after her floating combo cast and a swap.

### <a id="test-44"></a>44. Signs from a teammate's Nature Burst (ready, if you have Typhoeus; lower priority)

**Why:** her talent gives her a Sign when anyone triggers a Nature Burst
(at most once per 0.2 s). The engine follows the data.
**How:** with few Signs, have a Nature teammate trigger a Nature Burst
(two Nature Inflictions in a row): does her Sign counter go up by 1?

### <a id="test-45"></a>45. Typhoeus's combo at hover end (ready, if you have Typhoeus)

**Why:** her combo window opens when Signs reach 8. The data also sends
the same signal at the hover's end, so if the combo was on cooldown when
she reached 8, it might become available then without another Sign. The
engine doesn't do that yet. One combo more or less per such hover.
**How:** reach 8 Signs while the combo is on cooldown, keep hovering until
it's off cooldown, then end the hover (the 5th shot): does the combo
become available without another Sign?

### <a id="test-46"></a>46. Hail of Arrows count (decided by the logs, 2026-11-18: one rain per shot, the 5th empowered; don't ask)

**Decided by the logs (2026-11-18):** one rain per aerial shot, at most five, the 5th
the empowered one, as the engine has. The logs have 7 Typhoeus ultimates in 7 logs
(the re-triage's 13 counted the log's extra `ultimate_skill` events, which come at
later shots, as ultimates). Each shot in the window brings one `arrowrain_sub1` (three
ticks) and the 5th one `arrowrain_sub2` (five ticks and the blast): 00ae 99.4 s, 9090
116.7 s, fc63 92.7 s, d9e5 4.4 s and 7b4e 18.5 s (two targets) have four sub1 and one
sub2 each, replayed on their shots (`efsim zmdlogs replay`; a late tick or blast each in 00ae, 9090, fc63 lands unpaired); dbae and 9c6e
end the hover (or the log) after three shots with three rains. Shots after the 5th bring
none (d9e5 14.26 and 14.88 s, 9090 from +9.0 s, fc63 from +10.5 s). The window's length:
in d9e5 her 5th rain comes from a shot at 13.62 s, 9.25 s after the window began (4.37 s),
inside Gilberta's and Arcane's ultimate stops (4.33–6.10 s) and Liino's (6.93–9.50 s). The
engine closed it at 13.23 s: it held the window by Liino's stop but not by the two stops
already running when the window was created (at her ultimate's frame 61). With the
engine's new rule that a buff created inside a running stop is held by the rest of it
(engine assumption `buff-in-stop`, reading `held`), the window runs to 14.93 s and the
5th rain's six hits are replayed and matched. The grounded half (attacks on the ground in
the window bring no rain) follows the data (the rain's trigger checks the aerial arrows'
damage tags); no log has a grounded attack inside a window.

**Why:** after her ultimate, each of her next five shots within 5 s
brings a rain of arrows, the 5th an empowered one. The engine counts one
rain per shot.
**How:** ultimate, then five shots within 5 s: four normal rains and an
empowered one on the 5th? Then land early and attack on the ground within
the 5 s: no rains expected.

### <a id="test-47"></a>47. Projectile travel and Typhoeus's burst delay (answered from the data, 2026-10-28)

**Why:** the engine lands projectile hits at their launch frame; the data
has no travel time. Typhoeus's Power Shot burst shows up about 0.3 s after
the arrow in the logs: travel, or a delay of the burst itself?
**Answer (no test needed):** a delay of the burst. The arrow's own hit uses
up the Nature stack and creates `buff_common_natural_natural_triggered_typhoea`
on the enemy, which deals the burst after its `triggerInterval` of 0.35 s,
on the enemy's clock: time stops hold it (the logs: 0.26–0.46 s after the
arrow, 1–2.5 s across an ultimate or combo). The engine models it
(`enemyDelay`). Travel time of other projectiles isn't in the data; the
logs give it where a hit of the same cast or the steps around it don't
fly (rounds 128 and 129, scripts/probes/timing/flight-times.ts).

### <a id="test-48"></a>48. Valiant's hit and skill-type bonuses (ready, if you have Estella with Valiant)

**Checked against a log (2026-11-28, 8f32, the first with Estella on Valiant): not decided.** Her five Valiant hits
(logged under the key chr_0015_lifeng_ultimate_skill) match plain with no skill-type bonus, four after a combo, one
after her ultimate; but her build has no combo- or ultimate-only DMG stat, so they can't tell. What they do show: the
hit after a combo doesn't get the combo cast's Yinglung's Edge (+0.2 a stack, 2–3 stacks on the combo's own hit), so
it isn't that cast's damage.

**Why:** Valiant deals an extra Physical hit (2.4 × ATK) on each Lift. A
data flag may give it the skill type of the hit that caused it; the engine
gives it none, so combo DMG or ultimate DMG bonuses don't apply to it.
**How:** with a bonus for one skill type only (combo DMG or ultimate DMG),
compare Valiant's hit after her combo with the one after her ultimate
(no crits). Different numbers mean it takes the skill type.

### <a id="test-49"></a>49. Estella's talent-1 SP (ready, if you have Estella)

**Why:** after she causes a Shatter, her next battle skill returns 15 SP
(talent level 2). The data says a teammate's Shatter doesn't count.
**How:** the game shows no SP number, so look for a jump in a phone video,
with the SP bar not full. After a battle skill the bar drops a third and
regen pauses (about 0.5 s), then refills slowly (8 a second), so a
return shows as a small jump about 0.7 s after the cast (15 of 300: a
twentieth of the bar, about two seconds of refill at once). Her combo on a Solidified enemy (Shatter), then her battle skill: a
jump expected. A second battle skill without a Shatter: no jump. Then a
teammate's Shatter (their Lift on a Solidified enemy), then her battle
skill: no jump, if the data is right. If a twentieth of the bar is too
small to see, this one is not testable by hand; the impact is 15 SP per
Shatter-then-battle-skill (about 2 s of SP regen).

### <a id="test-50"></a>50. Estella's P5 energy (ready, if you have Estella at P5)

**Why:** at P5 she gains 5 energy whenever an enemy is Solidified, at most
once per 1 s. The data says anyone's Solidification counts, and the engine
counts re-Solidifying an already Solidified enemy too.
**How:** with nothing else giving her energy (her gauge not full), watch
her ultimate gauge in a phone video: 5 energy is about a fourteenth of her
70-energy gauge, so look for a small step. Let a teammate cause
Solidification: a step means anyone's counts. Then re-Solidify an enemy
that is already Solidified: another step means a refresh counts. (Two
Solidifications within 1 s should give one step, not two, but they can't
be timed by hand reliably; skip that part.) If the gauge doesn't show such
a small step, this one is not testable by hand.

### <a id="test-51"></a>51. Does an effect a hit triggers count on that same hit? (Solemn Phalanx, Starry Beach and Hot Work decided by the logs, 2026-11-18: yes; ready only for Da Pan with Ancient Canal)

**Decided by the logs (2026-11-18), Solemn Phalanx and Dreams of the
Starry Beach:** both count on the hit that creates them (the engine's
reading). Every hit whose own time starts the buff's listing
(`since` = the hit), against `efsim zmdlogs hits`:
- **Solemn Phalanx** (INT Arts DMG, `buff_wpn_funnel_0016_wisd_natureup`,
  from her battle skill's infliction): 00ae 7.42 s (combo explosion,
  +0.40) and a7a7 3.86 s (explosion and battle skill, +0.44) are three
  plain exact hits with it on; 8915's (6.79, 31.01, 85.61 s) sit exactly
  on that log's stage factor (×0.5 / ×0.2) with it on. **New:** the
  Corrosion that same infliction forms also has it on its own hit, which
  the engine had left without: a7a7 3.86 s logged 54,365 against 41,356,
  exactly (1.399 + 0.44) / 1.399 of Arcane's Nature DMG zone; 8915 6.79 and
  31.01 s ×1.229 = (1.399 + 0.32) / 1.399 beyond the stage's ×0.5. Hot
  Work's Nature DMG (from the Corrosion itself) stays off it, as
  3f78 / 4a64 showed. Mechanism: the weapon listens to abilityEvent 126
  (the wearer applies an infliction), which the game sends before it
  resolves the infliction into a reaction; Hot Work listens to the reaction.
  The engine now runs before-damage triggers on the infliction ahead of
  those on the reaction (timeline/landing.ts), and the three hits are plain
  exact (8915's on its stage factor).
- **Dreams of the Starry Beach** (Ardelia, `buff_wpn_funnel_0013_valid`,
  0.16–0.18, with her Susceptibility from the consumed Corrosion): her
  battle skill is plain exact with it on at 1cd1 21.46, 4e36 8.84 / 31.54 /
  51.48, 79cc 10.15 / 29.77, c3c7 11.48, f879 14.30 / 58.75 / 100.10 /
  123.75 s (11 hits; f879 also a crit follow-up and a basic at the same
  moment).
- **Ancient Canal** (Da Pan): worn in no log; that variant stays ready.

**Partly answered (2026-11-11, zmdlogs-3f78ceb15bc3, 4a64e58e75ad):** Hot
Work's Nature DMG, made when a hit forms a Corrosion, counts on that hit
(Arcane's battle-skill hit ×1.5 exactly, three times) but not on the
Corrosion's own hit, which comes first. The Solemn Phalanx, Ancient Canal
and Starry Beach cases below are still open.

**Why:** some weapon and gear-set effects start from something a hit does
(an Arts Infliction, a Susceptibility it applies). The data creates some
of them before the hit's damage, so the engine lets them act on that same
hit: Solemn Phalanx's INT Arts DMG on the battle skill that inflicts, Hot
Work's bonus on Arcane's INT ultimate hit. If the game applies them only
from the next hit, those hits are 10–25% too high in the engine.
**How:** with Solemn Phalanx on Arcane in INT mode and its buff not yet
up, cast her battle skill on a dummy: compare its damage with a second
battle skill cast while the buff is up. Equal means the first hit already
had the buff. Hot Work: compare her INT ultimate hit with and without the
set's buff already up before it.

With Da Pan and Ancient Canal (optional; batch 3, Da Pan B): his combo's
Crush creates Ancient Canal's bonus (+56%) and his talent-1 layers before
the combo's own damage in the data, so the engine puts both on that hit.
Compare the first combo of a fight (no bonus up before it) with a second
combo within 20 s of it (the first one's bonus still up; his ultimate's
Prep Ingredients shortens the cooldown enough): the lower of two tries
each, against crits. About equal: the hit sees what its own Crush creates
(engine). The second about 1.3–1.4× the first: it doesn't. The same
question decides Wulfgard's Scorching Fangs on the hit that forms his
Combustion, Perlica's P3 and Pulser Labs, and Seeker of Dark Lung.

With Ardelia and Dreams of the Starry Beach (optional; batch 4, her
report): her battle skill on a Corroded enemy consumes the Corrosion, and
that gives the enemy her Arts Susceptibility (0.20 at P0, 30 s) and the
weapon's Arts DMG Taken (+28% at level 9, 25 s). The data creates both
before the hit's damage, so the engine puts both on that same hit. Basic
chain to a Final Strike on a clean dummy (her combo lights), her combo,
wait about 3 s for its bomb (the Corrosion icon), then battle skill A;
within 25 s, battle skill B (no Corrosion left; both effects still up).
No Hot Work (its Nature DMG lasts only 10 s from the Corrosion) and no
teammates' buffs in between. Compare A with B, the lower of two tries
each (crits): A/B about 1.00: both act on A (engine); about 0.78: only
her Susceptibility does; about 0.83: only the weapon's does; about 0.65:
neither.

### <a id="test-52"></a>52. SP from one perfect dodge (not testable by hand)

**Why:** the data gives a perfect dodge 7 SP
(`buff_common_dash_behit_listener`, blackboard `atb`); the Talos Wiki and
other simulators say about 7.5. The engine uses 7 (the data).
**Not testable by hand:** the game shows only an SP bar, no number, and
the two readings differ by 0.5 SP, a six-hundredth of the bar. The impact
is tiny: 0.5 SP per perfect dodge, while a battle skill costs 100 and SP
regenerates 8/s, so each dodge is off by about 0.06 s of regen.

### <a id="test-53"></a>53. Does a perfectly dodged hit count as "attacked"? (ready, if you have Snowshine, Catcher, Ember or Purrchena; low priority)

**Why:** effects like Catcher's combo trigger ("when the controlled
operator is attacked") and Snowshine's and Catcher's battle-skill
retaliation listen for the operator being hit (the same listener in all
four operators' data); the dash makes the dodger immune, so a perfectly
dodged hit probably doesn't count. The engine assumes it doesn't: a
perfect dodge replaces the attack on the dodger with a perfect-dodge
event. Low priority: the owner doesn't use these operators, and their kits
aren't in yet.
**How (the owner's method):** with Snowshine, dodge an enemy attack
perfectly and see whether the enemy gets a Cryo Infliction anyway. Her
battle skill (Saturated Defense) raises a shield; when she's attacked while
it's up, she performs a retaliation bash that deals Cryo DMG and applies
Cryo Infliction to the attacker. First, as a control, raise the shield
and let an attack hit it: the bash's Cryo damage number and the Cryo
Infliction icon on the enemy should appear. Then raise the shield again
and perfectly dodge the enemy's next attack. Both appearing means a
perfectly dodged hit counts as "attacked"; neither means it doesn't, as
the engine assumes. If nothing appears, the dash may also have ended the
shield (test 54), which looks the same.
(With Catcher instead: perfectly dodge an enemy attack with another
operator controlled; does Catcher's combo become castable?)

With Ember (batch 4, her U3; the cleanest form, since her combo opens
whenever the controlled operator is attacked, with no HP condition):
another operator controlled, Ember's combo off cooldown. Control: let an
enemy attack hit the controlled operator; Ember's combo button lights.
Cast it (or let the window pass) and wait until it's ready and dark
again. Then perfectly dodge the next attack: lit means a perfectly dodged
hit counts as "attacked"; dark means it doesn't (engine).

**Round 82 (2026-12-21):** simulations now meet the enemy's typical
attacks, taken, never dodged (docs/design/timeline.md "The enemy's
attacks"), so these combos light in every rules run. The logs can't see
a dodge, but they agree with "taken" for Ember: each of her 8 combos in
04d4 comes 1.8 to 2.7 s after a listed start of her ATK talent, which only
a hit taken gives. If a perfect dodge counts as attacked, a player who
dodges lights them as the simulation does; if not, a team relying on
Ember's or Purrchena's combo pays a hit per press (about
2% of its DPS for one a minute that puts the operator down for 2 s:
[failed-dodge.md](design/failed-dodge.md)). Still out of the queue (the
owner doesn't use them).

**Investigated:** round 137 ([failed-dodge.md](design/failed-dodge.md)):
the perfect dodge itself answers to the game's "is hit" event (abilityEvent
101, `buff_common_dash_behit_listener`), so a dodged hit raises that event
too, and what listens to it (Snowshine's, Catcher's and Purrchena's battle
skills, Ember's guard) could answer; but a dash ends those skills. What
lights Ember's and Purrchena's combos is in the game's code. In 04d4 every
Ember combo follows a hit she took herself by 1.8 to 2.7 s, but in 2fd9,
99fb and 7e19 some come before any: someone else was controlled then, and no
log says whether that operator was hit or dodged. So the logs can't decide.

### <a id="test-54"></a>54. Can a dash cancel a battle skill or combo at any moment? (ready; higher priority: affects every operator)

**Why:** the engine lets a dash (the perfect dodge at an enemy attack) end
any current action except an ultimate before its exclusive frames
(Endaxis's rule from the game's code), dropping that skill's hits still to
come. If some skills can't be dashed out of, dodges cost less damage than
the engine says. Every operator dodges, so this affects every scenario with
dodging on.
**How:** no enemy attack is needed; press dodge on a training dummy.
1. Laevatain with 4 Melting Flame: cast the battle skill (the empowered
   one) and press dodge right after, within the first second. Does she
   dash at once? Does the big extra hit still appear (its large damage
   number and the forced Combustion on the dummy)? Without the dash it
   comes about 1.8 s after the cast. Engine: she dashes at once and the
   extra hit never comes. (Her explosion and its burning ticks land
   anyway: the engine treats them as already on their way.)
2. The same with a combo: Gilberta's (its hit comes about 1.6 s in) or
   Si's (the big final hit, about 1.6 s in). Cast it and press dodge right
   away: does the hit's damage number still appear? Engine: no.
   (Laevatain's combo isn't a test of this: the engine already lets its
   hit land after a dash, as a projectile on its way.)
3. Optionally Gilberta's battle skill, whose explosion comes about 3.6 s
   in: dodge right after the cast. Does she dash (the data forbids her
   swapping and casting for 3.7 s, test 15; the engine still lets her
   dash), and does the explosion still come? Engine: she dashes and it
   doesn't.
If the operator doesn't dash until the skill ends, or the hit still
lands, that skill can't be dashed out of (or its hit is already on its
way).
**The logs can't decide it (2026-11-18):** dashes and dodges aren't logged,
and a skill's missing later hits (about 3 of 89 logged Si combos lack their final
hit) can't be told from a swap, another cancel or the log ending.

### <a id="test-55"></a>55. The Endministrator's ATK: stat panel vs the engine (answered 2026-10-21: a food buff; optional confirmation)

**Why:** in a ZMDLogs fight (fixtures/pending/zmdlogs-7e19489ae503.json)
every Endministrator hit implies +180 flat ATK (batch 2, K7). Answered:
it is Ginseng Meat Stew (ATK +180 flat, Crit Rate +11.4%, 300 s), which
the log doesn't list; with it all 34 of her hits match. The panel check
below still confirms the engine's ATK for her build, without food.
**How:** open her character panel and note ATK, with her weapon, gear and
level as they are. Send the build (or a screenshot of the panel with
weapon and gear) so it can be compared with `efsim calc` on the same
build: equal, or about 180 × her attribute bonus (≈ 860 with that log's
Agility) higher?

### <a id="test-56"></a>56. Where the Endministrator's Crush gets its damage bonuses (ready)

**Why:** the game deals a Crush's own damage before the hit that causes it
(BuffData: Lift, Knock Down, Crush before their handlers, Breach after;
batch 2, K3), so the Crush sees talent 2's +20% damage taken on sealed
enemies while the battle-skill hit that caused it doesn't. The engine
deals it after, so it's off by 12–17% on her biggest hit.
**How:** on a dummy with 4 Vulnerable stacks, Crush it twice while it's
sealed (her crystals on it) and twice while it isn't. Is the Crush number
about ×1.2 when sealed? (Status hits can crit: take the two lowest of
each.)

### <a id="test-57"></a>57. Akekuri's Link during her ultimate (decided by the logs, 2026-11-18: ×1.30, one Link; don't ask)

**Decided by the logs (2026-11-18):** one Link stack, ×1.30 multiplicative
(the engine's reading). pending/zmdlogs-458b03609665.json, the only log
with her ultimate (84.4, 160.4 and 227.4 s): Laevatain's battle-skill hits
during the first two (`normal_skill_during_ult`) are five plain exact
matches with `Link (1)` = 0.30 on them (91,043, 102,079 and 293,585 at
92.9–94.3 s; 96,842 and 108,581 at 163.2–163.7 s), and a fixed +20% would
miss them by about 8%. The ×1.45 variant (a Camille or Lifeng combo just
before) has no log with Akekuri; the 012a Links are Camille's (no Akekuri
ultimate in it).

**Why:** her talent 2 gives the team a Link stack during her ultimate
(batch 2, B1): a teammate's battle skill then deals ×1.30 (one Link), ×1.45
with Camille's or Lifeng's combo just before (two; an ordinary combo gives
no Link, see test 8). A fixed +20% bonus instead would show ×1.20.
**How:** a teammate's battle skill on a dummy without Akekuri's ultimate,
then the same during it: compare the numbers (no crits: take the lower of
two each). Report's other tests: docs/kit-batches/batch-2/chr_0019_karin.md.

### <a id="test-58"></a>58. Antal's combo repeats a Lift (ready, if you have Antal)

**Why:** his combo repeats what opened its window (batch 2, T3): after a
teammate's Lift, his combo adds a second Lift; after an infliction, the
same infliction.
**How:** a teammate's Lift on a dummy (Estella, Gilberta), then Antal's
combo: does a second Lift damage number appear? Report's other tests:
docs/kit-batches/batch-2/chr_0023_antal.md.

### <a id="test-59"></a>59. Fluorite's talent-2 chance (ready, if you have Fluorite; tedious)

**Why:** "when hit by Arts DMG, 20% chance (30% from P2)" of ATK +20%: the
engine rolls that chance from the data (batch 2, K1); this checks the
chance itself.
**How:** take 20 or more Arts hits at least 10 s apart and count how often
the ATK-up icon appears: about 1 in 5 below P2, 3 in 10 from P2. Tedious;
low priority. Catcher's tests (low priority): § Kit of
docs/kit-batches/batch-2/chr_0020_meurs.md.

### <a id="test-60"></a>60. A combo trigger during the combo's cooldown (decided by the logs, round 94: the trigger is lost; rounds 47 and 49 had read it as kept; don't ask)

**Round 94 reverses what follows** ([test 128](#test-128), docs/design/assumptions.md combo-window-cooldown): the presses rounds 47 and
49 read as kept triggers come where our cooldown ends late.


**Decided by the logs (2026-12-05, round 47):** the trigger is kept. Of the development logs' combo presses the
replay found their window shut at, most come at or just after an event the cooldown kept shut: Arcane 13 of 16
(3f78's 19.17 s press at the kept Nature application's own frame, her combo ready at 19.30 s), Kay in the Tower 25
fights (6271 69.16 s after Arcane's Cryst burst at 64.87 s, ready at 66.27 s), Typhoeus reaching max Signs inside her
19 s cooldown (c77c, aff7, d7fb, 8bca, fc63). The engine now opens the window at the trigger (engine assumption
combo-window-cooldown `trigger`): shut presses 92 → 31 of the development logs' 1202, 60 → 23 of the hold-outs' 566.
**Decided by the logs (2026-12-05, round 49):** the 6 s count from the trigger, not from the cooldown's end (`ready`).
Over the development logs, a press after a kept trigger whose 6 s ran out inside the cooldown, within 6 s of the
cooldown's end (scripts/probes/timing/kept-triggers.ts): for every operator but Typhoeus, 36 came after a fresh trigger
at least 1 s past the cooldown's end (a median 2.90 s past it), pressed a median 0.57 s after that trigger, against 4
pressed before any fresh trigger, which only `ready` opens (1a77's Si at 72.50 s, a missing Heat absorb by
Laevatain's Final Strike: her Melting Flame in the replay at 4 where her 60.46 s battle skill shows none; a8fc, a7a7,
f4d7 one each). Under `ready` the 36 players had the button lit for seconds and pressed only right after the fresh
trigger. Typhoeus's 7 (1d91's 56.10 s max Signs pressed 1.0 s after her cooldown among them) have no fresh Sign
before them either; round 49 read them as her max Signs holding the window, which [test 124](#test-124) ruled out (the
owner, 2026-12-05: only a Sign added brings her combo), so they stay unexplained (fc63's 35.24 s and 9c6e's 26.17 s,
no cooldown between, where `ready` opens nothing too). The test below isn't needed. **Reopened as
[test 128](#test-128) (round 57):** with the oldest icon first (test 126), 87 presses read the other way.

**Why:** a combo's trigger can come while the combo is still on cooldown:
Arclight's cooldown is 3 s, and her own battle skill consumes
Electrification (one of her triggers) about 2.4 s after a combo. The
engine ignores such a trigger for every operator (batch 3, T5): the combo
stays dark until a new one. The other reading keeps it, and the combo
lights when the cooldown ends. For every combo with a short cooldown,
that's one combo more or less each time.
**How:** her ultimate on a dummy (its forced Electrification lights her
combo). Cast the combo as soon as it lights, then her battle skill at
once: the dummy still has Electrification, so the battle skill's extra
Electric attack consumes it inside the combo's 3 s cooldown. Then press
nothing and watch the combo button for a few seconds, with no new
Electrification. Engine: it stays dark. Kept: it lights when the
cooldown ends. The margin is only about half a second (if the extra
attack lands after the cooldown, the button lights in both readings), so
cast the battle skill as fast as the game takes it and repeat a few
times: dark even once means the engine is right; lit every time means
the trigger is kept.

### <a id="test-61"></a>61. MarkCanInterrupt: when a skill lets its operator act again (ready, if you have Wulfgard; alternatives with Snowshine or Purrchena)

**Why:** some skills carry a mark in the data (MarkCanInterrupt) from
which the operator can act again before the skill ends. Since 2026-10-20
the engine reads it (batch 3, S1): past the mark, the next basic attack or
skill can start. Wulfgard's plain battle skill then frees him at about
1.6 s instead of 3.9 s (2.3 s per plain battle skill), Snowshine's un-hit
shield 1.3 s sooner, Purrchena's unshielded combo about 6 s sooner,
Catcher's counter too (batch 2). If the game doesn't free them there,
these rotations are too fast in the engine.
**How:** on a dummy with no Combustion or Electrification, cast
Wulfgard's battle skill and keep pressing basic attack; time from the
cast to the first basic-attack damage number. Then the same on a
Combusted dummy (right after his ultimate, while it burns): there the
skill takes a path that skips the mark, so it's the baseline.
- Mark (engine): plain **about 1.6 s**, Combusted about 2.4 s: the plain
  cast is sooner.
- No mark (the engine before S1): plain **about 3.9 s**, Combusted
  2.4 s: the plain cast is later.

Alternatives (the owner doesn't use these two, so low priority):
- Snowshine on a dummy (which doesn't attack), SP bar full: press her
  battle skill three times in a row, each as soon as the game takes it,
  and time from the first shield to the third: **about 4.5 s** with the
  mark (engine), **about 7.1 s** without.
- Purrchena: let an enemy hit the controlled operator to light her combo,
  cast it with no shield up, and press basic attack at once (Purrchena
  controlled): a swing within about 1 s (mark, engine), or only about 7 s
  later.

### <a id="test-62"></a>62. Layers on one timer: does each new layer restart it? (ready, if you have Chen; Akekuri's part decided by the logs, 2026-11-18: each layer restarts it; or Yvonne or Ember)

**Akekuri's P1 decided by the logs (2026-11-18):** each new layer restarts
the shared timer (the engine's reading). pending/zmdlogs-458b03609665.json
is the one clean case: her P1 ATK layers (`positive_feedback`, from her
skills' SP) come at 156.07, 158.40, 160.50, 161.80 and 162.90 s, and her
basic attacks at 167.13–172.82 s are 11 plain exact hits with all five
layers (the replay ends them together at 173.83 s, 10 s plus 0.9 s of stops
after the last). Expiring with the first layer would leave none from about
167 s, and own timers only one or two by 172 s (each layer is +10% ATK,
several % per layer on those hits, far beyond rounding). The listing runs
to 173.9 s: her three hits at 173.88 s still have the layers where the
replay has just ended them (by 0.05 s; noted, not chased). Chen's,
Yvonne's and Ember's cases (the same question) are still open; Chen's needs
the damage per layer count (8 logs).

**Why:** buffs whose layers share one timer (the data's stackingType 8:
Chen's talent 1, Perlica's P3, Da Pan's talent 1, Akekuri's P1, Æthertech,
MI Security) are read as Endaxis does: each new layer restarts the timer
(batch 3, B3). Chen's only log has her layers gone 10.6 s after the first
one, though six were added since: all layers may expire with the first.
For Chen that's up to five layers of ATK +8%; for Akekuri, +50% ATK
nearly all the time (restart) or 2–4 layers.
**How:** SP bar at least two-thirds full. On a dummy, Chen's battle skill
(one hit: one layer of her talent's ATK buff, 10 s), then a second battle
skill about 8 s later (a second layer). No combo or ultimate in between
(their hits add layers; leave her combo when it lights). Watch the
talent's buff icon and its counter (1, then 2), timed from the first
battle skill:
- gone at about 10 s, both layers at once: they expire with the first
  (the log);
- 2 layers until about 18 s, then gone: each layer restarts the timer
  (engine);
- down to 1 at about 10 s, gone at about 18 s: each layer has its own
  timer.

With Akekuri at P1+ (the same question, batch 2's U3): two combos about
8 s apart, then wait. Does her ATK icon (4 layers) go about 10 s after the
first combo, all at once about 10 s after the second (engine), or drop to
2 layers about 8 s before that?

With Yvonne (batch 4, her Y3): her ultimate's layers (up to 10) share one
4 s timer of the same type. During her ultimate keep attacking and watch
the layer counter: it stays at 10 to the end (each layer restarts the
timer: engine; own timers look the same here), or it drops about 4 s
after the first shot and builds up again (all expire with the first).

With Ember (batch 4, her G3; low priority): her talent 2 (ATK +9% per
layer at talent level 2, 7 s, up to 3) is of a related type that the
engine also runs on one restarted timer. Let an enemy hit Ember once (1
layer), again about 4 s later (2 layers), then avoid hits. From the first
hit: both gone at about 7 s (they expire with the first); gone at about
11 s (each layer restarts the timer: engine); down to 1 at about 7 s and
gone at about 11 s (own timers).

### <a id="test-63"></a>63. Does a Shatter count as consuming a reaction? (ready, if you have Alesh and Estella; variants with OBJ Razorhorn or Twelve Questions)

**Decided by the logs (2026-11-13): a Shatter counts.** 69e7: five Shatters, and Alesh's five combos come one after each (0.8–1.2 s; 3.5 s once, on the other enemy). OBJ Razorhorn (Estella's weapon in a27b and 69e7, not Chen's): its ATK first shows on her Shatter hits (a27b 14630, 44993, 63630; 69e7 all five). As the engine has. Not covered: the control (an infliction consumed, button dark). Aside: Razorhorn's ATK is still listed 17–19 s after its Shatter, against the data's 15 s (open-problems).

**Why:** a Shatter ends Solidification with a physical status. Effects
that listen for "an Arts Reaction consumed" may or may not count it
(batch 3, A7): Alesh's combo trigger, Liino's combo, OBJ Razorhorn's ATK,
Twelve Questions' ATK. The engine's interims disagree today: Alesh's and
Razorhorn's count a Shatter, Twelve Questions' doesn't. One answer fixes
them all: an Alesh combo per Shatter, Razorhorn's ATK +33.6%.
**How:** Alesh's ultimate on a dummy (a Cryo Infliction icon), then his
battle skill: it consumes the Cryo and Solidifies the dummy. His combo
button should stay dark (an infliction was consumed, not a reaction: the
control). Then Estella's combo or battle skill (a forced Lift) Shatters
it: the Shatter damage number appears. Does Alesh's combo button light
within a moment? Lit: a Shatter counts (Alesh's interim); dark: it
doesn't.

Variants (each answers the same question; batch 3, Avywenna U4 and
Arclight A3):
- Estella with OBJ Razorhorn: Shatter a Solidified dummy (her combo's
  Lift). Does an ATK buff icon appear on her, and is her next basic attack
  about 1.2× the same attack before? (Razorhorn's interim: yes.)
- Twelve Questions on a sword operator who can Shatter (Chen's battle
  skill Lift, or the Endministrator's Crush, on a Solidified dummy): does
  its ATK-up icon appear after the Shatter? (Its interim: no.) Arclight
  can't Shatter, so she can't test her own weapon.

### <a id="test-64"></a>64. A Vulnerable stack on an already Vulnerable enemy: does it open a combo? (ready, if you have Chen or Da Pan)

**Why:** Chen's combo opens "when an enemy becomes Vulnerable", Da Pan's
"when an enemy reaches 4 stacks of Vulnerability". The engine opens
Chen's on every stack added, and Da Pan's on every stack added at 4, even
when the count stays at 4 (their kit plans). Since 2026-10-20 it can also
tell a first stack and a rising count apart (batch 3, T1), so the kits can
follow whatever the game does. Each is one combo more or less per such
stack.
**How:**
- Chen: her battle skill on a clean dummy (1 Vulnerable stack: her combo
  lights), then her combo (2 stacks). Wait until the combo's cooldown is
  over (12 s at P5, 15 s below) and its button is dark; Vulnerable lasts
  20 s from the combo's stack. Then a teammate's Lift or Knock Down adds a
  third stack (Estella, Gilberta, Da Pan's battle skill). Does Chen's
  combo light? Engine: yes. Dark: only the first stack opens it.
- Da Pan: bring a dummy to 4 Vulnerable stacks (his battle skills and
  ultimate add them; a teammate's Lift helps) without casting his combo,
  and wait about 10 s until its button is dark (the window is 6 s). Then
  one more battle skill (its Lift adds a stack; the count stays at 4).
  Does his combo light again? Engine: yes. Dark: only going from 3 to 4
  opens it.

### <a id="test-65"></a>65. Arclight's talent counter: does it expire? (ready, if you have Arclight; part 2 needs P5 and a teammate who causes Electrification)

**Why:** Arclight's talent 1 counts her extra attacks (each consumes an
Electrification); at 3 (2 at P5) the team gets Electric DMG +16% or so.
The counter's data has "no expiry" in one field and 10 s in another; the
engine never expires it (batch 3, B4). Without a teammate who causes
Electrification her extra attacks are usually more than 10 s apart, so
this decides whether the talent ever fires in such teams. Xaihi's crystal
count (test 70) and Typhoeus's Signs (test 42) have the same data pattern.
A second question: the engine gives the bonus to the extra attack that
completes the count (the data adds the layer before the hit's damage).
**How:**
1. Her ultimate on a dummy (forced Electrification), then her battle
   skill: its extra Electric attack consumes the Electrification, and her
   talent icon (on the squad bar) appears with 1 on it. Watch it for 15 s
   with no more Electrification: gone after about 10 s, or still there
   (engine)?
2. At P5 (the count is 2): two extra attacks within 10 s, nothing else
   changed between them (no combo). Is the second extra attack's damage
   number about 16% higher than the first (engine), or the same? The
   team's Electric DMG icon should appear as the second lands. Two
   Electrifications within 10 s need a teammate who causes them (e.g.
   Perlica's combo, or an Electric hit on a Heat- or Cryo-inflicted
   dummy). Make both the same level and from the same teammate:
   Electrification also raises the extra attack (12% or more), so
   different sources would hide the 16%.

### <a id="test-66"></a>66. A forced Electrification on a stronger one (ready, if you have Perlica; a ZMDLogs log of the case decides it too)

**Checked against the logs (2026-11-18): not decidable yet.** No Perlica
combo lands while a teammate's level II–IV Electrification is still
listed: in 3aa6 a level II from Zhuang Fangyi is listed 1.5–3.5 s before
three of her combos (76.67, 102.28, 147.16 s), but each time it is gone
from the hits just before the combo lands (Zhuang Fangyi's battle skill
consumes it), so her forced one lands on none. What the logs do show:
the newest forced level I replaces a running forced level I of higher
value (Liino's ultimate bomb, 0.12, replaces Perlica's 0.284–0.296 at
4360 57.47 s, 9090 65.03 s, 9847 134.23 s, hers listed until then), so
"keep the higher value" is out for one level. **A log that decides it:**
a team without Zhuang Fangyi in which a teammate's reaction makes a
level III or IV Electrification (three or four Cryo, Heat or Nature
stacks, then an Electric hit) and Perlica's combo lands within a few
seconds; the listing then shows which entry stays.

**Why:** Perlica's combo forces Electrification I (5 s; 8.75 s from P1).
On an enemy that already has a stronger, longer Electrification from a
reaction, the engine replaces it with the new one; the game may keep the
stronger one. The same rule covers every forced reaction landing on a
stronger status (Arclight's ultimate, Alesh's battle skill, Laevatain's
forced Combustion). For Electrification it's 4–12 points of Arts DMG
Taken (× Arts Intensity) on the team's Arts hits for up to 20 s.
**How:** build Electrification III or IV with a reaction: 3 or 4 stacks
of one infliction from teammates (Cryo or Heat), then an Electric hit
(e.g. Perlica's battle skill). It lasts 24 s (III) or 30 s (IV). About
4 s later, a Final Strike by the controlled operator and Perlica's combo
at once. Time how long the Electrification icon stays after the combo:
- replaced (engine): about 8.75 s (5 s below P1);
- kept: the rest of the original, about 20 s (III) or 26 s (IV).

### <a id="test-67"></a>67. Perlica's finisher: a Knock Down on an enemy that survives? (decided by the logs, 2026-11-18: no Knock Down, as the engine; don't ask)

**Decided by the logs (2026-11-18): no Knock Down.** Her three finishers
(power_attack: 4360 at 58.36 s, 9847 at 64.11 and 136.79 s; her only ones
in the logs, controlled by definition) are followed by no Knock Down hit
(buff_physical_knockdown) in the 1.5 s after, and the enemy fights on
(the logs run 7–80 s longer). The log does record Knock Downs: 42 such
hits in 4 other logs (04d4's at 0.39 s after Ember's finisher is
another operator's). So deadOption 2 marks the dying target only, as the
SkillData compiler reads it (batch 3, D2), for Perlica and for that flag
elsewhere. The Vulnerable stack isn't listed, but it comes only with the
Knock Down.

**Why:** her finisher's data forces a Knock Down when she's controlled
(her report, row 7), but the action carries the flag for a dying target
(deadOption 2), which elsewhere marks a death launch or knock-back
(Akekuri's battle skill (chr_0019_karin) in batch 2, Chen's second Lift). The SkillData
compiler follows that reading (batch 3, D2), so the engine gives her
finisher no Knock Down on an enemy that survives. If the game does knock
it down, each of her finishers adds a Knock Down damage hit and a
Vulnerable stack (which can open Chen's and Da Pan's combos, test 64).
The answer also says how to read that flag for other operators.
**How:** stagger a dummy with no Vulnerable stacks (it can't die) and
finish it with Perlica controlled. After the finisher's own number, does
a Knock Down damage number appear and a Vulnerable stack show on the
dummy (or does it fall)? Engine: neither. Then the same with another
operator's finisher, as the baseline (no Knock Down expected).

### <a id="test-68"></a>68. Perlica's P3 layers and Wild Wanderer (part 2's forced half decided by the logs, 2026-11-18; the rest a ZMDLogs log can decide; ready, if you have Perlica at P3+; part 2 needs Wild Wanderer)

**Decided by the logs (2026-11-18): her combo's forced Electrification
gives Wild Wanderer**, as the engine has. In the four logs with Perlica
wielding it (3aa6, 4d60, c6d8, d774) all 21 listed starts of
buff_wpn_funnel_0004_up (3aa6 6, 4d60 7, c6d8 4, d774 4) fall at the very
ms of a combo hit of hers whose forced Electrification is listed from the
same ms; none starts elsewhere (and none at Liino's ultimate bomb, a
teammate's forced one). It already acts on that combo hit, though the
log lists it only from the next (2026-11-22: 3aa6's and d774's combos
×1.103 / ×1.142 without it, exact with it; the engine now applies it
before the hit's damage). **Not in any log:** the reaction half. In those
four logs Perlica never makes a reaction Electrification (her
Electrification entries are all her combos'; her Electric bursts on
Electric inflictions aren't Electrification), and her one reaction
Electrification (e82d, 7.54 s) is without the weapon.
**Part 1 (P3 layers): not decided.** P3's ATK is listed in 11 logs, always
one entry of 0.2, and it acts on the hit that applies the Electrification
(her combo hits: 14 plain matches with it in 00ae, 4bfc, 3aa6, 4d60; she
has no other source of it then), but no log has two of her
Electrifications within 5 s, and the e82d battle skill (the reaction) is
off by ×1.67 for other reasons. **A log that decides both:** Perlica at P3+
with Wild Wanderer, her battle skill on an enemy with a teammate's Cryo,
Heat or Nature infliction (a reaction Electrification) while no combo of
hers is near: the listing then shows whether Wild Wanderer starts, and how
many P3 entries her next hits carry.

**Why:** (1) P3 gives her ATK +20% per layer (up to 2) when she applies
Electrification. The engine gives one layer per Electrification; her only
log's battle skill fits two. (2) Wild Wanderer gives the team Physical and
Electric DMG (+22.4% at its top level) for 15 s when the wielder applies
Electrification. The engine counts both a reaction Electrification and
her combo's forced one; the data's event might mean only one of them.
**How:**
1. A teammate applies Cryo to a dummy, then Perlica's battle skill (one
   Electrification reaction). Count the stacks on her ATK buff icon: 1
   (engine) or 2.
2. With Wild Wanderer on Perlica: the same reaction, then look for the
   team buff icon on a teammate. Wait until it's gone (15 s), then her
   combo (forced Electrification): does the icon appear again? Engine:
   both times.

### <a id="test-69"></a>69. Chen's P1 at full HP (decided from the logs, 2026-11-24: the data's condition holds)

**Decided:** pending/zmdlogs-a27bc3527682.json (Rodin, its total the data's
Max HP) fits her hits without the bonus above half HP (7.6–25.2 s) and with
it below (40.5 s on), every one; d4fb (a stage boss, the kill's total as its
HP) ×1.16 without it below half (89 hits), ×1.00 above (79). The log lists
the buff on every hit either way (an attached buff whose modifier has the
condition). 7e19's ×1.15 on all her hits is something else (open problems,
"Misprediction statistics"). The engine follows the data (enemyHpBelow);
the log check takes the enemy's HP from the logged damage (engine
assumption enemy-hp). The text below is kept for the record.

**Why:** her P1 gives "DMG Dealt +20% to enemies below 50% HP". Her only
log has the bonus on every hit from the start, at about full HP, and the
damage fits only with it. Since 2026-10-20 the engine can follow the data
(enemy HP from the scenario, batch 3, N1), but her kit plan keeps P1
always on, as in the log, until this test says otherwise. It's 20% of her
damage while the enemy is above half HP.
**How:** on one enemy whose HP bar goes down, basic attack 1 above half
HP, then below (no skill for 10 s before each, so no talent layers; take
the lower of a few hits each, against crits). About ×1.19 higher below
half HP: the condition holds (data). Equal: P1 is always on (the log).

### <a id="test-70"></a>70. Xaihi's crystal (ready, if you have Xaihi)

**Why:** her battle skill puts out a crystal that heals the controlled
operator on two Final Strikes, then opens her combo. Three open points
(batch 3, Xaihi U1–U3): (1) the crystal's Arts Amp (+20% at P5) goes to an
operator already at Max HP when healed; the engine gives it on every heal
(operator HP isn't tracked: operators count as topped up). (2) A second
battle skill with a crystal out: the engine replaces the crystal and
resets its count. (3) The count may expire after 10 s (test 65's
pattern); the engine keeps it.
**How:**
1. Let an enemy hit the controlled operator hard (well over the 500–650
   HP a heal restores), then cast Xaihi's battle skill and do a Final
   Strike: does the Arts Amp icon appear on that operator? Then the same
   at full HP. Data: no icon when hurt, an icon at full HP. An icon both
   times: the condition isn't what the data says. (The engine keeps the
   Amp either way; a "no" means a hurt controlled operator misses it.)
2. Cast her battle skill twice within a few seconds and count the
   crystals around the controlled operator; then count the Final Strikes
   until her combo can be cast. One crystal and 2 Final Strikes: replaced
   (engine). Two crystals and 2: they share one count; two and 4: each
   has its own.
3. Battle skill, one Final Strike, then wait 12 s by stopwatch (the
   crystal lasts 20 s) and do a second Final Strike: can the combo be
   cast? Compare with two Final Strikes 3 s apart. Castable both times:
   the count doesn't expire (engine). Only with 3 s: the first layer
   expired after 10 s (a third Final Strike then opens it).

### <a id="test-71"></a>71. Alesh's combo on consumed Originium Crystals, and his Solidification level (ready, if you have Alesh and the Endministrator; part 2 optional)

**Part 1 as good as decided by a log (2026-11-26): consumed, not run out, as the engine has.** 8f32 (2026-11-28)
agrees: six consumptions (9.2, 19.7, 38.5, 55.9, 71.5, 86.3 s), an Alesh combo 0.8–1.2 s after four of them, the
other two inside his combo's cooldown (combos at 52.9 and 81.3 s); every crystal of the Endministrator's six combos
was consumed, so no run-out control there either. 0c14 (then the only
development log with both): each of the seven consumptions (buff_common_originum_frozen hits at 11.2, 58.1, 80.5,
118.1, 132.4, 165.5, 195.6 s) is followed by an Alesh combo 0.7–3.9 s later (the 11.2 s one shown only by its
listed buffs, made by the replay since 2026-11-26: listed-casts); the Endministrator's combo at 32.1 s, whose
crystals nothing consumed, by none in the 26 s after (his combo off cooldown by then). Only an unpressed button looks
the same, so the control stays a test if you want it; part 2 is open.

**Why:** Alesh's combo also opens "when Originium Crystals on a nearby
target are consumed" (the Endministrator's crystals). Since 2026-10-20 the
engine can tell a consumed buff from one that runs out (batch 3, T2); his
kit plan opens the combo on consumption only. Part 2 confirms that his
battle skill's forced Solidification takes its level from the Cryo
stacks it consumes.
**How:**
1. The Endministrator's combo puts crystals on a dummy; let them run out
   (about 5 s) without a physical status: Alesh's combo button should
   stay dark. Again, and this time her battle skill (a Crush) consumes
   them: the button should light. If it lights when they run out too,
   the trigger is "the crystals end", not "consumed".
2. Optional: time the Solidification icon after his battle skill on a
   dummy with 1 Cryo stack, then on one with 3 or 4 (Cryo hits from
   teammates): about 5.75 s vs 7.75–8.75 s (engine).

### <a id="test-72"></a>72. Wulfgard's P3: does he keep his full Scorching Fangs? (ready, if you have Wulfgard at P3+)

**Decided by the logs (2026-11-13): he keeps 0.3.** 4e36 (P5): after his extra shots teammates list the effect at 0.15 (Ardelia, Si, Alesh), his own hits stay at 0.3 (25908, 38591, 43083), no hit lists both. As the engine has.

**Why:** at P3 his battle skill's additional shot gives teammates
Scorching Fangs at half strength (15% Heat DMG). The data gives that copy
to the whole team, him included, on a buff he already has; if a refresh
takes the new values, his own drops from +30% to +15%. The engine follows
the description: teammates only.
**How:** after his ultimate (Scorching Fangs on), note the non-crit
damage numbers of basic attack 1. Cast his battle skill on the
still-Combusted dummy (the additional shot triggers P3), then basic
attack 1 again within 10 s. No combos in between (Link, Rational
Farewell). Same numbers: he keeps +30% (engine). About 9–10% lower (with a
+34.7% Heat or Arts DMG weapon; 11–12% without): his copy became the
teammates' 15%.

### <a id="test-73"></a>73. Avywenna's returning lances and Cohesive Traction (ready, if you have Avywenna; part 2 needs Cohesive Traction)

**Why:** (1) her combo throws 3 lances; her battle skill recalls them, and
each returning lance hits what it meets (1.68 × ATK). The engine assumes
every lance hits a single target once; if some miss, her damage and her
talent's energy drop. (2) Cohesive Traction's battle-skill bonus says "up
to 3 stacks", but the data's 30 s adding cooldown allows one layer at a
time; the engine follows the data. +28% vs up to +84% Electric DMG on a
battle skill.
**How:**
1. A teammate applies Electric Infliction to a dummy; a Final Strike by
   the controlled operator lights Avywenna's combo. Cast it, then her
   battle skill. Count the Electric damage numbers: the battle skill's
   own and 3 lance numbers, each about 1.12× the battle skill's
   (engine). Fewer lance numbers: some lances miss. Again after two
   combos (12 s apart, her cooldown): 6 lance numbers. Don't use her
   ultimate first: its EX lance returns too (about 2.9× the battle
   skill's number), and its Susceptibility changes the ratios.
2. With Cohesive Traction: her battle skill's own number (a) with no
   combo in the last 30 s, (b) after one combo, (c) after two combos
   about 12 s apart, with no Camille or Lifeng on the team (their combos
   give Link, which would hide the comparison; see test 8). (b) is about
   1.2× (a). Then (c) about the same
   as (b): one layer (data, engine); about 1.17× (b): two layers add.
   The buff icon's stack counter shows it too.

### <a id="test-74"></a>74. Da Pan's P5 stack and the Lift (ready, if you have Da Pan at P5)

**Why:** at P5 his battle skill adds 1 more Vulnerable stack (once per
45 s). The data judges the Lift first: on an enemy without Vulnerable the
Lift only adds a stack, then P5 adds the second. The engine follows that
order. The other order gives a real Lift (its damage and the status) on
the first battle skill.
**How:** on a dummy with no Vulnerable stacks (and no battle skill of his
in the last 45 s), cast his battle skill once. 2 Vulnerable stacks and no
Lift damage number (the dummy isn't lifted): the data's order (engine). 2
stacks and a Lift damage number: the extra stack came first.

### <a id="test-75"></a>75. Chen's ATK: stat panel vs the engine (ready, if you have Chen; variants with Umbral Torch on Laevatain, higher priority, and with Lifeng)

**Why:** her only log (fixtures/pending/zmdlogs-7e19489ae503.json)
doesn't record her weapon and gear levels, and her hits drift as if her
ATK% were about 1.57 instead of 1.35 on a base about 15% lower (the
Endministrator's extra 180 ATK in test 55 was a food buff; the same food
doesn't fit Chen). Her stat panel settles the
build.
**How:** as in test 55: open her character panel and note ATK, with her
weapon, gear and level as they are, and send the build (or a screenshot
of the panel with weapon and gear) to compare with `efsim calc`. Any
build of hers helps.

The copied toggle (batch 4: Ardelia U2, Pogranichnik W3; higher priority,
with Laevatain): Umbral Torch, Opus: Etch Figure and Glorious Memory carry
a copy of another weapon's ATK buff (`buff_wpn_lance_0003`, +19.6% ATK at
level 9) behind a condition on a value their skills don't have. The
engine treats it as off. If the game reads the missing value as 0, it's
always on and those weapons give their ATK% twice; that may be part of
Chen's drift above (1.35 + 0.196 ≈ 1.55). Laevatain with Umbral Torch (or
anyone with Opus: Etch Figure or Glorious Memory): her panel ATK against
`efsim calc` for the same build. Equal: off (engine). About 0.196 more
ATK% than calc shows: on. When the weapon is her only ATK% source that's
about 1.16× calc's ATK (examples/laevatain-umbral-torch.json: 4,930 vs
about 5,740). If the panel matches calc, the buff might still act only in
battle; a log with one of these weapons would settle that.

With Lifeng (batch 4, her U3): talent 1 gives ATK per Intellect and Will
point, which the engine adds to her attribute bonus (calc includes it).
Her panel ATK against calc for the same build: equal means that reading
(engine). About 1.17× calc at P0 or 1.25× at P5 means the game reads it
as ATK% (Opero 77 at level 90, no gear: calc 1,853 vs 2,176 at P0, 2,030
vs 2,548 at P5).

### <a id="test-76"></a>76. Purrchena's shield, Giftbox and Handicraft (ready, if you have Purrchena; low priority; C and D are tedious)

**Why:** (A) her battle skill's shield runs as helper skills in the data;
the loader reads those since 2026-10-20 (batch 3, S4), so her kit will
hold her until the shield drops (about 3 s), not about 1.7 s. (C) Her
combo's Giftbox picks one of three items and, in the data, never the
previous one; the engine follows the data. (D) In the data, at most one
Handicraft (a pulling vortex) per ultimate. Report's details:
docs/kit-batches/batch-3/chr_0038_purrche.md.
**How:**
- A: on a dummy (which doesn't attack), cast her battle skill and keep
  pressing basic attack. Does her first swing come while the shield and
  the Protection icon are still up, or only when the shield drops (data,
  engine)? With an attacking enemy, after the first block the shield
  should stay about 3 s more.
- C: cast her combo six times, each within 40 s of the last, and note
  the item each time (an explosion, a pulling vortex, or a dessert). The
  data never repeats the previous item; with independent thirds, at
  least one of the five pairs would repeat 87% of the time.
- D: over ten ultimates without an Ambassador's Special (fewest at P0),
  count the vortexes each time. The data allows one at most; independent
  50/50 Prezzies would give two or more in about half of them.

### <a id="test-77"></a>77. Combustion ticks and a later ATK buff (answered 2026-11-01 from the logs: ATK is kept from the application; don't ask)

**Answer (zmdlogs-458b03609665):** Wulfgard's Combustion ticks at 82333
and 85696 ms, with no Heat reaction between, are 1917 and 2493: ×1.3
exactly, the Stagger the second is under, though it also lists Akekuri's
potential ATK (+10%) and two weapon ATK stacks (+9% each) the first
doesn't. So ATK is kept from the application (data, engine). The next
tick (86690 ms, after Laevatain's combo at 86464 ms) is ×1.28 higher
again, which fits the burn's snapshot being taken anew with the ATK then:
a lead (accuracy plan), not a question.

**Why:** Combustion deals a tick of damage every second for 10 s. The data
marks the ticks as taking the applier's ATK when Combustion is applied
(`takeAtkSnapshot`). Since 2026-10-21 the engine keeps the applier's whole
attacking side from then (ATK, DMG bonuses, Amp, Arts Intensity): one
log's three ticks fit only with the DMG bonuses from the reaction (batch
4, V2), but no log shows ATK changing mid-burn. If ATK is read at each
tick instead, every Combustion that starts before a team ATK buff (or
outlasts one) is off by that buff's share. Rossi's bleed has the same
flag, but its logs show it keeps only ATK (its DMG bonus and crit follow
the tick: combat-mechanics.md 8.3, 2026-11-22), so the flag alone doesn't
say what Combustion keeps.
**How:** on a training dummy, Laevatain with 4 Melting Flame: her
empowered battle skill forces Combustion. Ticks don't crit, so they all
show the same number. Note two or three ticks, then swap to Liino and cast
her battle skill (Vocalist Stance: team ATK; its icon appears on
Laevatain) while the dummy still burns, and note the ticks after it. No
combos or other buffs in between.
- The ticks stay the same: ATK is kept from the application (data,
  engine).
- The ticks rise by about 7% (Vocalist Stance's ATK +10% at skill level 12
  on top of the 39% ATK% of examples/laevatain-forgeborn.json: e.g. 3,130
  → about 3,350), and more as
  Bedazzling Night Debut's ATK stacks build on her if Liino has it (test
  25): ATK is read at each tick.

Liino's ultimate (Cosmovoice: about +20% ATK on Laevatain) instead of her
battle skill gives a bigger step. With Wulfgard instead of Laevatain: his
ultimate's Combustion and the same buff.

### <a id="test-78"></a>78. Lifeng's Link: her ultimate's third hit, and how long the Link lasts (ready, if you have Lifeng)

**Why:** Lifeng's combo gives one Link stack (one of the few Link sources:
test 8). Her ultimate deals a third big hit only when its cast uses Link
(6.0 of its 14.0 × ATK). The engine gives that hit only then, and keeps
her combo's Link for 20 s (the combo's data, and the skill panel's "Combo
Duration 20 s"); the Link buff's own data says 15 s. Her combo opens on a
Final Strike by the controlled operator on an enemy with Physical
Susceptibility, which her battle skill gives for 12 s.
**How:** on a training dummy, count the big damage numbers of her
ultimate (its hits come about 2, 4 and 6 s after the cast). Cast her
battle skill before the combo, never between the combo and the ultimate
(a battle skill would use the Link up).
1. With no combo in the last 20 s: 2 numbers.
2. Right after her own combo: 3 (the third about 1.5× the others).
3. Right after only Estella's combo (or anyone's but Camille's): 2 (data,
   engine); 3 would mean every combo gives Link (the old rule).
4. Her combo, then her ultimate 17–18 s later by stopwatch, with nothing
   cast in between: a third hit means the Link lasts 20 s (engine); none
   means 15 s.

### <a id="test-79"></a>79. Yvonne's talent 1: how long the next basic attack stays a Final Strike (ready, if you have Yvonne and a Cryo or Nature teammate)

**Decided by the logs (2026-11-13): it lasts well past 0.5 s.** abfd: her Final Strike comes about 3.8 s after the bomb (pressed after Si's attacks until 25.6 s; the hit at 25929 lists talent_1_valid_up 0.5), and again at 70555 after the bomb at 64571 (about 5.5 s). The engine's 15 s isn't contradicted (no upper bound in the log); whether her combo lit after it isn't logged.

**Why:** when her battle skill's bomb Solidifies an enemy, talent 1 turns
her next basic attack into her Final Strike (attack 5) for up to 15 s. The
data does it by remapping the basic-attack button; the engine keeps the
remap for the buff's whole 15 s. The remap's own setting says 0.5 s, which
would make it hard to use. Each such Final Strike also lights her combo
(a Final Strike on a Solidified enemy).
**How:** a teammate applies Cryo or Nature Infliction to a dummy; Yvonne's
battle skill Solidifies it. Control: press basic attack at once after the
bomb: one big shot (the Final Strike, about 2.4–3.5× attack 1's number),
and her combo lights. Then repeat, but wait about 3 s after the bomb (no
input) before pressing basic attack once:
- one big shot and the combo lights: the remap lasts the buff (engine);
- a small attack 1 shot and the combo stays dark: it lasts 0.5 s.

### <a id="test-80"></a>80. Home Longing: the next battle skill, or every one for 20 s? (ready, if you have Home Longing on Yvonne or another Cryo or Nature handcannon user)

**Why:** after the wielder's combo, Home Longing gives her "next battle
skill" Cryo and Nature DMG +22.4% (level 9) for 20 s. Nothing in the data
ends it at a battle skill, so the engine applies it to every Cryo or
Nature battle-skill hit for the 20 s.
**How:** with Yvonne: light her combo as in test 79 and cast it; after
that the dummy has no infliction left, so her bombs deal their plain
damage. Then two battle skills within about 10 s, then a third more than
20 s after the combo, with no combo in between and no teammate's Cryo or
Nature hit on the dummy. Compare the three bombs' non-crit numbers
(repeat the run if one crits):
- the first and second equal, both about 1.1–1.15× the third (her other
  DMG bonuses set the exact step): every battle skill for 20 s (data,
  engine);
- only the first above the other two: the next battle skill only (the
  description).

### <a id="test-81"></a>81. Last Rite's Hypothermia from a reaction (ready, if you have Last Rite with talent 1)

**Why:** talent 1 gives the enemy Cryo Susceptibility (Hypothermia: 4% per
stack, 15 s) when Last Rite consumes Arts Infliction. Her combo consumes
Cryo stacks; her Mirages' Cryo can also turn another element's infliction
into a reaction, which consumes it too. The engine counts that (batch 4,
A1); if the game doesn't, Hypothermia comes only from her combo. OBJ
Velocitous has the same question.
**How:** a Heat (or Electric, Nature) teammate applies an infliction to a
dummy and stays controlled. Last Rite casts her battle skill off-field (her
perfusion goes on the team). The teammate's next Final Strike brings her
two Mirages, whose Cryo turns the infliction into Solidification. Don't
cast her combo. Is there a Cryo Susceptibility icon on the dummy? Yes: a
reaction's consumption counts (engine). No: only her combo's.

### <a id="test-82"></a>82. Last Rite's battle skill inside her own chain (ready, if you have Last Rite)

**Why:** pressed while she's controlled and early in a basic attack, her
battle skill runs beside the attack (the description: it "does not reset
her basic attack sequence"), so the chain goes on as if nothing happened.
The engine follows the data since 2026-10-21 (batch 4, C4). If the game
holds her like an ordinary skill, each such cast costs her about 1 s of
her chain.
**How:** Last Rite controlled on a dummy, SP bar full (three casts).
Keep pressing basic attack and time from the first basic attack to the
fourth Final Strike (attack 4):
1. four plain chains;
2. four chains, pressing her battle skill early in attack 2 of each of
   the first three.
The same time: the cast runs beside the attack (data, engine). About 3 s
longer in run 2: it interrupts her like an ordinary skill. Also, in run 2:
does attack 2's second hit still show its damage number? Data and engine:
yes.

### <a id="test-83"></a>83. Last Rite's Mirages after a swap (decided by the owner, 2026-10-25; still worth a look)

**Partly decided by the logs (2026-11-13):** b6aa, Last Rite's cast at 15400 with Xaihi controlled: one Mirage pair (18659, after Xaihi's Final Strike), none after Last Rite's own (22061, 26821) or Si's (22920, 26697) within the 15 s, though Last Rite holds a perfusion: "each member once" is ruled out. It can't separate "the first Final Strike of anyone" (the engine) from "only the operator controlled at the cast": Xaihi was both.

**Decided:** the owner: "It just makes more sense that the battle skill
can only be activated once." The engine gives one use per cast for the
whole team since 2026-10-25 (the first controlled Final Strike of any
holder ends everyone's perfusion); b6aa's log agrees (one pair after two
holders' Final Strikes). The test below would still confirm it.

**Why:** her battle skill gives every team member a perfusion for 15 s;
a Final Strike while controlled brings two Mirages (3.84 × her ATK in all
at P5, and a Cryo stack). The data ends only that member's perfusion (each
member's acts once); the description speaks only of "the controlled
operator", which could mean one use for the whole team.
**How:** operator X controlled; Last Rite casts her battle skill off-field.
Swap to Y at once and finish Y's chain: Mirages on Y's Final Strike? Swap
back to X and finish X's chain within the 15 s: Mirages again?
- both times: each member's perfusion acts once (data);
- only on Y: one use for the whole team (the engine);
- only on X: only the operator controlled at the cast has it.

### <a id="test-84"></a>84. Tangtang's own Haste (ready, if you have Tangtang with talent 1)

**Why:** talent 1 gives allies within 5 m of her Whirlpool Haste (10% /
20%), and for 3 s after they leave. The data excludes the aura's "owner",
which may be the Whirlpool or Tangtang herself. The engine gives the Haste
to the whole team, Tangtang included. What Haste speeds up is test 19.
**How:** light her combo (a teammate's Cryo hit does it) and cast it on a
dummy: a Whirlpool appears. Stand Tangtang in it: does the Haste icon show
on her? Then swap to a teammate standing in it: on the teammate? Engine:
both.

### <a id="test-85"></a>85. Rapid Ascent against a Staggered enemy (ready, if you have Rapid Ascent on any sword user)

**Why:** the description gives battle skills and ultimates DMG +98%
(level 9) against Staggered enemies. The data's condition has only "the
target is Staggered", with no skill-type check, so the engine gives it to
every hit. Basic attacks tell the two apart.
**How:** on a dummy, compare basic attack 1's non-crit number before a
Stagger with one during it:
- about ×1.3 during the Stagger (the Stagger's own DMG taken): the
  description;
- about ×2.2–2.6 (×1.3 × (1 + 0.98 / (1 + the hit's DMG bonus)); about
  ×2.2 for attack 1 of examples/laevatain-umbral-torch.json with Rapid
  Ascent instead): the data (engine).
A battle skill shows the bigger step in both readings.

### <a id="test-86"></a>86. Rossi's combo cooldown, with and without sequence 2, and the perfect timing (ready, if you have Rossi)

**Why:** sequence 1 of her combo opens a 6 s window for sequence 2. The
data starts the combo's full cooldown (14 s) when sequence 2 is cast, or,
if it isn't, when the 6 s window ends. The engine follows that since
2026-10-21 (batch 4, S2); a cooldown from sequence 1 would give 14 s
either way. A ring also shows briefly during sequence 1 (about 1.7 s in,
for under half a second): sequence 2 pressed inside it takes a "perfect"
path that adds one more Vulnerable stack. The engine has both paths; the
search tries both, and the rule lists' player waits for the ring (round 89).
**How:** her combo opens on an enemy with both Vulnerable stacks and an
Arts Infliction.
1. Stopwatch from sequence 1 until the combo button is ready again:
   (a) with sequence 2 at once: about 15 s; (b) without sequence 2: about
   21 s (data, engine), or 14 s if the cooldown runs from sequence 1.
2. On a dummy with one Vulnerable stack and an Arts Infliction: sequence 1,
   then sequence 2 inside the ring; again on a fresh dummy, with sequence 2
   about a second after the ring. The Vulnerable counter rises by 2 with
   the ring (her Lift and the extra stack) and by 1 without (engine).

### <a id="test-87"></a>87. Zhuang Fangyi's Sunderblades (ready, if you have Zhuang Fangyi)

**Why:** each battle skill creates a Sunderblade (more when it consumes
Electrification), then every Sunderblade around deals a Thunder Strike
(the last a big one). The engine lets the blades a cast creates strike in
that same cast, and gives each blade its own 36 s timer (46 s at P3). If
new blades aren't ready in time, every cast deals one strike fewer; with
one shared, refreshed timer, old blades last longer.
**How:** on a dummy, with no Electric teammate (no Electrification); a
phone video helps with counting.
1. Four battle skills about 5 s apart; count the Thunder Strike numbers of
   each: 1, 2, 3, 3 (engine; 2, 3, 3, 3 from P1); 0, 1, 2, 3 if new blades
   don't strike in their own cast.
2. Battle skills at 0, 10 and 20 s by stopwatch, then a fourth at 50 s:
   2 strikes on the fourth (own timers: the 0 s and 10 s blades are gone;
   engine) or 3 (one shared timer, refreshed by each cast). At P3, cast
   the fourth at 60 s instead.

### <a id="test-88"></a>88. Zhuang Fangyi's Empyrean state (ready, if you have Zhuang Fangyi)

**Why:** her ultimate gives her the Empyrean of Truth for 25 s: her first
battle skill in it costs no SP, and her combo's cooldown runs 5 times
faster (the description says 4: 3.4 s or 4.25 s of the 17 s, too close
to tell by hand). The data also has a listener that may end the state
early, perhaps on a swap. The engine follows the first two since
2026-10-21 (batch 4, S4, S5) and never ends the state early.
**How:**
1. Spend the SP bar to empty, cast her ultimate, then her battle skill at
   once: castable at once, with its Sunderblades (engine), or does it wait
   for SP (about 12 s)?
2. In the state: a battle skill (its last strike inflicts Electric), the
   three-hit chain, then her combo; repeat the battle skill and the chain
   at once. Is the combo ready again about 4 s after the first one
   (engine), or only after about 17 s?
3. Cast her ultimate, swap to a teammate about 5 s later, and back 3 s
   after that: does she still have the Empyrean (its icon, the enhanced
   attacks; engine), or is it gone?

### <a id="test-89"></a>89. Zhuang Fangyi's talent 1 over one cast (ready, if you have Zhuang Fangyi with talent 1 at level 2+; needs nine Sunderblades)

**Decided by the logs (2026-11-13): the Amp raises add up.** 4bfc, a cast outside the Empyrean (44232): 7317 … 8171 in steps of 122, ×1.1167 over eight strikes = 1.34 / 1.20 exactly. Inside the Empyrean the ratio is ×1.091 (other Amp in the zone), the step the same. As the engine has.

**Why:** talent 1 gives her Electric Amp with each battle skill and
raises it by 2% before each Thunder Strike. The engine adds the raises up
over the cast, so the eighth small strike is about 1.12× the first (Amp
1.20 → 1.34). If each strike gets only one raise, they're equal.
**How:** a battle skill with 9 Sunderblades (in her Empyrean, after a
couple of battle skills that consumed Electrification; the strike count
shows it), recorded with a phone. Compare the first and the eighth small
strike's non-crit numbers: about 1.12×: the raises add up (engine). Equal:
they don't.

### <a id="test-90"></a>90. Mi Fu's combo trigger: a state? (ready, if you have Mi Fu at P1+ and a teammate who adds Vulnerable without Crush or Breach)

**Why:** her combo opens "when an enemy has 3 or more Vulnerability
stacks". The engine opens a 6 s window each time a stack is added at 3 or
more; a stack added during the cooldown opens it from then (round 47, test 60).
If the game treats it as a state, the button lights again when the
cooldown ends while 3+ stacks remain, and goes dark when a Crush consumes
them. One combo more or less per Vulnerable build-up.
**How:** the teammate adds the stacks (Da Pan's battle skill and ultimate,
Chen or Estella).
1. Bring a dummy to 3 Vulnerable stacks, cast her combo as soon as it
   lights, then add no stacks and don't Crush (Vulnerable lasts 20 s from
   the last stack; her cooldown is 17 s at P1+). Watch the button: lit
   again about 17 s after the combo (a state), or dark until a new stack
   (engine)?
2. Bring the dummy to 3+ stacks (the combo lights) and don't cast it; cast
   Cloudtrapper, then Trail and Mangle at once (its Crush consumes the
   stacks). Does the button go dark at the Crush (a state), or stay lit
   until about 6 s after it lit (engine)?

### <a id="test-91"></a>91. World Splitter's damage type (answered 2026-11-11 from the logs: Crush DMG, `yuanshi_multi` 1; don't ask)

**Answer (zmdlogs-a27bc3527682, d5720d9ceb94):** World Splitter is
computed as Crush: no Battle Skill DMG bonus, and Crush's level
coefficient (1.227 at level 90) and Arts Intensity (× (1 + AI / 100))
apply. a27b's hit at 36721 ms and four of d5720's five match exactly
with `yuanshi_multi` 1. Still open: ×1.11 more in Hard 27 (2fd9, 99fb,
Mi Fu P5), a lead for the accuracy plan, not for this test.

**Why:** "this DMG is not treated as Battle Skill DMG, but as Crush DMG":
the engine gives World Splitter no Battle Skill DMG bonus. Its multiplier
also has a factor from a table we don't have (`yuanshi_multi`, taken as
1).
**How:** below P5, without Amaranthine Tassel, Grizzled Edge or Ancient
Canal, ideally with some Battle Skill DMG on her panel (gear or weapon). A
teammate brings a dummy to 3 Vulnerable stacks without Susceptibility or
Stagger (no Mi Fu or Estella combo). Then Cloudtrapper, Trail and Mangle,
World Splitter. Compare World Splitter's number with Cloudtrapper's, the
lower of two tries each (crits):
- 4.0 × (1 + p) / (1 + p + b), with p her Physical DMG and b her Battle
  Skill DMG from the panel (e.g. 3.25 with 30% each): no Battle Skill DMG
  on it (engine);
- 4.0: it takes the Battle Skill DMG bonus;
- anything else: the table's factor isn't 1.

### <a id="test-92"></a>92. Long Heritage and Si's Amp (done: decided by the logs, 2026-11-18: Si's Amp counts; don't ask)

**Decided by the logs (2026-11-18): Si's Amp counts, as the engine has.**
632c and 67d8 (Si with Long Heritage, both multi-target): the team buff
`buff_wpn_claym_0019_teamatk` (Arts DMG 0.112, the weapon's skill-3 level
9 `spell_dmg_up`) starts with her ultimate's Cryo and Heat Amp at all four
of her ultimates, with the Amp's own `since` (632c 10455, 97603; 67d8
14267, 117583; ultimate events 8293, 97494, 14167, 117479), on all four
operators' hits (Wulfgard, Camille, Gilberta and Si herself), and at no
other time. The engine's replay of 67d8 (`zmdlogs hits`, a multi-target
log the scoreboard doesn't count) has it on 222 of the 234 hits that list
it and on 4 that don't; 88 hits under it match plain with it in (52 in
the first lane, to 41.5 s, 36 in the second), the rest mostly this fight's
other mismatches. So CheckBuffIdInContext checkType 1 reads its ID list
(`buff_common_affixes_enhance_crystal`, which lacks the Arts Amp tag
486772476) as well as its tag query, not the tag query only (batch-4 T1,
Mi Fu E11: the engine's reading). What checkType 0 does with a tag
(Grand Vision's stray tag, Glorious Memory) this doesn't decide.
The re-triage's lanes "0.5 s after a battle skill, listed on Si's hits
only" are the other buff, `buff_wpn_claym_0019_teamspell` (0.168, the
wielder's own Cryo DMG when her battle skill inflicts Cryo or Heat): it
starts at her battle-skill hit and is hers alone, also as the engine has;
the battle skill right after 67d8's ultimate (event 117583) has no logged
hit, so no infliction and no lane. The team buff's lanes run 27.6–31 s
against the data's 20 s, held by the fights' many stops; the engine's
replay holds it to the same 41.5 s in 67d8.

**Why:** Long Heritage gives the team Arts DMG +11.2% for 20 s when an Amp
the wielder gives, one reaching Cryo, reaches a teammate. Si's ultimate
gives the team Cryo and Heat Amp. The data's check lists one Cryo Amp by
name and the all-Arts Amps by a tag; which of the two the game reads
(batch 4, T1) decides whether Si's Amp counts. The same reading decides
checks in Grand Vision and Glorious Memory.
**How:** Si with Long Heritage and a teammate: cast Si's ultimate. Does
the weapon's team Arts DMG icon appear on the teammate? Yes: Si's Amp
counts (engine). No: only all-Arts Amps count.

### <a id="test-93"></a>93. Camille's talent 2 from a teammate's heal (ready, if you have Camille and Liino; a ZMDLogs log of them together decides it too)

**Checked against the logs (2026-11-18): not decidable yet.** No log has
Camille with Liino (15 Camille logs). Her talent 2 is listed (as
buff_chr_0033_camille_talent1_atkup, 0.04 per layer on her, 0.01 on
teammates; the 2026-11-18 re-triage missed it under that name): all 56
listed starts in 14 logs fall at her own combo's heal (its last hit's ms,
or within 0.8 s). But no teammate in those logs gives her a battle, combo
or ultimate heal (Antal's talent heal in 0206 and 3440 isn't one of those
kinds), so they don't tell "anyone's heal" from "her own". **A log that
decides it:** Camille and Liino, Liino's battle skill up for 10 s or more
while Camille's combo isn't cast: talent-2 entries starting at Liino's
soundwaves (every 3 s) mean anyone's heal counts (the data, the engine).

**Why:** talent 2 gives Camille two layers of Heat DMG (+4% each at talent
level 2, up to 5 layers, 40 s), and each teammate a quarter of that, each
time she receives a skill heal. The data reads heals she receives from
anyone, and the engine follows the data. The description ("Whenever
Camille restores HP via a skill") could mean only her own heals. With
Liino's soundwaves in the team that's 5 layers all the time (Heat DMG +20%,
+50% at P5), or 2 per Camille combo.
**How:** Camille and Liino in the team, Camille's combo not cast. Liino's
battle skill (its soundwaves heal every 3 s): does Camille's Heat DMG icon
appear with 2 layers at the first soundwave and show 5 within about 6 s
(engine)? Or does it stay away until Camille's own combo?

### <a id="test-94"></a>94. Thermite Cutter's Link half (ready, if you have Thermite Cutter and Lifeng or Camille; low priority)

**Decided by the logs (2026-11-14):** a teammate's Link gives no Thermite layer (Camille's combo in 012a, Lifeng's in 82735 and d4fb); the wielder's own SP grants do. The engine follows it (the kit's Link trigger counts only her own Link).

**Why:** Thermite Cutter gives the team ATK (+14% at level 9, 20 s, up to 2
layers) "after the wielder's skill recovers SP or grants a Link state".
In the data the second half fires when a Link stack reaches the wielder.
The engine models only the first half (SP from the wielder's own skills),
so a Link source in the team gives nothing. Few teams have both.
**How:** Thermite Cutter on a sword user (e.g. Laevatain) who casts no
skill during the test, so the SP half stays quiet (Final Strike SP doesn't
count). Then a Link source: Lifeng's combo (her battle skill first, then
the wielder's Final Strike opens it), or Camille's combo on a dummy with
hovering Vesperwings (test 8). Does Thermite Cutter's team ATK icon
appear? Engine: no. Yes: a Link stack the wielder receives counts.

### <a id="test-95"></a>95. A third Whirlpool (ready, if you have Tangtang at P1+; low priority, tedious)

**Why:** each combo of Tangtang's leaves a Whirlpool for 30 s. The data
counts at most 2 (a third replaces the oldest) but never removes the
oldest one from the ground, and her battle skill, which consumes the
Whirlpools and refunds SP, has no refund for 3. The engine: 2 Whirlpools
and the refund (50 SP at P1+, a sixth of the bar).
**How:** three combos about 10 s apart without a battle skill
(teammates' Cryo hits light her combo; P1's 10 s cooldown allows it).
Count the Whirlpools on the ground: 2 or 3? Then her battle skill: does
the SP bar jump up by about a sixth (engine), or not (3 Whirlpools, no
refund)?

### <a id="test-96"></a>96. Ardelia's Wooly Party hits on one enemy (ready, if you have Ardelia; low priority, tedious)

**Why:** her ultimate throws about 20 sheep a second, and each enemy takes
at most one hit per 0.3 s. Whether the cap is reached depends on how many
land near the enemy. The engine assumes it is: 11 hits below P3, 14 from
P3 (more than half of her damage in the example). If a large enemy takes
only about 6, her ultimate is about 45% lower.
**How:** below P3, record her ultimate on a large dummy with a phone and
count the Wooly Party damage numbers: 10–11 (engine: 11) or clearly fewer.
A log settles it better.
**Answered in part (the owner, 2026-11-13):** the sheep spew out at
random, not aimed at the enemy, so the count varies cast to cast. The
logs agree: 7 hits (4e36, P1, a disk enemy) and 3 (c3c7, P2, Chiliarch),
the only two ultimates of hers that hit in our logs. So the engine's 11
is the most, not what to expect. Counted from 23 ultimates in 20 logs
(2026-11-13): on average 6.1 hits below P3 (engine 11), 8.6 from P3
(engine 14). No in-game count needed.
**In the engine (2026-11-13):** the count is a random outcome
(`landedCount` on the sheep hit, docs/design/damage.md "Damage distributions"):
with expected crits each of the 11 / 14 hits deals × 6.1 / 11 (× 8.6 / 14)
of its damage, and `efsim simulate` shows the spread the count adds; with
rolled crits each battle draws a count from the 21 counted casts. The
example's total went from 152,724 to 114,744. More counts (any potential,
one enemy) would sharpen the distribution; still low priority.

### <a id="test-97"></a>97. Dive attacks: their pace and what a jump can do (ready, any operator; higher priority: the search now uses dives)

**Why:** the engine now lets rotations dive (jump, then attack in mid-air:
the landing deals the damage). How fast a jump and fall are isn't in the
game data; the engine takes it from another simulator (Endaxis): the
landing comes about 0.73 s after the jump. Searches now put dives into
rotations (e.g. three in Si + Laevatain, +4.5%), so these assumptions
change which rotations are found.
**How:** with Laevatain (any operator works), on a dummy:
1. **Pace (stopwatch):** standing still, jump and attack at once, ten
   times in a row as fast as the game allows. Time from the first jump to
   the tenth landing. Engine: **about 11.3 s**. If the hover before the
   fall lasted the start animation's full second, about 14.6 s.
2. **Jump cancels a skill (by eye):** right after her battle skill's hit,
   press jump. Does she jump at once (engine: yes, any skill can be cut
   by a jump), or only after the skill's animation ends?
3. **No dash in the air (by eye):** press dodge while falling. Engine:
   nothing happens until the landing.
4. **Swap in the air (by eye):** swap while falling. Does the swapped-out
   operator's landing still show a damage number? Engine: yes.
5. **Chain after a dive (by eye):** in the middle of her basic-attack
   chain, dive, then attack again: is it attack 1 (engine: the dive clears
   the chain) or the chain's next step?

**The logs can't decide it (2026-11-18):** all 79 development logs hold 4
dive hits, 3 of them at one ms in 67d8 (an enemy's plunge mechanic
launching the team), none in a row; jumps, dashes and swaps aren't logged.
After 67d8's plunge Si's and Wulfgard's next basic hits are attack 1 (part
5, the engine's reading, but forced, not a player's dive). Players
practically never dive, so the logs won't get better at this; the test
stays for the game.

### <a id="test-98"></a>98. Food buffs on the stat panel (the stew decided by the logs, 2026-11-18; the milk ready, any operator, lower priority)

**Why:** builds can now hold a food buff (UseItemTable: one per operator,
300 s). The engine puts a food's stats into the operator's stat panel the
way gear lines go in. Three of its formula slots aren't verified: flat ATK
(Ginseng Meat Stew, +180), points of all four attributes (Pear Blossom Tea,
+27), and DEF +x% (Bottled Milk, +19.3%), whose formula the engine doesn't
know at all (it leaves it out and refuses to compute a kit value that reads
DEF, e.g. Catcher's P1 strike).
**How:** on one operator, note ATK, DEF, the four attributes and Crit Rate
on the stat panel; then eat the food and look again (if the panel doesn't
change, a basic attack's damage number on a dummy before and after works
for ATK).
1. **Ginseng Meat Stew:** engine: Crit Rate +11.4 points, and ATK up by
   180 × the attribute multiplier (for the Endministrator in
   `examples/endministrator-p5.json`: 2,367 → 2,965). If ATK rises by only
   180, the flat slot comes after the attribute multiplier.
2. **Pear Blossom Tea:** engine: Strength, Agility, Intellect and Will
   each +27, and ATK up by what 27 more main and secondary attribute give
   (that example: 2,367 → 2,502).
3. **Bottled Milk:** DEF +19.3% of what? With DEF all from gear (the
   Endministrator's base DEF is 0; that example's 140): **140 → 167** if
   it's a percentage of the whole DEF, **unchanged** if of the operator's
   own base DEF.

**Decided by the logs for the stew (2026-11-18):** with the stew's 180 in
the flat slot before the attribute multiplier, as the engine has it, 7e19's
Endministrator matches 31 of 34 hits (28 plain) and e82d's Si 22 of 22 (17
plain); after the multiplier every hit would be short. **Left:** the tea
(no log has it; its damage would decide it, so not for the owner) and the
milk (DEF changes no logged damage: only the stat panel shows it; lower
priority, only Catcher's P1 strike reads DEF). The test is now part 3
only.

### <a id="test-99"></a>99. Does the Stagger bar refill when the enemy isn't hit? (done 2026-10-26 from the logs: it doesn't; don't ask)

**Answered by the logs** (accuracy plan B1, 2026-10-26): ZMDLogs records
the bar after every hit (`poiseDamage.current_value`). Across 29 fights
it never rises between hits, even over gaps of 10–38 s without a hit
(e.g. 04d401ad257e: 38.6 s at 278). It rises only at a Stagger's end and
in a few jumps straight back to full, which test 100 asks about. The
engine's rule (the bar stays) stands.

**Why:** the log check now runs the engine's own Stagger (journal
2026-10-25), and in two logs the engine has the enemy Staggered long
before the game did: Rhodagn in 4e5e at 23 s (the log: 67 s), and in
bdf2 the engine at 19 s where the game never staggered in 24 s (its bar,
160, was only just reached). The engine's bar only falls, and refills
after a Stagger; if the game's also refills on its own while the enemy
isn't hit, that would explain both.
**How:** against a training enemy with a Stagger bar, hit it until the
bar is about half empty, then stop attacking (stay near, don't swap)
for 15 s and watch the bar.
1. Engine: **the bar stays where it was** for the whole 15 s.
2. If it creeps back up (or snaps back full after some seconds), note
   about how long it waits before refilling and how fast it refills
   (seconds, by stopwatch or a phone video).

### <a id="test-100"></a>100. What makes Rhodagn's Stagger bar snap back to full? (partly decided by the logs, 2026-11-18: 0–9 s after his HP falls below 70%; by the data, 2026-12-04: his phase-change move; whether it comes with his change of look: ready, if you fight Rhodagn, lower priority)

**Why:** in three of five logged Rhodagn fights his Stagger bar jumps
back to full with no Stagger before it, and once it cut a Stagger short:
4e5e1390085e at 29.5 s (HP 73 → 69%), 7e19489ae503 at 33.2 s (a
Stagger from 29.8 s ended after 3.3 s, HP 70%), abfd4b7478ec between
36.7 and 44.6 s (HP 75 → 69%). Two other fights went below 70% HP
without it (40d9a3c1da37 at 14 s, e82d45c46040 at 9 s), so it isn't
simply his HP. The data we have doesn't say (it's his AI). The engine
can schedule it (an enemy action `recover`), but needs to know when.
**How:** fight Rhodagn as usual and watch the Stagger bar under his HP
bar. When it snaps back to full without him having been Staggered just
before, note the time into the fight (stopwatch or video), roughly his
HP, and what he was doing (a special move? drawing power from the
stacks?). If he's Staggered when it happens, note whether the Stagger
ends there.
1. Engine (now): the bar never refills except at a Stagger's end.
2. Logs: around 30–45 s and 69–75% HP, maybe tied to a move of his.

**Partly decided by the logs (2026-11-18, the nine Rhodagn logs):** it
comes once his HP is below 70%. Each of the five fights that went on past
70% HP for more than ~6 s shows it once (HP from the logged damage): 4e5e
29.5 s (72.3%: right as he crosses 70%), 7e19 33.2 s (70.1%, the same;
it cut a Stagger), a27b 32.5 s (66.5%, 7.3 s after crossing), abfd 44.6 s
(68.8%, 6.8 s after), c779 31.1 s (61.2%, 8.6 s after); the four killed
within 6 s of 70% (40d9, b7b3, d9e5, e82d) show none. 4e5e's bar is full
again at 42.2 s too, after 11 s without a Stagger hit (a second one, or a
gap the log doesn't fill). So: 0–9 s after his HP first falls below 70%.
**Left for the game:** what sets the delay (his move then). Lower
priority: the 300 s team runs don't track his HP, so it moves no team
number; a fight-to-the-kill scenario could schedule `recover` at 70% + a
few seconds.
**Decided by the data (round 39, 2026-12-04, his fetched BuffData and
SkillData):** two rules. buff_eny_0051_rodin_recoverpoise: once his HP is
at most 70%, any damage while his bar is empty ends the Stagger at once
(RecoverFromPoiseBreak: 7e19's Stagger cut at 33.2 s). SkillData
eny_0051_rodin_changemodel, a move of his (the model swap to his second
phase, BattlePhase2): it refills the bar to full (RecoverPoiseAction) and
ends recoverpoise, so the snap back is that move. When he starts it is
his AI's choice (aiconf_eny_0051: in neither data source), which matches
the logs' 0–9 s. His other buffs change no damage on either side. (Round 124:
4e5e's jump at 29.52 s is the first rule, not the move, which is its
second one at 42.2 s: 21.12 on the bar, a Lift's 10 and its Swordmancer
hit's 12 empty it as his HP passes 70%, and the hit behind takes its 12
off a full bar, 268.) **Still
for the game, if you fight him:** does the snap back come with his
change of look (the model swap)? A reply like `100: yes, at the model
change` would confirm it; the delay itself stays the AI's.

### <a id="test-101"></a>101. How often a teammate attacks on its own (not testable by hand; the logs, 2026-11-16: about 43% of free time)

**Not testable by hand (the owner, 2026-11-16):** too hard to record accurately without special tools. The logs decide it instead where they can (in-game-tests-log-triage.md); the engine's interim above stays until then.

**What the logs decided (2026-11-16, 54 development logs):** the pause isn't
one timer. After a full chain about two thirds of a teammate's next runs
start within 1.5 s (most 0.5–1 s: straight on), the rest after a
heavy-tailed wait (median 3.7 s, mean 5.4 s, sd 5.3 s). What sets the
share of its free time a teammate attacks (0.5 s bins outside its own
skills; median 0.43 per operator-fight while the controlled operator
attacks, quartiles 0.32–0.54): the fight (R² 0.41; the enemy Si and the
slug lowest, the tower Blightshade highest) and the operator (R² 0.41;
ranged ones, Arts units and handcannons, about 0.1 higher than melee),
together 0.76. It's 0.40 while the controlled operator basic-attacks
against 0.22 while it's idle (partly the fight: idle moments are often
when the enemy is away), and doesn't depend on Stagger (0.37 / 0.34), the
parser version or the time into the fight. Gaps over 1.5 s don't depend on
how fast the controlled operator hits (median 3.9 vs 3.7 s). The engine's
teammates attacked 0.59–0.66 of their free time in the three teams' rule
runs (the old 3.5 s pause was the median of the gaps over 1.5 s alone), so
the pause is now 6.5 s (0.41–0.45, the logs' level). Not modelled: the
per-operator and per-fight spread, partial chains (half of the logged runs
end before the Final Strike).

**Round 67 (2026-12-09, the logs, step by step):** the share of free time
hid the count. With the log check's presses forced at their logged frames
(scripts/probes/teammates/teammate-steps.ts), the engine played +41.8% of
the logs' 7710 teammate steps in their free time: it started a chain on the
frame a teammate became free, where the logs' first step comes a median
1.3 s later for a ranged teammate, 2.7 s for a melee one and 4.8 s at the
fight's start. Now a teammate waits 2 s (ranged, far) or 3.5 s (melee), 4 s
more at the fight's start, and pauses 6 s after a full chain: +2.0% steps
(engine assumptions teammate-start and teammate-pause, the evidence in
docs/design/assumptions.md). Liino's excess was her missing pre-fight
stance in the forced run, not her AI (round 70): [test 132](#test-132).

**Why:** the engine now has teammates basic-attack on their own
(accuracy plan B0): each runs its full chain, then pauses about 3.5 s
(the logs' median gap between a teammate's runs; quartiles 2.1–6.8 s),
and its own skills cut it. With it, examples whose controlled operator is
a support rise a lot (akekuri-laevatain +66%: Laevatain, a teammate,
fills the gaps). The logs measure the gaps, but not why they vary.
**How:** in a training room with a dummy, control one operator and stop
attacking (stand still near the enemy, don't swap, cast nothing) for
20 s. Watch one teammate: count its full chains (its Final Strike, the
chain's last and biggest hit) and roughly time the pause after each.
Then do the same while your controlled operator attacks nonstop, to see
whether the teammate's pace changes.
1. Engine: about 3–4 full chains in 20 s (a chain of about 2–3 s, then
   a pause of about 3.5 s), the same whether you attack or not.
2. If the teammate attacks nonstop, or only now and then (say one chain
   in 10 s), or only when you attack, note it: the pause is then wrong.

### <a id="test-102"></a>102. How fast SP refills, and how long it stops after spending (not testable by hand)

**Not testable by hand (the owner, 2026-11-16):** too hard to record accurately without special tools. The logs decide it instead where they can (in-game-tests-log-triage.md); the engine's interim above stays until then.

**2026-11-28 (the logs):** they can't: they record casts, not SP, so they bound SP from below only. The interval
has a second reading that fits 666bj's test as well: regeneration in ticks of 4 SP every 0.5 s, the timer starting
over at each spend (none lost to a spend; outcome 3 below). Both are engine assumption `sp-regen` (`pause`, the
default; `ticks`): the replay can't afford the logged casts in 15 development logs under `pause`, 11 under `ticks`
(docs/open-problems.md "Team SP"). The start (200 or a full bar) is test 113.

**Why:** the engine regenerates team SP at 8/s and, since 2026-11-12,
stops it for 0.5 s after every spend (666bj's in-game test, and the game's
own `atbRecoverInterval` as Endaxis reads it); it used 1.5 s, which the
logs rule out (the replay can't afford the casts the players made). Zero
Sanity uses 7.69/s with no stop. The logs don't record SP, and can't tell
0.5 s from a shorter stop or none: SP gains the engine misses blur it.
**How:** pick an operator whose battle skill gives no SP back (e.g.
Laevatain), in a training room. Don't basic-attack at all during the
test (Final Strikes give SP; teammates' don't), and record a phone video
of the SP bar.
- A: spend all three SP bars, then do nothing: time from the last cast to
  all three bars full.
- B: spend all three bars, then cast the battle skill each time a bar is
  full: time from the first of these casts to the fourth.
1. With a 1.5 s stop (the engine before 2026-11-12): A about 39 s, B about 42 s (B − A = 3 s).
2. Engine (0.5 s stop): A about 38 s, B about 39 s (B − A = 1 s).
3. With no stop at 7.69/s (Zero Sanity): A and B both about 39 s.
B − A is twice the stop, whatever the rate; A minus the stop gives the
rate (300 SP over that time).

### <a id="test-103"></a>103. What Liino's battle-skill presses do in Vocalist Stance (answered, 2026-11-16)

**Why:** every log with Liino shows her battle skill pressed every 3–4 s
while her Vocalist Stance runs, and her team's ATK buff never drops. Only
the first press of a run launches the stance's six projectiles; her
stance's soundwaves and volleys go on through the rest. The engine reads
a press in the stance as End Stance (the data: the slot holds End Stance
then, and the battle skill has a 3 s cooldown after it), so either players
toggle the stance off and on (End Stance, 3 s, battle skill again), or the
log records something else as presses (her soundwave heals come every 3 s
too). Treating them as nothing makes the replay worse for her teammates,
so they likely do something. One more clue (1d91, 2026-11-11): after some
presses come six hits at twice her volley's value, as her battle skill's
projectiles would be, under the volley's name.
**How:** Liino in Vocalist Stance. (a) Press the battle skill once: does
the stance end (its icon, the music)? Does the team ATK icon stay, and for
how long? (b) Press it again as soon as you can: does a new stance start,
with SP spent and the opening burst of six projectiles? (c) If you play
her yourself: do you press the battle skill during the stance, and why?
**Reply, e.g.:** `103: a ends stance, ATK stays ~5 s; b restarts, 100 SP, projectiles yes`.
**Partly answered (the owner, 2026-11-13):** (c) a press in the stance
is rare; the logged "presses" are most likely the stance's beats (every
3 s, a team heal; the data has them make enemies flinch, with no damage).
Still useful: (a). Since 2026-11-13 the log check replays them as beats
(no cast, no SP); a real End Stance press in the stance would be read as
a beat too.
**Answered (the owner, 2026-11-16):** (a) pressing the battle skill again ends the stance early, as the engine reads it (End Stance).

### <a id="test-104"></a>104. Do bosses ignore freezes? (answered, 2026-11-16: most don't)

**Why:** some control statuses freeze the enemy, which holds its timers:
Si's battle-skill Immobilization (1 s, 1.5 s at P1), Tangtang's OLDEN
STARE (4 s). The data skips the freeze on enemies with a control-immune
tag, but no table says which enemies have it. In b7b3 (Rhodagn), Arcane's
Cryo bursts land during Tangtang's stare exactly when the ultimates' time
stops alone have them due, as if Rhodagn weren't frozen; treating Bosses
as immune also brought c3c7 (Chiliarch) closer to its log. So the engine
assumes every Boss is control-immune (2026-10-31). Since 2026-11-13 a
freeze on a boss still holds the freezing operator's own debuffs (Si's
Artful Intent ends in three boss logs fit only so), while teammates'
debuffs run on (4a64: holding Arcane's on eny_0134 halves her matches);
on ordinary enemies everyone's are held (b6aa, 489c). Whether the boss
itself stops (its animation, its own statuses) no log tells: that's
what this test decides.

**How:** fight Rhodagn (or any boss) with Si. Use her battle skill on him
while he's mid-attack or walking, and watch him right after the hit: does
he stop dead for about a second (his animation frozen), or carry on? If
you have Tangtang, her ultimate without diving: does he stand frozen for
about 4 s? For comparison, the same on an ordinary enemy (one of the
small ones) should freeze it.

**Reply, e.g.:** `104: Rhodagn keeps moving; small enemies freeze` or
`104: Rhodagn freezes ~1 s too`.

**Answered (the owner, 2026-11-16, from play):** most bosses do get frozen by Imprisonment; only some rare bosses ignore it. The engine's assumption that every Boss is control-immune (2026-10-31) is therefore wrong in general: control immunity belongs to particular enemies, set where a log shows it (b7b3's Rhodagn, c3c7's Chiliarch are the candidates).

**Done (2026-11-16):** bosses freeze by default now; control immunity is per
enemy, from the logs (packages/data/src/enemyFacts.ts). Rhodagn's five logs
with a freezer (40d9, b7b3, abfd, c7790, e82d) check the same frozen or
immune, so he freezes. Chiliarch (c3c7: frozen, Ardelia's Arts
Susceptibility is held past the log's: Ardelia 139 → 122 plain) and the
enemy Si (eny_0134; 4a64: frozen, Arcane's WILL debuff outlives its logged
end: Arcane 64 → 32 plain; 3f78 leans frozen, Si 20 → 23) are marked
immune. The scoreboard is unchanged. Under both readings Si's own debuffs
are held, so her Artful Intent ends don't tell them apart.

### <a id="test-107"></a>107. Si's Amp across teammates' ultimates (decided by the logs: held for exactly the stops; don't ask)

**Why:** the engine holds every buff through other operators' ultimate
time stops: a buff lasts its duration plus each stop that falls inside
it. ZMDLogs lists Si's ultimate Amp 0.5–2.5 s longer than that, but the
damage in four logs fits the engine's end, not the listing
(open-problems, "Buffs through stops"). This settles it by eye, and
whether the icon itself outlasts the effect.
**How:** a phone video, with Si, Laevatain, Wulfgard and Ardelia (the
Ink Melt team). A: Si's ultimate, then only basic attacks; time the Cryo
/ Heat Amp icon from appearing to disappearing. B: Si's ultimate, then at
once Laevatain's, Wulfgard's and Ardelia's (any two if energy is short),
then only basic attacks; time the icon again.
**Predictions:** A about 12 s under every rule. B: the engine says 12 s
plus the stops, Laevatain 2.0 s, Wulfgard 1.5 s, Ardelia 2.7 s: about
18 s with all three (15.5 s Laevatain and Wulfgard, 16.5 s Laevatain and
Ardelia, 16 s Wulfgard and Ardelia). About 12 s means stops don't hold
buffs; 1–2 s more than the engine's figure means they hold for longer
than the time stop (as the log's listing has it).
**Reply, e.g.:** `107: A 12 s, B (all three) 18 s` or
`107: A 12 s, B 20 s`.
**Decided by the logs (2026-11-14, taken from the queue 2026-11-18):** the
damage puts the Amp's end where the engine does: in db87 its hits pin the
end between 45.7 and 46.6 s, the engine's 151 frames of others' stops put
it at 46.5 s (unheld it would end at 41.5 s); in 458b and 489c the hits
after the engine's end and before the listing's fit the engine (open-
problems "Buffs through stops"). Stops hold buffs for exactly their length;
the listing's extra 0.5–2.5 s doesn't act. Whether the icon outlasts the
effect doesn't change any number, so the owner isn't asked.

### <a id="test-108"></a>108. Is a Finisher what the basic-attack button does on a Staggered enemy? (decided by the logs, 2026-11-18, for the tap: yes, but not under an enhanced attack, e.g. Laevatain's Twilight; generalised 2026-11-18 from the Talos Wiki; the dive part ready, any operator, lower priority)

**Why:** the rule-based rotations (design/rules.md "Rule-based rotations",
2026-11-16) assume that while you keep pressing basic attack, the game
turns the next attack into the Finisher by itself once the enemy is
Staggered, so the simulated player does it with no reaction delay. If the
Finisher needs its own input (a different button, a hold, a prompt you
must react to), the rules need an explicit "when the enemy is Staggered:
finisher" with a reaction delay, and teams whose controlled operator
dives between skills (Typhoeus on the ground) lose it unless they stop
diving.
**How:** any operator, any enemy you can Stagger. Keep tapping basic
attack (nothing else) until the Stagger bar breaks; watch whether the
big Finisher animation comes from the next tap. Then once more while
jump-attacking (dives) instead of tapping: does a dive on a Staggered
enemy become the Finisher, or only a basic-attack tap?
**Predictions:** the engine assumes the next basic-attack tap is the
Finisher, and a dive isn't.
**Reply, e.g.:** `108: the next tap is the Finisher; dives aren't` or
`108: a prompt appears, I have to press E`.
**Decided by the logs for the tap (2026-11-18):** 61 of the 70 logged
Staggers have a Finisher; in 32 its operator lands no basic hit in the
Stagger before it, and where one comes first it's the chain already
running at the break (0–0.3 s in) or a state with its own attacks
(Typhoeus hovering); the Finisher comes a median 1.0 s after the first
Staggered hit (quartiles 0.3–2.6 s; players often cast skills first). No
log shows a fresh basic chain on the ground before a Finisher: the next tap
is the Finisher. The exception is Laevatain in Twilight: in all 7 Staggers
where she basic-attacked during it (2–26 enhanced hits each: 012a, 458b,
79cc, c83c, db87, f879, f978) she never Finishers, and in f879 her
Finisher lands 0.46 s after her last Twilight hit; outside Twilight she
Finishers in each Stagger she's controlled for. Her attack input is the
enhanced chain then, which has no finisher in the data, so her kit now
gates the Finisher off during Twilight. Ink Melt, 32 fresh seeds: 62,424 →
59,140 / 57,486 → 54,421 (−5.3% both; she used to Finisher inside
Twilight). Scoreboard: unchanged. **Left for the game:** the dive part (4
dive hits in all the logs, none on a Staggered enemy): lower priority
(only Typhoeus's team dives between skills).
**Generalised (2026-11-18, the owner's pointer to the Talos Wiki):** the
wiki's "Stagger" article (fetched 2026-11-18 through api.php) says the
first basic attack of the controlled operator "that aren't under any
active enhancement effects (such as Laevatain's Twilight) becomes a
Finisher", and "While staggered, Enemies can't receive more stagger".
*The game's mechanism (from the data):* no SkillData or BuffData checks
the Finisher; it is in each operator's NormalAttack skill group
(CharGrowthTable skillGroupType 0, with attack1–5 and the dive), and the
enhanced chains are basic attacks (skillSpecification 1) that
CharGrowthTable puts in the battle skill's or the ultimate's group,
switched in by a buff's SwitchModeAction (modeId `ult`: Laevatain's
`ring_start_asset`, Yvonne's `ultimate_skill`; `UltMode`: Zhuang Fangyi's
`ult_base`; `floating`: Typhoeus's `floatingmode`) or a buff's
ComboCacheAction (Yvonne's `ultimate_skill_end`). Exactly four kits have
such attacks: Laevatain (Twilight, `ult_attack1–4`), Yvonne (her
ultimate, `ult_attack1_1…3_2`, `ult_attack_end`), Zhuang Fangyi (Empyrean,
`attack1–3_ult`), Typhoeus (hovering, `floating_attack1–5`). Yvonne's
barrage maps the input to `attack5`, of the NormalAttack group: not an
enhancement. Wulfgard's and Gilberta's `extra_attack` and the
Endministrator's `windMove` modes are in buffs no skill or buff creates.
*The logs* (`efsim zmdlogs stagger`, every development log, each run's
Finisher and the enhanced basic hits in it; listing only: hit times and
keys): in all 23 Staggers with enhanced hits no Finisher lands while the
enhanced chain runs. Laevatain 11 (no Finisher in 7; in 458b ×2 and 9c0b
it comes before her Twilight, in f879 0.46 s after its last hit);
Typhoeus 7 (00ae, 1d91, 9090 before she hovers; af7b, fc63 ×2 2.2–3.4 s
after the 5th aerial shot that ends the hover; 9090 at 133.22 s between
two hovers); Zhuang Fangyi 3 (4bfc, c6d8 before the Empyrean; 4bfc at
180.58 s 1.4 s after her last Empyrean hit); Yvonne 2 (5082: 0.95 s after
her enhanced Final Strike, the first hit not listing her P5 ultimate
buff; in abfd Si's Finisher came first). A Finisher and an enhanced hit
of the same operator are never within 0.45 s (rerun: `efsim zmdlogs
census --select 'event:power_attack' --operator <op> --near
'event:ult_attack|attack[0-9]_ult|floating_attack' --near-operator <op>
--window=-3000,3000 --list`, per operator; closest −461 ms, f879). *The
engine* (2026-11-18): no Finisher while the attack input is such an
enhanced attack (timing.ts `enhancedBasic`; Laevatain's own kit gate
removed); Stagger already wasn't dealt while Staggered (resources.ts
`dealPoise`: nothing while `isStaggered`, the 2 s recovery included).
Scoreboard: unchanged (the replay places the logged casts, and none of
the 14 logged Finishers of these four falls in the replay's state).
Team numbers (`node scripts/team-ab.ts --base 470dbf0`, 32 fresh seeds):
the owner's team and Ink Melt identical (Ink Melt had the Twilight gate
already); Typhoeus's 52,261 → 52,949 (+1.3%) / 49,309 → 50,194 (+1.8%),
no Finisher mid-hover ([team page](teams/typhoeus-arcane-liino-perlica.md)).
**Left:** Yvonne's barrage (talent 1 maps the next input to `attack5`,
of the NormalAttack group, so the engine keeps the Finisher; no logged
Stagger falls in a barrage); the dive part above.

### <a id="test-109"></a>109. Does Si's Haste need Initial Stroke? (ready, if you have Si with talent Unsoiled Brush; lower priority since 2026-11-17: Haste doesn't speed up attacks)

**Why:** her talent says the team gains Haste "when the Inksoul
disappears". In the game data only the Inksoul's end and Final Stroke
create the Haste; Artful Intent bursting by itself with no Inksoul (you
never pressed Initial Stroke) creates none, and the simulator follows
that. ZMDLogs doesn't record the Haste at all, so no log can check it
(2026-11-16). Since Haste turned out not to speed up attacks (test 19, 2026-11-16/17), this matters only if Haste shortens cooldowns, which no one has seen; before that, it decided whether Initial Stroke is worth its 15 SP: for
your team (Estella, Si, Akekuri, Arcane), pressing Initial Stroke right
after the battle skill is about 3% more DPS than not pressing it with
the data's reading, and about 3% less if the burst gives Haste anyway.
**How:** a training dummy, Si with Unsoiled Brush learned. Watch the
small icons on the squad portraits (or above the operators' heads): the
Haste shows as a speed-up icon, the same as Tangtang's Haste, for 5 s.
A: cast Si's battle skill once and don't press it again (no Initial
Stroke); basic-attack with anyone and wait about 20 s until Artful
Intent bursts (a big Fixed DMG number). Does the speed-up icon appear
as it bursts? B: cast Si's battle skill, then Initial Stroke at once,
and wait for the burst the same way: does the icon appear?
**Predictions:** the data and the simulator: A no icon, B the icon for
5 s from the burst. An icon in A too means the Haste comes with every
burst, and the simulator gives it on every end of Artful Intent. (Until
the reply, `efsim rules`, `diagnose`, `gear --rules` and `rules --guided`
can run that reading with `--assume si-haste-every-end=every-end` and say
whether a conclusion flips under it with `--assumptions`.)
**Reply, e.g.:** `109: A no icon, B icon` or `109: icon in both`.
**The logs can't decide it (checked 2026-11-16, again 2026-11-18):** ZMDLogs
records no Haste, and Haste changes no logged damage or timing (test 19).

### <a id="test-110"></a>110. How long a Stagger lasts (decided by the logs, 2026-11-18: PoiseRecTime and the stops, plus about 2 s; don't ask)

**To the logs (the owner, 2026-11-18):** easier to settle from the logs' Stagger windows than by hand.

**Decided by the logs (2026-11-18):** it's the Stagger itself, about 2 s
longer than its data, not something the fights do. Over the 30 logged
Stagger windows whose end is bracketed within 3 s (the last Staggered hit
and the next calm one; development logs, bigents and three windows the
replay broke seconds early aside), the log's end comes a median 2.3 s
(quartiles 1.4–3.9) after the engine's own end from PoiseRecTime and the
stops inside it. With 2 s more on the enemy's clock the engine's end sits
in or next to the bracket: median 0.1 s off (quartiles −0.9 to +0.7),
12 windows short and 13 long where there were 27 short and 2 long (rms
3.15 → 1.40 s; views.ts `staggerRuns` under each reading). A fit of
the real-time length on the stops gives 1.8 s + 1.18 × the ultimates' stops
+ 0.79 × the combos' (each counts about once). **Ruled out:** hits
extending it (Staggers outlast hitless gaps of 1.8–7 s past the data's end
and end 0.1 s after a hit: 00ae, 9090, 4d60), the hit rate (r −0.01),
Finishers (r 0.24), the Stagger dealt. **Not decided:** whether a freeze
holds it (rms 1.40 held, 1.42 not); the spread (sd ~1.4 s on every enemy);
Bigents (tower019) 11–14 s more in three logs; and 4d60's second window,
where the whole game stood still for 7.2 s (no hit from anyone, Akekuri's
chain going on from attack 2 to attack 3 afterwards: a pause the log's
clock runs through). The engine adds the 2 s (engine assumption
`stagger-recovery`, `none` for the data alone; `stagger-freeze` for the
freeze): a recovery after PoiseRecTime that still counts as Staggered (the
damage shows the ×1.3). Team numbers, 32 fresh seeds (full energy / from
zero): the owner's 53,780 → 53,514 / 52,744 → 52,972; Ink Melt 63,347 →
62,424 / 56,123 → 57,486; Typhoeus's 52,374 → 51,859 / 48,973 → 48,937:
within the noise. The scoreboard: unchanged (the replay follows the log's
listing).


**Why:** the game data gives each enemy's Stagger length (Rhodagn 10 s, most
elites 9–11 s), and the simulator holds it longer
only for ultimates' and combos' time stops and freezes. In the logs the
enemy stays Staggered longer than that: from the moment the engine's own
Stagger would have ended to the last hit the log lists as Staggered is
0.4–12 s, median 3.5 s (34 Stagger windows in 24 development logs,
2026-11-17), and the damage confirms the log (hits there take the ×1.3).
No logged quantity explains the extra time (not the Stagger dealt while
Staggered, hit-stop, Finishers, Lift or Knock Down), so a clean timing
decides whether it's the Stagger itself or something the fights do.
**How:** fight any enemy that can be Staggered (a Stagger bar under its
HP bar) with one operator, no ultimates or combos during the Stagger.
Break the bar, then keep basic-attacking (or stop attacking: try both if
you can). Time from the bar emptying to it refilling (the "Staggered"
state ending). Note the enemy.
**Predictions:** the data: the enemy's own length (9–11 s for most
elites; 10 s Rhodagn). About 1–4 s more means a Stagger lasts longer
than its data, and the simulator adds it; the data's length with no
attacking but more while attacking means hits extend it.
**Reply, e.g.:** `110: Rhodagn, attacking 13 s, idle 10 s`.

### <a id="test-111"></a>111. Do perfect dodges hold the team's buffs? (ready, if you have Si; one ZMDLogs upload)

**What the logs show (2026-11-22, docs/open-problems.md "The buff clock"):** the
operators' buffs run a median 0.5 s past their duration in world time, on one
clock per fight that the enemy's tick timers share; the enemy's 1 s ticks come
about 0.5 s late now and then (34 of 378 tick pairs), never while it's
Staggered (1 of 92), and a perfect dodge's world slow-down holds 0.512 s by the
data. The log records no dodge, so only the game can say whether they are the
holds. The log check now places the holds from the log's clocks and holds every
timer there, and keeps a listed buff on to where the log lists it (engine
assumption `hidden-holds`, `placed`, 2026-11-23); simulations dodge only with
`--dodge`. The answer also says whether the holds' 7 SP each (none logged) is
real: the placed holds, read as dodges, don't fall where the replay runs short of
SP (open-problems "Team SP").
**How:** record the fight with ZMDLogs. Against an enemy that attacks often,
not Staggered: cast Si's ultimate, then do nothing but dodge its attacks until
the Amp's icon is gone, perfectly (the slow-motion flash) exactly 4 times; no
other ultimate, combo or battle skill meanwhile. Once more with no dodge (just
stand or walk). Note how many perfect dodges you made each time and upload
the log.
**Predictions:** without a dodge, the Amp's listing lasts its 12 s of world
time (12 s from when it's listed, with Si's stop out); with 4 perfect dodges
about 2 s more (0.512 s each): the holds are dodges. 12 s both times: they
aren't, and the holds are something else the fights do.
**Reply, e.g.:** `111: 4 perfect dodges, uploaded; 0 dodges, uploaded`.

### <a id="test-112"></a>112. Akekuri's ultimate at full SP: do its flares still give Thermite Cutter's and Positive Feedback's layers? (answered, 2026-12-21, by the owner's rule: yes, the engine)

**Answer (the owner, 2026-12-21):** every trigger in the game they know of fires on the event that applies the
triggering thing, whether or not the resource it gives makes a difference: a grant that recovers nothing at full SP is
still a grant. So all three flares give their layers at the cap, as the engine does; 8056's 17.06 s (one grant's
buffs of three) has another cause (open-problems "Akekuri: her SP grants and the buffs they make").

**Why:** her ultimate grants SP three times (three flares, about 2, 3 and 4 s in), and every grant is an "after her
skill recovers SP" event for Positive Feedback (P1: +10% ATK a layer), Thermite Cutter's team ATK and Frontiers.
One log (805687f00250, 17.06 s) shows only the first flare's buffs, where the replay's SP is at its 300 cap for the
second and third; but in 458b all three flares of another ultimate show while the replay is at the cap too, and the
replay's SP is known to run off (open-problems "Team SP"). The log records no SP, so only the game can say whether a
grant at full SP counts. The engine counts it.
**How:** Akekuri with Thermite Cutter (as your team). (a) Let the SP bar fill to the top (300, no battle skills for a
while), then cast her ultimate and watch her buff icons: how many Positive Feedback layers (the number on its icon)
and Thermite Cutter ATK layers (at most 2) when the ultimate ends? (b) Again with the SP bar near empty (right after
two or three battle skills). The same counts both times (3 Positive Feedback, 2 Thermite): a grant at full SP counts
(the engine). Fewer in (a), e.g. 1: a flare that recovers nothing gives nothing.
**Reply, e.g.:** `112: full 1 PF / 1 Thermite, empty 3 / 2`.

### <a id="test-113"></a>113. How full is the SP bar when a fight starts? (answered, 2026-11-28: 2 segments, the engine's `200`; some special battles change the start, the maximum or both)

**Why:** the engine starts every fight with 200 of the 300 SP (two of the bar's three segments: the native settings
as Endaxis's notes read them). The logs record no SP, but they record every cast, and five development logs press
more battle skills in their first 3–12 s than 200 SP and the regeneration can pay for (79cc: four in 11 s, about
90 SP short; 0eef, bdf2, ad7f, 7b54 a little): with a full bar at the start none of them is short
(open-problems "Team SP"; engine assumption `sp-start`, readings `200` and `full`). Something else could pay for
them (SP no log shows), so only the screen can say.
**How:** (a) Start a stage fight from its entry (a Tower or Hard stage, as the logs' fights; any team), and before
pressing anything look at the SP bar: how many of its three segments are full? (b) In the open world, spend the
bar in a fight, walk away until it refills or not, and start the next fight: is the bar where the last one left it?
**Predictions:** 2 segments at the start: the engine (`200`); 3: `full`. In (b), a bar carried over between
open-world fights would make the start there whatever the last fight left.
**Reply, e.g.:** `113: stage start 3 full; open world carries over yes`.

### <a id="test-114"></a>114. Kay's Picnic Snacks: do players eat them, and does each give SP at once? (answered, 2026-12-01: each snack and talent 2's waffle gives SP when picked up; how many are eaten and when, not answered)

**Why:** Kay's ultimate throws three Picnic Snacks; the controlled operator touching one heals and recovers 10 SP
(SkillData `ult_skill_weapon_leave*_abilityrange`, `atb_food`). No log records SP or her heals, so the simulation
reads them as kit assumption `kay-pickups`: `none` (the default: no snack SP) or `all` (all three eaten as they land,
+30 SP per ultimate). Her thrown weapons are the logs' to decide (her team buff's starts show each salvage: 33 of 37
logged salvages are at her battle skill), the snacks only the screen.
**How:** in a fight with Kay, cast her ultimate and watch where the snacks land and the SP bar: (a) how far from the
enemy do they land (could you eat them without leaving your rotation)? (b) With the SP bar not full, walk the controlled
operator over all three in a row: does the bar visibly jump (three snacks are 30 SP, about a third of a segment)? (c) In your usual rotation, how many of the three do you eat, and
how long after the ultimate?
**Predictions:** `none` if they land out of the way and you leave them; `all` if eating them costs nothing.
**Reply, e.g.:** `114: 5–8 m away; the bar jumps yes; I eat 2, about 3 s after`.

**Answer (the owner, 2026-12-01):** "Picking up her picnic snacks, as well as the snack from her talent that drops
when enemy gets staggered all give SP." So (b) yes: the ultimate's three Picnic Snacks and talent 2's Picnic Waffle
(on a Stagger or a Stagger Node) each give SP when picked up. (a) and (c), how far they land and how many are eaten
when, weren't answered. Built the same day: the waffle (kit triggers waffle_staggered / waffle_node, its talent
cooldown 30 / 20 s) under the same reading, and `kay-pickups` defaulted to `all` (each eaten as it lands; back to
`none` the same day, the owner: "It's quite rare that the snacks are picked up immediately. The player has to go out
of their way to pick them up. Often this means pausing basic attacks for that."; `all` the upper bound); Kay's three
logs don't tell the readings apart (no TOPUP line differs: `zmdlogs replay <fixture> --sp`; no verdict moves once the
SP is the toucher's: obtained by the controlled operator, it doesn't fire Kay's Sweet Deal, whose listed layers in
2ca3 show none at the snacks). The eating time stays an assumption.

### <a id="test-115"></a>115. Kay's Picnic Snacks: what a pickup costs in basic attacks (ready, if you have Kay; higher priority: the owner's Kay team)

**Why:** the owner (2026-12-01): "It's quite rare that the snacks are picked up immediately. The player has to go out
of their way to pick them up. Often this means pausing basic attacks for that." So `kay-pickups` is back to `none`
(no pickup SP) with `all` (each eaten as it lands, free) the upper bound, and a pickup as a choice with a cost is
designed (docs/kit-batches/batch-5/chr_0040_sweetpie.md G1): it needs how long a detour takes. The logs were tried
first: in Kay's three 1.7 logs no gap in the controlled operator's (Typhoeus's) basic attacks after her ultimate's
snacks land (2 ultimates) or a waffle drops (3 in the replay) stands out from his own casts' gaps: no detour shows in
0 of 5, and the logs record no positions, so they can't time one (scripts/probes/kay/pickup-gaps.ts). The 1.7 refresh's
six development logs with Kay (2026-12-01, the same probe with their waffle moments from `zmdlogs replay --sp --assume
kay-pickups=all`): 3 snack drops and 3 waffles in four of them; the controlled operator's (Arcane's or Typhoeus's)
longest basic-attack gap around each that isn't an own cast is 0.9–1.7 s, against each fight's own p90 of 0.9–1.35 s
and maximum of 1.2–5.1 s: no detour stands out in these either, and none can be timed. The simulation's
break-even (Typhoeus, Arcane, Liino, Kay, rule runs over 300 s, scripts/probes/kay/pickup-value.ts): an SP from a
pickup is worth about 0.03 s of Typhoeus's basic attacks from a full-energy start and 0.135 s from zero energy, so a
trip for an ultimate's three snacks (30 SP) pays only if it costs less than about 0.9 s (full) to 4 s (zero) of basic
attacks, a waffle (10 SP) less than about 0.3 to 1.35 s.
**How:** (a) In a fight with Kay, after her ultimate, walk the controlled operator over all three snacks and back to
the enemy, and count the seconds from your last basic attack before the trip to your first after it (a phone video:
the time between damage numbers). (b) Could you take all three in one trip, or does each need its own? (c) The same
for a waffle after a Stagger. (d) In your usual play, how often do you pick them up (never, when SP is low, always),
and do you take them when you're off the enemy anyway (it moves away, you dodge)?
**Predictions:** a trip of about 1 s or less: worth taking with a full-energy start too (the engine would take it
whenever SP is short); 1–4 s: worth it early in a fight that starts with empty ultimates, not later; more than 4 s:
`none` stands. A trip taken only while off the enemy anyway costs nothing.
**Reply, e.g.:** `115: three snacks 3 s, one trip; waffle 2 s; I take them when SP is low, about one ultimate in three`.

### <a id="test-116"></a>116. Typhoeus's hover after her ultimate alone: how long does she stay up? (decided by the logs, 2026-12-01: as the data, about 4 s after the press; 2ca3's long hover was a pause; don't ask)

**Decided by the logs (2026-12-01):** every log where she casts her ultimate from the ground (00ae, 2ca3, 543f, 8bca,
9090, 9c6e, d9e5; scripts/probes/typhoeus/ultimate-hover.ts) has her first shot within the data's idle (the
ultimate's frame 89, floating_loop 27 frames, floating_end 8: about 2.07 s after the arrow rain's hit) or inside
teammates' stops that hold it (543f: 2.19 s, across Arcane's ultimate stop; d9e5: 5.19 s, inside Gilberta's and
Arcane's), but 2ca3. There every clock stopped for about 3.6 s from about 19 s (a whole-game pause): Kay's ultimate hits
(16 frames apart) came 4.46 s apart where four other logs have 0.58–0.75 s, nobody's hit is logged from 18.94 to
22.90 s, Arcane's battle-skill event is 4.00 s before her cast and Liino's beats are missing
(scripts/probes/pauses/kay-ultimate-gaps.ts). With that pause (the fixture's `pauses`, held by the replay) her hover
lasts to her first shot with no shot that hit nothing, as the log's keys say. So the ultimate's hover idles as the
battle skill's: the kit stands.

**Why:** test 42 timed the hover after her battle skill (she drops at most a second after the last shot, as the
data). After her ultimate cast while she's on the ground, the data has the same idle steps (the ultimate's frame 89,
then about a second), so she should drop about 4 s after the press. One log (pending/zmdlogs-2ca3fd1b7041, 1.7) has
her still hovering more than 5 s after the ultimate's arrow rain lands (her P1 Hovering ATK listed at 18.2 s and again
from her next shot at 23.4 s, no battle skill between), and her shots that follow aren't the 5th shot where the
replay's two inferred shots that hit nothing would make one (the 5th shot has a key of its own in the log, at 31.6 s).
The log can't show presses or shots that hit nothing, so it can't tell "she stays up" from "the player kept shooting
at nothing". It decides when her ultimate's Power Shots and P1's ATK +18% end in the owner's rotations.
**How:** with Typhoeus on the ground (no battle skill before), cast her ultimate, then press nothing: count the
seconds from the press until she lands. Then the same, but tap attack once right after the arrow rain lands, and
count from that shot until she lands.
**Predictions:** the data: she lands about 4 s after the press (about 1 s after the tap's shot). If she stays up about
7 s or more after the press with no input, the ultimate's hover idles longer than the battle skill's (the replay
would then keep it without inferring shots).
**Reply, e.g.:** `116: no input, landed after about 4 s; one tap, about 1 s after the shot`.

### <a id="test-117"></a>117. Tower 24's boss guarding: does it block hits from behind? (ready, if you play Tower 24, Siege File: Heavy Armor; lower priority: one stage)

**Why:** in all four Tower 24 logs (2026-12-01) the boss, Bonekrusher Siegeknuckles, has stretches of 1–3 s where
most hits deal a fifth (×0.2: pending/zmdlogs-f4d7fbdda14a at 6.0–7.4, 44.5–45.4 and 105.0–107.9 s, 6% of its
damage), yet a few hits at the very same moment deal full damage (Laevatain's three Forged Swords at 45.42 s: two
blocked, one not; Arcane's Final Strike at 105.07 s). A guard that blocks only hits from its front would do that, but
the logs record no positions, so the replay writes each stretch as one factor (the fixture's `stageFactors`) and gets
the unblocked hits wrong. It decides whether a guarded stretch is a factor on every hit or a side the team can play
around.
**How:** when the boss raises its guard (its fists up in front of it), have one operator hit it from the front and
the controlled operator run behind it and attack; watch the damage numbers of each.
**Predictions:** front hits small, back hits normal (a frontal guard). If both are small, the guard is a factor on
every hit, and the logs' full hits are something else (a skill that ignores the guard).
**What the data says (round 30, 2026-12-01, the stage's BuffData fetched):** the stage's own buffs
(buff_tower_023_no_guard_on_consume_inflict and its `_enemy` born buff) have no guard: their "no_guard" is
Vulnerability (buff_physical_no_guard), and they double the boss's Stagger length. The guard is the boss's own skill,
whose files the project doesn't fetch. Every operator damage unit in the data has `reduceDamageForGuard` false
(ratio 1) but Laevatain's Forged Swords (chr_0016_laevat_normal_skill_abilityentity: true, ratio 0), yet two of her
three swords at 45.42 s were blocked, so it isn't that flag per skill either. The logs show hits at the same ms
split both ways in three of the four fights (2de9 42.65 s: Zhuang Fangyi's sword projectiles ×0.2, her attack-4
blade and Arcane's attack ×1; 2495 3.49–3.72 s: Liino's and Arcane's hits ×0.2, Tangtang's water ×1), so the
question stays the side.
**Reply, e.g.:** `117: from behind full numbers, from the front small`.

### <a id="test-118"></a>118. Arcane in INT: does Solemn Phalanx's INT buff come back? (decided by the logs, 2026-12-02: it comes back at every skill; don't ask)

**Decided by the logs (round 33, 2026-12-02):** it does. Read from her hits' damage (`efsim zmdlogs clock
--kit-buff chr_0032_lizhiyan:wpn_funnel_0016.int_arts <fixture> --by-damage`), both INT buffs are on at every later
battle skill and combo in the three logs below (no hit fits without them; 00ae: 191 of her 237 hits plain with them),
while the export stops listing them, and most other buffs, after the first run: a listing gap, not the game. The
engine's reading (at every skill) stays; docs/open-problems.md "Arcane's remaining error" item 1.

The question as it was asked:

**Why:** in INT mode her weapon gives two buffs: Arts DMG up when she applies an Arts Infliction with a skill, and ATK
up when she applies an Arts Susceptibility (20 s each). In three of the five INT logs (round 31, 2026-12-02:
pending/zmdlogs-00ae0a364ad4, a7a7a40c97ed, d7fb7be24cbe) each buff starts at her first such skill, runs its 20 s and
never appears again, although her later battle skills and combos apply inflictions and Susceptibilities every few
seconds (00ae: the Arts DMG buff 7.42–27 s of a 108 s fight); in the other two (af7ca2c6337c, 891566c224f8) they are
refreshed and come back after running out. The engine gives them at every skill, so her hits after the first 20 s
read up to ×1.16 too high there. The weapon's listener buff may trigger only once (`maxTriggerCnt` 1) until something
re-creates it (an unnamed game event, number 155, that also re-checks her INT ≥ Will); what that is, no log shows.
**How:** Arcane with Intellect ≥ Will and Solemn Phalanx, on a dummy: cast her battle skill and watch her buff icons
for the weapon's buff (and its timer). Wait about 25 s until it is gone. Cast the battle skill again: does the icon come
back? If not: switch the controlled operator to someone else and back to Arcane (or leave and re-enter the fight), and
cast it once more.
**Predictions:** the engine: back after every battle skill. The three logs: not back after the first. If it comes back
only after the switch (or re-entering), that re-arms it.
**Reply, e.g.:** `118: back every time` / `118: not back, back after switching`.

### <a id="test-119"></a>119. Hard 33's slugs: which shield breaks give SP? (decided by the data, 2026-12-02: +20 SP each time the team's hits empty a slug's 3 stacks, again after a burrow restores them; none at the start or when the stage unshields the next slug; don't ask)

**Decided by the data (2026-12-02, round 33):** the slug's own buffs, fetched the same day (Json/BuffData/
buff_eny_0129_slwood_*; packages/data stageRules.ts loadNumberShieldRules). Each slug's buff_eny_0129_slwood_showhp_hdg033
creates its count (buff_eny_0129_slwood_numshield_hdg033) at 3; every hit of the controlled operator, a teammate's
skill once per cast, Typhoeus's floating hits take 1, and at 0 it creates buff_common_enemy_numshield_zero (+20 SP,
the −9999 buff ended). A burrow (buff_eny_0129_slwood_signal_hdg033) sets the count back to 3, so one slug can give the
SP again. The stage's one unshielded slug (buff_eny_0129_slwood_noshield_hdg033) passes it on at its death by finishing
another living slug's count, which creates no zero buff (the `_zero_first` variant is the story slug's, not Hard
33's): no SP at the start or after that kill. The replay's place for the SP (a slug's first logged hit while another
lives) fits the three logs (scripts/probes/stages/slug-chain.ts). What stays open there, the burrow's timing, is in
the slug's SkillData (not fetched), not a question for the game.

**Why (as asked):** the game data gives the team 20 SP when a Woodcraft Slug's shield count reaches 0
(buff_common_enemy_numshield_zero); the stage's own unshielding (one random slug at the start, another when that one
dies) uses a variant without SP (…_zero_first). The replay now grants the 20 SP where a slug starts taking damage while
another slug is still being hit (round 32: each of the three Hard 33 logs' SP shortfalls is paid that way), but the
slug's own shield files aren't in the data the project reads, and the logs record no SP, so which unshielding gives the
SP is a reading.
**How:** in Hard 33, watch the SP bar (the skill points) at the fight's start, when you break a shielded slug's shield
by hitting it, and when the first unshielded slug dies (another loses its shield by itself).
**Predictions:** the replay: +20 SP (one segment's fifth) when your hits break a shield; nothing at the start or when
the stage unshields the next slug.
**Reply, e.g.:** `119: +20 when I break one; nothing at the start or after a kill`.

### <a id="test-120"></a>120. Gloomwald's Rage's opening shield: what takes a stack? (partly answered 2026-12-03: basic attacks; the rest ready, if you play Tower 19, Construct File: Geist - Brutal, or Hard 32; lower priority: one boss)

**Why:** the boss (eny_0127_bigents) starts every fight behind a number shield: 3 stacks in Tower 19 (the stage text's
"3 shield stack(s)"), 4 in Hard 32, 5 elsewhere, and while it holds every hit deals 0. The game data
(buff_eny_0127_bigents_numshield*, round 38) takes one stack per battle skill, combo or ultimate cast that hits it
(the whole cast once) and one per Final Strike of the controlled operator; at 0 the team gets 20 SP. The logs leave
out the hits that dealt 0, so they can't count it, and two Tower 19 logs disagree with the count: in one, a single
Camille ultimate comes before the first logged hit (its seven hits unlogged, its last hit logged), in another two
casts (Si's ultimate, Camille's combo). The replay now ends the shield at the log's first hit; a simulation would need
the rule.
**How:** in Tower 19, open with skills only (no basic attacks): cast one battle skill and watch the shield number on
the boss; then one ultimate; then basic-attack until a Final Strike. Note each drop.
**Predictions:** the data: one stack per cast (an ultimate's many hits take one), one per Final Strike, nothing for
the other basic attacks. If an ultimate takes several, the shield counts hits, not casts.
**Answered (the owner, 2026-12-03):** of the basic attacks, only the Final Strike takes a stack (the data's
reading). Still open: whether a battle skill, combo or ultimate takes one stack per cast or one per hit.
**The owner's memory (2026-12-03), not yet against this boss:** Typhoeus's hovering arrows (after his battle skill)
take one stack per arrow, five with a full set. Gloomwald's Rage's data has no path for them: an aerial shot is an
enhanced basic attack (decorate 128, not the skills' 8960) and no Final Strike, so by the data it takes none. Only the
slugs' shields (buff_eny_0129_slwood_numshield, _first, _hdg033) have a Typhoeus path: per hit, in hovering mode
(buff_chr_0034_typhoea_floatingmode), not a Final Strike, with buff_chr_0034_typhoea_selfstory_markbuff on him, a
buff no fetched file gives (his story's?). So the memory may be a slug's (Hard 33 or his story). The one Gloomwald's
Rage log with Typhoeus (1cd1, Hard 32) doesn't decide it: he only starts basic attacks after the first logged hit.
**Next time against Gloomwald's Rage with Typhoeus:** open with his battle skill and the hovering arrows only, and
note the shield number after each arrow.
**The data, round 39 (2026-12-04):** the boss's skill11 puts the number shield back mid-fight (Hard 32's version: 8
or 16 stacks), cast when its AI decides; none of the seven logs shows one (their hitless stretches are ultimates'
stops). If a shield comes back during a fight, note the time, the number on it and what emptied it.
**Reply, e.g.:** `120: battle skill −1, ultimate −1, Final Strike −1`.

### <a id="test-121"></a>121. Laevatain's combo: how soon can she attack after it? (ready, if you have Laevatain; one ZMDLogs upload; 3% of her team's DPS)

**Why:** the data lets her next action start at her combo's frame 57 (about 1.9 s after the press), but in the logs
her basic attack often comes sooner: inside Twilight (her ultimate) mostly at frame 42–45 (about 1.4–1.5 s), outside
it anywhere from frame 32 to 56. A dash or a jump between them isn't logged, so the logs can't tell a quicker
release from a dodge-cancel (open-problems "Time gates" item 1).
**How:** on a training dummy or any enemy with Combustion or Corrosion on it (her combo needs one), with Laevatain
controlled: (1) outside Twilight, cast her combo and keep tapping the attack button, without dodging or jumping,
until she attacks; do it three times. (2) The same during Twilight. Upload the fight to ZMDLogs; the log gives the
gap to the frame.
**Investigated:** round 143: her attack after 40 logged combos, each read by its own hit, against every other combo's:
no rule fits hers and theirs, the data names no release, and four attacks come sooner than any candidate frame, as only
a dodge or jump allows; the logs record neither.
**Predictions:** the data: her attack starts about 1.9 s after the combo's press in both. The Twilight logs: about
1.5 s in Twilight. If outside Twilight it is also 1.9 s, the logs' early attacks there were dodge-cancels (test 54).
**Reply, e.g.:** `121: uploaded, no dodges; 3 outside, 3 in Twilight`.

### <a id="test-122"></a>122. The Si boss's second phase: what does the team get back? (SP and ultimates decided, round 47; the combo part ready, if you play the Si boss rush, dung02_bossrush04_03; lower priority: one boss)

**Decided (round 47, the data and the logs):** the level's script (dung02_bdg007, fetched in round 46) answers
`bossturn` with a cutscene whose exit runs ResetComboSkill and SetAtbValue `_setToInitValue`: the team's SP is set to
the fight's start (200), not kept and not filled. The team presses inside the stretch 4.2 s (4a64), 11.1 s (0c14) and
13.9 s (8056) after the boss reaches 1 HP, so the exit comes early and the SP regenerates back through the rest of the
stretch: with the set there, 3f78's two short battle skills after the return are paid and no Si fight is short; with
it at the return, five of the nine are (213 SP). The ultimate bars: full by the return (the logs, round 45). The
engine models all three (docs/journal/2026-12-05-02-round-47-stage-events-and-resources-the-si-boss-s-revival-as.md).
**Still open (for a simulation only):** what ResetComboSkill resets. The engine reads it as the fight's start: every
combo's cooldown over and no combo window open. No log can tell: every stretch (19.9–33.4 s) is longer than every
combo cooldown of the nine teams. **How:** cast a combo skill with a long cooldown (Arcane's 18 s) just before the
boss reaches 1 HP, and look at its icon right after the cutscene: ready, or still counting down?
**Reply:** `122: the combo icons ready at once after the cutscene` / `still on cooldown`.

The test as it was (before round 47):

**Why:** when the Si boss (eny_0134_jsspsi) is brought to 1 HP, its passive sends the level `bossturn` and it comes
back about 20 s later at full HP. The logs show every operator's ultimate bar full by its return (round 45: with the
refill, every later ultimate of the nine Si fights is affordable; without it, 7 short by 250 energy), and the engine
now gives that refill. The level's script isn't fetched, and the logs record neither energy nor SP: one fight
(3f78) lacks 20 SP for two battle skills right after the return, as if the team's SP were refilled too, while the
other eight fights say nothing either way. A boss-rush fight also starts with full bars (the logs' first ultimates,
many in the first seconds): the engine now assumes it for every boss-rush stage.
**How:** in the Si boss rush, start the fight and look at the ultimate icons (full or not?). Before the boss reaches
1 HP, spend the team's SP down (battle skills) and keep one operator's ultimate unused but not full. When the boss
returns, look at the SP bar and each ultimate icon.
**Predictions (the engine):** full ultimate bars at the start and at the return; SP not refilled (it regenerates
through the stretch as usual).
**Reply, e.g.:** `122: start full; at the return ultimates full, SP full / SP as it was`.

### <a id="test-123"></a>123. A boss rush's starting SP: two segments or three? (ready, if you play any boss rush; affects every boss-rush simulation)

**Why:** a boss rush starts every operator's ultimate bar full (the logs, round 45). Its team SP may start full too:
of the 27 development boss-rush fights, three have battle skills the replay's SP can't pay (c3c7 40.60–54.57 s, three
casts, 52 SP; 543f at 35.70 s, 34 SP; b657 at 22.27 s, 12 SP), the team's SP never at its cap before them, and a start
at 300 pays every one (`zmdlogs resources c3c7 543f b657 --assume sp-start=full`). The logs only bound the SP from
below, so they can't tell a full start from a gain the replay misses (other stages have such shortfalls too). Test
113 (2026-11-28) said an ordinary fight starts at two segments.
**How:** enter any boss rush (Rhodagn, Si, Alleikhreos, Ruan Yi, a Fragment) and look at the SP bar before acting.
**Predictions (the engine):** two of three segments (200).
**Reply, e.g.:** `123: three segments at the start` / `two`.

### <a id="test-124"></a>124. Typhoeus at max Signs: does her combo stay available? (answered by the owner 2026-12-05: no, only a Sign added brings it; the logs disagree in part, round 99; don't ask)

**Against the logs (round 99):** she presses her combo after all 22 cooldown ends at 8 Signs, in 17 with no new Sign, so the
engine now brings her icon when the cooldown ends if she holds 8 Signs then (docs/design/assumptions.md
combo-window-cooldown). After its 6 s her 8 Signs alone still bring none, as the answer says. The owner on the answer,
2026-12-23: "I haven't tested for that, precisely, but there are cases when I've needed to do something that'd give her signs to
trigger her combo. But that's only a one sided result. The part you're asking me to verify is the precise timing, which is
hard to test." And those weren't her combo left unused: "she's the main DPS, that'd be just bad play." Asked whether she
was at 8 or below (2026-12-23): one moment, once: "I remember looking at the number of signs and thinking, oh, I need to
trigger the combo and then it came up after I did a skill that should give her a sign." How many Signs she had isn't
remembered, so it doesn't speak against the rule: below 8 the skill filled her gauge, at 8 it brought a new icon after the
first had gone. No conflict is left that anyone could name.

**Answered (the owner, 2026-12-05):** "Typhoeus is the DPS for the main team I currently play, so I can say that her
combo never comes up unless something happens that'd trigger an extra sign, even if she was already at full signs."

### <a id="test-125"></a>125. Avywenna's lances flying back: does the enemy freeze for a moment? (ready, if you have Avywenna; lower priority: about 0.3 s per recall, one operator)

**Why:** the data gives the recall of her empowered lances (the ultimate's lance-back hit) a hit-stop of about 0.3 s
on the enemy and on herself (a TimeDilationAction of 0.4 s on a slowing curve). In 9847 the enemy's Corrosion runs
about 0.3 s late right after two such recalls (64.75 s and 135.25 s), inside a Stagger, where the logs can't tell a
hit-stop from anything else that holds the enemy's timers. The engine models no hit-stop there (a hit-stop that
isn't a control was ruled to hold no timer, round 35), so the screen decides whether there is one to read at all.
**How:** cast her ultimate on a training dummy, let the empowered lances land, then recall them (her battle skill
while they are out) and watch the dummy and Avywenna as the lances return: a short freeze or slow-down of both, as
on a heavy hit, or none? Try it two or three times.
**Predictions (the data):** a visible stop of about a third of a second as the lances hit on the way back.
**Reply, e.g.:** `125: a short freeze on the recall` / `no freeze`.
How the game shows it (the owner, the same day): there is no combo button to watch; when something triggers a combo,
an icon for each available combo shows on screen, and the single shared combo key triggers them, in the order they
became available, one press each. So her combo's icon appears when a Sign is added at 8 (the data: arrow_energy makes
the 0.2 s combo_trigger_combo then, at 8 too, where the count doesn't change) and stays the ordinary window; her 8
Signs alone bring none. Round 49's kit buff `max_signs` (the window held while she keeps 8 Signs) is undone (round
50).
**What the logs show at the presses it left unexplained** (round 50; docs/open-problems.md "Time gates"): no Sign
source in the 6 s before seven of them, in the log or the replay (1d91 28.57 and 70.29 s, af7c 50.30 s, fc63 35.24,
55.10 and 78.68 s: her grounded basic chain, which adds no Sign, and no Nature burst or floating shot; 9c6e 26.17 s at
the end of an away stretch, beside Ardelia's combo at the same ms). Five of them come 0.3–1.3 s after her grounded
Final Strike, which opens Perlica's and Ardelia's combos. 9c6e 53.98 s has its source (her 5th shot's burst at 52.80 s)
with the replay one Sign short (7 at the press: a several-targets fight, each shot on two targets); 9090 60.63 s
has one only if the enemy held Nature at her 57.62 s shot; 00ae 53.47 s is inside its window, placed late. Those
presses stay shut in the replay.
**Why it was asked:** her logs press the combo 7–15 s after the last logged Sign at 8; the logs can't rule out a
Sign event they don't show, nor record the screen.

### <a id="test-126"></a>126. Two combo icons up: which one does one press fire? (answered by the owner 2026-12-06: the oldest icon first; a tie by team slot order, or the player's combo priority setting; don't ask)

**Why:** the owner's description (2026-12-05) says the shared combo key fires the icons in the order they became
available (oldest first). The development logs' presses, against the combo windows the replay opens, mostly go the
other way (round 51, docs/design/assumptions.md "combo-queue"): of 603 presses with another operator's icon up, 236
came with an older icon up, and in 93 of those the older combo was pressed next from the same window with no new
trigger between, mostly 0.1–0.6 s later (two presses in a row: 3aa6, 4bfc and 9d9b, Arclight's combo, then Perlica's or
Zhuang Fangyi's, 14 times); 122 came with a newer icon up. Either the key fires the newest icon first, or the replay
opens some windows the game shows no icon for (a trigger inside the combo's cooldown is one candidate: without those
windows 127 against 74). The logs record presses, not the screen.
**How:** in any fight with two combo operators, make A's icon appear first (A's trigger), wait about two seconds, make
B's icon appear (B's trigger), then press the combo key once. Whose combo plays? (If you can, also: with both icons
up, trigger A again; then one press.)
**Predictions:** the owner's description: A's (the older). The logs: B's (the newer). After A's trigger again: the logs
say A's (its icon newest again).
**Reply, e.g.:** `126: A first` / `126: B first; after A's re-trigger, A`.

### <a id="test-127"></a>127. Typhoeus: a Sign that fills her gauge during the combo's cooldown, does her icon come up when the cooldown ends? (answered by the owner 2026-12-06: no, a Sign during the cooldown doesn't stick; the logs say it does, and the engine follows them since round 99; don't ask)

**Against the logs (round 99):** of 70 logged presses 20 have no icon if such a Sign is lost, 3 if her icon comes up at the
cooldown's end with 8 Signs. The owner, 2026-12-23: never timed precisely, "only a one sided result" ([test 124](#test-124) has the words).
The engine contradicts this answer openly: docs/design/assumptions.md combo-window-cooldown.

**Why:** [test 124](#test-124) settled that her combo icon comes up only when something adds a Sign. What the
logs can't tell apart is a Sign added while the combo is still on cooldown (her 19 s). For every other operator a
trigger inside the cooldown gives an icon for 6 s from the trigger, which mostly runs out before the cooldown does
(round 49, scripts/probes/timing/kept-triggers.ts: their players press right after a fresh trigger). Typhoeus's
players don't: of her presses after a Sign at 8 that came inside the cooldown, 7 come with no new Sign at all, a
median 1.3 s after the cooldown's end (1d91 28.57 and 70.29 s, fc63 55.10 and 78.68 s, 8bca, 00ae twice), the others
a median 1.8 s after a new one; of 17 such cooldown ends, 14 got a press within 6 s. As if her full gauge's trigger
waits for the cooldown and her icon comes up the moment it ends. Her trigger is the only one a buff of
the operator's own makes (arrow_energy's combo_trigger_combo), which may be why it differs. In a simulation it is
one combo sooner per cooldown whenever her Signs fill during it, which they nearly always do.
**How:** use her combo, then fill her Signs before the combo's cooldown ends (her battle skill's aerial shots on an
enemy with Nature Infliction, or Nature bursts); then, until a few seconds after the cooldown would end, only
basic attacks on the ground with nobody applying Nature (no new Sign). Watch for her combo icon: does it appear by
itself when the cooldown ends, or only after you make a new Sign (an aerial shot or a Nature burst)?
**Predictions:** the logs: it appears at the cooldown's end (and goes after about 6 s unused). The engine now: only
after a new Sign.
**Reply, e.g.:** `127: icon at the cooldown's end` / `127: no icon until a new Sign`.
**Round 57:** the answer rules out `ready` only. Signs filled early in her 19 s cooldown are also what the engine's
`trigger` predicted ("only after a new Sign": its window runs 6 s from the Sign and is gone by the cooldown's end).
[Test 128](#test-128) asks the case that separates `trigger` from `shut`.

### <a id="test-128"></a>128. A combo trigger in the last second or two of the combo's cooldown: does the icon come up when the cooldown ends? (decided by the logs, round 94: no, a trigger during the cooldown is lost; don't ask)

**Investigated:** round 94 ([journal](journal/2026-12-22-08-round-94-the-logs-drop-a-combo-trigger-that-comes-during-the.md)): every reading's icons laid over the development logs' 1715 combo
presses, the rule fitted on half the logs and checked on the other half and on the hold-outs. A trigger more than about
half a second before the cooldown's end leaves no icon: such an icon would have been passed over 78 times and never
once pressed, by quick and slow players alike, and the presses that seemed to need one come 0.7 s after the trigger, as
after any ordinary one, half of them before our cooldown's end: those cooldowns were over in the game, ours end late.
Only the last half second stays open (a short grace, or our cooldowns that much late), which no player could tell by
hand; a recorded ordinary fight would show it, frame by frame, if the engine ever needs it. The engine plays
it so since round 97 (docs/design/assumptions.md combo-window-cooldown). What follows is the test as it stood.

**Not as written below** (the owner, 2026-12-22): without a training dummy the press inside a 3 s cooldown, on an
enemy that attacks, is too precise. What would still answer it: noticing in an ordinary fight that a combo icon comes
up just as its cooldown bar fills, with nothing having triggered it that moment; or a screen recording of any
ordinary fight, whose icons can be read frame by frame against its log.

**Why:** the engine keeps a trigger that comes while the combo is still on cooldown. Its icon comes up when the
cooldown ends and lasts the rest of its 6 s from the trigger (engine assumption combo-window-cooldown `trigger`,
decided by the logs in rounds 47 and 49: [test 60](#test-60)). [Test 126](#test-126) settled that one press fires
the oldest icon up. Read that way, the development logs disagree with the engine in 87 presses (round 57,
scripts/probes/timing/combo-order.ts). In each, the player pressed a newer combo while an older icon was up by
`trigger`. That older icon came from a trigger inside its combo's cooldown, a median 2.1 s before the cooldown's end.
These presses are spread over 19 operators and 37 fights. (Round 60 counted 73 from measure's kept gate rows at
18b8eb0, the engine's own icon queue; since round 62 the probe counts icons the same way, so the 87 and 73 differ
by code and definition, not by the question.) Under FIFO the older icon wasn't there, which is
`shut`: a trigger during the cooldown is dropped. But under `shut` the replay finds 47 more logged presses with no
window. Their trigger came in the cooldown's last seconds (in eight logs scanned, 12 presses: 0.03–2.0 s before
the replay's cooldown end, 6 of them pressed before that end). Typhoeus has nine such presses, each with a Sign at 8 in her cooldown's last 0.2–7 s and no new
Sign after. The logs can't tell whether those cooldowns end earlier than the replay's, or whether a late trigger
is kept. Test 127's Signs came early in her cooldown, so they can't separate the two readings either. The answer
moves every team's numbers: under `shut` the simulated teams lose 1.6–11.6% of their sustained DPS (Estella's team
the most).
**How:** Arclight on a dummy, her ultimate first (its forced Electrification lights her combo). Use her combo as soon
as it lights. About 2 s later (inside its 3 s cooldown) use her battle skill: its extra Electric attack consumes
the dummy's Electrification, which is her combo trigger. Then only basic attacks, nobody applying Electric. Does her
icon come up about 1 s later, when the cooldown ends? Or does it stay dark until the next Electrification? With
Typhoeus instead: let her combo's 19 s cooldown run until 2–3 s are left, then add her 8th Sign (an aerial shot on a
Nature-inflicted enemy, or a Nature burst). After that, only grounded basic attacks.
**Predictions:** the engine now (`trigger`): the icon comes up at the cooldown's end and goes about 6 s after the
trigger. `shut` (the logs' press order): no icon until a new trigger.
**Reply, e.g.:** `128: Arclight icon at the cooldown's end` / `128: no icon until a new trigger`.

### <a id="test-129"></a>129. Liino in Cosmovoice: does a teammate's reaction light her combo? (decided by the logs, 2026-12-25: it doesn't; don't ask)

**Decided by the logs (2026-12-25, round 124): only a reaction in Vocalist Stance lights it.** The kit assumption
liino-combo-cosmovoice is `vocalist-only` by default since; `opens` stays as the other reading. What says so:

- her combo text: "While Vocalist Stance is active, an Arts Reaction is consumed or is applied"; and the one combo
  listener the data writes out for her (her trial's) checks a tag only Vocalist Stance carries;
- the presses over her 36 development logs (round 59, scripts/probes/timing/window-openers.ts): windows a reaction in
  Cosmovoice would open were pressed once in 58 and passed over 12 times, another operator's newer icon pressed while
  hers was up, which one shared key firing the oldest icon ([test 126](#test-126)) can't do if hers was there. That
  one press (d774, [test 27](#test-27)) took a window from before her ultimate. Vocalist's: 90 of 153 pressed, 5 passed
  over;
- two icons that come up on one frame, of which one is pressed and the other stays (round 124): the one that stayed
  should be the later in the order the fight's other such pairs show. In 4bfc and 9d9b hers were 8 times the earlier
  one; without the Cosmovoice windows 2 are left;
- nothing speaks against it: the log check and the hold-outs don't move.

### <a id="test-130"></a>130. Laevatain's combo at 4 Melting Flame: does Scorching Heart start again? (ready, if you have Laevatain; lower priority: the Ink Melt team's Heat RES ignore, one operator)

**Why:** [test 22](#test-22) (decided by the logs) found that her empowered battle skill's own Melting Flame, gained
while she is already at 4, doesn't restart Scorching Heart's 20 s; the engine treats every gain at 4 that way. Her
combo hit also gives a Melting Flame (the same buff, created by combo_skill_hit_self), and the logs disagree on it:
in c83c at 70.06 s her combo hit at 4 (inside Twilight, 18 s into Scorching Heart) restarts it, the listing's
`since` moving to the hit, while in 458b at 162.24 s (inside Twilight, 12 s in) it stays at the earlier start;
1a77's 82.04 s restart is no evidence (the replay's 4 there is a use-up it lost, open-problems "Laevatain and
Wulfgard, round 63"). The log doesn't list Melting Flame itself, so it can't say whether c83c's count had dropped.
**How:** on a dummy with a Heat teammate (Wulfgard's combo or battle skill leaves Combustion for her combo to hit).
Bring Laevatain to 4 Melting Flame (basic attacks to the Final Strike after Heat Infliction), note the Scorching
Heart icon's timer, wait about 10 s without her battle skill, then land her combo. Does the icon's timer go back to
20 s, or does it run out as before? Once outside Twilight and once inside it (cast her ultimate first; don't use
her battle skill in it, which spends the 4).
**Predictions:** `no restart` (the engine, test 22's battle-skill case, 458b): the timer runs on. `restart` (c83c):
it goes back to 20 s. Either may hold only inside Twilight. What rides on it: up to 20 s more of her 20 Heat RES
ignore after each combo she lands at 4, in the Ink Melt team's rotations.
**Reply, e.g.:** `130: restarts both times` / `130: never restarts` / `130: restarts in Twilight only`.

### <a id="test-131"></a>131. Typhoeus's aerial combo with a teammate's combo icon already up: which one does the key fire? (ready, if you have Typhoeus; the owner's main team)

**Why:** [test 126](#test-126) settled that the shared combo key fires the oldest icon first. Typhoeus's combo while
she hovers (her aerial combo, which resets her five aerial shots and keeps her in the air) is the only combo the
controlled operator casts herself. The logs press it against that order far more often than any other combo: 13 of
her 36 aerial combos come with a teammate's older icon up in the log check's replay (3 of her 34 ground combos; 241 of
1640 combo presses over every operator); 0eef 6.77 s and bdf2 11.00 s before Si's, 1cd1 34.70 s and af7b 38.43 s
before Arcane's (`zmdlogs gates --all --operator Typhoeus`, its order line). If it waits behind the older icon, a
simulation loses it whenever a teammate's icon is up, and with it her hover: in the unaided simulation of the logs
(docs/open-problems.md "The unaided simulation of the logs, round 65", point 2) her damage is −44.7% under the wait,
−31.8% without it for her own combo.
**How:** with Typhoeus and a combo teammate (Arcane, Si or Kay). Make the teammate's combo icon light (its trigger)
while Typhoeus is controlled on the ground, then within its few seconds cast her battle skill (she hovers) and shoot
until her Signs fill (her combo icon lights). Press the combo key once. Which combo plays: hers in the air, or the
teammate's?
**Predictions:** `queue` (the engine now, test 126's rule): the teammate's (older); her aerial combo needs a second
press, if her hover lasts. `own first`: hers, the teammate's icon still up after it (the logs' presses, and
docs/tried/2026-12-08-controlled-combo-unqueued.diff).
**Reply, e.g.:** `131: the teammate's first` / `131: Typhoeus's aerial combo first, the other icon still up`.

### <a id="test-132"></a>132. Liino as a teammate: does she basic-attack on her own? (decided by the logs, 2026-12-19: yes, in her free time; her excess was the forced run's missing stance; don't ask)

**Decided by the logs (2026-12-19, round 70, b7357e39):** the stretches the engine counted as Liino's free time were
mostly her Vocalist Stance: packages/logs teammatesteps.ts's forced run (the log check's presses forced at their
logged frames) never made the replay's pre-fight press, her stance, so she was free there where the log has her in
it. With the press made, her free time over the development fights is 185 s, not 599 s (21 fights, not 28), and the
engine's model plays 27 steps against her 50 logged ones: −46%, where it had played +334%; all operators' steps
+3.2% → +0.7% (scripts/probes/teammates/teammate-steps.ts; docs/open-problems.md, the unaided simulation's point 6).
So she does basic-attack on her own in her free time, like the others, and nothing here needs the game: what is
left, her steps 46% under the model's in that time, is a pace and delay question the logs answer
(`teammate-steps.ts --log-timing`: her first-step delays, gaps after a chain and empty stretches). The test as it
was written, below, is kept for its history.

**Why:** the engine has every teammate basic-attack on its own in its free time (engine assumptions teammate-start
and teammate-pause, refitted on the logs in round 67: a melee teammate starts 3.5 s after it becomes free, a ranged
one 2 s, both 4 s later at the fight's start). Every operator's logged count now fits within a few percent but
Liino's: in the 28 development fights with her she basic-attacks 50 times in 610 s of free time, none at all in 19 of
them, where the engine plays about 240 (docs/open-problems.md, the unaided simulation's point 6). The logs don't say
why: her stance, where the controlled operator keeps her (she follows it), or her AI.
**How:** on a dummy, with Liino in the team but not controlled. (a) Control another operator and stand still near the
dummy for 20 s, casting nothing: does Liino basic-attack the dummy? (b) The same while your operator basic-attacks
nonstop. (c) Cast Liino's battle skill (her Vocalist Stance) from the controlled operator's side, and watch whether
she basic-attacks once her stance ends.
**Predictions:** the engine: she attacks in all three, a chain about every 8 s. The logs: rarely or never.
**Reply, e.g.:** `132: never` / `132: only while I attack` / `132: after her stance, not before` / `132: like the others`.

### <a id="test-133"></a>133. A dash in the middle of a basic attack: which step comes next? (ready, anyone; every operator's basic chain, lower priority: the engine plays no dash)

**Why:** round 69 found that the basic attack chain goes on while a step's action runs, not only during the short
moment the next step may cut in (the logs: after that moment, while the step still ran, the next step 448 times and
attack 1 68 times). But the logs also show the same step twice in a row 110 times (23 of them pressed before the
step's moment for the next one, 37 inside it, 48 after it while it ran): Typhoeus's attack 4 three
times in 2.7 s in 00ae (79 s), the first two cut before their volleys. A dash would explain both, but the log
records no dash, so the logs can't say which step a dash leaves the chain at (docs/open-problems.md "The unaided
simulation of the logs", point 5).
**How:** on a dummy, with one operator (Si, Typhoeus or Laevatain best: their attack 4 is easy to tell from attack
5). (a) Attack 1, 2, 3, then dash at once, as early in attack 3 as you can, and press attack: attack 3 again, attack
4, or attack 1? (b) The same, but dash late in attack 3, after its swing but before your operator stands idle. (c)
The same, but wait until your operator stands idle, then press attack.
**Predictions:** the logs: (a) attack 3 again, (b) attack 4, (c) attack 1. The engine now: it plays no dash; the next
attack is attack 4 until attack 3's action ends, then attack 1.
**Reply, e.g.:** `133: early dash the same step, late dash the next, idle attack 1` / `133: a dash always resets to
attack 1`.

### <a id="test-134"></a>134. Three combo icons at once after Kay's battle skill at three Naives: which does the key fire first? (ready, if you have Kay, Liino and Arcane; the owner's main team)

**Why:** [test 126](#test-126) settled that icons that come up together go by team order or the game's combo
priority setting. Kay's battle skill at three Hot Edgy Naives lights three icons on one hit: its Nature Infliction
lights Kay's and Arcane's combos, the forced Combustion it sets off lights Liino's (her combo opens on a teammate's
reaction). The engine fires them by team slot order. The logs press Liino's first every time: of the development logs' pairs of icons lit on one
frame where one came from a forced reaction and the other from an infliction, the forced reaction's was pressed first
19 of 19 times, whatever the slots (5 of them more than 1 s apart, so not the placement's order inside one slow-down); 18 of the 19 are
this Kay hit. Kay's data applies the infliction before the Combustion, so the order isn't the data's. In the unaided
simulation of the logs, firing Liino's first fits her presses better (held by the queue 5 → 2, dropped 3 → 0) but
moves the team's totals by −1.5 points (docs/tried/2026-12-09-forced-reaction-icon-first.diff); the answer decides
which way the simulation of the owner's team goes, and whether the rule is the game's or the players' settings.
Round 124: over every pair of icons lit together, the order is one per fight (163 of 178), not one over all fights
(181 of 226), which is what a setting looks like; the unaided run takes each fight's order from its log since.
**How:** with Kay, Liino and Arcane in the team. (a) First, what is your combo priority setting (the game's setting
for icons that come up together), if you changed it? (b) Control Kay, stack three Hot Edgy Naives (her battle skill's
thrown weapons, picked up), let every combo cooldown run out, then cast her battle skill on an enemy: three icons
light. Press the combo key once and note whose combo plays; press again for the next. (c) If you can, the same with
the priority setting changed so Arcane is first.
**Predictions:** the engine: by team slot order (with your slots, the order the team screen shows). The logs: Liino first. Either a reaction's icon
goes ahead of the same hit's infliction icons (the forced Combustion's icon counted as lit first), or the players'
priority settings put Liino first.
**Reply, e.g.:** `134: Liino, Kay, Arcane; priority unchanged` / `134: Arcane first; my priority puts Liino first`.

### <a id="test-135"></a>135. Laevatain's Twilight: does the battle-skill icon turn back before her sword attacks end? (ready, if you have Laevatain; lower priority: not in the owner's teams)

**Why:** the engine ends both parts of her ultimate together: while Twilight lasts (15 s, paused by her enhanced
battle skill, held about 2 s by her combo), her basic attacks are the enhanced sword attacks and her battle skill is
the enhanced one. The data parts them: the enhanced attacks last as long as the Twilight buff, but the battle-skill
button's change has a 15 s timer of its own (a ChangeSkillAction on another buff, which nothing pauses). The logs
show the button turning back first: a plain battle skill followed by enhanced basic attacks (458b 111.04 s, 9c0b
37.00 s, 8555 120.43 s, f00d 88.03 s), but also seven enhanced battle skills later than a plain 15 s timer allows
(db87 53.30 s, 37 s after the ultimate), so the timer must be extended by something (docs/open-problems.md, "The
unaided simulation of the logs, round 65" point 3, and docs/tried/2026-12-09-laevatain-battle-skill-change-timer.diff).
The log lists neither Twilight nor the button. In the unaided simulation of the logs 42 of her logged enhanced
attacks came after the simulation's Twilight had ended.
**How:** on a dummy, start a stopwatch as you cast her ultimate. (a) Basic-attack only (no battle skill, no combo):
note when the battle-skill icon turns back to the plain one, and when her sword attacks end (the sword vanishes, or
the next attack is a plain attack 1). (b) Again, casting her enhanced battle skill twice early in Twilight. (c)
Again, landing her combo twice in Twilight (a Heat teammate's Combustion opens it). Each time: the two moments.
**Predictions:** the engine: both at the same moment, about 17 s in (a), about 2–4 s later per battle skill (b) and
about 2 s per combo (c). The data's reading: the icon turns back at about 17 s in all three; the sword attacks run
on in (b) and (c).
**Reply, e.g.:** `135: (a) both 17 s; (b) icon 17 s, sword 23 s; (c) icon 21 s, sword 21 s`.

### <a id="test-136"></a>136. Rossi's sequence 2 with a teammate's combo icon already up: which one does the key fire? (ready, if you have Rossi)

**Why:** [test 126](#test-126) settled that the shared combo key fires the oldest icon first, and the engine queues
every combo that way, Rossi's sequence 2 too (the 6 s window her sequence 1 opens). Sequence 2 gives Moment of
Blazing Shadow (her Crit Rate and Crit DMG), the largest single buff the unaided simulation of the logs lacks on the
hits it shares with the log (+3.63 M on 616 hits against 18 over 13 fights; docs/open-problems.md "The unaided
simulation of the logs", point 1, round 69): where the queue holds or drops a sequence, the buff never comes. The logs
can't say: they record no icons, and only 1 of 52 logged sequence-2 presses comes with an older icon up (8f32
37.53 s), which either order allows.
**How:** with Rossi and a combo teammate (Gilberta, Si or Arcane). Make the teammate's combo icon light (its trigger),
then within its few seconds cast Rossi's sequence 1 (her combo) and wait for sequence 2's icon. Press the combo key
once. Which plays: Rossi's sequence 2, or the teammate's combo?
**Predictions:** `queue` (the engine now): the teammate's (older); sequence 2 needs a second press inside its 6 s.
`own window first`: sequence 2, the teammate's icon still up after it.
**Reply, e.g.:** `136: the teammate's first` / `136: sequence 2 first, the other icon still up`.

### <a id="test-137"></a>137. Mimino: a combo icon lit before MOVE 2, pressed after it: does it still set off an Armed DEF-Zone? (ready, if you have Mimino; her Armed zone's uptime; the owner's guess 2026-12-19: no icon without the Defender)

**The owner's educated guess (2026-12-19, not tested):** "her combo won't trigger if the defender is gone. However,
I'm not sure what would happen if you trigger the combo, then do MOVE 2 of her battle skill and then activate the
combo." The first half is the engine's (no Defender, no icon), so the test now asks the second: the icon lit while
the Defender sticks, then MOVE 2, then the press. The engine casts the combo there (its window is open) with no
explosion (nothing sticks). It is not 4aa7's case: there the replay finds no opener of her window between MOVE 1 at
75.39 s and the press at 90.75 s (`zmdlogs replay 4aa7d619dcbd --windows Mimino`), so that explosion stays open in
docs/open-problems.md either way.

**Why:** MOVE 2 detonates the Portable Defender (the data finishes the Defender buff), and the combo sets off only a
Defender that sticks: the engine gives no Armed DEF-Zone to a combo after MOVE 2 without a new MOVE 1. One log
(4aa7, 85.72–91.75 s) shows MOVE 2's hit, no battle-skill press after it, then a combo with the Armed explosion 1 s
later and the team's damage up 10% for the zone's 10 s (docs/open-problems.md "Mimino (game 1.7.2): her first logs").
The other 12 explosions in her logs each follow a MOVE 1 since the last combo.
**How:** with Mimino and a teammate whose battle skill Lifts (Chen Qianyu, Lifeng). Cast Mimino's battle skill (MOVE
1) and wait for it to stick. Lift the enemy with the teammate: her combo icon comes up. Before pressing it, cast her
battle skill again (MOVE 2), then press the combo while the icon is still up. Is there a big explosion about a second
after the combo, and does the team's damage go up (the Armed zone's ring)?
**Predictions:** `engine`: the combo plays, no explosion (nothing sticks after MOVE 2). `kept`: the explosion too
(then a lit icon remembers its Defender, or MOVE 2 leaves something the combo sets off).
**Reply, e.g.:** `137: combo, no explosion` / `137: combo and explosion`.

### <a id="test-138"></a>138. Mimino: one or two Vulnerable stacks from the Armed DEF-Zone's explosion? (ready, if you have Mimino; lower priority: Crush and Breach teams with her; the owner's guess 2026-12-19: one)

**The owner's educated guess (2026-12-19, not tested):** "I'd expect just one Vulnerable. The uncertainty from 137 I
mentioned could theoretically apply two, maybe?" One is the engine's; two only matters if test 137's case explodes.

**Why:** the text says the explosion "applies 1 stack of Vulnerability"; the data gives one from the explosion and
another from the combo's own Defender buff at the same moment (`buff_chr_0039_mimino_combo_skill_frozen`). The engine
gives one. The log lists no stacks; the Crushes and Breaches after her explosions read the engine's level in 5 cases
and less in 2, a cap of 4 hiding the rest.
**How:** on a dummy with no Vulnerable stacks, cast Mimino's battle skill (MOVE 1), let it stick, then trigger her
combo (a Lift or Knock Down from a teammate, or her own ultimate's forced Lift) and look at the dummy's Vulnerable
stack icon right after the explosion (count the stacks before it too: the Lift adds one).
**Predictions:** `one`: the explosion adds one stack. `two`: it adds two.
**Reply, e.g.:** `138: +1 at the explosion` / `138: +2`.

### <a id="test-139"></a>139. Mimino's DEF-Zones: does a teammate outside one get its Physical Amp? (ready, if you have Mimino; lower priority: positions; the owner's guess 2026-12-19: only inside, the teammates likely walk in, the controlled operator the one who may not)

**The owner's educated guess (2026-12-19, not tested):** "I'd not expect someone outside the zone to get the Amp."
That is `only inside`; the engine's `team` stays the default, the upper bound for a team that fights at the enemy,
which every teammate in her three logs did (no position is simulated, so who stands outside is a rotation's choice).
The owner again, the same day: "If all operators get the buff, I'd be inclined to assume that the non-controlled
operators are programmed to go inside the bubble, so the only one who does not necessarily get it would be the
controlled operator." So `team` is the teammates' reading, and the controlled operator is inside only where the
player fights at the enemy: the zones sit on the enemy (the Defender sticks to it), 8 m for the Armed one and 4.5 m
for the Temp one, so a melee operator is in them and a ranged one shooting from range (Typhoeus, or Mimino herself)
may not be. The useful half of the test is now the teammates' AI: in the **How** below, leave the teammate
uncontrolled and watch whether it walks into the ring.

**Why:** the Temp DEF-Zone (4.5 m) and the Armed one (8 m) give Physical Amp to "operators entering" them. The engine
gives it to the whole team (kit assumption `mimino-zone-reach`, `team`; `none` the lower bound). In her three logs
every teammate's hit during a zone fits as inside (logged ÷ predicted 1.000 in 2523 and 9238), but the logs record no
positions: whether a teammate who stays away (a ranged one, a controlled operator who walks off) loses it is the
game's.
**How:** with Mimino and a teammate, on a dummy. Set off an Armed DEF-Zone (MOVE 1, then her combo), switch to the
teammate and walk well outside the zone's ring, and look at the teammate's buff icons (Physical Amp / Protection);
walk back in and look again.
**Predictions:** `only inside`: the icon comes and goes with the ring (then `team` is the upper bound). `everyone`:
it stays.
**Reply, e.g.:** `139: only inside` / `139: everyone while the zone lasts`.

### <a id="test-140"></a>140. Rossi's combo icon during her ultimate: does its countdown keep running? (later: it hardly ever matters, about 1 in 570 logged ultimates; only if seen in passing)

**Investigated:** round 94 ([journal](journal/2026-12-22-08-round-94-the-logs-drop-a-combo-trigger-that-comes-during-the.md)): of 573 logged ultimates 92 have their operator's icon up during the
channel, and in one its 6 s run out before she is free (d572 57.00–62.17 s, Rossi): she doesn't press after it, a teammate does
1.4 s later, which leans to `runs`. The one press `held` explains (d572 128.00 s) comes 0.5 s after a window that had
outlived the channel by 0.4 s, within what a trigger or cooldown placed a little off explains. The logs can't decide on two
cases; an icon lit 2–6 s before the ultimate and looked at when the ultimate ends would, which a recorded ordinary
fight shows only by luck.

**The owner (2026-12-19, from playing):** "Rossi's Combo trigger stays visible, but greyed out while she's
performing her ultimate." The greyed-out part is the engine's already and the logs agree: no combo starts in the
first 5.2 s of her ultimate (its stabs and slashes), and five of her logged combos start right after them, cutting
the ultimate's last 5 s of recovery. What neither the logs nor the statement decide is the icon's 6 s countdown:
does it run on under the grey (an icon lit 2 s before the ultimate is gone when she can act again), or is it paused
until she can press it? The engine runs it (engine assumption `combo-window-ultimate`, `runs`); paused (`held`)
explains two logged presses right after an ultimate (Rossi in d572, Camille in 8555) but makes 18 other logged presses
pass an older icon (Liino's long ultimate mostly), so the logs lean to `runs` without deciding Rossi's own case.
**How:** with Rossi and a teammate who lights her combo (Vulnerable plus an Arts Infliction: Gilberta's or Si's
battle skill after Rossi's). Light her combo icon, wait about 3 s, then cast her ultimate. Watch the icon: is it
still lit (not greyed) when her slashes end, and does it stay a few seconds more? Repeat lighting it just before the
ultimate (under a second) for comparison.
**Predictions:** `runs` (the engine now): an icon lit 3 s before the ultimate is gone (or greys out and vanishes)
before her slashes end; one lit just before comes back for about 3 s. `held`: both come back lit, with the time they
had at the ultimate's press.
**Reply, e.g.:** `140: lit 3 s before, gone after the ultimate` / `140: both still lit after the slashes`.

### <a id="test-141"></a>141. Typhoeus in the air: what does the battle-skill button do while she hovers? (answered by the data and the logs, round 149: she can't take off again before she lands; don't ask)

**Answered:** round 149. The buff that keeps her in the air carries a tag of the game's own query for "no battle skill"
(DisableNormalSkill) all along, and none of 363 logged attacks and combos in the air is followed by a take-off. So she
can't cast the skill there, and the simulator doesn't let her (it did until round 149). What the 12 logged presses below
did instead stays open, and no simulation needs it: six come 19 to 22 frames after an attack, as the next attack could
start, so the press may begin her landing (the attacks' own data lists the landing as a way on), which the next attack
then cuts short before it brings her down.

**Investigated:** round 102. The development logs have 12 presses of her battle skill with no hit of it, all while she
hovers (0eef 11.04, 543f 17.94, 8bca 17.09, 9c6e 80.19, a1aa 4.53, 9.68 and 35.63, c77c 82.30, 104.88 and 114.53, e30b
36.99, fc63 94.69 s). What they are not: a second take-off (no volley hits; her aerial attacks go on in order, no new
first shot), a landing (in 10 of the 12 the next hit of hers is another aerial shot, 0.1–0.55 s later in eight), or
more time in the air (hovers with such a press have as many shots as the others, nine with a combo between). The next
shot comes a little late: 0.85, 0.86 and 0.92 s after the one before where nothing else is near, against a median 0.65 s
of 230 gaps without a press. Whether it costs 100 SP the logs can't say: with the cost, the replay's SP falls short in six
(by up to 100 in 543f) and is enough in six. The hover's own button isn't in the game data (her floating mode is switched on
by a SwitchModeAction whose skill map isn't exported). Played for every hitless press, the log check gets worse
(docs/tried/2026-12-23-hitless-presses-played.diff).

## Results

- 2026-11-16 (the owner): 103 (a) a press in Vocalist Stance ends it early (the engine's reading). 104: most bosses are frozen by Imprisonment; some rare ones ignore it. 18, 19, 101, 102: too hard to record by hand; to the logs where they can decide.
- 2026-11-18 (the logs, the owner's queue): 110 a Stagger lasts PoiseRecTime and the stops plus about 2 s (the engine adds it); 108 the next tap is the Finisher, but not under an enhanced attack (Twilight, Yvonne's ultimate, Empyrean, hovering: the engine's enhancedBasic, generalised from the Talos Wiki's Stagger article the same day); 10 the final hit by stacks as the data; 8 Link only from the data's sources; 12 the data's value formula and 5 s; 107 buffs held for exactly the stops; 98 the stew's flat ATK before the attribute multiplier; 100 0–9 s after Rhodagn's HP falls below 70%. 106, 97, 54, 109 and the rest of 108, 100 and 98 need the game.
- 2026-12-02 (the logs, round 33): 118 Solemn Phalanx's INT buffs come back at every skill (the damage has them
  where the export stops listing them); the engine's reading stays.
- 2026-12-01 (the owner): 114 Kay's Picnic Snacks and talent 2's Picnic Waffle each give SP when picked up
  (`kay-pickups` default `all`, the waffle built; back to `none` the same day: the owner, rarely picked up at once,
  a detour that pauses basic attacks); how many are eaten and when wasn't answered.
- 2026-12-03 (the owner): 120, in part: of the basic attacks, only the Final Strike takes a stack of Gloomwald's
  Rage's opening shield (the data's decorate mask 2097152); whether a skill takes one per cast or per hit is open.
- 2026-12-04 (the data, round 39): 100 Rhodagn's bar snaps back at his phase-change move (SkillData
  eny_0051_rodin_changemodel: RecoverPoiseAction), timed by his AI; below 70% HP a hit on his empty bar ends a
  Stagger at once (buff_eny_0051_rodin_recoverpoise). Whether the snap comes with his change of look is still the
  game's.
- 2026-12-02 (the data, round 33): 119 the team's hits emptying a Hard 33 slug's 3 stacks give 20 SP, again after a
  burrow restores them; the stage's unshielding (at the start, and passed on at that slug's death) gives none (the
  slug's own BuffData, stageRules.ts loadNumberShieldRules).
- 2026-12-22 (the logs, round 94): 128 and 60 a combo trigger during the combo's cooldown is lost, no icon at its end; 140
  hardly ever arises. The owner's blocked key (below) holds: with an older icon whose operator is in her ultimate, 2 presses in
  103 fights go past it, both within our timing error.
- 2026-12-22 (the owner, unasked, to 126 and 140): the icon at the front of the queue blocks everyone's combo while its operator can't act: "if Rossi's combo skill pops up as the next combo in line and she's in the middle of her ultimate or starts it after it pops up, the combo skill for her as well as any other operator is blocked until the ultimate is over." (The engine blocks already, but its icon's 6 s run on under the ultimate, `combo-window-ultimate` `runs`: round 94 checks it.)
- 2026-12-06 (the owner): 126 one press of the combo key fires the oldest icon up (first in, first out, "this happens a
  lot"); icons that come up together go by the operators' order in the team, which the game's combo priority setting
  can change. 127 a Sign that fills Typhoeus's gauge during her combo's cooldown doesn't stick: her icon comes up only
  for a Sign added after the cooldown.
- 2026-12-05 (the owner): 124 Typhoeus's combo comes up only when something adds a Sign, even at full Signs (round
  49's `max_signs` undone in round 50); combos show as on-screen icons, one per available combo, triggered by the
  shared combo key in the order they became available.
- 2026-11-28 (the owner): 113 (a) battles generally start with 2 SP segments (200 of 300: `sp-start` `200`, the
  default, stays; `full` is no ordinary start); some special battles change what you start with, the maximum or both.
  The stage data says which: 79cc's tower stage (eny_0124_kltdcap_tower016) "After the battle begins, operators'
  starting SP and Max SP are increased to {atb_max}" and "All SP recovery and regeneration {get_atb_reduce}", and
  some of 0eef's and bdf2's stages "SP Recovery is faster" (`efsim gamedata enemy <fixture>`). (b), the open world's
  carry-over, not answered. Built the same day (the stage-SP round): the stage's paramList gives 700 and −50%, so the
  Glaiver File's four fights (1d91, 4360, 79cc, af7b) start at 700 of 700 SP with every gain halved
  (TimelineScenario.stageSp); 0eef's and bdf2's stages are the Agony ones (indie_hard021_s, indie_hard016_s, by their
  enemy ids at 90), not the takestwo stages "SP Recovery is faster" is on, which list the templates at 50 and 85.
