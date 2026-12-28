# Friction: round 160, a fill plays again what --check calls current (2026-12-28)

Task: the open points of three friction reports; one of them made the slot 1 sentences of five team pages into cases. Branch
worktree-agent-a6c6881eb6dddf520, merged at 695c50cc. One point.

## 1. A new case on a page plays the whole page again once any file of the CLI has changed

- **What happened:** I added 31 plays to five pages: 85 s of fights. The fill took 53 minutes beside two other jobs: it played 495 others
  too, 2,810 s, whose numbers `team-pages --check` had called today's before my edit. My change was an option of `efsim rules` and a
  function that reorders a team; no list, build, kit, player or core was another. While it ran, the pages, examples/ and
  the roster trial had to wait, or go into a copy.
- **Cause:** two standards in one script. `--check` goes by what a number is made of (scripts/team-pages.ts `hashes`: lists, builds,
  players, compiled kits and rules, the core), and leaves a page alone after an edit of the CLI. `keep` takes an earlier
  play only under the answer cache's key of all code under packages/ (`earlierFills`, `treeCodeKey`). That was
  decided in round 140 so that nothing judges whether a change matters; `--check` judges it all the same.
- **Suggestion:** one standard: `keep`'s key from the same parts as `hashes`, for its one case: the compiled fights, the compiled rules,
  `coreHash()`, the seeds, `contribution`, and the script's own text as now. What neither looks at today is the TypeScript that
  drives the core and adds up its answer (packages/cli/src/ruleruns.ts `CorePlayer`, packages/lean/src): put those files into `coreHash`, which
  makes `--check` stricter too, and so more pages behind after an edit there. Not tried.
- **Weight:** 2
- **Files:** scripts/team-pages.ts (keep, hashes, coreHash, earlierFills), tests/team-pages.test.ts, docs/design/rules.md
- **Why it helps:** up to 47 minutes for any round that adds a case or a list to several pages after touching a CLI file; a round that finds
  lists with its own new option is the usual one. The risk is an old number kept: a test per part of the key, as for `--check`.

## What worked well

- `with-lock --at HEAD` and `at-commit.ts`: the searches, the fill and a trial of the roster command ran side by side while I edited.
- `scripts/edit.ts` blocks for every batch, tests and docs along.
- Round 158 had kept its folders: measuring `--settle` needed 37 minutes, not the 269 of its twelve runs.
