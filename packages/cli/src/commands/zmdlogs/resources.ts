// `efsim zmdlogs resources`: per operator over development logs, whether the replay's own SP and ultimate energy allow
// the logged casts, and the least gain over the presses that bounds a gain from above (round 43, resources;
// packages/logs/src/resourcesview.ts). Round 44 (the round-43-resources report point 3): each log's record is read
// from measure's kept answers where it has one at this code and readings (packages/cli/src/measured.ts), the rest
// replayed.

import { devFixtures, resourceRecord, resourcesView, type ResourceRecord } from "@efsim/logs";
import { measuredRecords, replaysLeft } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs resources takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs resources: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

export default subcommand({
  name: "resources",
  replaying: true,
  usage: `  efsim zmdlogs resources <fixture…|--all>  Per operator: the logged casts the replay's team SP couldn't pay
                                          (TOPUP) by caster and skill kind, and the SP income by source; each made
                                          ultimate's energy gain since the operator's previous one against its cost
                                          (later ones short, by how much; the least and median gain/cost: an upper
                                          bound on a gain; first ultimates apart), the short presses with their gain
                                          by source, energy SKIPs, casts against the kit's state (seconds per log;
                                          a log measure kept the record of at this code and readings is read from
                                          its answers: after \`npm run measure\`, --all takes seconds)
                [--operator <op>] [--top n] [--json] [--fresh]  Only these operators / list n short presses (20) /
                                          each fight's record as a JSON line (ResourceRecord: TOPUP casts, SP
                                          income, ultimates, SKIPs, forced casts), for a tabulation without another
                                          replay / replay every log, measure's kept records unread
`,
  options: {
    top: { type: "string" },
    json: { type: "boolean", default: false },
    fresh: { type: "boolean", default: false },
  },
  replays: ({ values, args, assume, operators, selection }) => replaysLeft("resources", selected(args, selection.all === true, operators).map((d) => d.file), assume, { fresh: values.fresh }),
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const top = values.top !== undefined ? Number(values.top) : undefined;
    if (top !== undefined && !(Number.isInteger(top) && top >= 0)) throw new Error("--top takes a count");
    const logs = selected(args, selection.all === true, operators);
    const { kept, line } = await measuredRecords<ResourceRecord>("resources", logs.map((d) => d.file), assume, { fresh: values.fresh });
    if (line) progress(line);
    const left = logs.filter((d) => !kept.has(d.file)).length;
    if (selection.all && left) progress(`zmdlogs resources --all: ${left} logs, a replay each (seconds): run it in the background with its output to a file`);
    let n = 0;
    const records = logs.map(({ file, short, fx }) => {
      const k = kept.get(file);
      if (k) return k;
      progress(`resources: ${short} (${++n}/${left})`);
      return resourceRecord(data(), short, fx, { assume });
    });
    if (values.json) return records.map((r) => JSON.stringify(r)).join("\n");
    return resourcesView(data(), records, { operators, ...(top !== undefined ? { top } : {}) });
  },
});
