# The lean core: principles and migration

Simulations move to a small core that plays a fight on fixed blocks of numbers, fed by a kit compiler; the owner's
decision, 2026-12-22, on [round 87's prototype](#the-prototype-round-87): the same hits at about a sixtieth of the cost.
This file holds the principles that keep it lean, for every round that touches it, the migration's plan, what there is
so far, the rules the core follows and what is still missing.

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
   or state field that no kept kit compiles to is deleted. *(Test: each opcode has a kit; until stage 2 ends a made-up one
   will do for a feature the census names.)*
3. **What the fight doesn't change, the compiler decides.** Levels, potentials, gear, who matches which event, a settled
   reading of an open question: all constants in the tables. The core branches only on what happens in the fight, and it
   holds no code that works out something a fight can't change (the owner, 2026-12-22). A calculation whose inputs are
   all fixed is the compiler's; one with some fixed inputs has them folded together first. The prototype still
   multiplied fixed numbers at every hit: an operator's base ATK, ATK % and flat ATK; the enemy's defence and
   resistance; Stagger strength with the enemy's Stagger taken; the SP rate over the frame rate. *(The fresh reader of a
   branch looks for these by name.)* How a folded number came about stays known: the auxiliary data of principle 7.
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
   - *In every run:* damage and hits by operator, skill kind and hit; SP and energy by operator and source; buff and
     debuff uptime; Stagger dealt, breaks and the damage inside them; presses by skill, given up and wasted; damage over
     time. Sums in fixed places, added up over a run's seeds.
   - *On request, since it costs more:* the full list of hits and events, for a timeline or a question about one moment, and
     with each hit every bonus that counted in it, its size and whose it was. That the core can give this is a requirement
     (the owner, 2026-12-22): it is what an operator's contribution is worked out from. The working out is a report's,
     outside the core, and no ordinary fight pays for it. What the compiler folded into one number, it records beside the
     compiled fight as auxiliary data (each part, its size, whose, from what): the report reads it, the core never gets it.
   A statistic goes in when a report shows it, and out with the last report that did.
8. **A kept sum is a debt.** Something the core remembers instead of working out again is the likeliest place for a silent
   wrong number. Each is listed in one table with what makes it stale, is there because a measurement paid for it, and
   can be checked: a checking mode works every one out again at every hit and compares. *(Test, over every example team.)*

**How it stays right**

