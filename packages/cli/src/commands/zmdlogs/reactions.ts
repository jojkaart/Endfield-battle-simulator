// `efsim zmdlogs reactions`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { checkReactions, formatReactionCheck, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const reactions = subcommand({
  name: "reactions",
  replaying: false,
  usage: `  efsim zmdlogs reactions <fixture.json>  Replay the kits' inflictions; compare bursts and reactions
`,
  options: {  },
  run: ({ args, data, usage }) => {
    const [arg] = args;
    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    if (args.length !== 1 || !arg) throw new Error(refusal);
    const fx = readDevFixture(arg);
    return formatReactionCheck(checkReactions(data(), fx));
  },
});

export default reactions;
