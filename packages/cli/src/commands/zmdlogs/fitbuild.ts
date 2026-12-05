// `efsim zmdlogs fit-build`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { fitBuildReport, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const fitBuild = subcommand({
  name: "fit-build",
  replaying: true,
  usage: `  efsim zmdlogs fit-build <fixture> --operator <op>  The build inputs the export omits or may have wrong, fitted:
                                          every attribute-node count, weapon level and food (or none) scored by the
                                          operator's clean hits (log and replay agree) within ±1; the evidence for a
                                          fixture's buildOverrides; at a cap level (20, 40, 60, 80) also the other
                                          promotion with every node count and weapon level (the export has none)
                [--top n] [--no-foods]    Candidates shown (default 8); without trying foods
                [--pairs]                 Also the wider space as single changes and pairs (potential, weapon skill
                                          levels, levels, gear swaps within the worn set, nodes) whose ATK gives
                                          the offset, with how many do: one constant, many explanations?
                [--levels]                Also the operator's level (each level row with its promotion) with every
                                          node count and weapon level: an export whose level is in doubt (99fb's
                                          Purrchena at level 1)
                [--skill-levels]          Also each skill group's level 1–12 as a single change (a roster entry
                                          without skill levels: the virtual Endministrator's assumed 12s, 1b17)
`,
  options: { top: { type: "string" }, "no-foods": { type: "boolean", default: false }, pairs: { type: "boolean", default: false }, levels: { type: "boolean", default: false }, "skill-levels": { type: "boolean", default: false } },
  run: ({ values, args, data, operators, assume }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg || operators.length !== 1) throw new Error("zmdlogs fit-build takes one fixture file and one --operator <op> (--top n, --no-foods)");
    return fitBuildReport(data(), readDevFixture(arg), operators[0] as string, { ...(values.top !== undefined ? { top: Number(values.top) } : {}), foods: !values["no-foods"], assume, pairs: values.pairs, levels: values.levels, skillLevels: values["skill-levels"] });
  },
});

export default fitBuild;
