// `efsim zmdlogs lanes`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { lanesView, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const lanes = subcommand({
  name: "lanes",
  replaying: false,
  usage: `  efsim zmdlogs lanes <fixture> [--buff <regex>]  Each run of a listed buff (one per source and since): since,
                                          first and last listed hit, the next hit of its hitters that doesn't list
                                          it, values (since is the lane's start as logged: a refresh may move it)
                [--world]                 Each run's length in world time too (the stops of the replay's casts
                                          taken out: placed, from cast events, inferred)
                                          Beside each end: the log's moment spacing there and the cast events
                                          within it (an end within one grain of an event has no order)
`,
  options: { buff: { type: "string", multiple: true, default: [] }, world: { type: "boolean", default: false } },
  run: ({ values, args, data }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error(`zmdlogs ${"lanes"} takes one fixture (a path or an id such as 0c14)`);
    const fx = readDevFixture(arg);
    if (values.buff.length > 1) throw new Error("zmdlogs lanes takes one --buff <regex>");
    return lanesView(data(), fx, values.buff[0] !== undefined ? new RegExp(values.buff[0]) : undefined, { world: values.world });
  },
});

export default lanes;
