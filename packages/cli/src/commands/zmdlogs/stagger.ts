// `efsim zmdlogs stagger`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { staggerReport } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const stagger = subcommand({
  name: "stagger",
  replaying: true,
  usage: `  efsim zmdlogs stagger [fixture…]        Each logged Stagger run (first to last Staggered hit) against the replay's
                                          windows and where the engine's own would have ended; with several logs
                                          (default: every development log) a summary of the shortfalls
`,
  options: {  },
  run: ({ args, data, assume, progress }) => {
    return staggerReport(data(), args, progress, assume);
  },
});

export default stagger;
