// `efsim zmdlogs targets <fixture>`: a several-targets fight's targets as spans in time (round 31, the round-32-stages
// report point 3; packages/logs/src/targetsview.ts).

import { readDevFixture, targetsView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "targets",
  replaying: true,
  usage: `  efsim zmdlogs targets <fixture>         A fight read per target (several targets) as spans: per target of the
                                          check's assignment its first and last logged hit, its kill or none logged,
                                          its hits, their logged damage (and against the fixture's severalTargets.hp
                                          how far off: a killed target's hits sum to its HP), who dealt them, and
                                          against number-shielded targets whether
                                          its first hit broke a shield (each 20 team SP in the replay)
`,
  options: {},
  run: ({ args, data, assume }) => {
    if (args.length !== 1) throw new Error("zmdlogs targets takes one fixture (an id such as 6339; --assume id=reading)");
    return targetsView(data(), readDevFixture(args[0] as string), { assume });
  },
});
