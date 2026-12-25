## 2026-12-25: Round 130: the team pages' numbers by script

**Goal** (docs/friction/2026-12-25-round-126-lists-and-pages.md points 1, 2, 4, 7, 8): a changed rule, kit or build costs
machine time for docs/teams/, not a day of hand work, and a page that is out of date says so.

**What there is now.**
- `node scripts/team-pages.ts [<page>…]` plays the cases a page asks for and writes its numbers; `--check` plays nothing
  and says per page what has changed: lists, builds, player, kits, core, 60 s timelines. Premerge prints the check without
  failing on it: a round that changes the engine can't always play the pages. docs/design/rules.md "The team pages' numbers".
- `docs/teams/<page>.forms`: the page's cases, in the notation of `efsim rules --forms` (packages/cli/src/forms.ts,
  docs/design/rules.md "Many lists in one file").
- `neighbour-walk.ts --bare`, and tests/example-list-readers.test.ts: a test that reads an example's rule list has a line
  saying why any list will do. Its first count: 23 files.
- scripts/probes/planning/page-numbers.ts is gone.

**The marker** is an HTML comment right behind the number: `74,527<!--casual logs-->`. GitHub shows nothing of it, in a
table and inside bold too. Behind and not in front, because a line that begins with a comment begins an HTML block.
Weighed: a comment on both sides (twice the noise for nothing, the number's shape finds it); a template beside the page
(two texts, and an edit made on GitHub goes into the one that is overwritten); a side file that finds numbers by the words
around them (breaks when the words change); whole generated tables as in the README (these numbers stand in sentences and
in tables with hand-made columns). The simplest version, round 126's fill script with its templates and list of jobs,
keeps two copies of each page and says nothing when one is stale.

**The proof.** With the code of f60ee752 the script wrote 599 numbers into the five pages. 593 are round 126's to the
digit; the other six differ by one in the last place (three of them a ±), because round 126 rounded printed text a second
time (Kay's page: SP 14.35 as printed became 14.3, 14.4 now; −3.65% became −3.6%, −3.7% now). Rendered with cmark-gfm, GitHub's
own renderer, each page is the same HTML with and without its comments.
After that proof the contribution tables changed: the pages said "both starts", `rules --contribution` counts the full one
alone, and the script now plays both. One share moved by more than a point: casually, Liino's credited share beside Kay
21.3 to 20.2%. No SP number moved by more than 0.1.

**Out of the pages.** A number of an engine older than round 124 can't be made again, so what was measured against one
is out: the column "before the rule" of all five tables of the new lists against the old, which now compare both on
today's rules, and the sentences that gave a gain over it (Estella, Ink Melt and Kay "In short", beside Mimino and beside
Gilberta, Perlica's "lost least by the rule"). What is said above of the rule's cost stands in round 124's and 126's
entries.

**What the script doesn't write**, because it isn't a list played on a team, or was made for one question and stays as old
as it says: the gear sections and gear tables (`efsim gear`, gear-loop, the logs' roster), the sweep of 26 operators and "Everyone else
in the slot" (`efsim slot`'s forerunners), "In which order" to farm, "Why it is so far ahead" (64 seeds before round 128),
payoffs, chains and kit checks of November, the controlled lists of round 118, Mimino's potentials, and ranges and
round figures in sentences.

**The pages on round 129's rules** (its merge defd59c8, and 0327fa2d's new fast list for Liino in Ink Melt), the first
real use: the script printed 47 numbers whose words might no longer fit, and some fifteen sentences and three tables' row orders
were put right by hand. No team, slot or list changed places, but:
- *Ink Melt:* Liino's lead for a fast player +17.7 → +19.7% with her new list (80,344 → 81,809), Akekuri's +10.3 → +9.4%.
  Pressing Wulfgard's ultimate at once now costs a casual player 1.2% ± 0.4, before nothing measurable.
- *Beside Gilberta:* the fast list stays at 0.3 s (101,635) but loses 4% at 0.45 s (101,469 → 97,469; from full bars
  107,198 → 99,351), and three of its rules are worth less: the finish waiting for Rossi's combo (−1.6 → −0.2% ± 0.2), 150 SP
  for Akekuri's battle skill (−3.9 → −0.9%), and no Combustion at 250 SP (nothing at 0.1 to 0.6 s, 128 seeds from 31001).
- *Pogranichnik* is level with Mimino for a fast player (+0.2% ± 0.2), ahead only casually.
- *Perlica controlled* beside Typhoeus: −72.8 → −21.4%, her attack chain put right. The controlled lists of round 118 for
  her and Arcane are no better than the plain one any more.
- Estella's page and Kay's: nothing beyond a few tenths of a percent.
The paragraph on the known error of round 126 is out of all five pages: round 129 fixed it.

**Cost.** All five pages: 27 min in one thread, 15 min as two processes (Si-Mimino-Rossi-Akekuri 10.5, the other four 2.3 to 5.2).
The check: about 5 s.

**Kept rule runs (point 2): counted, not built.** Over the last ten merges that touched the core, the engine or a kit
(rounds 118 to 128) the core's Rust was the same in 5, comments aside; by team page model (14 scenarios), 60 of 140 replays would
have been spared, 43%; over the last 18 merges 116 of 252, 46%. Under the half the point asks for, and nothing in a
round that changes the core, the usual one.

**The code review** found five real errors, all fixed. The first would have cost the most: 128 lines of the .forms files
named a rule by its number alone, so with another list in the example all 22 ablations of two pages still parsed and
`-8` dropped Akekuri's combo under the name `no-akekuri-battle`. Such a line names the rule's presses now
(`-8 Akekuri.b`) and is refused when they differ, and so is a case that plays what its base plays. Then: a page could get the hash of a core
changed while it was played; words edited during a fill were overwritten; `-3.0%` with a keyboard's minus became
`-−3.0%`; a scenario without its start from zero was compared over other starts. A fill also prints the numbers whose
words may no longer fit (another sign, across two standard errors, by more than a point or 1% of a DPS).

**Would a test notice?** Of 20 faults put into the two files, five passed at first (own and credited swapped, the full
start alone, the shares' seeds, a changed start from zero, what the lists compile to). Each has its test now, and so have the review's findings, but for three about what the hashes are made of: the core's
files read once before the first fight and without tries.rs, and the model's names among the kits.

**Dead ends.** Keeping old means in the .forms file so that a gain over an older engine's number could still move with
the new list: machinery for numbers that only grow older. The page's head first called the code uncommitted when only
another page or a doc had changed; it looks at packages/, examples/ and the script now.
