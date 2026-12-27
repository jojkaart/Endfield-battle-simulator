# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 515 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-27: Round 155: a tool refuses what it would have ignored

**Goal:** the eight points of the friction reports of rounds 151, 152 and 154. Most of them are one fault: a tool ignores
what it was given, or says the wrong thing about how it ended, and its answer is read as the one asked for. No number changes.

**Done:**

- **Refused where it was ignored:** an option a script doesn't have (in the one function every script calls at its start), a
  command after `at-commit <ref>`, `efsim rules --seed`, a `.forms` case that copies a list and leaves that case's controlled
  operator, empty slot or build behind. An `efsim` option that nothing read now ends the run with 1, not 0.
- **How a job ended:** `runstate.ts wait` knows one that ended under another name (`premerge --only`); `efsim slot` and `rules
  --guided` end with a done line; `with-lock --each` names the time that left no room for a line.
- **`efsim slot` says where another controlled deals more**, of the given list before its first search: on Estella's team Si, by
  7.9% in fights of 60 s, what round 154 found by chance after six sweeps. **`gear-loop --in <scenario>:<rules>`** takes the new gear apart in another
  team too.
- **`rules --guided --luck 0,1,2`**: a finished list searched again with other luck, in one command; and
  `<ref>:<path>` for every rules file.

**Decisions:**

- The `.forms` copy is refused, though the report asked for a note: 14 wrong numbers had got past a printout. None of today's 275
  cases is refused. A case on another `@scenario` may still copy a list; that is what copying is for.
- Several lucks each search to the end. The quick searches that several lists get find nothing from a finished one, whose
  better version is a walk away.
- Who should be controlled is a line, by the same margin as the rows, and changes nothing by itself: the question stays the asker's.

[The summary](friction-done/2026-12-27-round-155.md), [the new backlog](friction/2026-12-27-backlog-after-round-155.md):
nothing open.

## 2026-12-27: Round 154: Estella's slots, who to control, and what to farm for Estella and Ink Melt

**Goal.** Roadmap steps 3 and 4 for two pages: `efsim slot` over the three slots beside Estella, and the gear loop
under today's casual player for Estella's team and Ink Melt.

**Done** (numbers: [Estella's page](teams/estella-si-akekuri-arcane.md), [Ink Melt's](teams/ink-melt.md)):

