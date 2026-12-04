// `efsim zmdlogs control`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { controlView, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const control = subcommand({
  name: "control",
  replaying: false,
  usage: `  efsim zmdlogs control <fixture>         Who the log shows controlled when (a basic hit with Stagger is the
                                          controlled operator's: controlledFromLog) and every cast, logged or
                                          inferred from hits, with who was controlled at its start; --operator
`,
  options: {  },
  run: ({ args, data, operators }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error(`zmdlogs ${"control"} takes one fixture (a path or an id such as 0c14)`);
    const fx = readDevFixture(arg);
    return controlView(data(), fx, { operators });
  },
});

export default control;
