// `efsim zmdlogs gates`: per operator, each logged cast against the kit's time gates in the replay (the cast lock of
// the operator's previous cast, a chain step's window, the cooldown, a combo's window) and the combo windows no logged
// press used (round 43, cast lengths and time gates; packages/logs/src/gatesview.ts).

import { devFixtures, gateRows, gatesView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "gates",
  replaying: true,
  usage: `  efsim zmdlogs gates <fixture…|--all>    Per operator, each logged cast against the kit's time gates in the
                                          replay: the lock its previous cast set (the slack: the cast's frame less
                                          the frame the kit allows; negative: early, the kit's lock too long or the
                                          placement) by previous skill → skill, the cooldown slack per skill, the
                                          combo presses with the window shut and the windows no logged press used
                                          (by source); then the early presses (development logs only; measure's
                                          "time gates" line counts every log, the hold-outs as one aggregate)
                [--operator <op>] [--list n]  Only these operators / at most n early presses listed (default 40)
`,
  options: { list: { type: "string" } },
  run: ({ values, args, data, assume, operators, selection, progress }) => {
    if (!args.length && !selection.all) throw new Error("zmdlogs gates takes fixtures (ids such as 3f78) or --all");
    if (args.length && selection.all) throw new Error("zmdlogs gates: fixtures or --all, not both");
    const list = values.list !== undefined ? Number(values.list) : 40;
    if (!Number.isInteger(list) || list < 0) throw new Error("--list takes a count");
    const logs = devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
    if (selection.all) progress(`zmdlogs gates --all: ${logs.length} logs, a replay each (seconds): run it in the background with its output to a file`);
    const rows = logs.map(({ short, fx }, i) => {
      progress(`gates: ${short} (${i + 1}/${logs.length})`);
      return gateRows(data(), short, fx, { windows: true, assume });
    });
    return gatesView(data(), rows, { list, operator: operators });
  },
});
