// `efsim zmdlogs find-scales`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { findScalesReport, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const findScales = subcommand({
  name: "find-scales",
  replaying: false,
  usage: `  efsim zmdlogs find-scales <fixture> <op> Skill values (keys) that explain each logged event
`,
  options: {  },
  run: ({ args, data, usage }) => {
    const [arg, op] = args;
    // zmdlogs' refusal of an unknown view, for too few arguments (the text the run's last branch printed before round 40).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    if (!arg || !op) throw new Error(refusal);
    const fx = readDevFixture(arg);
    return findScalesReport(data(), fx, op);
  },
});

export default findScales;