- **The slots** (27 operators, both players, the pages' lists handed in; 23 rows searched once more alone). Rossi is ahead in
  all three (Arcane's +34% casual, +31% at 0.3 s; Akekuri's +30 / +25%; Si's +14 / +11%), Last Rite (+33 / +17%) and
  Laevatain (+16 / +22%) in Akekuri's, Laevatain in Arcane's (+9 / +12%). The searches alone changed two rows by more than
  2%: Kay (−9.6 to −0.8%) and Perlica (−9.7 to −6.3%), both in Akekuri's slot at 0.3 s. Three teams have scenarios and lists in
  examples/variants/ now (estella-si-akekuri-rossi, -rossi-arcane, -lastrite-arcane), judged on 256 seeds nothing was
  chosen on.
- **Who to control**: nobody had asked since the page was written. The same list with Si controlled deals 7.7% ± 0.2 more (casual),
  the fast one 2.3% ± 0.1; both searched again so, nothing better. The example keeps Estella controlled.
- **The team's own lists stay**: neither the sweeps nor the searches from other operators' lists found a better one.
- **Gear, Estella's team**: one piece first (Estella's Grizzled Edge Gauntlets, +4%), then two of Si's together, then
  Estella's AIC set. The lists stay the same with each.
- **Gear, Ink Melt**: Si's two pieces, the same ones. Laevatain's AIC Fieldwork set is +2.4 / +4.1% beside
  Wulfgard and −5 to −12% with the three who deal more in his place, so her Hot Work stays, in the roster too.
- The gear sections of November 2026 are gone from both pages (`git show 337c6e26:docs/teams/…`).

**Decisions.** A piece is advised only after it was played in the page's other teams: that turned Laevatain's set and
Estella's gauntlets (nothing once Rossi or Last Rite is in the team). Of Rossi's lists, the version without Estella's ultimate
costs 2.2% for 6 points, just inside the price of 0.4%; the page keeps the ultimate, as "every ultimate when ready" is one habit, and says
what leaving it out costs. Of Last Rite's, the plainer one is the list (−1.2% for 6 points).

**Problems.** A `.forms` case `= x.si` takes x.si's list only, not its controlled operator (the format says so): 14 gear cases
came out against the wrong fight and were caught by a direct run beside them. The sweeps took 63 to 91 min each, and
a `with-lock --each` call (110 min) has room for one, so three calls ended partial.

**Limits, and what is open.** Last Rite's and Laevatain's gear is ours, not the owner's. The sweeps play one controlled operator, Estella:
with Si controlled Laevatain's +8.7% in Arcane's slot is only 1 to 2% (casual; 128 seeds from 710001, today's lists), +10% at 0.3 s.
Rossi and Last Rite together, or whoever would then replace Estella, weren't tried. No development log has any of the three new
teams.

## 2026-12-27: Round 151: every list behind a team page searched again

**Goal:** the team pages right again after round 149's rule (an operator's combo can't start on some frames of their own
skills) and with the better lists rounds 133 to 148 had found and left waiting. No kit, engine, gear or search code changes.

**Done:** 114 searches (each list from itself, from what was found for that team and player, and from nothing, two or
three lucks), every winner played against today's list on 256 seeds nothing had chosen on, both starts, example checks
passing. DPS over 300 s, the list's own player:

| List | Player | Before | After | Gain | Complexity |
|---|---|---|---|---|---|
| Si, Mimino, Rossi, Akekuri | casual | 66,446 | 69,051 | +3.9% ± 0.4 | 43 → 47 |
| the same | 0.3 s | 88,567 | 89,671 | +1.5% ± 0.2 | 50 → 47 |
| with Gilberta | casual | 75,044 | 80,606 | +7.4% ± 0.5 | 48 → 50 |
| with Arcane in Mimino's slot | casual | 72,662 | 72,458 | −0.3% ± 0.4 | 40 → 35 |
| the same | 0.3 s | 92,082 | 94,143 | +2.2% ± 0.2 | 34 → 37 |
| with Perlica there | 0.3 s | 91,396 | 93,166 | about +1.9% | 49 → 50 |
| with Pogranichnik there | 0.3 s | 85,568 | 88,216 | +3.1% ± 0.3 | 72 → 63 |
| Si, Mimino, Rossi, Arcane | casual | 54,592 | about 61,300 | +12% ± 0.5 | 51 → 51 |
| the same (new `-precise`) | 0.3 s | 59,787 | 72,052 | +20.5% ± 0.4 | 51 → 54 |
| Si, Mimino, Rossi, Perlica | casual | 54,307 | 60,941 | +12.2% ± 0.5 | 51 → 49 |
| Si, Mimino, Rossi, the Endministrator | casual | 55,939 | about the same | +0.3% ± 0.4 | 64 → 50 |
| the same (new `-precise`) | 0.3 s | 63,104 | 67,791 | +7.4% ± 0.2 | 64 → 52 |
| Estella's team | 0.3 s | 51,969 | 54,357 | +4.6% ± 0.2 | 56 → 52 |
| Ink Melt, one list for all | casual | 58,935 | 59,100 | +0.3% ± 0.3 | 52 → 52 |
| the same | 0.3 s | 67,892 | 71,188 | +4.9% ± 0.2 | 52 → 52 |
| Ink Melt with Akekuri | 0.3 s | 74,146 | 82,233 | +10.9% ± 0.2 | 55 → 62 |
| Ink Melt with Arcane | 0.3 s | 81,756 | 80,889 | −1.1% ± 0.3 | 58 → 49 |
| Ink Melt with Liino | 0.3 s | 81,159 | 82,214 | +1.3% ± 0.2 | 61 → 61 |

Searched and kept, nothing found worth its signs: the three casual ones of Ink Melt's slot, Estella's casual one,
all five of the Typhoeus teams, the Mimino team's on new gear, Perlica's and Pogranichnik's casual ones. Four `-stronger`
lists are gone (Mimino, Gilberta casual, Arcane, Estella): the new plain ones deal more. The two Typhoeus `-stronger`
casual ones stay (+1.1% each on these seeds, more for a player as quick as the logs').

**The slots.** Mimino's and Wulfgard's were swept again over the whole roster, for both players, with the new lists
handed in (`efsim slot --lists`):

- **Mimino's**: Gilberta stays first for a casual player (+17.9%). At 0.3 s she is +8.0% with today's list, which can't be
  told from level, and +18.5% with the one that waits. Pogranichnik's lead for a casual player (+7.2%) is gone: +4.2%,
  searched three times. Laevatain's row is no artefact of the old player any more (level casual, −5.6% at 0.3 s).
- **The Endministrator's old slot**: Akekuri far ahead as before (+18.7%, +37.1%); Arcane and Perlica now ahead of them too
  (+6.0 and +5.5% casual, both barely tellable; +10.2 and +7.4% at 0.3 s).
- **Wulfgard's**: Arcane, Liino and Akekuri ahead as before for a casual player (+14.8, +11.8, +8.9%); at 0.3 s the three
  are now level, where Akekuri had been a tenth behind, and their lead over him is down to 14 to 16% from 19 to 21%, since
  his own list got better. A second sweep of those three and Perlica from his new list says the same.

**The sweep found Ink Melt's own list a better one.** Six searches from the old list had found nothing worth a sign. The
sweep hands every operator the others' lists, and Wulfgard with Akekuri's began 8% above, at 72 points of complexity.
Searches from its plainer forms ended on a list as plain as the old one, 5% better at 0.3 s and as good for a casual
player. The slots of the Typhoeus teams and Estella's haven't been swept: roadmap step 3.

**Decisions:** a new list replaces one where it gains more than 0.4% a point of complexity; a list a little weaker and
much plainer replaces one by the same price (Arcane twice). **The fast Gilberta list isn't replaced**, that is the
owner's: the best one found is in scripts/probes/planning/found-round-151/ (+11.3% ± 0.3 on today's plain one for 45
points instead of 40, +9.7% on the stronger at 61). Under round 149's rule today's `-stronger` is only 1.2 to 1.9%
ahead of the plain one for 21 points more.

**Found on the way:** Typhoeus's battle skill can't be pressed in the air since round 149, so the Kay page's form "from her
first arrow on" was the list itself: taken out; Perlica's page said it didn't matter. No found list presses what no
player could.

**Limits:** "how good is the best list" stays a matter of luck, up to 10% at 0.3 s; the finished lists were the start of
most searches. `si-mimino-rossi-endmin`'s own page table over the roster is round 80's except the four rows above.

## 2026-12-27: Round 152: the tools say why, and a friction backlog that is empty

**Goal:** the open points of the reports of rounds 147 A, 149 and 150, one of a hand-back, and the paperwork of the reports since
round 140. No number changes: no kit, engine rule, rule list or search.

**Done:**

- **Lists out of a comparison of searches**: `guided-ab.ts --found` plays each different final list against today's and
  its `-stronger` on fresh seeds and writes the better ones. `--before` compares a stage at a search's end with the same
  search without it, one side searched in place of two.
- **`efsim gamedata who DisableNormalSkill`**: what gives a tag of one of the game's queries, by operator, with the frames,
  to whom and behind which checks. Every line of `who` now says those checks, and an action that is switched off.
- **`lean.ts random --made-up` names the known difference** a new seed comes of, and the key its entry needs. The seed stays
  a failure until someone enters it. `lean.ts break --tests` takes the slow suite's files.
- **`tried.ts new` keeps new and staged files too**: it left them out without a word.
- **`friction.ts size` counted 14 closed points as open**, those whose "Closed by" is in bold.

**Decisions:**

- `playheadOf` keeps its name and gets a comment that names `skillFrameAt`. A new name would have had every pending log
  replayed, for a function with one reader outside its file.
- Of the four points about the old engine's replay two are parked. The other two are sentences in docs/kit-process.md:
  which command shows what a changed kit mark moves in the placement, and what to check before a log argues for an
  exception.

[The summary](friction-done/2026-12-27-round-152.md), [the new backlog](friction-done/2026-12-27-backlog-after-round-152.md):
nothing open.

## 2026-12-27: Round 147 A: the search looks two steps ahead and gains too little, the gear loop says which piece pays

**Goal:** the guided search should find the two kinds of change round 144 made by hand, and
`gear-loop` should name the piece to farm; two small points of the friction backlog beside them.

**Two steps at once, built and taken out.** After its wide round the search played one more: movements taken
apart into two rules, pairs of changes to two ultimates' conditions, and further steps on from the best three.

- It reaches Perlica's `T-song-L-at-once` with each of three lucks (+0.7 to +0.8%), and showed that this is three
  changes, not two: the first two together still lose half a percent. It never reaches Kay's `split`:
  the search first drops or moves another rule, and from there the split is +0.50 ± 0.35% for 8 points of complexity.
- On other teams' lists: 24 searches gave +0.08 ± 0.06%, two of them real gains on 256 further seeds. That
  decided nothing, so 16 lists more were searched, with the bar set before: twice the error over all 40, and at most a
  third more CPU. It came to **+0.11 ± 0.07%** (worth +0.14 ± 0.08) for 24% more CPU (6,097 to 7,546 s). Out it went, with
  its numbers ([diff](tried/2026-12-27-guided-two-steps.diff)).
- A second luck gives the same for its time and needs no code
  ([rules.md](design/rules.md#how-much-of-it-is-luck-round-141)).

**Better lists on the way**, most of them from the search as it is: eight in
scripts/probes/planning/found-round-147/, 200 fresh seeds each, the Endministrator's team +10.6%, Estella's fast
list +4.7%, Gilberta's casual one +4.0%. No example or page is changed.

**The gear loop** ends with its loadout taken apart: each operator's change alone and each changed piece alone, paired
with the given gear on fresh seeds, as a table and as `.forms` cases
([gear.md](design/gear.md)). For the Kay team, casual, Typhoeus's two pieces give +2.4% together and lose
one by one; one of Arcane's gives nearly all of theirs.

**"No change beyond the noise"** now says the smallest gain its seeds would have shown. **A list a search writes** has the
schema path of the folder it goes to and one "Found by …" sentence.

**Problems:** the first version of the pairs never saw the plainer edits, for the round before had already tried
them and the pool leaves those out; the first whole searches, which reached neither case, led to it. A restart of the
container ended one batch; the results so far were in their files.

## 2026-12-27: Round 150: three friction points on the tools

**Goal:** three points of the reports of rounds 147 B, 146 and 142. No kit, engine rule or rule list changes, and no
verdict moves.

**Done:**

- **The logs' kept answers go by no CLI and no lean core code.** Nothing measure's workers import, read or start is in
  packages/cli or packages/lean (a traced worker over every job kind, and a test that walks the imports). What is played
  there, the team pages' cases and smoke's comparison, keeps the whole key. The kept logs go stale once more, by the
  key's change.
- **A combo icon's life is read from shut-icons.ts's rows** (icon-life.ts had a collector of its own, longer and wrong in
  17 presses of 1730: 16 that no log has, and Rossi's third combo counted against another skill's window). `replay
  --windows` says when a Stagger taken from the log lights no icon.
- **The made-up kits get 23 options of a trigger that kits use and nothing drew** (scripts/lean-made-up-options.ts), each
  from a stream of its own and in one fight of ten. The two faults round 142's review found by hand are found by two
  seeds each, and weren't before.

**How the seeds were judged:** each of seeds 1 to 2000 that differs was played again with one thing taken out of its kits:
a buff's worth that reads the enemy, `fromKinds`, the enemy's own element. Equal without it, that was the cause. Most
are differences known already, three mean nothing (a combo pressed on its cooldown, a window that never opens, SP below
nothing).

**Found, not judged** (lean-core.md "Meant differences", with the smallest kits): the two engines differ on which skill is
behind what a teammate's trigger set off, on Combustion's last tick when something is applied to the enemy earlier on its
frame, and on a reaction whose own hit empties the Stagger bar. No kit comes to the first two, and of ours only Antal's
combo could come near the third.

## 2026-12-27: Round 149: Rossi's lock after her battle skill is right; no combo on the frames a tag forbids it

**Goal:** does our kit hold Rossi too long after her battle skill, so that she loses time in every simulation?

**Answer:** no. In the 19 development fights with her, her own next basic attack after the skill's jump (its lock ends at
frame 272) comes

| Rossi | Cases | On frame |
|---|---|---|
| controlled by the player | 12 | 239, 242, 248, 254, 256, 259, 260, 268, then 280, 287, 292, 302 |
| played by the game | 7 | 245, then 301, 303, 316, 332, 340, 494 |

A lock too long would show as a pile on one frame, and nothing before it. Here nine lie spread over 30 frames, all after
her wolves have left at 230, and where the game plays her she waits for 272 and some 30 frames more, as Arcane does after
her battle skill. The placement isn't it either: her charge and her wolves sit where the kit has them. What fits is a dash
or a jump, which no log records and the data allows here. Laevatain's combo looks the same. Her combos and ultimates outrank the
skill and wait for no lock. More: [open problems](open-problems.md) "Time gates" 3.

**Done:**

- `zmdlogs gates` read a jump and the end of the path without it, and put 14 of 1532 locks before their own cast
  (`plannedAction`, views only). Fixed; a lock before its cast is an error now.
- Reading her skill showed the opposite error: the game forbids a combo skill on some frames (its query
  DisableCastComboSkill), and neither engine did. Rossi's combo, lit by her battle skill's own Lift, cut the skill before
  its wolves left; Typhoeus put a floating combo after her fifth attack in the air and stayed up longer. The rule is in both engines
  ([timeline.md](design/timeline.md)); no log's verdict moves. Two of Zhuang Fangyi's logged combos lie inside such
  frames: placed too early, since her skill's strikes, which leave it later, all land. For Rossi the rule rests on the data
  (two chances in the logs, both fit).
- After a review: Typhoeus's fifth attack forbids her combo only while she is controlled (the tag stands behind that
  check); a tag or a query the compiler can't read fails the load by name; and she can't cast her battle skill in the air
  any more (the query DisableNormalSkill, which her hover's buff carries; no take-off after any of 363 logged attacks in
  the air). In-game test 141 is closed with it.
- scripts/probes/timing/after-skill.ts: what comes next after any skill, and on which frame.

**What it costs the teams** (`node scripts/team-ab.ts --base 91fac514 --list all`, 64 fights, % ± standard error; the
lists were searched without the rule):

| List | As fast as can be | As the logs' players | Casual |
|---|---|---|---|
| Estella, Ink Melt | 0 | 0 | 0 |
| Si, Mimino, Rossi, Akekuri | +0.1 ± 0.4 | −1.9 ± 1.0 | −1.8 ± 1.2 |
| Si, Arcane, Rossi, Akekuri | +1.2 ± 0.5 | +1.1 ± 1.1 | −0.4 ± 0.9 |
| the same, precise | −0.1 ± 0.4 | −2.1 ± 0.9 | −1.1 ± 0.8 |
| the same, precise and stronger | +0.9 ± 0.9 | −0.5 ± 1.3 | −1.9 ± 1.1 |
| Si, Gilberta, Rossi, Akekuri | −1.2 ± 0.7 | +0.6 ± 0.9 | −1.0 ± 0.9 |
| the same, stronger | −1.1 ± 0.4 | −1.2 ± 0.9 | −2.2 ± 1.0 |
| the same, precise | −0.3 ± 0.5 | −1.7 ± 1.2 | +0.3 ± 1.3 |
| the same, precise and stronger | −3.3 ± 0.8 | −1.6 ± 1.1 | −1.1 ± 1.3 |
| Typhoeus, Arcane, Liino, Kay (fast) | −0.8 ± 0.3 | −1.8 ± 0.6 | −1.7 ± 0.8 |
| the same, casual | +0.2 ± 0.2 | −0.5 ± 0.2 | −0.5 ± 0.7 |
| the same, casual and stronger | 0.0 ± 0.1 | −0.4 ± 0.5 | −0.5 ± 0.4 |
| Typhoeus, Arcane, Liino, Perlica (fast) | −1.3 ± 0.4 | −3.4 ± 0.9 | −3.0 ± 0.8 |
| the same, casual | −1.4 ± 0.4 | −0.7 ± 0.6 | −2.2 ± 0.7 |
| the same, casual and stronger | −1.2 ± 0.5 | −2.1 ± 1.0 | −0.7 ± 0.7 |

No page's recommendation turns. Closest: beside Gilberta the stronger list for fast reactions now leads the plain one by
2.6% where it led by 5.8%, for half as much complexity again; and Perlica's stronger casual list leads her plain one by
1.7%, under the 2.8% its complexity asks. Both are worth a new search.

**Decisions:** four more buffs and entities carry the battle skill's tag (Bounda's, Last Rite's, two of Zhuang Fangyi's):
left as a known model error in [open problems](open-problems.md), since none is in an example team. The first version of
this entry took Typhoeus's battle skill for a way out of the air and the query for unusable; no log and nothing in the data
has her cast it there. The recorded rotation of typhoeus-gilberta lost 9%: its
floating combo after the fifth attack was such a one.

