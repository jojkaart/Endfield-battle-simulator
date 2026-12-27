## 2026-12-27: Round 152: the tools say why, and a friction backlog that is empty

**Goal:** the open points of the reports of rounds 147 A, 149 and 150, one of a hand-back, and the paperwork of the reports since
round 140. No number changes: no kit, engine rule, rule list or search.

**Done:**

- **Lists out of a comparison of searches**: `guided-ab.ts --found` plays each different final list against today's and
  its `-stronger` on fresh seeds and writes the better ones. `--before` compares a stage at a search's end with the same
  search without it, one side searched in place of two.
- **`efsim gamedata who DisableNormalSkill`**: what gives a tag of one of the game's queries, by operator, with the frames,
  to whom and behind which checks. Every line of `who` now says those checks, and an action that is switched off.
- **`lean.ts random --made-up` names the known difference** a new seed comes of, and the key its entry needs. The seed stays
  a failure until someone enters it. `lean.ts break --tests` takes the slow suite's files.
- **`tried.ts new` keeps new and staged files too**: it left them out without a word.
- **`friction.ts size` counted 14 closed points as open**, those whose "Closed by" is in bold.

**Decisions:**

- `playheadOf` keeps its name and gets a comment that names `skillFrameAt`. A new name would have had every pending log
  replayed, for a function with one reader outside its file.
- Of the four points about the old engine's replay two are parked. The other two are sentences in docs/kit-process.md:
  which command shows what a changed kit mark moves in the placement, and what to check before a log argues for an
  exception.

[The summary](../friction-done/2026-12-27-round-152.md), [the new backlog](../friction-done/2026-12-27-backlog-after-round-152.md):
nothing open.
