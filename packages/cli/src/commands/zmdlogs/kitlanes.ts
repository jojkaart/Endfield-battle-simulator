// `efsim zmdlogs kit-lanes --kit-buff owner:id[@op] … <fixture…|--all>`: `replay --against-lanes`' summary over many
// fights, one replay per fight for every buff named, with each differing end's span read by damage (round 32, the
// round-33-arcane report points 1 and 3; packages/logs/src/kitlanes.ts kitLanesView).

import { devFixtures, kitBuffKey, kitLanesView, operatorNamed, selectedFiles } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "kit-lanes",
  replaying: true,
  usage: `  efsim zmdlogs kit-lanes --kit-buff owner:id[@op] <fixture…|--all>  replay --kit-buff … --against-lanes'
                                          summary over many fights (one replay a fight for every --kit-buff, the
                                          logs without a holder in the team left out): per fight the pairs, the
                                          unpaired runs and windows, the ends that differ and, over each differing
                                          span, the holder's hits by damage (on past the log's listing: the
                                          export's gap, not the game's end); then the totals per buff (--verbose
                                          every pair; ~15 s a fight)
`,
  // Declared as zmdlogs' shared one (sharedOptions refuses a name declared otherwise).
  options: { "kit-buff": { type: "string", multiple: true, default: [] }, verbose: { type: "boolean", default: false } },
  run: ({ values: v, data, selection, assume, progress }) => {
    const specs = v["kit-buff"].map((x) => {
      const [buff, at] = x.split("@") as [string, string | undefined];
      return `${kitBuffKey(data(), buff)}${at !== undefined ? `@${operatorNamed(data(), at)}` : ""}`;
    });
    if (!specs.length) throw new Error("zmdlogs kit-lanes takes --kit-buff owner:id[@op] (repeatable; efsim kit <operator> lists its buffs) and fixtures or --all");
    const logs = devFixtures({ ids: selectedFiles(selection, "kit-lanes") });
    return kitLanesView(data(), logs, specs, { assume, verbose: v.verbose === true, progress });
  },
});
