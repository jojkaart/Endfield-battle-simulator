## 2026-12-25: Round 125, the plan: efsim slot, who fits this slot of the team

**For whom.** The owner asks "who would be better here?" about a team; by hand each answer took most of a day. `efsim
slot <scenario> <rules> --slot Wulfgard [--with Liino,Akekuri] [--player casual|tight] [--out <dir>]` prints, per
player (both by default), who, DPS, against the incumbent ± its error, the places it could hold, complexity, the list's file.

**Parts.** Nothing is replaced; `guidedSearch`, `SearchRuns`, `compareGuided` and `teamCases` are used as they are.
- packages/cli/src/commands/slot.ts: options, usage, refusals.
- packages/cli/src/slot.ts: `inSlot` (the team), `carried` (the list), the run, the table.
- examples/roster.json: the owner's 30 operators, `{"Akekuri": {"whose": "owner", "build": {…}}, …}`, the build as in
  schemas/build.schema.json. `whose` is `owner`, `example` (a committed team's build) or `default` (`note` says of what: the
  `-p5.json` file, a 6★ at P0; five whose files have no T4 gear take a loadout from the development logs). The table marks a
  default. The incumbent's and the teammates' builds are the scenario's.

**The team.** The build put in place; start energy, control, combo priority and an enemy action's target go from the
incumbent to the newcomer. With nobody there they go, and control passes to the first who is left.

**The list** (`carried(list, from, to, battle)`). The incumbent's cues and presses become the newcomer's; what only the
incumbent has (a state, a stack, what a button shows) reads as never there and the condition is simplified. Added if
missing: the newcomer's ultimate when ready, and every combo of the team when lit. The battle skill four ways: as the
incumbent's, never, at 200 SP, once in 20 s. The best on 16 seeds and both starts is searched.

**The run**, the same for everyone, the incumbent and nobody too:
1. A guided search from the best start.
2. A second one from the best of the *others'* found lists, carried over.
3. Of the two lists the better one on seeds neither searched on (`compareGuided`, from 3001).
4. All of them on 64 seeds from 9001, which chose nothing, both starts, paired against the incumbent.

**The error** is the seeds' and the search's. Two searches for one operator end apart; the root mean square of that over
all rows is one search's error. Rows closer than twice the sum can't be told apart, and each says its places ("1–3").

**Measured with a prototype** (scratch, code of 635e9ae3, 64 seeds, DPS). It took step 2's start from two searches a row,
not one, so the command may do a little worse. "By hand" is the team page's, on other seeds and earlier code.

| Ink Melt, tight | step 1 | step 2 | by hand | Si team, casual | step 1 | step 2 | by hand |
|---|---|---|---|---|---|---|---|
| Liino | 71,349 | 76,979 | 73,436 | Gilberta | 77,537 | 77,489 | 76,322 |
| Perlica | 69,736 | 71,983 | 63,235 | Pogranichnik | 68,543 | 70,323 | 72,142 |
| Akekuri | 64,769 | 70,440 | 71,156 | Perlica | 68,336 | 68,336 | 69,054 |
| Gilberta | 67,257 | 62,337 | 67,053 | *Mimino* | 65,173 | 66,315 | 65,628 |
| *Wulfgard* | 60,055 | 63,591 | 62,829 | Arcane | 62,591 | 62,591 | 65,088 |
| Antal | 54,608 | 61,941 | 59,745 | nobody | 56,812 | 57,318 | |
| Arcane | 57,750 | 58,061 | 58,470 | | | | |
| nobody | 53,836 | 52,160 | 55,422 | | | | |

- One search's error is 5.0% on Ink Melt and 0.9% on the Si team (where some searches ended on the same list, so that is
  a lower bound). The hand tables' ± 0.6 was the seeds' alone.
- **No cheap first pass.** Before any search Liino was level with Wulfgard, and Gilberta behind Rossi: the starts would
  drop good ones. Nor does step 1 alone settle it: Antal gained 13% in step 2, Wulfgard 6%.
