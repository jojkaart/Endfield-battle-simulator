// `efsim zmdlogs gating --kit-buff owner:id <fixture…|--all> [--long]`: a gating buff's windows against the casts it
// allows and shuts, each bound with the holds before it by kind (round 54, the round-53-laevatain report point 4;
// packages/logs/src/gatingview.ts).

import { devFixtures, gatingView, kitBuffKey, selectedFiles } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "gating",
  replaying: true,
  usage: `  efsim zmdlogs gating --kit-buff owner:id <fixture…|--all>  A buff an owner's skills' availability reads
                                          (Twilight: her enhanced skills need it, her plain ones are shut by it):
                                          per replayed window the last cast that needed it and the first it shut
                                          after, each with the holds the replay put on its expiry before it by
                                          kind (own skills by id, others' ultimates, others' casts, hidden holds)
                                          and its own clock there; the two bracket the kit's duration, against
                                          the kit's (the logs without the owner left out)
                [--long]                  Run the buff 600 s (ReplayProbe.buffSeconds), so no early end of the
                                          kit's cuts a later hold off its trace (no kit edit)
`,
  // --kit-buff as zmdlogs' shared one (sharedOptions refuses a name declared otherwise).
  options: { "kit-buff": { type: "string", multiple: true, default: [] }, long: { type: "boolean", default: false } },
  run: ({ values: v, data, selection, assume, progress }) => {
    const [spec, ...more] = v["kit-buff"];
    if (spec === undefined || more.length) throw new Error("zmdlogs gating takes one --kit-buff owner:id (efsim kit <operator> lists its buffs) and fixtures or --all");
    const [owner, buff] = kitBuffKey(data(), spec).split(/:(?=[^:]*$)/) as [string, string];
    const logs = devFixtures({ ids: selectedFiles(selection, "gating") });
    return gatingView(data(), logs, owner, buff, { long: v.long === true, assume, progress });
  },
});
