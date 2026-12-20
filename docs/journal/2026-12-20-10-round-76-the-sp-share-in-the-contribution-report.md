## 2026-12-20: Round 76: the SP share in the contribution report

**Goal.** The owner dropped round 75's next step, a counterfactual per
operator with its SP and energy grants to the others removed, as too
heavy, and asked for a cheaper estimate: each operator's skills' share
of the team's SP income, the passive and the controlled operator's
basic-attack SP credited to the whole team (the controlled operator is
a player's choice), its effect size shown; Mimino's 50 SP back on her
100-SP MOVE 1 is a discount on her own skill, not SP for the team.

**Done.** Engine contribution.ts `spIncomeOf` splits the SP the team
got (TimelineState.spGained, the casts' costs and the SP balance) into
the common pool (the regeneration the balance leaves, attack inputs, a
stage's grants), refunds (a `cast` trigger `by: self` whose every heard
skill costs SP, or an SP-costing skill's own hit SP: netted against the
cost) and each operator's skill SP by source. `spShareCredits` gives
each skill-SP operator its share of the income of the SP-funded damage
(the SP-costing skills' own landings) and takes the same total from the
credits on those landings in proportion (ContributionReport.spCredits,
signed, summing to 0). planning/policy.ts `controlledAttackSp`: each
operator controlled with nothing but basic attacks, its attacks' SP a
second. The CLI's `--contribution` prints split, SP share and credited
columns, the SP income lines and the controlled-operator effect
(RulesRecord.contribution.sp). The owner's gear is
examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json (its
unconfirmed readings in its description); a test holds it to the
example but for the gear. Docs: docs/design/rules.md "The SP share"
(the rule and a worked example), "Not credited", the roadmap, both team
pages, the README.

**Numbers** (32 seeds from 1001, 300 s). The Si team: income 13.06 SP/s
on the owner's gear, all of it the pool (regeneration 7.38, Si's attacks
5.68); Mimino's refunds 2.40 netted; nothing moves (the split stands:
Rossi 39.7%, Si 38.3%, Mimino 12.2%, the Endministrator 9.8%). The
controlled operator: the Endministrator 7.80, Rossi 7.35, Si 7.07,
Mimino 5.87 SP/s (−9.2% of the income against Si). The Typhoeus, Kay
team: income 14.71, the pool 79.2%, Kay's combo and ultimate 16.7%,
Liino's combo 4.2%; only 4.6% of the damage is SP-funded, so Kay +0.38
points, Liino −0.10, Arcane −0.19, Typhoeus −0.10.

**Decisions.** The pool's share stays where the split put it, and the
skill SP's share is taken from every credit on an SP-funded landing in
proportion (the hitter's base and its teammates' buffs alike: they all
needed the SP to happen), not from the hitter's credit alone. A trigger
on anyone's casts (Liino's Starry Boost) is income even on her own cast:
it is her combo's. Energy left out (not asked for).

**Open.** The SP-funded damage is the battle skills' own landings: what
they buy beyond that (Kay's bursts, inflictions, the ultimate energy of
a natural SP spend) isn't followed, so on the Typhoeus team the skill SP
moves under a point.
