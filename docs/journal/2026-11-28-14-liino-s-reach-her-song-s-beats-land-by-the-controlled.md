## 2026-11-28: Liino's reach: her song's beats land by the controlled operator's reach

**Goal:** the owner (2026-11-28): "About Liino's beats, try to estimate from the logs how often they land. It depends
on Liino's location. She tends to follow the controlled operator, so close range attackers have an advantage there",
and later "the player has some control over that and the percentage can be improved by staying closer to the enemy".
Base main at 92a7613 (docs/open-problems.md "Liino's own damage error").

**Found** (scripts/probes/liino/reach.ts over the 22 development logs with Liino, multi-target ones included):
- The beats' due count has to come from the log, not the replay: kit buff cosmovoice_song is `ticksShownByHits`, so
  the replay takes each beat, and the song's end, from the logged ones. The log has its own clock: each Cosmovoice
  logs its ultimate's cast event about every 3.3 s while the song runs, a beat or not (1cd1, 1d91: events and no
  beat), two beats to each interval (4bfc 147–164 s: all ten logged).
- The reach class from the data: the controlled operator's basic attack 1 SkillData, attackRangeType (melee /
  ranged) and castData castDistance where useCustomCastDistance sets one (Typhoeus 15 m; Arcane's, Zhuang Fangyi's,
  Perlica's left to the game). Weapon type splits nothing: every operator controlled beside Liino in the logs is an
  arts unit user, none melee.
- Beats landed behind a ranged controlled operator 76 of 90 (0.84; per log 0.70–1.00), behind Typhoeus (far) 22 of 43
  (0.51; per log 0.40–0.86, median 0.56); the best logs (4bfc, 4d60, 7910, and Typhoeus's 7b4e) 42 of 46 (0.91):
  close play. Not the cause: the enemy away (left out), several targets (Typhoeus 9/20 single-target, 13/23 several).
- Her volleys don't follow the reach (177/210 behind Typhoeus, 333/378 behind the ranged ones; most misses in
  several-target logs): left out of the rule.

**Done:** engine assumption `follower-reach` (packages/engine/src/assumptions.ts; evidence in docs/design/assumptions.md):
KitHit.followsControlled (Liino's first beat, beats and finale: their shares by class, `melee` taken as close play's,
none logged) scales a simulated landing's damage by the share for the reach class of the operator controlled at it
(timeline/reach.ts, one modifier in landing.ts landHit), its heals and Medicant layers whole; `logged` the default,
`close`, `full` (the engine before). TimelineOptions.reachShare (scenario `reachShare`, `--reach-share` in simulate,
search and rules) is the user's own share, in place of any reading. SkillTiming.reach in the compiled data (`efsim
kit` prints it). The log check's replay never reads it (1 in a replayed fight).

**Measured** (`measure --base 92a7613`; `snapshots:update`): every row unchanged, no log's verdicts moved (the replay
doesn't read it), hold-out aggregates unchanged. **Team numbers** (team-ab against 92a7613, 32 seeds; the owner's
team the same): Typhoeus's team sustained DPS −0.38% full energy (58,411 → 58,187, sd 1,929), −0.29% zero (56,825
→ 56,663, sd 2,617), within one sd; its 60 s timeline −0.59% (Liino's share 3.0 → 2.7%). `npm run smoke`: only the
four Liino examples' snapshots differed (regenerated: tests/snapshots/examples.json, her kit's digest).

**Decisions:** `logged` the default: every log with Liino has beats missing with the song on and the enemy there, so
a full landing overstates a typical fight; the shares as the kit's data (its note has the counts), the rule general
(any hit marked followsControlled). The far edge at 10 m (only Typhoeus measured; Wulfgard's and Xaihi's 12 m far by
the rule). Melee unmeasured: a log of Liino beside a melee controlled operator decides it (a log, not an in-game
test). Friction: docs/friction/2026-11-28-liino-reach.md.
