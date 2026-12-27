## 2026-12-27: Round 151: every list behind a team page searched again

**Goal:** the team pages right again after round 149's rule (an operator's combo can't start on some frames of their own
skills) and with the better lists rounds 133 to 148 had found and left waiting. No kit, engine, gear or search code changes.

**Done:** 114 searches (each list from itself, from what was found for that team and player, and from nothing, two or
three lucks), every winner played against today's list on 256 seeds nothing had chosen on, both starts, example checks
passing. DPS over 300 s, the list's own player:

| List | Player | Before | After | Gain | Complexity |
|---|---|---|---|---|---|
| Si, Mimino, Rossi, Akekuri | casual | 66,446 | 69,051 | +3.9% ± 0.4 | 43 → 47 |
| the same | 0.3 s | 88,567 | 89,671 | +1.5% ± 0.2 | 50 → 47 |
| with Gilberta | casual | 75,044 | 80,606 | +7.4% ± 0.5 | 48 → 50 |
| with Arcane in Mimino's slot | casual | 72,662 | 72,458 | −0.3% ± 0.4 | 40 → 35 |
| the same | 0.3 s | 92,082 | 94,143 | +2.2% ± 0.2 | 34 → 37 |
| with Perlica there | 0.3 s | 91,396 | 93,166 | about +1.9% | 49 → 50 |
| with Pogranichnik there | 0.3 s | 85,568 | 88,216 | +3.1% ± 0.3 | 72 → 63 |
| Si, Mimino, Rossi, Arcane | casual | 54,592 | about 61,300 | +12% ± 0.5 | 51 → 51 |
| the same (new `-precise`) | 0.3 s | 59,787 | 72,052 | +20.5% ± 0.4 | 51 → 54 |
| Si, Mimino, Rossi, Perlica | casual | 54,307 | 60,941 | +12.2% ± 0.5 | 51 → 49 |
| Si, Mimino, Rossi, the Endministrator | casual | 55,939 | about the same | +0.3% ± 0.4 | 64 → 50 |
| the same (new `-precise`) | 0.3 s | 63,104 | 67,791 | +7.4% ± 0.2 | 64 → 52 |
| Estella's team | 0.3 s | 51,969 | 54,357 | +4.6% ± 0.2 | 56 → 52 |
| Ink Melt, one list for all | casual | 58,935 | 59,100 | +0.3% ± 0.3 | 52 → 52 |
| the same | 0.3 s | 67,892 | 71,188 | +4.9% ± 0.2 | 52 → 52 |
| Ink Melt with Akekuri | 0.3 s | 74,146 | 82,233 | +10.9% ± 0.2 | 55 → 62 |
| Ink Melt with Arcane | 0.3 s | 81,756 | 80,889 | −1.1% ± 0.3 | 58 → 49 |
| Ink Melt with Liino | 0.3 s | 81,159 | 82,214 | +1.3% ± 0.2 | 61 → 61 |

Searched and kept, nothing found worth its signs: the three casual ones of Ink Melt's slot, Estella's casual one,
all five of the Typhoeus teams, the Mimino team's on new gear, Perlica's and Pogranichnik's casual ones. Four `-stronger`
lists are gone (Mimino, Gilberta casual, Arcane, Estella): the new plain ones deal more. The two Typhoeus `-stronger`
casual ones stay (+1.1% each on these seeds, more for a player as quick as the logs').

**The slots.** Mimino's and Wulfgard's were swept again over the whole roster, for both players, with the new lists
handed in (`efsim slot --lists`):

- **Mimino's**: Gilberta stays first for a casual player (+17.9%). At 0.3 s she is +8.0% with today's list, which can't be
  told from level, and +18.5% with the one that waits. Pogranichnik's lead for a casual player (+7.2%) is gone: +4.2%,
  searched three times. Laevatain's row is no artefact of the old player any more (level casual, −5.6% at 0.3 s).
- **The Endministrator's old slot**: Akekuri far ahead as before (+18.7%, +37.1%); Arcane and Perlica now ahead of them too
  (+6.0 and +5.5% casual, both barely tellable; +10.2 and +7.4% at 0.3 s).
- **Wulfgard's**: Arcane, Liino and Akekuri ahead as before for a casual player (+14.8, +11.8, +8.9%); at 0.3 s the three
  are now level, where Akekuri had been a tenth behind, and their lead over him is down to 14 to 16% from 19 to 21%, since
  his own list got better. A second sweep of those three and Perlica from his new list says the same.

**The sweep found Ink Melt's own list a better one.** Six searches from the old list had found nothing worth a sign. The
sweep hands every operator the others' lists, and Wulfgard with Akekuri's began 8% above, at 72 points of complexity.
Searches from its plainer forms ended on a list as plain as the old one, 5% better at 0.3 s and as good for a casual
player. The slots of the Typhoeus teams and Estella's haven't been swept: roadmap step 3.

**Decisions:** a new list replaces one where it gains more than 0.4% a point of complexity; a list a little weaker and
much plainer replaces one by the same price (Arcane twice). **The fast Gilberta list isn't replaced**, that is the
owner's: the best one found is in scripts/probes/planning/found-round-151/ (+11.3% ± 0.3 on today's plain one for 45
points instead of 40, +9.7% on the stronger at 61). Under round 149's rule today's `-stronger` is only 1.2 to 1.9%
ahead of the plain one for 21 points more.

**Found on the way:** Typhoeus's battle skill can't be pressed in the air since round 149, so the Kay page's form "from her
first arrow on" was the list itself: taken out; Perlica's page said it didn't matter. No found list presses what no
player could.

**Limits:** "how good is the best list" stays a matter of luck, up to 10% at 0.3 s; the finished lists were the start of
most searches. `si-mimino-rossi-endmin`'s own page table over the roster is round 80's except the four rows above.
