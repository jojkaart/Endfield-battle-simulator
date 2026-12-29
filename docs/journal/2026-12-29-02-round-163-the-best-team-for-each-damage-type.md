## 2026-12-29: Round 163: the best team for each damage type

**Goal.** The owner's question: the best team for Physical, Cryo, Nature, Electric and Heat. A team's score for a type is its DPS of that type
plus half of its other DPS, and at least two thirds of its damage has to be of the type.

**Done so far.** All 8,855 teams of the 23 operators the owner plays on simple rule lists, then a guided search on that score for the best
20 or so of each type, then a longer one for the best 5 to 14 (casual player, Rhodagn, 300 s, the mean of full and empty ultimate bars). On
96 seeds no search had seen:

| Type | Team | Score | Share of the type | DPS |
|---|---|---|---|---|
| Nature | Typhoeus, Arcane, Liino, Kay | 72,000 | 95% | 74,000 |
| Cryo | Last Rite, Si, Arcane, Liino | 61,900 | 94% | 63,900 |
| Physical | the Endministrator, Rossi, Mimino, Akekuri | 57,700 | 76% | 65,500 |
| Heat | Laevatain, Si, Akekuri, Arcane | 57,200 | 69% | 67,600 |
| Electric | Perlica, Gilberta, Liino, Kay | 53,700 | 73% | 62,300 |

The lists: scripts/probes/planning/found-round-163/. **Nature and Heat stand; the other three are being searched again**, for the next reason.

**The builds of the bench were not good enough for this.** The owner doubted the Electric result, rightly:

- Avywenna wore Valiant (Physical DMG), chosen in round 158 for lists that never recalled her lances, and a default gear set. With JET, the
  Bonekrusha pieces datafield.cc lists for her and a rule that recalls the lances, her own damage goes from 3,000 to 20,000 DPS. A
  search doesn't find that rule by itself: the lances on the field are no cue a list can read.
- Perlica wore the supporter's weapon as the damage dealer: Detonation Unit is 16 to 21% ahead of Stanza of Memorials there.
- Every operator's gear against the loadouts datafield.cc lists for them, in the best searched teams of each type: nine operators wear
  a loadout the site lists too; clearly behind its best are only Avywenna's (18 to 22% in Electric teams), Chen Qianyu's (6 to 12% in Physical
  ones), Xaihi's (about 6% in Cryo ones) and Purrchena's (about 6% in Physical ones, far from the best teams).

**Next.** The three types again with those builds; a page with the result; examples/roster.json's builds for the three (the slot
sweeps used the old ones). Then the owner's next question: do datafield.cc's teams come out in the site's order here? 255 of its rotations, of 28
teams, use only operators with a kit; one converted by hand plays, 22% under the site's total, with shares within 5 points.
