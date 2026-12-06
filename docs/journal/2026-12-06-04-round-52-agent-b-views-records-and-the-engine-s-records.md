## 2026-12-06: Round 52 agent B: views, records and the engine's records

Goal: friction round 52's second share (views, records and the engine's records): twelve points from the backlog
after round 50 and the round-50/51 reports. A tooling round: no number may move.

Done (one commit each, ec4c3d7..dc1a00e):

- A combo window's whole history is an engine record (BuffReplay.windowHistory / windowEvents, packages/logs
  windowhistory.ts). `gates --openers [--openers-span s]` lists what could have opened a shut press's window.
- A watched trigger's refusals (ReplayProbe.refusals → TimelineScenario.watchTriggers) print on followups' LOGONLY
  lines as `refused: …`.
- The check decodes a differing listed value into the state count it read (engine expr.ts decodeValue;
  LogDifference.decoded, `hits --json` differences[].decoded). On 9847 Gilberta's field reads 2 Vulnerable in the
  log and 0 in the replay.
- kitMatch compares a teamEnergy part's `detached`. Xaihi and Camille keep theirs on the cast with a
  dataOverride.teamEnergy saying why.
- UltimateEnergy.blocked: `resources` adds `blocked sp n` to a short ultimate's line and a `pre-fight press` line
  (BuffReplay.beforeLog).
- The kept-records queue line prints only when the lock is about to be queued. devFixtures `withOperators` is now
  `withAllOperators` (AND), and `withAnyOperator` is new.
- placeHolds names the still span a dropped bound conflicted with (PlacedHolds.conflictStills; on 9847 "still
  58.10–83.20 s").
- A `timeDilation` action can name a SkillData skill's own dilation (`{skill, frame}`, kits.ts skillDilationOf).
  `gamedata dilations --targeted` prints each skill dilation's frame.
- `zmdlogs raw` reads the cache only; `--fetch` downloads an uncached battle.
- `efsim kit` has a Stacks section: per stack, whether a development log lists its game buff (none of the 22 does).
- commands/zmdlogs/index.ts has one line per view, in file-name order, pinned by tests/zmdlogs-move.test.ts.

Checks:
- identity against ec4c3d7: everything hashed is the same (0 of 100 development logs differ, hold-outs 0 of 29).
- Smoke passed.
- team-ab: every team's own fight is the same.
- snapshots:update: no log's verdicts moved.

Dead end: the round-51-energy report said finishWithNextSkillIfNotInherited marks the parts that stay on the cast.
A census found the flag on 59 of 61 compiled parts, so it distinguishes nothing. The compiler change was reverted,
and the two kits that keep a part on the cast carry dataOverride marks instead (docs/friction/2026-12-06-round-52-views-records.md
point 1).

Carried:
- gates' windowStretches still built its own way, not from the window history (it splits 4bfc's into 76 against the
  history's 68; kept answers depend on it).
- measure's dropped-bounds line counting "inside a Stagger" (agent A's measure.ts).
- StackDef.gameBuff, and per-fixture buff lane keys (this round's report points 2 and 3).
