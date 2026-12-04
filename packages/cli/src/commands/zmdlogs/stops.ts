// `efsim zmdlogs stops`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { devFixtures, stopsView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const stops = subcommand({
  name: "stops",
  replaying: true,
  usage: `  efsim zmdlogs stops <fixture…|--all>    replay --stops' STOP lines over several logs (default: every verified and
                                          pending development log with --all), then a count per kind (as listed,
                                          covered, length, timeline only, list only) and how many logs have each
                [--differ] [--operator <op>]  Only the lines that differ (not as listed, not covered); these operators
`,
  // --all as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, differ: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, operators, progress }) => {
    const named = args;
    if (!named.length && !values.all) throw new Error("zmdlogs stops takes fixtures (ids such as 0c14) or --all (every verified and pending development log; --differ, --operator op)");
    if (named.length && values.all) throw new Error("zmdlogs stops: fixtures or --all, not both");
    const logs = devFixtures(named.length ? { ids: named } : {});
    return stopsView(data(), logs, { differ: values.differ, operators, assume, progress });
  },
});

export default stops;
