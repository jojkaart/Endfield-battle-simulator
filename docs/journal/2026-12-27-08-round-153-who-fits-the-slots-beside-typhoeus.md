## 2026-12-27: Round 153: who fits the slots beside Typhoeus

**Goal:** roadmap step 3's last part: rank who fits the slots of Kay (Perlica's too), Liino and Arcane beside Typhoeus, for the
casual player and at 0.3 s. No engine, kit or core change.

**Done:** ten sweeps (`efsim slot`). In the owner's team the whole roster in each of the three slots, for both players; in the
Perlica team Liino's and Arcane's, with the eleven who came nearest beside Kay (ten in Liino's). Then some thirty searches of their
own for the rows that stood near. Winners judged on 256 seeds from 1700001, the pages' numbers on 512 from 400001.

**Nobody clearly beats one of the owner's four.** Best stand-ins, against the team's own list for that player:

| Slot | Casual | At 0.3 s |
|---|---|---|
| Kay's | Ardelia −9.2% | Ardelia −4.1% (can't tell) |
| Liino's | Si −2.0% (can't tell) | Si −4.0% (can't tell) |
| Arcane's | Si −9.7% | Si −7.1% (can't tell) |
| Liino's, beside Perlica | Gilberta −1.9% (can't tell) | Gilberta −1.8% (can't tell) |

Beside Perlica Kay is level with Liino and Arcane too (+5.0% and −1.9% casual), and does more still in Perlica's
place. The tables, the lists in words and why are on the two pages. Eight rule lists and four teams are new in
examples/variants/, a list for each row of the table above.

**The teams' own lists stay.** The sweeps found nothing better for Kay's team. For Perlica's one 1.1% better
at 0.3 s for 3 points of complexity: under the 0.4% a point.

**What a sweep hides.** `efsim slot` gives a row that is over 10% behind no search from simple lists. By hand that
search brought Si 4 to 5% (casual) and 8 to 9% (0.3 s) more in Kay's and Arcane's slots, and turned Arcane's slot at 0.3 s
into "can't tell". For Gilberta, Rossi and Ardelia, in the slots where they had one (Gilberta Liino's, and Arcane's at
0.3 s; Rossi Liino's, casual; Ardelia Arcane's, casual), it found at most 2%. Perlica's, Akekuri's, Xaihi's and
Wulfgard's rows and all from Laevatain's down never had one.

**Decisions:**

- Ardelia's fast list is the steady one. A plainer one (complexity 58) won by the price at 0.3 s, but for a player as in the
  logs it was 20% behind her casual list; one 0.7% stronger lost 4% to it at 0.45 s.
- Si in Arcane's slot has one list for every player: the casual one found was 0.9% better for 3 points more.
- The rough tables stand on the pages as plain numbers with their seeds, as Ink Melt's does; the lists behind the rows further
  down aren't kept.

**New:** `scripts/probes/planning/judge-lists.ts` picks among many found lists: 96 seeds to choose, the finalists on 256
fresh ones and under the other players, the lists in words.
