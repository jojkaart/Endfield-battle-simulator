// The zmdlogs subcommands in modules of their own (subcommand.ts), in the order their usage follows zmdlogs.ts' own.
// A new view: a module here, added to this list.

import type { Subcommand } from "./subcommand.ts";
import landings from "./landings.ts";
import counterfactuals from "./counterfactuals.ts";

export const SUBCOMMANDS: readonly Subcommand[] = [landings, counterfactuals];
