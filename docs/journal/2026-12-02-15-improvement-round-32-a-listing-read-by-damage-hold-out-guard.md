## 2026-12-02: Improvement round 32: a listing read by damage, hold-out guard, identity under readings

**Goal:** friction round 32 over round 31's own report, the round-33 Arcane, stages and Typhoeus reports and the
backlog after round 31 (base main 7746d55, every file free, no network). Summary with each point's outcome:
docs/friction-done/2026-12-02-round-32.md.

**Done:**
- A listing read by damage: `replay --against-lanes`' ENDS DIFFER line reads the disputed span by the holder's damage
  (00ae's Solemn Phalanx INT buff: 129 on, 0 off past the listing); `zmdlogs kit-lanes --kit-buff owner:id
  <fixture…|--all>` (the same over many fights, ~7 s a fight); `zmdlogs listing <fixture…|--all>` (engine-only kit
  buffs at hits read by damage, the 10 s stretches where the export's listing thins); `zmdlogs casts --gaps <op>`
  (each landing against its own cast and the previous one: fc63's 5th-shot burst at 1.56 s from the 4th shot);
  docs/open-problems.md's header: check a buff by damage before calling it absent.
- Hold-outs: scripts/bash-guard.ts refuses a command naming the raw-detail cache, fixtures/holdout or the verdict
  snapshot (an excluding pathspec, `git add`, a quiet commit and a checkout pass); `zmdlogs raw --lanes`; `raw` in a
  module.
- Cross-log views: `zmdlogs hits --at-breaks <ms>` (the break-ms probe as a view, from the cache); `hits --help` names
  the --json record's fields.
- Checks: identity.ts `--assume`, `--kit-readings changed|all|<ops>` and a data line per section and kit ("notes
  only"); scripts/kit-edit.ts (structural kit edits in the file's own style); docs/design/timeline.md "Which triggers
  see a trigger's events" with a synthetic-kit test.
- Names and lists: PlacedHit.frame / Slot.frame say a delayed hit's frame is its logged one (and `casts` prints the
  sum); every packages/logs/src and timeline/ file is in a lead-files family (ultimateevent.ts in placement), and
  split-module.ts adds a split's new files to their source's families; instances' null near an end documented.

**Decisions:** no rename of PlacedHit.frame (many readers; the doc and the casts line say it where a rule's author
reads); kit-lanes runs in one process, not on worker threads (the replay views have no pool; `listing --what` answers
a cross-fight buff question from the hit records' cache); no canonical kit format (the kits' styles differ per file,
so kit-edit keeps each node's own); the identity worker's default calls stay as they were, so ANSWER_FORMAT stays and
the kept answers stand (the data parts are a new job). Round 31's moved Combustion tick under Tangtang's `dive` isn't
traced to one of the two differences the new timeline paragraph names; it says so.

**Checked:** see the summary's "How behaviour was checked" (identity, snapshots:update, premerge).