**Limits:** that a player dashes out of Rossi's skill is inferred, never seen.

## 2026-12-26: CLAUDE.md shortened: the diagnosis views on their own page

The owner said yes to shortening CLAUDE.md: 145 KB, read by every agent and again after each summary. Its paragraph
of views (26 KB) is now [docs/design/diagnosis-views.md](design/diagnosis-views.md), word for word (checked by the
script that moved it), a point per view. No rule was dropped or reworded; what the paragraph said about builds, pauses
and `verify-at` stays where it was. CLAUDE.md is at 120 KB.

- **Can they still be found?** 22 questions of past rounds, asked of `efsim zmdlogs which` (first five answers): 18
  before, 19 now that it reads the page too. Two of the other three get a probe written for that very question; the last
  is found in the page's own words, not in mine.
- tests/doc-links.test.ts holds CLAUDE.md under 125 KB, so that a round adding a paragraph sees it.
- Next in size: "Snapshots …" (39 KB, of which this was a part) and "Tests" (22 KB). Not touched: the owner was asked
  about the views only.

## 2026-12-26: Round 148: an enemy that moves costs everyone about alike, and nothing is built

**Goal:** a simulated enemy stands still and every hit lands. If the real one's walking cost melee operators 15% and ranged
ones 3%, our team comparisons would lean. Does it?

