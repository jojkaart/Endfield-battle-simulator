## 2026-12-31: Round 168: a strict rotation pays for itself, and what Corrosion is worth then

**Goal.** The owner showed that round 167's answer about Corrosion didn't hold: a rotation better over 67 s can be repeated, or 67 s
was the wrong length. Their rule: a strict rotation ends with at least the resources it began with; not for rule lists. And: find the
fewest rules that play like the best strict rotation.

**Done.**
- The rule is in [search.md](../design/search.md) ("A strict rotation pays for itself"): engine `shortfalls` and `rotationShortfalls`,
  a line under the total of `efsim simulate` and `efsim search`, `owes` in the Datafield probe's rows. `search --loop` already followed it.
- Round 167's rotations played again from where they ended: 124,500 → 62,800 DPS with Corrosion, the site's own 110,600 → 83,100 →
  61,800. They lived off the start. They also used the combo order `free`; under the game's `queue` the ones without Corrosion fell to 75–84,000.
- A new search for repeating rotations (scripts/probes/datafield/cycle.ts: a few changes at a time, scored from the second pass to the third's end, with
  what a pass owes held against it). Results and what they mean:
  [explained](../explained-rotations.md#is-the-corrosion-worth-it). In short, site builds 99,980 DPS with against 81,000 for the best
  known without; the owner's builds 65,300 against 70,500.
- Rules made from the best cycle, then guided searches from them: scripts/probes/planning/found-round-168/. With the site's builds
  +3.4% ± 1.1 on the best rules without; with the owner's none beats today's lists. No example changed.

**Decisions.** The best rotation without Corrosion is a rule list, as four searches for a fixed one ended below it; so the comparison is
against the list, which has no pauses before its attack chains (a handicap for the fixed order, so the lead is if anything too small).

**Problems.** A search over three passes keeps some that fade later: play a found one five passes (`cycle.ts play 5`) before
quoting it. A fixed order is tied to its pace: without the site's pauses the same steps score 10,000 to 20,000, because combos light in another
order. One round of these searches is mostly chance; each side had about 75 minutes on the site's builds, 40 on the owner's.
