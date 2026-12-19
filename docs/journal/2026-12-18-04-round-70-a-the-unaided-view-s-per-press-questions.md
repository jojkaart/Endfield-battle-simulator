## 2026-12-18: Round 70 A: the unaided view's per-press questions

Goal: friction round 70, agent A (base f8b1f3b; a restart of the first try, lost with a container
change). Round 69's agents each wrote a scratch script per question over the unaided run; make them
views of `zmdlogs unaided`, reading measure's kept runs where they can.

Done:
- `--locks [--top n]`, `--chain-pairs [--through-skill] [--list]`, `--against <ref>`
  (packages/logs/src/unaidedlocks.ts; the round-69-cast-locks report point 2). On the same runs
  `--locks` gives lock-roots.ts's counts (2002 holds, 1108 s; 778 roots, 326 s at f8b1f3b);
  scripts/probes/timing/lock-roots.ts is a thin caller now (its `--jsonl` input, and its round-69
  numbers are cited in CLAUDE.md, open-problems and timing.ts).
- UnaidedPress `placedBy`, `sharedKey`, `split` (LoggedCast.chosen and notJoined; the report's point
  3): at d4e436ed7 200 of the 778 lock roots (81 s of 326 s) are on such a press, Zhuang Fangyi's
  attack3 → attack4 (39 roots, 28 s) and Arcane's split attack4 (9, 25 s) among them, now a kind of
  their own. A shared key's `window` choice is most of them (129 roots, 44 s): not all of those are
  the placement's error, so the lines say "perhaps".
- `--stack <owner:stack>` / `--kit-buff <owner:id>` [--diff] and `--trigger <owner:trigger>`
  (packages/logs/src/unaidedstate.ts; the round-69-fire-chains report points 1 and 2). The check's
  side is BuffReplay.stateAt the frame before the logged press (one replay for both questions);
  the simulation's comes through a new unaidedRun `atPress` callback, which replaces round 69's
  `stacks` / UnaidedRun.stackAt: a new state question needs no record field in unaided.ts.
  012a's Melting Flame gives the round-69 probe's 13 DIFF rows. Trigger firings pair within 1 s,
  then on the same event within 5 s (a lock-held press drifts: 40d9's absorb was 1.4 s late); an
  unpaired one is classed by the other side's refusal near it, `by` refusals left out (another
  operator's event the trigger never takes). scripts/probes/kits/unaided-stack.ts is a thin caller,
  kept for its `--consumer` and `--element`.
- UnaidedRun.teammateSkills and the "logged teammate casts by skill" line (the round-69-census
  report point 3).
- FORCED first in `zmdlogs decisions`' usage, and question rows in docs/design/data.md (the
  round-69-fire-chains report point 5, and one per new option, so `zmdlogs which` finds them).

Checks: `npm run measure -- --base f8b1f3b --unaided`: no log's verdicts moved; the unaided mean
−22.3% → −22.3% (mean |·| 24.3%), every fight and operator the same (`--against`). CLAUDE.md's
unaided paragraph: docs/for-the-lead/round-70-a.md.

Problems: the main checkout's bash guard parses a view's options with main's code, so a foreground
`zmdlogs unaided --all --kept-from <ref> --locks` (no lock needed) was refused as locking until the
merge; run in the background meanwhile. resourcesview.ts already exported a `placementWords`: the
barrel's `export *` silently dropped mine (a TypeError at run time, no type error); renamed
pressPlacementWords.
