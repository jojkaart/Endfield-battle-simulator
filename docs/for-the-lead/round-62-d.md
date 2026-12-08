# For the lead: round-62-d

Round 62's agent D (guards, lead-files and the paperwork). Apply with `node scripts/edit.ts
docs/for-the-lead/round-62-d.md`.

"Worktrees and sub-agents", setup-worktree: the bash guard now refuses a `git merge` without `--no-stat` (the
round-61-teams report point 5), and setup-worktree.ts's note says the same form.

```
@@@ CLAUDE.md
<<<<<<<
brief's base merges `--ff-only <base>` first): it
=======
brief's base merges `--no-stat --ff-only <base>` first): it
>>>>>>>
```

The bash-guard sentence: the hook runs the main checkout's copy (the round-60-test-reach report point 4).

```
@@@ CLAUDE.md
<<<<<<<
  PreToolUse hook on every Bash call (.claude/settings.json, the owner
  2026-11-24): a refused command
=======
  PreToolUse hook on every Bash call (.claude/settings.json, the owner
  2026-11-24; the main checkout's copy: a guard edit in a worktree reaches
  the hook from its merge, and `--check-file` from the worktree, which
  names on stderr the copy that judged, tries the edited one): a refused command
>>>>>>>
```

"Long runs": a kept-records view goes by the logs its `replays` leaves, as the CLI does (the round-61-arcane report
point 3).

```
@@@ CLAUDE.md
<<<<<<<
  bash guard refuses a foreground zmdlogs view that takes the lock,
  `--all` or more than ten fixtures, naming the background form), with
=======
  bash guard refuses a foreground zmdlogs view that takes the lock,
  `--all` or more than ten fixtures, naming the background form; a view
  reading measure's kept records, `resources|decisions|gates --all
  --kept-from <ref>`, goes by the logs it would still replay, as the CLI:
  viewlock.ts viewLockKind `left`), with
>>>>>>>
```

The hold-out paragraph: the guard enforces the merge's `--no-stat`.

```
@@@ CLAUDE.md
<<<<<<<
`--no-stat`; tests/slow/pending-costs.json keys a hold-out by a hash,
=======
`--no-stat`, which the bash guard requires of every `git merge`;
tests/slow/pending-costs.json keys a hold-out by a hash,
>>>>>>>
```

The lead's lead-files sentence: `--record` names a field's writers first, and `--files-line` checks a report's Files
line (the round-60-records-paperwork report point 1, the round-60-lock-team-ab-rules report point 2).

```
@@@ CLAUDE.md
<<<<<<<
`--record state[:<field>]|probe[:<field>]`: the files an engine record
passes through, for an engine-record point; a brief
=======
`--record state[:<field>]|probe[:<field>]`: the files an engine record
passes through, for an engine-record point, a field's writers first (the
brief pastes it, not the report's Files line); `--files-line "<line>"`: a
report's Files line against the checkout, a package named alone or a name
declared elsewhere flagged, as `friction.ts size --files` prints; a brief
>>>>>>>
```

The test helpers: a combo window compared without its record fields (the round-60-records-paperwork report point 2).

```
@@@ CLAUDE.md
<<<<<<<
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a rules list of a fixed shape:
=======
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a combo window's timing without its record
fields, state.ts windowOf (statekey.ts windowKeyPart): never an exact
`toEqual` on a `comboWindow` entry; a rules list of a fixed shape:
>>>>>>>
```
