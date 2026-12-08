// `efsim zmdlogs clock`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.
// Round 66 (the backlog-after-round-64 point 2): --by-damage reads measure's kept damage sides (MeasuredRecords.damageSides)
// where it has them at this code and readings, or a commit's with --kept-from, the rest replayed (--fresh: every one).

import { kitBuffKey, clockView, damageClockView, devFixtures } from "@efsim/logs";
import { measuredRecords, replaysLeft } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The --kept-from / --fresh problem of a run (they go with --by-damage), else null. */
function keptProblem(values: { readonly "by-damage": boolean; readonly fresh: boolean; readonly "kept-from"?: string | undefined }): string | null {
  return (values["kept-from"] !== undefined || values.fresh) && !values["by-damage"] ? "zmdlogs clock --kept-from and --fresh go with --by-damage (measure keeps the damage sides, not the plain clock's traces)" : null;
}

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
                                          first-off hits by cast kind ("next skill ends it"); --verbose each hit;
                                          a log measure kept the damage sides of at this code and readings is read
                                          from its answers (after \`npm run measure\`, seconds a log)
                [--kept-from <ref>] [--fresh]  With --by-damage: the damage sides measure kept at that commit's code
                                          (\`npm run measure -- --at <ref>\` keeps them), nothing replayed, the logs
                                          it lacks left out / replay every log, the kept records unread
                [--assume <id>=<reading>] The check's replay under another reading
`,
  // --kit-buff, --verbose as zmdlogs' shared ones (other views read them too).
  options: { "by-damage": { type: "boolean", default: false }, "kit-buff": { type: "string", multiple: true, default: [] }, verbose: { type: "boolean", default: false }, fresh: { type: "boolean", default: false }, "kept-from": { type: "string" } },
  // The fixtures named: with --by-damage only those measure kept no damage sides for. The default selection (every log
  // with the owner, which needs the kit buff's name resolved) takes no lock, as before: zmdlogs.ts judges it by the
  // fixtures named, none.
  replays: async ({ values, args, assume }) => {
    const problem = keptProblem(values);
    if (problem) throw new Error(problem);
    if (!values["by-damage"] || !args.length) return args.length;
    return replaysLeft("damageSides", devFixtures({ ids: [...args] }).map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] });
  },
  run: ({ values, args, data, assume, progress }) => {
    const problem = keptProblem(values);
    if (problem) throw new Error(problem);
    if (values["kit-buff"].length !== 1) throw new Error("zmdlogs clock takes one --kit-buff owner:id (efsim kit <operator> lists its buffs) and optional fixtures");
    const kitBuff = kitBuffKey(data(), values["kit-buff"][0] as string);
    const named = args;
    const every = devFixtures({ ...(named.length ? { ids: named } : { withAllOperators: [kitBuff.split(":")[0] as string] }) });
    if (!values["by-damage"]) return clockView(data(), every, kitBuff, assume);
    const { kept, line } = measuredRecords("damageSides", every.map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] });
    if (line) progress(line);
    // With --kept-from a log that commit's code kept no record for is left out (the kept line says how many).
    const logs = values["kept-from"] !== undefined ? every.filter((d) => kept.has(d.file)) : every;
    return damageClockView(data(), logs, kitBuff, { assume, verbose: values.verbose, progress, kept: (d) => kept.get(d.file) });
  },
});

export default clock;
