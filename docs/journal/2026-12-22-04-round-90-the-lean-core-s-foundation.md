## 2026-12-22: Round 90: the lean core's foundation

Goal: stage 1 of [the lean core's migration](../design/lean-core.md#the-migration): the round-87 prototype becomes the
package `packages/lean`, its kit compiler in TypeScript and its core in Rust (the owner, this round), written so a person
who knows the game can check it, with tests that hold the principles. The engine keeps playing everything.

### The plan

**For whom.** Stage 2's three agents, who add kit features side by side, and whoever checks a rule by reading it. The
prototype is the specification and the test oracle, not the text.

**Written afresh, not ported file by file.** Carving up the working port needs both hand-overs at once for as long as it
lasts, everything numbered twice. The engine and the TypeScript prototype judge every step instead.

**The border is one text each way.** The compiler returns a plain nested object (`skills`, `hits`, `buffs`, conditions as
`{ all: [{ buff: 3 }, …] }`), which crosses as JSON; `model.rs` and `listeners.rs` are its one description, and what they
don't know, or miss, is refused at load by its path. `core.ts` refuses `undefined` and numbers that aren't finite, which
JSON would turn into "none". One call plays a list of fights and answers with their statistics; every landing and the last
state only on request. A panic's text reaches Node, and the instance goes.

**The core** (`packages/lean/core/src/`): `Model` is read-only; `Fight` is the state, a struct of each subsystem's struct
with private fields. A rule is a function of `(&Model, &mut Fight, …)`. Each file uses only those above it, but for
triggers and landings, which set each other off.

| files | what they hold |
|---|---|
| `ids`, `time`, `listeners`, `model` | numbers of things; frames and clocks that stand still; the compiled fight |
| `events` | what happened, one queue; whoever adds events has them heard |
| `acting`, `buffs`, `resources`, `schedule`, `stagger`, `statuses`, `stops`, `windows`, `random` | the state, a subsystem each: its timers and what holds them |
| `statistics` | what the rules tell and no rule reads |
| `fight` | the state together |
| `conditions`, `damage`, `holds` | what the rules read; a hit's number; whose timers a stop holds |
| `afflict`, `giving`, `landing`, `triggers` | statuses, buffs, a landing's phases, what a trigger does |
| `casts`, `teammates`, `play`, `border` | a press and its path; a teammate's own attacks; the loop; what Node calls |

**Folded by the compiler**: a zone's start (the whole ATK behind the enemy's defence, resistance, Arts Intensity), each
modifier's worth in its class, a status's strength by level, Stagger with the operator's strength and what the enemy takes,
energy's efficiency, who hears each event. What a class's and a hit's numbers were made of stays in Node beside the names
(`folded.ts`: the number is always worked out from its recorded parts, so they can't differ), for a report.

**Libraries**: `serde` and `serde_json` read and write the text, `serde_path_to_error` says where a mismatch sits.

### The plan review's points

First set: (1) proof from the first step: see "Written afresh"; the files were ordered so that a fight's border, state and
hits stood before the rest. (2) Files split by what they know: stops and the event queue low, holding and hearing high; the
one circle is triggers ↔ landing. (3) No clock table: each owner holds its own timers (`hold` beside them), `holds.rs` calls
them. (4) The player without `nextChange` first, measured. (5) `features.ts` goes: each part takes a kit's object apart and
refuses the rest; one list of describing fields. (6) Listeners come compiled; one enumerator in TypeScript, one match in
Rust. (7) The comparison reports named end-state numbers per owner. (8) One condition language for kits and cues. (9) An ATK
buff's effect is its share times its value, folded per class. (10) Combo windows in a file of their own; no sums kept so far.

Second set: serde, not a reader of our own; statistics come back, landings on request, a list of seeds a call; a rule's
test is a synthetic kit through the compiler, played on both sides; listeners are nested lists; port or afresh: above.

### What came of it

- **The package**: [lean-core.md "What there is"](../design/lean-core.md#what-there-is). 3361 lines of Rust in files of at
  most 213, about 2000 of TypeScript. 64 of 145 kits play, 121 features are missing and refused by name.
- **Equal to the engine**: the example team from both starts, by presses and by its rule list, and all its builds the
  compiler takes (another weapon, gear set or controlled operator, about 100 of 175), in every landing's frame, hit, cast
  and crit, damage within 7e-16, and the state in between and at the end.
- **Speed**: a rule run 19.4 ms against the prototype's 20.2 with one team, 18.4 against 24.0 with four in turn (one
  process, taking turns, a loaded machine). Statistics cost less than the measurement can tell.
- **No kept sums.** The prototype's largest gain; here under a tenth of a rule run, so not worth a table of what makes
  them stale and a mode to check them.
- **Found on the way**: a fight shorter than a minute reported no damage for its first minute (a rule's own small test
  showed it, no whole fight did).
- **The tests** hold the principles, 36 rules one by one, the refusals, the whole fights, and that every kind of entry of
  the compiled fight matters or is on a list with why not.
- **A changed .rs file** re-runs the tests that build the core and no other: before, scripts/test-inputs.ts had it among
  the inputs of every test.

**Decided on the way.** The core in Rust from the start, one WebAssembly build, serde at the border (the owner). Statistics
in the core, contribution's data on request (the owner). Not equal to the old engine where it is wrong (the owner): nothing
of that kind met a rule this stage has. A settled rule with no reason found is listed, with whether to remove it from the
engine first ([lean-core.md "Settled rules"](../design/lean-core.md#settled-rules)); none was removed.

**The code reviews.** The first, of the rules: buffs whose giver was missed, words the core lacked, events by name rather
than by number, statuses no longer welded to a hit, tuples and bare numbers named, comments with the game's reason. All
answered in commit aac5f8d2 but two: `met` stays a plain element until a forced reaction needs none (principle 2), and the
statistics stay inside `Fight`, since taking them out adds a parameter to some 25 functions. The final one, of the player,
the gates and those answers: 900 random rule lists on both engines without a real difference. Fixed: a list's `filler`
was never read and four mistakes in a list went unsaid (now refused by name), the comparison called an infliction that
had run out a difference, presses out of order turned the clock back (now refused), and a file saved while cargo ran
could keep a wrong core. The rest is the [preparation of stage 2](../design/lean-core.md#stage-2s-map).
