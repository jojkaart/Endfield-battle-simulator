# For the lead: round-127-tools

The team numbers paragraph: `team-ab` plays every seed at once, so its
identity step, its tickets and `--identity-only` are gone.

```
@@@ CLAUDE.md
<<<<<<<
(`--identity-only`: the identity step's moved teams alone;
`--variant <id>=<r>[,…]` instead: a reading's team numbers on one tree;
an example that stops playing is a row, not a failure; a change to
team-ab.ts or the rules command's files, team-ab.ts READER_FILES, runs
the smallest team's seeds even where no fight moved, round 64) (an
identity check first: the 32-seed runs only when a team's own fight
changed, identity and seeds in one short ticket for the default teams;
it prints the table, with each start's paired change ± se and the
objective across starts, `efsim rules --compare`'s words; a `--base`
=======
(`--variant <id>=<r>[,…]` instead: a reading's team numbers on one tree;
an example that stops playing is a row, not a failure) (two to four minutes of
one thread, so no lock: how many of the 32 seeds differ at all, each
start's paired change ± se and the objective across starts; a `--base`
>>>>>>>
<<<<<<<
fight, by team-ab's `--variant` before its queue: whoever reopens one
=======
fight, by team-ab's `--variant` too: whoever reopens one
>>>>>>>
<<<<<<<
  measure and team-ab fix the code when queued: keep editing meanwhile;
=======
  measure fixes the code when queued: keep editing meanwhile;
>>>>>>>
```

An edits file is a patch wherever a patch is taken, so its three options
are gone.

```
@@@ CLAUDE.md
<<<<<<<
`--variant-edits <edits file>` / `--patch-edits <edits file>`: an
edits file (scripts/edit.ts format) measured as a patch over a copy,
never the tree, and `node scripts/tried.ts new <slug> --edits <file>`
keeps one: the way to measure a change in another agent's files;
`--patch <diff>` for a change that is none:
=======
`--patch <file>` for a change that is none: a diff or an edits file
(scripts/edit.ts format), here and wherever a patch is taken (at-commit,
with-lock, `--variant-patch`, `--against-patch`), over a copy, never the
tree: the way to measure a change in another agent's files; `node
scripts/tried.ts new <slug> --edits <file>` keeps one:
>>>>>>>
<<<<<<<
`--against-patch <diff>`, `--against-edits <file>` or `--against-set
=======
`--against-patch <file>` or `--against-set
>>>>>>>
```

The shared test builders: a test of a played fight and its bound
(docs/design/tests.md "A test and the examples").

```
@@@ CLAUDE.md
<<<<<<<
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving;
=======
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving; a played fight's assertion is its claim's bound, never one
seed's frame;
>>>>>>>
```
