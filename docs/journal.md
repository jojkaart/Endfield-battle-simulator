# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 485 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-25: Fast lists again after round 129: Liino's, and a plain one beside Gilberta

**Goal:** the two fast lists that round 129's rules had weakened: Liino's in Ink
Melt (−4.1% at 0.3 s) and Gilberta's (nothing at 0.3 s, −4% at 0.45 s).

**Liino in Ink Melt** (0327fa2d): two walks (`neighbour-walk.ts --reactions
0.2,0.3,0.4,0.5`), from the old fast list and from the casual one. The first
one's list is taken: on 96 seeds from 700001, both starts, against the old one
+6.1% at 0.2 s, +5.8% at 0.3, +1.8% at 0.4 and +1.5% at 0.5, complexity 59 → 61.
The other's is stronger from full energy and weaker from none, −2.8% at 0.3 s
over both. For a casual player it deals 2.1% ± 0.7 more than the casual list, at
complexity 66 against 56: under the price of a version to play (0.4% a point),
so not kept.

**Beside Gilberta:** three walks. From the fast list itself: none of 1,370
neighbours kept. From the casual list: 2.3% behind the fast one over the four
reactions. From `-stronger`: 3.6% behind, but **nine rules at complexity 40**
against 64. By the price of a version to play that one wins at every reaction
tried, so it is `-precise` now and the list before it `-precise-stronger`, as the
other lists are named. By hand on it (`efsim rules --forms`): Akekuri's combo
not while her ultimate lasts (complexity 43; without it one check in six failed
at 0.3 s); saving SP for Rossi's battle skill costs 14%. It is worse than the
casual list for a casual player (−4.7%) and as in the logs (−4.8%). With Mimino
in Gilberta's place the same rules deal 34% less than her own list, so they
aren't a rule for the slot.

**The fast list's Combustion condition went** (rule 3; `--guided --rounds 0`
named it): the same DPS at 0.2 to 0.6 s, complexity 64 → 61. The ladder's next
rung, the finish over Rossi's combo, is even at 0.3 s but costs 1.0 to 1.2% at 0.4
and 0.5 s: kept.

**The combo rules weren't an order** (the owner, the same day: "you can't choose the
combo order"). The engine and the core play it so (`combo-queue`: a combo cue holds
only for the oldest icon), and another order of the three combo rules plays the same
fights to the digit; but the page wrote them as rules 1, 2, 3 and 9. Asked again with
that in mind (96 seeds from 31001): all four combos first and without the guard is even
at 0.3 s (−0.2% ± 0.2), +0.5% ± 0.2 at 0.45 s and +0.7% ± 0.3 at 0.6 s, likely because a combo
that waits holds up the queue. So the list is six habits, complexity 40; the pages now
say what a combo line's place means. The check that no press cuts its operator's own
ultimate passes at 0.3 s and fails for a casual player, for whom the list isn't.

