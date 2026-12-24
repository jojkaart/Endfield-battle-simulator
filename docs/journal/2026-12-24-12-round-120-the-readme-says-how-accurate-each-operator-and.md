## 2026-12-24: Round 120: the README says how accurate each operator and stage is, and why not

Goal (the owner): the README's accuracy broken down by operator and by stage,
with where the error comes from when that is understood.

- **Two tables in README.md**, written by scripts/readme-accuracy.ts from the
  verdict snapshots (`npm run accuracy` and snapshots:update run it), the words
  from docs/accuracy-causes.json, each with the link that backs it and the error
  it was written at. The script names the words to read again once the error has
  moved by half and more than a point. A script of its own because the pending
  logs' check imports accuracy.ts: every edit there replays those logs.
- **Sorted by error**, the largest first: the reader asks what not to trust yet,
  and a name is found by searching. The middle fight stands beside the average,
  since one fight makes most of the large averages. The two Endministrators are
  one row. A stage has its own row from five fights or 3%.
- **Found on the way** (open-problems "Mimino", "Tangtang's and Pogranichnik's",
  "Gilberta and Camille"): Tower 22's hits at a tenth of their value are its
  boss's jade orbs, whose DMG Reduction the stage's text ends with a Stagger: all
  257 such hits lie outside the logged Staggers. That is nearly all of Mimino's
  error and much of Lifeng's and the Endministrator's. Rossi's worst fight and
  one of Gilberta's worst are one stack of Link given to the wrong ultimate.
- **The unaided simulation** isn't in the tables: its runs aren't in the
  snapshots. One dated sentence instead (−25.3% on the mean fight).
- **Not understood**, above 3%: Pogranichnik's late Shieldguards, Lifeng in 4aa7,
  Tangtang's spouts after a dive, Akekuri's one Heat Burst (on the roadmap).
- README.md lost its dated list of past accuracy fixes: they are in this journal.