- **Time**: 12 to 95 s of one thread a search, 50 s on average (tight, Ink Melt) and 36 s (casual, Si team). So `--with`
  two names is about 12 minutes for both players, and the whole roster (28 rows, two searches each) about 50 minutes tight
  and 35 casual: an extrapolation, the 20 others weren't searched.

**Long runs.** One thread, no lock. Each found list is a file in `--out` at once; run again, only what is missing is
searched, and every DPS is played afresh. A folder of another question (`asked.json`: scenario, list, builds) is refused.
Progress and the time left go to stderr.

**The simplest version considered**: a name swap and one search each. Half the time, but it leaves the 5% above, and a
swapped name fails on a list that reads the incumbent's state or button. Left out: a ladder a row (the output names the
command for the chosen one), gear searches for the stand-ins, worker threads.

**Proof.** Tests: `carried` on made-up lists (states, `not`, `any`, sets, sequences, nobody, a missing combo), `inSlot`,
the roster (schema, four gear pieces, the owner's potentials, the six they lack), the error and places on made-up numbers, a
stopped run taken up again giving the same table. Against both hand-made answers: each list beside the committed hand-made
one on the same 64 seeds, behind by no more than twice the search's error; and the same order wherever the hand table's gap
is over twice the combined error. Then the whole roster once on Ink Melt, for the time.

**The prototype wouldn't pass that yet.** On the Si team Arcane ends 3.8% behind her hand-made list and Pogranichnik 2.5%,
more than twice 0.9%: there two searches agree with each other and both miss, so the error as defined is too small. On Ink
Melt Perlica is ahead of Akekuri, by hand 11% behind (hers by hand was one search). The reviewer's view is wanted: a floor
under the error from such misses, or a third start for everyone, half as much time again.

**Mimino is P5** (the owner), in the roster and since this plan in the 11 scenarios that had her at P0. The prototype's Si
rows and the hand-made ones were played with her at P0; P5 is worth 1.55% ± 0.52 to her casual list (66,051 → 67,075, 128
seeds) and 2.15% ± 0.19 to her precise one (78,570 → 80,257).

**The plan's review: go, in a simpler shape.** What changed, a line a finding; these replace what is said above.
- **One step done twice, all rows at the same point**, in place of steps 1 to 4. A pool: the given list, others handed in
  (`--lists`), those found so far, each in the four battle-skill ways. A guided search from the best start on 16 seeds
  that this row hasn't searched. What it finds joins the pool, and once more. Then the best list that passes the example
  checks, on fresh seeds, through `rulesTable`.
- **No start is searched twice.** A search that keeps nothing gives back its start: two of the Si team's rows had an
  "error" of 0 that way, and with `--with Liino,Akekuri` Akekuri would have got her first start again (64,769 for 70,440).
- **`carried` crosses a condition out and keeps the press.** Dropping the rule lost Rossi's ultimate from the Si list when
  Akekuri leaves (Gilberta there: 38,418 against 55,461 at the start), Rossi's battle skill when Si does, Arcane's
  ultimate when Kay does. A press that asks for what the button shows is kept too, without asking.
- **No error of the run's own.** Two searches that agree can both miss. One measured margin, 5%, a constant with its
  evidence: below it "can't tell". The output says that found lists fell up to 5% short of the best known.
- **A refused or unconfirmed list** gives way to its input, as `writeGuided` has it.
- **The proof** is each row's shortfall against the best list known for it on the same seeds, not the hand table's order
  (Perlica's hand-made list was the miss there); the committed variants stay out of the pool.
- Settled: one player a run (`--player`, as `rules`); rows and lists by DPS, complexity beside it, the search's price as
  ever; roster.json points at the file that has a build and writes one out only where none does, with a `note` for a
  default; a controlled incumbent's place is tried with each of the new team controlled; Laevatain's row says why it is
  odd. No third start and no battle skill after a combo: the review measured both, neither is worth it.
- `carried` and the search from a list are plain functions, for a table of what each operator is worth.
