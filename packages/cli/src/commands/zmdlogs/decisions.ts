// `efsim zmdlogs decisions <fixture…|--all>`: the replay's decision lines between two readings, per log, and per
// kept tail the counterfactual with it cut (--why-kept). Moved out of commands/zmdlogs.ts in round 31 (the backlog's
// point 1: the older views one per edit, their usage and output the same; packages/logs decisionsview.ts and
// counterfactual.ts). Round 60 (the round-59-cooldowns report point 3): without --assume, each log's lines are read
// from measure's kept answers where it has them at this code (MeasuredRecords.decisions; packages/cli/src/measured.ts),
// or at a commit's with --kept-from, the rest replayed.

import { DECISION_KINDS, decisionsView, devFixtures, readDevFixture, whyKeptView } from "@efsim/logs";
import { allSelection, measuredRecords, replaysLeft } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

/** The development logs a run reads: the fixtures named or --all, those with an --operator in the team. */
function selected(named: readonly string[], all: boolean, operators: readonly string[]) {
  if (!named.length && !all) throw new Error("zmdlogs decisions takes fixtures (ids such as 0c14) or --all (every verified and pending development log), with --assume <id>=<reading> (without it: every decision)");
  if (named.length && all) throw new Error("zmdlogs decisions: fixtures or --all, not both");
  return devFixtures(named.length ? { ids: [...named] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

/** --kept-from reads one tree's plain lines: a comparison of readings or a counterfactual replays. */
function keptFromProblem(values: { readonly "kept-from"?: string | undefined; readonly "why-kept"?: boolean }, assume: Readonly<Record<string, string>>): void {
  if (values["kept-from"] === undefined) return;
  if (Object.keys(assume).length) throw new Error("zmdlogs decisions --kept-from: the kept lines are one tree's under its readings; --assume compares two replays (leave out --kept-from)");
  if (values["why-kept"]) throw new Error("zmdlogs decisions --kept-from: --why-kept replays a counterfactual per kept tail (leave out --kept-from)");
}

export default subcommand({
  name: "decisions",
  replaying: true,
  usage: `  efsim zmdlogs decisions <fixture…|--all> --assume <id>=<reading>  The replay's decisions (FORCED (a logged cast
                                          its kit makes unavailable at its frame, made against the kit: a kit gate's
                                          first check, --kind FORCED), COOLDOWN (a cast before the replay's own
                                          cooldown had it ready), SKIP, TAILCUT, FAILED, MISSED, INFER, MADE, PATH,
                                          JUMPDROP, BOTHPATHS, BATCH, OPENER, INSIDE, CUTS, as replay prints
                                          them) that differ between the default readings (-) and the given one (+), per log,
                                          then a count per kind: a replay rule's false positives before a measure
                                          (two replays per log, seconds each); without --assume every decision;
                                          --operator: only these operators'; --all takes about 3 min, past the
                                          2-minute foreground limit: run it in the background, output to a file
                [--kind <K,…>] [--counts] Only these kinds' lines (COOLDOWN,LOST; the per-kind table stays whole) /
                                          the per-kind table alone
                [--fresh] [--kept-from <ref>]  Without --assume a log measure kept the lines of at this code is read
                                          from its answers (seconds after \`npm run measure\`); --fresh replays
                                          every log; --kept-from: the lines measure kept at that commit's code,
                                          nothing replayed (the logs it lacks left out, counted on stderr)
                [--why-kept]              Instead (one fixture): per TAILKEPT line, the replay with that tail cut and
                                          the logged hits whose landing, class or primary reading moved, a count per
                                          class change: what the kept tail stands for (one check per kept tail);
                                          the hits that lose their landing first (LOST); --top n per tail (8; 0 all)
`,
  options: {
    kind: { type: "string" },
    counts: { type: "boolean", default: false },
    "why-kept": { type: "boolean", default: false },
    fresh: { type: "boolean", default: false },
    "kept-from": { type: "string" },
  },
  // With --assume (two replays a log) or --why-kept every selected log replays; else only those measure kept no lines for.
  replays: async ({ values, args, assume, operators, selection }) => {
    keptFromProblem(values, assume);
    if (values["why-kept"]) return args.length;
    const logs = selected(args, selection.all === true, operators).map((d) => d.file);
    return Object.keys(assume).length ? logs.length : replaysLeft("decisions", logs, assume, { fresh: values.fresh, keptFrom: values["kept-from"] });
  },
  run: ({ values, args, data, assume, operators, progress }) => {
    keptFromProblem(values, assume);
    const all = (values as { all?: boolean }).all === true;
    const topValue = (values as { top?: string }).top;
    const top = topValue !== undefined ? { top: Number(topValue) } : {};
    const named = [...args];
    // Round 21 (the tail-cut report point 2): the counterfactual per kept tail.
    if (values["why-kept"]) {
      if (named.length !== 1 || all) throw new Error("zmdlogs decisions --why-kept takes one fixture (an id such as 6339; --assume id=reading, --operator op)");
      return whyKeptView(data(), readDevFixture(named[0] as string), { ...(Object.keys(assume).length ? { assume } : {}), operators, progress, ...top });
    }
    // With --operator, only the logs whose team has one of them.
    const every = selected(named, all, operators);
    // The kept lines (the plain tree's only: under --assume both sides replay).
    const plainRun = !Object.keys(assume).length;
    const { kept, line } = plainRun ? measuredRecords("decisions", every.map((d) => d.file), assume, { fresh: values.fresh, keptFrom: values["kept-from"], all: allSelection(all, operators) }) : { kept: new Map(), line: null };
    if (line) progress(line);
    // With --kept-from a log that commit's code kept no lines for is left out (keptLine says how many).
    const logs = values["kept-from"] !== undefined ? every.filter((d) => kept.has(d.file)) : every;
    const left = plainRun ? logs.filter((d) => !kept.has(d.file)).length : logs.length;
    // Round 21 (the tail-cut report point 4): a run past the foreground limit loses what was piped after it.
    if (all && left) process.stderr.write(`zmdlogs decisions --all: ${left} logs to replay, about 3 s each: run it in the background with its output to a file\n`);
    // --kind K,… (round 25): only those kinds' lines; --counts: the per-kind table alone.
    const kinds = values.kind === undefined ? [] : values.kind.split(",").map((k) => k.trim().toUpperCase()).filter(Boolean);
    const unknownKinds = kinds.filter((k) => !(DECISION_KINDS as readonly string[]).includes(k));
    if (unknownKinds.length) throw new Error(`zmdlogs decisions --kind: no kind ${unknownKinds.join(", ")} (${DECISION_KINDS.join(", ")})`);
    const byShort = new Map(logs.flatMap((d) => (kept.has(d.file) ? [[d.short, kept.get(d.file) as NonNullable<ReturnType<typeof kept.get>>] as const] : [])));
    return decisionsView(data(), logs, { assume, operators, ...(kinds.length ? { kinds } : {}), counts: values.counts, progress, kept: byShort });
  },
});
