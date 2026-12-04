// `efsim zmdlogs bursts`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { burstsView, devFixtures } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const bursts = subcommand({
  name: "bursts",
  replaying: true,
  usage: `  efsim zmdlogs bursts <fixture…|--all>   Each Arts Burst, logged against the check's replay (paired as the check
                                          pairs them, the offset; log only with the reason; replay only), each
                                          side's likely cause (the operator's latest inflicting hit at least the
                                          burst delay of world time before) and the time stops between; counts per
                                          operator (--all: every verified and pending development log)
                [--operator <op>] [--from s] [--to s]  Only these operators' bursts; this window
`,
  // --all, --from, --to as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, from: { type: "string" }, to: { type: "string" } },
  run: ({ values, args, data, assume, operators, progress }) => {
    const seconds = (v: string | undefined, name: "from" | "to") => {
      if (v === undefined) return {};
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`--${name} takes seconds`);
      return { [name]: x * 1000 };
    };
    const named = args;
    if (!named.length && !values.all) throw new Error("zmdlogs bursts takes fixtures (ids such as 0c14) or --all (every verified and pending development log; --operator op, --from s, --to s)");
    if (named.length && values.all) throw new Error("zmdlogs bursts: fixtures or --all, not both");
    // With --operator, only the logs whose team has one of them.
    const logs = devFixtures(named.length ? { ids: named } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
    return burstsView(data(), logs, { operators, ...seconds(values.from, "from"), ...seconds(values.to, "to"), assume, progress });
  },
});

export default bursts;