**All four ultimates in one window?** (the owner's idea, the same day.) By hand on the
six habits and on the casual list, the other rules left as they are, nothing searched
again; 32 seeds from 31001, both starts. Waiting for all four, the best of six orders:
−10.3% ± 0.6 at 0.3 s (Gilberta, Si, Akekuri, Rossi), −3.5% ± 1.3 casual (Si, Gilberta,
Akekuri, Rossi). Each ultimate of Rossi's then deals about 17% more, but there are 7 in
300 s instead of 10 (hers is ready every 30 s, Si's every 46 s, Akekuri's every 43 s), and
her battle skills deal 23% less; why those do wasn't followed up. Si's, Gilberta's and
Rossi's together only when all three happen to be ready (48 seeds): even at 0.3 s, −1.5%
± 0.7 casual. Not tried: more Ultimate Gain Efficiency on Si and Akekuri, so that the four
come ready together.

**Learned:** a ladder judged at 0.3 s alone passes over what a condition is for at
other reactions; and a walk from the plainest list there is found what none from
the strong ones did.

**Next:** `complexity` counts each "press it when lit" as a rule of its own, though
they are one key and one habit: a list with all four pays for it in every search.

## 2026-12-25: Round 132: what a change breaks, asked for early and found in one run

Goal: seven friction points of rounds 124, 128 and 129 with one theme: what a change breaks shows only in premerge, one
failure at a time, 15 to 30 minutes each.

**Two causes underneath.** What was at risk was only named, in lines of up to 319 test files in the middle of
lint:changed's output, and smoke, the tests that play whole fights, was asked for after a timing rule but not after a
kit or the lean core. And tests of the tools pinned what one fight of today's kits happens to deal, so a right change
turned them red. Of these the ladder's test (tests/rule-searches.test.ts, "has no rung on which its own player cuts an
ultimate short") still depends on today's kits: another change can take its cut away, and it then says so and asks for
another list.

**What was done**

- smoke runs the slot, rule-list and repair tests too, each part to its end whatever failed before (50 → 53 files,
  179 s here at a load of 5).
- lint:changed ends with what is still to run. For a change that moves fights (a timing rule, a kit, the lean core) these are
  always two commands in order: smoke, then `premerge --only test,logs` before the last measure, every failure in one
  run, its passes premerge's. For any other change, the files it reaches without a pass: a few by name, more by that run.
  smoke names the same command, in place of two without the lock.
- The made-up kits' fights about who acts when (600) run at lint:changed for a changed timing rule, compiler or core
  (tests/lean-made-up-fights.test.ts). The file fails at 21c6cb75, the commit round 129 had to undo, and passes at 62a59c1f.
  A quarter of their skills have a channel now, round 129's case: 1,000 fights, one different, as meant.
- repair's test compares with the total of the same code; the ladder's test says when its fight no longer shows the cut.
- ESLint refuses `vi.mock`, whose module stays mocked for the worker's later files; the guard refuses a job started with `&`.
- What a taken jump's frame says stands at the field in both engines, no more: only a teammate's pause reads it as "how
  long ago", so two fields weren't clearer.

**Against the past** (the premerges kept since 2026-12-24, eight red suite runs, 63 min, 12 failing files): smoke as it is
now has 5 of them (search-beams, repair, rule-searches, slot, the synchronized loop) and the `vi.mock` rule prevents one
(rule-searches again). Four of the eight runs would have been green, 30 min. The other 6 (account, policy-combo-cue,
unaided, a pending log, the core's mutations and its random lists) only the early run of both suites finds, all at once.
**Added to an ordinary lint:changed:** nothing; for a changed timing rule, compiler or core about 20 s (32 at a load of 6.5).
Both runs still have to be started by whoever makes the change.

**The code review** found that the last line said nothing of the early run for a kit alone, where nothing names a test,
though six of the twelve files are found by it only; that smoke named other commands for it; that repair's second test took any total;
that no made-up kit had a channel though a doc said so; and `&` in arithmetic and a `case` refused. All fixed. Four faults
put in (a channel's frame in a stop, no channels in the core, the two others) are each noticed.

**Declined**

- A record of the kits each test plays (round 129 point 1a's own suggestion): a hook in both engines, and by name one
  kit already leads to 104 files. The tests that play whole fights are the group that matters.
- A helper that takes the first of several fights that shows a condition (1b): it fits one of the three tests; the other
  two needed another list and another kit.
- One function for the frame a skill is on (point 2b): it moves both engines, and belongs with known model error 9.
- `measure --clean` (point 4): measuring an uncommitted tree is its normal use, and premerge refuses one in seconds. One
  sentence for CLAUDE.md instead: read a commit's answer before the next call.
- New double counts in measure, and its test files by what got worse (round 128 point 1): one episode; the early run has both.
- A script for two test files in a given order, and the files that ran before a failing one (round 128 point 4b, 4c): with `vi.mock`
  refused, no known way is left for one file to reach another but the switches tests/setup-shared-data.ts names.
- premerge running the likely files first and stopping at a red: in the same history about 23 min won and 8 lost, and
  one failure at a time again.

Round 124's points 2 and 5 were done in round 127; the first is carried on here.

**Dead end:** the made-up fights say nothing of round 124's red (they pass at bac1e955): its fault was in the random
lists' cues, which stay in the logs suite (92 s).

**After the merge: the round's own report, points 1 to 3**

- **A commit of docs alone** ran 88 of 448 test files again (2,018 s of file time, tests/slow/lean-mutations.test.ts 733 of
  them), so the early run of both suites was half lost by the journal entry that follows it. Two modules named docs/ for
  nearly every test. A doc named from a module's own place ("../../docs/x.md") is now that one file in the key, as one
  named from the top is, and scripts/edit.ts takes `damagedText` from scripts/damaged-text.ts, which names no doc. Now: 49
  files, 277 s, none of the lean core's.
- **Against a pass kept that should have run again:** three tests on this checkout's own files (tests/test-inputs.test.ts "a
  doc of this checkout, changed": a changed assumptions.md, a file in a scanned folder, a journal entry). And once by hand:
  the 34 tests of the default suite that lost the folder, run in a copy where docs/ held only the two files their keys
  still name. 33 passed; the last failed for the new words of point 3, in its own expectation. The slow five weren't
  run so; they reach docs/ by the same imports.
- **Dead end that showed an old hole:** the same rule for every folder would have taken a scenario for one file, and a
  scenario names its builds' files. Six tests that name a scenario from the top were already so: a changed build left
  them their pass (tests/enemy-attacks.test.ts and catcher-p5.json). An example is now always its folder.
- premerge's step record names the files that failed (`StepRun.failed`), and `friction.ts summary` prints them.
- The made-up fights' last line counts the presses with a jump, a channel and a stop; their test asks that none is 0.

## 2026-12-25: Round 130: the team pages' numbers by script

**Goal** (docs/friction/2026-12-25-round-126-lists-and-pages.md points 1, 2, 4, 7, 8): a changed rule, kit or build costs
machine time for docs/teams/, not a day of hand work, and a page that is out of date says so.

**What there is now.**
- `node scripts/team-pages.ts [<page>…]` plays the cases a page asks for and writes its numbers; `--check` plays nothing
  and says per page what has changed: lists, builds, player, kits, core, 60 s timelines. Premerge prints the check without
  failing on it: a round that changes the engine can't always play the pages. docs/design/rules.md "The team pages' numbers".
- `docs/teams/<page>.forms`: the page's cases, in the notation of `efsim rules --forms` (packages/cli/src/forms.ts,
  docs/design/rules.md "Many lists in one file").
- `neighbour-walk.ts --bare`, and tests/example-list-readers.test.ts: a test that reads an example's rule list has a line
  saying why any list will do. Its first count: 23 files.
- scripts/probes/planning/page-numbers.ts is gone.

**The marker** is an HTML comment right behind the number: `74,527<!--casual logs-->`. GitHub shows nothing of it, in a
table and inside bold too. Behind and not in front, because a line that begins with a comment begins an HTML block.
Weighed: a comment on both sides (twice the noise for nothing, the number's shape finds it); a template beside the page
(two texts, and an edit made on GitHub goes into the one that is overwritten); a side file that finds numbers by the words
around them (breaks when the words change); whole generated tables as in the README (these numbers stand in sentences and
in tables with hand-made columns). The simplest version, round 126's fill script with its templates and list of jobs,
keeps two copies of each page and says nothing when one is stale.

**The proof.** With the code of f60ee752 the script wrote 599 numbers into the five pages. 593 are round 126's to the
digit; the other six differ by one in the last place (three of them a ±), because round 126 rounded printed text a second
time (Kay's page: SP 14.35 as printed became 14.3, 14.4 now; −3.65% became −3.6%, −3.7% now). Rendered with cmark-gfm, GitHub's
own renderer, each page is the same HTML with and without its comments.
After that proof the contribution tables changed: the pages said "both starts", `rules --contribution` counts the full one
alone, and the script now plays both. One share moved by more than a point: casually, Liino's credited share beside Kay
21.3 to 20.2%. No SP number moved by more than 0.1.

**Out of the pages.** A number of an engine older than round 124 can't be made again, so what was measured against one
is out: the column "before the rule" of all five tables of the new lists against the old, which now compare both on
today's rules, and the sentences that gave a gain over it (Estella, Ink Melt and Kay "In short", beside Mimino and beside
Gilberta, Perlica's "lost least by the rule"). What is said above of the rule's cost stands in round 124's and 126's
entries.

**What the script doesn't write**, because it isn't a list played on a team, or was made for one question and stays as old
as it says: the gear sections and gear tables (`efsim gear`, gear-loop, the logs' roster), the sweep of 26 operators and "Everyone else
in the slot" (`efsim slot`'s forerunners), "In which order" to farm, "Why it is so far ahead" (64 seeds before round 128),
payoffs, chains and kit checks of November, the controlled lists of round 118, Mimino's potentials, and ranges and
round figures in sentences.

**The pages on round 129's rules** (its merge defd59c8, and 0327fa2d's new fast list for Liino in Ink Melt), the first
real use: the script printed 47 numbers whose words might no longer fit, and some fifteen sentences and three tables' row orders
were put right by hand. No team, slot or list changed places, but:
- *Ink Melt:* Liino's lead for a fast player +17.7 → +19.7% with her new list (80,344 → 81,809), Akekuri's +10.3 → +9.4%.
  Pressing Wulfgard's ultimate at once now costs a casual player 1.2% ± 0.4, before nothing measurable.
- *Beside Gilberta:* the fast list stays at 0.3 s (101,635) but loses 4% at 0.45 s (101,469 → 97,469; from full bars
  107,198 → 99,351), and three of its rules are worth less: the finish waiting for Rossi's combo (−1.6 → −0.2% ± 0.2), 150 SP
  for Akekuri's battle skill (−3.9 → −0.9%), and no Combustion at 250 SP (nothing at 0.1 to 0.6 s, 128 seeds from 31001).
- *Pogranichnik* is level with Mimino for a fast player (+0.2% ± 0.2), ahead only casually.
- *Perlica controlled* beside Typhoeus: −72.8 → −21.4%, her attack chain put right. The controlled lists of round 118 for
  her and Arcane are no better than the plain one any more.
- Estella's page and Kay's: nothing beyond a few tenths of a percent.
The paragraph on the known error of round 126 is out of all five pages: round 129 fixed it.

**Cost.** All five pages: 27 min in one thread, 15 min as two processes (Si-Mimino-Rossi-Akekuri 10.5, the other four 2.3 to 5.2).
The check: about 5 s.

**Kept rule runs (point 2): counted, not built.** Over the last ten merges that touched the core, the engine or a kit
(rounds 118 to 128) the core's Rust was the same in 5, comments aside; by team page model (14 scenarios), 60 of 140 replays would
have been spared, 43%; over the last 18 merges 116 of 252, 46%. Under the half the point asks for, and nothing in a
round that changes the core, the usual one.

**The code review** found five real errors, all fixed. The first would have cost the most: 128 lines of the .forms files
named a rule by its number alone, so with another list in the example all 22 ablations of two pages still parsed and
`-8` dropped Akekuri's combo under the name `no-akekuri-battle`. Such a line names the rule's presses now
(`-8 Akekuri.b`) and is refused when they differ, and so is a case that plays what its base plays. Then: a page could get the hash of a core
changed while it was played; words edited during a fill were overwritten; `-3.0%` with a keyboard's minus became
`-−3.0%`; a scenario without its start from zero was compared over other starts. A fill also prints the numbers whose
words may no longer fit (another sign, across two standard errors, by more than a point or 1% of a DPS).

**Would a test notice?** Of 20 faults put into the two files, five passed at first (own and credited swapped, the full
start alone, the shares' seeds, a changed start from zero, what the lists compile to). Each has its test now, and so have the review's findings, but for three about what the hashes are made of: the core's
files read once before the first fight and without tries.rs, and the model's names among the kits.

**Dead ends.** Keeping old means in the .forms file so that a gain over an older engine's number could still move with
the new list: machinery for numbers that only grow older. The page's head first called the code uncommitted when only
another page or a doc had changed; it looks at packages/, examples/ and the script now.

## 2026-12-25: Round 129: Liino in Wulfgard's slot, her volley in the air, and what an attack press casts

**Goal:** one unchanged list for Laevatain, Si, Liino and Ardelia lost about
5% over round 128. Is Liino undervalued now, or was she overvalued before?

**She was overvalued: the old number held a press the game doesn't allow.**
The list on 96 seeds from 1001, DPS over 300 s:

| commit | full start | empty start | both |
|---|---|---|---|
| c0ff2190, before | 78,063 | 70,254 | 74,159 |
| 4cdd3d0f, an ultimate's stop holds what its own operator threw | 77,594 | 70,258 | 73,926 |
| 7e611bbd, Yvonne's, Kay's and Zhuang Fangyi's flights | the same | the same | the same |
| d23d3b7c, Liino's battle skill flies | 71,654 | 70,246 | 70,950 |
| a24a95a2, her volley flies; b4067349, now | 71,635 | 70,236 | 70,935 |

The loss is the full start's opening. At 6 s Si's combo stops Liino's clock on
the first frame of her battle skill, and her ultimate started on that same
frame. The battle skill lets no other skill in for its first 90 frames
(cantCastSkill), but in a stop its own frame count is below 0, and the check
reads "from frame 0" as not begun. Since d23d3b7c the ultimate waits for the
battle skill's projectiles instead. The old code with only that check
corrected gives 70,946: today's number. Her flights themselves cost this team
about nothing.

What a list wins back: eight small changes by hand, nothing (-1.7 to -5.0%). A
guided search: +3.2% ± 0.3 on the same seeds (73,231), +3.4% ± 0.4 on 48
fresh ones, by leaving out Liino's ultimate and holding Laevatain's battle
skill while Liino's combo is lit. It gains 11.8% on the full start and loses
5.5% on the empty one.

### What changed

The plan was reviewed before the code; what became of each finding is said
with its part.

**1. Liino's volley (known model error 7).** The game ends the buffs that
launch (`…_animation_hitl` / `hitr`), and nothing in the combo's or the battle
skill's file ends a projectile. In the logs a volley in the air comes: five
combos and one end of her stance fell between launch and landing (2495
44.60 s, 9c6e 46.85, a1aa 50.00, d774 97.88, d7fb 14.01; 2ca3 50.60), and 19 or
20 hits landed after the press.

- Each tick now gives her a buff `volley_launching`; 28 frames later (the
  middle of the launches at 24 to 33) the six hits leave if it is still on. Her
  combo and the stance's end end it. `cancelHits` is gone from both engines, the
  compiler and the schema: she was its only user. The log check reads a tick
  from its first hit less the trigger's delay.
- *Finding: let the buff end with the cast (`endsWithCast`), without her combo's
  trigger.* Not done: it would also drop the volley of a tick inside her combo,
  when the stance resumes at the combo's frame 67. The logs have those: first
  hits 86 to 99 frames after the combo's start, where a tick at the resume can't
  hit before 106 (bdf2 10.87 s, 4bfc 38.90 and 124.97, 9847 99.03, a7a7 20.87).
- A pre-fight press leaves out its delayed hits too (replayrun.ts
  `withCastBeforeLog`): five logs had a volley in their first two seconds, from
  a tick before the fight, that none of them shows.
- The log check: seven volleys land that didn't before. One is in its log (2ca3
  50.60 s, all six hits). The other six aren't: 4d60's tick is some 16 frames
  early in the replay, 9847's log lacks the hits before the cut too, 4360's has
  one hit of the six before it; 9c6e 29.60 s, af7c 24.50 and 8bca 68.40 are
  unexplained. Four of the six are at her ultimate: whether a shot in the air
  outlives her own ultimate is open for her (open-problems).

**2. A channel that lets no skill start, in a stop.** The cause was wider than
the plan's "below 0" (the review): a stop moves the running skill's start by all
it takes at once, so its frame falls back and climbs again. A channel just begun
let a skill in, one long over shut again. Both engines now add what the running
stops are still to take: no field stored, exact inside a slow-down too. An
operator's own hit-stop isn't among those; only an ultimate starts inside one,
and of the skills with such a channel only ultimates have one
(tests/skill-timing-data.test.ts). Alone it moves no log and no unaided fight,
and the example teams by at most 0.08%, within their noise. Jumps and windows
still read the fallen-back frame: known model error 9. The code review found
that a stop also moved the jumps its skill had already taken, so it counted as
not jumped inside the stop, both ways wrong (Ardelia's and Purrchena's ultimates
can meet it). Leaving the jump's frame where it was mends that but lets a
teammate attack a stop's length too early, whose pause counts from the jump
(`lean.ts random --made-up --paths` found it, seed 242); so the jump still moves
with the skill's start, and the frame the skill is on is read as much later as
the stops are still to take. Both forms mend the same cells of the review's
1,152 (46 left, all slow-downs that aren't a full stop). No log and
no unaided fight moves with it.

**3. Perlica's chain (known model error 3).** The plan's field is not needed (the
review): no attack is free before the game keeps its next step's input
(ComboCacheAction), which a test holds over every kit. So the chain's first next
step holds attack 1 off from the cast on, a later choice of step from its window
as before. Perlica alone in 60 s: 121 first attacks before, 18 chains now; every
other operator's chain is unchanged to the frame.

**4. Projectiles that landed on their launch frame.** `efsim kit-census` lists
them; docs/kit-process.md has the step; each flight is from
scripts/probes/timing/flight-times.ts.

| kit hit | launch | flight in the logs (frames) | casts, logs | |
|---|---|---|---|---|
| Rossi's wolves | 230 | 12 to 13 | 34, 15 | changed |
| Laevatain's attack 4 | 12, 19 | 3 | 86, 15 | changed |
| Estella's battle skill | 21 | 1 | 23, 6 | within the grain, noted |
| Wulfgard's battle shots | 6, 23 | 4, 3 | 15 and 16, 5 | within the grain, noted |
| Ardelia's attack 3 | | at least 4 | 41, 9 | not settled |
| Mimino's ultimate | | about 4 | 5, 3 | not settled |
| Xaihi's attack 4 | | at least 3 | 62, 12 | not settled |

The attack chains of Perlica, Gilberta, Mimino and Wulfgard can't be measured:
every step flies, so nothing marks the cast. Akekuri, Si and Arcane have no such
hit. Zhuang Fangyi's attack 2 stays held back. Each change alone in the log
check: Rossi, 2 hold-outs better and none worse, their stage fights' mean error
4.1 → 3.9%, the unaided mean −20.5 → −20.6%; Laevatain, no verdict moved,
unaided −20.6 → −20.7%.

**Parts 1 to 3 together in the log check:** one development log better, two
worse, one mixed, one hold-out worse, the development ones by 0.1 to 0.3 points;
every group's mean the same but the several-targets one, 3.3 → 3.2%; the unaided
mean −20.7 → −20.6%.

**The whole round against main with round 126** (f60ee752): development 1 log
better, 2 worse, 1 mixed; hold-outs 2 better, 1 worse, their stage fights 4.1 →
3.9%; several targets 3.3 → 3.2%, the other groups the same; the unaided mean
−20.5 → −20.6%, mean size 20.9 → 21.1%. The example teams, both starts, 32
seeds: Ink Melt +1.4% ± 0.6, Si-Mimino-Rossi-Akekuri +1.1% ± 0.3, the other
three within their noise. The pages' main lists, both starts, 96 seeds from
600001: all within 1.3% but one, **Ink Melt's fast list with Liino, 80,913 →
77,564 (−4.1% ± 0.4)**. All of that is Laevatain's attack 4 landing 3 frames
later: the list was tuned on one narrow loop, and now falls out of step (the
spread over reaction delays 910 → 4,206 DPS, Si's combos 2.4 → 2.0 a minute,
the ultimates less often inside the Stagger). A list to search again, not a
kit's fault; the casual list with Liino is unmoved (+0.2% ± 0.5).

Tests moved with a cause (three more took another list or left the flight out, for
what they check needs a fight that shows it): tests/search.test.ts's ranking by damage alone
finds a rotation 3% worse with its beam of 8 (the old one still totals the same,
and the default ranking finds it); in 9c6e the replay fires one volley where it
had made two, 3 frames apart, of one logged volley.

**Found and left:** 100 kit hits are `detached` with no launch, so no cut drops
them before they leave (known model error 8). The logs' late hits after a combo
(0.6 to 1.2 s) look like the export's batches in a stop, which nothing here
decides.

## 2026-12-25: Round 126: every team's list again, for one ultimate at a time

**Goal:** since round 124 an ultimate waits until another operator's is over.
Every list was found when they could overlap, so no two teams could be
compared fairly.

**Done:** the six teams of docs/teams/ and the stand-ins for Mimino's and
Wulfgard's slots have new lists; all numbers of the pages come from one
commit, 512 seeds nothing was chosen on, today's builds. DPS over 300 s,
both starts, before the rule → the old list under it → the new one:

| Team | casual | fast (0.3 s) |
|---|---|---|
| Si, Gilberta, Rossi, Akekuri | 76,783 → 74,747 → 75,209 | 92,819 → 77,163 → 102,227 |
| Typhoeus, Arcane, Liino, Kay | 72,548 → 72,199 → 74,527 | 91,015 → 87,533 → 93,452 |
| Si, Mimino, Rossi, Akekuri | 69,146 → 67,032 → 66,791 | 82,698 → 78,082 → 88,276 |
| Typhoeus, Arcane, Liino, Perlica | 63,499 → 63,162 → 63,162 | 79,585 → 79,226 → 79,281 |
| Estella, Si, Akekuri, Arcane | 43,483 → 43,390 → 43,563 | 52,764 → 51,120 → 53,258 |
| Ink Melt | 50,355 → 50,233 → 58,947 | 56,375 → 55,362 → 68,274 |

**What the lists have in common.** The support's ultimate goes first and the
damage dealer's waits for it: Gilberta's field before Rossi's, Si's before
Laevatain's. Gilberta's precise list gained most, its field now lies over
nearly all of Rossi's ultimate. Where ultimates chained freely before, the
old lists let one fire into the other's stop and arrive late.

**Decisions**

- *Forms by hand first, then a search from the best.* A guided search from
  the old list stayed near it; plain forms with an answer to the new rule,
  and a walk over every small change from the best (neighbour-walk), went
  further and ended simpler.
- *Precise lists are judged at 0.2 to 0.5 s*, not at 0.3 s alone: some tuned
  at 0.3 s fell apart at 0.45 s.
- *The casual list where both do about as well.* Ink Melt keeps one list for
  both players.
- *Not searched again:* the Endministrator's team (replaced) and the INT
  loadout, which plays the team's casual list.

**On the way**

- The owner's 5-star weapons are at full dupes and Wulfgard is P5: Star of
  Tomorrow and Rational Farewell at 9/9/9 in the examples, a commit of its
  own. No list lost to a small change by it (788 and 869 tried for Mimino).
- Round 128 (what an operator has thrown stands still in their own ultimate's
  stop) moved no list by more than 1.7%. Searched once more under it: Perlica's
  fast list, and the four for Wulfgard's slot, each with the same walk (Rational
  Farewell, Star of Tomorrow, Akekuri, Liino, casual and fast). Only Liino's
  fast one gained enough to change (+3.8% at 0.3 s).
- The 20 s rotation of Si, Laevatain, Liino and Gilberta, searched again:
  2,364,563 against 1,487,477 for the repaired one.
- A known error stays in the numbers (round 129: a press on the first frame of
  a skill that forbids it, inside a combo's slow-down); the pages say how much
  it moves. No list opens with such a press.
- tests/slot.test.ts read the examples' lists and broke with them; it reads
  fixed ones now.

**Dead ends:** a mental timer of 20 s in Mimino's list (too much to ask of a
player); a second casual walk for Ink Melt, no better; one more for its new
builds, +1.4% casual but −3.5% at 0.3 s, left out.

**Next:** the gear loop with these lists; `efsim slot` for the pages' other
slots.

## 2026-12-25: Round 128: why the unaided simulation refuses what players pressed

**Goal:** played by its own rules, the simulation deals 21.3% less than the
97 logged fights. Which rule refuses or delays what the game let players do?

**What came out:** no single wrong rule. The refused presses, sorted by cause
(open-problems "Round 128: which refusals cost, and why"), split into nine
kinds of shut window, and each of the largest single losses is its own
fight's story. Three things were wrong in the engine or the kits, and a
stage's rule was missing:

- *An ultimate's stop holds what its own operator has thrown.* A projectile
  in the air, a bomb on its fuse went on through its caster's own
  stop, up to two seconds early. The logs: of 151 hits due inside such a stop
  149 come after it. In both engines; reviewed, the findings in a commit of
  their own.
- *Projectiles that fly.* The data has a projectile's launch and no speed, so
  some kits landed them at launch. Measured from casts whose start something
  else gives: Yvonne's, Kay's and Zhuang Fangyi's attack 3, Liino's battle
  skill (her stance itself comes at the data's frame 15).
- *Tower 22's extra Stagger* (5 for each skill hit) is read from its stage.

**Numbers.** The unaided mean, all of it together: −21.3 → −20.5% (mean size
21.9 → 20.9), 47 of 97 fights moved; the own stop alone −21.1. Most comes from
three fights: 5082 −71.0 → −41.8% by Yvonne's flight, Tower 22's two −23.0 →
−7.1%; Liino alone moves nothing. So the question's gap stands nearly whole.
The log check: verified logs 82.8 → 83.7% plain, development as before (85.0% plain, mean error 1.2%, 9 logs
better and 5 worse). **The hold-outs: plain 75.3% → 75.6%, but the mean error 2.6 →
2.9%:** all from the stage fights (3.5 → 4.1%), with the own stop. It stays, for
the logs decide it 149 to 2; what goes wrong there isn't known.
Teams (32 seeds, against the base): five of five within the noise, four of them
lower by 0.4% (± 0.3 to 0.4).

**Two examples repaired** for the own stop, which cost them presses: Estella
3,548,272 → 3,529,716, Si-Laevatain-Liino-Gilberta 2,054,729 → 1,486,642. The
second is a hand-made timeline that lost a chain of steps, not a team that
got weaker: it wants a new search.

**How much of the 21% is a simulation's own error?** Perhaps 3 to 6 points,
an estimate and no measurement; the rest is replaying a log (a press placed a
few frames before our gate opens costs its fight 10 to 30 points, and all that
follows). Team comparisons suffer from the first only.

**Dead ends:**
- Zhuang Fangyi's attack 2 flies too (58 casts, 22 frames), but the hold-outs
  get worse by it (plain 75.3 → 74.9%, mean error 2.9 → 3.5%). 154 altered copies
  of her development fights don't show why: totals within 0.4 points, the
  ultimates the same. Held back on the hold-outs' word alone
  (docs/tried/2026-12-25-zhuangfy-attack2-flight.diff).
- Two tail rules beside the own stop, dropped with their diffs.
- A combo trigger kept in the cooldown's last half second: +3.7 points in one half
  of the fights, −27.0 in the other.
- Arcane's fourth attack hits twice while Si's Inksoul is out, against the
  skill's text, in 30 of 43 casts. Neither the time in the Inksoul nor who is
  controlled separates them, so no kit change: in-game-tests.md "Oddities to
  think about with the owner" 5.


**Three checks that were right:** Liino's change had cost 8915 a press, for the
replay recognised a press by its first hit only; it now reads what the cast
itself gives, too. And the negative control went over its bound in 0eef: her stance's
volley, which I had written off as unmeasurable, flies 15 frames as her waves
do, and without that the replay missed it. It has its flight now; one already in
the air is still dropped by her combo (open-problems "Known model errors" 7).
Last, the double-count screen found the check trying Yvonne's talent DMG on a
shot already flying; the kit now names the Final Strike it belongs to, as the
game's data does.

**An older fault the premerge met:** tests/slot.test.ts left its stand-in for the
example checks in its worker, and tests/rule-searches.test.ts failed six tests
whenever it ran there next, at the base too. It gives them back now.

**A lesson:** a landing frame taken from the placement confirms itself, for the
placement puts the cast where the kit's frame says. A flight can only be measured from
a cast whose start something else gives.

## 2026-12-25: Round 127: tools for a timing change, and answers that know a file came later

**Goal:** share 3 of the backlog after round 110 (themes 18 to 22) and points
2, 5 and 6 of round 124's report: tools that cost rounds time, and one kept
answer that could be wrong.

**The one about right answers.** A measure keeps each log's answer under a
key of the code and the data's pins. A listed game file that wasn't fetched
yet read as absent, and the key didn't say so. Shown on a small case: with 52
listed files moved away the key was the same (5ec47f418a98) and the wrong
answer came back after the files did. The keys of kept answers and of test
passes now hold which listed globs aren't fetched. Nothing kept so far is
known to be wrong, and with every file there the keys are the old ones.

**What else changed:**
- *A timing change's quick tests* (theme 18, point 2): `lint:changed` says at
  each commit which of smoke's files have no pass at this code. Round 124
  learned it from a premerge, 18 minutes in.
- *A fight that never ends* (theme 19) is refused with its frame, and measure
  names a job past five minutes.
- *A moved snapshot* (theme 20) says the command that writes it alone.
- *Tests and example lists* (theme 21): both suites were played with another
  list for all five teams and another rotation for seven examples. Beside the
  snapshot five tests failed, far fewer than the reports suggested; they read
  fixed lists now. Round 126, which searches all lists again, should meet the
  snapshot and the examples' own checks alone.
- *team-ab* (theme 22) got simpler: its one-seed check saved minutes on the
  old engine, saves none on the lean core, and had called teams unchanged
  whose fights moved on other seeds.

**Decisions:** three themes asked for new options (`snapshots:update
--kits`, team-ab `--variant-patch`, a register of the tests that read
examples). None was built: an existing command does the first two, and the
third would keep a list of files to guard five tests. Eight options went
(team-ab's `--identity-only`, `--force`, `--phase`, `--moved`; measure's
`--patch-edits` and `--variant-edits`, unaided's `--against-edits`,
unaided-at's `--edits`).

**Not a loosened check:** the comparison of the two engines asked for more
than 1,500 landings to know that a whole fight was compared; one list of the
Estella team lands 1,485. It asks now for what it meant: a last hit in the
fight's last ten seconds.

**What the review found:** of the five places that read "not fetched", four
had no test, and `--expect` by a failure's message excused every stopped
example at once. The first have tests (the five faults put in again are
noticed), the second takes the message only with its file.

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
