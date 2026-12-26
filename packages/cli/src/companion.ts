// A scenario file's companion, found by its name alone. Apart from assume.ts so that scripts/with-lock.ts, which takes the
// companion into an at-commit copy, doesn't load the engine for it.

import { existsSync } from "node:fs";

/**
 * The zero-energy companion of a scenario file (examples/<team>-zero.scenario.json beside examples/<team>.scenario.json),
 * if there is one: the guided search and gear on rules judge their changes on it too by default (the owner's teams start
 * fights both ways; changes that won with full energy lost from zero, 2026-11-16).
 */
export function zeroCompanion(file: string): string | undefined {
  if (!file.endsWith(".scenario.json") || file.endsWith("-zero.scenario.json")) return undefined;
  const zero = file.replace(/\.scenario\.json$/, "-zero.scenario.json");
  return existsSync(zero) ? zero : undefined;
}
