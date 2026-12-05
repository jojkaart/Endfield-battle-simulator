## 2026-12-05: Round 50 agent B: views, records and data readers

Goal: friction round 50's agent B covered fourteen points of the round-48 and round-49 reports on views, records and
data readers. Every change had to be behaviour-preserving.

Done: eleven points.
- stagereads.ts and fightcategory.ts read DungeonTable at the log's version, through `readTableCached` (sources.ts,
  on versionCache). This answers the 1.6 Tower 19 question: 1.6's table says shieldstack 5, and the compiled data
  holds 5 there. Only 1.7 says 3. The note is in docs/open-problems.md.
- fightTotals is split into totalsContext, countedLandings, sumLandings and totalsOf.
- The whiff leave-out is a per-landing decision in countedLandings. It is no longer a `perHit` span.
- The snapshot entry carries `leftOut`, and measure's worker reads it.
- `efsim kit` marks a world-clock hit as an entity's ticks (a `hit` trigger fires on each). The kit schema and
  kit-process.md say so too.
- Several `--operator` flags in operator-bias.ts take the union of logs.
- New `simulate --readings`.
- New `zmdlogs list --costs` (measuredrecords.ts keptReplaySeconds).
- layerRows reads its implied layers from the fight's own ATK% step (hitexport.ts atkSteps).
- `groups --operator` files a teammate's buff and the listing's layers before own.
- New `zmdlogs events` view (eventsview.ts).

Carried:
- The window events need a TimelineState field and its STATE_KEY rule.
- The trigger refusals need ReplayProbe, which is in buffreplay.ts.
- Decoding a listed value needs a KitBuff evaluation and a schema field.

Checks:
- `npm run measure -- --base 180812b` after the totals points: "No log's verdicts moved".
- snapshots:update at the final code: unchanged, no file rewritten.

Problem: keptReplaySeconds first sat in a module of its own. The answer-cache test refuses that, because a module that
reads the answer cache must be in KEY_LEFT_OUT. It moved into measuredrecords.ts.
