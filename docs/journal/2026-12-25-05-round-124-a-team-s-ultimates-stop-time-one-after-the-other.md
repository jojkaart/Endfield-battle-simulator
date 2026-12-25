## 2026-12-25: Round 124: a team's ultimates stop time one after the other

**Goal:** the review of the ultimate-event rule asked what a second ultimate
does while the first one's time stop runs. The engine let both run at once;
18 pairs in the development logs were placed so.

**What the logs say:** the second starts when the first's stop has ended.
Every pair has room for both in turn, and where one ultimate stands by its own
hit and the other's place follows from its own, the log is quiet there within
0.1 s in 8 of 13 pairs, where a stop put anywhere finds that in 7 of 100. Of
the five misses three aren't pairs at all. The evidence, the misses by name
and the check that could have refuted it:
[ultimate-in-stop](../design/assumptions.md#ultimate-in-stop).

**Done**

- **Both engines:** an ultimate starts only once no ultimate's stop runs
  (`ultimate-in-stop`, `waits`). Combos and the rest start inside one as
  before: 56 combos in the logs do. A replayed fight has its starts from the
  log and asks nothing.
- **The player:** who has noticed the ready ultimate presses it as the stop
  ends, and one that gets ready meanwhile is noticed as ever. The first
  version let him notice it anew: a median 1.9 s in the `logs` profile, where
  the logs show about 0.2, and 13–14% off the casual Si lists.
- **The placement** (logcasts.ts turnsBefore): a pair still over each other
  is put in turn where the log leaves the first its one place, chains from the
  last back. Seven of the 24 pairs on the list.

**What it moves:** the lists that chain ultimates lose, some a lot, because
their buffs overlapped for less time than the game gives (the numbers are in
the round's hand-back; the lists are being searched again). Four example
timelines stopped playing: three are the best of 96 60 s runs of their own
list now, si-laevatain-liino-gilberta is repaired.

**Found on the way, not fixed:** 11 of Liino's 43 placed ultimates are late
hits of her last one, read as a new cast because a teammate's stop held them
([open-problems](../open-problems.md), "Ultimates still over each other").

**Dead end:** `overlaps` can't be scored beside `waits`: the placement had
been built to fit it.
