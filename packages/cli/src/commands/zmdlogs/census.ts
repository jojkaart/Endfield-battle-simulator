// `efsim zmdlogs census`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { census, devFixtures, parseSelector, operatorNamed } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { logDirs } from "../../logtools.ts";
import { subcommand } from "./subcommand.ts";

const censusView = subcommand({
  name: "census",
  replaying: false,
  usage: `  efsim zmdlogs census [fixture…] --select <sel>  How many items a selection picks per log (default: every
                                          verified and pending development log); the output's first lines record the
                                          selection and the command that reruns it: cite them with a claim.
                                          <sel>: cast:<regex> (skill instances), event:<regex> (hit groups of a logged
                                          event key, a gap over 1 s starts one), buff:<regex> (runs of a listed buff),
                                          origin:<regex> (hit groups whose Stagger the log credits to a matching
                                          skill: poise.origin, imports since 2026-11-16)
                [--operator <op>]         Only these operators' items (repeatable)
                [--near <sel>] [--near-operator <op>]  Also whether an item of this selection is near each item…
                [--within ms | --window from,to]  …within ±ms (default 1000), or from..to ms relative to it (0,700:
                                          only after)
                [--list]                  Each item with its nearest near item
                [--fixtures-from <file>] [--dir multi]  Logs listed in a file; the multi-target logs instead
`,
  // --dir, --fixtures-from as zmdlogs' shared ones (other views read them too).
  options: { dir: { type: "string", multiple: true, default: [] }, "fixtures-from": { type: "string" }, list: { type: "boolean", default: false }, near: { type: "string" }, "near-operator": { type: "string", multiple: true, default: [] }, select: { type: "string" }, window: { type: "string" }, within: { type: "string" } },
  run: ({ values, args, data, operators }) => {
    const named = args;
    const ids = [...named, ...(values["fixtures-from"] !== undefined ? readFileSync(values["fixtures-from"], "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean) : [])];
    const dirs = logDirs(values.dir);
    const logs = devFixtures({ ...(ids.length ? { ids } : {}), ...(dirs ? { dirs } : {}) });
    const which = ids.length ? logs.map((d) => d.short).join(" ") : `every ${dirs ? dirs.join(" and ") : "verified and pending"} development log`;
    if (values.select === undefined) throw new Error("zmdlogs census takes --select <cast:|event:|buff:|origin:regex>");
    const window = values.window !== undefined ? values.window.split(",").map(Number) : values.within !== undefined ? [-Number(values.within), Number(values.within)] : [-1000, 1000];
    if (window.length !== 2 || window.some((x) => !Number.isFinite(x))) throw new Error("--within takes ms, --window from,to (ms)");
    const nearOps = values["near-operator"].map((o) => operatorNamed(data(), o));
    const rerun = [
      "efsim zmdlogs census",
      ...named,
      ...(values["fixtures-from"] !== undefined ? [`--fixtures-from ${values["fixtures-from"]}`] : []),
      ...(dirs ? dirs.map((d) => `--dir ${d}`) : []),
      `--select '${values.select}'`,
      ...operators.map((o) => `--operator ${o}`),
      ...(values.near !== undefined ? [`--near '${values.near}'`, ...nearOps.map((o) => `--near-operator ${o}`), `--window=${window.join(",")}`] : []),
    ].join(" ");
    return census(data(), logs, {
      select: parseSelector(values.select),
      operators,
      ...(values.near !== undefined ? { near: parseSelector(values.near), nearOperators: nearOps, window: { from: window[0] as number, to: window[1] as number } } : {}),
      list: values.list,
      rerun,
      logs: which,
    });
  },
});

export default censusView;
