// `efsim zmdlogs unaided`: the unaided simulation of logged fights (round 65, agent A; packages/logs/src/unaided.ts):
// the logged presses played as a simulation's rotation, each no earlier than its logged frame, everything else the
// engine's; per fight the presses its gates held or dropped and the damage against the log's, over several fights per
// operator beside the log check's own bias (measure's kept bias records, nothing replayed for them).

import { biasPct, devFixtures, forcedTeammateCounts, keptElsewhere, logBuffReplay, operatorNamed, teammateSteps, unaidedWindowLines, UNAIDED_HOLDS, unaidedFightLines, unaidedHitLines, unaidedHitRows, unaidedHoldsLines, unaidedOperatorLines, unaidedRun, type UnaidedHolds, type UnaidedRun } from "@efsim/logs";
import { measuredRecords } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs unaided takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs unaided: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

export default subcommand({
  name: "unaided",
  replaying: true,
  usage: `  efsim zmdlogs unaided <fixture…|--all>  The unaided simulation of logged fights: the presses the log check's
                                          replay made, played as a rotation (each no earlier than its logged frame,
                                          per operator in order, the attack input's chain presses before a logged
                                          step), everything else the engine's (cooldowns, SP, energy, combo windows
                                          and their queue, cast locks, buffs, expected crits, teammates' own
                                          attacks); per fight and operator the damage against the log's, the
                                          presses a gate held (and how long) or dropped by gate (cooldown, lock, sp,
                                          energy, window, queue, control, other), the presses' drift; over several
                                          fights per operator the mean, median and mean |error|, per damage kind,
                                          and the log check's mean bias in the same fights beside it (measure's
                                          kept bias records: this code's, else the nearest commit's; seconds per
                                          log, --all under the lock in the background); beside each teammate line
                                          the forced run's count (teammatesteps.ts: the log's presses at their
                                          frames, the model's steps against the log's in the log's free time), and
                                          the held combos by what opened the check's window (openerClass)
                [--operator <op>[,<op>…]] [--presses] [--json]  Only these operators (repeatable) / each held or dropped press with
                                          its gate in words / each fight's record as a JSON line (UnaidedRun)
                [--fights]                With several fights: each fight's lines too
                [--check-from <ref>]      The log check's bias from the records measure kept at that commit
                [--hits [--from s] [--to s]]  One fixture: per logged hit (of --operator, in the window) the log
                                          check's landing and the unaided run's nearest landing of the same skill
                                          and hit (s, value), the zones and the modifiers only one side has (or at
                                          another value), then the modifiers by how many hits each side lacks them
                                          at (--json: a record each, UnaidedHitRow)
                [--windows <op>]          One fixture: the operator's combo windows in the simulation (the openings
                                          its states showed at the presses), and per combo a window or the queue
                                          held or dropped: its fate, the log check's window (stretch, the opening
                                          it read), the simulation's window at its frame, and the check's opener
                                          followed back in the simulation, press by press (--json: a record each,
                                          UnaidedWindowCombo)
                [--holds <h>[,<h>…]]    The log's clock holds the simulation applies: none; pauses (the default:
                                          the fixture's whole-game pauses, every clock held); hidden (the pauses and
                                          the log check's hidden holds on the world's clock, engine assumption
                                          hidden-holds' placement: a simulation makes none). Several: every fight
                                          run under each (one replay), the per-operator mean errors side by side
                [--strict]                Drop an ultimate whose energy (or a press whose SP) the simulation lacks
                                          by its operator's next press; by default it is topped up at its logged
                                          frame and counted (the gate's "topped up (n short)"), so one short bar
                                          doesn't take the ultimate's damage and what it enables with it
`,
  options: {
    presses: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    fights: { type: "boolean", default: false },
    "check-from": { type: "string" },
    strict: { type: "boolean", default: false },
    holds: { type: "string" },
    hits: { type: "boolean", default: false },
    // As `zmdlogs replay --windows` declares it (one name, the options are parsed together); this view takes one.
    windows: { type: "string", multiple: true, default: [] },
    from: { type: "string" },
    to: { type: "string" },
  },
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const logs = selected(args, selection.all === true, operators);
    if ((values.from !== undefined || values.to !== undefined) && !values.hits) throw new Error("zmdlogs unaided --from and --to go with --hits");
    const holdsList = (values.holds ?? "pauses").split(",").map((h) => h.trim()) as UnaidedHolds[];
    for (const h of holdsList) if (!UNAIDED_HOLDS.includes(h)) throw new Error(`zmdlogs unaided --holds takes ${UNAIDED_HOLDS.join(", ")} (comma-separated for several), not ${h}`);
    if (holdsList.length > 1 && (values.hits || values.json || values.fights || values.presses)) throw new Error("zmdlogs unaided --holds with several values prints the per-operator table alone (no --hits, --json, --fights or --presses)");
    const holds = holdsList[0] as UnaidedHolds;
    // Round 66 (the round-65-unaided report point 4): one fight's hits, both engine landings side by side.
    if (values.hits) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all) throw new Error("zmdlogs unaided --hits takes one fixture (an id such as 3f78; --operator, --from s, --to s narrow it)");
      const ms = (v: string | undefined, what: string) => {
        if (v === undefined) return undefined;
        const x = Number(v);
        if (!Number.isFinite(x)) throw new Error(`zmdlogs unaided --${what} takes seconds`);
        return x * 1000;
      };
      const [from, to] = [ms(values.from, "from"), ms(values.to, "to")];
      progress(`unaided --hits: ${one.short}`);
      const rows = unaidedHitRows(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), operators, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}), topUp: !values.strict, holds });
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedHitLines(data(), rows).join("\n");
    }
    // Round 68 (the round-67-combo-windows report point 2): why the simulation itself shut a window, one fight.
    const windows = values.windows as string[];
    if (windows.length) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all || windows.length > 1) throw new Error("zmdlogs unaided --windows takes one fixture and one operator (an id such as 3f78; --windows Liino)");
      const watch = operatorNamed(data(), windows[0] as string);
      if (!one.fx.team.some((b) => b.operator === watch)) throw new Error(`zmdlogs unaided --windows: ${windows[0]} isn't in ${one.short}'s team`);
      progress(`unaided --windows: ${one.short}`);
      const run = unaidedRun(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), topUp: !values.strict, holds, watch });
      return values.json ? (run.windows?.combos ?? []).map((c) => JSON.stringify(c)).join("\n") : unaidedWindowLines(data(), run).join("\n");
    }
    if (holdsList.length > 1) {
      // Round 67: every fight under each hold choice, one replay each, the per-operator errors side by side.
      const by = new Map<UnaidedHolds, UnaidedRun[]>(holdsList.map((h) => [h, []]));
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --holds ${holdsList.join(",")}: ${short} (${++k}/${logs.length})`);
        const replay = logBuffReplay(data(), fx, Object.keys(assume).length ? { assume } : {});
        for (const h of holdsList) by.get(h)?.push(unaidedRun(data(), short, fx, { ...(Object.keys(assume).length ? { assume } : {}), replay, topUp: !values.strict, holds: h }));
      }
      return unaidedHoldsLines(data(), by, { operators }).join("\n");
    }
    const runs: UnaidedRun[] = [];
    let n = 0;
    for (const { short, fx } of logs) {
      progress(`unaided: ${short} (${++n}/${logs.length})`);
      const readings = Object.keys(assume).length ? { assume } : {};
      const replay = logBuffReplay(data(), fx, readings);
      const run = unaidedRun(data(), short, fx, { ...readings, replay, topUp: !values.strict, holds });
      // Round 68 (the round-67-teammates report point 2): the teammate model's own count beside the run's, from the
      // forced run on the same replay (teammatesteps.ts; about a tenth more time).
      runs.push({ ...run, forcedTeammates: forcedTeammateCounts(teammateSteps(data(), short, fx, { ...readings, replay })) });
    }
    if (values.json) return runs.map((r) => JSON.stringify(r)).join("\n");
    const fights = logs.length === 1 || values.fights ? runs.flatMap((r) => [...unaidedFightLines(data(), r, { presses: values.presses, operators }), ""]) : [];
    if (logs.length === 1) return fights.join("\n");
    // The log check's own per-operator bias in the same fights, from measure's kept records (no replay).
    const files = logs.map((d) => d.file);
    const from = values["check-from"] ?? keptElsewhere("bias", files, assume)?.commit;
    const check = new Map<string, { mean: number; fights: number }>();
    if (from !== undefined) {
      const { kept } = measuredRecords("bias", files, assume, { keptFrom: from, quiet: true });
      const sums = new Map<string, number[]>();
      const runOf = new Map(logs.map((d, i) => [d.file, runs[i] as UnaidedRun]));
      for (const [file, rows] of kept) {
        if (runOf.get(file)?.several) continue;
        for (const row of rows) {
          const p = biasPct(row.all);
          if (p !== null) sums.set(row.operator, [...(sums.get(row.operator) ?? []), p]);
        }
      }
      for (const [op, xs] of sums) check.set(op, { mean: xs.reduce((a, b) => a + b, 0) / xs.length, fights: xs.length });
      progress(`unaided: the log check's bias from measure's records kept at ${from} (${kept.size} of ${files.length} logs)`);
    } else progress("unaided: no kept bias records at this code or a recent commit (`npm run measure` keeps them): no check column");
    return [...fights, ...unaidedOperatorLines(data(), runs, { check, operators })].join("\n");
  },
});
