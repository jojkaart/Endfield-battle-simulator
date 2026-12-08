## 2026-12-08: Round 66 agent E: the friction tools

Goal: friction round 66's agent E, base 62742bc: friction.ts, the friction docs, lead-files, split-module and the
journal script, ten points from round 64's reports (docs/friction/README.md's process).

Done:
- split-module.ts copied the original's import block as one slice, so a statement between two imports (measure.ts's
  `type DecisionCounts`) went into the new file and was declared twice in the original; reproduced on measure.ts at
  2ee7e30^. The block is now the import declarations alone, and a plan whose file would declare a name more often
  than the original is refused, naming it.
- docs/lead-families.json's shape (JSON.stringify with two spaces and a newline, which withFamilyMembers rewrites
  whole) is in its `about` and tested.
- `lead-files --record kept[:<kind>]`: a kept record kind's files (RECORD_VIEWS, the CLI's RECORD_MODULES,
  recordsOf and the entry job, WORKER_FILES), the views reading kept records as examples outside the brief's line.
  Two header lines in measuredrecords.ts (agent C's file) pointing to it were reverted: a comment there reaches the
  pending logs' check's closure, so the branch's snapshots:update and premerge would have run the logs suite.
- `journal.ts new "Title" --print-path` prints the path and first line and writes nothing. The refusal of
  `npm run journal:new` in round 64 wasn't the guard's (`bash-guard.ts --check` passes it, and it ran in this
  session): that session's permission check refused it; the CLAUDE.md line is proposed in
  docs/for-the-lead/round-66-e.md.
- friction.ts: `summary` drafts the whole summary (reports read, every point to group, what changed, a checks line
  per agent, what's left from `--backlog`); `move-links` names the links the reports' move breaks; a `…-friction.md`
  report is named by its short slug too, so "the round-64-paperwork report point 2" counts for outcomes (every
  commit of this round naming round 64's reports would otherwise have been missed).
- docs/friction/README.md step 5: the brief's final checks per agent, the files the paperwork writes (the
  friction-done README never edited), the roadmap line in the move's commit, the premerge result in the hand-back
  rather than the journal; a suggested command is tried before it goes into a report.

Checks: the touched test files; the final snapshots:update and premerge are in the hand-back.

Left: the round-64-log-views point 2's single declaration of each kind's module and measuredRecords' `rest` option
(agent C's files).
