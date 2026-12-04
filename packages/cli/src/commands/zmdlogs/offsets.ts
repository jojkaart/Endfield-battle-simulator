// `efsim zmdlogs offsets`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { offsetsReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const offsets = subcommand({
  name: "offsets",
  replaying: true,
  usage: `  efsim zmdlogs offsets <fixture…|--all>  The build-offset screen: per log and operator, the median of logged ÷ the
                                          primary reading over non-crit kit hits and the share within 1% of it; a
                                          tight median off by 0.3% and 2 damage or more (*) is one factor all fight
                                          (a food, a node, a weapon level; the check's ±1 makes it cost every hit):
                                          fit-build's next candidate (tests/slow/ fails on one nothing accounts
                                          for), candidates by mismatches. From scratch/hits-cache/ as hits
                [--operator <op>] [--top n] [--workers n] [--no-cache]  Only these operators; rows (default 25, 0
                                          every one)
                [--bound]                 Also per operator and event the factor interval that puts every clean
                                          hit within ±1 (empty: no one factor; the factor fitting most)
                [--edges]                 Under each fight-wide factor stretch: the hit before it and the first after
                                          at another ratio, the hits inside at another ratio, and a ready
                                          stageFactors entry (from, to: the first hit after, factor, a why skeleton)
`,
  // --no-cache, --top, --workers as zmdlogs' shared ones (other views read them too).
  options: { bound: { type: "boolean", default: false }, edges: { type: "boolean", default: false }, "no-cache": { type: "boolean", default: false }, top: { type: "string" }, workers: { type: "string" } },
  run: ({ values, data, assume, operators, selection, progress }) => {
    return offsetsReport(data, selection, { workers: values.workers, operators, ...(values.top !== undefined ? { top: Number(values.top) } : {}), cache: !values["no-cache"], assume, bound: values.bound, edges: values.edges, progress });
  },
});

export default offsets;
