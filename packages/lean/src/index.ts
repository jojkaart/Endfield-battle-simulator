// @efsim/lean: the small core simulations move to (docs/design/lean-core.md): the kit compiler, the Rust core as Node calls
// it, and the comparison with the engine that proves both.
export { builtCore, lintCore, type Build } from "./build.ts";
export * from "./comparison.ts";
export { compileFight, type CompiledFight, type Folded, type Names } from "./compiler/compile.ts";
export { amountOf, type FoldedHit, type Part } from "./compiler/folded.ts";
export { Unsupported, type Gap } from "./compiler/gaps.ts";
export { compileRules } from "./compiler/rules.ts";
export * from "./core.ts";
export { decisionsOf, sampledShare, type Decision, type Tried } from "./rollouts.ts";
export { RuleFight, type PlayedList, type RuleRun } from "./rulefight.ts";
