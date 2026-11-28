// `efsim zmdlogs landings`: the replay's landings against their logged hits, by kind or per firing (round 25, the
// trigger-offsets report point 1; packages/logs/src/landingoffsets.ts).

import { basename } from "node:path";
import { landingFiringLines, landingOffsetLines, landingRows, selectedRecords, shortId, shownTriggers, type HitRecord } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const KINDS = ["pinned", "status", "trigger", "cast", "other"];

export default subcommand({
  name: "landings",
  replaying: true,
  usage: `  efsim zmdlogs landings <fixture…|--all>  The replay's landings against the logged hits they stand for, by
                                          operator, landing kind (pinned at its logged hit, status, a kit trigger's,
                                          a cast's) and key: each offset's count (landing frame − logged frame) over
                                          all and over the hits alone at their ms; [shown] marks a trigger on ticks
                                          the log shows (its landings copy the log's). From the hit records' cache
                                          (--workers n, --no-cache); a timing lead's first table
                [--operator <op>] [--landing-kind <k,…>]  Only these operators / kinds (pinned, status, trigger,
                                          cast, other; every kind but pinned by default)
                [--trigger <regex>] [--min n] [--logs]  Only these triggers' landings / groups of n or more (10) /
                                          each group per log too
                [--firings <regex>]       Instead: each firing of the matching triggers, the landings' frames and the
                                          logged hits' after it, the pinned members of the series beside them
`,
  options: {
    "landing-kind": { type: "string" },
    trigger: { type: "string" },
    min: { type: "string" },
    logs: { type: "boolean", default: false },
    firings: { type: "string" },
  },
  run: async ({ values, data, selection, operators, workers, cache, assume, progress }) => {
    const kinds = values["landing-kind"]?.split(",").filter(Boolean) ?? [];
    for (const k of kinds) if (!KINDS.includes(k)) throw new Error(`--landing-kind takes ${KINDS.join(", ")} (got ${k})`);
    const min = values.min !== undefined ? Number(values.min) : undefined;
    if (min !== undefined && !(Number.isInteger(min) && min >= 1)) throw new Error("--min takes a whole number ≥ 1");
    const records = await selectedRecords(data, selection, "landings", { workers, cache, assume, operators, progress });
    const byFixture = new Map<string, HitRecord[]>();
    for (const r of records) byFixture.set(r.fixture, [...(byFixture.get(r.fixture) ?? []), r]);
    const shown = shownTriggers(data());
    const rows = [...byFixture].flatMap(([f, rs]) => landingRows(shortId(basename(f, ".json")), rs, shown));
    if (values.firings !== undefined) return landingFiringLines(data(), rows, new RegExp(values.firings)).join("\n");
    return landingOffsetLines(data(), rows, { ...(kinds.length ? { kinds } : {}), ...(values.trigger !== undefined ? { trigger: new RegExp(values.trigger) } : {}), ...(min !== undefined ? { min } : {}), perLog: values.logs }).join("\n");
  },
});
