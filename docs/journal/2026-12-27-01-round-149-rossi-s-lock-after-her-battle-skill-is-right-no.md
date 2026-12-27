## 2026-12-27: Round 149: Rossi's lock after her battle skill is right; no combo on the frames a tag forbids it

**Goal:** does our kit hold Rossi too long after her battle skill, so that she loses time in every simulation?

**Answer:** no. In the 19 development fights with her, her own next basic attack after the skill's jump (its lock ends at
frame 272) comes

| Rossi | Cases | On frame |
|---|---|---|
| controlled by the player | 12 | 239, 242, 248, 249, 254, 259, 260, 263, then 280, 286, 292, 302 |
| played by the game | 7 | 245, then 301, 303, 316, 332, 340, 494 |

A lock too long would show as a pile on one frame, and nothing before it. Here nine lie spread over 25 frames, all after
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
  ([timeline.md](../design/timeline.md)); no log's verdict moves. Two of Zhuang Fangyi's logged combos lie 8 frames inside
  such frames, both in a teammate's slow-down, where nothing pins a start.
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
| Typhoeus, Arcane, Liino, Kay | −0.8 ± 0.3 | −1.7 ± 0.6 | −1.7 ± 0.8 |
| Typhoeus, Arcane, Liino, Perlica | −1.4 ± 0.4 | −3.0 ± 0.9 | −2.8 ± 0.7 |

**Decisions:** the battle skills' own query (DisableNormalSkill) isn't compiled: Typhoeus carries its tag all the time in
the air, and yet her battle skill ends it. The recorded rotation of typhoeus-gilberta lost 9%: its
floating combo after the fifth attack was such a one.

**Limits:** that a player dashes out of Rossi's skill is inferred, never seen.
