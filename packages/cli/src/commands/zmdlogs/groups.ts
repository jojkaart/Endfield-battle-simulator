// `efsim zmdlogs groups`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { groupsCliReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const groups = subcommand({
  name: "groups",
  replaying: true,
  usage: `  efsim zmdlogs groups --operator <op> [fixture…]  An operator's mismatches sorted into causes: team-wide (a
                                          teammate mismatches at the same ratio nearby), no landing, own by skill
                                          event and by what the log and replay disagree on (default: every
                                          development log with it; --verbose each mismatch; --workers n); and
                                          the casts whose every landing matched only as the event's other kit hit
                [--runs] [--classes c,…] [--top n]  Instead: the non-plain hits (mismatch, fallback, assumed,
                                          unquantified by default) as runs in time (one log's hits within 2 s), the
                                          largest damage first: span, hits, classes, median logged ÷ reading, Σ
                                          |logged − reading| and its share, events and differences (an operator
                                          lead's ranking by hits and by damage)
`,
  // --no-cache, --operator, --top, --verbose, --workers as zmdlogs' shared ones (other views read them too).
  options: { classes: { type: "string" }, "no-cache": { type: "boolean", default: false }, operator: { type: "string", multiple: true, default: [] }, runs: { type: "boolean", default: false }, top: { type: "string" }, verbose: { type: "boolean", default: false }, workers: { type: "string" } },
  run: ({ values, data, assume, selection, progress }) => {
    if (values.operator.length !== 1) throw new Error("zmdlogs groups takes one --operator <op> (an id, its name or part of the id) and optional fixtures");
    return groupsCliReport(data, values.operator[0] as string, selection, { workers: values.workers, verbose: values.verbose, cache: !values["no-cache"], assume, runs: values.runs, ...(values.classes !== undefined ? { classes: values.classes } : {}), ...(values.top !== undefined ? { top: Number(values.top) } : {}), progress });
  },
});

export default groups;
