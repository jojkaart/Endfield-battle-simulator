## 2026-12-26: CLAUDE.md shortened: the diagnosis views on their own page

The owner said yes to shortening CLAUDE.md: 145 KB, read by every agent and again after each summary. Its paragraph
of views (26 KB) is now [docs/design/diagnosis-views.md](../design/diagnosis-views.md), word for word (checked by the
script that moved it), a point per view. No rule was dropped or reworded; what the paragraph said about builds, pauses
and `verify-at` stays where it was. CLAUDE.md is at 120 KB.

- **Can they still be found?** 22 questions of past rounds, asked of `efsim zmdlogs which` (first five answers): 18
  before, 19 now that it reads the page too. Two of the other three get a probe written for that very question; the last
  is found in the page's own words, not in mine.
- tests/doc-links.test.ts holds CLAUDE.md under 125 KB, so that a round adding a paragraph sees it.
- Next in size: "Snapshots …" (39 KB, of which this was a part) and "Tests" (22 KB). Not touched: the owner was asked
  about the views only.
