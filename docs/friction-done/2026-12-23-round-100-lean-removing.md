# Round 100: the lean core's removing round (2026-12-23)

Task: remove from the lean core what has no use, find where its speed went and
get it back, without a number changing; branch
worktree-agent-a1cc26d2a173fd08d. The most costly points come first.

## 1. No command says "the same fights as that commit"

- **What happened:** each of about a dozen steps had to change nothing.
  `match` and `builds` compare with the engine, within 1e-9 and not on every
  number a report has. I wrote the comparison with the base commit's core
  myself (its compiler and core loaded beside this tree's, 306 fights of
  example teams, builds and random lists, each group's statistics, presses and
  landings exactly), and a script around it that ran lint, sizes, that
  comparison, `match` and nine test files as one job.
- **Cause:** `lean.ts speed --against` loads another commit's core already,
  but only to time it. The engine has `identity.ts` for this; the core has
  nothing.
- **Suggestion:** `node scripts/lean.ts same --against <ref> [--seeds n]`,
  from what `speed --against` and `probes/speed/lean-cost.ts` load. 306 fights
  took 18 s here, 90 s on a busy machine. It could say which fights differ and
  by what field, so that a meant change names its reach.
- **Files:** scripts/lean.ts, scripts/probes/speed/lean-cost.ts
- **Weight:** 2
- **Why it helps:** each stage ends with such a round (principle 15), and each
  speed step of the later stages needs the same proof.

## 2. Two tools time the core, and neither gave the table asked for

- **What happened:** `lean.ts speed --against <ref>` gives one ratio, a
  landing; a removing round is asked for a run and a landing against two
  commits, with intervals. My probe printed each core against the one before
  it only, so the first locked run couldn't answer, and a landing's ratio
  misled everybody for a while: round 97's rules gave 8% fewer landings, and
  what costs a frame then looks dearer a landing.
- **Suggestion:** `speed --against <ref> …` takes several refs and prints what
  lean-cost.ts now does (against all before it, a run and a landing, and the
  presses alone); the probe goes.
- **Files:** scripts/lean.ts, scripts/probes/speed/lean-cost.ts,
  docs/design/lean-core.md ("Speed")
- **Weight:** 1

## 3. A known difference looks like a new one

- **What happened:** `random --made-up --applying` exits 1 at seed 72, a meant
  difference with its seed in lean-core.md, so my slow job said "fail" though
  nothing was wrong; and the first three differing seeds end a run, so known
  ones hide what comes after. Three seeds of `--paths` had been carried as
  "not looked into" from the round before. Tracing them took under half an
  hour, and one was an error of the core.
- **Suggestion:** the meant differences' seeds as a list beside the maker of
  the fights, each with the words of its entry: a run names them as known,
  goes on, and exits 1 for others alone. What draws the fights changes the
  seeds, so the list is checked by the slow suite: a known seed that is equal
  is an error too.
- **Files:** scripts/lean-made-up.ts, scripts/lean.ts,
  tests/slow/lean-random-lists.test.ts
- **Weight:** 2

## 4. Whether a rule's own test holds a line has to be read from `break`'s names

- **What happened:** of nine moments of the new kept value, two were held by
  example teams alone (a status's and a Stagger's end), which I saw only by
  reading the file names; they have a rule's test now. The nine took 17
  minutes.
- **Cause and suggestion:** round 96 agent D's point 1, met again:
  held by a rule's test, by a comparison only, or by nothing.
- **Files:** scripts/lean-break.ts
- **Weight:** 1

## 5. The random fights didn't find what a reviewer's small grid found

- **What happened:** my fix of a gate was right for the seed that had shown
  the error and wrong beside it: a way on that begins inside the skipped
  frames. 10,509 random fights and every test passed. The reviewer varied the
  fix's own numbers (where the way begins, where the stop does) over 180 small
  fights and had it in 12. The random maker gives a combo such a way now, and
  8500 fights still miss it: three frames have to coincide.
- **Cause:** a random maker draws each number alone; a timing rule breaks
  where two are equal or next to each other. And `press` in the rules' tests
  takes one kit and one number at a time.
- **Suggestion:** a rule's test on frames is written over a small grid as a
  matter of course ("To add a feature", step 4): each number of the rule
  before, at, inside and after the others. A helper that plays a kit over such
  a grid on both engines and names the first cell that parts:
  `grid({ from: [4, 10, 15, 17], stop: [3, 4, 5] }, (cell) => kit)`.
- **Files:** tests/helpers/lean-rules.ts, docs/design/lean-core.md
- **Weight:** 2
- **Why it helps:** the engine's own rule player had an error at the same
  place, found by the same grid.

## 6. A heading of a design doc can't go, because the journal links it

- **What happened:** "Stage 2's map" had served its purpose, but five journal
  entries link its heading, so removing it meant editing five entries of the
  past.
- **Suggestion:** the friction README and CLAUDE.md's journal lines say: an
  entry links a doc, never its heading, where the heading is a plan's (a map,
  a next step). Or check-links passes a heading missing under docs/journal/
  as a note.
- **Files:** scripts/check-links.ts, CLAUDE.md
- **Weight:** 1

## Outcome (round 110)

- 1 (No command says "the same fights as that commit"): in the backlog (2026-12-24-backlog-after-round-110.md point 5, share 1)
- 2 (Two tools time the core, and neither gave the table asked for): in the backlog (2026-12-24-backlog-after-round-110.md point 5, share 1)
- 3 (A known difference looks like a new one): in the backlog (2026-12-24-backlog-after-round-110.md point 4, share 1)
- 4 (Whether a rule's own test holds a line has to be read from `break`'s names): in the backlog (2026-12-24-backlog-after-round-110.md point 3, share 1)
- 5 (The random fights didn't find what a reviewer's small grid found): in the backlog (2026-12-24-backlog-after-round-110.md point 7, share 1)
- 6 (A heading of a design doc can't go, because the journal links it): in the backlog (2026-12-24-backlog-after-round-110.md point 16, share 2)
