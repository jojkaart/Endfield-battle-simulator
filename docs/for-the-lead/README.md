# Proposals for the lead

CLAUDE.md is the lead's ([friction README](../friction/README.md) point 6):
no sub-agent edits it. A branch that changes something CLAUDE.md names
(a moved declaration it cites, a rule it states) proposes the edit here,
in one file per branch, `docs/for-the-lead/<slug>.md`, and the lead
applies it on merge (round 58, the round-56-engine-records report point
2: a move CLAUDE.md cited could never pass its branch's premerge).

The file is prose with fenced blocks in
[scripts/edit.ts](../../scripts/edit.ts) format, so the lead applies the
whole file with one command. A heading `# For the lead: <slug>`, then per
edit a line saying which paragraph and why, and its block:

```
@@@ CLAUDE.md
<<<<<<<
the old text, exactly as in CLAUDE.md (a part of a line, or lines)
=======
the new text
>>>>>>>
```

- `node scripts/check-links.ts` reports a stale CLAUDE.md citation that
  such a block replaces (its line's text holding the citation, the new
  text without it) as "proposed for the lead in …", not as a failure, so
  tests/doc-links.test.ts and premerge stay green. `node
  scripts/check-links.ts --propose <slug>` writes the block for each
  stale CLAUDE.md citation whose identifier one source file declares.
  A block's new text is checked as CLAUDE.md would be: a new citation
  no file of that name declares fails on its line here (round 64: a
  short form for a test helper, `tests/helpers/state.ts windowOf`).
- A rule CLAUDE.md should gain or lose goes here too, as the hand-back's
  "For the lead" lines would quote it, with the paragraph it goes in as
  its old text.
- `npm run merge` names each merged branch's proposal files. The lead
  checks them (`node scripts/edit.ts docs/for-the-lead/<slug>.md
  --dry-run`), applies them, and `git rm`s the file in the merge's
  commit: this folder holds only what isn't applied yet.
