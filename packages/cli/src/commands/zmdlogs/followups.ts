// `efsim zmdlogs followups`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { devFixtures, followUpsView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const followups = subcommand({
  name: "followups",
  replaying: true,
  usage: `  efsim zmdlogs followups <fixture…|--all> --operator <op>  An operator's kit triggers' own landings (an entity's
                                          follow-ups, harasses, lasers) against the events that fired them: each
                                          landing's delay after its event, the logged hit it stands for (Δ) and
                                          the log's delay after the event's logged hit; the triggers' log-only
                                          hits with the nearest replay-only landing; per trigger the counts and
                                          medians (--all: every development log with the operator; --kit, --assume)
                [--trigger <regex>]       Only the triggers whose id matches
`,
  options: { trigger: { type: "string" } },
  run: ({ values, args, data, operators, selection, assume, progress }) => {
    const named = args;
    if (operators.length !== 1) throw new Error("zmdlogs followups takes one --operator <op> (an id, its name or part of the id), then fixtures or --all (--trigger <regex>, --assume id=reading, --kit)");
    if (!named.length && !selection.all) throw new Error("zmdlogs followups takes fixtures (ids such as d4fb) or --all");
    if (named.length && selection.all) throw new Error("zmdlogs followups: fixtures or --all, not both");
    const op = operators[0] as string;
    const logs = devFixtures(named.length ? { ids: [...named] } : { withAllOperators: [op] });
    return followUpsView(data(), logs, op, { ...(values.trigger !== undefined ? { trigger: new RegExp(values.trigger) } : {}), assume, progress });
  },
});

export default followups;
