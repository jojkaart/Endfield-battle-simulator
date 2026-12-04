// `efsim zmdlogs differences`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { differencesCliReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const differences = subcommand({
  name: "differences",
  replaying: true,
  usage: `  efsim zmdlogs differences <fixture…|--all>  Where the log's listing and the replay disagree (a kit buff,
                                          Stagger), grouped, with the logged value ÷ the engine's reading per group:
                                          does the damage side with the log or the replay?
                [--what <regex>] [--hits] Only differences about this; each hit too. --operator, --event, --workers n,
                                          --fixtures-from, --no-cache as hits
                [--clusters]              Each group's ratios in clusters (×1.023 n=26, ×1.085 n=21, …): equal steps
                                          are a layered buff the log lists once (with --operator: one operator's)
`,
  // --event, --no-cache, --workers as zmdlogs' shared ones (other views read them too).
  options: { clusters: { type: "boolean", default: false }, event: { type: "string" }, hits: { type: "boolean", default: false }, "no-cache": { type: "boolean", default: false }, what: { type: "string" }, workers: { type: "string" } },
  run: ({ values, data, assume, operators, selection, progress }) => {
    const event = values.event !== undefined ? { event: new RegExp(values.event) } : {};
    return differencesCliReport(data, selection, { workers: values.workers, operators, ...event, ...(values.what !== undefined ? { what: values.what } : {}), hits: values.hits, clusters: values.clusters, cache: !values["no-cache"], assume, progress });
  },
});

export default differences;
