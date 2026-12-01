## 2026-12-01: Improvement round 27: a log refresh as a checked sequence, ranked runs, replay targets

**Goal:** friction round 27 over four reports (round 26's own, the shielded slugs, the 1.7 log refresh, Typhoeus's
ranking) and round 26's backlog, every file free, on main at e1ffdf5; no network; no number may move.

**Done** (summary and per-point outcomes: docs/friction-done/2026-12-01-round-27.md):
- The log refresh as a sequence (docs/accuracy-plan.md "Choosing logs"): `zmdlogs candidates` (the profile lists
  joined by battle, version, length, `--with`, the per-account limit, a budget against the exports screened, no
  account named, a known log dropped unprinted), `zmdlogs screen --export` (the export stage; the virtual
  Endministrator read as the importer reads it), one user agent, `zmdlogs import` from the cached detail and export
  into fixtures/pending/ with the new log's offsets screen, `holdout-split.ts draw --seed` (CPython's random.sample,
  pinned vectors; two counts printed), a fixture's `openOffsets` in place of code entries (the 1.7 refresh's ten and
  04d4's moved), snapshots:update running the tests over every development log when one is new.
- Views: `groups --runs` (an operator's non-plain hits as runs, by damage), `replay --targets` (each landing's
  target, the passes, entries no landing took), `hits --cache-dir` with scratch/hits-cache/latest and `hitsOf`, a
  records view's `--kind` refused when it isn't a hit kind; measure's "offset undone" lines (development logs only).
- Messages and checks: the kit loader's factor message names frames written off the data's path; measure loads the
  working tree's kit edits at queue time; identity.ts prints per-item progress.
- A move: purgedByLog's `spare` rule (targets.ts carriedPastKill) in place of carriedPastKills' before/after diff.
- Paperwork tools: friction.ts's "(carried whole: …)" From form, `carry --from-add` and `--close-part` (this round's
  backlog used --from-add).

**Decisions:** the profile list's and the export's field names are the docs' and guesses, read in order and counted
when absent; checking them needs the network, so it is the new backlog's point 9. The draw follows Python's sample
over the sorted ids, so earlier rounds' seeds reproduce if they sampled the sorted list. Typhoeus point 3 was already
so (decisions' `--kind` refused unknown words since round 25); the round extended the check to the hit views.
measure's offset lines leave hold-outs out entirely (a kind split of a hold-out's change).

**Checks:** identity against e1ffdf5, snapshots:update and premerge: in the round's summary.

**Dead ends:** none worth a docs/tried/ entry.
