## 2026-12-23: Round 103: the first command on the lean core, efsim rules

Goal: stage 3 of the lean core's migration. Its plan
([lean-core-stage3.md](../design/lean-core-stage3.md)), reviewed before any
code, and its first step: `efsim rules`' report and tables play on the core.

**Done.**

- What a report asks of a list's fights comes from the core
  (packages/lean `RuleFight`): each run's sums, the presses with their rules,
  the damage by minute and its spread by crits, and which presses cut an
  ultimate's buff short.
- `efsim rules` compiles all it will play first (cli ruleruns.ts
  `listPlayer`). If the core refuses any of it, all of it plays on the old
  engine, unchecked, and the first line and the `--json` record say so.
- team-ab puts a variant and the plain run into one table and doesn't compare
  two sides that played on different engines.
- `rules --search` is gone: `--guided` finds what it couldn't.

**Numbers.** One list's report takes 1.9 s where it took 10 (0.9 of it is
loading the code); 32 seeds of it 2.6 s. Every number a report has of a fight
is the old engine's in all 208 compared (the example teams and their variants,
both starts, 8 seeds), since round 101 made the two engines agree on a
Corrosion that two overlapping stops hold; before it, in 186.

**Seen on the way.** The list of examples/variants/typhoeus-arcane-int fails
the example checks on both engines: in 10 of 16 fights Arcane's battle skill
cuts her ultimate's buff `int_amp_ult2`. No test holds the variants' lists to
those checks.

**Decisions.**

- One engine for everything in a report, never two numbers from two engines
  beside each other. The searches will refuse what the core refuses instead of
  falling back: on the old engine they couldn't check their lists once the old
  checks are deleted.
- The check for a cut ultimate leaves out a later press that can't start on
  its frame. The old one makes it as soon as it can, up to seconds later, and
  looks only then. On the example teams' lists without their guards (52
  fights) it names 112 cuts, the core's 128; with that one change the old one
  names the same 128.
- No loading of commands one by one: it would save 0.09 of 0.67 s.

**Dead ends.** The cut check first replayed whole fights; it needs only the
presses until the buff's end. A reference rotation that hands control to
another operator was first read as the player taking control back; it is
refused now, and the report goes without that line.

**A mistake.** I had written into rules.md that the old check misses "a third
more" of the cuts, without a count behind it; the count says one in eight.
Its correction said that no list with its guards has a cut, from two seeds a
start; eight a start found those of the INT variant.

**Next.** Step 2 of the plan: whatever only asks for a list's DPS.
