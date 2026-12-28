## 2026-12-28: Round 158: who to control and who stands in slot 1 is asked first, and the roster wears what the owner has

**Goal:** round 156's two friction points (three teams had been searched for hours with the wrong operator controlled), then the
same question for the owner's teams; and builds by the owner's list of weapons. No engine or kit change, no log moves.

**Tools**

- `efsim rules <scenario> --guided --settle` (cli settle.ts; [rules.md](../design/rules.md#who-is-controlled-and-who-is-in-slot-1-round-158)):
  4 to 10 quick searches say who to control and who to put in slot 1, then the whole search is for that pair. Used on six teams it had
  one flaw, fixed: the search after it began again from the simple lists, so `--rounds 0` wrote a list up to a quarter
  behind the one its table showed.
- An example named whole counts in the tests' keys as that file, those it names and its `-zero` companion (test-inputs.ts `foldersOf`):
  a list of one example changed runs a fraction of the log suite's files again (`exampleTeams` in a module of its own for that).
- `efsim slot` leaves out whom the roster says the owner doesn't play; asked for with `--with`, they are still searched.

**The roster by [the owner's weapons](../../examples/owned-weapons.json)**: one build an operator in every team, every weapon owned and
nobody's twice, which a test holds. For those whose weapon the owner never named, every owned one was tried in the lists of round
157's sweeps. Ardelia has Dreams of the Starry Beach at 9/9/5 (+1.1% for Ink Melt), Xaihi, Chen Qianyu, Avywenna, Arclight and
Fluorite 1 to 3% more with another, Ember one that is owned. No row of a slot table comes past the margin with that.

**Who to control, who in slot 1: no page's recommendation turns.** Gains against the page's own list, fresh seeds:

| Team | Best other pair | Casual | At 0.3 s |
|---|---|---|---|
| Typhoeus, Arcane, Liino, Kay | nobody near Typhoeus; slot 1 changes nothing | −24% | −18% |
| Typhoeus, Arcane, Liino, Perlica | the same | −32% | −44% |
| Si, Gilberta, Rossi, Akekuri | Akekuri controlled, a whole search | −4.7% ± 0.6 | −5.4% ± 0.3 |
| Si, Mimino, Rossi, Akekuri | Akekuri controlled and in slot 1, a whole search | −2.7% ± 0.6 | −3.7% ± 0.2 |
| Laevatain, Si, Arcane, Ardelia | Si controlled, two whole searches | −0.7% ± 0.5 | +1.7% ± 0.4, much more to watch |
| Estella, Si, Akekuri, Arcane | Si controlled, as the page had it; Akekuri in slot 1 is the best | +7.7% ± 0.2 | +2.3% ± 0.1 |

(The two Typhoeus rows: quick searches against a quick one for the page's pair; Estella's: the page's list with Si controlled.)
So the pages say who else can be controlled, and Ink Melt's opens with **Arcane in Wulfgard's place**, whom the owner doesn't play.
Laevatain has to be in slot 1 there: anyone else costs 8 to 23%.

**Decided:** no weapon twice in the whole roster rather than in no team: simpler to check, and any two operators fit together. That
leaves Xaihi 3 points short of Stanza of Memorials, which is Perlica's. Pogranichnik, whom the owner doesn't play, loses 7% beside
Akekuri without a second Thermite Cutter.

**Dropped:** lists for Si controlled in Ink Melt (level, more to watch); Detonation Unit for Arcane (better in these teams, but the
owner keeps one weapon in all of them); a sweep for the changed weapons (they gain less than their rows are behind).

**For next time:** a finished list played on all sixteen pairs (48 seeds, a minute) already shows that nobody else in slot 1 comes near,
which quick searches take 20 to 40 minutes a player for. Who to control it can't say: it was made for one of them.
