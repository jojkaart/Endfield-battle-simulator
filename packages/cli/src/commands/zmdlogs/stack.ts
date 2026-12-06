// `efsim zmdlogs stack`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { stackView, devFixtures, operatorNamed } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const stack = subcommand({
  name: "stack",
  replaying: true,
  usage: `  efsim zmdlogs stack <owner:stack> <fixture…|--all>  A kit stack's value at each cast the replay made (its
                                          owner's): before the cast's frame → just before the owner's next cast,
                                          with the changes between and their steps ({…}: a row that changed
                                          nothing, the changes on the next cast's frame: a late use-up, where none
                                          is a lost one; {path: …}: the cast's jumps, from its JUMPDROP / BOTHPATHS
                                          records, where its consumer of the stack sits on a part they skip); then
                                          a count per skill and value before (--all: every development log with
                                          the owner)
                [--at-cast <regex>]       Instead: the casts whose made skill matches, any operator's (the casts
                                          that read or spend it: a combo's conversion)
`,
  // --all as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, "at-cast": { type: "string" } },
  run: ({ values, args, data, assume, progress }) => {
    // `--trace-stack owner:stack`, the owner by id or name.
    const stackSpec = (x: string) => {
      const i = x.lastIndexOf(":");
      if (i <= 0) throw new Error(`--trace-stack ${x}: takes owner:stack (efsim kit <operator> lists its stacks)`);
      return `${operatorNamed(data(), x.slice(0, i))}:${x.slice(i + 1)}`;
    };
    const [spec, ...named] = args;
    if (spec === undefined || (!named.length && !values.all)) throw new Error("zmdlogs stack takes owner:stack (efsim kit <operator> lists its stacks), then fixtures or --all (--at-cast <regex>, --assume id=reading)");
    if (named.length && values.all) throw new Error("zmdlogs stack: fixtures or --all, not both");
    const [owner, stack] = stackSpec(spec).split(/:(?=[^:]*$)/) as [string, string];
    const logs = devFixtures(named.length ? { ids: named } : { withAllOperators: [owner] });
    return stackView(data(), logs, owner, stack, { ...(values["at-cast"] !== undefined ? { skill: new RegExp(values["at-cast"]) } : {}), assume, progress });
  },
});

export default stack;
