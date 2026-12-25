## 2026-12-25: Round 130: the team pages' numbers by script

**Plan** (before the code; docs/friction/2026-12-25-round-126-lists-and-pages.md points 1, 4, 7, 8). After a changed
rule, kit or build, whoever keeps docs/teams/ runs one command and commits; until then a check names each page that is
out of date and why.

**A number and its marker.** `74,527<!--main casual-->`: an HTML comment right after the number says what it is, and the
script rewrites the number in front of it, in the form it has (`+17.4% ± 0.3` keeps its ±, `+17.4%` stays without).
GitHub shows nothing of it, in a table and inside bold too. The tokens:

| marker | number |
|---|---|
| `<case> <player> [full\|zero]` | DPS over 300 s, both starts' mean or one start's; a player is casual, logs, tight or a reaction (`0.45`) |
| `<case>/<other> <player>` | the gain over another case, on the first one's seeds |
| `<case> complexity`, `<case> rules` | the list's |
| `<case> <player> <operator> own\|credited`, `<case> <player> SP` | its row of `rules --contribution`, the team's SP a second |
| `<scenario> 60s` | an example's total, from tests/snapshots/examples.json: the check compares it by value (point 8) |

Weighed: a comment on both sides (twice the noise for nothing: the number's shape finds it); a template beside the page
(two texts, and an edit made on GitHub goes into the one that is overwritten); a side file that finds numbers by their
words (breaks when the words change); whole generated tables as in the README (the pages' numbers stand in sentences and
in tables with hand-made columns).

**Parts.**
- `packages/cli/src/forms.ts` (new): reads round 126's one-line-a-rule notation, a case a heading: a list's file
  (`<ref>:<path>` for an old one) or a copy of another case, then replaced, dropped, added and moved rules; also the
  case's scenario, `controlled:` and `build:` (rules.ts's own variants) and the group's seeds.
- `docs/teams/<page>.forms` (new, five): the page's cases. No list of what to play: that is what the markers ask for.
- `efsim rules <scenario> --forms <file>[:<case>,…]`: the same file's cases as rows of the table `rules` has; with one
  case, `--out` writes it as a rules file. Described in docs/design/rules.md.
- `scripts/team-pages.ts [--check] [<team>…]` (new): plays a page's cases (SearchRuns, as `rules` does) and writes its
  numbers. The page's first line, a comment too, says commit, seeds and five short hashes: lists, builds, kits (the
  compiled models and rules), player, core (the Rust without comments, and contribution.ts). `--check` makes the
  hashes again, plays nothing, names the causes and ends 1; premerge prints its lines without failing, since a round
  that changes the engine can't always play the pages. A page at a time, so a stopped run loses one page and two
  processes share the work by naming teams.
- `scripts/probes/planning/page-numbers.ts` goes; what it compared, `--check` and the page's diff show.
- `tests/example-list-readers.test.ts` (point 7): scans tests/ (`// scans:`) for readers of an example's list and holds
  each to a line saying why. guided-ab.ts's `bare` start is exported and neighbour-walk.ts takes `--bare` (4c, 3 lines).

**The past.** An old list on today's rules is played again from its commit. A number of an older engine can't be: it
stays plain text, and where a gain is measured against it the .forms file keeps its mean and standard error (`kept:`), so
the gain still moves with the new list. Its ± is then the unpaired one, at most 0.03 points off round 126's.

**The simplest version considered**: round 126's fill.ts with its templates and a hand-made list of jobs, moved to
scripts/. It gives the numbers but keeps two copies of each page, a job list to keep in step with the tokens, and says
nothing when a page is stale.

**Proof.** The five pages at f2feac88, filled anew, against scratch/r126-end/final to the digit; every number without a
marker listed with why (gear tables of November, searches' counts, the older engine's); the pages' HTML by a CommonMark
renderer with tables, before and after, the same once comments are out; a rule of the script broken, a test fails
(scripts/faults.ts). Estimated cost: some 170,000 fights, 30 to 40 min of one thread.

**Kept rule runs (point 2): counted, not proposed.** Over the last ten merges that touched the core, the engine or a kit
(rounds 118 to 128) the core's Rust was the same in 5, comments aside; by team page model (14 scenarios), 60 of 140 would
have been spared, 43%; over the last 18 merges, 116 of 252, 46%. That is under the half the point asks for, and in a
round that changes the core, the usual one, nothing is spared. Filling is one command either way.

**Asked of the lead.** The pages say their contribution tables are of "both starts", but `rules --contribution` counts
the full start alone. The proof needs the full start; after it I would play both, so that the words become true.
