# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 500 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-26: Round 140: numbers that say what they are of, and a friction backlog of five small points

**Goal:** close the reports of rounds 134 to 139 and the last backlog, 44 points. What
the two agents built is in their entries of today;
[the round's summary](friction-done/2026-12-26-round-140.md) has the causes.

**Where the points went.** 29 are done, 8 of them since round 135; 3 are done but for a
part; 4 are dropped, each with its reason; one, how much of a search is luck, is round
141's. [The new backlog](friction/2026-12-26-backlog-after-round-140.md) has five
points of one weight each. Four more are about how the old engine places a log, and wait
for round 138's decision whether that code stays.

**Decisions.**

- A point is in the backlog only if it keeps a wrong number from passing or saves clearly
  more than it costs. Dropped so: a helper for calling a command from a test, a list of
  who names a file, a hint about a job's guessed minutes, one test a list.
- `friction.ts size` leaves points with a "Closed by" line out of its count, and `--split`
  refuses them. The folder stood at 44 points by the old count and at 25 by the new one.

**Checks:** scripts/friction.ts and documents alone, so no snapshots run.

## 2026-12-26: Round 140, agent A: numbers that are of what their line says

**Goal.** Six points of the friction reports where a tool said less, or
something else, than was true.

**What changed.**

- `team-ab` said "unchanged" of the fast player alone. It plays all three now
  and says how many of 64 fights differ; given lists and several commits go
  through it too, in place of a script written again each round. Commits
  before round 123 are refused, and what read them went.
- `lean.ts same` compares what a fight ends with. Against round 139's base it
  names 66 of 240 made-up fights as changed, nine of them by a window's end
  alone and 57 by a status's, which it had called the same.
- The unaided view drops d9e5's combo no longer (−40.7 → −16.1%; the mean
  over 97 fights −21.4 → −21.2%).
- `with-lock --history` reads the hours asked for (72 h: 804 runs, not 500);
  lean-instructions.ts counts a function by the fight, as the line above it;
  the modifier census has one name for a stage's factor.
- A guided search guards the list it *finds*, first by the state itself
  ("Akekuri isn't in her ultimate"), and holds each rung of its ladder to the
  verify seeds' checks.
- A patched `at-commit` copy says what was edited in it, and
  `tried.ts new --from-copy` keeps that.

**Decisions and why.** The unaided view's rescue was first asked of any
dropped combo. That moved ten fights, both ways (6271 +7 points, c77c −5),
for a wrong reason: a combo with no icon of its own counted as behind every
lit one. Now it is asked where the queue or her cast lock is the gate, and
one fight moves.

**Dead end.** The guard on "the buff that lasts longest" passed every test,
their buffs being made up; the Estella team's own list then broke it:
squad_atk is no state a player sees. It takes only shown ones.

**Not built.** Copies without CLAUDE.md (their suite's link checks read it),
`refresh --from-copy`, a "cuts" column for the ladder (a rung that cuts more
isn't on it) or for `rules <a> <b>`.

## 2026-12-26: Round 140, B: a broken timeline taken from the team's lists, a page filled only where it changed

**Goal:** the friction points of rounds 134 to 139 on examples, team pages and
documents, each the simplest thing that settles it.

- **`efsim repair` plays the team's rule lists too** (16 seeds, three reactions) and
  keeps the best run where a repaired timeline deals less, or where one that still
  plays deals over 1% less. The probe that did this apart is gone. Over the examples
  with a list it raised three 60 s timelines: Ink Melt from zero +20.7%,
  Typhoeus-Perlica +2.1%, from zero +7.1%. The two Estella ones gain under 1% and
  Ink Melt's full one is better than its list's: left.
- **`gamedata find` says what is near** where it finds nothing: how many there are
  without the filters, or the types with that text in their name; a field asked for
  is printed whatever it holds. "None" had been taken for an answer.
- **A page's fill plays only new cases.** What a case came to is kept in measure's
  answer cache, under all code of packages/, the data, and the case's list, team,
  player and seeds. Any edit of code voids all of it: judging which edit matters
  would be the way to a wrong "still today's". Typhoeus-Perlica's page: 5 min 12 s,
  then 2 s. A 60 s total is played, not read from a snapshot that may be old
  (round 135: old totals written into the Estella page).
- **A fill says first** when the branch moves fights and test files have no pass at
  the code it plays, and goes on. docs/review.md names where fixes start again.
- **Documents:** a prototype's worse cases in a plan, where two plays of one fight
  part, what the logs say of the order inside a frame, `efsim slot` after a changed
  build.

**Not done:** of round 135's point 6 only what `repair` brings. A found list's
`$schema` path and its old "Found by" sentence are written in guided.ts and rules.ts
of the CLI, the other agent's files this round. Nor does snapshots:update's
preflight ask for the suites' pass (round 134's point 4): the fill is the long run,
and a second place to say it would only repeat it.

## 2026-12-26: Round 139: what is made while a stop runs waits out its rest

**Goal.** One rule, in both engines, for what is made or falls due while time
is stopped or slowed: known model error 10
([open-problems](open-problems.md)) and the roadmap's "What is made while a
stop runs".

**What the logs say.** `scripts/probes/timing/made-in-stop.ts` measured each
case on the development logs. What an operator does runs free: a cast pressed
inside a teammate's slow-down (7 of 11 within 2 frames of it, none waiting) and
a trigger's own hit (11 of 16; Si's four bursts to the frame). For an
infliction, Vulnerable, a Link and a combo's icon they can't tell: no end is
listed, and of 134 presses out of such icons none came between the two ends.
The data gives those timers the clock of the reactions, which do wait.

