// @efsim/lean: the small core simulations move to (docs/design/lean-core.md): the kit compiler, the Rust core as Node calls
// it, and the comparison with the engine that proves both.
export { builtCore, lintCore, type Build } from "./build.ts";
export * from "./comparison.ts";
export { compileFight, energyAtStart, type CompiledFight, type Names, type Start } from "./compiler/compile.ts";
export { Unsupported, type Gap } from "./compiler/gaps.ts";
export { SHIELD_BROKEN } from "./compiler/team.ts";
export { compileRules } from "./compiler/rules.ts";
export * from "./core.ts";
export { contributionOf, spIncomeTotal, type ContributionCredit, type ContributionReport, type SpGrant, type SpIncome } from "./contribution.ts";
export { threadsToPlayOn } from "./pool.ts";
export { decisionsOf, sampledShare, type Decision, type Tried } from "./rollouts.ts";
export { RuleFight, controlledAttackSp, type AlsoTold, type PlayedList, type RuleRun } from "./rulefight.ts";
