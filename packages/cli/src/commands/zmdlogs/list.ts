// `efsim zmdlogs list`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { devFixtures, keptReplaySeconds, type LogDir } from "@efsim/logs";
import { table } from "../../format.ts";
import { formatLogList, logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

/**
 * `zmdlogs list --costs`: each development log's replay seconds from measure's kept answers (logs measuredrecords.ts keptReplaySeconds: this
 * tree's code, else HEAD's, else main's), cheapest first, "?" where none keeps it; `maxSeconds`: only the logs kept
 * at most that (a unit test's fixture). Round 50, the round-48-views-and-records report point 3.
 */
export function costsView(opts: { readonly withAllOperators?: readonly string[]; readonly dirs?: readonly LogDir[]; readonly maxSeconds?: number } = {}): string {
  const fixtures = devFixtures({ ...(opts.dirs ? { dirs: opts.dirs } : {}), ...(opts.withAllOperators?.length ? { withAllOperators: opts.withAllOperators } : {}) });
  const kept = keptReplaySeconds(fixtures.map((f) => f.file));
  const rows = fixtures
    .map((f) => ({ f, c: kept.get(f.file) }))
    .filter((r) => opts.maxSeconds === undefined || (r.c !== undefined && r.c.seconds <= opts.maxSeconds))
    .sort((a, b) => (a.c?.seconds ?? Infinity) - (b.c?.seconds ?? Infinity));
  const unknown = rows.filter((r) => !r.c).length;
  return [
    `${rows.length} development log(s)${opts.maxSeconds !== undefined ? ` kept at most ${opts.maxSeconds} s` : ""}: the replay seconds measure's worker took (its kept answers, nothing replayed; a test's replay pays about that, more under load)${unknown ? `; ${unknown} "?": no kept answer at this tree's, HEAD's or main's code (\`npm run measure\` keeps them)` : ""}:`,
    table(["file", "dir", "replay", "measured at"], rows.map(({ f, c }) => [f.short, f.dir, c ? `${c.seconds.toFixed(1)} s` : "?", c?.at ?? "-"])),
  ].join("\n");
}

const list = subcommand({
  name: "list",
  replaying: false,
  usage: `  efsim zmdlogs list                      The development logs (never a hold-out): file, team with potentials,
                                          enemy, hits, casts, length; the safe start of any scan over the logs
                [--with <operator>]       Only logs whose team has it (id or part of the name; repeatable: all of them)
                [--dir <dir>] [--json]    Only verified, pending or multi (repeatable); everything as JSON
                [--ids]                   Each operator's id and weapon name too (efsim find <name> for one)
                [--costs]                 Each log's replay seconds from measure's kept answers (this tree's code,
                                          else HEAD's or main's; "?": none), cheapest first: a unit test's fixture
                [--max-seconds n]         With --costs: only the logs kept at most n s
`,
  options: { with: { type: "string", multiple: true, default: [] }, dir: { type: "string", multiple: true, default: [] }, json: { type: "boolean", default: false }, ids: { type: "boolean", default: false }, costs: { type: "boolean", default: false }, "max-seconds": { type: "string" } },
  run: ({ values, args, data }) => {
    if (args.length) throw new Error("zmdlogs list takes no argument (--with <operator>, --dir <dir>, --json, --ids, --costs, --max-seconds n)");
    const dirs = logDirs(values.dir);
    const max = values["max-seconds"] === undefined ? undefined : Number(values["max-seconds"]);
    if (max !== undefined && !(max > 0)) throw new Error("--max-seconds takes a number of seconds above 0");
    if (values.costs || max !== undefined) return costsView({ withAllOperators: values.with, ...(dirs ? { dirs } : {}), ...(max !== undefined ? { maxSeconds: max } : {}) });
    return formatLogList(data(), { withAllOperators: values.with, ...(dirs ? { dirs } : {}), json: values.json, ids: values.ids });
  },
});

export default list;
