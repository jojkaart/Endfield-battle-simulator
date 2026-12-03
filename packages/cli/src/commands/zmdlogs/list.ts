// `efsim zmdlogs list`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { formatLogList, logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

const list = subcommand({
  name: "list",
  replaying: false,
  usage: `  efsim zmdlogs list                      The development logs (never a hold-out): file, team with potentials,
                                          enemy, hits, casts, length; the safe start of any scan over the logs
                [--with <operator>]       Only logs whose team has it (id or part of the name; repeatable: all of them)
                [--dir <dir>] [--json]    Only verified, pending or multi (repeatable); everything as JSON
                [--ids]                   Each operator's id and weapon name too (efsim find <name> for one)
`,
  options: { with: { type: "string", multiple: true, default: [] }, dir: { type: "string", multiple: true, default: [] }, json: { type: "boolean", default: false }, ids: { type: "boolean", default: false } },
  run: ({ values, args, data }) => {
    if (args.length) throw new Error("zmdlogs list takes no argument (--with <operator>, --dir <dir>, --json, --ids)");
    const dirs = logDirs(values.dir);
    return formatLogList(data(), { withOperators: values.with, ...(dirs ? { dirs } : {}), json: values.json, ids: values.ids });
  },
});

export default list;
