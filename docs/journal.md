# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 526 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-29: Round 164: Datafield's rotations as a check, and human habits as starting lists

**Goal.** Two questions of the owner's: do datafield.cc's teams, played with its own rotations and gear, come out in the same order
here, as a source of leads for our bugs; and can those hand-built rotations be distilled into rules that bring a list close with
little search.

**Datafield** ([datafield-comparison.md](datafield-comparison.md)). 255 rotations of 28 teams converted and played. Each
team's best: where at least 95% of the steps play (14 teams) ours is 0.97 of the site's DPS and the order agrees at 0.91; over all
28 it is 0.87 and 0.74. The big differences were mostly the conversion's (a swap before the Final Strike had hit, Purrchena's
headbutt left out, Arcane's mode, a fight of twice the length), not the engine's. Leads left: Last Rite, whom the logs
show too low as well, then Rossi, Yvonne, Kay.

**The habits** ([rules.md](design/rules.md) "What hand-built rotations share"). `plainLists` is now written by them: one
operator gets the SP, up to two others set up every 15 or 30 s, combos and ultimates as they are ready. Without any search the
best of the 52 deals 88.6% of a searched list's damage, the old ones 83.3%. A whole search ends level with before (+0.4 ± 1.0%),
so the gain is the time to a good list, not a better end. Dropped: ultimates as one block at the Stagger (better before a
search, not after one at its complexity and CPU), a rule for a full gauge, the attacker's ultimate only inside the Stagger.

**A defect of the searches.** Their check for an ultimate cut short blamed Avywenna's combo for the lance her next battle skill
recalls. The search guarded against it, at 22% of the damage, and then dropped her ultimate: lists ended at 42,000 DPS from a start
of 51,800. Fixed in `RuleFight.cutsOwnUltimate`, with a test that fails on the old code. Round 163's Electric results
with Avywenna are too low and are searched again.

**Skills broken off by a dodge.** Followed from the Last Rite lead: the site's hardest rotations cancel her combo, and so does one
log (b6aa), where it keeps the Cryo for Arcane's Corrosion. Over 97 logs players attack again before our rules free them after
205 of 3171 battle skills, combos and ultimates, a median 0.7 s early, mostly once the last hit is out
([open-problems.md](open-problems.md) "What it is worth in all"; `scripts/probes/timing/cut-skills.ts`). Our simulated player
can't; for one who doesn't dodge out of skills the rules are right.

## 2026-12-29: Round 163: the best team for each damage type

**Goal.** The owner's question: the best team for Physical, Cryo, Nature, Electric and Heat. A team's score for a type is its DPS of that type
plus half of its other DPS, and at least two thirds of its damage has to be of the type.

**Done so far.** All 8,855 teams of the 23 operators the owner plays on simple rule lists, then a guided search on that score for the best
20 or so of each type, then a longer one for the best 5 to 14 (casual player, Rhodagn, 300 s, the mean of full and empty ultimate bars). On
96 seeds no search had seen:

| Type | Team | Score | Share of the type | DPS |
|---|---|---|---|---|
| Nature | Typhoeus, Arcane, Liino, Kay | 72,000 | 95% | 74,000 |
| Cryo | Last Rite, Si, Arcane, Liino | 61,900 | 94% | 63,900 |
| Physical | the Endministrator, Rossi, Mimino, Akekuri | 57,700 | 76% | 65,500 |
| Heat | Laevatain, Si, Akekuri, Arcane | 57,200 | 69% | 67,600 |
| Electric | Perlica, Gilberta, Liino, Kay | 53,700 | 73% | 62,300 |

The lists: scripts/probes/planning/found-round-163/. **Nature and Heat stand; the other three were searched again**, for the next reason.

**The builds of the bench were not good enough for this.** The owner doubted the Electric result, rightly:

- Avywenna wore Valiant (Physical DMG), chosen in round 158 for lists that never recalled her lances, and a default gear set. With JET, the
  Bonekrusha pieces datafield.cc lists for her and a rule that recalls the lances, her own damage goes from 3,000 to 20,000 DPS. A
  search doesn't find that rule by itself: the lances on the field are no cue a list can read.
