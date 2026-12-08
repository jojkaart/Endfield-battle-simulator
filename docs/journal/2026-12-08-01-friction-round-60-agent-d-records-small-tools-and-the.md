## 2026-12-08: Friction round 60 agent D: records, small tools and the paperwork

Goal: friction round 60's agent D (base b4e3b2b, beside agents A, B and C): five report points and the round's
paperwork for all four agents.

Done:
- `friction.ts outcomes --commits` drafts each done point's text from its commits' subjects, each after the agent
  whose merge brought it (agentsOf: the innermost merge naming one; `--agents <branch>=<letter>`; the checked-out
  branch's own line is its own), and `friction.ts summary` drafts the round summary's "What changed". This round's
  outcomes and summary were drafted with it; only the two "already so" points, the partial ones' commits and the
  noise of CLAUDE.md-proposal commits needed hand edits (the round-58-splitting-and-smoke report point 1).
- check-links skips an example citation: right after "e.g." or on a `cite-example:` line (that report's point 3).
- `gamedata who` matches an integer id as a JSON number: `who -- -438154626` names Liino's Vocalist tag's applier
  and its two checkers (the round-59-combo-windows report point 6).
- shut-presses.ts prints the measure that keeps the answers a side lacks (the round-59-cooldowns report point 4).
- An engine record: TimelineState.comboWindow and its WindowEvents carry `event` (WindowOpener: type, kind, what,
  operator, forced), made in actions.ts windowOpenerOf (the openCombo action is there, not in landing.ts as the
  brief said); the state key leaves it out; windowhistory.ts openerWords; window-openers.ts drops RECORD_KINDS and
  its frame match (Kay's "no record at its frame" openings now read "inflicted nature by Arcane" and the like). The
  views' part (`replay --windows`, gates, openerAhead's copy) is the new backlog's point 4 (the round-59-combo-windows
  report point 4).
- The paperwork: docs/friction/2026-12-08-backlog-after-round-60.md (four points), the outcomes of the seven reports
  and the old backlog, moved to docs/friction-done/, docs/friction-done/2026-12-08-round-60.md, the roadmap line.

Checks: one measure ticket with `--with-smoke --with-team-ab b4e3b2b --with-identity b4e3b2b`: identity the same
(0 of 100 development replay records, hold-outs a count), team-ab unchanged, every measure line the same. The smoke
in that ticket failed on kit-arclight's exact comparison of a window entry (now with `event`); fixed, smoke passed.

Problems: the first `who` usage edit put backticks inside the usage template literal (a parse error lint caught).
