## 2026-12-22: Round 90: the lean core's foundation

Goal: stage 1 of [the lean core's migration](../design/lean-core.md#the-migration): the round-87 prototype becomes the
package `packages/lean`, its core written again by subsystem so a person who knows the game can check it, with tests that
hold the principles. The engine keeps playing everything.

### The plan

**For whom.** Stage 2's three agents, who add kit features side by side, and whoever checks a rule by reading it. The
prototype (one 2,100-line closure) is the specification and the test oracle, not the text.

**One core for any team: module-level arrays of fixed capacity.** The core is its modules; there is no core object.
`load(compiled)` copies a team's tables in, `start(seed)` begins a fight. V8 gives one set of functions full speed and a
second closure over the same code half (round 87), and fixed arrays need no second set. Cost: one fight at a time in a
thread, and state at module level, which design.md's first principle forbids. That is written under lean-core.md's
"Exceptions": the state is one block that `start` writes whole, and a test plays teams in turn over junk.

**One declaration each for the compiled tables and for the state** (`tables.ts`, `state.ts`): per column its name,
capacity, value at a fight's start, the file that writes it, and for a timer the clock it runs on. The arrays, `load`'s
capacity refusals, a fight's start (one copy of a filled block), the snapshot, "shift every timer of the enemy's clock" and
the owner test all read it. Ids are typed (`Skill`, `Buff`, `Hit`… as declared enums, no run-time code), so a wrong kind
of id doesn't compile and an index needs no `!`.

**The files** (`packages/lean/src/core/`, imports downward only), and what each writes:

| file | what it holds | columns |
|---|---|---|
| `words.ts` | every named number: events, actions, conditions, steps of a frame, clocks, flags, "none" | none |
| `tables.ts`, `state.ts` | the two declarations | all, at `load` and `start` |
| `conditions.ts` | conditions and values, and the event they read | the event read |
| `schedule.ts` | what is still to land: add, take, move, cancel, skip | `item…` |
| `buffs.ts` | the instances: give, end, run out, tick, used up by a cast | `buff…` |
| `damage.ts` | a class's sums, a landing's number, its crit, the landing log | `sum…`, `log…` |
| `resources.ts` | SP, ultimate energy, Stagger, cooldowns, combo windows | `sp…`, `energy`, `stagger…`, `ready`, `window…` |
| `enemy.ts` | inflictions, reactions, Vulnerable, Lift, Shatter | `infliction…`, `reaction…`, `vulnerable…` |
| `clocks.ts` | slow-downs and whose timers each holds | `stop…`, and the timers it shifts |
| `events.ts` | the queue of events and who listens | `event…` |
| `actions.ts` | what a trigger does | none |
| `landing.ts` | a landing as the list of its phases | none |
| `casts.ts` | a press: costs, hits, chain, jumps, end | `acting…`, `skip…`, `chain…` |
| `teammates.ts` | their basic attacks | none |
| `fight.ts` | start, press, the loop over what is due | the frame |
| `gates.ts` | what a press waits for, the buttons, the next change | none |

**Rules that become tables**: the order in a frame, each timer's clock (in the state's declaration), element to reaction,
a status's length and strength by level, which zones multiply. The engine's own tables fill the last four through the
compiler; a test compares the frame's order with the engine's `IN_FRAME`.

**Folded by the compiler.** Damage becomes ATK × a product of zones that each start at what the panel gives: base ATK, ATK
%, flat ATK, attributes and defence go into the ATK sum's start and into each ATK buff's share, resistance and Arts
Intensity into theirs. A status's strength by level takes in the level coefficient; Stagger dealt the operator's strength
and the enemy's taken; energy the efficiency; the SP rate the frame rate; an SP gain its listeners. The compiler keeps the
parts (`node scripts/lean.ts explain`).

**What goes.** The Rust port and the generated code. Every opcode, flag, field and state column no accepted kit on the
supported team uses (measured over 136 builds): enemy attacks and charges, control timers, a Lift's own end, 11 conditions
and values, two actions, five flags. The state view, the running total, the second key per scheduled item, packed origins,
negative hit ids. Kept counters (a cast's hits left, consuming hits, instances, "is a stop running", "is anything
recording") each go unless `bench` shows they earn a tenth together; what stays is in the table of kept sums.

**The compiler** splits the same way (ids, expressions, classes and buffs, hits, skills, triggers, listeners, fight), and
each part refuses what it doesn't know where it reads it, all gaps in one error. The separate list of supported fields
(`features.ts`), kept in step by hand, goes.

**The simplest version considered**: the prototype's functions cut into files over the same numbered slots, nothing kept but
the block. It would be done in a day and as fast, but its text is what the owner asked to be rid of. Simpler than the
plan in one more way: no declaration, each file making its own arrays. It loses the snapshot, the start and the clocks'
shift from one place, which are then three lists to keep in step.

**Proof.** After each file: every landing, crit and end state of the example team equal to the engine's (2 seeds, both
starts), the rule driver's presses equal. At the end 136 builds, a changed entry in each table seen, µs per landing with one
team and with several in turn, before and after.
