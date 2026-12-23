## 2026-12-23: Round 98, step 1: the precise player looks at buttons too

**Goal.** One player model for every profile before the lists are searched
again and the lean core's player is ported.

**Done.**

1. `tight` lost its own mode (rules.md "The precise player's free presses"):
   everything it notices, a button included, takes the same 0.3 s ± 50%, by
   the code every profile runs. `ruleDelayKeys` is left for the lean core's
   old player and goes with the port. The unchanged example lists lose 3.6%
   (Estella) to 0.1%, only Estella's beyond the noise.
2. Its count of a wait ends on a whole frame: 0.55 s had ended at the frame
   16.5, which only the event stepping visited.
3. A button not looked at yet is never taken for usable. Until now a rule for
   each skill a button shows skipped the look after every press: of the two
   labels, the one not showing any more was "not yet noticed", so taken for
   usable, and the press for wanted. The review found it: worth +5.6% ± 0.6
   and +5.3% ± 0.4 to the casual player. No list we have used it; a search
   would have (its `shows` edits).
4. The lean core and the engine are compared by the engine's presses alone
   until the port, and `scripts/lean.ts` says so.

**Checked and in order.** The draw after a press doesn't depend on which frame
the driver looks at next: after a press that is always the next one. At a
delay of 0 the Kay list plays otherwise (82,592 → 87,983 from full energy)
from one press on: Typhoeus's attack brought the SP to 100 in the middle of a
frame, and the old player pressed Kay's battle skill on that same frame.
