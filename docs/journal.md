# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 508 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-27: Round 149: Rossi's lock after her battle skill is right; no combo on the frames a tag forbids it

**Goal:** does our kit hold Rossi too long after her battle skill, so that she loses time in every simulation?

**Answer:** no. In the 19 development fights with her, her own next basic attack after the skill's jump (its lock ends at
frame 272) comes

| Rossi | Cases | On frame |
|---|---|---|
| controlled by the player | 12 | 239, 242, 248, 249, 254, 259, 260, 263, then 280, 286, 292, 302 |
| played by the game | 7 | 245, then 301, 303, 316, 332, 340, 494 |

A lock too long would show as a pile on one frame, and nothing before it. Here nine lie spread over 25 frames, all after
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
  ([timeline.md](design/timeline.md)); no log's verdict moves. Two of Zhuang Fangyi's logged combos lie 8 frames inside
  such frames, both in a teammate's slow-down, where nothing pins a start.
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
| Typhoeus, Arcane, Liino, Kay | −0.8 ± 0.3 | −1.7 ± 0.6 | −1.7 ± 0.8 |
| Typhoeus, Arcane, Liino, Perlica | −1.4 ± 0.4 | −3.0 ± 0.9 | −2.8 ± 0.7 |

**Decisions:** the battle skills' own query (DisableNormalSkill) isn't compiled: Typhoeus carries its tag all the time in
the air, and yet her battle skill ends it. The recorded rotation of typhoeus-gilberta lost 9%: its
floating combo after the fifth attack was such a one.

**Limits:** that a player dashes out of Rossi's skill is inferred, never seen.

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
[round 138](friction/2026-12-26-round-138-an-answer-told-to-its-own-check.md),
[142](friction/2026-12-26-round-142-a-new-field-hides-what-moved.md) and
[143](friction/2026-12-26-round-143-moved-casts-with-no-direction.md), and points 2, 3 and 4 of
[the backlog](friction/2026-12-26-backlog-after-round-140.md). Under each stands how it was closed.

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

## 2026-12-26: Round 146: combos pressed without an icon are the log's dating

**Goal:** the logs press combos when our rules say their icon is out. Is a rule wrong, or the press dated wrong? A
simulation presses only a lit icon, so a wrong rule would cost every team combos.

**Answer:** the dating. No rule changed, no number of a team moves. 100 of 1458 presses have no lit icon:

- 51 have their opener logged just after the press: the log writes both at one moment.
- 35 come after a trigger that fell inside our cooldown. The cooldown ends where the game's does, a sharp edge, unless a
  teammate's stop lies around the combo's previous press; then that press was made up to 1.5 s before we place it.
- 8 come after the icon's 6 s, six of them by at most 0.2 s.
- 6 have nothing near, on six operators; four known, two unexplained.

The table and what stays possible: [open problems](open-problems.md) "Time gates" 17.

**Done:** scripts/probes/timing/shut-icons.ts lists and groups the presses; cooldown-ends.ts prints the share of triggers
pressed by their time from our cooldown's end. The game's files say nothing new about the icon: one 6 s setting in native
code, and nothing that holds its clock.

**Decisions:** no reading and no patch, as data and logs point to no other rule. The lean core shuts these icons
rightly; for a watched log it needs the icon handed to it, as the old replay opens it.

**Limits:** a grace of a tenth or two at the cooldown's end can't be told from our own error there. Tower 25, fights read
per target and icons that only an enemy's attack lights are left out.

## 2026-12-26: Round 142: a status's own crit is heard, in both engines

Goal: a Lift's or a reaction's own damage rolls a crit in the game, and the effects "on any crit" of its operator hear it;
no rule list's fight had that. It could only make Rossi and Chen too weak.

- **Who hears it, by the data** ([engine-rules](engine-rules.md) C4, C11): every status's damage can crit at its
  operator's Crit Rate, only Combustion's ticks can't. Of the four listeners to a crit (abilityEvent 44) three have no
  damage mask and hear all of them: Lupine Scarlet's layer, MI Security's ATK and Rossi's `ult_critical_firedamage`, which
  nothing refers to. Artzy Tyrannical's names battle and combo skills and hears none, nor does Rossi's Seething Blood
  (event 43, masked). The logs agree where they can: at 51 moments with a Lift Lupine Scarlet gained as
  many layers as there were crits, every time (scripts/probes/crits/status-crit-layers.ts); MI Security's layers aren't listed.
- **Built**: a status rolls its crit where rules are played (`distribution`) if a trigger could act on it; the trigger hears it with
  the others of that status, in the kit's order. A team without such an effect plays every fight as before, to the last draw.
  In the core the crit is a field of the status's event; as an event of its own it acted in another order.
