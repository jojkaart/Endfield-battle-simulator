# Design

Status: **draft** (2026-10-18). Sections marked *open* wait on the formula
research or the first fixtures. Game terms: [glossary.md](glossary.md).

## Goals that shape the design

- **Correct numbers first.** Every number the engine produces must be
  traceable: which data, which formula step, which rule.
- **Fast enough to search.** Team search evaluates many scenarios, so one
  simulation must be cheap and must not do I/O or parse tables.
- **Portable engine.** The engine will be rewritten in Rust and validated
  against the same fixtures. Its inputs and outputs are therefore plain,
  serialisable data, and nothing else crosses its boundary.
- **Deterministic.** Same input, same output, bit for bit. Randomness (crit
  rolls) only through an explicit seed.

## Architectural principles

Which changes are reviewed against them, and how: [review.md](review.md).

These hold for all code, in TypeScript now and in Rust later. A change that
breaks one needs a recorded reason (in this document or the journal).

**Structure**
1. **Pure core, I/O at the edges.** The engine and every formula function are
   pure: no file, network, clock or global state. Loading, caching and
   display live in the outer layers. Anything pure can be tested with plain
   inputs.
2. **Data in, data out.** Layers talk only through serialisable data
   (`DataBundle`, `Scenario`, `Result`), described by versioned JSON Schemas.
   Inputs are validated against the schema at each boundary. The schemas are
   the contract the Rust engine must meet.
3. **Separately testable subsystems.** Stat aggregation, resources (SP,
   energy, cooldowns), buffs, reactions and damage are each callable on
   their own with explicit inputs, so they can be tested without a whole
   timeline.
4. **A library earns its place.** Standard, widely used ones are fine (the
   owner, 2026-12-22); bloat from one that is barely used isn't. It goes in
   when it replaces code we would have to write and keep right, with only
   the features we use, and comes out when little of it is used. The
   TypeScript engine imports nothing outside its own package.

**Correctness**
5. **One place per rule.** Each formula zone, stacking rule or constant is
   implemented once, named after the game concept, and cites the source it
   was verified against (wiki page, fixture, table). No copies of a rule
   elsewhere.
6. **No magic numbers.** Game constants come from the tables (`BattleConst`
   and others). Values not found in any table go in one constants module,
   each with its source and a note that it isn't table-backed.
7. **Fail loudly.** Unknown IDs, unmapped attribute types, unsupported
   SkillData/BuffData nodes and illegal rotation actions are errors, never
   defaults or silent skips. A supported subset that's explicit beats a
   guess.
   **A log's replay says what it rejected** (the owner, 2026-12-23: "If
   something that happened in the logs is rejected, it needs to be
   mentioned, at least as a summary that indicates how much of that
   happened"). Whatever the log shows, a press of any kind or a hit, is
   either played as logged or counted in the result's summary: dropped,
   played as another skill, played late, or played though the rules say it
   wasn't possible, with how many and how much damage. The counts add up to
   the log's presses and hits; one that fits no kind is counted as
   unexplained, never left out. It holds for every view that replays or
   simulates a log, on either engine.
8. **Explicit units in types.** Branded types for ticks, seconds, IDs
   (`CharId`, `SkillId`) and ratios. Percentages are stored as ratios
   (`0.2`, not `20`) and converted only in the data adapters and the UI.
9. **Deterministic.** No `Math.random`, no `Date`, no dependence on object
   key or hash order; events have a defined total order; random crits only
   from a seeded generator passed in.
10. **Explainable results.** Every hit carries its multiplier-zone breakdown
    and every stat its contributions (base, weapon, gear, buffs), so a wrong
    number can be traced to one step and compared with an in-game stat panel
    or a ZMDLogs hit.

**Testing**
11. **Every expected value has provenance.** Fixtures record where each value
    came from and which game version and data commits it was checked
    against. An expected value is never changed just to make a test pass; the
    reason (balance change, bug fix, better source) goes in the commit and
    the journal.
12. **Test at every level:** unit tests per zone and adapter; property tests
    for invariants (more ATK never lowers damage, the DEF curve is continuous
    at 0, totals equal the sum of hits); fixture tests against in-game
    values; cross-source table checks; differential checks against the
    reference simulators with a loose tolerance.
13. **Bugs become tests.** A fixed wrong number gets a test that would have
    caught it.
14. **Green before merge.** Lint, typecheck and all tests pass locally and in
    CI before anything reaches `main`. A failing test is fixed, not skipped.
15. **Effects share primitives.** Everything that changes damage (stat
    panel attributes, kit and equipment buffs, battle-log buffs, timeline
    buffs) becomes the same `Modifier` (zone, value, element / skill-type /
    staggered filters, source), summed by one function per zone
    (`packages/engine/src/effects.ts`). Similar effects in the game are data
    for these primitives, never their own code; no operator- or
    weapon-specific branches in the engine.

## Layers

```
 data/ submodules ──► [data]  ──► DataBundle (JSON)
                                      │
 Scenario (JSON) ─────────────────────┼──► [engine] ──► Result (JSON)
        ▲                             │        ▲
        │                             │        │
     [search] ───── generates many scenarios ──┘
        │
     [cli] / [web]  read and display Results
```

| Layer | Does | Doesn't |
|---|---|---|
| **data** | Reads raw tables from the `data/` submodules, adapts each source's quirks (int64 IDs, string-encoded numbers, i18n), normalises them into a `DataBundle`; cross-checks sources. | Any game logic beyond renaming and joining. |
| **engine** | Pure function `simulate(bundle, scenario) → result`: stat aggregation, timeline, resources, buffs, reactions, damage. | I/O, table parsing, search, display. |
| **search** | Builds scenarios from constraints (must-include, exclude, owned weapons and gear), calls the engine, ranks results. | Damage logic. |
| **cli / web** | Run scenarios and searches, store and show results. | Damage logic. |

Only the engine is ported to Rust. The TypeScript data layer can keep
producing the same `DataBundle` JSON for it.

## Where the rest is

The design by subsystem (2026-11-16: design.md was one 2,700-line file; its sections moved, unchanged, to these files):

- [Data layer](design/data.md): DataBundle (sketch); Skills and buffs from SkillData / BuffData
- [The lean core](design/lean-core.md): the core simulations are moving to: its principles, its migration, what there is, the settled rules, the features still missing
- [The timeline engine](design/timeline.md): Input: Scenario; Rotation; Stepping API; Time; Skill timing; Simulation model; Engine modules; Order within a frame; Output: Result
- [Engine assumptions: the evidence](design/assumptions.md): each engine reading's measures and logs, by id and reading
- [Rotation search](design/search.md): Payoffs and chains; Pruning the search
- [Gear from the logs](design/gear.md)
- [What a failed dodge costs](design/failed-dodge.md): the numbers to quote, and why rules runs don't have it (round 137)
- [What an enemy that moves costs](design/moving-enemy.md): by reach and operator, and why nothing is built for it (round 148)
- [Rule-based rotations](design/rules.md): the rule driver's speed (rounds 55, 57); Hot-path shapes (what a record's shape costs: a speed brief reads it first)
- [Damage](design/damage.md): Damage distributions
- [Fixtures and tests](design/tests.md)
- [Diagnosis views](design/diagnosis-views.md): which command answers a question about a log
- [Code layout, lessons and open questions](design/notes.md): Code layout (proposed); Lessons from the reference simulators; Open questions

A citation like `docs/design.md "Payoffs and chains"` in older text (the journal) names a section now in one of these files: the list above says which.
