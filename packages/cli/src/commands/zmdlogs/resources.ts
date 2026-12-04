// `efsim zmdlogs resources`: per operator over development logs, whether the replay's own SP and ultimate energy allow
// the logged casts, and the least gain over the presses that bounds a gain from above (round 43, resources;
// packages/logs/src/resourcesview.ts).

import { devFixtures, resourceRecord, resourcesView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "resources",
  replaying: true,
  usage: `  efsim zmdlogs resources <fixture…|--all>  Per operator: the logged casts the replay's team SP couldn't pay
                                          (TOPUP) by caster and skill kind, and the SP income by source; each made
                                          ultimate's energy gain since the operator's previous one against its cost
                                          (later ones short, by how much; the least and median gain/cost: an upper
                                          bound on a gain; first ultimates apart), the short presses with their gain
                                          by source, energy SKIPs, casts against the kit's state (seconds per log)
                [--operator <op>] [--top n] [--json]  Only these operators / list n short presses (20) / each
                                          fight's record as a JSON line (ResourceRecord: TOPUP casts, SP income,
                                          ultimates, SKIPs, forced casts), for a tabulation without another replay
`,
  options: {
    top: { type: "string" },
    json: { type: "boolean", default: false },
  },
  run: ({ values, args, data, assume, operators, selection, progress }) => {
    const top = values.top !== undefined ? Number(values.top) : undefined;
    if (top !== undefined && !(Number.isInteger(top) && top >= 0)) throw new Error("--top takes a count");
    if (!args.length && !selection.all) throw new Error("zmdlogs resources takes fixtures (ids such as 3f78) or --all");
    if (args.length && selection.all) throw new Error("zmdlogs resources: fixtures or --all, not both");
    const logs = devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
    if (selection.all) progress(`zmdlogs resources --all: ${logs.length} logs, a replay each (seconds): run it in the background with its output to a file`);
    const records = logs.map(({ short, fx }, i) => {
      progress(`resources: ${short} (${i + 1}/${logs.length})`);
      return resourceRecord(data(), short, fx, { assume });
    });
    if (values.json) return records.map((r) => JSON.stringify(r)).join("\n");
    return resourcesView(data(), records, { operators, ...(top !== undefined ? { top } : {}) });
  },
});
