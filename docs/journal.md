# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 478 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-25: Round 125: efsim slot, who fits this slot of the team

**Goal.** The plan of [the entry before](journal/2026-12-25-04-round-125-the-plan-efsim-slot-who-fits-this-slot-of-the-team.md)
built: one command for "who would be better here?".

**Done.** `efsim slot` (cli slot.ts; docs/design/rules.md "Who fits this slot"), with the owner's 30 operators
in examples/roster.json. The guided search, `SearchRuns`, the example checks and `rulesTable` are used as they were.
In guided.ts, whether a search's list is refused is now said in one place, and `keptList` gives the list to go on with.

**The proof**, on the two slots answered by hand, with every list known for them kept out of the command's sight: the
rows were 3.5% short of the best known at most (Pogranichnik beside Si), and beat it for Akekuri, Arcane, Wulfgard and
nobody in Ink Melt and for Arcane beside Si. Whole roster: 42 min on Ink Melt, 36 on the Si team for the casual player. The order at the top is the
hand-made one: Liino, Akekuri, then Perlica above Gilberta, whose hand-made list had been the weak one; Gilberta, then
Pogranichnik. No team page quotes these yet: round 124 may change a rule on ultimates that overlap.

**What the first full runs showed**, both mended before the second:
- A refused search went back to its input as written, without the guards the search itself had put in so that no press cuts
  an ultimate short. Liino's list beside Si came back failing the example checks.
- The second search often began with the first one's start in other words (a rule elsewhere, a condition that never
  matters). A start is now told by what it deals, seed by seed.

**What the review found**, mended in one pass, both tables made again from the kept lists (searched nothing anew):
- The search can sell DPS for plainness, and a row had only what was found: Arcane beside Si 62,591 for a list 48 points
  plainer. Each row now keeps what its searches began with too, with the guards the search gave it where it cut an
  ultimate short. Keeping the bare start wasn't enough: hers fails the example checks. Her row is 66,560 (−0.4% on
  Mimino, before −6.3%). Six other rows moved by −2.2 to +0.8%: 32 seeds choose between a row's lists, and two that are
  close can come out either way (Chen Qianyu beside Si went down, Da Pan up). Nobody at the top changed place.
