// @efsim/lean: the small core simulations move to (docs/design/lean-core.md): the kit compiler, the core, the rule driver's
// lean part, and the comparison with the engine that proves them.
export * from "./compile.ts";
export * from "./compare.ts";
export * from "./driver.ts";
export * from "./features.ts";
export { createCore, type Attacks, type Core, type StateView } from "./core/core.ts";
export type { Model, Names } from "./core/model.ts";
