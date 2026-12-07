## 2026-12-07: Round 60 C: test reach, guards and smoke

Goal: friction round 60's agent C, nine points on which tests a change
pays for, the bash guard, smoke and the finding tools. Base b4e3b2b.

Done:
- bash-guard: an excluding pathspec (`':!…'`, `--exclude=`) may name the
  verdict file. A commit by pathspec is refused for a path git doesn't
  know (`git add` it first), and for TypeScript that lint:changed didn't
  pass at those contents. lint:changed writes the pass record,
  scratch/lint-changed.json; `--no-verify` overrides.
- lint:changed REGISTRY_CHECKS registers every test that scans a
  packages/ folder (`scan: true` beside a test name). test-inputs.ts
  SOURCE_SCANS reads the same list, and tests/test-inputs.test.ts fails
  for an unregistered scanner.
- smoke: `--examples --assume <id>=<r>` gives each example's total under
  the readings beside its default. Its moved logs come from the nearest
  first-parent ancestor whose code has kept answers (30 commits, stopping
  at the base's code), and it says so.
- `zmdlogs which` searches scripts/probes/. scratch-template.ts keeps its
  work in `main` behind an entry guard, with its helpers exported.
- The pending logs' check's reach: test-inputs.ts logCheckKey and
  `--log-reach`. snapshots:update copies the pending and hold-out files
  from a kept run of the same check inputs. premerge reuses the pending
  log test files' passes at a narrow key that an examples.json move
  leaves as it was.

Decisions: the reach is file-level inside the named closure (the
per-file reuse premerge already trusts), not function-level: safe for
any file the check imports. The copy moves the hold-out verdict file as
bytes from git's object store, never read.

Checks: identity against b4e3b2b came back the same (0 of 100
development logs, hold-outs 0 differ). snapshots:update: no log's
verdicts moved.

CLAUDE.md lines: docs/for-the-lead/round-60-c.md. Report:
docs/friction/2026-12-07-round-60-test-reach.md.
