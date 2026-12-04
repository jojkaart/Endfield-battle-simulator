// `efsim zmdlogs boundaries`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { boundariesCliReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const boundaries = subcommand({
  name: "boundaries",
  replaying: true,
  usage: `  efsim zmdlogs boundaries <fixture…|--all>  Kit buffs listed at a hit's boundary (the log can't say whether they
                                          applied): per kit buff and side (the run's start or its end), how many
                                          hits read with it, without it, both, neither: a boundary rule's base rate
                                          before a measure (cached as hits; --operator: their hits; --workers n)
                [--kit-buff <regex>]      Only the kit buffs (owner:id) matching
`,
  // --kit-buff, --no-cache, --workers as zmdlogs' shared ones (other views read them too).
  options: { "kit-buff": { type: "string", multiple: true, default: [] }, "no-cache": { type: "boolean", default: false }, workers: { type: "string" } },
  run: ({ values, data, assume, operators, selection, progress }) => {
    if (values["kit-buff"].length > 1) throw new Error("zmdlogs boundaries takes one --kit-buff <regex>");
    return boundariesCliReport(data, selection, { workers: values.workers, operators, ...(values["kit-buff"][0] !== undefined ? { kitBuff: new RegExp(values["kit-buff"][0]) } : {}), cache: !values["no-cache"], assume, progress });
  },
});

export default boundaries;
