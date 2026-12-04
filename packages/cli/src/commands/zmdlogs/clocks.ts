// `efsim zmdlogs clocks`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { CLOCK_KINDS, clocksView, breakPairsView, type ClockKind, devFixtures } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const clocks = subcommand({
  name: "clocks",
  replaying: true,
  usage: `  efsim zmdlogs clocks <fixture…|--all>   How late each clock of known pace runs across the time stops inside it
                                          (clocksview.ts): enemy tick chains, a cast's landings against its kit
                                          frames, bursts against their delay; per clock kind and what holds it (no
                                          stop, combos only, an ultimate, other stops), the ticks also in and out of the
                                          log's Stagger: rows, residual and held medians, Σ residual ÷ Σ held
                [--clock tick,cast,burst] The clocks (default tick,cast; burst replays each log)
                [--by operator] [--rows]  Also per combo operator (rows with one operator's combos only); each row
                [--breaks]                The engine's holds at the log's Stagger breaks (break-hold) as stops too
                                          (kind break): a row across a break no longer reads the hold as lateness
                [--json]                  Instead: a JSON line per row (kind, log, span, expected, residual, held
                                          per kind and per operator, staggered, breaks, combos and episodes inside)
                [--fit]                   Instead: per clock kind and what holds it, the residual fitted through 0
                                          per combo, per episode (overlapping combo stops one) and as a share of
                                          the held time, each with its rms: a constant or a share (with --by
                                          operator also per combo operator: is its hold its own?)
                [--around break]          Instead: per logged Stagger break, each clock's pair spanning it (a
                                          cast's landings before and after, a tick series' pair; no Stagger cut),
                                          its residual under the stops and with the engine's break holds too
`,
  // --all, --by, --json as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, around: { type: "string" }, breaks: { type: "boolean", default: false }, by: { type: "string" }, clock: { type: "string" }, fit: { type: "boolean", default: false }, json: { type: "boolean", default: false }, rows: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, progress }) => {
    const named = args;
    if (!named.length && !values.all) throw new Error("zmdlogs clocks takes fixtures (ids such as 0c14) or --all (every verified and pending development log; --clock tick,cast,burst, --by operator, --rows)");
    if (named.length && values.all) throw new Error("zmdlogs clocks: fixtures or --all, not both");
    const kinds = (values.clock ?? "tick,cast").split(",").filter(Boolean);
    const bad = kinds.filter((k) => !(CLOCK_KINDS as readonly string[]).includes(k));
    if (bad.length || !kinds.length) throw new Error(`--clock takes ${CLOCK_KINDS.join(", ")} (comma-separated)`);
    if (values.by !== undefined && values.by !== "operator" && values.by !== "kind") throw new Error("zmdlogs clocks --by takes operator (or kind, the default)");
    if (values.around !== undefined && values.around !== "break") throw new Error("zmdlogs clocks --around takes break");
    if (values.around === "break") return breakPairsView(data(), devFixtures(named.length ? { ids: named } : {}), { assume, progress });
    return clocksView(data(), devFixtures(named.length ? { ids: named } : {}), { kinds: kinds as ClockKind[], ...(values.by === "operator" ? { by: "operator" as const } : {}), rows: values.rows, json: values.json, fit: values.fit, assume, breaks: values.breaks, progress });
  },
});

export default clocks;
