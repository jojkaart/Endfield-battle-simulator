// `efsim zmdlogs decisions <fixture…|--all>`: the replay's decision lines between two readings, per log, and per
// kept tail the counterfactual with it cut (--why-kept). Moved out of commands/zmdlogs.ts in round 31 (the backlog's
// point 1: the older views one per edit, their usage and output the same; packages/logs decisionsview.ts and
// counterfactual.ts).

import { DECISION_KINDS, decisionsView, devFixtures, readDevFixture, whyKeptView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "decisions",
  replaying: true,
  usage: `  efsim zmdlogs decisions <fixture…|--all> --assume <id>=<reading>  The replay's decisions (SKIP, TAILCUT, FAILED,
                                          MISSED, INFER, MADE, PATH, JUMPDROP, BOTHPATHS, BATCH, OPENER, FORCED, INSIDE, COOLDOWN (a cast before
                                          the replay's own cooldown had it ready), CUTS, as replay prints
                                          them) that differ between the default readings (-) and the given one (+), per log,
                                          then a count per kind: a replay rule's false positives before a measure
                                          (two replays per log, seconds each); without --assume every decision;
                                          --operator: only these operators'; --all takes about 3 min, past the
                                          2-minute foreground limit: run it in the background, output to a file
                [--kind <K,…>] [--counts] Only these kinds' lines (COOLDOWN,LOST; the per-kind table stays whole) /
                                          the per-kind table alone
                [--why-kept]              Instead (one fixture): per TAILKEPT line, the replay with that tail cut and
                                          the logged hits whose landing, class or primary reading moved, a count per
                                          class change: what the kept tail stands for (one check per kept tail);
                                          the hits that lose their landing first (LOST); --top n per tail (8; 0 all)
`,
  options: {
    kind: { type: "string" },
    counts: { type: "boolean", default: false },
    "why-kept": { type: "boolean", default: false },
  },
  run: ({ values, args, data, assume, operators, progress }) => {
    const all = (values as { all?: boolean }).all === true;
    const topValue = (values as { top?: string }).top;
    const top = topValue !== undefined ? { top: Number(topValue) } : {};
    const named = [...args];
    // Round 21 (the tail-cut report point 2): the counterfactual per kept tail.
    if (values["why-kept"]) {
      if (named.length !== 1 || all) throw new Error("zmdlogs decisions --why-kept takes one fixture (an id such as 6339; --assume id=reading, --operator op)");
      return whyKeptView(data(), readDevFixture(named[0] as string), { ...(Object.keys(assume).length ? { assume } : {}), operators, progress, ...top });
    }
    if (!named.length && !all) throw new Error("zmdlogs decisions takes fixtures (ids such as 0c14) or --all (every verified and pending development log), with --assume <id>=<reading> (without it: every decision)");
    if (named.length && all) throw new Error("zmdlogs decisions: fixtures or --all, not both");
    // With --operator, only the logs whose team has one of them.
    const logs = devFixtures(named.length ? { ids: named } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
    // Round 21 (the tail-cut report point 4): a run past the foreground limit loses what was piped after it.
    if (all) process.stderr.write(`zmdlogs decisions --all: ${logs.length} logs, about 3 s each: run it in the background with its output to a file\n`);
    // --kind K,… (round 25): only those kinds' lines; --counts: the per-kind table alone.
    const kinds = values.kind === undefined ? [] : values.kind.split(",").map((k) => k.trim().toUpperCase()).filter(Boolean);
    const unknownKinds = kinds.filter((k) => !(DECISION_KINDS as readonly string[]).includes(k));
    if (unknownKinds.length) throw new Error(`zmdlogs decisions --kind: no kind ${unknownKinds.join(", ")} (${DECISION_KINDS.join(", ")})`);
    return decisionsView(data(), logs, { assume, operators, ...(kinds.length ? { kinds } : {}), counts: values.counts, progress });
  },
});