**Answer:** hardly ([moving-enemy.md](design/moving-enemy.md)). 97 development fights, each number outside a Stagger
against the same one inside, where the enemy can't move:

- Hits seldom miss: 1.9 ± 0.6% of a melee operator's damage, 1.2 ± 0.3% of a ranged one's, 0.3 ± 0.1% of a far one's.
- Time: the controlled operator pauses 8.5 ± 1.0% (melee), 6.9 ± 1.6% (ranged) and 3.5 ± 2.4% (far: Typhoeus alone) more
  of the time before its next attack. Dodges and hits taken are in it, so it is a ceiling.
- Played on ten teams (a throwaway): −0.6 to −5.3% of DPS for a casual player, Laevatain's teams the most. The gap of two
  teams moves by 6 points at most, only a tie turns, no slot gets another best operator. For fast reactions one pair ends
  7% apart after a tie, once its list is searched with the walks: "can't tell" there.

**Decisions:** no mechanism. Typhoeus walks least but three quarters of the damage is her basic attacks, so she loses as
much as Si. The notes of failed-dodge.md are corrected (below), its answer stands.

**An error of ours found on the way:** Rossi seemed to pause 22% of the time, twice the others. The lock `zmdlogs gates`
gives after her battle skill lies 5 s before the cast: its jump goes past the frame that frees her. Eight pauses had
it, round 137's table too; controlled-idle.ts now counts from her last landing, and she is like the others (14.5%). The
view itself is in the roadmap's small ones.

