## 2026-12-07: Round 57 agent A: combo windows against icons

**Goal:** class the development logs' combo presses that came with an older icon up (236 of 603, open-problems
"Time gates" item 9) by the replay's windows, fix the mechanism class if the scoreboard agrees, and find the Sign
source Typhoeus's nine test-127 presses lack.

**Done:** scripts/probes/timing/combo-order.ts names each press's least explained older icon and its class
(inside this press's slow-down, opened inside its cooldown, other; world frames read from the slow-downs), and
leaves out Camille's Hunter Pursuit, which has no window and had set her ready frame to 0 (236 → 235). The classes:
90 the placement's order inside one slow-down or logged ms (the log's cast events put the older press first or
together in 27 of 28 pairs: not a window question), 87 an older icon from a trigger inside its combo's cooldown
(19 operators, 37 fights: a mechanism), 58 others (Liino's stance windows 17). Kept or refreshed windows are no
class. combo-window-cooldown `shut`, the mechanism's reading, measured beside fccd520: plain unchanged (development
87.4%, hold-outs 76.1%), mean |damage error| 2.5 → 2.4%, gates' order line 231 → 167, but shut presses 20 → 67
(development) and 10 → 26 (hold-outs); the teams lose 1.6–11.6% of sustained DPS under it (team-ab --variant).
Typhoeus: no Sign source is missing; each of the nine presses lies inside the window of a Sign at 8 from her
cooldown's last 0.2–7.3 s, and test 127's Signs came early in the cooldown, so it rules out only `ready`.

**Decisions:** the default stays `trigger` (and typhoeus-combo-kept `trigger`): the logs disagree with themselves,
87 presses against 47, and the scoreboard doesn't move. In-game test 128 (a trigger in the cooldown's last
seconds, Arclight or Typhoeus) is ready and first in the queue; its answer moves every team's numbers.

**Dead ends:** a full scan of the in-cooldown windows the presses `shut` closes sat behind the lock for over an
hour and was stopped; the docs quote an eight-log sample (12 presses, trigger 0.03–2.0 s before the replay's
cooldown end, 6 pressed before it).
