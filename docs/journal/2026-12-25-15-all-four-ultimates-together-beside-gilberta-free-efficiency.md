## 2026-12-25: All four ultimates together beside Gilberta: free efficiency pays, gear can't give it

**Goal:** the owner's question whether Si's, Gilberta's, Akekuri's and Rossi's
ultimates belong in one window, and then whether gear could bring them ready
together ("Test synced ultimates"). With the gear as it is, waiting costs (the entry
of the fast lists, the same day).

**Free Ultimate Gain Efficiency** (`scripts/probes/gear/ultimate-window.ts`; 96 seeds
from 40001, both starts, against today's team and list). The lists beside the probe's
own: the team's list with its ultimate rules replaced by "all four ready: Gilberta's,
Si's, Akekuri's" (or Si's, Gilberta's, Akekuri's) and "Rossi's ready and the other
three bars under half: Rossi's". Akekuri's right before Rossi's was better in every
setup than Gilberta's there.

| Lines given for nothing | casual: today's list | casual: all four | at 0.3 s: today's list | at 0.3 s: all four |
|---|---|---|---|---|
| none | 75,535 | −3.1% ± 0.8 | 95,661 | about −10% (24 seeds) |
| Si +1, Akekuri +1 | +2.7% ± 0.7 | +2.3% ± 0.8 | −3.2% ± 0.4 | −3.3% ± 0.3 |
| Si +2, Akekuri +2 | +5.4% ± 0.9 | **+10.4% ± 0.9** | +0.1% ± 0.3 | **+3.8% ± 0.4** |
| Si +2.4 or 2.9, Akekuri +3.3: every bar in Rossi's time | +7.1% ± 0.8 | **+12.7% ± 0.8** | −7.2% ± 0.4 | **+5.6% ± 0.4** |
| Si alone, +2.5 | +3.3% ± 0.8 | three together, Akekuri's when ready: +5.7% ± 0.7 | +1.8% ± 0.4 | worse than today's list |

**Real gear** (`team-gear.ts`, Gilberta's, Si's, Akekuri's before Rossi's, 2,160 teams
and lists, 256 seeds from 60001). The best gear for a list that waits comes to +1.5%
± 0.4 casual and −5.0% ± 0.2 at 0.3 s; the best for today's list to +6.8% ± 0.4 and
+4.8% ± 0.0. The reason is Akekuri: her gear has 2.9 lines of efficiency already, the most
that keeps Frontiers, and the loadouts with more lose 3% and up. Si has 1.0 and could
have 3.6 for −0.6% ± 0.7 at 0.3 s. No weapon was tried on either.

**A find beside it:** Si in MI Security (Overalls, Hands PPE, Armband) with the LYNX
Slab. Against the advised AIC Fieldwork set, 192 seeds from 500001: beside Gilberta
+2.6% ± 0.5 casual, +0.7% ± 0.4 as in the logs, −4.2% ± 0.3 for the six fast rules;
beside Mimino −4.1% ± 0.5 casual. The advice stays: AIC Fieldwork is the one that is
good everywhere. Rossi's Redeemer Gloves for hers are within 0.6% either way.

**Limits:** team-gear.ts keeps five loadouts an operator, chosen alone and with
today's list, which doesn't favour efficiency; the lists that wait weren't searched.

**Next:** worth another look when an operator, a weapon or a set gives Akekuri or the
team Ultimate Gain Efficiency: two lines each on Si and Akekuri is what it takes.
