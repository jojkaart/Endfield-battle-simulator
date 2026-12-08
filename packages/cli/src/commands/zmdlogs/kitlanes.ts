// `efsim zmdlogs kit-lanes --kit-buff owner:id[@op] … <fixture…|--all>`: `replay --against-lanes`' summary over many
// fights, one replay per fight for every buff named, with each differing end's span read by damage (round 32, the
// round-33-arcane report points 1 and 3; packages/logs/src/kitlanes.ts kitLanesView). Round 66 (the
// backlog-after-round-64 point 2): a fight measure kept the damage sides of (MeasuredRecords.damageSides) at this code
// and readings is read from its answers, or a commit's with --kept-from, the rest replayed (--fresh: every one).

import { devFixtures, kitBuffKey, kitLanesView, operatorNamed, selectedFiles } from "@efsim/logs";
import { measuredRecords, replaysLeft } from "../../measured.ts";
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
                                          every pair; ~15 s a fight, a fight measure kept the damage sides of at
                                          this code and readings read from its answers: after \`npm run measure\`,
                                          --all takes seconds)
                [--kept-from <ref>] [--fresh]  The damage sides measure kept at that commit's code (\`npm run measure
                                          -- --at <ref>\` keeps them), nothing replayed, the logs it lacks left out /
                                          replay every log, the kept records unread
`,
  // Declared as zmdlogs' shared one (sharedOptions refuses a name declared otherwise).
  options: { "kit-buff": { type: "string", multiple: true, default: [] }, verbose: { type: "boolean", default: false }, fresh: { type: "boolean", default: false }, "kept-from": { type: "string" } },
  // The selected logs measure kept no damage sides for (counted before the holders are known: a log without one is
  // counted though the run skips it).
  replays: async ({ values, assume, selection }) => replaysLeft("damageSides", devFixtures({ ids: selectedFiles(selection, "kit-lanes") }).map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] }),
  run: ({ values: v, data, selection, assume, progress }) => {
    const specs = v["kit-buff"].map((x) => {
      const [buff, at] = x.split("@") as [string, string | undefined];
      return `${kitBuffKey(data(), buff)}${at !== undefined ? `@${operatorNamed(data(), at)}` : ""}`;
    });
    if (!specs.length) throw new Error("zmdlogs kit-lanes takes --kit-buff owner:id[@op] (repeatable; efsim kit <operator> lists its buffs) and fixtures or --all");
    const every = devFixtures({ ids: selectedFiles(selection, "kit-lanes") });
    const { kept, line } = measuredRecords("damageSides", every.map((d) => d.file), assume, { fresh: v.fresh, keptFrom: v["kept-from"] });
    if (line) progress(line);
    // With --kept-from a log that commit's code kept no record for is left out (the kept line says how many).
    const logs = v["kept-from"] !== undefined ? every.filter((d) => kept.has(d.file)) : every;
    return kitLanesView(data(), logs, specs, { assume, verbose: v.verbose === true, progress, kept: (d) => kept.get(d.file) });
  },
});
