// `efsim zmdlogs cadence`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { cadenceView, devFixtures } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

const cadence = subcommand({
  name: "cadence",
  replaying: false,
  usage: `  efsim zmdlogs cadence --operator <op> --event <regex> [fixture…]  The operator's hit groups of matching keys
                                          in each log (default: every verified and pending development log with the
                                          operator), with world-time gaps (time stops taken out), the stops between
                                          and the nearest cast event; the gaps' spread (timer, cooldown or event?)
`,
  // --dir, --event, --fixtures-from as zmdlogs' shared ones (other views read them too).
  options: { dir: { type: "string", multiple: true, default: [] }, event: { type: "string" }, "fixtures-from": { type: "string" } },
  run: ({ values, args, data, operators }) => {
    const named = args;
    const ids = [...named, ...(values["fixtures-from"] !== undefined ? readFileSync(values["fixtures-from"], "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean) : [])];
    const dirs = logDirs(values.dir);
    const withOps = operators;
    const logs = devFixtures({ ...(ids.length ? { ids } : {}), ...(dirs ? { dirs } : {}), ...(withOps.length ? { withAllOperators: withOps } : {}) });
    if (operators.length !== 1 || values.event === undefined) throw new Error("zmdlogs cadence takes one --operator <op> and --event <regex>");
    return cadenceView(data(), logs, operators[0] as string, new RegExp(values.event));
  },
});

export default cadence;
