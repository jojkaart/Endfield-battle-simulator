// `efsim zmdlogs holds`: the fight's hidden holds the replay places (packages/logs views.ts holdsView, holdsSteps,
// droppedView). A module of its own since round 30 (the backlog's point 1: the older views move here one by one, their
// usage and output the same), with `--against <id>=<reading>` (the backlog after round 29 point 4: own-slowdown
// `spares` cost 00ae 106 plain hits through the holds, and which units and bounds moved took a `hits --against` run per
// log): the view under the run's readings and under them plus --against's, the lines that differ keyed as
// scripts/cli-ab.ts --holds keys them (packages/logs outputdiff.ts HOLDS_KEY: a unit by its middle, a bound by its tag).

import { devFixtures, droppedView, holdsSteps, holdsView, HOLDS_KEY, outputDiff, readDevFixture } from "@efsim/logs";
import { parseAssume } from "../../assume.ts";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "holds",
  replaying: true,
  usage: `  efsim zmdlogs holds <fixture>           The fight's hidden holds the replay places (hidden-holds placed): the
                                          least total, each 0.512 s unit with its earliest and latest time and the
                                          clocks spanning it, the bounds dropped; --verbose every bound
                [--why <regex>]           Instead: each replayed instance of the matching kit buffs (owner:id) and
                                          enemy statuses (status:<name>), the log's run paired with it, and why it
                                          is a clock or not (the rule that skipped it), kept or dropped
                [--steps <from>-<to>]     Instead: the holds' per-frame steps in that window (seconds), each with
                                          the hold so far, beside the slow-downs applied there and the log's breaks
                [--against <id>=<reading>] Instead: the --verbose view under --assume's readings and under them plus
                                          this one (repeatable), the lines that differ: units by their middle and
                                          bounds by their tag ("~" was / now), bounds only one side has ("-" / "+");
                                          "the rule or the placement?" for a reading that moved other clocks' hits
                [--assume <id>=<reading>] Under another reading of an open assumption
                                          Between two commits' code: node scripts/cli-ab.ts <ref> --holds <fixture>
  efsim zmdlogs holds --dropped <fixture…|--all>  The placement's dropped bounds over the logs, grouped by bound kind
                                          and what covers their span (the log's Stagger; the kinds of stops inside),
                                          with the logs, the asks and how many of the group were kept; --verbose each
`,
  options: {
    verbose: { type: "boolean", default: false },
    why: { type: "string" },
    steps: { type: "string" },
    against: { type: "string", multiple: true, default: [] },
    dropped: { type: "boolean", default: false },
    all: { type: "boolean", default: false },
  },
  run: ({ values, args, data, assume, progress }) => {
    const arg = args[0];
    if (values.dropped) {
      if (!args.length && !values.all) throw new Error("zmdlogs holds --dropped takes fixtures (ids such as 0c14) or --all (every verified and pending development log)");
      if (args.length && values.all) throw new Error("zmdlogs holds --dropped: fixtures or --all, not both");
      return droppedView(data(), devFixtures(args.length ? { ids: [...args] } : {}), { assume, verbose: values.verbose, progress });
    }
    if (values.steps !== undefined) {
      const m = /^([\d.]+)-([\d.]+)$/.exec(values.steps);
      if (args.length !== 1 || !arg || !m) throw new Error("zmdlogs holds --steps takes one fixture and a window in seconds: --steps 43-46");
      return holdsSteps(data(), readDevFixture(arg), Number(m[1]) * 1000, Number(m[2]) * 1000, { assume });
    }
    if (args.length !== 1 || !arg) throw new Error("zmdlogs holds takes one fixture (a path or an id such as 0c14); --dropped for several or --all");
    if (values.against.length) {
      if (values.why !== undefined) throw new Error("zmdlogs holds --against compares the --verbose view (no --why)");
      const fx = readDevFixture(arg);
      const other = { ...assume, ...parseAssume(data(), values.against) };
      const [was, now] = [holdsView(data(), fx, { verbose: true, assume }), holdsView(data(), fx, { verbose: true, assume: other })];
      const diff = outputDiff(was, now, { key: new RegExp(HOLDS_KEY) });
      const head = `${fx.id}: the hidden holds under ${Object.keys(assume).length ? Object.entries(assume).map(([k, v]) => `${k}=${v}`).join(", ") : "the default readings"} ("was") and with ${values.against.join(", ")} ("now"): units by their middle, bounds by their tag; "-" / "+" a line only one side has`;
      return [head, ...(diff.length ? diff : ["  the same: the reading moves no unit and no bound of the hidden holds"])].join("\n");
    }
    return holdsView(data(), readDevFixture(arg), { verbose: values.verbose, ...(values.why !== undefined ? { why: new RegExp(values.why) } : {}), assume });
  },
});
