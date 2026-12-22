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

In doubt, the code review. A round that skips a step the table asks for says so in its hand-back, with why.

## The steps

1. **Plan.** At most a page, in the branch's journal entry: what the change must do and for whom, the parts and which file
   owns each, what it replaces and deletes, the simplest version considered and why it isn't enough, how it will be proven.
2. **Plan review**, before the code: a fresh agent that gets the plan, the principles and the code as it is, not the
   author's reasons in chat. It asks what could be left out, what exists already, which principle the plan breaks, and which
   case would break the plan. The author answers each point in the plan.
3. **Implement**, in commits a reader can follow, the fast tests green at each.
4. **Test**: the named tests, the comparison or measure that the change needs; not yet the whole premerge.
5. **Code review**, by another fresh agent that reads the changed files whole, not only the diff. It looks for, in order: a
   wrong result (with the input that gives it); a broken principle (named); something that can be deleted; something it had
   to puzzle over.
6. **Fix, then premerge.** Every finding is fixed or answered in a line. Tests cover the fixes; a second review only when
   they changed the design. The hand-back lists the findings and what became of them.

The principles a review reads against: [design.md](design.md#architectural-principles), and for the lean core
[design/lean-core.md](design/lean-core.md#principles), "How the code is written" above all.

## Keeping it honest

- A finding names a principle or a failure. Taste alone isn't one, and a reviewer who finds nothing says so.
- The reviewer changes no code: whoever fixes and judges at once stops seeing.
- What a machine can check isn't left to a reviewer. A kind of finding that comes up in two rounds becomes a lint rule or a
  test.
- A disagreement goes to the lead, with both sides in a sentence each. A question about what the tool is for goes to the
  owner.
- The lead reads the hand-back's findings before merging and spot-checks one changed core file against them.
