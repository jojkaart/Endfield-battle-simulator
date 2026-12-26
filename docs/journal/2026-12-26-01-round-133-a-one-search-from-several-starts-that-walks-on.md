## 2026-12-26: Round 133, A: one search from several starts that walks on

Goal: one search that finds a team's rotation well, for everyone who needs one. Until now a guided search stopped at the
best list near its first one, and every round built "several starts, then a walk" by hand.

**What there is now** (docs/design/rules.md "Where a search begins", "The walk", "Who fits this slot"):

- `efsim rules --guided` *walks*: after a round that keeps nothing it plays every list a step away, on seeds of their own,
  and ends when that finds nothing. `--rounds n` is the quick search it was. Without a rules file it begins with the best
  three of the team's simple lists; several lists get a quick search each, and the best one's goes on.
- `efsim slot` gives the operator as they are, and whoever is no more than 10% behind them, two more searches: from the
  simple lists, and a walk from their best list.
- Both and the probe team-parts.ts take their starts from one place, cli searchstarts.ts. neighbour-walk.ts is gone.
- `GuidedResult.given` names the list a result is held against; `ResolvedRuleList` is a list with ids, another type than one
  with names.

**What it brings:**

- 31 whole searches at both commits' code, on 96 fresh seeds: +1.6 ± 0.7% DPS and 3.8 points plainer. From finished lists
  +0.5%, from weakened ones +6.6%. A search takes 170 s of CPU, before 48.
- `slot` against lists of hours by hand, 20 rows of three teams: the mean shortfall went from 3.0 to 1.5%. In Wulfgard's slot
  of Ink Melt, tight: Akekuri −4.6 → −1.5%, Liino −10.3 → −6.1%. The team it wasn't tuned on, Typhoeus's: Kay casual −2.8 →
  −0.5%, nothing worse.
- The whole roster takes about 45 min on Ink Melt, 26 of them the first two searches. Gilberta in Wulfgard's slot went from
  −8.9% to +1.5% by her two further ones.

**The code review** found nothing that blocks. What changed for it:

- The round after a wide one plays new seeds, not those its candidates were picked on. As good (−0.1 ± 0.3% over the 16
  lists it touches), for a fifth less CPU.
- `slot`'s "close" is measured from the incumbent, against whom the verdict is given, not from the best row. Pogranichnik
  beside Si went from −2.0% to +0.9% on Mimino: still "can't tell".
- A walk refuses fewer than 32 confirm seeds or more than 100; a team the core can't play is refused before its simple lists
  are ranked; several searches no longer play the winner's rounds twice.
- A wide round's own gain is about a quarter too high, for it counts the seeds it picked on. The docs say which numbers are
  the honest ones; the rule stays.

**Tried and dropped:** confirming a wide round's best on 96 seeds (six lists: three the same, +0.3, −0.5 and −4.3%, 18% more
CPU). Simple lists among the starts of slot's first two searches: Gilberta ended 15.5% short, for one that dealt more kept
her search from the list that ends higher.

**Left open:**

- *Liino in Wulfgard's slot, tight: still 6.1% behind the list made by hand* (77,020 against 82,053). The walk ends at 77,300
  to 78,500 from two starts and at 73,100 to 74,200 from two others. The hand list differs by several things at once: her
  battle skill unless her own combo is lit, her ultimate held for 150 SP, Si's and Laevatain's ultimates only while a state
  holds. A walk takes one step at a time, each worth its bar by itself, and got to none of these; that they only pay
  together is a guess. Gilberta in Mimino's slot, casual, is 8.1% behind; not looked into.
- A better precise list for the owner's Gilberta team is kept in scripts/probes/planning/found-round-133/, not in the
  examples: the owner has been asked.
- Theme 23 of the backlog (an unconfirmed search leaves what was good): not done, no weight left.
