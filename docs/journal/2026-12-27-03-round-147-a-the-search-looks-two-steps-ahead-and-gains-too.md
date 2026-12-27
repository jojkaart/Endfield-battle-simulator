## 2026-12-27: Round 147 A: the search looks two steps ahead and gains too little, the gear loop says which piece pays

**Goal:** the guided search should find the two kinds of change round 144 made by hand, and
`gear-loop` should name the piece to farm; two small points of the friction backlog beside them.

**Two steps at once, built and taken out.** After its wide round the search played one more: movements taken
apart into two rules, pairs of changes to two ultimates' conditions, and further steps on from the best three.

- It reaches Perlica's `T-song-L-at-once` with each of three lucks (+0.7 to +0.8%), and showed that this is three
  changes, not two: the first two together still lose half a percent. It never reaches Kay's `split`:
  the search first drops or moves another rule, and from there the split is +0.50 ± 0.35% for 8 points of complexity.
- On other teams' lists: 24 searches gave +0.08 ± 0.06%, two of them real gains on 256 further seeds. That
  decided nothing, so 16 lists more were searched, with the bar set before: twice the error over all 40, and at most a
  third more CPU. It came to **+0.11 ± 0.07%** (worth +0.14 ± 0.08) for 24% more CPU (6,097 to 7,546 s). Out it went, with
  its numbers ([diff](../tried/2026-12-27-guided-two-steps.diff)).
- A second luck gives the same for its time and needs no code
  ([rules.md](../design/rules.md#how-much-of-it-is-luck-round-141)).

**Better lists on the way**, most of them from the search as it is: eight in
scripts/probes/planning/found-round-147/, 200 fresh seeds each, the Endministrator's team +10.6%, Estella's fast
list +4.7%, Gilberta's casual one +4.0%. No example or page is changed.

**The gear loop** ends with its loadout taken apart: each operator's change alone and each changed piece alone, paired
with the given gear on fresh seeds, as a table and as `.forms` cases
([gear.md](../design/gear.md)). For the Kay team, casual, Typhoeus's two pieces give +2.4% together and lose
one by one; one of Arcane's gives nearly all of theirs.

**"No change beyond the noise"** now says the smallest gain its seeds would have shown. **A list a search writes** has the
schema path of the folder it goes to and one "Found by …" sentence.

**Problems:** the first version of the pairs never saw the plainer edits, for the round before had already tried
them and the pool leaves those out; the first whole searches, which reached neither case, led to it. A restart of the
container ended one batch; the results so far were in their files.
