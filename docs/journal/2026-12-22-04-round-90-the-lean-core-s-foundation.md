## 2026-12-22: Round 90: the lean core's foundation

Goal: stage 1 of [the lean core's migration](../design/lean-core.md#the-migration): the round-87 prototype becomes the
package `packages/lean`, its kit compiler in TypeScript and its core in Rust (the owner, this round), written so a person
who knows the game can check it, with tests that hold the principles. The engine keeps playing everything.

### The plan

**For whom.** Stage 2's three agents, who add kit features side by side, and whoever checks a rule by reading it. The
prototype is the specification and the test oracle, not the text.

**The border is one function that takes a text and gives one back.** The compiler returns a plain nested object (`skills`,
`hits`, `buffs`, conditions as `{ all: [{ buff: 3 }, …] }`), it crosses as JSON, and `model.rs` reads it into structs and
enums. The Rust structs are the one description: a field that is missing, one that nobody reads or a word no enum has is
refused at load, by its path (`skills[3].cooldown`). A press schedule or a seed goes in the same way, the report or the
landings and end state come out. That needs a JSON reader (no crates), about 100 lines, and about a millisecond a team, of
some 16 for compiling it. For it there are no numbered opcodes, no table list kept twice, no offsets, `unsafe` in one
place, and a compiled fight that can be printed, diffed and written by hand in a rule's test.

**The core** (`packages/lean/core/src/`). `Model` is read-only; `Fight` is the state: one struct of the subsystems' structs,
each of fixed size with private fields, so only its file changes it. A rule is a function of `(&Model, &mut Fight, …)`.

| file | what it holds |
|---|---|
| `json.rs`, `model.rs`, `border.rs` | reading and writing text; the compiled fight; the one function Node calls |
| `conditions.rs` | whether a condition holds, what a value is |
| `schedule.rs` | what is still to come: an enum of the kinds, in the order of a frame |
| `buffs.rs` | the active buffs: give, end, run out, tick, used up by a cast |
| `damage.rs` | a class's sums, a hit's number, its crit, the landings |
| `resources.rs`, `windows.rs` | SP, ultimate energy, Stagger, cooldowns; combo windows |
| `enemy.rs` | inflictions, reactions, Vulnerable, Lift, Shatter |
| `clocks.rs` | slow-downs, and whose timers each holds |
| `events.rs`, `triggers.rs` | what happened and who hears it; what a trigger does |
| `landing.rs` | a landing as the list of its phases |
| `casts.rs`, `teammates.rs` | a press, its chain, jumps and end; a teammate's own attacks |
| `fight.rs`, `gates.rs`, `player.rs` | the loop; what a press waits for; the player that follows a rule list |

**One core for any team** follows: `load` replaces the model, and Rust has no second closure to slow down.

**Folded by the compiler.** Damage is ATK × a product of zones that start at what the panel gives: base ATK, ATK %, flat
ATK, attributes and defence go into the ATK sum's start and into each ATK buff's share, resistance and Arts Intensity into
theirs. A status's strength by level takes in the level coefficient; Stagger dealt the operator's strength and the enemy's
taken; energy the efficiency; the SP rate the frame rate; every event its listeners.

**What goes.** The prototype's core, its Rust port, its generated code. Every feature no accepted kit on the supported team
uses (measured over 136 builds): enemy attacks and charges, control timers, a Lift's own end, 11 conditions and values, two
actions, five flags. Of the kept sums (a class's zones, the next buff to run out or tick, a cast's hits left, consuming hits
on their way, instances of a buff, "is a stop running", "is anything recording") only those that `bench` shows to earn a
tenth together. `features.ts`, the list of supported fields kept in step by hand: each part of the compiler refuses what it
doesn't know where it reads it, all gaps in one error.

**The simplest version considered.** Flat number tables by name, as in the prototype: no JSON reader, but two languages
agreeing on 190 names, which column is an index into which, and numbered kinds. A border of many functions (`press`,
`advance`, `sp`…): not needed once the player is in Rust. No model structs, reading the text's tree as the fight plays:
slower than the engine.

**Proof, in this order.** Border, state and rules by press replay: every landing, crit and end state of the example team
equal to the engine's (both starts), then 136 builds; the gates and the player: the same presses; the principles' tests; the
map for stage 2. µs a landing and ms a rule run against the prototype's, one team and several in turn. If it doesn't all
fit, it stops at the end of one of these.
