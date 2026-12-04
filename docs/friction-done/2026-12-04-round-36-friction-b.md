# Friction round 36, agent B: log-check readers and placement records (2026-12-04)

Task: agent B of friction improvement round 36, beside agent A (scripts/, the lock and queue, the CLI's structure,
the paperwork). Ten points from five reports:
- the whiff verdict;
- the check value accessor;
- a damage-only leave-out;
- ReplayProbe;
- the placement's held start through the timeline's rule;
- a cast's logged press;
- the windows view as JSON;
- the buff carriers;
- the stage loaders' notRead;
- the twin-context builder.

Branch: the worktree agent-a1747aabdcc10dd51, base b5f93e4.

## 1. A new module outside the brief's files fails a test owned by the other agent's files

- **What happened:** the whiff reader was its own module, packages/logs/src/owneffects.ts. lint:changed then failed
  in tests/lead-files.test.ts: "add it to a family of scripts/lead-files.ts (or NO_FAMILY with why)". scripts/ was
  agent A's this round, so I moved the 258 lines into onesided.ts, its one reader. That cost two more commits and
  left onesided.ts at about 600 lines, a split candidate. The test runs only when a file is added, so nothing
  flagged it earlier.
- **Cause:** a module's family is listed in a script, and a brief's file list never mentions that script. A new file
  in an agent's own package therefore needs a line in another agent's file.
- **Suggestion:** two changes in scripts/lead-files.ts:
  - families declared by directory prefix with exceptions, so a new packages/logs/src/ file falls into a default
    family (`views`, or `check` where its name says so) unless listed;
  - or the families file as data (scripts/lead-families.json) that every brief lists as "may touch with a note".

  In either case docs/kit-process-style briefs could say "a new module: add it to its family".
- **Files:** scripts/lead-files.ts, tests/lead-files.test.ts, CLAUDE.md (the lead's paragraph on briefs).
- **Why it helps:** an agent can split its own code without crossing into another agent's files. The cost is a
  default family that is sometimes wrong, which `--split` already shows.

## 2. tests/fixture-data.test.ts finds a fixture parameter only after the fact, by reading source text

- **What happened:** four new exported functions took `(data, fx…)` and failed the fixtureData rule:
  - kitHitOf and ownEffects needed `data = fixtureData(data, fx)`;
  - whiffsFightView and carrierLines took a fixture only for its id.

  The test reads source text, so `vitest related` didn't run it. Only lint:changed's own selection caught it, after
  three commits.
- **Cause:** the rule is a text scan of exported signatures. A view that reads nothing versioned still matches it
  when its fixture parameter exists only for the header.
- **Suggestion:** in CLAUDE.md "Code layout", beside "Every packages/logs function taking the data and a fixture starts
  with fixtureData", add: "a view that needs only the log's id takes `id: string`". Also make
  `npx vitest related` include tests/fixture-data.test.ts for any packages/logs change, through a vitest config
  `forceRerunTriggers` entry or the lint:changed selection.
- **Files:** CLAUDE.md, vitest.config.ts (or scripts/lint-changed.ts).
- **Why it helps:** the rule fails on the first run, not after a commit.

## 3. The summary-continued session started without the scratch edits files it had written

- **What happened:** after the context ran out, the continued session had the edits files (scratch/edits-N.txt) on
  disk but not which were applied. I re-read edits-9 and edits-10 to check before going on. Both had been applied.
  `scripts/edit.ts` reports nothing about whether a file was applied already.
- **Cause:** edit.ts is all-or-nothing on the old text, but it has no "already applied" answer: re-running an
  applied file fails as "not found" exactly as a wrong one does.
- **Suggestion:** `node scripts/edit.ts <file> --status` prints, per block, `applied` (the new text found once, the
  old one absent), `pending` or `neither`.
- **Files:** scripts/edit.ts.
- **Why it helps:** resuming after a restart or a compaction is one command instead of a diff read.

## What worked well

- The identity check (`node scripts/identity.ts --base <ref>`) answered "behaviour-preserving?" for the placement
  and engine points in about 4 minutes, before smoke and team-ab.
- `scripts/edit.ts` batches let me change a library, its CLI and its test in one exact step, with no sed on
  TypeScript.
- tests/assumption-readers.test.ts named the missing `checkReaders` entry the moment the placement began reading
  combo-operator-hold.

## Outcome (round 40)

- 1 (A new module outside the brief's files fails a test owned by the other agent's files): done (699b951): agent A. docs/lead-families.json's `defaults` (a directory → its family: check-name → check, packages/logs/src → views, timeline → timeline); a new module falls into its directory's family with no line of its own, `lead-files --family` lists the defaulted files on stderr. The families-as-data half was round 36's.
- 2 (tests/fixture-data.test.ts finds a fixture parameter only after the fact, by reading source text): done (a6d2e5d): agent A. test-inputs relates and keys a source-scan test (lint-changed's registry checks: fixture-data, assumption-readers, doc-links) by the trees it scans: `test-inputs --related packages/logs/src/views.ts` lists tests/fixture-data.test.ts "(scans it)", and premerge's reuse re-runs it when a scanned file changed. The CLAUDE.md "`id: string`" line was already there.
- 3 (The summary-continued session started without the scratch edits files it had written): done (0c7eef3): agent A. `node scripts/edit.ts <file> --status`: each block applied, pending or neither against the tree, nothing written.
