## 2026-12-25: Round 126: every team's list again, for one ultimate at a time

**Goal:** since round 124 an ultimate waits until another operator's is over.
Every list was found when they could overlap, so no two teams could be
compared fairly.

**Done:** the six teams of docs/teams/ and the stand-ins for Mimino's and
Wulfgard's slots have new lists; all numbers of the pages come from one
commit, 512 seeds nothing was chosen on, today's builds. DPS over 300 s,
both starts, before the rule → the old list under it → the new one:

| Team | casual | fast (0.3 s) |
|---|---|---|
| Si, Gilberta, Rossi, Akekuri | 76,783 → 74,747 → 75,209 | 92,819 → 77,163 → 102,227 |
| Typhoeus, Arcane, Liino, Kay | 72,548 → 72,199 → 74,527 | 91,015 → 87,533 → 93,452 |
| Si, Mimino, Rossi, Akekuri | 69,146 → 67,032 → 66,791 | 82,698 → 78,082 → 88,276 |
| Typhoeus, Arcane, Liino, Perlica | 63,499 → 63,162 → 63,162 | 79,585 → 79,226 → 79,281 |
| Estella, Si, Akekuri, Arcane | 43,483 → 43,390 → 43,563 | 52,764 → 51,120 → 53,258 |
| Ink Melt | 50,355 → 50,233 → 58,947 | 56,375 → 55,362 → 68,274 |

**What the lists have in common.** The support's ultimate goes first and the
damage dealer's waits for it: Gilberta's field before Rossi's, Si's before
Laevatain's. Gilberta's precise list gained most, its field now lies over
nearly all of Rossi's ultimate. Where ultimates chained freely before, the
old lists let one fire into the other's stop and arrive late.

**Decisions**

- *Forms by hand first, then a search from the best.* A guided search from
  the old list stayed near it; plain forms with an answer to the new rule,
  and a walk over every small change from the best (neighbour-walk), went
  further and ended simpler.
- *Precise lists are judged at 0.2 to 0.5 s*, not at 0.3 s alone: some tuned
  at 0.3 s fell apart at 0.45 s.
- *The casual list where both do about as well.* Ink Melt keeps one list for
  both players.
- *Not searched again:* the Endministrator's team (replaced) and the INT
  loadout, which plays the team's casual list.

**On the way**

- The owner's 5-star weapons are at full dupes and Wulfgard is P5: Star of
  Tomorrow and Rational Farewell at 9/9/9 in the examples, a commit of its
  own. No list lost to a small change by it (788 and 869 tried for Mimino).
- Round 128 (what an operator has thrown stands still in their own ultimate's
  stop) moved no list by more than 1.7%. Searched once more under it: Perlica's
  fast list, and the four for Wulfgard's slot, each with the same walk (Rational
  Farewell, Star of Tomorrow, Akekuri, Liino, casual and fast). Only Liino's
  fast one gained enough to change (+3.8% at 0.3 s).
- The 20 s rotation of Si, Laevatain, Liino and Gilberta, searched again:
  2,364,563 against 1,487,477 for the repaired one.
- A known error stays in the numbers (round 129: a press on the first frame of
  a skill that forbids it, inside a combo's slow-down); the pages say how much
  it moves. No list opens with such a press.
- tests/slot.test.ts read the examples' lists and broke with them; it reads
  fixed ones now.

**Dead ends:** a mental timer of 20 s in Mimino's list (too much to ask of a
player); a second casual walk for Ink Melt, no better; one more for its new
builds, +1.4% casual but −3.5% at 0.3 s, left out.

**Next:** the gear loop with these lists; `efsim slot` for the pages' other
slots.
