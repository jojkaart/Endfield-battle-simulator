// `efsim zmdlogs clock`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { kitBuffKey, clockView, damageClockView, devFixtures } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const clock = subcommand({
  name: "clock",
  replaying: true,
  usage: `  efsim zmdlogs clock --kit-buff owner:id [fixture…]  Each instance of a kit buff: the expiry the replay first
                                          gave it, its expiry on the replay's own clock (no hidden holds, no log
                                          ends) and how it ended there, how it ended in the check's replay, the
                                          log's run of it (since, last listed, next unlisted hit) and the last
                                          listed hit's lateness past the own expiry (real and world time); default
                                          every development log with the owner, then the lateness's spread
                [--by-damage]             Instead, for a buff no log lists: each instance's end read from its
                                          holder's hits' damage (the last hit that fits only with it, the first
                                          after that only without it) against the replay's end, each named by the
                                          holder's cast it belongs to (kind and skill, or its trigger), then the
                                          first-off hits by cast kind ("next skill ends it"); --verbose each hit
                [--assume <id>=<reading>] The check's replay under another reading
`,
  // --kit-buff, --verbose as zmdlogs' shared ones (other views read them too).
  options: { "by-damage": { type: "boolean", default: false }, "kit-buff": { type: "string", multiple: true, default: [] }, verbose: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, progress }) => {
    if (values["kit-buff"].length !== 1) throw new Error("zmdlogs clock takes one --kit-buff owner:id (efsim kit <operator> lists its buffs) and optional fixtures");
    const kitBuff = kitBuffKey(data(), values["kit-buff"][0] as string);
    const named = args;
    const logs = devFixtures({ ...(named.length ? { ids: named } : { withAllOperators: [kitBuff.split(":")[0] as string] }) });
    if (values["by-damage"]) return damageClockView(data(), logs, kitBuff, { assume, verbose: values.verbose, progress });
    return clockView(data(), logs, kitBuff, assume);
  },
});

export default clock;