- A folder gone on with under other code said nothing; each list now names the code that found it, and the report counts them.
- The ladder of a refused search began at its input without the guards.
- Five faults no test noticed (the choice's seeds, the example checks' player and second start, the table's player, who
  can't be played); each has a test now.

**Worth knowing.** On a finished list a guided search mostly keeps nothing (Si team, first pass: 25 of 28), so the row is
the list carried over; it is the pool and the second search that find more. And the search may sell DPS for plainness:
Arcane's list beside Si lost 5% for 48 points of complexity. The table shows both numbers, and the row plays the stronger.

**Not found by a test, older than this round:** in tests/lean-rulefight.test.ts "names no press after which nothing would
have read the buff, though it ends it" passes with its own rule broken; another test of the file notices.

**Not done:** both players in one run (one a run, as settled), a cheap first pass that drops candidates (Da Pan was 21st
of 28 after the first pass on Ink Melt and is 12th at the end).

## 2026-12-25: Round 124: a team's ultimates stop time one after the other

**Goal:** the review of the ultimate-event rule asked what a second ultimate
does while the first one's time stop runs. The engine let both run at once;
18 pairs in the development logs were placed so.

**What the logs say:** the second starts when the first's cinematic has
ended, mostly the length of its stop. Read by hand, all but two of the pairs
that can be judged have room for both in turn. 2ca3's Kay and Typhoeus (15.8 s) are 1.1 s short, in a
log with more stops nobody explains; e82d's three are 0.3 s short by the
stops and 0.06 s by the cinematics, the one log that tells the two apart.
Where one ultimate stands by its own hit and the other's place follows from
its own, the log is quiet there within 0.1 s in 8 of 13 pairs, against 14 of
100 by chance. The table, pair by pair:
[ultimate-in-stop](design/assumptions.md#ultimate-in-stop).

**Done**

- **Both engines:** an ultimate starts only once no ultimate's cinematic runs
  (`ultimate-in-stop`, `waits`; its length from the data, UltimateShowAction).
  Combos and the rest start inside one as before: 59 combos in the logs do. A
  replayed fight has its starts from the log and asks nothing.
- **The player:** who has noticed the ready ultimate presses it as that ends,
  and one that gets ready meanwhile is noticed as ever. The first
  version let him notice it anew: a median 1.9 s in the `logs` profile, where
  the logs show about 0.2, and 13–14% off the casual Si lists.
- **The placement** (logcasts.ts turnsBefore): a pair still over each other
  is put in turn where the log leaves the first its one place, chains from the
  last back. Seven of the 24 pairs on the list.
- **A late hit no longer makes a second ultimate:** 11 of Liino's 43 placed
  ultimates and two of Snowshine's were late hits of their last one, held by
  the stop of the teammate pressed after her. Such a landing joins the cast
  before it when a new one would start inside the kit's cooldown. Six more
  overlapping pairs go; one log moves.
- **The unaided run** makes a dive the log shows by its value at its own
  frame, and names the gate that holds an ultimate.

**What it moves:** the lists that chain ultimates lose, some a lot, because
their buffs overlapped for less time than the game gives (the numbers are in
the round's hand-back; the lists are being searched again). Four example
timelines stopped playing: three are the best of 96 60 s runs of their own
list now, si-laevatain-liino-gilberta is repaired.

**The unaided simulation** gets a little worse on the mean, −20.9 → −21.3%
over 97 fights since the round's first part. The largest losses are 4a64,
b6aa and dbae: the placement still leaves two ultimates over each other
there, so the second waits in the simulation where the placed log has it
earlier, and what follows is lost (4a64: 44 hits past the log's end). All
three fit in turn by hand; where each should stand is in
[open-problems](open-problems.md), "Ultimates still over each other".
2ca3 loses 3.6 points on the pair that doesn't fit.

**The example lists** (32 seeds, both starts, against the first part): Ink
Melt −5.5% ± 0.6, Si-Mimino-Rossi-Akekuri −4.7% ± 0.4, Typhoeus-Kay −3.6% ±
0.5, Estella −2.2% ± 0.4, Typhoeus-Perlica +0.1% ± 0.3. They were searched
when ultimates could overlap; new searches come next.

**The timeline search** (`efsim search`, not the rule lists) finds the better
order of two ultimates less reliably now; what it returns, the best of three
widths, still holds. Its strict bound stays on the old reading, the new case
has a bound of its own ([open-problems](open-problems.md), "The timeline
search").

**A finding that didn't hold:** three tight chains with Arcane seemed to fit
only by her cinematic. In one she plays her second ultimate, whose cinematic
is as long as its stop, and one fits both ways; e82d is the only one left.

**Dead end:** `overlaps` can't be scored beside `waits`: the placement had
been built to fit it.

## 2026-12-25: Round 125, the plan: efsim slot, who fits this slot of the team

**For whom.** The owner asks "who would be better here?" about a team; by hand each answer took most of a day. `efsim
slot <scenario> <rules> --slot Wulfgard [--with Liino,Akekuri] [--player casual|tight] [--out <dir>]` prints, per
player (both by default), who, DPS, against the incumbent ± its error, the places it could hold, complexity, the list's file.

**Parts.** Nothing is replaced; `guidedSearch`, `SearchRuns`, `compareGuided` and `teamCases` are used as they are.
- packages/cli/src/commands/slot.ts: options, usage, refusals.
- packages/cli/src/slot.ts: `inSlot` (the team), `carried` (the list), the run, the table.
- examples/roster.json: the owner's 30 operators, `{"Akekuri": {"whose": "owner", "build": {…}}, …}`, the build as in
  schemas/build.schema.json. `whose` is `owner`, `example` (a committed team's build) or `default` (`note` says of what: the
  `-p5.json` file, a 6★ at P0; five whose files have no T4 gear take a loadout from the development logs). The table marks a
  default. The incumbent's and the teammates' builds are the scenario's.

**The team.** The build put in place; start energy, control, combo priority and an enemy action's target go from the
incumbent to the newcomer. With nobody there they go, and control passes to the first who is left.

**The list** (`carried(list, from, to, battle)`). The incumbent's cues and presses become the newcomer's; what only the
incumbent has (a state, a stack, what a button shows) reads as never there and the condition is simplified. Added if
missing: the newcomer's ultimate when ready, and every combo of the team when lit. The battle skill four ways: as the
incumbent's, never, at 200 SP, once in 20 s. The best on 16 seeds and both starts is searched.

**The run**, the same for everyone, the incumbent and nobody too:
1. A guided search from the best start.
2. A second one from the best of the *others'* found lists, carried over.
3. Of the two lists the better one on seeds neither searched on (`compareGuided`, from 3001).
4. All of them on 64 seeds from 9001, which chose nothing, both starts, paired against the incumbent.

**The error** is the seeds' and the search's. Two searches for one operator end apart; the root mean square of that over
all rows is one search's error. Rows closer than twice the sum can't be told apart, and each says its places ("1–3").

**Measured with a prototype** (scratch, code of 635e9ae3, 64 seeds, DPS). It took step 2's start from two searches a row,
not one, so the command may do a little worse. "By hand" is the team page's, on other seeds and earlier code.

| Ink Melt, tight | step 1 | step 2 | by hand | Si team, casual | step 1 | step 2 | by hand |
|---|---|---|---|---|---|---|---|
| Liino | 71,349 | 76,979 | 73,436 | Gilberta | 77,537 | 77,489 | 76,322 |
| Perlica | 69,736 | 71,983 | 63,235 | Pogranichnik | 68,543 | 70,323 | 72,142 |
| Akekuri | 64,769 | 70,440 | 71,156 | Perlica | 68,336 | 68,336 | 69,054 |
| Gilberta | 67,257 | 62,337 | 67,053 | *Mimino* | 65,173 | 66,315 | 65,628 |
| *Wulfgard* | 60,055 | 63,591 | 62,829 | Arcane | 62,591 | 62,591 | 65,088 |
| Antal | 54,608 | 61,941 | 59,745 | nobody | 56,812 | 57,318 | |
| Arcane | 57,750 | 58,061 | 58,470 | | | | |
| nobody | 53,836 | 52,160 | 55,422 | | | | |

- One search's error is 5.0% on Ink Melt and 0.9% on the Si team (where some searches ended on the same list, so that is
  a lower bound). The hand tables' ± 0.6 was the seeds' alone.
- **No cheap first pass.** Before any search Liino was level with Wulfgard, and Gilberta behind Rossi: the starts would
  drop good ones. Nor does step 1 alone settle it: Antal gained 13% in step 2, Wulfgard 6%.
- **Time**: 12 to 95 s of one thread a search, 50 s on average (tight, Ink Melt) and 36 s (casual, Si team). So `--with`
  two names is about 12 minutes for both players, and the whole roster (28 rows, two searches each) about 50 minutes tight
  and 35 casual: an extrapolation, the 20 others weren't searched.

**Long runs.** One thread, no lock. Each found list is a file in `--out` at once; run again, only what is missing is
searched, and every DPS is played afresh. A folder of another question (`asked.json`: scenario, list, builds) is refused.
Progress and the time left go to stderr.

**The simplest version considered**: a name swap and one search each. Half the time, but it leaves the 5% above, and a
swapped name fails on a list that reads the incumbent's state or button. Left out: a ladder a row (the output names the
command for the chosen one), gear searches for the stand-ins, worker threads.

**Proof.** Tests: `carried` on made-up lists (states, `not`, `any`, sets, sequences, nobody, a missing combo), `inSlot`,
the roster (schema, four gear pieces, the owner's potentials, the six they lack), the error and places on made-up numbers, a
stopped run taken up again giving the same table. Against both hand-made answers: each list beside the committed hand-made
one on the same 64 seeds, behind by no more than twice the search's error; and the same order wherever the hand table's gap
is over twice the combined error. Then the whole roster once on Ink Melt, for the time.

**The prototype wouldn't pass that yet.** On the Si team Arcane ends 3.8% behind her hand-made list and Pogranichnik 2.5%,
more than twice 0.9%: there two searches agree with each other and both miss, so the error as defined is too small. On Ink
Melt Perlica is ahead of Akekuri, by hand 11% behind (hers by hand was one search). The reviewer's view is wanted: a floor
under the error from such misses, or a third start for everyone, half as much time again.

**Mimino is P5** (the owner), in the roster and since this plan in the 11 scenarios that had her at P0. The prototype's Si
rows and the hand-made ones were played with her at P0; P5 is worth 1.55% ± 0.52 to her casual list (66,051 → 67,075, 128
seeds) and 2.15% ± 0.19 to her precise one (78,570 → 80,257).

**The plan's review: go, in a simpler shape.** What changed, a line a finding; these replace what is said above.
- **One step done twice, all rows at the same point**, in place of steps 1 to 4. A pool: the given list, others handed in
  (`--lists`), those found so far, each in the four battle-skill ways. A guided search from the best start on 16 seeds
  that this row hasn't searched. What it finds joins the pool, and once more. Then the best list that passes the example
  checks, on fresh seeds, through `rulesTable`.
- **No start is searched twice.** A search that keeps nothing gives back its start: two of the Si team's rows had an
  "error" of 0 that way, and with `--with Liino,Akekuri` Akekuri would have got her first start again (64,769 for 70,440).
- **`carried` crosses a condition out and keeps the press.** Dropping the rule lost Rossi's ultimate from the Si list when
  Akekuri leaves (Gilberta there: 38,418 against 55,461 at the start), Rossi's battle skill when Si does, Arcane's
  ultimate when Kay does. A press that asks for what the button shows is kept too, without asking.
- **No error of the run's own.** Two searches that agree can both miss. One measured margin, 5%, a constant with its
  evidence: below it "can't tell". The output says that found lists fell up to 5% short of the best known.
- **A refused or unconfirmed list** gives way to its input, as `writeGuided` has it.
- **The proof** is each row's shortfall against the best list known for it on the same seeds, not the hand table's order
  (Perlica's hand-made list was the miss there); the committed variants stay out of the pool.
- Settled: one player a run (`--player`, as `rules`); rows and lists by DPS, complexity beside it, the search's price as
  ever; roster.json points at the file that has a build and writes one out only where none does, with a `note` for a
  default; a controlled incumbent's place is tried with each of the new team controlled; Laevatain's row says why it is
  odd. No third start and no battle skill after a combo: the review measured both, neither is worth it.
- `carried` and the search from a list are plain functions, for a table of what each operator is worth.

## 2026-12-25: Round 124: Liino's combo lights in Vocalist Stance only; the first causes again

Goal: the icon queue's refused presses in the unaided runs (Arclight,
Liino), and the Finishers' count.

- **A new sign of an icon that isn't there.** Two icons come up on one
  frame, one is pressed and the other stays: the one that stays should be
  the later in the order the fight's other such pairs show. Over the
  development logs 8 do and 27 don't. Ten of the 27 are Liino's, 8 of them
  in 4bfc and 9d9b; without her Cosmovoice windows those two have 2.
- **Decided: kit assumption liino-combo-cosmovoice is `vocalist-only`**
  (docs/in-game-tests.md test 129 says on what; the lead's decision). No
  verdict of the log check or the hold-outs moves. The 28 unaided fights
  with her −20.6 → −17.4%.
- **What it costs the teams with her** (32 seeds, both starts): the Kay
  team's list −1.56% ± 0.51 (92,414 → 90,976), the Perlica team's −1.41%
  ± 0.27 (80,469 → 79,330); their casual lists −0.3 to −1.0% (128 seeds).
  Every one of these lists has one rule for her combo, on its icon, so
  none is broken by it. Their pages' tables are of before.
- The Perlica team's 60 s example lost its one combo of hers in
  Cosmovoice: 5,412,799 → 5,371,793.
- **The Finishers on an enemy not Staggered yet: 22 → 14**, by the bosses'
  weakness values: late Staggers, no rule of their own.
- **Not explained:** the other 17, of them Tangtang's 6 and Perlica's 5.
  Perlica's come from both of Zhuang Fangyi's attacks that light her
  combo; the same attacks' windows are pressed elsewhere (36 of 45).
  Arclight's queue-held presses have no such sign of their own.
- **Dead end that led on:** the overlapping ultimates' stops, "held for
  both or for their union?": the logs say they don't overlap at all; the
  rule is the round's second part.

## 2026-12-25: Round 124: an ultimate logged after another operator's stop

Goal: f00d's unaided run was −30.9%; its first cause was Laevatain's
ultimate, placed 2 s late.

- **The rule** (packages/logs ultimateevent.ts `ultimateEventRead`): a
  hitless ultimate's cast event is its press or its stop's end. Where
  another's stop covers half of its own, it was always read as the press.
  Now, where that other stop has ended and a teammate's hit comes well
  inside the stop a start at the event would make, it is the stop's end.
- **Against round 41's dropped diff**
  (docs/tried/2026-12-04-ultimate-event-press-over-hit.diff): that one
  read events still inside the other stop the same way (dbae's Xaihi).
  They show the same evidence and are read wrongly still; the placement
  then moves Liino's stop to where her beats refute it, so they stay out.
- **Moved, 2 casts of the development logs:** f00d 60.78 s, plain 855 →
  870, unaided −30.9 → −7.3%, an ultimate 140 energy short no longer is,
  Twilight on its own clock now has the kit's 15 s inside. 04d4 139.87 s,
  plain 919 → 920, but landings of triggers, statuses and teammates' own
  that the log lacks 13 → 15, and Snowshine's hit at 140.06 s reads 603
  for 507, as Purrchena's projectile now lands 0.3 s early (at 358.52 s
  too). The hold-outs unchanged.
- **What it uncovered:** f00d's damage 0.1 → −0.5%, one burst of Si's.
  About 2 s of hold is missing before 65.6 s, near the 1.93 s during which
  the two ultimates' stops overlap (docs/open-problems.md "f00d's clocks").
- The review (another agent) found that a start clamped to the other
  stop's start let the new stop run past the event; fixed with a made-up
  case as a test. The older branch beside it (logged at the other stop's
  end) did the same and takes the same fix: one cast, 4d60's Zhuang Fangyi
  at 157.42 s, plain 989 → 991, damage +1.7 → +1.5%; no other development
  log and no hold-out moves.

## 2026-12-25: Round 124: the bosses' interrupted weaknesses, read from the data

Goal: the Stagger a logged bar loses when the team interrupts a boss's
weakness, for the bosses whose value wasn't loaded.

- **Two ways in the data.** The interruption creates a buff that deals
  the Stagger (its value assigned by the skill, or the buff's own), or the
  weakness has a DamageAction of its own. klbear has both: 20 by the
  buff, 30 by the action, which is why a bar showed 30 beside the table's
  20. No factor was needed.
- **Loaded** (stageRules.ts `loadWeaknessPoise`): klbear 20 and 30 (and
  40 and 80 of skill05_angry_02, on no bar so far), fdcentur, hvybow and
  kltdcap 20, jzmking 10 and 25, the bear of Hard 18 also 30, 50 and 100.
  Every drop the logs show is one interruption at one of these values
  (new probe: scripts/probes/stagger/interrupts.ts).
- **Files added to tables.json:** SkillData `eny_0120_klbear_*`,
  `eny_0125_fdcentur_*`, `eny_0114_jzmking_*`, `eny_0048_hvybow_*`,
  `eny_0124_kltdcap_*`; BuffData `buff_eny_0125_fdcentur_interrupt`,
  `buff_eny_0124_kltdcap_interrupt`. With them those bosses' typical
  attacks in a simulation come from their own skills.
- **Measured:** the log check and the hold-outs unchanged; the unaided
  runs −22.5 → −22.1%, 20 fights moved (beff −34.2 → −19.0%, 9090 −30.1
  → −24.1%; 4d60 worse, −20.0 → −24.6%).
- Rhodagn's interrupts get no rule in simulated fights (the lead's
  decision); the numbers are in docs/open-problems.md.

## 2026-12-24: Round 124: Stagger read from the skill tables and the bosses' own buffs

Goal: every kit hit's Stagger right, not only the two values the logged bar
had shown wrong.

- Two kit values were a buff file's default where its creator gives the
  skill's: Arcane's last combo laser dealt 10 for the table's 0
  (`poise_laser`), Kay's combo 0 for the table's 5 (the payload of a
  DelayTriggerAction is the skill's own actions, so it reads the skill's
  values though its buff is assigned none; only her three hits' `poise`
  moved, and no other kit has such an action). The log check moved no
  verdict; the unaided run −23.0 → −22.4%, Kay −21.8 → −16.9%.
- The class, checked over every kit (`scripts/probes/stagger/kit-stagger.ts`:
  the kits against the skill tables, and the replay against the logged
  bars): nothing else is off. A test now refuses a Stagger number written
  in a kit.
- Tower 19's boss lies Staggered for 16 s, not 8: its born buff has the
  same attribute as Tower 24's and Hard 11's, which were read one loader
  each. One loader reads them all now (`loadBornStaggerScales`).
- Together with the unaided run's three corrections (entry 19): the 97
  fights −23.9 → −22.5%, held combos 390 → 297; log check and hold-outs
  unchanged but one hit of 489c (its break comes 0.46 s late in the
  replay, so its Stagger now ends just past the three hits at 74.18 s).
- Of the example teams only Typhoeus-Arcane-Liino-Kay moves, by Kay's
  combo: +3.3% ± 0.6 over both starts. Arcane's laser belongs to her
  Intellect form, which no example plays.
- The game data folder is every worktree's: five bosses' files fetched for
  the next step reached every tree's `weaknessPoise` and attack skills at
  once (hvybow, jzmking, klbear; kltdcap's attacks), because six loaders list the folder.
  They read only what their own tables.json covers now
  (sources.ts `listedFiles`, tests/listed-files.test.ts).
- What the bar still loses beyond the kits is mostly the bosses'
  interrupted weaknesses, one constant per boss; five bosses have none
  loaded (docs/open-problems.md): the next step.
- Dead end: the leftovers by the hit they fall on (Arcane's combo end, Si's
  attack5, Mimino's, Pogranichnik's) looked like kit errors; by enemy and
  by team they were the weaknesses, Last Rite's P1 and Tower 22's rule.

## 2026-12-24: Round 124: the unaided run takes the player's icon order, the first press and the logged refills

Goal: count the first causes of the unaided gap again after the Stagger
rule, without the run's own errors among them.

- Three of them were the run's, not the engine's: tied icons went by team
  slot where the player has a priority setting; a combo placed inside a
  teammate's ultimate stop started its cooldown late; Rhodagn's refills
  that the log shows weren't made. 97 fights −23.9 → −23.0%, the log
  check unchanged (docs/open-problems.md "The unaided simulation of the
  logs", with the table of first causes).
- The mean is the measure, never one fight: 802e went −51.2 → −16.5% and
  b7b3 −0.9 → −19.8% by the same corrections.
- Rhodagn stays out of the simulations: his two parts and what a refill
  is worth to each example team are docs/engine-rules.md S10a.
- The replay's missing Arts Intensity in 4aa7 and a9d7 is an ultimate of
  Pogranichnik's that hit nothing and that the replay therefore never
  makes: a gap of the reconstruction, not a build.
- The Stagger bar as a check of the kits (the drop between two logged
  bars against the replay's Stagger there) found two values our kits have
  wrong: the next entry.

## 2026-12-24: Round 123: the rule search takes away as well as adds, by one price

**Goal.** Round 118's new lists had to be finished by hand: the guided search
stopped early, nothing made a list plainer, and the DPS left out the seconds
before the opener's end, so searches kept adding openers that wait for energy.
The owner wants lists a person can play, and not by brute force.

**Done** (docs/design/rules.md "What a point is worth, and the ladder"):

- *Complexity* counts what a button shows, whether the rule says it or not.
- *One price*: an edit is worth its gain in DPS and 0.2% for each point of
  complexity it saves, or less that for each it adds. Every keep goes by it:
  edits, pairs, guards, the confirmation before `--out`, the gear loop. A guard
  an input list can't do without isn't held against the search.
- *Edits that take away* in every round (`plainerEdits`: a rule, a condition, a
  press, the opener), and two ultimates together.
- *The ladder* at a search's end: up to four plainer lists, each told on fresh
  seeds.
- *One DPS*: the whole fight's, everywhere. The team pages' headline numbers
  are measured again (scripts/probes/planning/page-numbers.ts), on round 124's
  Stagger too.
- *Deleted*: the search's random edits, the count of an opener's damage.

**The first A/B**, 20 whole searches at round 124's code (bac1e955) against
this round's, the final lists on 96 fresh seeds from 40001 of both starts. The
limits were set before: mean DPS no worse than −0.5%, complexity at least 5
points lower, CPU at most twice, no list worse than −3% beyond 2 se.
**Failed**: three lists are worse than −3%, and the mean, −0.70 ± 0.69,
neither passes nor fails −0.5 clearly. "Price": 0.2% for each point the
list is plainer by.

| List, player | Before | Now | Difference | Price | Complexity: input, before, now | CPU s |
|---|---|---|---|---|---|---|
| Estella, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 18, 22 |
| Ink Melt, casual | 0 | −1.97 ± 0.67 | −1.97 ± 0.67 | 4.8 | 86, 86, 62 | 15, 32 |
| Si, Mimino weak, casual | 51.73 ± 0.62 | 63.65 ± 0.80 | +7.85 ± 0.57 | 9.4 | 72, 100, 53 | 92, 75 |
| Typhoeus, Perlica weak, casual | 22.46 ± 0.78 | 22.78 ± 0.78 | +0.26 ± 0.60 | 7.6 | 92, 103, 65 | 56, 117 |
| Ink Melt bare, casual | 110.63 ± 1.09 | 115.02 ± 1.13 | +2.08 ± 0.51 | 5.2 | 31, 67, 41 | 108, 40 |
| Si, Arcane, casual | −0.75 ± 0.33 | 0 | +0.76 ± 0.33 | 3.0 | 52, 65, 50 | 36, 32 |
| Si, Gilberta, casual | 0.17 ± 0.42 | 0 | −0.17 ± 0.42 | 3.0 | 49, 64, 49 | 38, 30 |
| Si, Mimino, the Endministrator, casual | 2.76 ± 0.55 | −0.19 ± 0.65 | −2.87 ± 0.63 | 6.4 | 64, 86, 54 | 84, 45 |
| Si, Perlica, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 30, 23 |
| Typhoeus, Kay, casual | 0.66 ± 0.34 | 0 | −0.66 ± 0.34 | 1.6 | 57, 65, 57 | 43, 28 |
| Si, Mimino, precise | 4.33 ± 0.23 | 4.27 ± 0.25 | −0.06 ± 0.19 | 1.0 | 57, 60, 55 | 31, 53 |
| Typhoeus, Kay, precise | 0.46 ± 0.26 | 0 | −0.46 ± 0.26 | 2.4 | 66, 78, 66 | 52, 17 |
| Typhoeus, Perlica, precise | 0 | 0 | 0 | 0 | 75, 75, 75 | 16, 18 |
| **Estella weak, precise** | 46.39 ± 0.31 | 36.90 ± 0.34 | **−6.48 ± 0.29** | 8.2 | 128, 137, 96 | 80, 111 |
| Typhoeus, Kay weak, precise | 7.80 ± 0.29 | 4.65 ± 0.31 | −2.93 ± 0.35 | 5.4 | 85, 106, 79 | 119, 64 |
| **Si, Mimino bare, precise** | 64.73 ± 0.63 | 54.76 ± 0.73 | **−6.05 ± 0.47** | 4.4 | 32, 113, 91 | 115, 90 |
| Typhoeus, Perlica bare, precise | 154.77 ± 1.15 | 159.62 ± 1.03 | +1.90 ± 0.23 | 4.0 | 39, 70, 50 | 67, 68 |
| Estella's precise list, precise | 4.73 ± 0.27 | 5.20 ± 0.22 | +0.45 ± 0.21 | 6.4 | 64, 102, 70 | 55, 34 |
| **Si, Pogranichnik, precise** | 3.96 ± 0.42 | 0 | **−3.81 ± 0.40** | 1.8 | 83, 92, 83 | 36, 32 |
| Typhoeus, Perlica, Arcane INT, precise | 3.75 ± 0.42 | 1.89 ± 0.35 | −1.79 ± 0.33 | 4.0 | 91, 107, 87 | 58, 91 |
| **Mean** | | | **−0.70 ± 0.69** | 3.9 | 66, 84, 64 | 1,148, 1,021 |

With the random edits still in: −1.31 ± 0.51. Without them 17 of 20 lists are
the same and three better, so they went.

**Why, as it looked** (Pogranichnik's; half wrong, below): a round has twice the edits since
those that take away are among them, 70 for 34, but still four places on the
32 seeds. On the 6 before, ± 2%, plainer edits took all four. The two edits the
search before joined for +3.9% were there with the same screened gain and were
not played on.

**The second A/B, set before it runs.** One change: eight places instead of
four (`extend`), a number, no mechanism. Judged once: the same limits, 20
searches from lists none of which is in the first table, the final lists on 96
seeds from 60001 (the search's own seeds are fixed; other lists make them
other fights).

- casual: Si, Mimino; Si, Pogranichnik; Typhoeus, Perlica; Si, Mimino, Arcane;
  Ink Melt weak; Estella bare; Typhoeus, Kay bare; and the lists before round 118
  (`6d7d4784`) of Si with Arcane, Perlica and Pogranichnik;
- precise: Si with Gilberta, Perlica and Arcane; Si, Mimino in the advised
  gear, today's and the one before round 118; Si, Mimino, Perlica; Si, Mimino,
  Arcane; Ink Melt weak; Estella bare; Typhoeus, Kay bare.

If it passes, eight it is. If not, no other number is tried on this question.

**The second A/B: failed too**, by four single lists. The mean, −0.22 ± 0.74,
is above the limit but not clearly; complexity 23 points lower and CPU × 1.19
pass. So the search keeps its four places.

| List, player | Before | Eight places | Difference | Price | Complexity: input, before, eight | CPU s |
|---|---|---|---|---|---|---|
| Si, Mimino, casual | 0 | 0 | 0 | 0 | 53, 53, 53 | 26, 21 |
| Si, Pogranichnik, casual | 0 | 0 | 0 | 0 | 53, 53, 53 | 23, 30 |
| Typhoeus, Perlica, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 28, 29 |
| Si, Mimino, Arcane, casual | 8.70 ± 0.77 | 8.70 ± 0.77 | 0 | 0 | 51, 53, 53 | 55, 66 |
| Ink Melt weak, casual | 4.51 ± 0.73 | 7.20 ± 0.70 | +2.58 ± 0.69 | 5.2 | 64, 69, 43 | 26, 47 |
| **Estella bare, casual** | 103.43 ± 0.80 | 92.58 ± 0.86 | **−5.34 ± 0.44** | 5.4 | 38, 103, 76 | 78, 53 |
| **Typhoeus, Kay bare, casual** | 34.19 ± 0.74 | 27.75 ± 0.82 | **−4.80 ± 0.49** | 7.2 | 44, 85, 49 | 137, 123 |
| Si, Arcane before 118, casual | 2.22 ± 0.66 | 0 | −2.18 ± 0.65 | 1.2 | 67, 73, 67 | 44, 27 |
| Si, Perlica before 118, casual | 0 | 0 | 0 | 0 | 48, 48, 48 | 27, 31 |
| Si, Pogranichnik before 118, casual | 2.94 ± 0.65 | 1.87 ± 0.71 | −1.04 ± 0.69 | 0.8 | 58, 61, 57 | 77, 41 |
| Si, Gilberta, precise | 2.68 ± 0.33 | 2.22 ± 0.35 | −0.45 ± 0.35 | 7.8 | 93, 111, 72 | 51, 50 |
| Si, Perlica, precise | 2.13 ± 0.42 | −0.54 ± 0.41 | −2.61 ± 0.37 | 6.6 | 74, 91, 58 | 58, 42 |
| **Si, Arcane, precise** | 3.89 ± 0.39 | −0.65 ± 0.39 | **−4.38 ± 0.34** | 14.0 | 83, 120, 50 | 56, 101 |
| Si, Mimino, advised gear, precise | 2.90 ± 0.30 | 3.96 ± 0.37 | +1.03 ± 0.31 | 6.2 | 93, 105, 74 | 53, 67 |
| the same before 118, precise | 1.24 ± 0.24 | 2.73 ± 0.34 | +1.47 ± 0.32 | 5.2 | 102, 105, 79 | 34, 113 |
| Si, Mimino, Perlica, precise | 12.68 ± 0.65 | 17.14 ± 0.60 | +3.95 ± 0.41 | 3.2 | 51, 69, 53 | 28, 48 |
| Si, Mimino, Arcane, precise | 17.12 ± 0.74 | 22.72 ± 0.57 | +4.78 ± 0.37 | 1.0 | 51, 62, 57 | 52, 99 |
| **Ink Melt weak, precise** | 16.14 ± 0.52 | 11.15 ± 0.58 | **−4.29 ± 0.43** | 10.0 | 64, 109, 59 | 53, 36 |
| Estella bare, precise | 133.02 ± 0.54 | 131.11 ± 0.53 | −0.82 ± 0.30 | 9.0 | 38, 107, 62 | 46, 64 |
| Typhoeus, Kay bare, precise | 44.31 ± 0.60 | 55.56 ± 0.52 | +7.80 ± 0.29 | 9.0 | 44, 93, 48 | 132, 199 |
| **Mean** | | | **−0.22 ± 0.74** | 4.6 | 61, 81, 58 | 1,083, 1,284 |

The four are all within what their points are priced at: the price lets a
list 20 points plainer lose 4%, which a limit of −3% forbids.
That conflict was in the limits from the start and nobody saw it.

**The explanation checked** on the first table's three worst with eight places
(against the search before, the first table's seeds): Estella weak −4.84 ± 0.30
(was −6.48), Mimino bare and Pogranichnik the same lists as with four. **For
those two it was wrong.** Of Pogranichnik's two edits one is now played on:
+1.55 ± 0.75%, at four points more not worth it clearly. The other, +2.48
± 0.65 on 32 seeds when the search before played it, still isn't: its +1.20
± 1.56 on 6 seeds, less 1.0 for its five points, is near nothing and the eighth
place is above it. The price is taken off a gain known to ± 1.5 to 2%,
and an edit that adds five points starts 1% behind. Mimino's wasn't looked into.
*The code review found the rest*: it is the places after all, but those four edits
are tried in pairs from, which eight on the 32 seeds never touched. Edits that take
away filled them, so the pair of additions wasn't formed.

**The two Si teams' casual lists searched again** on round 124's Stagger (the
committed search, four places): nothing clears the bar on either, so both stay,
with 77,777 (Gilberta) and 66,205 DPS (Mimino).

**After the review**, two changes:

- *Two pools*: the four best edits that ask more of a player, by their gain
  alone, beside the four best others, by worth; both for the pairs and for the 32
  seeds. The price of an addition is charged by the judge only.
- *One yardstick*: where the input list fails the example checks, the search
  first guards it. The final list's gain was taken against the list as given, its
  points against the guarded one, so a search that dropped the guard later was
  paid 4% for points the input never had. Both are against the guarded one now.

**The limits were changed after the two tables, and why.** Both tables above stay
failed under the limits they were run for. But no list worse than −3% in raw DPS
can't be asked of a search that sells DPS for points at 0.2%: five of the seven that
broke it were level once priced. The third A/B's, set before it runs, against
the search before this round on the same game rules (main at 4ea1092e):

- mean worth (the gain and 0.2% a point saved) above zero by more than twice its
  standard error;
- mean DPS at least −1.5%;
- at most 1 list of 24 worse by over 3% beyond its price, clear of twice its
  standard error;
- CPU at most twice.

24 lists, none in either table, on 96 seeds from 80001. The examples' lists of
today are all in the tables, so these are earlier ones (`@` the commit) and bare ones:

- casual: Estella @3b474d58; Ink Melt @de90b8d8; Si, Mimino casual @02e4f728; Typhoeus,
  Kay casual @30f1265d; Si, Gilberta @02e4f728; Si, Arcane @5ced1c1e; Si, Perlica
  @32a2b737; bare: Typhoeus, Perlica casual; Si, Pogranichnik; Si, Mimino, the
  Endministrator; Si, Mimino, Arcane; Typhoeus, Arcane INT;
- precise: Estella @28514f9c; Ink Melt @9f307dd4; Si, Mimino @98f96193; Typhoeus,
  Kay @98f96193; Typhoeus, Perlica @98f96193; Si with Gilberta @32a2b737, Perlica
  @5ced1c1e and Pogranichnik @5ced1c1e, precise; Si, Mimino, the Endministrator
  @d5b156b6; Typhoeus, Arcane INT @c5a4d092; bare: Si, Arcane precise; Si, Mimino, Perlica.

If it fails, no further remedy is tried.

**The third A/B passed.** All four limits, one of them with nothing to spare:

- worth +4.45 ± 1.24 (without the one list at +25, 3.55 ± 0.89);
- mean DPS −0.85 ± 0.76, above −1.5, but not clearly (casual −0.2 ± 0.9, precise
  −1.5 ± 1.3); six lists lose over 3% in raw DPS, −7.2 the most;
- one list worse by over 3% beyond its price, clearly: Typhoeus, Arcane INT, precise;
- CPU × 1.23.

| List, player | Before | Now | Difference | Price | Worth | Complexity: input, before, now | CPU s |
|---|---|---|---|---|---|---|---|
| Estella, casual | 0 | 0 | 0 | 0.0 | 0.0 | 67, 67, 67 | 18, 23 |
| Si, Mimino, the Endministrator bare, casual | 41.26 ± 0.81 | 44.49 ± 0.76 | +2.29 ± 0.58 | 2.2 | 4.5 | 41, 60, 49 | 56, 71 |
| Si, Perlica, casual | 2.33 ± 0.63 | 3.64 ± 0.74 | +1.28 ± 0.64 | 5.0 | 6.3 | 54, 72, 47 | 57, 52 |
| Typhoeus, Kay, casual | 0 | 0 | 0 | 0.0 | 0.0 | 80, 80, 80 | 25, 28 |
| Ink Melt, casual | 1.56 ± 0.52 | −0.15 ± 0.66 | −1.69 ± 0.68 | 8.4 | 6.7 | 93, 103, 61 | 25, 39 |
| Si, Gilberta, casual | 1.68 ± 0.73 | 8.36 ± 0.84 | +6.57 ± 0.68 | 4.0 | 10.6 | 59, 65, 45 | 36, 87 |
| Si, Mimino, Arcane bare, casual | 59.71 ± 1.02 | 57.33 ± 1.06 | −1.49 ± 0.59 | 5.2 | 3.7 | 44, 74, 48 | 86, 68 |
| Typhoeus, Perlica bare, casual | 121.30 ± 0.84 | 110.09 ± 0.90 | −5.06 ± 0.52 | 4.4 | −0.7 | 38, 80, 58 | 100, 126 |
| Si, Arcane, casual | 3.47 ± 0.58 | 2.50 ± 0.59 | −0.93 ± 0.61 | 4.4 | 3.5 | 70, 79, 57 | 35, 63 |
| Si, Mimino, casual | 2.32 ± 0.61 | −1.44 ± 0.58 | −3.68 ± 0.62 | 4.0 | 0.3 | 56, 69, 49 | 39, 53 |
| Si, Pogranichnik bare, casual | 54.70 ± 0.98 | 53.87 ± 0.98 | −0.54 ± 0.64 | 1.6 | 1.1 | 32, 90, 82 | 111, 95 |
| Typhoeus, Arcane INT bare, casual | 18.77 ± 0.62 | 19.53 ± 0.59 | +0.64 ± 0.45 | 12.4 | 13.0 | 41, 128, 66 | 92, 155 |
| Estella, precise | 5.15 ± 0.44 | 4.32 ± 0.38 | −0.78 ± 0.31 | 5.4 | 4.6 | 84, 93, 66 | 31, 46 |
| Si, Perlica, precise | 3.21 ± 0.36 | 3.25 ± 0.36 | +0.04 ± 0.32 | 2.6 | 2.6 | 62, 76, 63 | 51, 83 |
| **Typhoeus, Arcane INT, precise** | 20.51 ± 0.42 | 12.44 ± 0.40 | **−6.70 ± 0.41** | 2.4 | −4.3 | 86, 128, 116 | 69, 46 |
| Typhoeus, Kay, precise | 3.00 ± 0.30 | 1.95 ± 0.30 | −1.01 ± 0.24 | 1.4 | 0.4 | 68, 75, 68 | 46, 58 |
| Ink Melt, precise | 19.02 ± 0.53 | 10.42 ± 0.55 | −7.23 ± 0.44 | 4.8 | −2.4 | 67, 83, 59 | 29, 37 |
| Si, Arcane bare, precise | 54.01 ± 0.79 | 50.78 ± 0.82 | −2.10 ± 0.45 | 27.2 | 25.1 | 44, 189, 53 | 145, 153 |
| Si, Pogranichnik, precise | 6.15 ± 0.45 | 1.48 ± 0.39 | −4.40 ± 0.36 | 4.4 | −0.0 | 74, 86, 64 | 65, 46 |
| Typhoeus, Perlica, precise | −0.14 ± 0.36 | 7.72 ± 0.26 | +7.87 ± 0.35 | −0.2 | 7.7 | 71, 77, 78 | 32, 54 |
| Si, Gilberta, precise | 3.25 ± 0.42 | 2.05 ± 0.40 | −1.17 ± 0.39 | 8.2 | 7.0 | 80, 101, 60 | 60, 82 |
| Si, Mimino, precise | 1.66 ± 0.45 | 1.95 ± 0.49 | +0.29 ± 0.49 | 7.8 | 8.1 | 80, 107, 68 | 26, 56 |
| Si, Mimino, the Endministrator, precise | 13.37 ± 0.61 | 17.48 ± 0.66 | +3.63 ± 0.45 | 3.6 | 7.2 | 69, 91, 73 | 37, 81 |
| Si, Mimino, Perlica bare, precise | 98.33 ± 0.76 | 86.08 ± 0.67 | −6.17 ± 0.34 | 8.0 | 1.8 | 44, 102, 62 | 95, 83 |
| **Mean** | | | **−0.85 ± 0.76** | 5.3 | **4.45 ± 1.24** | 63, 91, 64 | 1,365, 1,683 |

Pogranichnik's precise list, the reviewer's case, on the first table's seeds: +4.41
± 0.41 now, +3.96 ± 0.42 before, nothing with either earlier version.

**The owner's answer on the price** (2026-12-25, about the Gilberta team's
versions): "Probably the simpler version, but the more complex and higher damage
versions are worth having in the file as alternatives to ponder about." So the
search keeps 0.2% a point, or it would lose the stronger ones, and the ladder names the
version to play at 0.4% and reads from the plainest up. What came of it:

- *96 seeds weren't enough for what a person decides on.* The version chosen was told as
  2.0% weaker for 5 points, 0.75 ± 0.42% of it for not watching for Akekuri's
  ultimate. On 384 seeds that is worth nothing (0.02 ± 0.24%) and the 200 SP is
  all of it. The ladder now plays 384 (about 40 s more a search, which the A/B's CPU
  doesn't have) and writes "not measurable" where it is.
- *The ladder checked the wrong player.* Its example checks played the 0.3 s player
  whatever `--player` said. A casual one ends Akekuri's ultimate early by her combo
  where that condition is gone, so it stays in every list. The search itself checked
  its own player all along (the confirmation's runs), so the A/B stands.
- *It had stopped at the first rung over 3%*, as the review asked, and with Mimino
  that was before any. It passes over such a rung again; the seeds it is told on choose
  only that.
- The casual lists beside Gilberta and Mimino are now those without the 200 SP
  (76,322 and 65,628 DPS on 512 seeds), the lists with it are beside them as
  `-stronger` (+1.9 ± 0.3% and +0.9 ± 0.3%).
  [The team's page](teams/si-mimino-rossi-akekuri.md#one-thing-more-the-200-sp) has both.

**The two Typhoeus casual lists searched again** on round 124's second step (Kay's
combo with its Stagger): nothing kept on either; the Kay team's list before round 118
ended 4% lower. Both are now in two versions too, the plain one to play (Kay
73,051, Perlica 64,021 DPS on 512 seeds) and today's as `-stronger`: +0.3 ± 0.2% and
+1.4 ± 0.2% for a casual player, +3.0% and +2.6% for one who reacts in 0.3 s. With
Kay the ladder would also drop Arcane's combo by itself, two points for 0.7%: pressing
every combo that lights up is the easier habit, which the count of points doesn't
see, so it stays.

**Open.** 0.4% is one "probably". At it the ladder would name the version *with* the
200 SP beside Gilberta (1.9% for 2 points), which the owner chose against, on the
numbers of 96 seeds.

## 2026-12-24: Round 124: a Lift and a Knock Down deal Stagger of their own

**Goal.** The logs' presses played as a simulation come out about 25%
below the logs. Which gates refuse presses real players made, and is one
of them wrong? (docs/open-problems.md "The unaided simulation of the
logs")

**How it was found.** `unaidedRun`'s new option `waive` makes a refused
press at its logged frame all the same, so each refusal left is a first
cause and the hits' errors are no longer about late presses
(`scripts/probes/unaided/first-causes.ts`; `modifier-census.ts
--on-time`). With every press on time 52 kit fights were still −9.5%
(from −24.4%), and the largest thing those hits lacked was the Staggered
×1.3: the bar broke late or never. Between two lines of a log it falls by
more than its hits exactly where a Lift or a Knock Down lands.

**The rule.** One that lands takes the `poise` of its buff's second damage
unit (10) × (1 + its applier's AI ÷ 200) × their Stagger efficiency × what
the enemy takes, beside the hit's own. A refused one takes none; Crush,
Breach, Shatter and the reactions have no such unit and take none on the
bar either. In both engines, the value read from the data
(docs/combat-mechanics.md §5; engine-rules P6, S3, S4).

**Why it had been settled the other way** (2026-11-11): that check read
the Stagger each log line *lists*, and a Lift's line repeats the applying
hit's. The *bar* on the same lines falls by both. Its one "exception",
4e5e 12.219 s, is two operators' Lifts, 10.00 and 17.92, to 0.0005.

**The evidence**, scripts/probes/stagger/status-stagger.ts, 73 one-target
fights:
- 205 of 236 Lifts and Knock Downs leave nothing once the hit's and the
  rule's are taken off, at AI 0 to 107.6. Without a Shatter Lift 159 of
  175, Knock Down 16 of 27; with one 27 of 31; forced ones 86 of 91.
- 24 of the 31 others have a cause that needs no other rule (most of them
  the review's finding): 8 are Tower 22's "5 additional Stagger" per Skill
  DMG (2523, 9238; not modelled; Lifeng's three 15s are his battle skill's
  three hits); 9 miss by 0.4 to 0.8 because the replay's Arts Intensity is
  off by 8, 14 or 16 (4aa7, a9d7, 99fb, c4f3; Fervent Morale's layers in
  4aa7); 4 are Ember's guard (`extrapoise` 10 × her efficiency; inferred,
  no log says she was hit); 2 are interrupted weaknesses (4a64 59.71, de6a
  91.52 s); 1 is a Lift the replay has elsewhere (0c14 66.27 s).
- 7 are open: 04d4 102.99, 131.17, 515.46 s, 0c14 58.09, a9d7 154.03, ad7f
  38.17, de6a 36.13 s (docs/open-problems.md).
- Refused ones: 26 of 31 leave nothing, the other five 5 or 15.
- No log has one on an enemy with a Stagger resistance, so the enemy's
  attribute 24 there is the hits' own rule, not measured.
- The order (the buff's file and the logs): the status's damage, its
  Stagger, what it sets off (a27b 18.45 s: the Lift's 13.61 is off the
  bar before the Swordmancer hit's 12), the hit's damage, the hit's
  Stagger. 10 of the 11 Lifts seen to break a bar raise the hit behind
  them × 1.3 and not themselves; 0c14 80.48 s has both.

**What moved.**
- The log check hardly: its replay follows the log's bar. Development
  plain 84.8%, hold-outs 74.7 → 74.8%, |damage error| 1.2% and 2.5%
  unchanged; the several-targets fights 3.8 → 3.4% (f574 −3.0 → −0.5%).
  Lifeng's bias −1.70 → −0.20%, Chen Qianyu's −0.75 → +0.17%.
- The unaided mean over 97 fights −24.7 → −23.9%: the 35 with a Lift or a
  Knock Down −26.5 → −24.3%, the 62 without unchanged. In those 35 the
  Staggered time a fight 12.2 → 16.3 s against the check's 21.0, off by
  10.2 → 6.0 s, the damage inside 17.0 → 27.9% against 43.1%, and 2
  fights instead of 5 never break a bar the log broke.
- Two got worse. 4e5e (−16.5 → −29.3%): its bar now breaks at 29.5 s, as
  the log's does, which had looked like Rhodagn refilling it (21.12 left,
  a Lift's 10 and the Swordmancer hit's 12). But from 70% HP until his
  phase change any damage ends his Stagger at once (in-game test 100, his
  data), which the engine hasn't: the simulation's lasts 11.7 s with few
  hits in it. 00ae (−31.6 →
  −40.6%): its bar, ahead of the log's before too, breaks at 47.2 instead
  of 53.5 s, the log's at 56.0; its Lifts themselves are exact.
- Example teams (32 seeds, both starts): the Estella team −1.2% ± 0.5, the
  Si, Mimino, Rossi, Akekuri team −0.6% ± 0.5, the others the same. Their
  lists were searched with a bar that broke later: search them again.
  Two of the Estella team's timelines were repaired: four steps later, one
  last attack dropped (`repair` had put a dive there, which the core plays
  without its jump: tests/rules-cli.test.ts found the two engines apart).

**The review** (a fresh agent's; the rule and both engines held). The bar a
Lift starts from was the last listed line's, not the lowest of the group
before (4aa7 16.21 s leaves 248.6, 248.6, 253.6): fixed. The interrupts
the unaided run reads from a log's bar (`loggedInterrupts`) now count each
landing's Stagger once, at the nearest logged moment, and there only what
its lines don't account for (`landedStaggerByMoment`): the first form left
out a listed hit's too. So 7e19 has no interrupted charge: 6.32 and 25.81 s
are Ember's guard beside a Knock Down, and Rhodagn's rate falls from one in
84 to one in 126 s, a lower bound no rhythm is set by.

**What the slow suite found** (the made-up fights, 3 of 400): where a Lift
breaks the bar, the hit behind it had the ×1.3 in both engines, but a kit
effect for a Staggered enemy (`enemyStaggered`) only in the core. The old
engine now reads both as the damage is computed.

**Left.** What takes the 5s and 15s (Arcane's battle skill 26 of 103 times
+5, Si's fifth attack 18 of 104, Last Rite's fourth 4 of 9); 5082's and
ad7f's bars still never break.
