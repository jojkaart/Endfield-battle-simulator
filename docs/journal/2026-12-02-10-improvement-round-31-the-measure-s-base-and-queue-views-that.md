## 2026-12-02: Improvement round 31: the measure's base and queue, views that hid, action readings, a pickup event

**Goal:** friction round 31 over round 30's own report, the round-32 stages, control-end and Kay reports and the
backlog after round 30 (base main 5746a94, every file free, no network). Summary with each point's outcome:
docs/friction-done/2026-12-02-round-31.md.

**Done:**
- Measure: a queued `--split` with no `--base` takes HEAD only for a changed tree, the merge base with main for a
  clean one, and is refused on main's commit; a code-and-kit patch's kits are checked against the patched schema at
  queue time; the worker refuses a tree whose @efsim links leave it; a later failure prints the finished variants'
  summaries; the game-data rebuild line names the checkout built and the one that wrote the last entry; `measure
  --enemy <id>` and an enemy form of the long queue's narrower line; `with-lock --status` ends with a measure's wait
  and this worktree's tickets.
- Views: `groups --runs` compares a capped kill's uncapped value; `decisions --why-kept` lost landings first and
  `--top`; `zmdlogs targets` (a several-targets fight's targets as spans); a LAND line's "crit unknown";
  loggedPoiseBatch (a ms batch's Stagger listed on several hits) marked in `zmdlogs casts`.
- Model: a trigger action's own `reading` (Tangtang's stare one trigger, one apply per reading); a `pickup` event
  (Kay's touch salvage); engine kitBuffSeconds; abilityEvent 21 / 22 named.
- Versions: `gamedata tree --version / --against`; the freezes' comments say 1.6's tag check and 1.7's
  countAsControlled.
- Tools: the kit schema's errors in words; a test that keeps stageFactorAt the one window test; `commit-hunks
  --with-imports`; friction.ts outcomes skips quoted mentions; `decisions` moved into a zmdlogs module.

**Decisions:** Tangtang's olden_stare_dive_aura stays a trigger: as the dive trigger's last action, its apply acted
before the triggers that trigger's events set off (9c13's 47.67 s Combustion tick moved under `dive`; `cli-ab.ts
5746a94 -- zmdlogs replay 9c13 --assume tangtang-stare-freeze=dive` found it). The batch mark is the casts view's
only: on the replay's LAND lines it marked hundreds of hits. The control-end report's live-tree read didn't reproduce;
its likelier cause (an unchecked code-and-kit patch) and the misleading rebuild line are fixed, and a tree's leaking
links now fail loudly.

**Checked:** identity at 351123c: 0 of 85 development replays and 0 of 21 hold-outs differ (the compiled kits differ by
their text and shapes, as intended); smoke passed; team-ab unchanged; snapshots:update: no verdict moved, the scoreboard unchanged (only the kits snapshot's digests of Tangtang and Kay).
