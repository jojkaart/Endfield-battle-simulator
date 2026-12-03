// The zmdlogs subcommands in modules of their own (subcommand.ts), in the order their usage follows zmdlogs.ts' own.
// A new view: a module here, added to this list.

import type { Subcommand } from "./subcommand.ts";
import landings from "./landings.ts";
import counterfactuals from "./counterfactuals.ts";
import record from "./record.ts";
import cooldowns from "./cooldowns.ts";
import candidates from "./candidates.ts";
import holds from "./holds.ts";
import decisions from "./decisions.ts";
import kitLanes from "./kitlanes.ts";
import listing from "./listing.ts";
import raw from "./raw.ts";
import buffs from "./buffs.ts";
import targets from "./targets.ts";

export const SUBCOMMANDS: readonly Subcommand[] = [landings, counterfactuals, record, cooldowns, candidates, holds, targets, decisions, kitLanes, listing, raw, buffs];
