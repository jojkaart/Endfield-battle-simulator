# Round 130: the team pages' numbers by script (2026-12-25)

Task: write the numbers of docs/teams/ by script (`node scripts/team-pages.ts`), have a stale page say so,
and fill the five pages on round 129's rules. Branch: worktree-agent-a49317e13ff7a0687, base f60ee752,
tested at 59ec4305, merged. Points 1 to 3 are gaps of the script itself, met in its first real use.

## 1. A filled page counts as today's while its words still describe the list before

- **What happened:** 0327fa2d replaced Liino's fast list on Ink Melt (rules 4, 5 and 11 of the old one changed or
  gone). The fill wrote her new numbers and a new head, and from then on `--check` would have said "its numbers
  are today's", while the paragraph on that list still described the old rules. The fill named 10 numbers and not
  one word about a new list. I rewrote the paragraph only because the lead's message said the rules had changed.
- **Cause:** a list stands twice, as JSON and as prose, and the head's five hashes say "other lists" for all of a
  page's lists together. Once the page is filled even that is gone.
- **Suggestion:** a fill prints, for each `file:` case, whether the list differs from the one at the head's old
  commit, with the changed rules: "liino-fast is another list since 807e94c0: read what the page says of it". The
  commit stands in the page's first line. Tried by hand: `git diff --stat 807e94c0 --
  examples/variants/ink-melt-liino-precise.rules.json` names it (3 lines in, 4 out). Where the old head says
  "with uncommitted changes" it says that it can't tell.
- **Files:** scripts/team-pages.ts, tests/team-pages.test.ts, docs/design/rules.md
- **Why it helps:** a wrong instruction to a player is worse than a stale number, and whoever fills a page isn't
  always who searched the list.

## 2. Row order, bold and unmarked numbers are still found by reading the whole page

- **What happened:** the fills named 47 numbers. I read the Si page's 640 lines against its 35, and what I put
  right was partly not among them: rows out of order, "deals 88,000 to 89,000 up to 0.3 s" (now about 90,000),
  "costs about 4%" (now 4.6 and 2.7%), and "it ends her ultimate early (0.8% ± 0.3)", an old unmarked copy of a
  number whose marked one, 30 lines below, had long said −0.4% and now says +0.2%.
- **Cause:** `moved()` judges one number against its own old value. Order and bold are relations between numbers,
  and a round figure or a copy in a sentence has no marker.
- **Suggestion:** (a) the fill also names neighbouring rows whose order by their last marked number has turned. I
  tried this on the round's own fill with a scratch script of 25 lines: 4 pairs over four pages, three of them rows
  I then moved, the fourth a table that isn't sorted. (b) The same for a bold number that was the largest marked one
  of its row or column and no longer is (not tried). (c) Under each number it names, the unmarked numbers in the
  same paragraph.
- **Files:** scripts/team-pages.ts, tests/team-pages.test.ts
- **Weight:** 2
- **Why it helps:** most of the hand work left in a fill is this reading. Risk: more lines to look at; (c) is the
  one to drop if it prints too much.

## 3. A rule change leaves conditions behind that do nothing, and nobody is told to look

- **What happened:** Gilberta's fast list has two conditions that round 129 made worthless: "no Combustion" at 250 SP
  and the finish waiting for Rossi's combo. The fill showed the second, whose ablation is on the page. The first has
  no ablation; I checked it by hand only because a sentence said it was worth 5.7% at 0.1 s. The same list's 4% loss
  at 0.45 s was one line among 35.
- **Cause:** the tool for it exists and I didn't know it. `efsim rules <scenario> <rules> --guided --rounds 0` plays
  the ladder alone ("--rounds 0: only the ladder" in its help). `rules --ladder` without `--guided` is refused with
  "--ladder goes with --guided", which doesn't mention `--rounds 0`. I ran it while writing this: 60 s, and it
  drops exactly those two conditions, complexity 64 → 60, 101,818 → 101,634 DPS, "To play: rung 2".
- **Suggestion:** (a) docs/design/rules.md "The team pages' numbers" gets the order after a changed rule or kit: the
  ladder over the pages' lists, then a new search where a list lost more than about 1% at any reaction, then the
  fill, then the words. (b) The fill gathers the lists (not the ablations) that lost over 1% under a heading of
  their own, "search again?". (c) The refusal of `--ladder` names `--guided --rounds 0`.
- **Files:** docs/design/rules.md, scripts/team-pages.ts, packages/cli/src/commands/rules.ts
- **Why it helps:** Ink Melt's list was searched again after the fill had begun, Gilberta's after the round; in this
  order both come first and the pages are filled once.

## 4. The roadmap repeats the pages' numbers

- **What happened:** docs/roadmap.md quotes seven of the pages' DPS and gains. After the fill I found and changed
  them by a grep for the old values, which finds only the ones I thought of.
- **Cause:** the roadmap says where a team stands by its numbers; no marker, no check.
- **Suggestion:** the roadmap names the page and what is next, without DPS. The page's "In short" has the numbers.
  Markers there too would work, but a roadmap line is not worth a case.
- **Files:** docs/roadmap.md
- **Why it helps:** one place less to go stale, and the roadmap stays one screen.

## 5. The proof that a page looks the same is a tool only I had

- **What happened:** the brief asked that the rendered page look exactly as before. I proved it with GitHub's own
  renderer (cmarkgfm) in a virtual environment outside the repository. After my context was summarized I started it
  with the system's Python, took "No module named cmarkgfm" for a deleted package, told the lead so and installed it
  again. It had been there all along.
- **Cause:** the lead rightly wanted no dependency for it, and the way to do it is written nowhere.
- **Suggestion:** one sentence in docs/design/rules.md "The team pages' numbers": a new kind of marker or a page's new
  layout is checked by rendering it with and without its comments (`python3 -m venv <dir>`, `<dir>/bin/pip install
  cmarkgfm`, then `cmarkgfm.github_flavored_markdown_to_html` on both texts from `<dir>/bin/python3`). A plain
  fill doesn't need it: the script writes only inside markers.
- **Files:** docs/design/rules.md
- **Why it helps:** small; it saves the next one finding the way, and says when not to bother.

## What worked well

- The plan and the code each read by someone else. The review found what my 20 faults and the proof could not: a
  `.forms` line that named a rule by its number alone would have dropped another rule once the list changed.
- Proving the script against round 126's pages before anything else moved: 593 of 599 to the digit, six explained.
- `efsim rules --forms` paid at once: each doubt about a sentence was a three-line file and seconds of play.
- The lead's order for the end: the four settled pages first, Ink Melt when its list was there. And their list of
  what had moved, to hold my reading against.
- `premerge --preflight` and the reuse of passed test files: one premerge, passed, 16.5 min.

## Outcome (round 133)

- 1 (A filled page counts as today's while its words still describe the list before): carried (2026-12-26-backlog-after-round-133.md point 6)
- 2 (Row order, bold and unmarked numbers are still found by reading the whole page): the turned rows carried (2026-12-26-backlog-after-round-133.md point 6); bold and unmarked numbers dropped: more lines to read than they save
- 3 (A rule change leaves conditions behind that do nothing, and nobody is told to look): the lists to search again carried (2026-12-26-backlog-after-round-133.md point 6), the order after a rule change point 13
- 4 (The roadmap repeats the pages' numbers): done by this round: docs/roadmap.md names the pages and no DPS
- 5 (The proof that a page looks the same is a tool only I had): carried (2026-12-26-backlog-after-round-133.md point 13)
