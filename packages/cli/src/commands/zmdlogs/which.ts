// `efsim zmdlogs which`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { whichView } from "../../which.ts";
import { subcommand } from "./subcommand.ts";

const which = subcommand({
  name: "which",
  replaying: false,
  usage: `  efsim zmdlogs which "<question>"        Which view answers a question: its words against docs/design/data.md's
                                          question table, diagnosis-views.md and these usage entries, the closest few with their
                                          commands (--top n): before suggesting a view, or writing a probe
`,
  options: { top: { type: "string" } },
  run: ({ values, args, usage }) => {
    // Round 22 (round 21's own report point 2): which view answers a question, before suggesting one.
    const question = args.join(" ").trim();
    if (!question) throw new Error('zmdlogs which takes a question in words: zmdlogs which "a buff\'s applications per cast" (--top n)');
    return whichView(question, usage, values.top !== undefined ? { top: Number(values.top) } : {});
  },
});

export default which;
