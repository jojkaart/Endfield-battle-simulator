// `efsim zmdlogs list`: moved from commands/zmdlogs.ts (round 35, the backlog-after-round-34 point 1), its usage and output the same.

import { devFixtures, keptReplaySeconds, type KeptCost, type LogDir } from "@efsim/logs";
import { table } from "../../format.ts";
import { formatLogList, logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

/**
 * `zmdlogs list --costs`: each development log's replay seconds from measure's kept answers (logs measuredrecords.ts keptReplaySeconds: this
 * tree's code, else HEAD's, else main's), cheapest first, "?" where none keeps it; `maxSeconds`: only the logs kept
 * at most that (a unit test's fixture). Round 50, the round-48-views-and-records report point 3. `unaided`: each
 * log's unaided run seconds beside them (measure --unaided's kept runs, the same codes), and their sums (round 71,
 * the round-70-measure-records report point 6: an unaided-only measure's estimate had been a factor of the checks').
 */
export function costsView(opts: { readonly withAllOperators?: readonly string[]; readonly dirs?: readonly LogDir[]; readonly maxSeconds?: number; readonly unaided?: boolean } = {}): string {
  const fixtures = devFixtures({ ...(opts.dirs ? { dirs: opts.dirs } : {}), ...(opts.withAllOperators?.length ? { withAllOperators: opts.withAllOperators } : {}) });
  const kept = keptReplaySeconds(fixtures.map((f) => f.file));
  const unaided = opts.unaided ? keptReplaySeconds(fixtures.map((f) => f.file), {}, { job: "unaided" }) : undefined;
  const rows = fixtures
    .map((f) => ({ f, c: kept.get(f.file) }))
    .filter((r) => opts.maxSeconds === undefined || (r.c !== undefined && r.c.seconds <= opts.maxSeconds))
    .sort((a, b) => (a.c?.seconds ?? Infinity) - (b.c?.seconds ?? Infinity));
  const unknown = rows.filter((r) => !r.c).length;
  const head = `${rows.length} development log(s)${opts.maxSeconds !== undefined ? ` kept at most ${opts.maxSeconds} s` : ""}: the replay seconds measure's worker took (its kept answers, nothing replayed; a test's replay pays about that, more under load)${unknown ? `; ${unknown} "?": no kept answer at this tree's, HEAD's or main's code (\`npm run measure\` keeps them)` : ""}:`;
  const secs = (c: { readonly seconds: number } | undefined) => (c ? `${c.seconds.toFixed(1)} s` : "?");
  if (!unaided) return [head, table(["file", "dir", "replay", "measured at"], rows.map(({ f, c }) => [f.short, f.dir, secs(c), c?.at ?? "-"]))].join("\n");
  const both = rows.flatMap(({ f, c }) => (c && unaided.get(f.file) ? [[c.seconds, (unaided.get(f.file) as KeptCost).seconds] as const] : []));
  const sum = (i: 0 | 1) => both.reduce((s, b) => s + b[i], 0);
  return [
    head,
    table(["file", "dir", "replay", "measured at", "unaided", "measured at"], rows.map(({ f, c }) => [f.short, f.dir, secs(c), c?.at ?? "-", secs(unaided.get(f.file)), unaided.get(f.file)?.at ?? "-"])),
    `Unaided runs kept: ${unaided.size} of ${rows.length} (\`npm run measure -- --unaided\` keeps them); over the ${both.length} log(s) with both: ${sum(1).toFixed(0)} s unaided against ${sum(0).toFixed(0)} s of replay${sum(0) > 0 ? ` (×${(sum(1) / sum(0)).toFixed(2)})` : ""}`,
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
                [--unaided]               With --costs: each log's unaided run seconds too (measure --unaided's kept
                                          runs), and their sum against the replays'
`,
  options: { with: { type: "string", multiple: true, default: [] }, dir: { type: "string", multiple: true, default: [] }, json: { type: "boolean", default: false }, ids: { type: "boolean", default: false }, costs: { type: "boolean", default: false }, "max-seconds": { type: "string" }, unaided: { type: "boolean", default: false } },
  run: ({ values, args, data }) => {
    if (args.length) throw new Error("zmdlogs list takes no argument (--with <operator>, --dir <dir>, --json, --ids, --costs, --max-seconds n)");
    const dirs = logDirs(values.dir);
    const max = values["max-seconds"] === undefined ? undefined : Number(values["max-seconds"]);
    if (max !== undefined && !(max > 0)) throw new Error("--max-seconds takes a number of seconds above 0");
    if (values.unaided && !values.costs) throw new Error("--unaided goes with --costs (each log's kept unaided run seconds)");
    if (values.costs || max !== undefined) return costsView({ withAllOperators: values.with, ...(dirs ? { dirs } : {}), ...(max !== undefined ? { maxSeconds: max } : {}), unaided: values.unaided });
    return formatLogList(data(), { withAllOperators: values.with, ...(dirs ? { dirs } : {}), json: values.json, ids: values.ids });
  },
});

export default list;
