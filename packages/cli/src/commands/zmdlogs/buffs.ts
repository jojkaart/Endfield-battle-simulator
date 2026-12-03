// `efsim zmdlogs buffs [fixture…]`: every listed game buff over the logs with what it stands for (packages/logs/src/
// query.ts buffsView), moved out of commands/zmdlogs.ts in round 33 (the backlog's point 1: the older views one per
// edit, their usage and output the same), with the zones each is read in (round 33, the round-35-order report
// point 3).

import { readFileSync } from "node:fs";
import { buffsView, devFixtures } from "@efsim/logs";
import { logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "buffs",
  replaying: false,
  usage: `  efsim zmdlogs buffs [fixture…]          Every listed game buff over the logs (default: every verified and pending
                                          development log) with the team kit buffs it stands for (gameBuff, loggedAs,
                                          affixes; or an engine status; or none), its sources, whose hits list it
                                          ("only on its source's own hits": a weapon's team buff), values; "reads":
                                          the zones its kit buffs' modifiers feed, "data": its own attributes in
                                          BuffData and their zones (a name can say ATK where the data says Heat DMG)
                [--buff <regex>] [--operator <op>]  Only buffs matching; only buffs from or of these operators
                [--fixtures-from <file>] [--dir multi]  Logs listed in a file; the multi-target logs instead
`,
  options: {
    buff: { type: "string", multiple: true, default: [] },
    "fixtures-from": { type: "string" },
    dir: { type: "string", multiple: true, default: [] },
  },
  run: ({ values, args, data, operators }) => {
    const from = values["fixtures-from"];
    const ids = [...args, ...(from !== undefined ? readFileSync(from, "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean) : [])];
    const dirs = logDirs(values.dir);
    const logs = devFixtures({ ...(ids.length ? { ids } : {}), ...(dirs ? { dirs } : {}) });
    if (values.buff.length > 1) throw new Error("zmdlogs buffs takes one --buff <regex>");
    return buffsView(data(), logs, { ...(values.buff[0] !== undefined ? { buff: new RegExp(values.buff[0]) } : {}), operators });
  },
});