**What was built.** A timer on the world's clock made while a stop runs (an
infliction, Vulnerable, a Breach, a control, an icon, the old engine's Link)
waits out the stop's rest, by the function each engine had for buffs
([timeline.md](design/timeline.md) "What is made inside a stop"). The guess
that found the new reactions afterwards (`holdNewStatuses`) and its reading
`status-in-stop` went. Both engines ended shorter: 13 lines fewer in the
engine, one in the core.

**What was not, and why.** The whole mapping (what falls due inside a
slow-down comes by what the stop has held until then) stood in the plan. As a
prototype in the core it moved the five example teams by −0.3 to +0.3% under
the fast player, within two standard errors, and in 79 logged landings both
answers miss by the same 4.8 frames. The lead decided it isn't worth its code;
the diff is [kept](tried/2026-12-26-due-by-what-was-held.diff). Nor was a
Stagger whose break comes inside a slow-down, −0.19 to +0.07%, which the logs
don't settle.

**What it moved.** The log check: nothing. The rule lists on 96 seeds from
both starts: under the fast player 5 of 960 fights, no mean; under `logs` 74 and
under `casual` 133, the largest means +0.52 ± 0.26% (Si's team, `logs`) and
+0.42 ± 0.18% (Estella's, `casual`). The team pages, filled again: every
list's number −0.1 to +0.35%, no row turned. The unaided simulation −21.2 →
−21.4%, nearly all of it one 15 s fight, d9e5, and there the view's own flaw:
it drops a combo that waits behind an icon which outlasts the fight ("The
unaided simulation of the logs" in open-problems).

**A claim corrected on the way.** "Every seed of every team the same" was true
of the fast player on 32 seeds only. The prototype did act: 3 to 20 timers a
fight ended later, but he renews, uses or presses nearly every one before its
old end. A slower player presses icons in the frames they gain. So a rule on
an icon's length is measured under all three players.

## 2026-12-26: Round 134: a cut, a jump and a stop take of a cast what has not left it

**Goal.** Make right what a simulation plays where casts are cut, jump or
are held by a stop: known model errors 8 and 9 and the kit jumps of "Time
gates" 14 ([open-problems](open-problems.md)).

**1. A shot not yet thrown is lost with its cast.** 100 hits outlived every
cut, also one before they were thrown. Now each has the frame it leaves its
cast on (`launch`), read from the data's first hop: the projectile's launch,
the entity's spawn, the buff. The kit load fails where neither the kit nor
the data says it. Cuts, jumps and the operator's own hit-stops go by that one
frame in both engines (schedule.ts `castBound`, the core's `OfCast.leaves`).
The logs agree: of 32 shots of 8 casts due over 15 frames after a cut none
landed (`scripts/probes/timing/cut-shots.ts`); of 29 due 10 to 15 frames
after it 6 did, about what a cut placed a flight too early leaves.

**2. A skill is on the frame a stop found it on.** A stop moves an action's
start at once by all it takes, and windows, the exclusive frame, jumps and
counters read the frame off that start: too low while the stop runs. All ask
timing.ts `skillFrameAt` now (`Fight::skill_frame`), as the channels had since
round 129. It also mended known error 6.

**3. No kit jump is judged too early** but Rossi's, mended in round 77: the
data sets the flag the others read on frame 0. `efsim kit` now says when each
jump's `if` is judged.

**What it moved.** The log check: one development log worse by 0.1 points and
one hold-out by two verdicts, no group's mean by more than 0.1 points. The
unaided simulation −20.6 → −21.2%: two fights, af7b and db87, whose log puts a
combo of Arcane's too late (below), so that her ultimate cuts it. The teams,
against main on both starts: Typhoeus-Kay −2.9 ± 0.5%, Ink Melt −1.9 ± 0.5%,
Typhoeus-Perlica −1.8 ± 0.4%; Si's −0.6 and Estella's +0.3% are within the
noise. Their order stays. They lose no hits: a player waits for the last shot
to leave before pressing on, and that waiting costs.

**The review's findings.** Both mechanisms stood.

- Arcane's combo had been given `launch` 0, for three logs whose touch lands
  though her ultimate comes at once. Wrong: her combo's own Susceptibility is
  listed before those ultimates, so the casts began about 11 frames sooner
  than we place them. The data's 9 is back, the placement in open-problems.
- Three delayed triggers of hers and Si's belonged to no cast, marked
  `detached` without a launch. They have one now, and that can't happen again:
  `detached` said nothing `launch` doesn't, so the field is gone from kits and
  engines, and two of its four exceptions with it.
- "0 of 53" counted 21 shots of one misplaced cast. Said right everywhere.
- In a combo's slow-down a launch still falls due too late, so a cut there can
  lose a shot already thrown, and a teammate's next attack waits too long:
  known error 10 says so now. It is the next step on this path.
- Tests for what two planted faults had not been noticed by, and for a jump
  that brings a launch forward.

**Dead ends.** Zhuang Fangyi's attack 2 (held back in round 128) isn't made
right by the general rule: measured again, one hold-out fight still gets worse
([diff](tried/2026-12-25-zhuangfy-attack2-flight.diff)). Taking the field
`detached` off Tangtang's waterspouts made six logs worse: they are a
trigger's hits, and the log placement alone read it there; they say `launch` 0.
So does the made-over Laevatain of the synchronized loop's slow test, whose hits no
cut ever took: on her real ones that search finds no exact loop within 12 rounds
(beams 6 and 8), as before this round with her projectiles in flight.
The 60 s timelines of the Estella and the Typhoeus-Perlica team lost 5 and 17%
to steps that no longer fit; a search from nothing found worse ones. After the merge
`timeline-from-list.ts` (scripts/probes/planning/) found better ones for Typhoeus-Perlica
in seconds, taken: 5,654,203 full, 3,888,692 from zero.

## 2026-12-26: Round 136: can the log check play on the lean core, planned

**Goal.** Find out, on paper and with throwaway prototypes, whether the log check can move to the lean core through a
driver outside it, so that the old engine and the second copy of every rule go.

**What was done.** The plan is [docs/design/lean-core-stage5.md](design/lean-core-stage5.md): what the check needs, with
its weight; which views and probes are used; the design; the proof; the one round that decides; the alternative.

- Each thing the replay forces was switched off on the old engine and measured. Hidden holds weigh most (plain 85.0 →
  74.7%), then the landings' logged frames and the logged Stagger; the absent enemy and tails move the damage, not the hits.
- A copy of the core with six inputs (+190 lines) played the old placement's casts of 98 of the 103 development logs. On
  the 59 where nothing is left out 79.4% of the hits lie within ±1 of the log (73.8% before the review): 89.0% on the old
  check, 57.7% with presses alone.

**The review** (a fresh agent, who built the prototype again) and what became of its findings:

- The way a cast went was missing: right, and the largest loss. Most of it was not that the core judged the way wrongly but
  that a given landing was put on a hit the cast skips; it is now found on the way taken. Telling the core the jumps helps
  five fights more and hurts two.
- Damage that shows later than its hit acts, and the order inside a frame: both taken over. The order is in the log after
  all, not in its rows but in the Stagger bars written with the hits.
- Two rules in the prototype that decided things (waiting for a combo's opener, a busy operator): dropped, nothing lost. So
  was "keeps the hits before", which a given landing makes needless.
- Compare states, not only hits: done in the prototype. It names d4fb's first error at frame 1417 instead of 260 hits
  from frame 2600 on. Five of the 59 fights part nowhere; in the others the first difference is mostly energy, Liino's launch
  buff, Rossi's sword or Typhoeus's Signs. That is the round's work list.
- One round and one decision; the stop rule counts missing hits and landings nobody logged; the stages that delete the old
  engine left the plan; the alternative is said with what `match` and the logs' presses test today: all taken over.
- 71 probes to delete: my count was wrong. All but three are the source of a number in a standing doc, a test or the
  code. Two are deleted.

**Decisions.** One round with both checks side by side, then a decision by numbers written down beforehand (the plan's
section 5, also that round's brief). Several targets, Si beside Tangtang and Tower 24 stay out: 15 fights. Stage factors are
put on outside the core, since damage changes nothing in it.

**Problems.** Which engine is right where the states part isn't known. Where the log orders two hits of a frame it
contradicts the core's own order in c4f3 and 802e: the round counts how often. Deleting the old engine takes more than the
log check: 137 test files, `simulate` and the timeline search play on it. The prototype is kept as
[a diff](tried/2026-12-26-log-check-on-the-lean-core.diff), to have its numbers again.

## 2026-12-26: Round 137: a failed dodge costs 2% of a team's DPS, and isn't built

**Goal.** Every rules run dodges every attack at no cost. What does a
failed dodge cost, and should a simulation have it? A study, no engine code.

**Answer** ([failed-dodge.md](design/failed-dodge.md)). Down for 2 s once
a minute costs a team about 2% of its DPS, a team that plays through
Laevatain 3 to 4%. The logs' players go down less than once a minute.
At that rate no comparison moves by the 5% our numbers can tell, so nothing
is built; the numbers are quoted instead (rules.md, the team pages' index).

**How.**

- The enemies' skill files: 344 of 607 reactions throw the operator down. How
  long the player has no control is in the game's code, so the cost was
  played for 0.5, 1, 2 and 4 s. A shield doesn't stop a blow, an ultimate
  does, an operator's armor sometimes.
- No export and no raw battle shows a hit taken. The new probe
  `enemy/controlled-idle.ts` measures how late the controlled operator's next
  press comes, outside a Stagger against inside one, where no enemy attacks:
  0.68 ± 0.23 more stretches of 2 s a minute. That is a ceiling: walking is
  in it.
- The cost: a throwaway patch of the core on a copy
  ([diff](tried/2026-12-26-knocked-down.diff)), ten teams, the casual
  player, 128 seeds, both starts (`enemy/knocked-down.ts`).

**What surprised.** The share of basic attacks doesn't matter: Typhoeus deals
three quarters of her team's damage with hers and loses what Si does. What
matters is whether the damage comes in long sequences a hit can break.

**Not done, and why.** No in-game test was added: the length and the dash out
of a knock-down change the sizes, not the verdict. What would change it is
how often the owner goes down, a question for the owner (the roadmap).
[Test 53](in-game-tests.md#test-53) has its "Investigated" line: the logs
can't decide it. The lists weren't searched again under hits, and the armor
isn't in the patch.

## 2026-12-26: Round 135: eight tool points, two builds put right, Arcane second beside Si, Rossi and Akekuri

**Goal:** points 1, 2, 3, 7, 9, 14, 6 and 13 of
[the backlog after round 133](friction-done/2026-12-26-backlog-after-round-133.md), each
the simplest thing that settles it; then the two wrong builds point 7 found.

**The points** (how each was closed stands under it in the backlog):

- `with-lock --at` treats a scenario's `-zero` file as if the command had named it.
- A gear candidates file, and a list handed to a command, may not name an unknown
  operator.
- `efsim gamedata enemy` lists the modifiers an enemy has from birth, each with its
  loader or NOT READ. On the enemies the logs and examples fight, only Hard 31's
  number shield is unread; for nine templates and five born buffs the files aren't
  fetched ([roadmap-details.md](roadmap-details.md) has the globs).
- A test holds the owner's builds together: `OTHER_GEAR` in tests/examples.test.ts says
  why a team wears something else than [the roster](../examples/roster.json).
- A guided search ends with its list at other delays.
- `efsim slot` keeps the lists it began with and says what it cost. It keeps no
  number: the review showed one report mixing what two codes had said.
- A page's fill prints what its words may no longer fit: moved numbers, other lists,
  turned rows, lists worth another search.

**Two builds were wrong, one of them the roster's own.** Arcane had full artifice
beside Si, Rossi and Akekuri, so Intellect above Will, another mode than the owner plays;
Akekuri had two old pieces in the Estella team. Put right, their lists were searched
again:

- **Arcane is second for Mimino's slot**, not behind Mimino: +9.3% for the casual player
  (before −2.8%), +8.5% at 0.3 s (before −6.1%), behind Gilberta's +12.7% and +15.1%. For
  fast reactions `efsim slot` found a better list than a search from the list of the
  other mode: a changed mode wants other starts, not only a longer search.
- **The Estella list for everybody** cut Akekuri's ultimate short with Akekuri's combo in
  nearly every fight at 0.3 s. The new one deals +3.5% for the casual player and as
  much as before at 0.3 s (−0.5%); the one for fast reactions +3.6%, a stronger one beside it
  +2.0% more. With the right gear the team deals less to a fast player than the page
  said (49,636, before 52,169).

**Dead ends.** Writing the 60 s timelines anew from the new lists gave less than the old
ones with the one press left out that no longer starts, so those stay.

**Left.** Pogranichnik's and Perlica's lists for Mimino's slot are of round 126, before
today's search; `efsim slot` would say who is really behind Arcane.
