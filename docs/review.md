# Plan, review, implement, test, review

Tests say whether a change gives the right numbers. They don't say whether it is the simplest way to give them, or whether
the next person can read it. Until 2026-12-22 nothing here did: a round's plan was its brief, and the lead merged on passed
tests without reading the code. The owner asked for a review of both where it makes sense.

## Which changes

| change | plan reviewed | code reviewed |
|---|---|---|
| the lean core and its compiler (any change); a new mechanism in the engine; a format several parts share (a state, a kit field, a table's layout); a rewrite across subsystems | yes | yes |
| a changed engine rule; a kit that needs a new feature; a script other work relies on | no | yes |
| kits within the features there are, rule lists, examples, docs, probes, snapshots | no | no: their own checks decide |

In doubt, the code review. A round that skips a step the table asks for says so in its hand-back, with why. A study is
handed in only once each command its document names was run and the document's numbers found in what it prints.

## The steps

1. **Plan.** At most a page, in the branch's journal entry: what the change must do and for whom, the parts and which file
   owns each, what it replaces and deletes, the simplest version considered and why it isn't enough, how it will be proven.
   A prototype's number comes with the cases its change makes worse, each with its cause or "not looked at" (round 136: an
   average that rose hid 14 fights that got worse, a mistake in the prototype). Where one thing is checked against another,
   the first number comes with what each input is worth (left out alone) and which of them the other side worked out: an
   answer told to its own check raises the share and looks like success (round 138, found by the second review).
2. **Plan review**, before the code: a fresh agent that gets the plan, the principles and the code as it is, not the
   author's reasons in chat. **Its first question is whether the way is too complex or convoluted** (the owner, 2026-12-22):
   it says in a few sentences how it would do the same job itself, as simply as it can, and compares. Signs to look for:
   a part that exists to serve another part of the plan; several steps where the data could go straight there; a general
   form with one user; a special case that a different layout would make ordinary; a thing that has to be kept in step with
   another by hand; an explanation longer than the thing explained. Complexity has to have a useful purpose: some of it is
   the game's own and stays, and the reviewer asks of the rest what it is for. A simpler way that does the job wins, unless
   the plan says what it would lose. Then: what exists already, which principle the plan breaks, and which case would break the
   plan, and where a prototype's number stands without its worse cases, those. The author answers each point in the plan.
3. **Implement**, in commits a reader can follow, the fast tests green at each. Before old code goes, its answers are saved
   as JSON lines, each with its inputs, and the new code is compared with them until the review is over.
4. **Test**: the named tests and the smallest comparison or measure that shows the change works. Team tables, searches,
   snapshots:update, the journal's numbers and the whole premerge come after the review's fixes, which would void them.
   A new mechanism's author also asks whether a test would notice each of its rules broken: `node scripts/faults.ts
   <faults file> -- <test files>` (the lean core's Rust: `node scripts/lean.ts break`). The faults to try first are every
   argument of every call in the new code, dropped or swapped for another of its type; only then those one thinks up. Each
   fault runs the whole test file, so bring that under some 15 s before.
5. **Code review**, by another fresh agent that reads the changed files whole, not only the diff. It looks for, in order: a
   wrong result (with the input that gives it); a roundabout way to do something, with the direct one; a broken principle
   (named); something that can be deleted; something it had to puzzle over. Each number a comment or doc of the change
   gives is looked up where it says it comes from (round 133: one written from memory stood in four places).
6. **Fix, then premerge.** Every finding is fixed or answered in a line. Fixes that touch the engine, the core, the loader or
   a kit start again at `npm run smoke` and `node scripts/premerge.ts --only test,logs`: the measure and the pages come after
   them, or a test that then fails makes both void. That run counts the logs whose snapshots aren't regenerated yet apart
   and names what else failed. Tests cover the fixes; a second review only when
   they changed the design. The hand-back lists the findings and what became of them.

The lead starts the reviewers: a sub-agent has no tool for it. It commits what is to be read and hands back "ready for
review" with the plan's file or the commits, the checks run and those that wait; the lead resumes it with the findings.

Rounds beside each other: one that searches lists, ranks teams or repairs examples doesn't run beside one that changes a
rule of the same operators. Before a brief on the player or the engine, `node scripts/runstate.ts --touching <file>` says
who else is in its files; the engine's change then comes first, its port to the core after it, by the same agent.

The principles a review reads against: [design.md](design.md#architectural-principles), and for the lean core
[design/lean-core.md](design/lean-core.md#principles), "How the code is written" above all.

## Keeping it honest

- A finding names a principle, a failure or a simpler way, sketched far enough to compare. Taste alone isn't one, and a
  reviewer who finds nothing says so. One about a rule of the fight also says what its fix does to the example teams
  (the lean core: `node scripts/lean.ts match`), or that nobody looked: a made-up fight can be right and rare.
- An author whose proof gets worse by a finding's fix reports both numbers and asks before choosing another form.
- The reviewer changes no code: whoever fixes and judges at once stops seeing.
- What a machine can check isn't left to a reviewer. A kind of finding that comes up in two rounds becomes a lint rule or a
  test.
- A disagreement goes to the lead, with both sides in a sentence each. A question about what the tool is for goes to the
  owner.
- The lead reads the hand-back's findings before merging and spot-checks one changed core file against them.