- **Why the held-back patch parted on two landings**: its core heard a reaction's crit before the hit's own triggers, the old
  engine after them, so an extra hit of Rossi's already had the final's bonus. The old order stays: in the logs it only
  happens at full layers, where nobody can tell.
- **The teams** (team-ab, 15 lists with Rossi, 256 fights each against round 143): +0.16% ± 0.02 over all, by player
  tight +0.13, logs +0.15, casual +0.19 (each ± 0.04); no list by more than 0.41. A fight of Rossi's has 26 to 31 crits of
  statuses beside 610 to 830 of hits: the 16 layers come a little sooner, no more. One cell is a loss beyond twice its
  error (si-mimino-rossi-akekuri-casual-stronger under the tight player, −0.40% ± 0.17): one of 45, and the same list gains under the
  other two. No list with Chen exists.
- **The logs**: no log's verdict moved. The check takes its crits from the log and never rolls, so nothing counts twice.
  An expected-value run rolls none, `mutedCritTriggers` goes by the team's triggers and named these two already.
- **Not built**: telling a watched fight on the core which status crits the log shows ([why](design/lean-core-stage5.md)). It
  rolls them: 82.4% of the hits exact against 82.3% before.
- **The review** found two faults no kit meets, both fixed with a test: the core put the triggers of every event in the kit's
  order, a Link's too, whose list goes by who gained it; and it counted an Arts Burst's crit for no cast, where a trigger acts once a cast.
- **Speed** of the core, against round 144: no slower by count, 31,445 instructions a landing for 31,469
  (`node scripts/probes/speed/lean-instructions.ts e3d5b194`); by time undecided, on a busy machine
  (`node scripts/lean.ts speed --against e3d5b194`: a run ×1.011, 0.965 to 1.060, a landing ×1.011, 0.964 to 1.059).
- A dead end: a second event for the crit in the core, equal on every example team, apart on made-up kits. The kits made at
  random found it, not the examples.

## 2026-12-26: Round 144: the Typhoeus teams' fast lists by a start made by hand, and three pieces worth farming

Goal: the rotations and the gear of the owner's team (Typhoeus, Arcane, Liino, Kay) and of the one with Perlica,
searched again under today's rules and today's player. Round 134 had cost their fast lists 2 to 3%.

**The lists** (512 seeds nothing was chosen on, both starts):

| List | Before | After | Complexity |
|---|---|---|---|
| Kay, fast reactions | 90,867 | 93,090 (+2.45% ± 0.13) | 68 → 73 |
| Perlica, fast reactions | 76,923 | 79,159 (+2.91% ± 0.11) | 57 → 53 |
| Kay, casual and its stronger one | 73,323, 74,472 | the same play | 56 → 53, 62 → 59 |
| Perlica, casual and its stronger one | 62,140, 63,046 | unchanged | 46, 53 |

