// `efsim zmdlogs ramp`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { rampView, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const ramp = subcommand({
  name: "ramp",
  replaying: true,
  usage: `  efsim zmdlogs ramp <fixture>            Corrosion's ramp as the logged hits read it: per listed Corrosion, the
                                          hits whose fitting step differs from the replay's or whose placed hold
                                          falls outside what the steps allow (--verbose every hit)
                [--held]                  Each reading with what held the replay's ramp since its application:
                                          each time stop's share, the placed hidden holds, the rest
`,
  options: { verbose: { type: "boolean", default: false }, held: { type: "boolean", default: false } },
  run: ({ values, args, data, assume }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error("zmdlogs ramp takes one fixture (a path or an id such as db87)");
    return rampView(data(), readDevFixture(arg), { verbose: values.verbose, why: values.held, assume });
  },
});

export default ramp;
