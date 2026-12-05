# Round 49: the held-back fixes (2026-12-05)

Task: apply the round-49 statuses agent's two held-back diffs (a finisher as control evidence, castassembly.ts;
Rossi's perfect path after the ring, logcasts.ts skipNeeds), measure each at the current code, keep or drop it; base
6b22adc. Both kept. A short task; the friction was in the steps around one measure.

## 1. A variant measure can't feed snapshots:update, so a kept variant costs a second full run

- **What happened:** I measured both diffs in one run (`measure --variant-patch a --variant-patch b`, ~33 min of work
  after a 17 min queue). Both held, I committed them, and `npm run snapshots:update -- --from-measure <that dir>`
  refused: "has no measured-code.json: only a complete measure writes it (every log, no --assume, --variant,
  --patch …)". The committed tree is exactly the plain tree plus both patches, which the run had not measured
  together, so the refusal is right for this run; but the common case of one `--variant-patch` that is then
  committed as is (the tree equals the variant's code) pays for every log again in snapshots:update.
- **Cause:** measured-code.json is written only for the plain tree; a variant's own tree (its worktree under the
  patch) has a code hash too, but nothing records it.
- **Suggestion:** write a measured-code.json per variant (its tree's code hash and its pending and hold-out files
  under `variant-<n>/`), and let `snapshots:update --from-measure <dir> --variant <n>` take them when the working
  tree's code hash equals that variant's. With two patches, a third variant of both together (`--variant-patch a
  --variant-patch b --variant-patch-both`, or a repeatable `--variant-patches a,b`) gives the combination a commit of
  both needs.
- **Files:** scripts/measure.ts (variant output), scripts/snapshots-update.ts (or its --from-measure reader),
  scripts/measure-format.ts.
- **Why it helps:** a measured and kept change is the usual ending of a held-back or a single-rule round; this saves
  one full replay of every log (and its lock slot) per such round.

## 2. Adopting a held-back diff touches five places by hand

- **What happened:** adopting the two diffs meant: delete each diff (docs/tried/README.md "Adopted later"), drop its
  README entry, and find its other mentions by grep: two probe headers (scripts/probes/statuses/vulnerable-reads.ts,
  scripts/probes/arcane/finisher-control.ts), roadmap-details.md and two open-problems paragraphs. Journal entries
  name them too (history, left as they are). `node scripts/tried.ts refresh` made the refresh itself a one-liner.
- **Cause:** `tried.ts` has `new`, `refresh`, `run`, `--touching`, but no command for the diff's end of life.
- **Suggestion:** `node scripts/tried.ts adopt <diff> [--commit <ref>]`: `git rm` the diff, remove its README entry,
  and print every other tracked mention outside docs/journal/ (path:line) for the agent to rewrite; refuse when the
  diff's hunks are not in the tree (`git apply --reverse --check`), which also checks it was really applied.
- **Files:** scripts/tried.ts, docs/tried/README.md ("Adopted later").
- **Why it helps:** the adopted diff's README entry and mentions don't linger (tests/tried.test.ts checks each diff has
  an entry, not that an entry's diff is still unadopted), and the reverse-apply check catches a partial adoption.

## 3. tests/logcasts-landings.test.ts runs 185 s and its d572 test times out under load

- **What happened:** the named related tests (eight files) failed once on logcasts-landings' "a logged landing a jump
  would skip" (d572): 60 s timeout at load 7; alone it passes in 45 s. The round-49 statuses agent hit the same test
  the same way (its held-back diff's header: "timed out once at 80 s under load"). The file took 184.5 s in all.
- **Cause:** several full log replays (5082, 9c6e, 3f78, 489c, d572, 9a80) in one file; CLAUDE.md asks for a split
  above ~40 s and tests/slow/ for a single test of tens of seconds.
- **Suggestion:** move the d572 replay test (and any other test above ~30 s in that file) to tests/slow/, or split the
  file by its describes (then `npm run prune-unused -- <files>`).
- **Files:** tests/logcasts-landings.test.ts, tests/slow/.
- **Why it helps:** a placement change's related run stops failing by timeout, which costs a rerun and a judgement
  each time.

## What worked well

- `node scripts/tried.ts refresh` refreshed both diffs on HEAD silently and exactly.
- `node scripts/verify-at.ts HEAD --test <file> -t <name>` confirmed in one call each that both new tests fail before
  the change.
- `node scripts/cli-ab.ts HEAD --placement --summary` answered "what does this placement rule move" in a minute: 3
  casts, one operator, one rule, each a case of it.
- measure's per-variant sections ("the variant's own effect") made two fixes in one run easy to judge apart.
