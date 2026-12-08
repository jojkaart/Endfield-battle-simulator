# Friction round 58, agent C: splitting, smoke and the paperwork (2026-12-07)

Task: friction round 58's agent C (base 37962eb, worktree branch agent-a97b95001aa623156): split-tests.ts,
split-module's moves into another folder, CLAUDE.md proposals, the target-statuses split, smoke's moved logs,
friction.ts's Weight lines, a hot-path doc; then the round's paperwork for all three agents.

## 1. The outcome lines are written by hand from the commit subjects the tool already read

- **What happened:** `friction.ts outcomes … --commits 37962eb..HEAD` filled 25 of the 27 points (23 "done
  (<hashes>): ", 2 carried), and I then wrote each done point's "how" by hand (a scratch script holding 27 lines),
  mostly by rewording the
  commit subjects it had just matched ("engine windowCombos(kit): the combo skills a window gates, …"), plus each
  agent's name. The round summary's "What changed" section is the same list again, grouped by agent, written a
  second time. My context had already run out once before the paperwork started.
- **Cause:** commitsNaming keeps only the hashes; the subject, and which branch a commit came from, are dropped.
- **Suggestion:** with `--commits`, `outcomes` fills each done point's text from its commits' subjects (the
  parenthesised report reference cut off, several joined by "; ") and its agent from the merge commit that brought
  it in (`git log --first-parent` of the range: the merged branch's name, or the round's agent letters with a
  `--agents <branch>=<letter>,…` map). A `friction.ts summary --commits <range> --agents …` prints the "What
  changed" list from the same rows. The agent still edits the text; the tool writes the first draft.
- **Files:** scripts/friction.ts (outcomes, commitsNaming, a summary subcommand), tests/friction.test.ts,
  docs/friction/README.md (step 4).
- **Why it helps:** the paperwork agent's context goes to the backlog and the summary's causes, which need judgement,
  not to copying subjects.

## 2. smoke's moved logs need a measure of exactly its code, which a branch rarely has

- **What happened:** smoke's new section (c3ee563) reads the answer cache at its commit's code key. Every edit
  under packages/ or of a worker module moves that key, so on a branch the section mostly says "no kept answers:
  run `npm run measure`". It answered only at a commit measured as it stands (37962eb against 525a2a9: "no
  development log moved: 100 of 119").
- **Cause:** the same as the round-58-records-views report point 1: a kept answer is keyed by the whole code, and
  nothing names the nearest commit that has one.
- **Suggestion:** with point 1 of that report: a shared `nearestKept(root, commit)` (packages/logs answercache.ts or
  scripts/measured-records.ts) naming the newest ancestor whose code has kept answers and how many files differ
  since; smoke prints "kept at <hash>, n files since" and the moved logs from there, flagged as an older code's.
- **Files:** scripts/smoke.ts (keptMovedLines), scripts/measured-records.ts or packages/logs/src/answercache.ts,
  tests/test-inputs.test.ts.
- **Why it helps:** smoke names a timing change's likely test files on a working branch, not only after a measure.

## 3. A source comment's example of a citation reads as a stale citation

- **What happened:** split-module.ts's comment explaining citations used "planning/search.ts STATE_KEY" as its
  example; tests/doc-links.test.ts failed on it as a stale citation, found only in the related run (0fb3fb8 reworded
  it).
- **Cause:** staleCitations scans comments of tools that talk about citations with the same pattern as prose, and
  has no way to mark an example.
- **Suggestion:** an example marker staleCitations skips (a citation inside backticks preceded by "e.g." or a
  `cite-example:` comment prefix), named in check-links.ts's header.
- **Files:** scripts/check-links.ts (staleCitations), tests/doc-links.test.ts.
- **Why it helps:** a tool about citations can document itself without a reworded, less clear example.

## What worked well

- `scripts/edit.ts --dry-run` over the proposal file told me in one line that all five CLAUDE.md blocks still applied
  after A's and B's lines landed on main.
- `friction.ts carry --lists --from-add` built the new backlog's body in one call; only the intro and B's findings
  were hand-written.
- `test-inputs.ts --related` and lint:changed caught both of the round's slips before premerge.

## Outcome (round 60)

- 1 (The outcome lines are written by hand from the commit subjects the tool already read): done (1a87155): agent D: friction.ts: outcomes draft each done point's text from its commits' subjects and agents; a summary subcommand
- 2 (smoke's moved logs need a measure of exactly its code, which a branch rarely has): done (d0786c0): agent C: smoke: the moved logs of the nearest ancestor whose code has kept answers
- 3 (A source comment's example of a citation reads as a stale citation): done (f141649): agent D: check-links: a citation right after "e.g." or on a cite-example: line is an example, not a stale citation
