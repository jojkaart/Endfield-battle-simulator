# The lean core: principles and migration

Simulations move to a small core that plays a fight on fixed blocks of numbers, fed by a kit compiler; the owner's
decision, 2026-12-22, on round 87's prototype ([timeline.md "A lean core, prototyped (round
87)"](timeline.md#a-lean-core-prototyped-round-87): the same hits at about a sixtieth of the cost). This file holds the
principles that keep it lean, for every round that touches it, and the migration's plan.

The owner's aim: a core that gets every feature it needs without gathering complexity it could avoid. Today's engine
shows how that happens. No round made it slow or large; each added one record, one option or one special case that was
right on its own. So a principle here is something a round can be refused for, and wherever a test can hold it, a test does.

## Principles

**Complexity has to have a useful purpose** (the owner, 2026-12-22). Every principle below is a case of it. Whoever adds a
part, a step or an exception says what it is for: a rule of the game that a team comparison needs, a measured speed, a
mistake it prevents. Without such an answer it doesn't go in, and what has lost its purpose comes out.

The project's own principles ([design.md](../design.md#architectural-principles)) hold too. These are stricter.

**What goes in**

1. **The core holds the game's rules and nothing else.** Kits are the compiler's. Players, rule lists and searches are
   the drivers'. Explanations are the reports'. The core knows no operator, weapon, gear or enemy id. *(Test.)*
2. **A feature needs a customer.** It goes in for a named kit, stage or team that can't be played without it, never for a
   case that might come. Before a new opcode or table: can the compiler say it with the ones there are? An opcode, table
   or state field that no kept kit compiles to is deleted. *(Test: each opcode has a kit.)*
3. **What the fight doesn't change, the compiler decides.** Levels, potentials, gear, who matches which event, a settled
   reading of an open question: all constants in the tables. The core branches only on what happens in the fight, and it
   holds no code that works out something a fight can't change (the owner, 2026-12-22). A calculation whose inputs are
   all fixed is the compiler's; one with some fixed inputs has them folded together first. The prototype still
   multiplied fixed numbers at every hit: an operator's base ATK, ATK % and flat ATK; the enemy's defence and
   resistance; Stagger strength with the enemy's Stagger taken; the SP rate over the frame rate. *(The fresh reader of a
   branch looks for these by name.)* How a folded number came about stays visible: the compiler can print its parts.
4. **No switches in the core.** The core plays one set of rules. An open reading is supported only where a simulation is
   compared under it, and then as other table values, not as a second path through the code. Any other is refused by name.
5. **One mechanism for one kind of thing.** One schedule, one buff store, one condition language, one place that sums a
   hit's modifiers. A second way to do something replaces the first in the same round or doesn't go in.

**What a fight's state is**

6. **Nothing is created while a fight plays.** Every number lives in the block and is changed in place. *(Test: no
   allocation per landing.)*
7. **No field exists only to be reported.** The core writes the landings and what each needs to be explained; a report
   works from that, or plays the fight again with an observer. History, sources and labels never sit in the state.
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
    accident; but the two engines must agree with each other, or the comparison proves nothing.
11. **Proven against the old engine, and the proof is proven.** Every feature arrives with a fight that uses it, equal
    landing by landing and at the end, and with the check that the comparison fails when that feature's table is changed.
12. **One engine in the end.** Two copies of every rule are the opposite of simple; they are the price of moving safely.
    Every stage ends by deleting what it replaced. While both exist, a rule change goes into both in the same round.

**How the code is written**

The aim: someone who knows the game can open the file for a rule, read it once, and say whether it is right. The prototype
was written to be measured and fails this (one function of 2,178 lines; names like `cc`, `bo`, `z`; `side & 1024`; calls
with nine numbers in a row). Flat data is the design; code that is hard to read isn't part of it. A name, a named constant
and a comment cost nothing when a fight runs, and V8 inlines a small function in a hot path.

- **Names are the game's words, written out.** `buffEnd[slot]`, `staggeredUntil`, `landHit`: the glossary's terms, and the
  old engine's name where a function does the same job. A short name only for a loop's index or a formula's symbol inside
  a few lines. A unit that isn't obvious is in the name (`delayFrames`).
- **No bare number means something.** Opcodes, flags, sentinels and slots are named constants declared once, in one file.
  "None" has one name and one value for each kind of id. An id is one kind of thing: no second meaning in its sign or its
  high bits.
- **A function does one thing, and its name says all of it.** A game rule is one function, and a landing reads as the list
  of its phases. A function that answers a question changes nothing; one that changes the state says so by its verb.
  *(Lint: at most 40 lines of code and 5 parameters.)*
- **A file is one subsystem.** Statuses, buffs, SP and energy, clocks, casts, landings: each owns its columns of the block,
  and only that file writes them. Others call its functions. Imports go one way, without cycles. *(Lint: at most 400
  lines of code; test: the owner of each column.)*
