## 2026-12-01: Typhoeus: 2ca3's hover was a pause (the fixtures' pauses), test 116 decided by the logs

**Goal:** round 29's Typhoeus leads (open-problems "Typhoeus: her mismatches … ranked"): 2ca3's hover after an
ultimate cast from the ground (two inferred shots that hit nothing made her 25.12 s shot the 5th), bb80's placement
floor, the basic chain one step off after a combo, the 5th shot's burst's Hovering ATK, then aff7 and e30b. Base main
5c1e78e, beside the Stages and Builds agents.

**Found:** every ultimate of hers cast from the ground (00ae, 2ca3, 543f, 8bca, 9090, 9c6e, d9e5;
scripts/probes/typhoeus/ultimate-hover.ts) has her first shot within the data's idle (about 2.07 s after the arrow
rain's hit) or inside teammates' stops (543f across Arcane's ultimate, d9e5 inside Gilberta's and Arcane's), but
2ca3. There nobody's hit is logged from 18.94 to 22.90 s, and Kay's ultimate hit and hit_2 (16 frames apart) come 4.46
s apart where the four other logs with her ultimate have 0.58–0.75 s (scripts/probes/pauses/kay-ultimate-gaps.ts);
Arcane's battle-skill event is 4.00 s before her cast (lag −0.48…+0.10 s in 89 casts) and Liino's beats are missing:
every clock stopped for about 3.6 s, the casters' own timelines too, a whole-game pause too short for an away stretch.
Over the development logs (scripts/probes/pauses/stretched-casts.ts) it is the only non-basic cast stretched over a
hitless stretch.

**Done:**
- **LogFixture.pauses** (hand-written with evidence; schema): the replay holds every clock there, the world's and
  every operator's own (a replay step, replaysteps.ts; engine `pauseHold`, timeline/clock.ts: a slow-down at scale 0
  with no caster, as a break's hold; cooldowns run on). 2ca3: 19.0 s for 3.64 s. Her hover then lasts to her first
  shot with no shot that hit nothing, her shots are 1–3, combo, 1–4 and the 5th as the keys say.
  tests/replay-pauses.test.ts; docs/design/data.md, the fixture paragraphs.
- In-game test 116 decided by the logs: the ultimate's hover idles as the battle skill's; the kit stands.
- open-problems: Typhoeus's section ranked again; bb80's knife edge, the chain after a combo (her combo keeps the
  chain in the data; the values say attack 1 after it), the 5th shot's listings (frame 15 holds for her other hits,
  all 33 bursts list Hovering ATK), aff7's 67 team-wide mismatches (the enemy's own ATK buff, fixed by the Builds round merged after) and e30b's −10.3% (Xaihi's Auxiliary Crystal Amp
  listed on her and not in the replay; Arcane's Corrosion): neither hers.

**Measured:** the pause, measure --logs 2ca3,bb80,d9e5 --base 5c1e78e: 2ca3 plain 59 → 115, damage −8.5 → +3.3%, the
others unchanged (development plain 75.0 → 75.2%, mean |damage error| 5.9 → 5.8%). A battle skill floored at its own
cast event (bb80's lead), every log: bb80 +0.7 → +0.1%, 2de9 and 4d60 better, d774 plain 409 → 395 and 1cd1, 9090,
9c6e worse: dropped (docs/tried/2026-12-01-battle-skill-event-floor.diff); her idle landing at floating_end frame 14: bb80 only, dropped (docs/tried/2026-12-01-typhoeus-land-at-14.diff). Scoreboard (snapshots:update after merging main 0813091): development plain 78.0 → 78.2%, mean |damage error| 6.0 → 5.8%, within 5% 42 → 43, hold-outs unchanged; Typhoeus row plain 75.2 → 76.1%, mean |damage error| 7.0 → 6.5%.

**Decisions:** a fixture field, not a detector: one instance in the development logs, its evidence four clocks at once;
a rule from one case would act on hold-outs unseen. The idle stand-in (docs/tried/2026-12-01-typhoeus-ultimate-idle.diff)
stays dropped: the pause explains 2ca3 and no other log needs a longer idle.

**Open:** bb80 (her hover ends one frame before her shot: floating_end's end frames 8–14, a shot's start within the
log's batch, Xaihi's stop's start), the chain after a combo (a value-based step choice), the 5th shot's burst (8
bursts), 543f's Suffering's End (a second log).