**Done:** scripts/probes/enemy/missed-hits.ts (the logs' tables) and walking.ts (the teams, with
docs/tried/2026-12-26-walking.diff).

**Limits:** the far class is one operator, and the players are good ones. How much of a pause is walking, no log says.

## 2026-12-26: Round 147: checks that say which way, which log and whose build

**Goal** (agent B): the points on the checking tools in the reports of
[round 138](friction-done/2026-12-26-round-138-an-answer-told-to-its-own-check.md),
[142](friction-done/2026-12-26-round-142-a-new-field-hides-what-moved.md) and
[143](friction-done/2026-12-26-round-143-moved-casts-with-no-direction.md), and points 2, 3 and 4 of
[the backlog](friction-done/2026-12-26-backlog-after-round-140.md). Under each stands how it was closed.

**Done.**

- **The old replay is no quiet input of the core's check.** A test lists every line of the driver's files that reads
  it, each with why.
- **A new entry of the core's border** is asked by `lint:changed` whether it matters in a fight, not first by premerge.
- **`lean.ts same` compares field by field.** What only one version tells is named, with the number of fights and of
  those where it isn't empty. On round 142's change it now says by itself what took a patched core: 26 random lists and
  36 made-up fights moved. One more of each differs because a field of the scheduled burst got another name.
