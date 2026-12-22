# The lean core: principles and migration

Simulations move to a small core that plays a fight on fixed blocks of numbers, fed by a kit compiler; the owner's
decision, 2026-12-22, on round 87's prototype ([timeline.md "A lean core, prototyped (round
87)"](timeline.md#a-lean-core-prototyped-round-87): the same hits at about a sixtieth of the cost). This file holds the
principles that keep it lean, for every round that touches it, and the migration's plan.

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
  *(The compiler holds the ownership; a test the 400 lines of code a file and the cycles.)*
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

A round that must break one of these writes down which, why, and what would let it be undone, here under "Exceptions".

### Exceptions

None.

### Meant differences from the old engine

None yet.

## The migration

A round may be one agent or several. Each stage is merged on its own, and the old engine plays everything until stage 3.

| stage | what | done when |
|---|---|---|
| 1. Foundation | the package (`packages/lean`): the compiler in TypeScript, the core and the player that follows a rule list in Rust, split by subsystem, one core playing any team it is given at full speed, the comparison and the tests of the principles above | the prototype's folder is gone, and the example teams it supports compare equal in the suite |
| 2. Every kit | the common features first (trigger cooldowns, a hit's conditions, stacks, all four reactions, forced ones, the physical statuses), then those of one or two kits; crit modes, dives, dodges, food, enemy attacks | every kept kit and the logs' presses, played as simulations, compare equal on both engines, or are refused for a reason written here |
| 3. In use | rule lists, the example checks, every statistic today's reports show, contribution and the gear loop play on it, a refused team falling back by name | `efsim rules` and `gear-loop` use it by default; what they used of the old engine is deleted |
| 4. The searches | the guided search's analysis, the rollouts, the tree search | the planning code no longer reads old engine states, and those are deleted |
| 5. One engine | the log check (its pinned hits, hidden holds and several targets) on the lean core, through a driver of its own | decided after stage 3, on what the check would need inside the core: if it can stay outside the core, the old engine goes |

From stage 2 on, each stage also reports how close the new core comes to the logs beside the old engine, and "compare equal"
above means equal but for the meant differences.

Stage 5 is the open one, and the aim. Round 87 left the log check on the old engine, because a log replay would hardly get
faster. But speed isn't the reason to move it: the finest check against the game, hit by hit, should judge the core we use, and
as long as the old engine lives, every rule is written twice. What has to be found out is
whether the check's needs fit in a driver, or would bring back the complexity these principles keep out.
