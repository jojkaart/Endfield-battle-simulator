// `efsim zmdlogs assumed`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { assumedCliReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const assumed = subcommand({
  name: "assumed",
  replaying: true,
  usage: `  efsim zmdlogs assumed --operator <op> [fixture…]  What the operator's non-plain matches assume (the verdict's
                                          first fitting reading): by kind, kind set, event and kind, folded label
                                          (default: every development log with it; cached as hits; --workers n)
                [--kind <set>]            The hits of one kind set (crit, boundary+logListing, …); --top n rows
`,
  // --kind, --no-cache, --operator, --top, --workers as zmdlogs' shared ones (other views read them too).
  options: { kind: { type: "string" }, "no-cache": { type: "boolean", default: false }, operator: { type: "string", multiple: true, default: [] }, top: { type: "string" }, workers: { type: "string" } },
  run: ({ values, data, assume, selection, progress }) => {
    if (values.operator.length !== 1) throw new Error("zmdlogs assumed takes one --operator <op> (an id, its name or part of the id) and optional fixtures (--kind <set>, --top n)");
    return assumedCliReport(data, values.operator[0] as string, selection, { workers: values.workers, ...(values.kind !== undefined ? { kind: values.kind } : {}), ...(values.top !== undefined ? { top: Number(values.top) } : {}), cache: !values["no-cache"], assume, progress });
  },
});

export default assumed;
