// `efsim zmdlogs timing`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { timingReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const timing = subcommand({
  name: "timing",
  replaying: true,
  usage: `  efsim zmdlogs timing [fixture…]         Buff timing report (a diagnostic, never scored): which kit buff's
                                          window, shifted, fits the hits the check doesn't (fallback, mismatch),
                                          as patterns across logs with mechanism candidates (default: every
                                          development log; hold-out logs are skipped)
                [--assumed]               Assumed matches too
                [--singles]               No pairs of toggles
                [--top n] [--verbose]     Patterns shown (default 20); every run, and each hit's best fit
`,
  // --top, --verbose as zmdlogs' shared ones (other views read them too).
  options: { assumed: { type: "boolean", default: false }, singles: { type: "boolean", default: false }, top: { type: "string" }, verbose: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, progress }) => {
    return timingReport(data, args, { assumed: values.assumed, singles: values.singles, verbose: values.verbose, ...(values.top !== undefined ? { top: Number(values.top) } : {}), assume, progress });
  },
});

export default timing;
