// `efsim zmdlogs gates`: per operator, each logged cast against the kit's time gates in the replay (the cast lock of
// the operator's previous cast, a chain step's window, the cooldown, a combo's window) and the combo windows no logged
// press used (round 43, cast lengths and time gates; packages/logs/src/gatesview.ts). Round 44 (the round-43-time-gates
// report point 3): each log's cast rows are read from measure's kept answers where it has them at this code and
// readings (packages/cli/src/measured.ts), the rest replayed; the combo windows take a traced replay, so they come
// from the replayed logs only (--fresh: every log's).

import { devFixtures, gateRows, gatesView, type GateRow, type GateRows } from "@efsim/logs";
import { measuredRecords, replaysLeft } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs gates takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs gates: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

export default subcommand({
  name: "gates",
  replaying: true,
  usage: `  efsim zmdlogs gates <fixture…|--all>    Per operator, each logged cast against the kit's time gates in the
                                          replay: the lock its previous cast set (the slack: the cast's frame less
                                          the frame the kit allows; negative: early, the kit's lock too long or the
                                          placement) by previous skill → skill, the cooldown slack per skill, the
                                          combo presses with the window shut and the windows no logged press used
                                          (by source); then the early presses (development logs only; measure's
                                          "time gates" line counts every log, the hold-outs as one aggregate). A
                                          log measure kept the rows of at this code and readings is read from its
                                          answers (seconds after \`npm run measure\`), its combo windows left out
                [--operator <op>] [--list n] [--fresh]  Only these operators / at most n early presses listed
                                          (default 40) / replay every log (its combo windows too), measure's
                                          kept rows unread
`,
  options: { list: { type: "string" }, fresh: { type: "boolean", default: false } },
  replays: ({ values, args, assume, operators, selection }) => replaysLeft("gates", selected(args, selection.all === true, operators).map((d) => d.file), assume, { fresh: values.fresh }),
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const list = values.list !== undefined ? Number(values.list) : 40;
    if (!Number.isInteger(list) || list < 0) throw new Error("--list takes a count");
    const logs = selected(args, selection.all === true, operators);
    const { kept, line } = await measuredRecords<readonly GateRow[]>("gates", logs.map((d) => d.file), assume, { fresh: values.fresh });
    if (line) progress(line);
    const left = logs.filter((d) => !kept.has(d.file)).length;
    if (selection.all && left) progress(`zmdlogs gates --all: ${left} logs, a replay each (seconds): run it in the background with its output to a file`);
    let n = 0;
    const rows = logs.map(({ file, short, fx }): GateRows => {
      const k = kept.get(file);
      if (k) return { rows: k, windows: [] };
      progress(`gates: ${short} (${++n}/${left})`);
      return gateRows(data(), short, fx, { windows: true, assume });
    });
    const view = gatesView(data(), rows, { list, operator: operators });
    return kept.size ? `${view}\n\nCombo windows: from the ${left} replayed log(s) only; measure's rows of the other ${kept.size} keep none (--fresh replays every log for them).` : view;
  },
});