- **`cli-ab --placement --summary`** says by skill kind how many casts start sooner or later and by how much, and prints
  the `zmdlogs landings` command that checks what a kit times from them. On round 143's change: Si's combo 113 sooner,
  9 frames in the median; the three battle skills beside it only followed.
- **`premerge --only`** counts the logs that differ from their snapshots apart, names what else failed, and passes where
  a kept measure of the commit has the same logs moved. The whole premerge judges as before.
- **examples/roster.json has `confirmed`**: which weapon and gear the owner named, on which day and in which doc.
  `efsim slot` says of every other build that it isn't confirmed.
- **A page's fill stops at SIGTERM**: it played in the process that listens for the signal.
- docs/review.md: each command a study names is run, and the study's numbers found in it, before it is handed in.

**Decisions.** `premerge --only` asks for the measure's verdict, never only "it is a snapshot test", so a change that
moves logs is measured before that run. A log is held against the measure by its name, a hold-out by their number
alone. In `same`, a new field with a value is counted, no difference: the parts only one version tells were that already.

**The docs say more of the owner's builds than the roster marks**; it marks only what this round's brief lists:

- Estella's gear and JET 9/9/5 are "the owner's" on her team's page and in the entries of 2026-11-14 and 2026-11-15.
- The Endministrator's gear is one "the owner reported" on 2026-12-20, its Push Knives a reading.
- The scenario of Si's team still calls Mimino's pieces, plain and not T1, "not confirmed".

**Left.** The owner's word on those three.
