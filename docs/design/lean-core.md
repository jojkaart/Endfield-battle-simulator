# The lean core: principles and migration

Simulations move to a small core that plays a fight on fixed blocks of numbers, fed by a kit compiler; the owner's
decision, 2026-12-22, on round 87's prototype ([timeline.md "A lean core, prototyped (round
87)"](timeline.md#a-lean-core-prototyped-round-87): the same hits at about a sixtieth of the cost). This file holds the
principles that keep it lean, for every round that touches it, and the migration's plan.

The owner's aim: a core that gets every feature it needs without gathering complexity it could avoid. Today's engine
shows how that happens. No round made it slow or large; each added one record, one option or one special case that was
right on its own. So a principle here is something a round can be refused for, and wherever a test can hold it, a test does.

## Principles

The project's own principles ([design.md](../design.md#architectural-principles)) hold too. These are stricter.

**What goes in**

1. **The core holds the game's rules and nothing else.** Kits are the compiler's. Players, rule lists and searches are
   the drivers'. Explanations are the reports'. The core knows no operator, weapon, gear or enemy id. *(Test.)*
2. **A feature needs a customer.** It goes in for a named kit, stage or team that can't be played without it, never for a
   case that might come. Before a new opcode or table: can the compiler say it with the ones there are? An opcode, table
   or state field that no kept kit compiles to is deleted. *(Test: each opcode has a kit.)*
3. **What the fight doesn't change, the compiler decides.** Levels, potentials, gear, who matches which event, a settled
   reading of an open question: all constants in the tables. The core branches only on what happens in the fight.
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

**How it stays small**

13. **Size is a number we watch.** A test holds ceilings: the core's lines of code (comments left out), its opcodes and its
    state fields. They start at what the first stage needs and rise only in a commit of their own that says what was tried
    instead. The aim for the finished core is under half of today's timeline code (about 9,000 lines).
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
