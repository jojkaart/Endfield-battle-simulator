# Round 35: the data's targeted dilations (2026-12-02)

Task: decide whether the physical statuses' layer-1 dilations, Last Rite's combo dilation and the ultimates' layer-1
self-dilations hold a clock; model what the logs support; round 35's freezes branch (no engine change kept).

## 1. No command lists BuffData's targeted dilations, and `gamedata curve` refuses a named curve with inline keys

- **What happened:** round 34's "105 targeted dilations" came from an unkept scratch scan, so I wrote one again
  (scratch/dilation-scan.ts: every enabled TimeDilationAction with effectTargets in BuffData and SkillData, its
  layer, duration, curve, targets, priority, slot). `efsim gamedata dilations` covers only compiled skills' SkillData
  and drops layer 1 without detail; `efsim gamedata curve buff_physical_do_crushed` printed "no length or an unknown
  curve (named interrupt_weakness)" for all five, though each file carries the curve's inline keys beside
  `useCurveKey`; I evaluated them in another scratch (dilationCurve with useCurveKey cleared) to get 2 / 6 / 11 / 14
  frames held.
- **Cause:** the dilation tools are built around what the compiler compiles (layer 0, SkillData); the question
  "which dilations does the data aim at an entity, and how much would each hold" has no view.
- **Suggestion:** `efsim gamedata dilations --targeted [--buffs] [<regex>]`: every enabled TimeDilationAction with
  effectTargets across BuffData and SkillData, one line each (file, layer, duration or finishByAction, curve, the
  frames it would hold, targetSource names, priority, slot, countAsControlled), counted by layer; and `gamedata
  curve` evaluating a named curve the compiler doesn't know from the action's inline keys, marked "(inline keys of
  the named curve X)".
- **Files:** packages/cli/src/commands/gamedata.ts (or its dilations module), packages/data/src/skillData.ts
  dilationCurve (an option to read the inline keys of an unknown named curve).
- **Why it helps:** the scan is the first step of any dilation lead; it was rewritten in two rounds running.

## 2. A logged status hit's count (stacks consumed) has no direct reader

- **What happened:** to group Crushes and Breaches by the stacks they consumed (0.1–0.65 s by count) I first tried
  `replay.landing(hit)`, which answers "a hit the placement doesn't place" for every status hit, then found the count
  only as the hit record's `landing.hitId` (`physical:4`) in `hitsOf` (8 s per uncached log; a first run over every
  log took ~10 min).
- **Cause:** status landings are paired by statuspairs.ts, not by the placement, and `BuffReplay.landing` covers the
  placement's hits only; nothing says so where `landing` is documented, nor that HitRecord.landing.hitId carries the
  count.
- **Suggestion:** `BuffReplay.landing`'s comment (and its "unknown" text) names the status pairing as the place a
  status hit's landing lives (`hitsOf(...).landing`, or a `statusLanding(hit)` on the replay); `zmdlogs hits --kind
  crush,breach,shatter` printing the landing's count in its line.
- **Files:** packages/logs/src/buffreplay.ts (the `landing` comment), packages/logs/src/statuspairs.ts, the hits view
  (packages/logs/src/views.ts or its module).
- **Why it helps:** a status lead (Breach's run, a Crush's count) starts from the count without a detour.

## 3. `tried.ts new` diffs the working tree against the index only

- **What happened:** my prototype was already in a WIP commit (committed before the long measure, as CLAUDE.md
  asks); to keep it in docs/tried/ I had to `git reset -q <base> -- <files>`, run `tried.ts new`, then `git checkout
  -- <files>`, and fix its `Base:` line by hand (it wrote HEAD, the commit that already contains the change).
- **Cause:** the tool assumes the dropped change is uncommitted, while the rules make committing it before a measure
  the normal case.
- **Suggestion:** `node scripts/tried.ts new <slug> --commits <base>..<ref> -- <path…>`: the diff of that range,
  `Base: <base>`; and when the working tree is clean, say so and name the option.
- **Files:** scripts/tried.ts, tests/tried.test.ts.
- **Why it helps:** dropping a measured change becomes one command and its Base line is right by construction.

## 4. A three-variant measure waited 27 minutes for the lock

- **What happened:** `measure --variant a --variant b` queued behind other agents' short jobs and a 15-minute probe
  held under the lock; the run itself took 14 minutes. The `--logs a,b,c` first look (outside the lock) gave the
  direction in 3 minutes and was enough to plan the docs while waiting.
- **Cause:** the side lane's "short" tickets include long holders (one held 14 min, expected 2).
- **Suggestion:** measure's queue line could suggest `--logs` with the three logs the change touches most (for a
  status rule: the logs with the most such status hits), printed when the estimated wait passes 10 minutes.
- **Files:** scripts/measure.ts.
- **Why it helps:** the first answer comes while the full run waits.

## What worked well

- scripts/probes/stagger/break-hold.ts as a template: the spanning-cast probe was a copy with the event set changed.
- `zmdlogs hits <fixture> --against <id>=<r>` named d572's loss (Mi Fu's combo Susceptibility kept past its end) in
  one call: the evidence that decided the enemy reading.
- measure's "hidden holds placed again" lines showed at once that the enemy hold replaced hidden holds in d4fb
  without the hits following.

## Outcome (round 33)

- 1 (No command lists BuffData's targeted dilations, and `gamedata curve` refuses a named curve with inline keys):
  done (b4cf396): `efsim gamedata dilations --targeted [--folder]` (every TimeDilationAction with its targets and
  curve), and `gamedata curve` reads an unknown named curve's inline keys (skillData.ts dilationCurve `inlineKeys`,
  marked; the compiler unchanged).
- 2 (A logged status hit's count (stacks consumed) has no direct reader): done (902bf42): `zmdlogs hits` prints
  `<kind> stacks n` per status hit; BuffReplay.landing's doc says status hits are paired by statuspairs.ts.
- 3 (`tried.ts new` diffs the working tree against the index only): done (757ee99): `tried.ts new <slug> --commits
  <base>..<ref> -- <paths>`; an empty diff over a clean tree names it.
- 4 (A three-variant measure waited 27 minutes for the lock): done (98e8b60): a short job may take a second short slot
  beside one short job past 3× its estimate (and 6 min); never beside two.