- **From the finished lists the search found little** (nothing beside Kay, Perlica's ultimate at once for +1.9%), and from
  nothing it ended 2 to 5% short at 0.3 s and 5 to 8% short for the casual player.
- **What helped were changes the search can't find**, put in by hand: beside Kay her ultimate as a rule of its own instead of right behind
  Liino's (+1.1%; the search has no such edit), beside Perlica two changes that each lose alone and gain together. Two searches from each
  such form gave the new lists, the other luck one 1 to 1.5% behind. The order of the rules, which I first thought it was, gives nothing. In docs/design/rules.md "How much
  of it is luck".
- The new lists are for fast reactions alone: the casual player loses 1.9% (Kay) and 0.9% (Perlica) with them.

**The gear** (`efsim gear-loop`, casual, then single changes paired on 256 fresh seeds, both players): a second Deep Rampart
Comms and Rift Trekker HVY Gauntlets for Typhoeus, +2.4% in both teams; one Eternal Xiranite Bracing Slab for Arcane, +2.0%
beside Kay and +1.4% beside Perlica; together +4.6% and +3.8%. The list stays the same on them. Perlica's Qingbo set gains 3.3% for a
casual player and costs a fast one 2.4%; Kay's and Liino's gear isn't worth changing. What a change must gain to be seen: 0.5% where
it moves the timing, a hundredth where it doesn't. The examples keep their gear, of which only Arcane's is known to be the owner's; the pages have a section "Gear: what to farm
next", played live from `build:` lines of their `.forms`, instead of the tables of November and December.

**Arcane in INT mode beside Kay**, the roadmap's open question: −2 to −5%, with their combo and battle skill waiting as in the
INT list too.

**Decisions.** The casual list asks for "4 Hunting Arrows", one number the player sees, instead of "on the ground and an arrow left", since the
two play alike (+0.01% ± 0.01). Combos stand on the pages as one rule. A tried casual list 0.6% ahead for three points of
complexity stayed out.

**Main while I worked:** rounds 138, 143 and 145 moved none of these lists' numbers.

**On the way:** the first searches from nothing were queued as one long job each and had to be stopped and cut smaller; some
4.2 hours of one thread in all.

## 2026-12-26: Round 143: three timing rules asked of the logs

Goal: three rules that may be a little wrong in every simulated fight: when a combo's cooldown ends, when Laevatain may
act after her combo, and what holds Rossi's crit buff. First what each is worth, then what the logs say.

| Question | Worth to the example teams | Answer |
| --- | --- | --- |
| Combo cooldowns end 0.1 s sooner, 0.4 s beside a teammate's stop | −1.7 to +1.9%, either sign | Ours is right |
| Laevatain free 12 frames sooner | +3.1 to 3.4% ± 0.7 for Ink Melt, nothing elsewhere | Open, only the game can say |
| A combo's slow-down holds its caster's own buffs | +0.1 to +0.4% for Si, Mimino and Rossi, nothing elsewhere | It does: changed |

**The cooldown.** Two populations, and only one is off: cooldowns whose press stood beside a teammate's stop. There the
log doesn't say when the press was made, and dated by its cast event most of the difference is gone. The 486 others ask
for nothing. A simulation knows its own presses, so nothing changes in it.

**Laevatain.** No rule fits her and the other combos, the data names no release, and four of her attacks come before any
frame one could name. A dodge would do that, and logs don't show dodges. In-game test 121 is worth more than it said.

**Rossi's crit buff.** Round 30 had made an exemption: a combo's slow-down doesn't hold what its caster gives herself in
it. Two errors of the placement hid each other there. Rossi's second sequence stood 0.33 s late until round 89, and Si's
combos stand 0.27 s late: the log writes her slashes at one ms as the world resumes, and we dated the combo by the first
of them. Dated by the last (a rule held back since round 38, because it made some fights worse), Si's own buff lasts as
long as Rossi's does, and the exemption goes, from both engines.

**What it costs.** The hold-outs are a little worse, 4 fights better and 8 worse, and nearly all of that is the date of
Si's combos:

| Hold-outs | Before | Si's combos dated by the last hit | and the exemption gone |
| --- | --- | --- | --- |
| Plain hits | 75.5% | 75.5% | 75.6% |
| Mismatch | 10.3% | 10.5% | 10.4% |
| Mean damage error | 2.8% | 3.0% | 3.0% |

We keep it because the date is right: from the first hit those combos stood 8 frames behind all their later ones. What
now shows was wrong before and hidden: 9238 loses 17 plain hits, about half to Mimino's bomb, which goes off 10 frames early
in our kit (worth nothing to a team, left open), and f00d gains 11 mismatches on hits that were off by the same 5% before.
The exemption's end costs 802e, whose Rossi loses the buff on her last ultimate hits (0 → −13.3%): they need a hidden hold
which Si's buff asks for and Corrosion's growth refuses. The development logs have 19 fights better and 7 worse.

**The review** (a fresh agent, on the code) had the batch rule kept to combos and to a cast's own hits, and found the bomb.

**Lesson:** two rules held back for the same losses belong in one measure.

## 2026-12-26: Round 138: the lean core plays every kept log beside the old check, and both engines stay

**Goal.** Stage 5's question, in one round: play every recorded fight on the
lean core beside the old log check, look at where the two part, and decide by
four numbers written down before whether the old engine can go.

**The answer: no.** Over the 85 development logs that play, the core comes to
82.3% of the hits exactly, the old check to 86.2%; three points were allowed.
A fight's damage is 1.99% off against 1.19%, which would do; five operators
are more than a point off, which wouldn't. The hold-outs say
the same: 78.3 against 73.8% exact, 3.14 against 4.19% off.
[What was asked, the numbers and what would reopen it](design/lean-core-stage5.md).

**What was built.** A player in the core that is told what somebody saw of a
fight (watched.rs), a driver that makes that from a log (packages/cli/src
watchedlog.ts, watchedbuffs.ts, castpath.ts), and `efsim zmdlogs core`: per
fight the exact hits of both, the first hit and the first buff, stack, status,
SP or energy the two part on. It stays, as a second check of the core.

**What the causes were.** About twenty: whatever parted the two first was
something the driver had left out or said wrongly (who is controlled, a stage's
SP, what a dive met, how long the log lists a buff, the levels of reactions,
hits of a cut cast). No rule of either engine was wrong at one, but for one
wrong in both: a status's own crit is heard by no trigger, and the logs show it
is. That changes simulations, so it is round 142's, with a patch to begin from
("Known model errors" 12 in [open-problems.md](open-problems.md)).

**What nearly went wrong.** With more and more said the core rose from 77.6 to
84.6% and met all four numbers. The review showed why: four of the things said
were the old engine's own answers, read from its states, so the old engine was
compared with itself. Without them the numbers are the ones above. Nor does the
share of exact hits see SP, energy or the Stagger bar at all: with the core's
SP gains switched off it doesn't move. `node scripts/lean.ts match` holds the
core to the old engine there.

**The order of two hits on one frame.** The logs contradict the core's about
as often as not and know no better one: no kind of hit goes first by both the
milliseconds and the Stagger bar. Turned round it moves the example lists by
0.0 to 0.3%, one by 1.5%.

**Decisions.** The driver may say what the log shows and the placement read
from it, never what the old engine worked out; and what it says needs a log
that loses something without it, or it goes. The rule lists play as before,
every landing, and as fast. The counting that the decision needed is
[kept as a patch](tried/2026-12-26-core-check-inputs-off.diff), not in the
code.

## 2026-12-26: Round 145: a stop that stops, and gaps no page should rank

Goal: the three points of round 141's friction report.

- **A stopped job ends with all it started.** The signal went to the direct child alone, `flock` or npx, and what that had
  started went on without a ticket. scripts/stop-started.ts now finds every process under the stopped one, holds them still
  until the list is whole, sends SIGTERM to each and waits for their ends; what is left after 5 s is killed. with-lock and
  every job with a done line (premerge, smoke, snapshots: those that hold the lock over several steps) use it, and the
  ticket goes only then.
- **Why that and not a lock held while something runs:** Node doesn't hand the locked file on to what it starts, so under
  npm or vitest the lock would have been free with half of the job running. And whoever stops a job wants it gone.
- **Tried** on queue files of their own: `npm run efsim` in a guided search, the same in a copy (`--at`), `npx vitest` while
  it built the core with cargo (16 processes), smoke, and a shell that ignores SIGTERM (gone after 5.1 s). Each time nothing
  was left and the locks were free. Two tests hold it; both fail on the code before.
- **What it can't do:** a with-lock ended by SIGKILL stops nothing, as before. The lock then stays held while its command
  runs, though its ticket is gone.
- **`with-lock --each --lanes <n>`** runs at most n of its lines at once.
- **The team pages' script names the gaps no words should rank**, after a fill and with `--check`: between two teams, within
  `marginFor`, a table's rows included. Today 21, eight on Ink Melt's page and 13 on Mimino's. It doesn't see a gap between
  two pages.

Dropped: `flock --no-fork`, the report's own suggestion. It reaches the command itself, and nothing the command started.

## 2026-12-26: Round 141: how much of a search's result is luck

Goal: a search always ends the same way, and nobody knew how far another run of luck would have ended. So which gaps
between teams, operators and lists mean anything?

**How it was measured.** `GuidedOptions.luck` moves every seed a search decides on, never those of its confirmation; 0
is the search of before, bit for bit (one whole walked search at both commits: the same edits, list and DPS on every seed). Some 40 whole
searches of ten questions and five runs of `efsim slot`, about six hours of one thread, scored on seeds nothing was chosen on.

**What came out** (docs/design/rules.md "How much of it is luck"):

- From a finished list a search ends within 1.4% whatever the luck (spread 0.6%). From nothing the spread is 1.8% for the
  casual player and 4.4% at 0.3 s, where two ends were up to 12.8% apart.
- A row's gap in `efsim slot` moves by 2.7% (casual) and 5.4% (0.3 s) when it is asked again. Its margin is twice that:
  5% stays for the casual player, 10% for any other.
- Paired numbers of given lists (a page's "-stronger" rows, a rule left out) don't depend on it.
- One of the lists found is 11% better than the page's: Akekuri's in Wulfgard's slot at 0.3 s, which brings her level with
  Arcane and Liino. It is in scripts/probes/planning/found-round-141/; the page names it and keeps its numbers, for its
  lists are searched again after round 138.

**One improvement of the search.** From nothing it now goes twice from the three best simple lists, with other luck: 1.2%
short of the best found instead of 2.6%, for 616 s instead of 426. Six lists once cost 553 s and gained nothing. The
numbers are of three lucks a question, the pairs of them not independent.

**Not done:** the same for `efsim slot`'s close rows, which would double its hour.

**Problem on the way:** twice three of my jobs ran side by side where the brief allowed two (`with-lock --each` starts up
to three, and later I started a second chain too soon). The extra ones were stopped and run again after the others.
