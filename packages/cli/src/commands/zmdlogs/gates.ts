// `efsim zmdlogs gates`: per operator, each logged cast against the kit's time gates in the replay (the cast lock of
// the operator's previous cast, a chain step's window, the cooldown, a combo's window) and the combo windows no logged
// press used (round 43, cast lengths and time gates; packages/logs/src/gatesview.ts). Round 44 (the round-43-time-gates
// report point 3): each log's cast rows are read from measure's kept answers where it has them at this code and
// readings (packages/cli/src/measured.ts), the rest replayed; the combo windows take a traced replay, so they come
// from the replayed logs only (--fresh: every log's).

import { devFixtures, earliestRows, earliestView, gateRows, gatesView, OPENERS_SECONDS, pressOpeners, windowsInCooldownView, type GateRows } from "@efsim/logs";
import { allSelection, measuredRecords, replaysLeft } from "../../measured.ts";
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
                                          answers (seconds after \`npm run measure\`), its combo windows too
                                          (measured from round 46 on)
                [--operator <op>] [--list n] [--fresh]  Only these operators / at most n early presses listed
                                          (default 40) / replay every log (its combo windows too), measure's
                                          kept rows unread
                [--kept-from <ref>]               The rows measure kept at that commit's code (\`npm run measure --
                                          --at <ref>\` keeps them), nothing replayed: the logs it lacks are left
                                          out, counted on stderr; two codes' rows side by side without a replay
                [--openers [--openers-span s]]  With --operator: per combo press the replay found shut, what in the
                                          s before it (default 6) could have opened the window: the operator's
                                          window history there (an opening, its end, an event the cooldown kept
                                          out) and each refusal of its openCombo triggers (whose event, the
                                          condition that failed); "no candidate" where none; then the log's side,
                                          per openCombo trigger the logged hits in the span whose key shows its
                                          event (a burst, a reaction and the infliction it consumed, a physical
                                          status, a shatter), "none in the log", or "the log keys no such event"
                                          (an infliction, Vulnerable...) (a replay per log)
                [--by skill]              Per operator, the combo presses with their window open by pressing
                                          skill: how many, how many with an older icon up, and those by the
                                          least explained older icon's class (pressed, slow-down, cooldown,
                                          other: gatesview.ts OLDER_WHY), as combo-order.ts --by skill counts them
                [--windows-in-cooldown]  The combo window stretches whose every opening up to its press came
                                          inside the combo's cooldown (each opening's ready frame, GateWindow.ready;
                                          with --assume combo-window-cooldown=trigger: the default opens none):
                                          how many were pressed (the presses combo-window-cooldown \`shut\`
                                          finds shut), how many before the ready frame, how far before it the last
                                          opening came and how far after it the press; per operator, each stretch
                                          listed with --operator (kept answers: seconds after a measure)
                [--earliest [--list n]]  Per logged battle skill, combo, ultimate and finisher press, the earliest
                                          frame the replay's state let it start from (engine startsNow, walked back
                                          up to 20 s) and the gates that held it the frame before (cooldown, SP,
                                          energy, window, a kit condition, Stagger, its own action): per cue class
                                          and operator the delays' quartiles and the share past 2 s, the player
                                          model's calibration (docs/design/rules.md "The player model"); --list n:
                                          the n longest delays (default none). A replay per log, nothing kept (all
                                          logs: about 20 min of one thread, in the background)
`,
  options: { list: { type: "string" }, by: { type: "string" }, fresh: { type: "boolean", default: false }, "kept-from": { type: "string" }, openers: { type: "boolean", default: false }, "openers-span": { type: "string" }, "windows-in-cooldown": { type: "boolean", default: false }, earliest: { type: "boolean", default: false } },
  // --earliest replays every log it reads (no kept record).
  replays: async ({ values, args, assume, operators, selection }) => (values.earliest ? selected(args, selection.all === true, operators).length : replaysLeft("gates", selected(args, selection.all === true, operators).map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"] })),
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const list = values.list !== undefined ? Number(values.list) : 40;
    if (!Number.isInteger(list) || list < 0) throw new Error("--list takes a count");
    if (values.by !== undefined && values.by !== "skill") throw new Error("zmdlogs gates --by takes skill");
    const keptFrom = values["kept-from"];
    const all = selected(args, selection.all === true, operators);
    if (values.earliest) {
      if (keptFrom !== undefined) throw new Error("zmdlogs gates --earliest replays every log: measure keeps no earliest starts, so --kept-from has none to read");
      const rows = all.flatMap(({ short, fx }, i) => {
        progress(`gates --earliest: ${short} (${i + 1}/${all.length})`);
        return earliestRows(data(), short, fx, { assume });
      });
      return earliestView(data(), rows, { list: values.list !== undefined ? list : 0, operator: operators });
    }
    if (values.openers) {
      if (!operators.length) throw new Error("zmdlogs gates --openers takes --operator <op>");
      const seconds = values["openers-span"] !== undefined ? Number(values["openers-span"]) : OPENERS_SECONDS;
      if (!(seconds > 0)) throw new Error("--openers-span takes seconds");
      const lines = all.flatMap(({ short, fx }, i) => {
        progress(`gates --openers: ${short} (${i + 1}/${all.length})`);
        return pressOpeners(data(), short, fx, operators, { seconds, assume });
      });
      return [`Shut combo presses and what could have opened their window in the ${seconds} s before (the replay's window history and its openCombo triggers' refusals):`, ...(lines.length ? lines : ["  none: no press of theirs found its window shut"])].join("\n");
    }
    const from = { fresh: values.fresh, keptFrom, all: allSelection(selection.all === true, operators) };
    const { kept, line } = measuredRecords("gates", all.map((d) => d.file), assume, from);
    if (line) progress(line);
    // Each kept log's combo windows (measuredrecords.ts gateWindows: a worker from round 46 on keeps them).
    const keptWindows = measuredRecords("gateWindows", all.map((d) => d.file), assume, { ...from, quiet: true }).kept;
    // With --kept-from a log that commit's code kept no rows for is left out (keptLine says how many).
    const logs = keptFrom !== undefined ? all.filter((d) => kept.has(d.file)) : all;
    const left = logs.filter((d) => !kept.has(d.file)).length;
    if (selection.all && left) progress(`zmdlogs gates --all: ${left} logs, a replay each (seconds): run it in the background with its output to a file`);
    let n = 0;
    const rows = logs.map(({ file, short, fx }): GateRows => {
      const k = kept.get(file);
      if (k) return { rows: k, windows: keptWindows.get(file) ?? [] };
      progress(`gates: ${short} (${++n}/${left})`);
      return gateRows(data(), short, fx, { windows: true, assume });
    });
    if (values["windows-in-cooldown"]) return windowsInCooldownView(data(), rows, { operator: operators });
    const view = gatesView(data(), rows, { list, operator: operators, bySkill: values.by === "skill" });
    const noWindows = logs.filter((d) => kept.has(d.file) && !keptWindows.has(d.file)).length;
    return noWindows ? `${view}\n\nCombo windows: none from ${noWindows} log(s) whose rows were kept without them (measured by a worker, or at a commit, before round 46; --fresh replays every log for them).` : view;
  },
});
