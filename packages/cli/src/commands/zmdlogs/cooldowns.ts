// `efsim zmdlogs cooldowns`: every pair of an operator's consecutive casts of one skill, with its slack and context
// (round 25, the cooldowns report point 1; packages/logs/src/cooldownsview.ts).

import { cooldownPairs, cooldownsView, devFixtures } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const KINDS = ["basic", "battle", "combo", "ultimate"];

export default subcommand({
  name: "cooldowns",
  replaying: true,
  usage: `  efsim zmdlogs cooldowns <fixture…|--all>  Each pair of an operator's consecutive casts of one skill in the
                                          replay: the gap, the cooldown the first set, how far its ready frame moved
                                          since and what last set it, as the engine recorded it (a cooldown group's
                                          cast, a trigger's cooldown action, a combo rate's change:
                                          TimelineState.readySets, cooldownSetters), the slack (negative: a
                                          COOLDOWN line), whether the first fell inside
                                          another's stop or slow-down and the stops between; per operator and skill
                                          the smallest slacks, per slack bucket how many: a cooldown lead's baseline
                                          (seconds per log)
                [--operator <op>] [--cast-kind <k,…>] [--within s]  Only these operators / cast kinds (basic, battle,
                                          combo, ultimate; combo by default) / list the pairs with a slack of at most s
                                          (the summaries count every pair)
`,
  options: {
    "cast-kind": { type: "string" },
    within: { type: "string" },
  },
  run: ({ values, args, data, assume, operators, selection, progress }) => {
    const kinds = values["cast-kind"]?.split(",").filter(Boolean) ?? ["combo"];
    for (const k of kinds) if (!KINDS.includes(k)) throw new Error(`--cast-kind takes ${KINDS.join(", ")} (got ${k})`);
    const within = values.within !== undefined ? Number(values.within) : undefined;
    if (within !== undefined && !Number.isFinite(within)) throw new Error("--within takes seconds");
    if (!args.length && !selection.all) throw new Error("zmdlogs cooldowns takes fixtures (ids such as 3f78) or --all");
    if (args.length && selection.all) throw new Error("zmdlogs cooldowns: fixtures or --all, not both");
    const logs = devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
    if (selection.all) progress(`zmdlogs cooldowns --all: ${logs.length} logs, a replay each (seconds): run it in the background with its output to a file`);
    const pairs = logs.flatMap(({ short, fx }, i) => {
      progress(`cooldowns: ${short} (${i + 1}/${logs.length})`);
      return cooldownPairs(data(), short, fx, { kinds, operators, assume });
    });
    return cooldownsView(data(), pairs, within !== undefined ? { within } : {});
  },
});
