# The lean core: principles and migration

Simulations move to a small core that plays a fight on fixed blocks of numbers, fed by a kit compiler; the owner's
decision, 2026-12-22, on [round 87's prototype](#the-prototype-round-87): the same hits at about a sixtieth of the cost.
This file holds the principles that keep it lean, for every round that touches it, the migration's plan, what there is
so far, the rules the core follows and what it refuses.

The owner's aim: a core that gets every feature it needs without gathering complexity it could avoid. Today's engine
shows how that happens. No round made it slow or large; each added one record, one option or one special case that was
right on its own. So a principle here is something a round can be refused for, and wherever a test can hold it, a test does.

**The core is written in Rust** (the owner, 2026-12-22), from its first real version: the engine was always to end there,
round 87's port was faster again (0.77 µs a landing as WASM against 1.22) with no warm-up, and Rust's compiler holds many
of these principles by itself. What runs in a fight is Rust: the rules, the gates of a press, and the player that follows
a rule list. The kit compiler, searches, reports and commands stay TypeScript. One build, WebAssembly, loaded by Node; a
native program only when a job shows it needs one. One library from outside, serde with serde_json, at the border only: it
reads the compiled fight into the core's structs and refuses a mismatch by name, faster and in less code than a reader
of our own (round 90's plan review: 1.5 ms a team). Another may join by design.md's principle 4.

## Principles

**Complexity has to have a useful purpose** (the owner, 2026-12-22). Every principle below is a case of it. Whoever adds a
part, a step or an exception says what it is for: a rule of the game that a team comparison needs, a measured speed, a
mistake it prevents. Without such an answer it doesn't go in, and what has lost its purpose comes out.

The project's own principles ([design.md](../design.md#architectural-principles)) hold too. These are stricter.

**What goes in**

1. **The core holds the game's rules and nothing else.** Kits are the compiler's, searches and reports are TypeScript's.
   The player that follows a rule list runs beside the rules, for speed, but is a module of its own that no rule uses.
   The core knows no operator, weapon, gear or enemy id. *(Test.)*
2. **A feature needs a customer.** It goes in for a named kit, stage or team that can't be played without it, never for a
   case that might come. Before a new opcode or table: can the compiler say it with the ones there are? An opcode, table
   or state field that no kept kit compiles to is deleted. *(Test: each opcode has a kit.)*
3. **What the fight doesn't change, the compiler decides.** Levels, potentials, gear, who matches which event, a settled
   reading of an open question: all constants in the tables. The core branches only on what happens in the fight, and it
   holds no code that works out something a fight can't change (the owner, 2026-12-22). A calculation whose inputs are
   all fixed is the compiler's; one with some fixed inputs has them folded together first. The prototype still
   multiplied fixed numbers at every hit: an operator's base ATK, ATK % and flat ATK; the enemy's defence and
   resistance; Stagger strength with the enemy's Stagger taken; the SP rate over the frame rate. *(The fresh reader of a
   branch looks for these by name.)* What a teammate gives is never folded in, for the whole fight or not: it is a buff the
   core has, so that a raise can name them (principle 7).
4. **No switches in the core.** The core plays one set of rules. An open reading is supported only where a simulation is
   compared under it, and then as other table values, not as a second path through the code. Any other is refused by name.
5. **One mechanism for one kind of thing.** One schedule, one buff store, one condition language, one place that sums a
   hit's modifiers. A second way to do something replaces the first in the same round or doesn't go in.

**What a fight's state is**

6. **Nothing is created while a fight plays.** Every number lives in the block and is changed in place. *(Test: no
   allocation per landing.)*
7. **Statistics are a feature, kept in one place.** Comparing teams is what the tool is for, so the core keeps the fight's
   statistics itself (the owner, 2026-12-22): one module, told by the rules what happened (a hit landed, SP or energy came
   or went, a buff began or ended, a press was made, waited or was given up), which adds it up. No rule ever reads it, so
   it can't change a fight, and the rules' own state holds nothing for it. *(Test: the same fight with and without it.)*
   - *In every run, the sums:* damage and hits by operator, skill kind and hit; the presses, with the rule each was for, and
     those given up. In fixed places, each fight by itself.
   - *On request, the record*, since it costs more (round 103 moved uptimes, Stagger and damage over time here, round 107 SP
     and energy by source: only a report on one list shows them, and searches play a hundred fights for each it asks for):
     the full list of hits and gains, for damage over time or a question about one moment; what there was to see between two
     presses, for uptimes ([looks](lean-core-stage3.md#3-statistics)); and
     with each hit every bonus that counted in it, its size and whose it was. That the core can give this is a requirement
     (the owner, 2026-12-22): it is what an operator's contribution is worked out from. The working out is a report's,
     outside the core, and no ordinary fight pays for it. What the compiler folds into one number is all the hitter's own
     (their build, the hit, the enemy), the base of their damage, so no credit needs its parts *(test: a made-up teammate's
     permanent buff)*.
   A statistic goes in when a report shows it, and out with the last report that did.
8. **A kept sum is a debt.** Something the core remembers instead of working out again is the likeliest place for a silent
   wrong number. Each is listed in one table with what makes it stale, is there because a measurement paid for it, and
   can be checked: a checking mode works every one out again at every hit and compares. *(Test, over every example team.)*

**How it stays right**

9. **Refuse, never approximate.** A kit feature the compiler doesn't know stops the run before the fight, naming the kit
   and the field. Whoever asked for the run is told in one line, with what to do instead (cli ruleruns.ts
   `CorePlayer.refuse`); no command falls back on the old engine.
10. **Simplify first, then port.** Porting reads every rule of the old engine closely, which is the chance to ask what it is
    for. A rule with a game source, a log or a test that needs it is ported. One without (an order nobody chose, a case no
    kit reaches, a difference far below what a player's timing does) is taken out of the old engine first, measured
    against the logs, and never ported. Numbers need to be right enough to compare teams, not equal to the last bit of an
    accident.
11. **The game is the target; the old engine is a tool for getting there** (the owner, 2026-12-22: it has a lot of
    inaccuracies left). Two checks, for two questions:
    - *Did we port what we meant to?* The comparison with the old engine, landing by landing and at the end, for every
      feature, and shown to fail when that feature's table is changed. A difference nobody meant is a bug.
    - *Is it right?* The logs. Their presses are played as simulations on both cores and each operator's damage is set
      against the log's (what `zmdlogs unaided` does today). The new core should come closer, never further away.

    So a rule known or found to be wrong isn't copied. Where the fix is known, it is made: in the old engine too when that
    is cheap, since its log check can then prove it; else in the new core alone, as a line under "Meant differences" with
    the evidence, and the comparison uses fights that don't meet it or stops there. A rule that only looks wrong is ported
    and goes on the list of doubts for the accuracy rounds. The core never gets a switch to imitate the old engine.
12. **One engine in the end.** Two copies of every rule are the opposite of simple; they are the price of moving safely.
    Every stage ends by deleting what it replaced. While both exist, a rule change goes into both in the same round.

**How the code is written**

The aim: someone who knows the game can open the file for a rule, read it once, and say whether it is right. The prototype
was written to be measured and fails this (one function of 2,178 lines; names like `cc`, `bo`, `z`; `side & 1024`; calls
with nine numbers in a row). Flat data is the design; code that is hard to read isn't part of it. A name, a named constant
and a comment cost nothing when a fight runs, and the compiler inlines a small function in a hot path.

- **Names are the game's words, written out.** `buffEnd[slot]`, `staggeredUntil`, `landHit`: the glossary's terms, and the
  old engine's name where a function does the same job. A short name only for a loop's index or a formula's symbol inside
  a few lines. A unit that isn't obvious is in the name (`delayFrames`).
- **No bare number means something.** Opcodes, flags, sentinels and slots are named constants declared once, in one file.
  "None" has one name and one value for each kind of id. An id is one kind of thing: no second meaning in its sign or its
  high bits.
- **A function does one thing, and its name says all of it.** A game rule is one function, and a landing reads as the list
  of its phases. A function that answers a question changes nothing; one that changes the state says so by its verb.
  *(Clippy: at most 40 lines of code and 5 parameters.)*
- **A file is one subsystem.** Statuses, buffs, SP and energy, clocks, casts, landings: each owns its part of the state,
  and only that file writes it: its fields are private. Others call its functions. Uses go one way, without cycles.
  *(The compiler holds the ownership; a test the 300 lines of code a file and the cycles.)*
- **Reading and writing the state looks the same everywhere.** One way to lay out a table, to take a row, to walk the
  active buffs, to add and remove. Someone who has read one subsystem can read them all.
- **Straight code before clever code.** Early returns instead of nesting, a plain loop instead of a trick, no assignment
  inside an expression, one statement a line. *(rustfmt, with lines of at most 120 characters.)* A trick for speed stays
  only with a comment giving what it saves, measured, and what the plain form would be.
- **Plain Rust.** Structs, enums, matches and functions. An enum rather than a number with a meaning, matched without a
  catch-all, so that a new kind shows every place that must know it. No `unsafe` but at the border to WebAssembly, no
  macros of our own, no traits or generics with one user, no lifetimes a reader has to work out. A reader who knows the
  game and TypeScript should be able to follow a rule.
- **Repeat it twice, share it the third time.** No helper, option or parameter for a caller that doesn't exist, and no
  layer that only passes a call on. Two rules that look alike but have different reasons in the game stay apart.
- **A comment says why.** Each rule's function has one or two lines: the game rule in plain words and where it comes from
  (table, wiki, log, in-game test). What the code does is the code's to say; what it used to do is the journal's, not a
  comment's. No round numbers and no log ids in the core.
- **The type checker works for us.** Ids of different kinds are different types where they cross a function's boundary, so
  a buff can't be passed as a skill. An index out of range or an impossible case stops the fight with what was wrong; it
  is never papered over with a default.
- **Dead code goes the day it dies.** Nothing commented out, no unused branch kept in case, no to-do without an owner in
  the open problems.
- **A rule is tested by its name.** Each rule has a small test on a synthetic kit, stating the rule in its title, beside
  the comparison of whole fights. The comparison says that something is wrong; the small test says what.

**Rules as tables, and rules as code** (the owner's question, 2026-12-22: a compiler for the game's rules, as for kits?)

- **What the game has as a table is a table here**, declared once in a form a person can read, and turned into constants
  and flat columns as the core is built: the order within a frame, which infliction meets
  which to make what, a status's durations and strength by level, which zones add and which multiply, what each phase of
  a landing reads. Where the old engine can read the same table, it does: one rule less written twice while both live.
- **The state is one plain struct** of the subsystems' structs, each of fixed size. That is its declaration: a branch is a
  copy of it, a fight's start a value of it, and nobody writes an offset.
- **The border has one description.** The compiled model that the kit compiler hands over is declared once, and a
  mismatch between the two languages is refused at load, by name. A fight's result comes back as its statistics; its
  landings and end state only when asked for (as text they cost more than the fight). Nothing calls across the border
  while a fight plays.
- **What the game has as a procedure is a plain function.** A kit language pays because about 150 kits say the same few
  things; a rule is said once. A language able to say every rule would be a programming language of our own, with its own
  bugs, no type checker and no debugger. Rust's compiler makes readable functions fast.
- **One core for every team**, never code made for one: building Rust takes seconds, and a gear search tries a new build
  every fraction of one (it may not get slower, the owner, 2026-12-22). What such code would have baked in is in the
  compiled model: the core reads fixed facts only from there and works none of them out.

Every change here has its plan and its code reviewed by someone who didn't write it ([review.md](../review.md)), and what
the reader had to puzzle over is rewritten, not explained. If a rule here costs speed that `bench` can show, readable wins below a tenth;
above that the exception is written down.

**How it stays small**

13. **Size is a number we watch.** A test holds ceilings: the core's lines of code (comments left out), its opcodes and its
    state fields. They start at what the first stage needs and rise only in a commit of their own that says what was tried
    instead. The aim for the finished core is under half of today's timeline code (about 9,000 lines).
    A ceiling is met by simpler rules, never by denser lines or shorter names.
14. **Speed is one too.** Each round quotes the µs per landing of the reference fight, before and after. A slower core needs
    a reason; a faster one that is harder to read needs a better one.
15. **Every stage ends with a round that only removes.** What two features share, what nothing uses, what the compiler
    could decide.

**Many copies at once**

16. **Any number of processes and workers play side by side** (the owner, 2026-12-22). Each has a core of its own and shares
    nothing it changes. A run only reads files others read too and never waits for another run; what it keeps for later
    ones it writes whole, under a name of its content, and puts in place by a rename. No lock, neither in `packages/lean`
    nor in a command that plays on it. The one wait: a core whose files changed is built once in a checkout, and whoever
    needs it there meanwhile waits for that build (cargo's own lock, some 35 s), since two builds of the same thing would
    each take longer. Other checkouts build theirs beside it, or find it built. *(Test: four processes at once, and no lock
    in the package.)* A search's own threads (src/pool.ts, round 170) share two counters with the thread that asked and
    with nobody else; it waits for them as it would for its own core.

A round that must break one of these writes down which, why, and what would let it be undone, here under "Exceptions".

### Exceptions

- **Principle 6's test** (no allocation per landing). In the prototype an allocation meant garbage for V8 to collect. The
  Rust core collects nothing, and a trigger's short list of who acts is a small vector that goes at once; as bits in a
  number it was no faster. The test asks what matters now: nothing of the fight's state is created while it plays, and the
  core's memory is as large after hundreds of fights as after the first.

### Meant differences from the old engine

Things of the old engine that were left out as they have no meaning in the game; none shows in our fights:

- **SP is a plain sum.** The old engine rounds it to fifteenths so that sums of small gains come out even; here a cost
  missed by less than a billionth is paid.
- **A jump judged late** is skipped only when the cast has come past it, not also when one of its hits has landed.
- **A buff used up keeps its place** among those given; the old engine moves it to the end with a new start.
- **A food lasts the whole fight**, as every one in the data lasts as long as the fights we play. The old engine's is over
  on the fight's last frame, where a hit can still land; `random` plays shorter fights. A fight longer than a food is
  refused.

Moments the core reads otherwise, found by fights of made-up kits (`random --made-up`; the seeds that differ by them are
scripts/lean-made-up.ts `MEANT`, each with the hash of its differences, and no failure as long as they stay those):

- **What a hit gives before its damage** counts for its Lift, Knock Down or Crush on a Solidified enemy as on any other. The
  old engine leaves it out there, with what the Shatter's triggers give the attacker. Those come after the status in the
  core, so a debuff they put on the enemy doesn't count for it either; in the old engine it does.
- **The Arts Intensity of a status** that Electrification, Corrosion and Breach keep and the one behind a status's own
  damage are read at different moments, where what the hit sets off changes it in between.
- **The ATK of Combustion's next tick** and a buff to ATK that asks for the enemy's infliction or status: Yvonne's asks for
  them, but for Crit DMG; no kit has one to ATK.
- **A Lift on a hit that itself uses up the Solidification** still sees it. No kit has such a hit.
- **What a buff is worth** is read as it is given, after what the triggers before it on the same event did, as its layers
  and every other action's numbers are. The old engine reads it as the event happened, and so does the game where a buff
  is made in the event's own handler (Grizzled Edge's). Three kits read the fight for it: Gilberta's field (the enemy's
  Vulnerable), Grizzled Edge (Susceptible or Staggered) and Sundered Prince (who is controlled). No kit has a trigger
  before them on their event that changes what they read; the first that does changes the core. That would need every
  trigger's worth kept from the moment its condition is judged, also over a trigger's delay. Made-up fights differ by it
  (`random --made-up --applying`).
- **An infliction of the enemy's own element** that a trigger applies is tried for each element in turn. Where it sets off a
  reaction that leaves an infliction of another element, that one is inflicted too. No kit's trigger does (seed 1717).
- **Two triggers on one stack, the first of which takes from it:** the core judges all of them before any acts, as it does
  every condition; the old engine judges the second by what the first left, which fits the game's data better: one handler
  there checks the count and lowers it. No kit has two at once (Arclight's and Pogranichnik's two are one for each
  potential); the first that does changes the core.
- **When a teammate is free whose skill jumped past the frame that frees them, and is held only after that:** the core
  takes the frame of the jump. The old engine takes none before the skill's start, which the hold has moved past the jump
  (timing.ts `exclusiveUntil`). The core is right: the skill had come to it. Seen on a skill whose trigger stops it on
  its first frame, and on one pressed inside a teammate's stop beside a second stop, 13 frames (`--made-up --paths`). No
  kit has a skill with both; the second takes a press on a frame on which nobody could press.
- **A way on whose first frame a jump skipped**, the stop beginning on the jump's frame: the core lets the player go over
  where the jump lands, once the stop is over; so does the old engine's gate, but its player by events doesn't look there
  and presses later (docs/open-problems.md "Known model errors" 6). The made-up fights compare with its player on every
  frame.
- **SP below nothing** comes only of presses made without the SP for them, which no gate lets through. An ultimate then
  counts as one that spent natural SP, and the old engine gives the energy for that before it empties the gauge, the core
  after (`--made-up --paths`). Neither means anything.
- **Other things without a meaning:** a combo pressed though its cooldown has long to go starts a new one in the old
  engine, while the core keeps the later of the two ends. A combo window for as long as a buff that is over already stays
  in the old engine's state, never open. Where two instances of a buff end on one frame, their one event comes at the
  first's place among the frame's ends in the old engine, at the last's in the core.
- **A trigger with `maxCount` and `cooldownPer`** acts so often for each operator in the old engine, so often in all in the
  core. No kit has both.

Found in round 150, when the made-up kits got more of a trigger's options, and **not judged yet**: nothing we have says
which of the two is right, and no kit we have comes to the first two.

- **Which skill is behind what a teammate's trigger set off.** a's trigger answers b's ultimate hit with an infliction, and
  b's own trigger answers that infliction with Vulnerable. In the old engine b's ultimate is behind the Vulnerable, in the
  core no skill is, so b's trigger on it with `fromKinds: ["ultimate"]` acts in one and one with `["none"]` in the other.
  Many weapons ask for the kind, but no kit answers a status a teammate applied with one of its own.
- **Combustion's last tick,** which comes on the frame Combustion ends. Where a trigger applies something to the enemy
  earlier on that frame, the old engine ends Combustion there and the tick is lost; the core still has it. Smallest: a
  forced Combustion of level 1 at frame 5, a forced burst whose damage comes on frame 305, and a trigger that answers a
  burst with Vulnerable. No kit applies anything on a burst or a buff's tick or end.
- **A reaction on the hit that empties the Stagger bar.** The hit applies an infliction that reacts and then a Knock Down
  whose own Stagger empties the bar: the reaction's damage has the Staggered enemy's ×1.3 in the core and not in the old
  engine. Smallest: Cryo and all but the last of the bar (270 to 275 of 300) by one hit, Nature and a forced Knock Down by
  the next (seed 1929). Of our kits only Antal's combo applies statuses of both sorts, and one or the other.

## The migration

A round may be one agent or several. Each stage is merged on its own, and the old engine plays everything until stage 3.

| stage | what | done when |
|---|---|---|
| 1. Foundation (round 90: done) | the package (`packages/lean`): the compiler in TypeScript, the core and the player that follows a rule list in Rust, split by subsystem, one core playing any team it is given at full speed, the comparison and the tests of the principles above | the prototype's folder is gone, and the example teams it supports compare equal in the suite |
| 2. Every kit (rounds 96 and 100: done; dives come with the first list for Tangtang) | the common features first (trigger cooldowns, a hit's conditions, stacks, all four reactions, forced ones, the physical statuses), then those of one or two kits; crit modes, dives, dodges, food, enemy attacks | every kept kit and the logs' presses, played as simulations, compare equal on both engines, or are refused for a reason written here |
| 3. In use ([the plan](lean-core-stage3.md)) | rule lists, the example checks, every statistic today's reports show, contribution and the gear loop play on it; what it can't play is refused by name | `efsim rules` and `gear-loop` use it by default; what they used of the old engine is deleted |
| 4. The searches | the guided search's analysis (gone in [round 113](rules.md#what-a-guided-search-tries-round-113), nothing of it moved), the rollouts ([done](rules.md#rollouts-on-the-lean-core-round-111), round 111), the tree search | the planning code no longer reads old engine states, and those are deleted |
| 5. One engine? ([decided in round 138: no](lean-core-stage5.md)) | the log check on the lean core, through a driver of its own, beside the old check | one round side by side, then a decision by numbers written down before it: the two didn't come out equal, so the old engine stays for the log check |

From stage 2 on, each stage also reports how close the new core comes to the logs beside the old engine, and "compare equal"
above means equal but for the meant differences.

Stage 5 is answered. The finest check against the game, hit by hit, should judge the core we use, and with two engines every
rule is written twice; so round 138 played every kept log on the core, beside the old check. The core comes to fewer hits
exactly, by more than was allowed ([the numbers, why both stay, what would reopen it](lean-core-stage5.md)). `efsim zmdlogs
core` stays, a second check of the core beside `lean.ts match`.

## What there is

`packages/lean` (`@efsim/lean`) since round 90. `node scripts/lean.ts` has its commands (`--help`), a question each:

- Does it play as the engine does? `match` a team over seeds, `builds` its operators in other weapons and sets, `random`
  a team by rule lists nobody wrote; with `--teams` the teams are made too, of whatever plays, `--kits <name>,…` those
  with a new kit in them; with `--made-up` the kits themselves are made, and what their hits do to the enemy (with
  `--control`, whom the player controls and what their attack button is). Read its last line: what the fights had, so
  that 300 equal ones without a single change of control aren't taken for a proof of that rule.
- Does a change of the kit compiler that is to change nothing change nothing? `models --against <ref>`: the compiled fights
  and names, or the refusals, of both commits' compilers as text, for the examples, the census' teams, random teams and
  made-up kits. `--lists 200` is the proof for a merge (1674 teams, two or three minutes), fewer are for between two steps.
- Does a change of the core or the player that is to change nothing change nothing? `same --against <ref>`: every landing,
  gain and press of both commits' fights, exactly equal, over the example teams, `builds`' ones, random lists and made-up
  kits (546 fights, a minute); a changed rule sees which fights it reaches and in what. A field only one of the two tells is
  no difference: its line "not compared" names it with the number of fights, and of those where it isn't empty: they
  are the ones a new field says something of. The made-up kits are the ones that
  notice a rule no example team has: tests/slow/lean-same.test.ts takes one out.
- What is missing? `census` by feature, `--with` for what a feature would free.
- Does a test hold this rule? `break <file.rs>:<line or text>` takes it out on a copy, names the tests that notice, and
  says what holds it: a rule's test, a comparison only (an example list's next edit may drop that) or nothing. The tests
  have to pass with nothing broken first.
- What does it cost? `speed --against <ref>,…`: compiling a team, a rule run and its presses alone, a run and a landing,
  each commit against all before it. `sizes` against the ceilings, `build`, `lint`.

| part | what |
|---|---|
| `src/compiler/` | the kit compiler: a team → the compiled fight; refuses by name (`gaps.ts`) |
| `core/` | the core, a Rust crate: the rules, the gates of a press, the player |
| `src/core.ts` | loads a compiled fight and plays seeds of it from a given energy, by a rule list or a list of presses |
| `src/build.ts` | builds the core when its files changed, as it plays or with its own checks on; kept by its files' hash in the main checkout's node_modules/.cache/efsim/lean, where every worktree and copy finds it, never committed |
| `src/rulefight.ts` | a team's fights by rule lists, as a report asks for them: compiled once for whatever energy its runs start with, each run's numbers with names in place of the core's, and the check for a cut ultimate |
| `src/rollouts.ts` | what other decisions along a list's own fight would have brought, for the guided search |
| `src/comparison.ts` | the same fight on both engines, every difference in words |

**The core's files**, each using only those above it (the groups of `lib.rs`; a test holds the order):

| files | what they hold |
|---|---|
| `ids`, `kinds`, `time`, `zones` | numbers of things, words, frames and clocks that stand still, a hit's zones |
| `model`, `listeners` | the compiled fight, read-only: the one description of what crosses the border |
| `events` | what happened, one queue |
| `acting`, `attacks`, `schedule`, `buffs`, `random`, `resources`, `stagger`, `statuses`, `stops`, `windows`, `statistics` | the state, a subsystem each, its fields private; each moves its own timers |
| `fight` | the state together |
| `conditions`, `damage`, `holds` | what a kit's conditions and values are now; a hit's number; whose timers a stop holds |
| `afflict`, `giving` | statuses; buffs, SP, energy and cooldowns |
| `casts` | a cast and its path, which only notes its events, so that a trigger can cast |
| `status_damage`, `landing`, `triggers` | what applying statuses does, whoever applies them, and their damage; a hit's phases; who acts on an event, each deed a call into its subsystem's file. Landings and triggers set each other off: the one circle |
| `gates` | what a press waits for |
| `looks` | what there is to see of a fight, for a report that asks |
| `teammates`, `play` | a teammate's own attacks; whatever comes next, in its order |
| `rules`, `noticing`, `player` | a rule list; what the player has noticed; what he presses |
| `tries` | other decisions at moments of a fight by rules, each played on with copies of the fight and the player |
| `border` | what Node calls |

A rule is a function `(model: &Model, fight: &mut Fight, …)`, and `fight.now` is the frame. Where a new kind of thing
comes in (a condition, a value, a deed, an event, an application), it is a variant of its enum, in its place by the
alphabet, and the compiler of Rust names every place that must know it. In the kit compiler each kind of a trigger's
action is one function, listed in triggers.ts: those that give or take in giving.ts, the others in acting.ts.

**What the kit compiler asks only once** (round 109). A gear search compiles a team for every candidate, so the compiler
looks for a part where it was filed, not through all of them; everything is filed anew for each compile, and nothing is
kept from one to the next.

- *Who hears an event* (listeners.ts): an event asks the triggers that wait for its type, by the engine's own list of
  those (`onEventTypes`), not all of them. The answer is the engine's (`eventMatches`, `causeMatches`). Filing them by the
  skill, buff or status they name as well saved half a millisecond more and was taken out: the names are a second copy of
  what the engine matches, and a trigger filed under a wrong one is missed without a word.
- *A damage class* (classes.ts): an equal one is found by its text, and an operator's panel is read once for all of theirs.
- *What gives a buff* (buffs.ts) comes from one walk over the kit.

What it takes now, and what is left of it: "Speed" below.

**To add a feature**, in one commit with its test:

1. `node scripts/lean.ts census --with "<its words>",…`: the kits that would play then, and what the others still lack.
   Every kind, field and flag needs a kit of the game that uses it (tests/lean-principles.test.ts).
2. The rule in the core: its variant or field in `model/`, its function in the subsystem's file. Only what the fight
   changes; the compiler works out the rest. What a cue, a gate or a condition reads and time alone changes has its moment
   in noticing.rs `next_change` too ("Kept values" below). A new field of the state has its words in comparison.ts
   (`engineWords`, `coreWords`), or no comparison sees it.
3. The kit compiler: a line in its table (`DEEDS` in triggers.ts, `FIELDS` in expressions.ts) or in place of its refusal.
   Whatever a kit writes and nothing reads stays refused: an object is taken apart with `gaps.rest` for what is left.
4. A small test on a made-up kit whose title is the rule (`play`, `press` or `follow`), in tests/lean-rules.test.ts or a
   file beside it, with its import in tests/slow/lean-mutations.test.ts and `builtCore("checked")` at its top level. A rule
   of frames is played over a small `grid` of its own numbers too, each before, at, inside and after the others: 180 such
   fights had an error that 10,509 random ones missed.
5. Its line in the kits made up at random (`Maker` in scripts/lean-made-up.ts, or lean-made-up-paths.ts), so that it meets
   the others: `random --made-up`, which says at its end what the fights had. A new line deals every seed another kit, so
   the seeds of `MEANT` have to be found again (it names each one's key, and the known difference it comes of if there is
   one); an option of a trigger goes in lean-made-up-options.ts, where it changes one fight in ten.
6. `node scripts/lean.ts break` on each line of the new rule that decides something, and the mutation test on its new
   entries (`EFSIM_LEAN_PLACES`, in tests/slow/lean-mutations.test.ts's header). Then `lint`, `match`, `builds`, and once a
   kit plays with it `random --kits "<the kit>"`. rustfmt sorts a new `mod` line of lib.rs inside its group, so a file's
   place in the order is its group.
7. `same --against <base>`: no fight without the feature is another.
8. What it costs a fight without it: `node scripts/probes/speed/lean-instructions.ts <base>`, exact, a minute or two, after
   each feature and not once at a stage's end. And `sizes`: a ceiling it passes is raised in the same commit, with what was
   tried instead ("Sizes" below).

As long as there are two engines a changed rule of the old one goes into the lean core in the same round, or the lean core refuses it.

**Sizes** (principle 13; `node scripts/lean.ts sizes`), each its own ceiling: what a feature adds is paid for by what it
makes needless, or the commit that raises the ceiling says what was tried instead.

| lines of code | kinds of condition, value, deed and so on | state fields | lines of the largest file |
|---|---|---|---|
| 5510 | 117 | 138 | 300 |

The lines were 4829 until `diagnose`'s tables came from the core (round 107), which deleted the old engine's frame by frame
reading for them. Less was tried: the sums of SP and energy went, and one look a press replaced a beginning and an end told by
every rule that makes one ([why](lean-core-stage3.md#3-statistics)). From 4977 and 112 kinds they went up for contribution
(round 107): the kinds are the five things that raise a hit (a buff, three statuses, the Stagger), the lines what the enemy
suffered and by whom. Less was tried: without the names the report would tell a Breach from an Electrification by the zone
and the hit's element, a rule of the core written a second time; and who made each stack is worked out in the report, not
kept by the core. The last line says of an energy gain whether the efficiency is in it: Arcane's Cluster Strike gives some
of either kind in one trigger. They were 5069 until the guided search's rollouts came (round 111,
[how](rules.md#rollouts-on-the-lean-core-round-111)): 109 lines, of which 13 tell the cues of each
moment: the rollouts' edits are made of them. Tried instead: a branch played from the fight's start, which needs as many lines and four times the CPU; the
cues from what the list's own run notes before each press, which has no rule that is looked at and never followed. They were
5178 until the player looked at the gauges while no combo is wanted (round 119): ten lines, for since when that is so, the
second delay it gives a gauge, and that a combo's own wait is watched. Tried instead
([why not](rules.md#where-the-player-looks-round-119-2026-12-24)): whether SP is the last thing a rule lacks and whether what
each thing was seen as is remembered, both longer and no better; without the gauge's own delay as the longest it takes, two
lines less, some lists stop. They were 5212 and 129 until a logged fight could be watched (round 138,
[what each input means](lean-core-stage5.md)): what was seen of a fight is said to the core, and the rules it replaces are
passed by. The things said were cut again to those a log needs (5545 lines before). The state fields are what such a fight remembers: the path and the last seen frame of a cast, a hit's crit and
place, the options seen, the enemy's HP and who ends a Stagger. Less was tried: a cast that is cut short without the frame a
seen hit had brought it to loses what its triggers do before that hit, and a second player that places hits by itself would
have needed a copy of the cast. They were 5496 and 137 until a status's own crit could be heard (round 142): fourteen lines
and the crit an event carries. Tried instead: the crit as an event of its own, one kind and as many lines more, and in
another order than the old engine's wherever another trigger hears the same status. They were 5510 until a fight could end
with its first Stagger (round 171, [what for](rules.md#a-fight-with-one-stagger)): eight lines, for the flag (`ends_with_stagger`, one of the
compiled fight, since it is the same all fight long), the frame the Stagger is over, and a try's damage with the frame it was told at, for a branch whose
Stagger came sooner. Tried instead: cutting the fight's damage at the Stagger's end in TypeScript, which needs every landing told and plays
the rest of each fight for nothing.

About a tenth of the lines is the player and his rule list. A file that comes near 300 is to split, not to grow. The compiler
and the comparison, TypeScript, have no ceiling: a table that grows by a line a feature is what they are for.

**Libraries**: `serde` (reads and writes the structs), `serde_json` (the text; `float_roundtrip`: a number arrives as it
was sent), `serde_path_to_error` (says where in the compiled fight a mismatch sits). At the border alone.

**Kept values** (principle 8):

| what | where | stale when | what it saves |
|---|---|---|---|
| the frame until which nothing happens and no cue changes, so that the player needn't look | player.rs `play_to` | something happens or he presses: it is made again on that frame; what time alone changes is in it, each owner naming its next moment (noticing.rs `next_change`) | a third of a rule run |

*The check:* a second build of the core, cargo's profile `checked`, has its debug assertions on. There the player looks on the
frames he could leave out too, and the fight stops where a cue is another. Whatever compares the core with the engine plays on
that build (`ComparedFight`, `playBoth`: `match`, `builds`, `random`, the rules' tests), so a moment somebody forgot is found
by whatever fight has it. The example teams' fights alone don't have them all: a cooldown that a buff speeds up shows only in
a rule's test. Speed is measured on the other build.

A damage class's zones are not kept but summed at every landing: keeping them is worth less than a tenth of a rule run.

**Speed** (`node scripts/lean.ts speed --against <ref>,…`). 300 s of examples/si-mimino-rossi-akekuri, the machine loaded,
the three in turn (30 rounds of 8 seeds; in brackets the 95% interval; the first commit's rules gave 3014 landings a fight,
the others' 2763):

| | a rule run | a landing of it | its presses alone |
|---|---|---|---|
| before stage 2 (f5541ac2) | 9.5 ms | 3.14 µs | 3.8 ms |
| with every kit and the player who notices (6b07f356) | 14.4 ms | 5.23 µs | 4.3 ms |
| after the removing round | 9.5 ms | 3.44 µs | 4.3 ms |
| against 6b07f356 | ×0.65 (0.61 to 0.70) | the same | ×1.01 (0.98 to 1.05) |
| against f5541ac2 | ×0.97 (0.91 to 1.04) | ×1.06 (0.99 to 1.13) | ×1.14 (1.09 to 1.18) |

Only numbers of one table compare: another hour's load moves them all. A cost of each frame shows in a run's time, whatever
the fights' landings, so a landing's alone misleads where the rules gave fewer of them.

One core serves any number of teams at one team's speed. It has no warm-up; what a new team costs is its compiling and the
handing over. Compiling, CPU of one process, before round 109 (e0d030ed) and after, in turn under the lock (medians; in
brackets the 95% interval of the pairs' ratio):

| | si-gilberta-rossi-akekuri | typhoeus-arcane-liino-kay |
|---|---|---|
| the same team again | 17.7 → 5.2 ms, ×0.30 (0.28 to 0.32) | 24.5 → 7.4 ms, ×0.30 (0.28 to 0.32) |
| another piece of gear each time | 16.0 → 4.5 ms, ×0.30 (0.28 to 0.32) | 24.7 → 7.3 ms, ×0.30 (0.28 to 0.32) |
| the first in a process | 78 → 31 ms, ×0.38 (0.37 to 0.39) | 108 → 41 ms, ×0.38 (0.37 to 0.40) |

What is left has no one cause: some 80 hits, 50 skills, 50 buffs and 100 triggers at 4 to 10 µs each, the 950 events' tables
about a millisecond, garbage collection a tenth. Reading the finished fight back from its JSON takes 0.8 ms, so an object of
this size isn't made in much less. Between fights a compile costs about twice as much as in a row: 10 and 15 ms where it took
25 and 37. With handing the fight over, a new team is then 24 and 26% of a gear candidate played on 6 seeds (37 and 39%
before), 11 and 12% on 16 seeds and 5 and 6% of a rules report's 48.

*The hand-over* (round 109): the core reads plainly, keeping track of the place only for a text that didn't fit (border.rs
`asked`): a load of the Typhoeus team takes ×0.70 (0.57 to 0.87; 3.3 to 2.1 ms), the Gilberta team's change (2.5 to 2.1) is
inside the noise.

*Both starts are one compiled fight* (round 115), which gains no measurable time in today's commands: it is there because a
team's fight is one thing then, and says less. The energy a fight starts with goes with each play (border.rs `Order`,
compile.ts `energyAtStart`), not with the team. A new team played on 6 seeds from both starts takes ×0.83 (0.77 to 0.90;
Typhoeus team, 194 to 169 ms) and ×0.84 (0.79 to 0.89; Gilberta team, 146 to 130 ms); only there does it save time, and the
commands of today hardly do that:

| casual | compiling and handing over, of all CPU before | compiled fights, before → after | CPU of the command |
|---|---|---|---|
| `gear --rules --passes 1` | 9 and 10% | 348 → 344, 354 → 349 | ×0.98 (0.96 to 1.01), ×1.00 (0.96 to 1.05): undecided |
| `rules` report | 3% | 3 → 2 | not measured: at most 1.5% |
| `rules --guided --rounds 2` | 0.6% of the main thread | | ×1.01 (0.96 to 1.07): undecided |

A gear step plays the other start only to decide on a finalist; the guided search keeps its team.

*One core for all fights of a process*, loaded anew when another plays, isn't worth it either (rounds 109 and 115,
[diff](../tried/2026-12-24-one-running-core.diff)): a gear step ×0.97 (0.95 to 1.00) and ×0.99 (0.96 to 1.02), a guided
search ×0.98 (0.90 to 1.07), a candidate from both starts ×0.99 (0.95 to 1.03) and ×1.01 (0.97 to 1.05).

*Two stages, not built* (round 109): the kits first, a candidate's gear after. A piece of the same set changes only the
panel and what reads it, by estimate 0.7 to 1 ms in place of 4; round 108 counted what that saves a gear step: 0.7 of 17 s.
A piece of another set, or a weapon, changes triggers and buffs. The skills with their hits, the listeners and the other
operators' triggers and buffs, about half of a compile by its steps, say the same then, but by other numbers: parts
are numbered through the team, and an operator's gear stands with their kit. Numbering a changed item's parts last would
keep the numbers, but the number is also the order in which triggers act on one event and the hits' classes are found, so
fights would change; and a value that reads the panel is folded into hits and triggers alike.

`efsim rules` with one list (15 runs, 5 of them checked) takes 1.9 s
where it took 10, and 32 seeds (96 runs) 2.6 s; 0.9 of both is loading the code, before anything is played. Loading only the
modules of the command that was asked for would save 0.1 of that, so nothing does (round 103).

The statistics cost a rule run less than the measurement can tell, so
there is no switch for them. Over half of a rule run is still the player, who decides on every frame what he presses: the
attack button is asked on each (gates.rs `can_start` asks first what mostly says no).

### How it is checked

| test | what it holds |
|---|---|
| tests/lean-principles.test.ts | no ids of kits in the core; uses go one way; no rule reads the statistics, and a fight is the same with and without them; the ceilings; every kind, optional field and flag used by a kept kit; every state field read; memory level over hundreds of fights; seeds, teams and processes don't touch each other |
| tests/lean-comparison.test.ts, tests/slow/lean-comparison.test.ts, tests/slow/lean-builds.test.ts | whole fights against the engine: each landing's frame, hit, cast and crit exactly, its damage within 1e-9 (the worst so far 7e-16: the order of sums), the state at the end and at frames between, the player's presses and report; the example team from both starts, and its about 125 other builds, every weapon and set that plays among them; and each example written as a rotation, by its presses |
| tests/lean-rules.test.ts, tests/lean-player.test.ts | a rule each, of the fight and of the player, on made-up kits both engines play (`play`, `press`, `follow` in tests/helpers/lean-rules.ts) |
| tests/lean-rulefight.test.ts | what a report reads of a run (`src/rulefight.ts`) against the old engine's, and which presses cut an ultimate's buff short |
| tests/slow/lean-same.test.ts | that `same --against` notices a rule taken out of the core in a copy |
| tests/lean-stagger-fight.test.ts | a fight that ends with its first Stagger, on made-up kits counted by hand: its last frame, its damage, a branch's own end |
| tests/lean-tries.test.ts | other decisions tried along a fight, on made-up kits counted by hand; on two example fights, a branch with nothing else done is the fight itself, and a try alone the same as among others |
| tests/slow/lean-random-lists.test.ts | 60 rule lists made at random (scripts/lean-random.ts), as far as the core knows what is in them, followed by both; what the hits of made-up kits do to the enemy |
| tests/lean-made-up-fights.test.ts | 600 fights of made-up kits (scripts/lean-made-up.ts): who acts when, jumps, stops and channels among it, and whom the player controls. `npm run lint:changed` runs it for a changed timing rule |
| tests/lean-border.test.ts | what is refused and in which words, a field nobody knows in every kind of object of a kit, a scenario and a rule list among it; a stopped fight's reason; that nothing a teammate gives is in an operator's own numbers |
| tests/slow/lean-mutations.test.ts | each kind of entry of the compiled fight and of the rule list changed: another fight, or the entry is on the list of what no fight shows, with why. The made-up fights show two of three of them; the example team's fight is asked for the rest. An entry no fight shows is told with the first test whose fight has it; `EFSIM_LEAN_PLACES` asks for some places alone, the listed ones too, and names those with no other value to try |


What they can't hold: that a rule both engines have is the game's (the logs, from stage 2 on), and the rules only a
refused kit would meet.

## The player

He follows a list as [rules.md "Noticing"](rules.md#noticing-round-93-2026-12-22) says: a change is noticed a delay
later, a press is called for while one of its rules holds, one draw says how attentive he is meanwhile, and a rule is
followed once, by what he has noticed, some rule for its press asks for it: the first in the list that holds.

**What the compiler folds** (`compiler/rules.ts`)

- *Things*: each condition the rules read and each button they press, once, with its cue and its table of delays; a range
  is two things, its thresholds. A thing the player looks at anew after a press (that press's button) names the press.
  What is one thing, and of which class, is said once, by the engine: planning/noticing.ts `readThings`, which both
  call and the compiler keeps when the old driver goes.
- *Rules*: `not` pushed inwards and `any` outwards, so that a rule needs everything of one of some lists of things, each
  there or away. Two loops in the core instead of a tree. The rule's button is on each of its lists. A cue with more than
  32 such lists is refused by name; the example lists' rules have at most two, and at most six things.
- *Presses*: which rules begin with it; the stream of its counts' draws.
- *Delays*: per class a table, the share of draws that take no longer than so many frames (15 s at most, 450 numbers; only
  for classes the list reads). A thing names two: its class's, and the one that counts from when no combo is called for,
  a gauge's the icon's ([where the player looks](rules.md#where-the-player-looks-round-119-2026-12-24)); every other thing
  names its own twice. "Noticed" is then one look-up, `draw < shares[frames since the change]`: no logarithm and
  no search in the core. A wait counted in the head is such a table too, of the frames since the press it counts from.
  The engine's player reads the same tables (policyplayer.ts makes them), so no draw can round differently on the two
  sides: with its approximation of the normal quantile there and one of the distribution here, 2 draws in 100,000 would.

**What the player keeps in a fight**, in a file of its own beside `player.rs` (`noticing.rs`): per thing whether it is so
(or so, but its combo still behind an older icon) and the frame that changed, if there is something left to notice; per
press the draw it is called for with, when it was last made and the Final Strikes since one of its rules was followed;
whether his own skill has just changed things; since when no rule calls for a combo, so that he looks at the gauges. It
is made with the fight, never grows, and is no part of `Fight`: the rules above it can't name it.

**Whom he controls** is the fight's to know (acting.rs). The attack button is theirs, and a Final Strike counts whoever's it
is. When a teammate's ultimate took control he takes his own operator back before he looks at anything else, without a
delay: as soon as that ultimate can be cut short and its operator's attack button is an ordinary attack again (gates.rs
`swaps_back`; the engine's policy.ts `swapBack`).

**`tight`** is no profile but the player with no profile given: nine frames, half as many or more by the draw, for
whatever he notices (the default of the engine's rule runs until round 98 makes it one).

**When he looks**: on a frame on which something happened, after his own press, and when time alone changes something: a
cooldown, a window, a status or a Stagger ends, SP reaches a cost or a number a rule names, a wait counted in the head is over.
Three frames of four have none of it. A look costs each thing's cue once and for each rule a look at its first missing
thing. What he presses is decided on every frame: that asks the tables of delays, one number a thing, and only of a rule that
holds while its press waits, and the attack button.

**The draws** are the engine's, by the same keys: a call by the seed and the frame it begins on, one stream for all
presses, so two called for together are noticed together; a count by its press and that press's frame; a missed ring by
its skill and how often it was cast.

**Simpler, and why not**: working the delays out in the core (five numbers a class instead of a table) means a bisection
over two distribution functions for each draw and class (6 µs in the engine), and the rounding above. Each rule
noticed by itself, as before round 93, plays a list worded otherwise otherwise.

## Settled rules

What the core does that its tables don't say, with where the engine does it and what settles it. "Mechanics" is
[combat-mechanics.md](../combat-mechanics.md), whose tags give the logs; a name in `code` alone is an engine reading, its
evidence in [assumptions.md](assumptions.md). The order of one frame is in [timeline.md "Order within a
frame"](timeline.md#order-within-a-frame), a landing's phases in ["A landing's phases"](timeline.md#a-landings-phases).

**A landing**

| rule | in the engine | settled by |
|---|---|---|
| Inflictions, reactions and controls come before the hit's damage; the hit's own buffs that act before it too | landing.ts landHit | data (the actions' order), Mechanics 8.4 |
| Triggers on an infliction act before the ones on the reaction it becomes | landing.ts landHit | logs: Arcane's Corrosion with Solemn Phalanx |
| A reaction's own damage has the attacker's side of the moment, but its DMG bonus from before the triggers on the reaction; Corrosion's own is all as before them, the enemy's side too | landing.ts reactionHitSide, recordStatus | logs: Wulfgard's Combustion, Perlica's Electrification, Corrosion |
| A Lift's damage, and what it sets off, comes before the hit's | `status-hit-order` | data and logs |
| A Lift that Shatters still sees the Solidification, and nothing of what the Shatter's triggers give | landing.ts landHit | logs: Estella's combo, 5 of 5 |
| A burst's own triggers act before its damage | landing.ts landBurstOn | data (abilityEvent 127), logs |
| A tick of Combustion takes the ATK of the tick before; all else is read as it lands | `combustion-snapshot`, `combustion-snapshot-zones` | logs |
| Combustion's last tick comes on the frame it ends, a burst on that frame or not | status.ts withDueTicks | logs count 10 ticks |
| A Lift's or Knock Down's own Stagger comes right after its damage, before what it sets off and before the hit's damage; the hit's own after the statuses' damage; a hit and the reaction it makes are one blow; a Staggered enemy takes none | landing.ts dealStatusStagger, resources.ts dealPoise | logs (the bar), Mechanics 5 |
| A hit triggers others with its crit, and so does a status whose own damage crits, together with what else hears that status: after a hit's own triggers, but a Lift's, Knock Down's or Crush's before the hit. It is rolled only where somebody hears it | landing.ts recordStatus, events.ts statusCritMatches | data (abilityEvent 44), logs; that a reaction's comes after the hit's own is **a choice**: no log shows it |
| Damage read from an event (a recorded burst) is raised by nothing and recorded by nothing | landing.ts | logs |
| What a hit sets off acts once the hit is over, its events in the order: the hit, statuses, Stagger, SP | landing.ts landHit, actions.ts runTriggers | **no reason found** for the order of these four |

**Buffs**

| rule | in the engine | settled by |
|---|---|---|
| Of a stack group the highest priority counts, of equals the last given | buffs.ts | data, Mechanics 8.1 |
| Over its limit the oldest layer goes; on a shared timer each new one starts all again | buffs.ts applyBuff | data |
| A layer pushed out that way tells nobody it ended | buffs.ts applyBuff | **no reason found** |
| A cast that uses a buff up keeps it for its own hits alone, to the last one, however late | casting.ts settleCastBuffs | logs, Mechanics 8.3 |
| It is over the frame after that hit, so what the hit sets off still has it | casting.ts settleCastBuffs | test of the engine; the game's buff goes by its cast's id |
| A battle skill or ultimate takes every Link | casting.ts castSkill | logs, Mechanics 7.6 |
| A ticking buff's first tick doesn't have the buff, its last comes on the frame it ends | advance.ts | logs, Mechanics 8.3 |
| A buff given while a stop runs waits for the rest of it, a combo's own caster's too | `buff-in-stop` | logs |

**The enemy's statuses**

| rule | in the engine | settled by |
|---|---|---|
| The same element stacks to 4 and bursts; another uses the infliction up for its own reaction, at the level of its stacks | status.ts applyToEnemy | Mechanics 3.1, 3.2 |
| What is made while a stop runs waits for the rest of it | clock.ts heldFromNow | logs for the reactions; data for the others (timeline.md "What is made inside a stop") |
| Of two stops that overlap both hold a Corrosion's growth, as they do its end | clock.ts shiftedStatuses | data (one timer); the logs weakly |
| Damage the game keeps back some frames runs on the enemy's clock, with what its landing used up; the landing's gains come at once, a trigger hears the hit with the damage | landing.ts landHit | data and logs: Typhoeus's Power Shot |
| Vulnerable or a physical status ends Solidification with a Shatter, which is whose the first Vulnerable stack was | status.ts addVulnerable | data (the buff's source) and a log: Ember's |
| A freeze holds inflictions, Vulnerable, Stagger and debuffs, not the reactions | `freeze-ramp` | logs |

**Time**

| rule | in the engine | settled by |
|---|---|---|
| Of several stops the slowest counts; a new one holds only for what the others don't | clock.ts slowDown | data |
| A cast slows everyone but its caster; the world has every buff, status and window | clock.ts slowDown | data, logs |
| A slow-down later than its cast's start is the cast's own, as a hit: a jump or the cast's end can take it, and it holds what is there when it starts | casting.ts castSkill | the game's timeline: an action a cast doesn't come to isn't run |
| Inside their own ultimate an operator isn't held; from its end on they are | clock.ts slowDown | logs, Mechanics 6.2 |
| A skill can end the combos' slow-downs that run (Arcane's combo): whom they held goes on from there; one whose own combo ran since before wasn't held and gets nothing back | clock.ts resetSlowdowns | data; what of it is on its way, below |
| A field's hits are on the world's clock from their launch, a trigger's from the start, so their operator's own stops hold them too | schedule.ts shiftClock | data (a buff the cast gives deals them) and logs: Zhuang Fangyi's Thunder Strikes |
| Combos pressed together run each on its caster's clock | `combo-overlap` | logs |
| SP and cooldowns run through every stop | resources.ts | logs, Mechanics 6.2 |
| A Stagger's stop is none inside an ultimate's; inside a combo's slow-down both count in full | `break-hold`, `break-hold-combo` | logs |
| What an operator has thrown, by a hit or by a trigger that has sent something out, is held by their own ultimate, as everybody else is, but for what the ultimate throws itself; a buff on their body that deals a hit goes on with them | clock.ts slowDown | data (whom a stop spares) and logs: 149 of 151 hits |
| An Arts Burst on its way is held by every ultimate, its operator's too, and by no hit-stop | `burst-stops`, clock.ts dilateClocks | logs |
| An operator's own hit-stop slows their running skill, what comes after it and the buffs that end with it, by its scale in each frame; what has left the cast, their other buffs and the world run on | clock.ts dilateClocks, events.ts heldFrames | data and logs (round 91) |
| What a cast sends out leaves it at one frame, a hit's `launch` or its landing: a cut, a jump and its operator's hit-stop take only what hasn't left, and a player lets the last of it out before an ultimate or a combo of their own | schedule.ts castBound, timing.ts ownHitsLanded | data (the launch, spawn or buff frame) and logs: of 32 shots of 8 casts due over 15 frames after a cut none landed, of 29 due 10 to 15 after it 6 (round 134) |
| Nothing but an ultimate starts inside its operator's hit-stop, which goes with the cast it is of | timing.ts actionGate | logs (round 91) |
| No ultimate starts inside another's cinematic, which its stop mostly ends with; any other skill does | `ultimate-in-stop` | logs (round 124) |

**Casts and presses**

| rule | in the engine | settled by |
|---|---|---|
| What hasn't left a cast goes when it is cut | schedule.ts cancelCast | data, Mechanics 7.1 |
| How often a hit lands, where the fight says it (Thunderlances on the field), is read as the cast starts or the trigger acts | casting.ts plannedLandings | data |
| What of a projectile that nobody aims reaches the enemy goes by who is controlled as it lands: a share of its damage, not a chance | `follower-reach` | logs |
| For all else a hit asks (a Final Strike's Stagger and SP), and the buffs on it, who is controlled is who was as its cast began; for a trigger's hit, who is now | state.ts `controlledAtCast` | [engine-rules.md](../engine-rules.md) S5 for the Stagger; the rest with it |
| But a trigger on the controlled operator's Final Strike (combo windows, Laevatain's Melting Flame) asks as it lands | actions.ts runTriggers | **open**: nothing we have says whether the game does |
| The SP a skill gives comes with its first landing | casting.ts plannedLandings | assumed |
| SP given back is spent first and gives no energy | resources.ts gainSp | data |
| A skill of a higher priority starts at once, others when the running one lets them | timing.ts actionGate | assumed for the priority |
| A press waits until its operator's own hits have left the cast | timing.ts ownHitsLanded | **no reason found**: a player's habit, not the game's |
| A press uses its combo's icon up, and its operator's own combo may light it again | casting.ts, [timeline.md](timeline.md) "A press uses its icon up" | logs (rounds 102, 106) |
| An open window keeps the highest count | `combo-window-count` | logs |
| A trigger during the cooldown is lost | `combo-window-cooldown` | logs (round 94) |
| The end of a combo's cooldown is an event of its operator's, once for each cooldown, last in its frame; a ready combo has none | advance.ts, schedule.ts IN_FRAME | logs: Typhoeus's icon after 22 of 22 (round 99) |
| One key fires the icon that came up first, of two the one the setting names | `combo-queue` | in-game test 126 |
| A jump on a frame its operator is held on skips what comes later by that much more | casting.ts takeJump | round 89, a test |

**Triggers**

| rule | in the engine | settled by |
|---|---|---|
| Whether one is on its cooldown or acted already is asked as it would act, after the others' turns on the event; its condition as the event happened | actions.ts runTriggers | assumed; a trigger's hit can land inside the event |
| A chance is drawn only where the trigger could act; a miss starts no cooldown | actions.ts runTriggers | data (`Probablity` behind the conditions) |
| Its cooldown starts at the event, though it acts later | actions.ts runTriggers | data |
| A cooldown the game keeps as a buff or a global timer is held as a buff is, the stop it starts in included; a timed marker runs through every stop | `trigger-cooldowns` | data, and the logs for the first (round 11) |
| Once a cast, once a fight: a cooldown that never ends, for that cast or for all | actions.ts runTriggers | data (the game's flags) |
| Later actions of a trigger run on its operator's clock, of a cast on the caster's, and go with the cast | actions.ts runTriggers | data |

**Order**

| rule | in the engine | settled by |
|---|---|---|
| Triggers at the fight's start act before anything of the first frame | drivers.ts init | a passive buff is there from the start |
| A trigger's later actions come before that frame's hits, or after them where the game lists them so | `afterHits` in a kit | data (the order of a skill's clips) |
| The steps of a frame | schedule.ts IN_FRAME | the engine's from the start; the logs only for hits before jumps and bursts before ticks |
| On one frame the hits of an operator with one that uses up an infliction come first | schedule.ts consumerOperators | one log |
| The enemy's attacks come at drawn times and are held by whatever holds the enemy; what the team does never changes which come | timeline/enemyattacks.ts | assumed: a rhythm fitted to the logs (timeline.md) |
| Then by operator id | schedule.ts dueBefore | arbitrary; the owner: too rare to matter. The logs know no better rule: it is right in about half the pairs they order, no kind of hit goes first in them, and with the operators turned round a rule list's damage moves by 0.0 to 0.3%, once 1.5% ([round 138](lean-core-stage5.md#5-what-the-round-found)) |
| Triggers on one event act in team order; all their conditions are judged before any acts | actions.ts runTriggers | assumed |
| What an action sets off waits until every trigger on the event has acted | actions.ts runTriggers | a test of the engine; no source |
| But what a status it applies sets off acts at once, before the trigger's next action | landing.ts landTriggerStatuses | as a hit's own statuses do; no log decides it (round 97) |

**Changes on their way**

- *A reset is worked out as its cast starts* (Arcane's combo has the only one, on its frame 9), not as a step of the cast:
  a cast cut, held or moved before that frame has it all the same. As a step it would give time back to what runs on though
  it was made inside the slow-down (a trigger's own hit, a cast, the wait of an operator let go of, a buff that ends with a
  cast: rightly, timeline.md "What is made inside a stop"), so each of them would have to note when it was made. Of 243
  logged combos of hers 7 could tell. One thing differs: from the press on the engine counts a Corrosion as older by what
  the reset will give back, so its growth can come up to 9 frames early (clock.ts `shiftedStatuses` moves `appliedAt`); in
  the core it grows when its second is over.

- *The ultimate that takes control is a teammate's itself.* Who counts as controlled for a cast's hits is who was as it
  began, and the control changes after that, in both engines: Laevatain's and Yvonne's own ultimates have nothing that asks
  yet (no Stagger of a Final Strike, no SP only the controlled operator gets).

- *A buff that acts on all its operator does while a cast runs* (Aspirant, Glorious Memory) ends in the engine when the
  cast would have been over without the stops that held it since (clock.ts holds the end by the operator's own hit-stops
  alone); in the core when it is over. The cast's own hits have it as long as they take in both. One hit parts, on a
  made-up kit: a cast of 40 frames pressed at 21 and held 30 by a teammate's ultimate, another hit of its operator at 70.

**Those without a reason: remove from the engine first?** (principle 10; none is removed yet)

- *A press waits for its operator's own hits.* Yes, but as a move: the game lets a player cut their own hits, so it is the
  player's rule. In the core it goes from the gates to the player when a list first wants to cut; the engine keeps it.
- *A layer pushed out tells nobody.* Leave it: the plain reading of the data (a replaced buff doesn't finish), and no kit
  listens to such an end.
- *The order of a landing's four groups of events*, *conditions judged before any trigger acts*, *what waits for the
  event's other triggers*: leave them. Any order is a choice, one is needed, and the core has the shortest.

**Doubts**, for the accuracy rounds:

- *SP of a hit whose condition fails.* It comes, and no trigger hears it. No kit has such a hit.
- *Vulnerable in a stop*: above.
- *The Stagger bar after a Stagger.* From its end to the next hit that takes any, the player's cue reads the bar as full,
  in the engine (policy.ts `stagger`) and so in the core (stagger.rs `filled`), though both let that hit begin with an
  empty one: a rule like "below 85%" is held up for so long after each Stagger. What decides it: a log's bar
  (`zmdlogs stagger`) in an entry between a Stagger's end and the next blow. If it reads zero there, the cue is wrong.
- *After a jump taken inside a hit-stop* what follows keeps the hold of its place before the jump (Laevatain's battle
  skill in her ultimate), in both.
- *A burst that starts inside a running slow-down* differs from the engine by a frame in about 1% of random fights, where
  what is left of the stop is exactly half a frame: nobody's logs could tell.
- *A teammate's wait for a hit after a jump.* Asked before the jump, both count the frames it will skip into the wait
  (timing.ts `ownHitsLanded`, schedule.rs `last_awaited`), so the teammate's own attacks begin again so much later. What
  decides it: a teammate's skill that jumps before its last hit, with no order to act after it, and the time from that hit
  to their first own attack: as long as after a skill without a jump, or longer by the skipped frames.

## How the less plain things are said

A hit's strength is two numbers: one read before the hit does anything, and one as it deals its damage, for what is known
only then, the infliction stacks it used up and a base that buffs raise (Catcher's DEF).

A control and the stop it puts on the enemy are two things. Whether the control is on is a buff on the enemy that the
compiler makes for a control some kit asks for, but not one given as a kit gives its own: a given buff waits for the rest of
a stop that runs, and a control's time runs from its hit (giving.rs `put_control`). How long it stops the enemy is by
operator (statuses.rs `frozen_until`): an ordinary enemy stands still while any operator's lasts; one immune to controls
goes on, and only the debuffs of whoever gave the control wait.

How long a buff lasts and how many layers come at once belong to what gives it (model/effects.rs `Giving`), not to the buff:
one kit gives the same buff for 15 s and for less. A buff given to one operator alone keeps its layers apart for each, so
the compiler makes it as many buffs as there are operators (team.ts `OwnedBuff`), and the core learns nothing new.

An attribute a buff changes is a `Value` where the core reads it (in buffs.ts: the panel's, and so much for each
layer of the buff that is on). Those behind ATK are a zone of their own: a percentage of ATK is of the base alone, while they
multiply the flat ATK too. They count by whole points, so what two such buffs give together isn't the sum of what each
gives; the compiler works out both cases (attributes.ts).

A buff on the speed of a cooldown takes so many more frames off it for each frame that passes (play.rs `pass_time`): the
core never works out when a cooldown will be over, only what is left of it, so nothing has to be put right when such a
buff comes or goes; the player looks at every frame meanwhile. What it multiplies the speed by is a whole number in the
one kit that has it (Zhuang Fangyi), so no part of a frame is ever left over; another number is refused.

The end of a combo's cooldown is the one thing that waits for a cooldown: a trigger that lights the icon then. It is
something to come in the schedule, for an operator who has such a trigger, and is moved whenever the cooldown is
(giving.rs `move_combo_cooldown_end`); no stop holds it, as none holds a cooldown. An operator with such a trigger and a
buff on the speed of the same cooldown is refused: the next frame something happens on is chosen before that buff
shortens the cooldown (play.rs `pass_time`). No kit has both; Zhuang Fangyi, who has the buff, plays beside Typhoeus.
Refused too is such a trigger where a combo has a window of its own.

Two things of the old engine are buffs here that the compiler makes (team.ts): a Link, which a trigger on a Link gained
hears being given; and the seconds a skill blocks its operator's ultimate energy.

A kit's stack (`resources.rs` `Stacks`) is a number, not buffs without effects, which was tried first: Pogranichnik keeps
up to 1000 SP in one, a gain at the cap changes nothing and tells nobody where a buff at its limit replaces the oldest, and
some amounts have the sign the fight gives them.

**A rule's finisher** (`Input::Finisher`) is the attack button while it is one. The attack button takes the finisher of a
Staggered enemy before the chain's next step whoever presses it, a rule or the player who has nothing else to press; the
press of a rule only says that it comes before the skills of the rules below. No list has had one yet, the rule search tries it.

**What is refused**, by name, and until when (round 116; tests/lean-border.test.ts holds each). All 23 lists under
examples/ and examples/variants/ play, from both starts, tight and as `logs` and `casual` do.

| Refused | Who meets it | Until |
|---|---|---|
| Enemy without attributes at the fight's level (20 of 451), without a Stagger bar (14) | nobody: no log fights one | never: there is no fight to compare |
| Enemy with `teamBuff` (Tower 25), `statusRules` (Tower 24), `stageStagger` (Tower 22) | 6, 7 and 2 logs; `zmdlogs core` plays the first and the last | someone wants a list for one |
| Enemy with a shield that takes whole hits, at the start (Gloomwald's Rage, also in Hard 32 and Tower 19) or by count (Hard 33's slug), one that halves damage (Hard 18's boss), or a break phase (Hard 10's and Hard 11's bosses) | 10, 3, 1 and 3 logs | someone wants a list for one: no simulation of a list has them |
| Stage factors, clock holds, stage SP, an absent enemy, HP thresholds (`enemyHp`), an enemy action at a time of its own | simulations of logs; the actions also `--attack-every` in six examples, all rotations. `zmdlogs core` says these to the core as they were seen | never |
| `--dodge` | no list; of the kits only Purrchena's reads a perfect dodge | someone needs it: a failed dodge moves no comparison ([failed-dodge.md](failed-dodge.md)) |
| An engine reading other than the default (`--assume`), but for seven that play in any: `combo-curve`, `combo-reset`, `follower-reach`, `stagger-recovery`, `teammate-pause`, `teammate-start`, `window-reaction` | `team-ab --variant`, `rules --assume` | the round that reopens the reading builds it |
| A crit mode but `expected` and `distribution`, start stacks, landed counts, fight-wide modifiers, teammates who don't attack | one example, a rotation; tests | never |
| Food that ends before the fight does | a `--duration` over 300 s | never |
| Dives | a list for Tangtang, whose ultimate a dive ends with a bigger bang; only her teams plausibly need one (the owner, 2026-12-23). A list's dive is refused; a scenario's own rotation with one isn't yet (`rotationDamage`): the core dives without the jump before it, so near the fight's end the reference can count a dive the engine doesn't land (round 124: +0.4%) | her first list |
| Cues `attack` and `rhythm` | no list | a list waits for an attack |
| Cues Lift, Knock Down, Crush, Breach of level 2 | no list; the first three are over at once | never |
| A list's mistakes: a basic attack or finisher of someone not controlled, an unknown skill, buff or stack, a cue with more than 32 ways to meet it | whoever writes one | never |
| Si beside Tangtang: a control that can end early | 5 logs | Tangtang's first list |
| Thunderberge beside Laevatain or Yvonne: a shield for whoever is controlled as control changes | nobody | someone wants that team |
| Two Farsights beside Catcher: his DEF, which they raise, has the stronger of the two alone | nobody | someone wants that team |
| Liino with Mountain Bearer: a value of an attribute her own buff changes | nobody; its passive never acts on her | never |

The last four are what changing gear or teammates can meet: 200 of 9,000 random teams in random weapons and sets (2.2%).
Their refusal names both sides of the clash.

408 of the 451 enemies play. **What an enemy has and a list's fight leaves out** is what only an enemy action of the
scenario sets off and no damage taken depends on: what an interrupted attack takes off its Stagger bar (`weaknessPoise`)
and what the end of its life gives the team (`revival`, the Si boss's), since nobody interrupts it and it never dies. A
break phase and Hard 18's shield need such an action as well (`breakPhase`, `enrage`), so without one the old engine plays
that boss as if it had neither. But the boss does have them: the shield halves damage from the fight's start, the phase
takes nine tenths, and a DPS without them would be several times too high with nothing to say so.

## Stage 3's map: statistics

`statistics.rs` has damage, landings and crits by hit and by status, and on request each landing with what raised it and each
gain of SP and energy, what the enemy suffered and by whom, each blow to the Stagger bar and the Links each cast took;
`looks.rs` what there was to see. `diagnose`'s tables and the contribution report come from these ([how](lean-core-stage3.md#3-statistics)).

Two numbers to quote with every change there, since many copies multiply them (principle 16): the memory a process costs
and the time to its first fight. Before stage 3, on a loaded machine: 169 MB, of which the core with its fight 1.5 and the
game's data most; and 1.6 s, of which 0.9 load the code, 0.4 the data, 0.1 compile the team and 0.1 play 300 s. A second
team in the same process costs 1.5 MB and its compiling, so workers and processes are for the machine's threads, not for
teams.


## The prototype (round 87)

Round 87 asked what a landing could cost and built the other design to find out, in `prototypes/lean-core/`: one block of
typed arrays, changed in place, fed by tables. On one team's fight it gave the engine's own hits, 197,542 landings, at
1.22 µs a landing against 77.8 for the presses alone and 2.15 against 137 for a whole rule run. A port to Rust took 0.77 µs
as WebAssembly. What stays worth knowing:

- **No single part was to blame.** The engine's cost is its representation, spread over every function: a record for each
  state, buff, event, hit and situation, arrays rebuilt to change one entry, ids compared as text. Putting any one of them
  back into the prototype cost at most a doubling, against sixty times in all.
- **Code made for one team** (JavaScript generated from the tables) saved a tenth at most.
- **A second core in one process** ran at half speed: V8 shares what it learns of a function between all that use it.
  Rust has no such thing.
- **A search's branch**, a saved state and 60 frames, cost 22 µs against 1572, the copies 5% of it: stage 4 needs no
  sharing between states, only a cheap copy.
- **A log's replay** gains little: the engine is a quarter of it.

Git keeps it: the folder and the whole account (docs/design/timeline.md, its section "A lean core, prototyped (round 87)") at 916bd394.
