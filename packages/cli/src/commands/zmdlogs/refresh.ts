// `efsim zmdlogs refresh`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { rawDir, refreshFromDetail } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const refresh = subcommand({
  name: "refresh",
  replaying: false,
  usage: `  efsim zmdlogs refresh <fixture.json>    Add what the battle's detail records that an older import lacks
                                          (casts without damage, each hit's Stagger and its credited skill,
                                          buff effects' giver and start): from the raw cache, else fetched
                                          once; writes nothing when the detail's hits differ from the fixture's
                [--detail file]           Use an already downloaded /api/battles/<id> response
`,
  // --detail as zmdlogs' shared ones (other views read them too).
  options: { detail: { type: "string" } },
  run: async ({ values, args, usage }) => {
    const [arg] = args;
    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    if (args.length !== 1 || !arg) throw new Error(refusal);
    const r = await refreshFromDetail(arg, values.detail !== undefined ? { detailFile: values.detail } : {});
    if (r.fetched) process.stderr.write(`fetched the detail once from zmdlogs.com; cached in ${rawDir()}\n`);
    const parser = r.parserVersion !== undefined ? `; ZMDLogs now parses it with ${r.parserVersion}` : "";
    const kept = r.keptUnquantified ? `; ${r.keptUnquantified} hit(s) keep their unquantified listing (the detail no longer marks it unvalued)` : "";
    return `${arg}: ${r.casts} cast(s), ${r.poise} hit(s) with Stagger; added ${r.added.length ? r.added.join(", ") : "nothing"}${parser}${kept}`;
  },
});

export default refresh;
