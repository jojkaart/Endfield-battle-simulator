## 2026-12-24: A Link's bonus is credited to whoever gave the Link (round 122)

(Write the entry here: goal, what was done, decisions and why, dead ends or problems.
Short; details belong in the docs the work produced. A game file you didn't read: "not fetched" (data-ls lists
it) or "not in the source", never "no data". Then: npm run journal.)

Goal: the owner's decision, "all links should be credited to the operator that provided it." The contribution report
counted what a Link adds as the taker's own damage, so Akekuri got nothing for the one her ultimate gives.

- **The rule** (docs/design/rules.md "The contribution report"): a Link's bonus is the giver's, under the name of the
  buff that is the Link, and goes through the SP and the energy share as any buff's part. Several Links in one cast share
  equally: by order the first adds 30% and each later one 15%, but over all orders each adds the same. A cast takes more
  than the four that count; then all share what four give. A hit that needs a Link to land (Lifeng's ultimate's third)
  stays the taker's but for the bonus.
- **The core** says on request which Links each cast took; what raised a landing named only the taker's own buff of them.
  It has as many lines as before (5188): the taker's buff is now given as every other is. `lean.ts same --against
  ac84627f`: 545 fights the same. `lean.ts speed --against 87e0b897`: a rule run ×1.006 (0.983 to 1.030), undecided.
- **What was not done**: the Links kept by the cast as buffs of their own would have needed no record, but each would have
  had the root of the bonus for a value, a number of the report inside the rules.
- **What it moves**: the Link is 1.7% of the damage beside Mimino and 0.4% beside Gilberta (casual, full energy). The
  tables of [the Si team's page](../teams/si-mimino-rossi-akekuri.md#who-contributes-what) are played again, with one for
  Gilberta's team, the owner's strongest: Rossi 36.7%, Si 31.4%, Gilberta 16.9%, Akekuri 15.1%. Nobody gives a Link in the
  two Typhoeus teams; three operators' shares in a line of Perlica's page were not the current list's. The energy share's
  worked example is of round 118's list now.