9. **Refuse, never approximate.** A kit feature the compiler doesn't know stops the run before the fight, naming the kit
   and the field. A team that can't be played falls back to the old engine and the report says so.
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
    nor in a command that plays on it. The one wait: a core whose files changed is built once, and whoever needs it
    meanwhile waits for that build (cargo's own lock, some 35 s), since two builds of the same thing would each take
    longer. *(Test: four processes at once, and no lock in the package.)*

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

Moments the core reads otherwise, found by fights of made-up kits (`random --made-up`):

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
  (`random --made-up --applying`, seeds 72 and 195).
- **A second touch in a combo window that a stop kept open** repeats what opened the window. The old engine counts 180 raw
  frames from the event and falls back to the enemy's infliction after them. No data decides it.
- **Two triggers on one stack, the first of which takes from it:** the core judges all of them before any acts, as it does
  every condition; the old engine judges the second by what the first left, which fits the game's data better: one handler
  there checks the count and lowers it. No kit has two at once (Arclight's and Pogranichnik's two are one for each
  potential); the first that does changes the core.
- **When a teammate is free whose skill jumps on its first frame and is stopped by a trigger on the same one:** the old
  engine counts the stop, the core doesn't, and is right: the next step's window goes by the frame the skill is at. One
  made-up fight in 2000 (seed 81 of `--made-up --paths` before round 99 changed what those are made of). Typhoeus's fifth arrow has such a stop and no such jump,
  fourteen skills the jump and no such stop.

## The migration

A round may be one agent or several. Each stage is merged on its own, and the old engine plays everything until stage 3.

| stage | what | done when |
|---|---|---|
| 1. Foundation (round 90: done) | the package (`packages/lean`): the compiler in TypeScript, the core and the player that follows a rule list in Rust, split by subsystem, one core playing any team it is given at full speed, the comparison and the tests of the principles above | the prototype's folder is gone, and the example teams it supports compare equal in the suite |
| 2. Every kit (round 96: done; dives wait for the first list that needs them) | the common features first (trigger cooldowns, a hit's conditions, stacks, all four reactions, forced ones, the physical statuses), then those of one or two kits; crit modes, dives, dodges, food, enemy attacks | every kept kit and the logs' presses, played as simulations, compare equal on both engines, or are refused for a reason written here |
| 3. In use | rule lists, the example checks, every statistic today's reports show, contribution and the gear loop play on it, a refused team falling back by name | `efsim rules` and `gear-loop` use it by default; what they used of the old engine is deleted |
| 4. The searches | the guided search's analysis, the rollouts, the tree search | the planning code no longer reads old engine states, and those are deleted |
| 5. One engine | the log check (its pinned hits, hidden holds and several targets) on the lean core, through a driver of its own | decided after stage 3, on what the check would need inside the core: if it can stay outside the core, the old engine goes |

From stage 2 on, each stage also reports how close the new core comes to the logs beside the old engine, and "compare equal"
above means equal but for the meant differences.

Stage 5 is the open one, and the aim. Round 87 left the log check on the old engine, because a log replay would hardly get
faster. But speed isn't the reason to move it: the finest check against the game, hit by hit, should judge the core we use, and
as long as the old engine lives, every rule is written twice. What has to be found out is
whether the check's needs fit in a driver, or would bring back the complexity these principles keep out.

## What there is

`packages/lean` (`@efsim/lean`) since round 90. `node scripts/lean.ts` has its commands (`--help`), a question each:

- Does it play as the engine does? `match` a team over seeds, `builds` its operators in other weapons and sets, `random`
  a team by rule lists nobody wrote; with `--teams` the teams are made too, of whatever plays, `--kits <name>,…` those
  with a new kit in them; with `--made-up` the kits themselves are made, and what their hits do to the enemy (with
  `--control`, whom the player controls and what their attack button is).
- What is missing? `census` by feature, `--with` for what a feature would free, `--sets` against the map below: its rows'
  kits now, what the map has wrong, and which kits wait for which sets.
- Does a test hold this rule? `break <file.rs>:<line or text>` takes it out on a copy and names the tests that notice.
- `sizes` against the ceilings, `speed`, `build`, `lint`.

| part | what |
|---|---|
| `src/compiler/` | the kit compiler: a team → the compiled fight and its auxiliary data (`folded.ts`); refuses by name (`gaps.ts`) |
| `core/` | the core, a Rust crate: the rules, the gates of a press, the player |
| `src/core.ts` | loads a compiled fight and plays seeds of it, by a rule list or a list of presses |
| `src/build.ts` | builds the core when its files changed; kept in node_modules/.cache/efsim/lean, never committed |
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
| `teammates`, `play` | a teammate's own attacks; whatever comes next, in its order |
| `gates` | what a press waits for |
| `rules`, `noticing`, `player` | a rule list; what the player has noticed; what he presses |
| `border` | what Node calls |

A rule is a function `(model: &Model, fight: &mut Fight, …)`, and `fight.now` is the frame. Where a new kind of thing
comes in (a condition, a value, a deed, an event, an application), it is a variant of its enum, in its place by the
alphabet, and the compiler of Rust names every place that must know it. In the kit compiler each kind of a trigger's
action is one function, listed in triggers.ts: those that give or take in giving.ts, the others in acting.ts.

**To add a feature**, in one commit with its test:

1. `node scripts/lean.ts census --with "<its words>",…`: the kits that would play then, and what the others still lack.
   A feature no kit of the game can play alone yet still goes in: during stage 2 the made-up kits of the rules' tests
   count as its users (tests/lean-principles.test.ts), and the stage's last round, which only removes, takes them out of
   that count again. What the game's kits write is what the made-up one writes too.
2. The rule in the core: its variant or field in `model/`, its function in the subsystem's file. Only what the fight
   changes; the compiler works out the rest.
3. The kit compiler: a line in its table (`DEEDS` in triggers.ts, `FIELDS` in expressions.ts) or in place of its refusal.
   Whatever a kit writes and nothing reads stays refused: an object is taken apart with `gaps.rest` for what is left.
4. A small test whose title is the rule (`play`, `press` or `follow`), in a file of the set's own beside
   tests/lean-rules.test.ts, with its import in tests/lean-principles.test.ts and tests/slow/lean-mutations.test.ts, and
   `builtCore()` at its top level. Near 40 s the mutation test is split the same way, a file a set.
5. `node scripts/lean.ts break` on each line of the new rule that decides something, then `lint`, `match`, `builds`, and
   once a kit plays with it `random --kits "<the kit>"`. rustfmt sorts a new `mod` line of lib.rs inside its group, so a
   file's place in the order is its group.

Until stage 5 a changed rule of the old engine goes into the lean core in the same round, or the lean core refuses it.

**Sizes** before stage 2, and what its maps are estimated to need, by the size of what is there already (a trigger's
delay, a Lift, Combustion). The ceilings of tests/lean-principles.test.ts are about their sums, with no room on top:

| | lines of code | kinds of condition, value, deed and so on | state fields |
|---|---|---|---|
| now | 3460 | 71 | 107 |
| set A: other physical statuses 60, zones of Electrification and Corrosion 60, forced ones and applying from a deed 40, conditions and buffs of a hit 40, one kit each 60 | 260 | 13 | 5 |
| set B: stacks 60, attributes that change 50, energy 40, layers 30, conditions on modifiers 20, values and the rest 70 | 270 | 16 | 7 |
| set C: deeds that jump, cast and end 60, cooldowns 50, limits and chances 30, clocks of hits 35, two marks and the like 40, the enemy's attacks, control, dodges and dives 85, the rest 30 | 330 | 13 | 11 |
| ceiling | 4300 | 110 | 130 |
| ceiling for the rest of stage 2 only | 5000 | 125 | 130 |

The last row (the lead, 2026-12-22): the three sets came out larger than estimated, set A's 104 kinds and 4283 lines with
B's and C's rows half in; the stage's removing round sets them back to what the finished core needs, and says for each
file which rule is written in too many cases. It isn't room to fill.

No file is over 225 lines and none may pass 300: one that comes near is to split, not to grow. With stage 2 done the core
is under half of the old timeline, the aim. Above a ceiling the question is which rule is written in too many cases; a set that needs less leaves the rest
unused, it isn't the next one's. The compiler and the comparison, about 2,100 lines of TypeScript, have none: a table that
grows by a line a feature is what they are for.

**Libraries**: `serde` (reads and writes the structs), `serde_json` (the text; `float_roundtrip`: a number arrives as it
was sent), `serde_path_to_error` (says where in the compiled fight a mismatch sits). At the border alone.

**Kept sums** (principle 8): none. A damage class's zones are summed at every landing. The prototype kept them and it was
its largest single gain; here it is worth less than a tenth of a rule run, so it isn't there, and neither is the list of
what would make a sum stale nor the mode that checks it. Whoever adds the first adds all three.

**Speed**, against the prototype in one process, taking turns (a loaded machine; the medians of 25, 300 s fights of
examples/si-mimino-rossi-akekuri):

| | this core | the prototype |
|---|---|---|
| a rule run, one team | 19.4 ms, 6.2 µs a landing | 20.2 ms, 6.5 µs |
| a rule run, four teams in turn | 18.4 ms, 5.9 µs | 24.0 ms, 7.7 µs |
| presses alone, one team | 8.3 ms, 2.7 µs | 10.2 ms, 3.3 µs |
| presses alone, four teams in turn | 7.8 ms, 2.5 µs | 11.6 ms, 3.7 µs |

Only a row's two numbers compare: the same code reads 12.9 ms and 4.1 µs a landing an hour earlier, and round 87's quiet
machine read the prototype at 2.15 µs. One core serves any number of teams at one team's speed. It has no warm-up; what a
new team costs is its compiling, 50 to 150 ms from scenario to the end of its first fight. The statistics cost a rule run
less than the measurement can tell (×0.98 with them), so there is no switch for them.

### How it is checked

| test | what it holds |
|---|---|
| tests/lean-principles.test.ts | no ids of kits in the core; uses go one way; no rule reads the statistics, and a fight is the same with and without them; the ceilings; every kind, optional field and flag used by a kept kit (in stage 2 a test's made-up one counts too); every state field read; memory level over hundreds of fights; seeds, teams and processes don't touch each other |
| tests/lean-comparison.test.ts, tests/slow/lean-comparison.test.ts, tests/slow/lean-builds.test.ts | whole fights against the engine: each landing's frame, hit, cast and crit exactly, its damage within 1e-9 (the worst so far 7e-16: the order of sums), the state at the end and at frames between, the player's presses and report; the example team from both starts, and its about 125 other builds, every weapon and set that plays among them |
| tests/lean-rules.test.ts, tests/lean-player.test.ts | a rule each, of the fight and of the player, on made-up kits both engines play (`play`, `press`, `follow` in tests/helpers/lean-rules.ts) |
| tests/slow/lean-random-lists.test.ts | 60 rule lists made at random from what the rule search picks from, as far as the core knows it, followed by both |
| tests/lean-border.test.ts | what is refused and in which words, a field nobody knows in every kind of object of a kit, a scenario and a rule list among it; a stopped fight's reason; the auxiliary data's parts give the numbers sent |
| tests/slow/lean-mutations.test.ts | each kind of entry of the compiled fight and of the rule list changed: another fight, or the entry is on the list of what no fight shows, with why. The made-up fights show two of three of them; the example team's fight is asked for the rest |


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
  for classes the list reads). "Noticed" is then one look-up, `draw < shares[frames since the change]`: no logarithm and
  no search in the core. A wait counted in the head is such a table too, of the frames since the press it counts from.
  The engine's player reads the same tables (policyplayer.ts makes them), so no draw can round differently on the two
  sides: with its approximation of the normal quantile there and one of the distribution here, 2 draws in 100,000 would.

**What the player keeps in a fight**, in a file of its own beside `player.rs` (`noticing.rs`): per thing whether it is so
(or so, but its combo still behind an older icon) and the frame that changed, if there is something left to notice; per
press the draw it is called for with, when it was last made and the Final Strikes since one of its rules was followed;
whether his own skill has just changed things. It is made
with the fight, never grows, and is no part of `Fight`: the rules above it can't name it.

**Whom he controls** is the fight's to know (acting.rs). The attack button is theirs, and a Final Strike counts whoever's it
is. When a teammate's ultimate took control he takes his own operator back before he looks at anything else, without a
delay: as soon as that ultimate can be cut short and its operator's attack button is an ordinary attack again (gates.rs
`swaps_back`; the engine's policy.ts `swapBack`).

**`tight`** is no profile but the player with no profile given: nine frames, half as many or more by the draw, for
whatever he notices (the default of the engine's rule runs until round 98 makes it one).

**A frame on which nothing changes** costs each thing's cue once and for each rule a look at its first missing thing. Only
a rule that holds while its press waits reads tables, one number a thing. The cues are nearly all of it: the example lists
have 20 to 31 things, and a landing of a rule run takes 45,375 instructions with them where it took 30,355 (`node
scripts/probes/speed/lean-instructions.ts`), ×1.23 of the time (`lean.ts speed`, 40 pairs, 1.20 to 1.26). Not looking at
the rules on such a frame would save 4.5% of the instructions.

*A lead for the speed work after stage 2:* about a third of a rule run's instructions are the player asking which skill a button
shows and whether it can be used, 20 buttons a frame (gates.rs `button_usable`), on every frame, also where nothing they
read can have changed. That is a buff, a window, a stack or a gauge, which only something that happens changes, or a time
known beforehand (a cooldown's or a window's end, the frame SP suffices). A list in which such a thing says the next frame
to look at it, and an event that all are to be looked at, would skip most looks; it is a kept value like the kept sums
(principle 8), with the same three things to add. The draws cost next to nothing.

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
| Stagger is read after the statuses' damage; a hit and the status it makes are one blow; a Staggered enemy takes none | landing.ts, resources.ts dealPoise | logs, Mechanics 5 |
| A hit triggers others with its crit; a status's crit is heard by nobody while its damage is the mean of both | landing.ts | **a doubt**, below |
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
| A buff given while a stop runs waits for the rest of it, but one a combo's caster gives themself inside their own | `buff-in-stop`, `own-slowdown` | logs |

**The enemy's statuses**

| rule | in the engine | settled by |
|---|---|---|
| The same element stacks to 4 and bursts; another uses the infliction up for its own reaction, at the level of its stacks | status.ts applyToEnemy | Mechanics 3.1, 3.2 |
| A reaction made while a stop runs waits for the rest of it | `status-in-stop` | logs |
| An infliction and Vulnerable made then don't | clock.ts holdNewStatuses | **no reason found** |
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
| An Arts Burst on its way is held by every ultimate, its operator's too, and by no hit-stop | `burst-stops`, clock.ts dilateClocks | logs |
| An operator's own hit-stop slows their running skill, what comes after it and the buffs that end with it, by its scale in each frame; what has left the cast, their other buffs and the world run on | clock.ts dilateClocks, events.ts heldFrames | data and logs (round 91) |
| A hit nothing says the launch of, though the end of its cast doesn't stop it, leaves after any hit-stop | clock.ts dilateClocks | **no reason found**: what isn't known has to be one or the other |
| Nothing but an ultimate starts inside its operator's hit-stop, which goes with the cast it is of | timing.ts actionGate | logs (round 91) |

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
| A combo's icon stays up after a press; an open window keeps the highest count | `combo-window-press`, `combo-window-count` | logs |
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
| Then by operator id | schedule.ts dueBefore | arbitrary; the owner: too rare to matter |
| Triggers on one event act in team order; all their conditions are judged before any acts | actions.ts runTriggers | assumed |
| What an action sets off waits until every trigger on the event has acted | actions.ts runTriggers | a test of the engine; no source |
| But what a status it applies sets off acts at once, before the trigger's next action | landing.ts landTriggerStatuses | as a hit's own statuses do; no log decides it (round 97) |

**Changes on their way**

- *What is made inside a stop waits out its rest only if it is a buff, a status or a burst.* An infliction, Vulnerable, a
  combo's window, a trigger's own hit and the wait of an operator the player lets go of (before they attack by themselves;
  the stop is that of the ultimate that took control) run on, in both engines; and a reset of the combos' slow-downs gives them back
  time they never waited, as it does what rightly ran on (a buff that ends with a cast, an operator's own inside their
  combo). One rule for all of them, checked on the logs, in the engine's next round; the core follows. Until then a reset
  (Arcane's combo has the only one, on its frame 9) is worked out as the cast starts, in both: as a step of the cast it
  would give time back to what was made in between, and her teams came apart (30 of 36 fights). Once whatever is made
  inside a stop waits, it becomes a step of the cast in both, so that a cast cut, held or moved before that frame has no
  reset or a later one. The rule's test then: a.shot (a hit at 30) at frame 0, b's combo with a stop of 40 frames at 5, a's
  resetting combo at 10, a's ultimate that cuts it at 15: the shot lands at 70, not at 44. One thing differs until then:
  from the press on the engine counts a Corrosion as older by what the reset will give back, so its growth can come up to
  9 frames early (clock.ts `shiftedStatuses` moves `appliedAt`); in the core it grows when its second is over.

- *A reaction made during a stop isn't always held by it.* The engine takes a new one for the one it replaces when it has
  by chance the same start, end and level, both moved by the stop (clock.ts `holdNewStatuses`), and leaves it unheld: a
  Combustion's ticks, a Corrosion's growth or an Electrification's end then come up to the stop's rest too early. The core
  holds it. About one made-up fight in some hundreds has it (`random --made-up`, seeds 1539, 1637 and 1805).

- *Not looked into:* seeds 4738, 7446 and 7509 of `random --made-up --paths`, all that differ of the first 7,509: a jumping
  teammate free 13 frames later in the engine under an ultimate's stop; a chain of jumping basic attacks pressed otherwise;
  a little ultimate energy the core gives and the engine doesn't.

- *The ultimate that takes control is a teammate's itself.* Who counts as controlled for a cast's hits is who was as it
  began, and the control changes after that, in both engines: Laevatain's and Yvonne's own ultimates have nothing that asks
  yet (no Stagger of a Final Strike, no SP only the controlled operator gets).

- *A Corrosion applied inside a stop grows on where another stop begins before that one is over*, in the engine alone:
  the second makes it last longer and does not hold its growth (clock.ts `shiftedStatuses` holds that of a
  Corrosion applied before the stop, and one applied inside a stop counts from the stop's end). The core holds both, which
  the logs haven't decided: with the engine's line changed (docs/tried/2026-12-23-corrosion-held-by-both-stops.diff) the
  hold-outs are better in 4 fights and worse in none, but one development fight loses 141 exact hits while its total comes
  right. Seen where a Corrosion and a Stagger break come with the hit that opens a combo, by 3 frames. The team of Typhoeus
  and Perlica differs by it in 14 of 192 fights, up to 1.6% on a hit (round 99). The diff leaves out a Corrosion that no
  stop has held yet since it was made; with `x.appliedAt > start` as well for a Corrosion, all 14 are equal.

- *A buff that acts on all its operator does while a cast runs* (Aspirant, Glorious Memory) ends in the engine when the
  cast would have been over without the stops that held it since (clock.ts holds the end by the operator's own hit-stops
  alone); in the core when it is over. The cast's own hits have it as long as they take in both. One hit parts, on a
  made-up kit: a cast of 40 frames pressed at 21 and held 30 by a teammate's ultimate, another hit of its operator at 70.

- *A Link given while a stop runs* doesn't wait for the rest of the stop in the engine alone (actions.ts, `case "link"`);
  every buff a trigger gives does, and here a Link is one. Seen by 2 frames, which no cast has met yet.

**Those without a reason: remove from the engine first?** (principle 10; nothing removed in this round)

- *A press waits for its operator's own hits.* Yes, but as a move: the game lets a player cut their own hits, so it is the
  player's rule. In the core it goes from the gates to the player when a list first wants to cut; the engine keeps it.
- *An infliction and Vulnerable made in a stop run on.* Ask the logs first (their listed ends after an ultimate's hits). If
  they wait too, one rule for every status, in both engines, and less code.
- *A layer pushed out tells nobody.* Leave it: the plain reading of the data (a replaced buff doesn't finish), and no kit
  listens to such an end.
- *The order of a landing's four groups of events*, *conditions judged before any trigger acts*, *what waits for the
  event's other triggers*: leave them. Any order is a choice, one is needed, and the core has the shortest.

**Doubts**, for the accuracy rounds:

- *SP of a hit whose condition fails.* It comes, and no trigger hears it. No kit has such a hit.
- *Any crit.* A team whose trigger waits for any crit (wpn_sword_0022, suit_criti01) never hears a status's crit, though
  the game rolls one; the mean of damage is right and the trigger too rare.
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

## Stage 2's map

`node scripts/lean.ts census` lists what each kit lacks: 70 of 145 kits play, 121 features are missing. It puts
each kit into the example team, since alone a weapon that waits for a teammate's heal seems to play. Three sets whose
work lies in different files. All three add variants to the enums of `model/` and `events.rs`, a line each: nobody changes
another's. A feature is named by the census's words (`--with "hit.if"` takes them), the number is of kits that need it.
The numbers of this document and the ceilings
(tests/lean-principles.test.ts) are the lead's during the stage: each hand-back gives its sizes and feature rows.

**First, a preparation by one agent** (from round 90's final review), so that the three can work side by side:

- **Features all three need**: crit mode `expected`, no roll and every landing the mean, and events by the kind of skill
  behind them (done; eleven more weapons play). And an operator's own hit-stops as round 91 has them (done): a stop is its
  scale in each frame, a curve like a slow-down's.
- **Seams** (done). `act` in triggers.rs is a line a deed, a call into its subsystem's file; so is triggers.ts a line an
  action. `zones()` starts with the class's own and adds the buffs' (`add_buffs`, set B's); what statuses change of them is
  one more line there, a function of statuses.rs, which set A writes with its first status (an empty one before that would
  be code nothing uses). The four steps of applying statuses have a file, status_damage.rs, and ask for no hit: a deed
  calls them one after the other. Lists that everyone adds to have one entry a line, sorted.
- **Ceilings** (done) raised once for the whole stage: "Sizes" above.
- **The player's tests** (done): his rules one by one, the rule list's entries in the mutation test, random lists; the
  comparison also reads SP by source and energy by operator.
- **The cues round 88's list reads** (done): an infliction on the enemy, how full the Stagger bar and an ultimate's gauge
  are. The other example lists read three more: `stacks`, `status`, `statusLevel` (sets B and A).
- **Two rules in place of two refusals** (done). A finisher waits until no enhanced basic attack has the attack button
  (Laevatain, Yvonne, Zhuang Fangyi, Typhoeus): the compiler writes it into the finisher's condition, the core needed
  nothing. A jump among the frames another one skips is never reached; eight kits have one, and only what a cast's next
  press waits for had it wrong.
- Left: a combo without a window always counts as the next one of the key (gates.rs `combo_next`). The one there is,
  Camille's Hunter Pursuit, comes from the battle skill's button: whoever adds her decides what its cue reads.

**Set A, what a hit does to the enemy.** `afflict.rs`, `status_damage.rs`, `landing.rs`, `statuses.rs`; `hits.ts`,
`classes.ts`.

Done: a hit's condition, and of a branch one entry of the schedule that brings the hits in its place (two entries with
opposite conditions would both land where the first one's effect meets the other's condition: Ardelia's ram); a hit that
only staggers; what comes after a hit's damage; reactions made without an infliction or used up; what a trigger applies,
by the same steps as a hit's; the panel's damage against Staggered enemies; Electrification and Corrosion, which one
function of statuses.rs adds to a hit's zones, and Corrosion's growth, counted when someone asks for it and before a
stop holds it, so that no step of the fight is needed; what a kit makes of its reactions; the four physical statuses by
one procedure and a table (which use up Vulnerable, which land before their hit), a Breach's zone in the same function as
Electrification's; what a Shatter sets off; a cue on a reaction and its level; a hit whose damage is computed in its own
way (bonuses, another base, a burst's or a Crush's), as a damage class of its own in the compiler; a burst without an
infliction, an infliction used up in part, as a value of the fight says, and one of whichever element is there; a combo that
repeats what opened its window, which the window remembers; a hit that needs a Link, known as its cast starts; a hit's
strength in two numbers, one read before the hit does anything and one as it deals its damage, for what is known only then:
the infliction stacks it used up, and a base that buffs raise (Catcher's DEF); an enemy no control stops; a condition on a control.

A control and the stop it puts on the enemy are two things. Whether the control is on is a buff on the enemy that the
compiler makes for a control some kit asks for, but not one given as a kit gives its own: a given buff waits for the rest of
a stop that runs, and a control's time runs from its hit (giving.rs `put_control`). How long it stops the enemy is by
operator (statuses.rs `frozen_until`): an ordinary enemy stands still while any operator's lasts; one immune to controls
goes on, and only the debuffs of whoever gave the control wait.

Nothing of the set is left.

**Set B, what a kit remembers and gives.** `buffs.rs`, `giving.rs`, `resources.rs`, `conditions.rs`, `damage.rs`; `buffs.ts`,
`expressions.ts`, `attributes.ts`, `giving.ts`. Done: no kit lacks anything of it. How the less plain parts are said:

How long a buff lasts and how many layers come at once belong to what gives it (model/effects.rs `Giving`), not to the buff:
one kit gives the same buff for 15 s and for less. A buff given to one operator alone keeps its layers apart for each, so
the compiler makes it as many buffs as there are operators (team.ts `OwnedBuff`), and the core learns nothing new.

An attribute a buff changes is a `Value` where the core reads it (in buffs.ts: the panel's, and so much for each
layer of the buff that is on). Those behind ATK are a zone of their own: a percentage of ATK is of the base alone, while they
multiply the flat ATK too. They count by whole points, so what two such buffs give together isn't the sum of what each
gives; the compiler works out both cases (attributes.ts).

A buff on the speed of a cooldown takes so many more frames off it for each frame that passes (play.rs `pass_time`): the
core never works out when a cooldown will be over, only what is left of it, so nothing has to be put right when such a
buff comes or goes. What it multiplies the speed by is a whole number in the one kit that has it (Zhuang Fangyi), so no
part of a frame is ever left over; another number is refused.

The end of a combo's cooldown is the one thing that waits for a cooldown: a trigger that lights the icon then. It is
something to come in the schedule, for an operator who has such a trigger, and is moved whenever the cooldown is
(giving.rs `move_combo_cooldown_end`); no stop holds it, as none holds a cooldown. An operator with such a trigger and a
buff on the speed of the same cooldown is refused: the next frame something happens on is chosen before that buff
shortens the cooldown (play.rs `pass_time`). No kit has both; Zhuang Fangyi, who has the buff, plays beside Typhoeus.
Refused too is such a trigger where a combo has a window of its own.

Two things of the old engine are buffs here that the compiler makes (team.ts): a Link, which a trigger on a Link gained
hears being given; and the seconds a skill blocks its operator's ultimate energy.

**Set C, who acts, when, and what a cast's path is.** `triggers.rs`, `casts.rs`, `schedule.rs`, `gates.rs`, `acting.rs`;
`triggers.ts`, `acting.ts`, `skills.ts`, `listeners.ts`, `rules.ts`.

| feature (kits) | how |
|---|---|
| dives, dodges, the cues no list so far has | with the first list that needs them |

First: 21 weapons and gear sets that lack only this: Umbral Torch, Never Rest, Exemplar, Swordmancer, and so on.

**After the three sets, before a report plays them: stage fights.** Against 306 of the 451 enemies the example team plays
now. What some stages' enemies have of their own is refused by its field's name: `openingShield` 3, `breakPhases` 2,
`numberShield`, `teamBuff` and `statusRules` 1 each. They are one round of their own. An enemy without a
Stagger bar (14) or without attributes at the fight's level (20) stays refused, by that name: there is no fight to compare.

**Deleted in stage 1 because nothing that plays used it**, so to write again with its first kit, not to look for:
listeners on Combustion's ticks, control actions and their timers, a value's two
sides, a Lift's own end.

25 of the 31 operators left need all three sets, so the operators come in the last third. Until then a feature's proof is
its small test on a made-up kit, and the kits of one or two sets as soon as they play. The three agents merge often, and
begin with what frees a kit together:

| sets | kits | what each lacks |
|---|---|---|
| A and C | Ardelia, Antal | four of A's, then four of C's; two of A's, then six of C's |

A kit's stack (`resources.rs` `Stacks`) is a number, not buffs without effects, which was tried first: Pogranichnik keeps
up to 1000 SP in one, a gain at the cap changes nothing and tells nobody where a buff at its limit replaces the oldest, and
some amounts have the sign the fight gives them.

## Stage 3's map: statistics

`statistics.rs` has damage, landings and crits by hit and by status, SP by source, energy by operator, and the whole
damage over time as far as the player's report needs it. What the rest needs to be told, by whom:

| statistic | told by |
|---|---|
| uptime of buffs, debuffs, statuses | `buffs`, `statuses`: given, ended, held for so long |
| Stagger dealt, breaks, damage inside them | `stagger`: each blow with its operator, the break, its end |
| presses by skill, given up, waited for how long | `player`: the cue's frame, the press's, the gate that held it |
| SP and energy wasted | `resources`: what a full bar lost |
| the spread of a fight's damage by crits (the report's least, most and variance) | `damage::land`: each landing's chance and both damages are there; sums of them |
| contribution, on request | per landing its buffs that counted, with zone and value (`damage::zones` walks them one by one already), whether the enemy was Staggered; who made each stack of a status; who dealt each blow; SP by operator and source |

Two numbers to quote with every change there, since many copies multiply them (principle 16): the memory a process costs
and the time to its first fight. Before stage 3, on a loaded machine: 169 MB, of which the core with its fight 1.5 and the
game's data most; and 1.6 s, of which 0.9 load the code, 0.4 the data, 0.1 compile the team and 0.1 play 300 s. A second
team in the same process costs 1.5 MB and its compiling, so workers and processes are for the machine's threads, not for
teams.

For contribution the working out stays with contribution.ts. Its base (the panel, a hit's own bonuses, Links, finishers,
the enemy) is exactly what the compiler folds, so `folded.ts` gives those parts and the core only the ones above. It is a
list a landing, filled only when asked for, like the landings.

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
