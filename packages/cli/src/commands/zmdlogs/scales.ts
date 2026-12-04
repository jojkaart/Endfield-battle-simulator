// `efsim zmdlogs scales`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { readDevFixture, scalesReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const scales = subcommand({
  name: "scales",
  replaying: false,
  usage: `  efsim zmdlogs scales <fixture> <op>     Multiplier each logged hit of an operator implies
`,
  options: {  },
  run: ({ args, data, usage }) => {
    const [arg, op] = args;
    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    if (!arg || !op) throw new Error(refusal);
    const fx = readDevFixture(arg);
    return scalesReport(data(), fx, op);
  },
});

export default scales;
