## 2026-12-22: Round 94: the logs drop a combo trigger that comes during the combo's cooldown

**Goal.** Engine assumption combo-window-cooldown moves simulated teams more
than any other open reading: is a trigger inside the cooldown kept
(`trigger`, the default since round 47) or lost (`shut`)? 87 logged presses
said lost, 47 said kept, and the in-game test can't be done by hand. Find
what tells the two apart, from the logs alone.

**Done.**
- scripts/probes/timing/cooldown-triggers.ts replays each development log
  once and keeps every window opening, ready frame, cast and combo press;
  cooldown-triggers-report.ts lays each option's icons over all 1715 presses
  (offline `shut` turns 50 presses shut, the real replay 50).
- Sixteen options: kept, lost, counted from the cooldown's end, kept in the
  last n seconds, kept while the condition still holds, queued from the
  trigger, shorter cooldowns. Fitted on half the logs, judged on the other;
  the hold-outs only through measure's sums.
- `shut` measured over every log, the unaided simulation and the teams.

**Result.** Lost. The difference between the two groups is the time before
the cooldown's end, and the pressed ones follow the trigger: a median 0.72 s
after it, as after any ordinary trigger (0.77 s), and 0.00 s after our
cooldown's end, 19 of 35 before it. In the game those cooldowns were over;
ours end late. Of the 78 icons only `trigger` puts ahead of a pressed one,
none was ever pressed. Against `shut` the log-likelihood on the unfitted
half is −248 for `trigger`, −473 for `ready`, −60 for "still true", −12 for
the last second, −2 for the last half second (not decided, and it hardly
matters). The owner's rule that an icon blocks everyone while its operator
is in her ultimate: 8 presses against it under `trigger`, 2 under `shut`.
On the hold-outs `shut` explains 33 presses past an older icon for 12 more
shut ones; no verdict of theirs moves.

**The price.** Teams −7 to −15% with lists tuned under `trigger` (Estella
−10.3%, Ink Melt −9.7%, Si-Mimino −13.7%, Typhoeus-Kay −14.6%,
Typhoeus-Perlica −7.4%); three example scenarios stop playing; the unaided
simulation −25.2 → −27.1%, because it plays logged presses behind
cooldowns that end late.

**Decisions.** No new reading: the right one exists. The default is left for
the lead, since the examples, the lists and packages/lean's accepted default
move with it. Tests 60 and 128 are closed by the logs. Test 140 (a window
under its operator's ultimate) is "later": it arises in 1 of 573 ultimates.

**Dead ends.** The game data has no field for it (the trigger actions carry
no cooldown condition, the rest is native code). A state still true at the
end splits neither group: 35 of the 78 passed, 35 of the 51 pressed.

**Open.** Why some cooldowns end up to 2 s late in the engine (open-problems
"Time gates" 9); Typhoeus, who uses her combo after its cooldown with no
new Sign in 12 of 16 cases, now an oddity for the owner's ideas
(docs/tried/2026-12-22-typhoeus-kept-under-shut.diff keeps her apart until
then).
