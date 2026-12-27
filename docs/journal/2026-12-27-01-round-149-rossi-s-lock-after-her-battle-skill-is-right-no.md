## 2026-12-27: Round 149: Rossi's lock after her battle skill is right; no combo on the frames a tag forbids it

**Goal:** does our kit hold Rossi too long after her battle skill, so that she loses time in every simulation?

**Answer:** no. In the 19 development fights with her, her own next basic attack after the skill's jump (its lock ends at
frame 272) comes

| Rossi | Cases | On frame |
|---|---|---|
| controlled by the player | 12 | 239, 242, 248, 254, 256, 259, 260, 268, then 280, 287, 292, 302 |
| played by the game | 7 | 245, then 301, 303, 316, 332, 340, 494 |

A lock too long would show as a pile on one frame, and nothing before it. Here nine lie spread over 30 frames, all after
her wolves have left at 230, and where the game plays her she waits for 272 and some 30 frames more, as Arcane does after
her battle skill. The placement isn't it either: her charge and her wolves sit where the kit has them. What fits is a dash
or a jump, which no log records and the data allows here. Laevatain's combo looks the same. Her combos and ultimates outrank the
skill and wait for no lock. More: [open problems](../open-problems.md) "Time gates" 3.

**Done:**

- `zmdlogs gates` read a jump and the end of the path without it, and put 14 of 1532 locks before their own cast
  (`plannedAction`, views only). Fixed; a lock before its cast is an error now.
- Reading her skill showed the opposite error: the game forbids a combo skill on some frames (its query
  DisableCastComboSkill), and neither engine did. Rossi's combo, lit by her battle skill's own Lift, cut the skill before
  its wolves left; Typhoeus put a floating combo after her fifth attack in the air and stayed up longer. The rule is in both engines
  ([timeline.md](../design/timeline.md)); no log's verdict moves. Two of Zhuang Fangyi's logged combos lie inside such
  frames: placed too early, since her skill's strikes, which leave it later, all land. For Rossi the rule rests on the data
  (two chances in the logs, both fit).
- After a review: Typhoeus's fifth attack forbids her combo only while she is controlled (the tag stands behind that
  check); a tag or a query the compiler can't read fails the load by name; and she can't cast her battle skill in the air
  any more (the query DisableNormalSkill, which her hover's buff carries; no take-off after any of 363 logged attacks in
  the air). In-game test 141 is closed with it.
- scripts/probes/timing/after-skill.ts: what comes next after any skill, and on which frame.

**What it costs the teams** (`node scripts/team-ab.ts --base 91fac514 --list all`, 64 fights, % ± standard error; the
lists were searched without the rule):

| List | As fast as can be | As the logs' players | Casual |
|---|---|---|---|
| Estella, Ink Melt | 0 | 0 | 0 |
| Si, Mimino, Rossi, Akekuri | +0.1 ± 0.4 | −1.9 ± 1.0 | −1.8 ± 1.2 |
| Si, Arcane, Rossi, Akekuri | +1.2 ± 0.5 | +1.1 ± 1.1 | −0.4 ± 0.9 |
| the same, precise | −0.1 ± 0.4 | −2.1 ± 0.9 | −1.1 ± 0.8 |
| the same, precise and stronger | +0.9 ± 0.9 | −0.5 ± 1.3 | −1.9 ± 1.1 |
| Si, Gilberta, Rossi, Akekuri | −1.2 ± 0.7 | +0.6 ± 0.9 | −1.0 ± 0.9 |
| the same, stronger | −1.1 ± 0.4 | −1.2 ± 0.9 | −2.2 ± 1.0 |
| the same, precise | −0.3 ± 0.5 | −1.7 ± 1.2 | +0.3 ± 1.3 |
| the same, precise and stronger | −3.3 ± 0.8 | −1.6 ± 1.1 | −1.1 ± 1.3 |
| Typhoeus, Arcane, Liino, Kay (fast) | −0.8 ± 0.3 | −1.8 ± 0.6 | −1.7 ± 0.8 |
| the same, casual | +0.2 ± 0.2 | −0.5 ± 0.2 | −0.5 ± 0.7 |
| the same, casual and stronger | 0.0 ± 0.1 | −0.4 ± 0.5 | −0.5 ± 0.4 |
| Typhoeus, Arcane, Liino, Perlica (fast) | −1.3 ± 0.4 | −3.4 ± 0.9 | −3.0 ± 0.8 |
| the same, casual | −1.4 ± 0.4 | −0.7 ± 0.6 | −2.2 ± 0.7 |
| the same, casual and stronger | −1.2 ± 0.5 | −2.1 ± 1.0 | −0.7 ± 0.7 |

No page's recommendation turns. Closest: beside Gilberta the stronger list for fast reactions now leads the plain one by
2.6% where it led by 5.8%, for half as much complexity again; and Perlica's stronger casual list leads her plain one by
1.7%, under the 2.8% its complexity asks. Both are worth a new search.

**Decisions:** four more buffs and entities carry the battle skill's tag (Bounda's, Last Rite's, two of Zhuang Fangyi's):
left as a known model error in [open problems](../open-problems.md), since none is in an example team. The first version of
this entry took Typhoeus's battle skill for a way out of the air and the query for unusable; no log and nothing in the data
has her cast it there. The recorded rotation of typhoeus-gilberta lost 9%: its
floating combo after the fifth attack was such a one.

**Limits:** that a player dashes out of Rossi's skill is inferred, never seen.
