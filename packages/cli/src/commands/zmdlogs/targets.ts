// `efsim zmdlogs targets <fixture>`: a several-targets fight's targets as spans in time (round 31, the round-32-stages
// report point 3; packages/logs/src/targetsview.ts).

import { readDevFixture, targetsView } from "@efsim/logs";
import { parseAssume } from "../../assume.ts";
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
                [--against <id>=<r>]      Instead: the assignment under a reading against the plain one, its
                                          targets matched by a logged kill, else the nearest first and last hit (the
                                          ids label one assignment): each pair's damage, and the hits on another
                                          target than their matched one; another commit: scripts/cli-ab.ts
                [--carriers]              Instead: each enemy-side kit buff instance and the targets that carry it,
                                          those its applying landing reached (the replay's ids and the logged hits')
`,
  options: { against: { type: "string", multiple: true, default: [] }, carriers: { type: "boolean", default: false } },
  run: ({ args, data, assume, values }) => {
    if (args.length !== 1) throw new Error("zmdlogs targets takes one fixture (an id such as 6339; --assume id=reading)");
    const against = values.against.length ? parseAssume(data(), values.against) : {};
    return targetsView(data(), readDevFixture(args[0] as string), { assume, against, carriers: values.carriers });
  },
});
