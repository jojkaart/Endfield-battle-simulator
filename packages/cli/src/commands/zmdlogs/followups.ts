// `efsim zmdlogs followups`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { devFixtures, followUpRecords, followUpsView } from "@efsim/logs";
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
                [--json]                  Instead: a JSON line per triggered landing and per log-only hit, with its
                                          fight (followupsview.ts FollowUpRecord: fight, dir, side paired |
                                          replay-only | log-only, trigger, operator, hitId, skillId, t, firedAt,
                                          event, logged {t, event, value}, offset, loggedEvent, damage; a log-only
                                          hit: t, event, value, nearest {t, trigger}, refusals); times in ms
`,
  options: { trigger: { type: "string" }, json: { type: "boolean", default: false } },
  run: ({ values, args, data, operators, selection, assume, progress }) => {
    const named = args;
    if (operators.length !== 1) throw new Error("zmdlogs followups takes one --operator <op> (an id, its name or part of the id), then fixtures or --all (--trigger <regex>, --assume id=reading, --kit)");
    if (!named.length && !selection.all) throw new Error("zmdlogs followups takes fixtures (ids such as d4fb) or --all");
    if (named.length && selection.all) throw new Error("zmdlogs followups: fixtures or --all, not both");
    const op = operators[0] as string;
    const logs = devFixtures(named.length ? { ids: [...named] } : { withAllOperators: [op] });
    const opts = { ...(values.trigger !== undefined ? { trigger: new RegExp(values.trigger) } : {}), assume, progress };
    if (values.json) return followUpRecords(data(), logs, op, opts).map((r) => JSON.stringify(r)).join("\n");
    return followUpsView(data(), logs, op, opts);
  },
});

export default followups;