- Perlica wore the supporter's weapon as the damage dealer: Detonation Unit is 16 to 21% ahead of Stanza of Memorials there.
- Every operator's gear against the loadouts datafield.cc lists for them, in the best searched teams of each type: nine operators wear
  a loadout the site lists too; clearly behind its best are only Avywenna's (18 to 22% in Electric teams), Chen Qianyu's (6 to 12% in Physical
  ones), Xaihi's (about 6% in Cryo ones) and Purrchena's (about 6% in Physical ones, far from the best teams).

**The three types again (2026-12-30), with those builds and round 164's fix** (the search's own check had thrown out lists that leave a
lance standing). Casual, and at 0.3 s: Cryo Last Rite, Si, Arcane, Xaihi 64,500 and 77,000; Physical as before, 57,700 and 69,800, level with two
teams around Chen Qianyu; **Electric Perlica, Avywenna, Gilberta, Liino 57,500 and 79,900**, 7% over the team without Avywenna for a casual
player. The fast Electric list is worth nothing to a casual player (60,700 against 60,900 DPS): it waits for Corrosion level 4 to recall the lances.
The page: [the best team for each damage type](teams/by-damage-type.md). examples/roster.json has the better gear of the three operators; no
team page's number moved. Avywenna's weapon there stays Valiant, since Estella wears the one JET.

**Left.** No cue can read Avywenna's lances ([details](roadmap-details.md#the-owners-weapons)); the slot tables and the first sweep used the old builds.

## 2026-12-29: Round 162: what the 21% of the unaided simulation is made of

**Goal:** the owner's "work on timing gap": a logged fight's presses under the
simulator's own rules come out 21.0% low on average (97 fights against one
target). Find what of that is a simulator's error, and fix it.

**Result:** no engine rule or kit was changed: none was found wrong. The gap
is measured now where round 128 had estimated it, and that estimate was wrong
in its main point (docs/open-problems.md "How much of the 21%…").

**What was measured** (each a probe in scripts/probes/, about 1 to 4 minutes on
four threads):

- **Grain** (unaided/noise-floor.ts): the simulation's own legal presses,
  moved at random and played again, lose 2.7% at 2 frames, 6.3% at 4, 14.9%
  at 8. A log's presses are known to 1 or 2 frames, so grain is about 3 of the
  21 points, 2 with every press forced on time.
- **Which refusals cost** (unaided/first-causes.ts `--sizes`; unaidedRun
  `waive` now says how long a gate would hold a press): making every hold of
  30 frames or less on time recovers nothing; making the 400 dropped presses
  recovers 12 points, as much as making all. Round 128 blamed presses a few
  frames early.
- **A player who waits for the icon** (unaidedRun `keep`): stage fights −20.5
  → −14.3%, kit fights −21.5 → −20.0%. Not a replacement for the plain run:
  the log's later presses are timed for the fight that happened.
- **Leaning one way** (unaided/landing-balance.ts, window-balance.ts): combo
  windows 1650 → 1599; hits landing less often lean one way mostly at a cap.
- **Crits** (crits/logged-against-model.ts): 9.3% logged, 9.0% modelled over
  26,912 hits; worth 1.6% of damage, the big hits of uploaded runs.

**False leads, all artefacts of a comparison:** Liino's beats at half value in
24 of 24 fights (the simulation weighs them by their chance to land); Rossi's
stabs at 99.8% crits (the replay infers the crits a log leaves out and not
the others: 465 of 585 known, 79% of all, the model says 81%); Zhuang
Fangyi's blades fewer in 6 of 7 fights (one fight, 4d60; the others by one,
at the cap of nine); Rossi's perfect combo late in 19 of 46 casts (the logs'
perfect presses come 48 to 68 frames after the first sequence where no stop
is between, the ring is up from 52 to 64: the grain at its edges).

