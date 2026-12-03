// `efsim zmdlogs ends`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { endsView, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const ends = subcommand({
  name: "ends",
  replaying: false,
  usage: `  efsim zmdlogs ends <fixture>            Per logged moment, the runs of the listed buffs that end there together
                                          (a debuff's affixes once), how many of that side's runs go on across it
                                          ("all": a purge's shape; PURGE: loggedPurges' reading) and the moment
                                          spacing: did a buff end alone or with everything else?
                [--min n] [--side enemy|team]  Moments where at least n runs end (default 2); one side only
                [--at s]                  Instead: that moment's runs ending (each with its next unlisted moment),
                                          going on and starting, and the cast events within its grain
                [--from s] [--to s] [--operator <op>]  This window; runs from these sources only
`,
  // --side, --from and --to as zmdlogs' shared ones (totals, hits and others read them too).
  options: { at: { type: "string" }, min: { type: "string" }, side: { type: "string" }, from: { type: "string" }, to: { type: "string" } },
  run: ({ values, args, data, operators }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error("zmdlogs ends takes one fixture (a path or an id such as 6339; --at s, --min n, --side enemy|team, --from s, --to s, --operator op)");
    if (values.side !== undefined && values.side !== "enemy" && values.side !== "team") throw new Error("zmdlogs ends --side takes enemy or team");
    const num = (v: string | undefined, name: string, scale = 1) => {
      if (v === undefined) return undefined;
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`zmdlogs ends --${name} takes a number`);
      return x * scale;
    };
    const [at, min, from, to] = [num(values.at, "at", 1000), num(values.min, "min"), num(values.from, "from", 1000), num(values.to, "to", 1000)];
    return endsView(data(), readDevFixture(arg), { operators, ...(at !== undefined ? { at } : {}), ...(min !== undefined ? { min } : {}), ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}), ...(values.side !== undefined ? { side: values.side as "enemy" | "team" } : {}) });
  },
});

export default ends;
