## 2026-12-20: Round 75: the contribution report

**Goal.** The owner, reading `efsim rules --by-kind` for the Si team
(Rossi 53% of the damage): "how much is this operator contributing to
the total damage?", their buffs and debuffs on others' hits credited,
and the "triggered" row filed under the skill that made those hits.

**Done.** Engine timeline/contribution.ts `contributionOf(ctx, state)`
splits every landing of a run among the operators who made it (the
hitter's base; each kit buff's and debuff's owner; a status's makers,
one share per stack; Stagger's dealers since the last break, by the
Stagger each dealt), per source; the credits sum to landedTotal, each
hitter's to its own landings' (tests/contribution.test.ts, on three
example teams and synthetic kits: one buff on a hit gets exactly what
the hit loses without it, and twice the value twice the credit).
`hitSource` files a hit no cast made under its trigger's skill kind,
talent, weapon or gear set, or its status; `--by-kind` reads it. `efsim
rules --contribution` (RulesRecord.contribution) prints both tables over
the seeds. The run keeps its records under TimelineScenario.attribution
(the landings' inputs, LandedHit.status, TimelineState.poiseDealt),
which nothing decides by: the total and byKind equal the plain run's.
The rules of credit: docs/design/rules.md "The contribution report".

**Decisions.** Across zones the damage above the base is split by each
zone's log share (the logarithmic mean Divisia split: exact, order-free,
a Shapley split of independent factors), within a zone by value (crit:
a two-way Shapley split of rate and crit DMG first; ATK by the ATK each
modifier adds). A status's base goes to its stacks' makers and the hit
that set it off, not to the trigger's stats alone: whether a burst or
reaction happens, and its level, is the stacks'. Fixed DMG (Si's
recorded burst) is its recorder's whole; passing the recorded hits'
credit on is a refinement left.

**Results** (32 seeds from 1001, own → credited): the Si team on the
owner's gear Rossi 53.2 → 39.7%, Si 35.3 → 38.3%, Mimino 3.5 → 12.2%,
the Endministrator 8.0 → 9.8%; the Typhoeus team Typhoeus 73.6 →
36.2%, Liino 5.1 → 24.9%, Arcane 5.0 → 20.1%, Kay 16.4 → 18.8%
(docs/teams/si-mimino-rossi-endmin.md, typhoeus-arcane-liino-kay.md
"Who contributes what").

**Left.** The SP and energy a teammate gives, Link and combo windows
are in no hit's modifiers: a counterfactual (each operator's grants to
the others removed, on the same seeds), designed in rules.md "Not
credited", not built.
