// `efsim zmdlogs events <regex>`: a logged event's hits per cast over the development logs (round 50, the
// round-49-missed-hits report point 3; packages/logs eventsview.ts).

import { devFixtures, eventsView } from "@efsim/logs";
import { logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

const events = subcommand({
  name: "events",
  replaying: false,
  usage: `  efsim zmdlogs events <regex> [fixture…]  A logged event's hits grouped into casts per fight and operator, and
                                          hits per cast (n×casts), then every fight together (default: every
                                          verified and pending development log): does a skill's hit go unlogged at
                                          the same place in its casts across fights? The log only, no lock
                [--gap ms]                A gap over ms between an operator's matching hits starts a cast (1000)
                [--operator <op>]         Only these operators' hits (repeatable)
                [--listed <regex>]        Also per fight whether and on how many hits the listing names a buff
                                          (an export gap, or a buff never on)
`,
  // --dir, --operator as zmdlogs' shared ones (other views read them too).
  options: { dir: { type: "string", multiple: true, default: [] }, gap: { type: "string" }, listed: { type: "string" } },
  run: ({ values, args, data, operators }) => {
    const [re, ...ids] = args;
    if (re === undefined) throw new Error("zmdlogs events takes an event regex (and optional fixtures): zmdlogs events tangtang_normal_skill");
    const gap = values.gap === undefined ? undefined : Number(values.gap);
    if (gap !== undefined && !(gap >= 0)) throw new Error("--gap takes a number of ms (0 or more)");
    const dirs = logDirs(values.dir);
    const logs = devFixtures({ ...(ids.length ? { ids } : {}), ...(dirs ? { dirs } : {}) });
    const d = data();
    return eventsView((op) => d.operators[op]?.name ?? op, logs, new RegExp(re), { ...(gap !== undefined ? { gapMs: gap } : {}), ...(operators.length ? { operators } : {}), ...(values.listed !== undefined ? { listed: new RegExp(values.listed) } : {}) });
  },
});

export default events;
