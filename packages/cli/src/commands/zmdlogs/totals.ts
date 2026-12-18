// `efsim zmdlogs totals`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { parseEventClasses, readDevFixture, totalsAllReport, totalsView, whiffsAllView } from "@efsim/logs";
import { measuredRecords } from "../../measured.ts";
import { subcommand } from "./subcommand.ts";

const totals = subcommand({
  name: "totals",
  replaying: true,
  usage: `  efsim zmdlogs totals <fixture>          The simulated total's parts per operator: the landings standing for
                                          logged hits (predicted vs logged), the replay-only landings (largest
                                          first) and the logged hits without a counted landing: which side moved a
                                          total (with scripts/cli-ab.ts: between two commits)
                [--operator <op>] [--top n] [--assume <id>=<reading>]  Only these operators; landings listed
                                          (default 10)
                [--by event]              Instead: the parts per operator and logged event (matched, replay-only
                                          by skill and hit, log-only), largest |share| first
                [--by crit]               Instead: the matched parts per operator by how the totals took each crit
                                          (known, exact, read from the value, expected crits): the model or the dice?
                [--kinds]                 Instead: every replay-only landing and log-only hit, largest first, with
                                          its kind (onesided.ts: where it sits, nature, skill kind, flags) and twin
                [--whiffs]                Instead: each replay-only landing's own kit effects (Stagger, buffs,
                                          inflictions, stacks, SP, energy), whether the log shows each at its time
                                          and the owner's verdict: landed, whiff, undecided (onesided.ts ownEffects),
                                          and how the same hit fared in the skill's other casts of the fight
                                          ("other casts: 9 of 9 land it": OneSided.siblings)
                [--parts]                 Instead: the matched parts by |counted − logged| (enginecheck.ts
                                          TotalPart), summed per operator, the largest (--top n, default 10) with
                                          the landing's target and the hit's verdict class: which landing carries a
                                          damage move the verdicts don't show (a mixed log's offset undone)
  efsim zmdlogs totals --all | <fixture…>  Every fight's total error split into matched / replay-only / log-only
                                          shares of its logged total, largest |error| first, with the operators
                                          carrying it and each group's means (hold-outs: measure's summary only)
                [--workers n] [--operator <op>] [--top n] [--no-cache]  Threads; only fights with these operators;
                                          operators per row (default 3); recompute what scratch/hits-cache holds
                [--kinds]                 Instead: the one-sided landings ranked by kind (where they sit, nature,
                                          skill kind) per group, then by operator and key (hold-outs: measure's
                                          summary, by kind only)
                [--whiffs]                Instead: per fight the replay-only landings by the owner's whiff verdict
                                          (landed, whiff, undecided) as shares, then by operator and skill kind
                                          (with how many rows' other casts all land their hit: siblings)
                [--json]                  Instead: every one-sided landing, a JSON line each (fight, group, side,
                                          operator, t, damage, key, skill, nature, context, flags, twin (its
                                          stopAt: ms from the stop's start), stop (the slow-down a row flagged
                                          stop sits in), own (a replay-only row's own effects), siblings (its hit
                                          in the skill's other casts: casts, landsAll, landings, landed,
                                          replayOnly; OneSidedSiblings); share: %
                                          of the fight's logged total; logged, fightError, stage, severalTargets:
                                          the fight's), cached with the shares: a new ranking question is a jq
                                          line, not a replay of every log
                [--side log|replay]       Instead: that side's largest one-sided landings across the fights by
                                          share of the fight's logged total (--top n, default 20; several-target
                                          fights left out): what is still log-only (or replay-only) today
                [--several]               With --side: the several-target fights' own ranking instead (their row)
                [--by event [--match <regex>=<label>,…]]  Instead: per operator and logged event, summed over the
                                          fights (several-target and multi-target ones left out): the matched hits,
                                          the replay-only landings (by skill and hit) and the log-only hits, their
                                          damage as % of the operator's summed logged total, largest |net| first;
                                          --match sums the keys a regex matches (a logged event, or "[replay only]
                                          <skillId> <hitId>") into a labelled class of the kit's own (repeatable);
                                          --json: a line per row (onesided.ts EventClassRow); from the cache; the
                                          matched hits' counted − logged error (matchedError) from measure's kept
                                          records of each fight at this code (\`npm run measure\` first; a fight
                                          without them prints its row without it, counted)
                [--kept-from <ref>]       With --by event: the matched error from that commit's kept records
                [--skip <id|stage|several>,…]  Leave these fights out of the table, --kinds and --json: short ids,
                                          every stage fight, every fight against several targets under one id
`,
  // --all, --fixtures-from, --no-cache, --workers as zmdlogs' shared ones (other views read them too).
  options: { all: { type: "boolean", default: false }, by: { type: "string" }, "fixtures-from": { type: "string" }, json: { type: "boolean", default: false }, "kept-from": { type: "string" }, kinds: { type: "boolean", default: false }, match: { type: "string", multiple: true, default: [] }, parts: { type: "boolean", default: false }, "no-cache": { type: "boolean", default: false }, several: { type: "boolean", default: false }, side: { type: "string" }, skip: { type: "string", multiple: true, default: [] }, top: { type: "string" }, whiffs: { type: "boolean", default: false }, workers: { type: "string" } },
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    const [arg] = args;
    const top = values.top !== undefined ? { top: Number(values.top) } : {};
    if (values.side !== undefined && values.side !== "log" && values.side !== "replay") throw new Error("zmdlogs totals --side takes log or replay (with --all or several fixtures)");
    if (values.several && values.side === undefined) throw new Error("zmdlogs totals --several goes with --side log|replay");
    if (values.whiffs && (values.all || args.length > 1 || values["fixtures-from"] !== undefined)) {
      // The `--json` rows carry each replay-only row's own effects (OneSided.own): grouped by fight here.
      const lines = (await totalsAllReport(data, selection, { workers: values.workers, operators, cache: !values["no-cache"], assume, json: true, skip: values.skip, progress })).split("\n").filter(Boolean);
      const fights = new Map<string, { fight: string; group: string; logged: number; rows: Parameters<typeof whiffsAllView>[1][number]["rows"][number][] }>();
      for (const row of lines.map((x) => JSON.parse(x) as Parameters<typeof whiffsAllView>[1][number]["rows"][number] & { fight: string; group: string; logged?: number })) {
        if (!row.logged) continue;
        const f = fights.get(row.fight) ?? { fight: row.fight, group: row.group, logged: row.logged, rows: [] };
        fights.set(row.fight, f);
        f.rows.push(row);
      }
      return whiffsAllView(data(), [...fights.values()]);
    }
    if (values.parts && (values.all || args.length > 1 || values["fixtures-from"] !== undefined)) throw new Error("zmdlogs totals --parts takes one fixture (scripts/measure.ts records every log's parts)");
    if (values.match.length && values.by !== "event") throw new Error("zmdlogs totals --match goes with --by event over several fixtures or --all");
    const many = values.all || args.length > 1 || values["fixtures-from"] !== undefined;
    if (many && values.by !== undefined) {
      if (values.by !== "event") throw new Error("zmdlogs totals --by crit takes one fixture; over several fixtures or --all, --by event");
      if (values.kinds || values.side !== undefined) throw new Error("zmdlogs totals --by event: not with --kinds or --side");
      // The matched parts measure kept (MeasuredRecords.matched), read here: packages/logs' views never read the answer
      // cache. Nothing is replayed for a fight without them: keptLine's "left out" form says how many logs had them
      // (round 70, the round-68-measure-lock report point 6: `quiet` printed no count).
      const matched = (files: readonly string[]) => {
        const r = measuredRecords("matched", files, assume, { keptFrom: values["kept-from"], rest: "left out" });
        if (r.line) progress(r.line);
        return r.kept;
      };
      return totalsAllReport(data, selection, { workers: values.workers, operators, ...top, cache: !values["no-cache"], assume, json: values.json, skip: values.skip, byEvent: true, classes: parseEventClasses(values.match), matched, progress });
    }
    if (values["kept-from"] !== undefined) throw new Error("zmdlogs totals --kept-from goes with --by event over several fixtures or --all");
    if (values.match.length) throw new Error("zmdlogs totals --match goes with --by event over several fixtures or --all");
    if (values.all || args.length > 1 || values["fixtures-from"] !== undefined) return totalsAllReport(data, selection, { workers: values.workers, operators, ...top, cache: !values["no-cache"], assume, kinds: values.kinds, json: values.json, ...(values.side !== undefined ? { side: values.side as "log" | "replay" } : {}), several: values.several, skip: values.skip, progress });
    if (values.skip.length) throw new Error("zmdlogs totals --skip goes with several fixtures or --all");
    if (args.length !== 1 || !arg) throw new Error("zmdlogs totals takes one fixture file (--operator op, --top n, --by event|crit, --kinds, --assume id=reading), or several / --all for the table of every fight (--workers n, --kinds)");
    if (values.by !== undefined && values.by !== "event" && values.by !== "crit") throw new Error("zmdlogs totals --by takes event or crit");
    return totalsView(data(), readDevFixture(arg), { operators, ...top, assume, byEvent: values.by === "event", byCrit: values.by === "crit", kinds: values.kinds, whiffs: values.whiffs, parts: values.parts });
  },
});

export default totals;
