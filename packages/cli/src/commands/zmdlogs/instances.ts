// `efsim zmdlogs instances`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { instancesView, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const instances = subcommand({
  name: "instances",
  replaying: false,
  usage: `  efsim zmdlogs instances <fixture>       Every real cast as the log means it (loggedSkillInstances): placed from its
                                          hits (combos log no cast event), with the log's cast events of it (an
                                          ultimate's repeat every ~3.5 s), or a cast event alone with no hit of it
                                          (Si's periodic battle-button events); --operator, --kind <k>
`,
  options: { kind: { type: "string" } },
  run: ({ values, args, data, operators }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error(`zmdlogs ${"instances"} takes one fixture (a path or an id such as 0c14)`);
    const fx = readDevFixture(arg);
    return instancesView(data(), fx, { operators, ...(values.kind !== undefined ? { kind: values.kind } : {}) });
  },
});

export default instances;
