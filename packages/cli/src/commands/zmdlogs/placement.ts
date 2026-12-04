// `efsim zmdlogs placement`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { placementView, devFixtures } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const placement = subcommand({
  name: "placement",
  replaying: false,
  usage: `  efsim zmdlogs placement <fixture…|--all> What the placement's passes leave: ultimates whose time stops still
                                          overlap after the in-turn rule, and the casts a third pass would move
                                          (the placement isn't a fixed point there: logcasts.ts placeHits)
                [--choices]               Under each overlap, what the in-turn rule decided for both casts and the
                                          checks of the start it tried (Placement.inTurn)
`,
  // --all, --choices as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, choices: { type: "boolean", default: false } },
  run: ({ values, args, data, progress }) => {
    const named = args;
    if (!named.length && !values.all) throw new Error("zmdlogs placement takes fixtures (ids such as 0c14) or --all (every verified and pending development log)");
    if (named.length && values.all) throw new Error("zmdlogs placement: fixtures or --all, not both");
    return placementView(data(), devFixtures(named.length ? { ids: named } : {}), { progress, rules: values.choices });
  },
});

export default placement;