- **Reading and writing the block looks the same everywhere.** One way to lay out a table, to take a row, to walk the
  active buffs, to add and remove. Someone who has read one subsystem can read them all.
- **Straight code before clever code.** Early returns instead of nesting, a plain loop instead of a trick, no assignment
  inside an expression, one statement a line. *(Lint, with lines of at most 120 characters.)* A trick for speed stays only
  with a comment giving what it saves, measured, and what the plain form would be.
- **Repeat it twice, share it the third time.** No helper, option or parameter for a caller that doesn't exist, and no
  layer that only passes a call on. Two rules that look alike but have different reasons in the game stay apart.
- **A comment says why.** Each rule's function has one or two lines: the game rule in plain words and where it comes from
  (table, wiki, log, in-game test). What the code does is the code's to say; what it used to do is the journal's, not a
  comment's. No round numbers and no log ids in the core.
- **The type checker works for us.** Ids of different kinds are different types where they cross a function's boundary, so
  a buff can't be passed as a skill. The `!` that typed arrays force on every read is confined to the lowest helpers
  or switched off by the package's compiler setting, never sprinkled over the rules.
- **Dead code goes the day it dies.** Nothing commented out, no unused branch kept in case, no to-do without an owner in
  the open problems.
- **A rule is tested by its name.** Each rule has a small test on a synthetic kit, stating the rule in its title, beside
  the comparison of whole fights. The comparison says that something is wrong; the small test says what.

**Rules as tables, and rules as code** (the owner's question, 2026-12-22: a compiler for the game's rules, as for kits?)

- **What the game has as a table is a table here**, declared once in a form a person can read, and turned into constants
  and flat columns as the core is built: the order within a frame, which clock each timer runs on, which infliction meets
  which to make what, a status's durations and strength by level, which zones add and which multiply, what each phase of
  a landing reads. Where the old engine can read the same table, it does: one rule less written twice while both live.
- **The block's layout is one declaration**: each column's name, kind, size, owner and whether a branch copies it. The
  arrays, the snapshot and the owner test come from it; nobody writes an offset.
- **What the game has as a procedure is a plain function.** A kit language pays because about 150 kits say the same few
  things; a rule is said once. A language able to say every rule would be a programming language of our own, with its own
  bugs, no type checker and no debugger. V8 already compiles a readable function.
- **One core for every team, or code made for one team?** Constants in tables are looked up; code generated for a team
  would have them written in, and leave out every feature the team lacks. Round 87 tried it only on the conditions and
  the listener lists, under a tenth of the time, and won a tenth at most, so the question is open for the whole core. The
  price is known: new code starts cold (about 80 ms, some 30 fights to full speed), which a gear sweep would pay at every
  build unless the numbers stay in tables and only the kits' structure becomes code; and a set bonus or a weapon's
  effect is structure, so even then many builds would need new code. A gear search may not get slower for it (the owner,
  2026-12-22): one warm core for every team is the default, and code for one team at most an extra for long searches on
  one fixed build. It is measured at the end of
  stage 2, when the core has every feature and a team uses few of them. Until then nothing may stand in its way: the
  core reads fixed facts only from the compiled model, so a generator could replace a read by its value.
- **If readable code is ever shown to cost speed** (`bench`, not a guess), the first tool is a build step that inlines
  the marked functions, the rules' text unchanged; the larger one is Rust, whose compiler does this by itself.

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

## The migration

A round may be one agent or several. Each stage is merged on its own, and the old engine plays everything until stage 3.

| stage | what | done when |
|---|---|---|
| 1. Foundation | the package (`packages/lean`), the core split by subsystem, one core playing any team it is given at full speed, the comparison and the tests of the principles above | the prototype's folder is gone, and the example teams it supports compare equal in the suite |
| 2. Every kit | the common features first (trigger cooldowns, a hit's conditions, stacks, all four reactions, forced ones, the physical statuses), then those of one or two kits; crit modes, dives, dodges, food, enemy attacks | every kept kit and the logs' presses, played as simulations, compare equal on both engines, or are refused for a reason written here |
| 3. In use | rule lists, the example checks, contribution and the gear loop play on it, a refused team falling back by name | `efsim rules` and `gear-loop` use it by default; what they used of the old engine is deleted |
| 4. The searches | the guided search's analysis, the rollouts, the tree search | the planning code no longer reads old engine states, and those are deleted |
| 5. One engine | the log check (its pinned hits, hidden holds and several targets) on the lean core, through a driver of its own | decided after stage 3, on what the check would need inside the core: if it can stay outside the core, the old engine goes |

Stage 5 is the open one. Round 87 left the log check on the old engine, because a log replay would hardly get faster. But
speed isn't the reason to move it: as long as the old engine lives, every rule is written twice. What has to be found out is
whether the check's needs fit in a driver, or would bring back the complexity these principles keep out.
