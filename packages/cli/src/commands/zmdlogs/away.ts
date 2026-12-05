// `efsim zmdlogs away`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { awayEventsView, awayView, devFixtures, stretchedCastsView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const away = subcommand({
  name: "away",
  replaying: true,
  usage: `  efsim zmdlogs away <fixture…|--all>     Per away stretch (no logged hit for 6 s or more): the hold placement's
                                          clocks listed on both sides of it (team and enemy) with their asks, the
                                          hold placed inside it, each operator's basic step across it, and a
                                          verdict (pause: the clocks ask half its length or more; runs on: about
                                          nothing); a count over the logs (--assume: under another reading)
                [--casts] [--min s]       Instead: the casts whose own landings are logged further apart than their
                                          kit frames beyond others' stops between (default 0.8 s; a basic one's only
                                          across 2 s without a hit): a pause shorter than an away stretch shows as
                                          several operators' casts stretched by one length (2ca3; the fixture's pauses)
                [--events]                Instead: each stretch's logged cast events inside it, their offsets from
                                          its start and to its end, the hits either side (the log alone, nothing
                                          replayed; every raw record inside one: zmdlogs raw --from s --to s)
`,
  options: { casts: { type: "boolean", default: false }, min: { type: "string" }, events: { type: "boolean", default: false } },
  run: ({ values, args, data, selection, assume, progress }) => {
    const named = [...args];
    if (!named.length && !selection.all) throw new Error("zmdlogs away takes fixtures (ids such as 4d60) or --all (every verified and pending development log; --assume id=reading)");
    if (named.length && selection.all) throw new Error("zmdlogs away: fixtures or --all, not both");
    if (values.events) return awayEventsView(data(), devFixtures(named.length ? { ids: named } : {}));
    if (values.casts) return stretchedCastsView(data(), devFixtures(named.length ? { ids: named } : {}), { ...(values.min !== undefined ? { min: Number(values.min) } : {}), progress });
    return awayView(data(), devFixtures(named.length ? { ids: named } : {}), { assume, progress });
  },
});

export default away;
