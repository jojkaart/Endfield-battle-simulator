## 2026-12-02: Improvement round 29: commit-hunks checked, the holds in the measure, shared data

**Goal:** improvement round 29 over four friction reports (round 28's own, the round-30 stages, own-buff holds and
team-buffs reports) and round 28's backlog, plus the lead's theme of a fetch breaking every worktree's skillTypes
test; base main 6662aa0, no network. Summary: docs/friction-done/2026-12-02-round-29.md; the new backlog:
docs/friction/2026-12-02-backlog-after-round-29.md.

**Done:**
- `scripts/commit-hunks.ts` applies the chosen hunks itself by the index's line numbers (git apply --unidiff-zero
  had placed an insertion by its working-tree line, outside its loop, when an import hunk above it stayed behind:
  reproduced at the base), checks that all hunks rebuild the working file and typechecks the staged file (about a
  second) before staging.
- measure: per variant (or against --base) the logs whose hidden holds were placed again, with the run's dropped
  bounds (the worker's HoldsSig); a snapshot run says when the tree moved on since queued; a variant run its replays
  and minutes. `zmdlogs clock --kit-buff … --by-damage` reads an unlisted buff's end from its holder's damage.
- The skillTypes test reads only the files this checkout's tables.json covers; fetch-data prints the node types a
  new glob brings (`--types`). `data-ls --show --local` never fetches.
- Views: both counts of a difference, the record's `bound:` word in `holds --why`, "or a new cast" in `away --casts`,
  a stage's candidate buffs by their blackboard keys, `gamedata stages --params`, `lead-files --split`'s unheld
  replay and placement files; the lock's history splits waits by what ran (`--by-kind`); snapshotCommit says when it
  took a dirty tree.

**Decisions:** the lock's history needed no new record: each run's start and length already give what ran during a
wait. The skillTypes fix is in the test (the files the loader can read) rather than in fetch-data alone, so a fetch
in the main checkout breaks no worktree; fetch-data's line is for the lead's commit. `--requeue-if-stale` wasn't
built: `--live` keeps the queue's place and reads the tree at the start. The holds signature lives in the measure
worker, so every cached answer is recomputed once after the merge.

**Already so at the base (README step 2):** `hits --json` writes only JSON to stdout; `holds --why <regex>` and
`clocks --around break` in the usage; `--plain-from … --trust-plain` across a code change.

**Carried:** the older zmdlogs views into modules, new globs for a held version (the network), a buff's carrier at
import (a re-import), and `zmdlogs holds --against` (the holds under two readings). Parked: the profile list reader.
