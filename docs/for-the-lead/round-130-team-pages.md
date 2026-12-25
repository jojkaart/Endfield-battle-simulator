# For the lead: round-130-team-pages

Many lists in one file, beside "who in this slot?":

```
@@@ CLAUDE.md
<<<<<<<
changed there or in the file it names; a gap under 5% is "can't
tell"; round 125); `--json`: the
=======
changed there or in the file it names; a gap under 5% is "can't
tell"; round 125); many forms of a list: `efsim rules <scenario>
--forms <file>` (docs/design/rules.md "Many lists in one file": a line
a rule, a form another one with a rule changed; round 130); `--json`: the
>>>>>>>
```

The team pages' numbers, beside the example teams:

```
@@@ CLAUDE.md
<<<<<<<
steps are docs/design/rules.md "Adding an example team", round 71). A
background test run: add
=======
steps are docs/design/rules.md "Adding an example team", round 71). The
numbers of a page of docs/teams/ with a comment behind them are written by
`node scripts/team-pages.ts [<page>…]` (background mode, 3 to 12 min a page,
one thread, no lock) from the page's cases in `<page>.forms`, never by hand;
`--check` (seconds, premerge prints it) says which pages a changed list,
build, kit, player or core left behind; after a round that changes one they
are filled once, at its merge, and whoever fills them reads again the words
around each number the fill prints (docs/design/rules.md "The team pages'
numbers", round 130). A list put into an example goes on with its page: a
.forms line whose rule number now means another rule is refused. A
background test run: add
>>>>>>>
```

Who reads an example's list, in the tests' paragraph:

```
@@@ CLAUDE.md
<<<<<<<
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving; a played
=======
rule-lists.ts fixedRules, never an example's list, which the searches
keep improving (tests/example-list-readers.test.ts: a file that reads one
says why there, round 130); a played
>>>>>>>
```
