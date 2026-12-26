# For the lead: round-140-b

"Tests", the smoke sentence: `repair` plays the team's rule lists too.

```
@@@ CLAUDE.md
<<<<<<<
playing: `npm run -s efsim -- repair examples/<file> --write`
=======
playing: `npm run -s efsim -- repair examples/<file> --write`, which keeps
the best run of the team's rule lists where that deals more
>>>>>>>
```

"Tests", the team pages: a fill is short where little changed, and comes after both suites.

```
@@@ CLAUDE.md
<<<<<<<
`node scripts/team-pages.ts [<page>…]` (background mode, 3 to 12 min a page,
one thread, no lock) from the page's cases
=======
`node scripts/team-pages.ts [<page>…]` (after `premerge --only test,logs`;
background mode, 3 to 12 min a page after a change of code, else only its
changed cases, one thread, no lock) from the page's cases
>>>>>>>
```
