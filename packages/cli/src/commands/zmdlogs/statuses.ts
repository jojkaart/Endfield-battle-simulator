// `efsim zmdlogs statuses`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { devFixtures, readDevFixture, statusesView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const statuses = subcommand({
  name: "statuses",
  replaying: true,
  usage: `  efsim zmdlogs statuses <fixture>        The replay's status record: each burst, reaction, consumption, physical
                                          status and Combustion tick with its operator, its target (in a fight
                                          read per target), its damage and the target's statuses after it; the
                                          replay's deaths between
                [--target n] [--operator <op>] [--from s] [--to s]  Only these targets (repeatable), operators, window
                [--inflictions]           Also each target's infliction (element×stacks) where a frame of kit
                                          landings changed it, with those landings (a stack's arrival)
  efsim zmdlogs statuses --controls <fixture…|--all>  Each control status the replay applied, whether it froze the
                                          enemy and to when (none on a control-immune one), every target's statuses
                                          at it, a count per fight: is there a freeze in these fights? (--all: a
                                          replay per log, minutes: in the background)
`,
  // --all, --from, --to as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, controls: { type: "boolean", default: false }, from: { type: "string" }, inflictions: { type: "boolean", default: false }, target: { type: "string", multiple: true, default: [] }, to: { type: "string" } },
  run: ({ values, args, data, assume, operators }) => {
    const [arg] = args;
    const seconds = (v: string | undefined, name: "from" | "to") => {
      if (v === undefined) return {};
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`--${name} takes seconds`);
      return { [name]: x * 1000 };
    };
    if (values.controls) {
      // Round 22 (the check-targets report point 2): is there a freeze in these fights? Over logs, one replay each.
      const named = args;
      if (!named.length && !values.all) throw new Error("zmdlogs statuses --controls takes fixtures (ids such as 6339) or --all (every verified and pending development log; --operator op, --from s, --to s, --assume id=reading)");
      if (named.length && values.all) throw new Error("zmdlogs statuses --controls: fixtures or --all, not both");
      if (values.inflictions || values.target.length) throw new Error("zmdlogs statuses --controls lists the control statuses alone (no --inflictions, --target)");
      const logs = devFixtures(named.length ? { ids: named } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
      if (values.all) process.stderr.write(`zmdlogs statuses --controls --all: ${logs.length} logs, a replay each (about 3 s): run it in the background with its output to a file\n`);
      return logs.map((d) => statusesView(data(), d.fx, { ...seconds(values.from, "from"), ...seconds(values.to, "to"), operators, assume, controls: true })).join("\n");
    }
    if (args.length !== 1 || !arg) throw new Error("zmdlogs statuses takes one fixture file (--target n, --operator op, --from s, --to s, --assume id=reading; --controls: several or --all)");
    const targets = values.target.map((x) => {
      const n = Number(x);
      if (!Number.isInteger(n) || n < 0) throw new Error(`zmdlogs statuses --target ${x}: a target number (0, 1, …: the T<n> of its lines)`);
      return n;
    });
    return statusesView(data(), readDevFixture(arg), { ...seconds(values.from, "from"), ...seconds(values.to, "to"), operators, assume, targets, inflictions: values.inflictions });
  },
});

export default statuses;
