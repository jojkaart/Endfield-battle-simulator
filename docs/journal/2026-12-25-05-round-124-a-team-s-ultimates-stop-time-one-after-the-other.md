## 2026-12-25: Round 124: a team's ultimates stop time one after the other

**Goal:** the review of the ultimate-event rule asked what a second ultimate
does while the first one's time stop runs. The engine let both run at once;
18 pairs in the development logs were placed so.

**What the logs say:** the second starts when the first's cinematic has
ended, mostly the length of its stop. Read by hand, all but two of the pairs
that can be judged have room for both in turn. 2ca3's Kay and Typhoeus (15.8 s) are 1.1 s short, in a
log with more stops nobody explains; e82d's three are 0.3 s short by the
stops and 0.06 s by the cinematics, the one log that tells the two apart.
Where one ultimate stands by its own hit and the other's place follows from
its own, the log is quiet there within 0.1 s in 8 of 13 pairs, against 14 of
100 by chance. The table, pair by pair:
[ultimate-in-stop](../design/assumptions.md#ultimate-in-stop).

**Done**

- **Both engines:** an ultimate starts only once no ultimate's cinematic runs
  (`ultimate-in-stop`, `waits`; its length from the data, UltimateShowAction).
  Combos and the rest start inside one as before: 59 combos in the logs do. A
  replayed fight has its starts from the log and asks nothing.
- **The player:** who has noticed the ready ultimate presses it as that ends,
  and one that gets ready meanwhile is noticed as ever. The first
  version let him notice it anew: a median 1.9 s in the `logs` profile, where
  the logs show about 0.2, and 13–14% off the casual Si lists.
- **The placement** (logcasts.ts turnsBefore): a pair still over each other
  is put in turn where the log leaves the first its one place, chains from the
  last back. Seven of the 24 pairs on the list.
- **A late hit no longer makes a second ultimate:** 11 of Liino's 43 placed
  ultimates and two of Snowshine's were late hits of their last one, held by
  the stop of the teammate pressed after her. Such a landing joins the cast
  before it when a new one would start inside the kit's cooldown. Six more
  overlapping pairs go; one log moves.
- **The unaided run** makes a dive the log shows by its value at its own
  frame, and names the gate that holds an ultimate.

**What it moves:** the lists that chain ultimates lose, some a lot, because
their buffs overlapped for less time than the game gives (the numbers are in
the round's hand-back; the lists are being searched again). Four example
timelines stopped playing: three are the best of 96 60 s runs of their own
list now, si-laevatain-liino-gilberta is repaired.

**The unaided simulation** gets a little worse on the mean, −20.9 → −21.3%
over 97 fights since the round's first part. The largest losses are 4a64,
b6aa and dbae: the placement still leaves two ultimates over each other
there, so the second waits in the simulation where the placed log has it
earlier, and what follows is lost (4a64: 44 hits past the log's end). All
three fit in turn by hand; where each should stand is in
[open-problems](../open-problems.md), "Ultimates still over each other".
2ca3 loses 3.6 points on the pair that doesn't fit.

**The example lists** (32 seeds, both starts, against the first part): Ink
Melt −5.5% ± 0.6, Si-Mimino-Rossi-Akekuri −4.7% ± 0.4, Typhoeus-Kay −3.6% ±
0.5, Estella −2.2% ± 0.4, Typhoeus-Perlica +0.1% ± 0.3. They were searched
when ultimates could overlap; new searches come next.

**The timeline search** (`efsim search`, not the rule lists) finds the better
order of two ultimates less reliably now; what it returns, the best of three
widths, still holds. Its strict bound stays on the old reading, the new case
has a bound of its own ([open-problems](../open-problems.md), "The timeline
search").

**A finding that didn't hold:** three tight chains with Arcane seemed to fit
only by her cinematic. In one she plays her second ultimate, whose cinematic
is as long as its stop, and one fits both ways; e82d is the only one left.

**Dead end:** `overlaps` can't be scored beside `waits`: the placement had
been built to fit it.