**Rossi's ultimate slashes** crit 43 of 44 times against a modelled 79%, worth
most of her 10%. Taken for the runs people upload, not a rule: the second
slash alone is 13 to 20% of a fight, the stabs of the same cast crit 79%, and
the skill's data names no sure crit. The logs flag no crit of that ultimate,
so all are inferred from the values.

**What is left isn't even:** against the logged damage with every press on time
(fights at least 5) the medians are Last Rite −11% (short in 8 of 10, over in
none), Rossi −10%, Gilberta −10%, Arcane −8% (66 fights), Typhoeus −4%, Si
−3%, Laevatain −3%, Kay 0%, Estella +2%. Arcane's own attacks off the field
come fewer (short in about 45 of 65 fights) but are under 3% of her damage.
Last Rite's are her combo's hits, which read what the enemy carries at that
moment (Corrosion at level 4, Si's Amp, a Stagger).

**Decision:** no hidden bias big enough to hold back a search of whole teams;
a gap between two teams under about 5% stays "can't tell", as it was.

**Left open:** hits inside a combo's own slow-down that the logs show together
at its end, and the entities that hit early on average (landing-offsets.ts),
both small.

## 2026-12-28: Weapons for Perlica and Chen Qianyu, Flickers in the Mist and Glorious Memory

**Goal.** The owner's question: what is the ideal weapon for Perlica, could Flickers in the Mist at 9/9/9 work for her, and how good is
Glorious Memory at 9/9/9 for Chen? The owner's list of weapons has neither.

**Flickers counts an Arts Amp too** (the owner asked): its trigger names two game buffs, `buff_common_affixes_enhance_pulse` (Electric
Amp) and `buff_common_affixes_enhance_spell` (all-Arts Amp), though the text says Electric Amp alone. So of the operators the owner
plays Liino's ultimate gives a layer, and each of the two treatments of Xaihi's crystal, to the controlled operator only.

**Perlica: what she is there for decides.** The team's DPS against Stanza of Memorials 9/9/9, casual player, both starts, 10 to 12 seeds;
the owner's 6★ at their dupes:

| Weapon | Supporting (four teams there were) | Controlled, the damage dealer (three new teams, all with Liino) |
|---|---|---|
| Oblivion 9/9/9, 9/9/4 | −2.4 to +0.5%, −3.7 to −1.2% | +30 to +43%, +20 to +31% |
| Flickers in the Mist 9/9/9, 9/9/4 | −5.4 to −3.0%, −6.0 to −3.7% | +10 to +30%, +5 to +19% |
| Lone Barge 9/9/9, 9/9/4 | −3.6 to −1.7%, −4.5 to −2.7% | +22 to +29%, +14 to +19% |
| Solemn Phalanx (Arcane's) | −4.4 to −0.6% | +24 to +27% |
| Umbra of Frigid Eventide (Typhoeus's) | −5.2 to −3.4% | +13 to +19% |
| Detonation Unit | −6.1 to −3.6% | +3 to +15% |
| Wild Wanderer | −5.8 to −2.6% | +5 to +12% |

- Supporting, Stanza's ATK for teammates of other elements beats whatever her own damage gains: she deals 6 to 10% of the team's.
- As the damage dealer Flickers is worth +25% beside Liino, Xaihi and Arcane, +30% with Avywenna for Arcane, and +10% with Gilberta
  for Xaihi, where Liino's ultimate alone feeds it. On a list searched for Stanza instead (Xaihi, Arcane) it is +17%.
- Such a team deals about 42,000 (Xaihi, Arcane) to 53,000 (Arcane, Gilberta) casually with Flickers, against 61,000 of the Typhoeus team she supports.

**Chen: Glorious Memory at 9/9/9 is level with Eminent Repute**, −1.0 to −0.3% in four Physical teams when she is controlled, +0.8 to
+1.4% when Estella is; at 9/9/4 −1 to −6%. Sundering Steel is 1.3 to 3.5% ahead of it in three of them with her controlled, about level
otherwise. Its layers are nearly full at each ultimate (7 or 8 in 300 s; fewer beside Rossi), but they raise that cast's damage alone:
+39 to +42% (Rossi's team +26%) against Eminent Repute, while everything else she does loses about 9%.

**Why the owner asked: is anything in the protocol pass's weapon crates worth taking?** Next to nothing. The game's
TableCfg/UsableItemChestTable (`item_case_wpn_selfselect_bp_1` to `_8`) gives each season's crate its own list, 3 weapons in the first, 14 in
the newest. All 14, one copy (9/9/4) and at 9/9/9, on everyone the owner plays or might play, in every team there is a list for and round 157's
slot searches (casual, both starts, 6 seeds), the bench operators once more controlled (4 seeds, the lists not searched again): for the
main teams' operators all lose, mostly 5 to 30%. What is left:

- Flickers in the Mist for Perlica as the damage dealer, above: against Wild Wanderer, which the owner has, one copy is −1 to +6%, 9/9/9 +4 to +17%.
- Phantom Pain for a controlled Ember: +8% with one copy, +10% at 9/9/9 (means of four teams, wide).
- Not Long Heritage for Last Rite (the owner asked): in her two Estella teams, where she is controlled, −16 to −4% with one copy, −13 to −4%
  at 9/9/9 against Sundered Prince without dupes (casual and fast, 24 seeds). Its Intellect is neither her main attribute (Strength) nor her
  secondary one (Will), and she gives no Arts Amp, so its team half never starts. Nor in teams built around her (the owner's point), below.
- Within about 2% on the mean, or in the noise: Junction Point for Xaihi, Glorious Memory for a controlled Arclight, Phantom Pain for Snowshine.

**Teams built around Last Rite.** Every trio beside a controlled Last Rite on simple lists (969 teams, casual; Typhoeus, Rossi and Laevatain,
who would be the damage dealer, left out). The best: **Last Rite, Si, Arcane, Liino**, 59,900 casual and 73,200 at 0.3 s with searched lists
(64 seeds from 400001, both starts), 58% of it her own hits; then Perlica (59,400) or Akekuri (58,700) in Liino's place, on simple lists. All ten best have
Si and Arcane. In her 60 best teams, against Sundered Prince 9/9/4 (mean, range; 8 seeds):

| Sword | |
|---|---|
| Khravengger 9/9/4 (not owned) | +13.0% (+6 to +19) |
| Jade Vessel 9/9/4 (Si's) | −7.5% (−10 to −4) |
| Seeker of Dark Lung 9/9/9 | −9.3% (−17 to −6) |
| Long Heritage 9/9/9, 9/9/4 | −11.6% (−15 to −8), −14.7% (−18 to −11) |
| Phantom Pain, either | −15.4% (−20 to −12) |

In the best team, each sword with a rotation searched for it, Long Heritage 9/9/9 is −10.7% ± 0.5 casually; at 0.3 s −17.5% ± 0.3 on Sundered
Prince's list. Khravengger's lead is what the web says (14%).

**The page** (the owner asked for it): [Last Rite, Si, Arcane, Liino](teams/lastrite-si-arcane-liino.md). Searched on from the lists above with
three lucks, from nothing (`--guided --settle`) and from what those found:

- **Arcane in slot 1** is worth 5% to a casual player and a list of its own: 62,800, with Liino's ultimate too 64,100. A fast player does better
  with anyone but Arcane there: 71,800 with the plainest list, 73,300 with the strongest.
- **Liino's slot is nearly free** (`efsim slot`, both players): Rossi, Xaihi, Akekuri, Perlica, Kay, the Endministrator and Ardelia
  are within 5% for a casual player. Si's and Arcane's are not: 15 and 23% less in the best simple-list team without them.
- **Last Rite's gear is the owner's**: they wear what the page has (asked, the same day).
- **Nothing to farm**: the gear loops found +5.8% for eleven pieces on the first casual list; on the final one no change alone gives more than
  about 1%, and Arcane's Bracing Slab costs a fast player 3%.

**Kept.** The lists and teams: scripts/probes/planning/found-round-161/ (guided searches as the casual player, Perlica controlled; Chen's
lists are round 159's simple ones). No build changed: Perlica keeps Stanza of Memorials, Chen Eminent Repute.

**Open.** Her gear (Pulser Labs, for the supporter) wasn't searched for the damage dealer; a fast player wasn't measured.

## 2026-12-28: Chen Qianyu's and the Endministrator's swords: Sundering Steel and Grand Vision

**Goal.** The owner asked how Chen Qianyu came to wear Eminent Repute, whose third skill she can't trigger. Meanwhile the owner told us that every
4★ and 5★ weapon is theirs at full dupes, and that their Endministrator wears Grand Vision (9/9/4).

**Done**
- **Chen Qianyu wore Sundering Steel for an hour, then Eminent Repute again, now by the owner's choice**: nobody they play has a better
  use for it. Round 158 took the sword that dealt most in teams that hardly use her, where Eminent Repute's
  plain stats were 0.7% ahead. In Physical teams with the Endministrator (two of round 159's simple lists, scratch) Sundering Steel is
  0.7 to 2.7% ahead of it.
- **The Endministrator wears Grand Vision**, in the roster and in every scenario. Our files had said Prominent Edge since 2026-12-19, and
  `confirmed` called that the owner's word: the owner had said of that one team that everyone in it used their signature weapon, and we
  wrote down the wrong sword. In general only the limited 6★ operators are known to have theirs (the owner, 2026-12-28).
- **4★ weapons count as owned at full dupes** (scripts/roster.ts, tests/slot.test.ts); examples/owned-weapons.json lists the 6★ ones
  alone. Tried on the ten others whose weapon we chose: no 4★ one is better than what they wear (Industry 0.1 on Ember +0.4%, noise).
- **Estella's team with the Endministrator** ([page](teams/estella.md#the-most-of-estella-with-the-endministrator)) is a good one as
  it is: level with today's team for a casual player, ahead at 0.3 s. A new guided search from each of the two lists kept nothing better.

**Decisions.** Eminent Repute costs Chen up to 3% of a Physical team's damage against Sundering Steel, and the owner chose it knowing that. The question whether the Endministrator gets Eminent Repute is gone: it is no better than Grand Vision (−1.1% to +0.6% in four lists).

**For next time.** A weapon picked by a comparison needs a look at whether its skill can trigger at all, and a team that uses the operator.
A `confirmed` weapon should quote what the owner said.

## 2026-12-28: Round 159: a good team for Estella

**Goal.** The owner likes Estella and finds it hard to find a good team for her: which three of the owner's operators, no male ones,
make a team that is good and in which her own kit matters? So far only one slot at a time had been swapped.

**Done** (numbers: [the page](teams/estella.md)): all 1,540 trios on simple lists, whole searches of the 17 best, four
walks that keep her battle skill and combo pressed, some 170 trios with everybody else in her place (simple lists).

- **No team is both the strongest and hers.** Page of three: with Rossi and Akekuri (the strongest, she does 15%), with Arcane and
  Kay (24%, a little ahead of today's team), with the Endministrator (31%, behind today's team by 13% unless they get Eminent Repute, then level).
- **Her kit is free in the Rossi team.** Every search for damage had dropped her battle skill and with it her combo. With it right after Rossi's
  first combo press the list is 1.7% better for a casual player and 2.4% worse at 0.3 s.
- **In her place** Rossi, Typhoeus, Laevatain and Last Rite are better in nearly every trio, by 21% and more. Without those four nobody is
  better beside Si, Arcane and Kay (Liino, level, Si controlled).

**Decided:** the Endministrator plays with the owner's own Prominent Edge in the table; Eminent Repute (+14 to 18%) is a row of its own. The plainer
list is the main one everywhere: every ultimate when it is ready, for a casual player even 1.6% better than Rossi's and Si's together.
A variant list's scenario is now the longest name its own begins with (exampleteams.ts), so a team can have several lists.

**Dropped:** a gear loop (the known pieces were tried: the TAC Gloves help in all three teams); whole searches of the 50 weaker trios; `--settle` for
the Endministrator's team (Si's Heat needs Akekuri in slot 1; Si controlled was searched). `--settle` beside Arcane and Kay took 29
minutes and found the same as five minutes from the list there: Si controlled, Arcane in slot 1.

**Problems:** the worktree and everything not committed were gone between two parts of the round; the scripts came back out of the
transcript, the found lists mostly not. Found lists are committed at once now. The walk that keeps her presses first ignored the
example checks and "found" 0.7% by cutting off Akekuri's ultimate.

## 2026-12-28: Round 160: slot 1 as a variant, a weapon set in one command, a sweep asked again by its folder

**Goal:** the open points of the last three friction reports ([summary](friction-done/2026-12-28-round-160.md)). No engine, kit,
build or list change.

**Done**

- **`efsim rules --slot1-variant <op>`**, crossed with `--controlled-variant`, and `slot1:` in a `.forms` case. The sentences on slot 1 of
  five team pages are cases now. One was wrong: beside Typhoeus "who stands in slot 1 changes nothing", but **with Kay there the casual list
  deals 5.1% ± 0.4 less**. The order of the team also says which of two combos goes first that light up together; with that order held, it
  is 0.0%. `--settle` doesn't search for that by design, and so couldn't see it.
- **`node scripts/roster.ts set <operator> weapon=<weapon> gear.<n>=<piece>`**: the roster, every scenario held to it, then what the words
  and pages still say of the old one.
- **`efsim slot --go-on <folder>`**: the sweep's own question with today's roster. On a copy of round 157's sweep of Kay's slot with one
  changed weapon: 8 minutes instead of 75.

**Measured, no code:** whether `--settle` can leave out operators for slot 1 by playing the list just found with them there. All 45
such searches of round 158, against that loss: close pairs lose up to 16.4% with the first list (searched 4 to 9% behind), far ones from 13.7%. A
bound that is safe saves 6 of 45, in one team.

**Dropped:** `:<levels>` for the roster's weapon (they follow from what the owner has); `--with` for `--go-on`; a word of it on whether
the page still has the list compared with (the folder doesn't know the page).

**Decided:** with `--go-on`, a changed build of somebody the owner doesn't play is left out rather than searched: 4 of the 12
changed since round 157.

## 2026-12-28: Round 158: who to control and who stands in slot 1 is asked first, and the roster wears what the owner has

**Goal:** round 156's two friction points (three teams had been searched for hours with the wrong operator controlled), then the
same question for the owner's teams; and builds by the owner's list of weapons. No engine or kit change, no log moves.

**Tools**

- `efsim rules <scenario> --guided --settle` (cli settle.ts; [rules.md](design/rules.md#who-is-controlled-and-who-is-in-slot-1-round-158)):
  4 to 10 quick searches say who to control and who to put in slot 1, then the whole search is for that pair. Used on six teams it had
  one flaw, fixed: the search after it began again from the simple lists, so `--rounds 0` wrote a list up to a quarter
  behind the one its table showed.
- An example named whole counts in the tests' keys as that file, those it names and its `-zero` companion (test-inputs.ts `foldersOf`):
  a list of one example changed runs a fraction of the log suite's files again (`exampleTeams` in a module of its own for that).
- `efsim slot` leaves out whom the roster says the owner doesn't play; asked for with `--with`, they are still searched.

**The roster by [the owner's weapons](../examples/owned-weapons.json)**: one build an operator in every team, every weapon owned and
nobody's twice, which a test holds. For those whose weapon the owner never named, every owned one was tried in the lists of round
157's sweeps. Ardelia has Dreams of the Starry Beach at 9/9/5 (+1.1% for Ink Melt), Xaihi, Chen Qianyu, Avywenna, Arclight and
Fluorite 1 to 3% more with another, Ember one that is owned. No row of a slot table comes past the margin with that.

**Who to control, who in slot 1: no page's recommendation turns.** Gains against the page's own list, fresh seeds:

| Team | Best other pair | Casual | At 0.3 s |
|---|---|---|---|
| Typhoeus, Arcane, Liino, Kay | nobody near Typhoeus; slot 1 changes nothing | −24% | −18% |
| Typhoeus, Arcane, Liino, Perlica | the same | −32% | −44% |
| Si, Gilberta, Rossi, Akekuri | Akekuri controlled, a whole search | −4.7% ± 0.6 | −5.4% ± 0.3 |
| Si, Mimino, Rossi, Akekuri | Akekuri controlled and in slot 1, a whole search | −2.7% ± 0.6 | −3.7% ± 0.2 |
| Laevatain, Si, Arcane, Ardelia | Si controlled, two whole searches | −0.7% ± 0.5 | +1.7% ± 0.4, much more to watch |
| Estella, Si, Akekuri, Arcane | Si controlled, as the page had it; Akekuri in slot 1 is the best | +7.7% ± 0.2 | +2.3% ± 0.1 |

(The two Typhoeus rows: quick searches against a quick one for the page's pair; Estella's: the page's list with Si controlled.)
So the pages say who else can be controlled, and Ink Melt's opens with **Arcane in Wulfgard's place**, whom the owner doesn't play.
Laevatain has to be in slot 1 there: anyone else costs 8 to 23%.

**Decided:** no weapon twice in the whole roster rather than in no team: simpler to check, and any two operators fit together. That
leaves Xaihi 3 points short of Stanza of Memorials, which is Perlica's. Pogranichnik, whom the owner doesn't play, loses 7% beside
Akekuri without a second Thermite Cutter.

**Dropped:** lists for Si controlled in Ink Melt (level, more to watch); Detonation Unit for Arcane (better in these teams, but the
owner keeps one weapon in all of them); a sweep for the changed weapons (they gain less than their rows are behind).

**For next time:** a finished list played on all sixteen pairs (48 seeds, a minute) is a first look at slot 1, no more: it
exaggerates the loss, for it was made for one order (15% where lists searched for each lose 4%, beside Estella at 0.3 s).

## 2026-12-28: Round 157: searches for whoever a sweep left 10 to 20% behind, and four friction points

**Goal:** the four points of the reports of rounds 153 and 155, then their first one in use: is a better operator hidden among the
rows `efsim slot` gave only two searches? No engine, kit or core change, no simulated number moves.

**The tools** ([summary](friction-done/2026-12-28-round-157.md)): `slot --reach 20` goes on in a finished folder; its minutes
are about right (0.9 to 1.9 times in seven sweeps); premerge keeps the passes an edit during a suite can't touch;
lint:changed asks for the whole suite where scripts call a changed function as they start. Premerge doesn't see an untracked file made and
deleted during a run, nor an edit put back in a run that was killed: both left so.

**The searches: nobody was hidden.** 42 rows, two searches each, 4.2 hours of one thread, and four more by hand:

| Slot | Rows | Gained 3 points or more |
|---|---|---|
| Mimino's in the owner's team, casual | 8 | nobody (0 for all eight) |
| the same, 0.3 s | 12 | Alesh −13.9 → −8.9% |
| Liino's beside Typhoeus and Kay, casual | 2 | nobody |
| the same, 0.3 s | 3 | Rossi −17.2 → −11.4%, Ardelia −17.4 → −14.4% |
| Arcane's there, casual | 3 | nobody (Gilberta 1.9) |
| the same, 0.3 s | 3 | Ardelia −19.5 → −13.1% |
| Wulfgard's in Ink Melt, 0.3 s | 11 | Antal −13.5 → −7.4% |

No recommendation turned, so no list was added. Two rows moved from "behind" into "can't tell", Alesh and Antal, neither of whom the
owner plays (said after the searches). Rossi in Liino's place, at the edge,
was searched twice more with other luck: from nothing 5% worse, from the list there +0.3%. So it stays behind.

**What it says of `--reach`:** worth it at 0.3 s, seldom for a casual player (13 rows, at most 2 points). The simple lists help where the
newcomer changes the order of play (Typhoeus's teams); beside Si, Rossi and Akekuri the shared list already fits whoever comes.

**Found on the way:** Laevatain in Mimino's slot plays better controlled than with Si controlled: +4.7% ± 0.4 on Mimino's casual list
(256 seeds from 1700001) where Si controlled ties; two searches for that found 1.5% more. Gilberta is still 11% ahead of it, so the
page has a sentence, not a list. `slot` itself said so (its question from round 155).

**Skipped, and why:** Catcher, Snowshine, Avywenna and Fluorite in Mimino's and Wulfgard's slots (as good as an empty place with every
list); in the Kay team whoever had such a search in round 153; Perlica in Kay's place, a page of its own with many searches;
everyone more than 20% behind, Akekuri and Xaihi among them (but Akekuri in Liino's place, casual): the most any row ever gained is 9.

**Last Rite:** the owner has Sundered Prince, not Khravengger. The two searches in Mimino's slot at 0.3 s ran before that was
known; the rows on the pages name the weapon.

## 2026-12-27: Round 156: Rossi and Last Rite beside Estella, together and apart

**Goal.** Roadmap step 4 for the owner, who plays Estella and has nearly everybody: Rossi and Last Rite both beside Estella and
Si; what the two should wear there; which of the teams to play.

**Done** (numbers: [Estella's page](teams/estella-si-akekuri-arcane.md#the-better-teams-and-which-one-to-play)):

- **Both together: no.** 53,300 casual and 63,000 at 0.3 s, 9 to 18% behind each of the three teams with one of them. 19
  searches (two team orders, each of the four controlled, one to three lucks, from nothing too). Both live off the same SP, and Rossi's
  combo uses up the Cryo that Last Rite's combo needs. Lists that give the SP to Last Rite end at 48,000 to 50,000.
- **Last Rite's team was played wrong**: with Last Rite controlled, not Estella, and Arcane, not Last Rite, in slot 1 it deals 63,800
  (casual) and 71,600 (0.3 s) instead of round 154's 57,100 and 64,100, with the plainest list of the page (30 points). The controlled
  operator alone, with the old list, showed 2%; the rest came once a list was searched for it (+8% on that).
- **Better lists**: Rossi in Arcane's slot at 0.3 s +5.8%; in Akekuri's +2.6% casual, +4.5% at 0.3 s. Three that are
  better by less than their complexity costs are kept in scripts/probes/planning/found-round-156/.
- **Gear.** Last Rite keeps Tide Surge and the LYNX Slab: of 41 other builds the nearest set is 8 to 10% behind, for both
  players and whoever is controlled. The roster's note says that it is ours. Khravengger is worth 13% on the next 6★. Rossi: the LYNX Slab (2 to 4% in every team).
  Estella: the TAC Gloves help in every team where Estella is controlled, the Grizzled gauntlets only in the page's own.

**Decisions:**

- Which to play: for Estella's own sake the page's team (Estella 26% of the damage, elsewhere 5 to 11%). At 0.3 s Rossi and Akekuri, 7 to
  9% ahead, which is under the 10% that say something. Casual: Last Rite and Arcane 6% ahead of Rossi and Akekuri, just over the 5%, if
  Last Rite has the signature weapon; the owner hasn't said.
- estella-si-lastrite-arcane has Arcane in slot 1 and Last Rite controlled now; the lists with Estella controlled are in
  examples/variants/controlled/.
- The combos stand together at the head of the new lists. Moving Last Rite's or Arcane's there from further down changed nothing.

**Dead ends:** Last Rite with Akekuri in Arcane's place (52,500); Si's Eternal Xiranite pieces (+0.7 to 2% in one team, −3% in the
next); the Frontiers Armor T2 for Rossi (−9 to −20% in the Gilberta team).

**Noted:** a slot sweep keeps the scenario's controlled operator and slot order while it searches, so a row can stand far too low
for whoever deals most when controlled ([details](roadmap-details.md#the-team-pages-slots)).
