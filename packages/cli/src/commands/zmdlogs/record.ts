// `efsim zmdlogs record <fixture>`: a recording buff's bursts, the log's record against the replay's, hit by hit (round
// 25, the same-ms report point 3; packages/logs/src/recordview.ts).

import { readDevFixture, recordView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "record",
  replaying: true,
  usage: `  efsim zmdlogs record <fixture>          A recording buff's bursts (Si's Artful Intent): the logged value, the log's
                                          record nearest it (its window and lag) and the replay's landing; by hitter
                                          the log's record and the replay's; each logged hit of the window with its
                                          landing's damage in the replay's record (logged ÷ replay), and the
                                          replay's record's landings no logged hit of the window stands for
                [--from s] [--to s]       Only the bursts logged in this window
`,
  options: {
    from: { type: "string" },
    to: { type: "string" },
  },
  run: ({ values, args, data, assume }) => {
    if (args.length !== 1) throw new Error("zmdlogs record takes one fixture (an id such as c3c7; --from s, --to s, --assume id=reading)");
    const sec = (x: string | undefined) => (x === undefined ? undefined : Number(x) * 1000);
    const [from, to] = [sec(values.from), sec(values.to)];
    if ([from, to].some((x) => x !== undefined && !Number.isFinite(x))) throw new Error("--from / --to take seconds");
    return recordView(data(), readDevFixture(args[0] as string), { assume, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) });
  },
});
