// `efsim zmdlogs counterfactuals`: which single counterfactual reading explains a window's off hits (round 25, the
// factor-stretches report point 2: scripts/probes/factors/cf-tally.ts as a view; packages/logs buildoffsets.ts
// counterfactualTally). `zmdlogs offsets --all` prints the top three under each factor stretch.

import { basename } from "node:path";
import { counterfactualPairLines, counterfactualPairs, counterfactualTally, counterfactualTallyLines, selectedRecords, shortId, type HitRecord } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "counterfactuals",
  replaying: true,
  usage: `  efsim zmdlogs counterfactuals <fixture…|--all>  Per log, its kit hits off their primary reading by more
                                          than 0.4% and the single counterfactual readings (a kit buff off or on, a
                                          boundary, a value, the crit flipped; the log's own reading) that put them
                                          on their logged value, most hits first: what explains a stretch. From the
                                          hit records' cache (--workers n, --no-cache)
                [--from s] [--to s] [--operator <op>] [--top n]  Only this window / these operators; n lines (15)
                [--pairs]                 Also, after the singles: per off hit no single explains, every pair of
                                          its singles composed from their two readings (two zones multiplied, one
                                          additive zone added), the pairs ranked by the off hits they put on their
                                          logged value together, with their times: a timing rule that moves two
                                          modifiers at once (one buff on, another off)
`,
  options: {
    from: { type: "string" },
    pairs: { type: "boolean", default: false },
    to: { type: "string" },
    top: { type: "string" },
  },
  run: async ({ values, data, selection, operators, workers, cache, assume, progress }) => {
    const sec = (x: string | undefined, name: string) => {
      if (x === undefined) return undefined;
      const v = Number(x);
      if (!Number.isFinite(v)) throw new Error(`--${name} takes seconds`);
      return v * 1000;
    };
    const [from, to] = [sec(values.from, "from"), sec(values.to, "to")];
    const top = values.top !== undefined ? Number(values.top) : 15;
    const records = await selectedRecords(data, selection, "counterfactuals", { workers, cache, assume, operators, progress });
    const byFixture = new Map<string, HitRecord[]>();
    for (const r of records) if (!operators.length || operators.includes(r.operator)) byFixture.set(r.fixture, [...(byFixture.get(r.fixture) ?? []), r]);
    const window = `${from !== undefined ? `from ${from / 1000} s` : ""}${to !== undefined ? ` to ${to / 1000} s` : ""}`.trim();
    return [...byFixture]
      .flatMap(([f, rs]) => {
        const span = { ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) };
        return [`${shortId(basename(f, ".json"))}${window ? ` ${window}` : ""}:`, ...counterfactualTallyLines(data(), counterfactualTally(rs, span), top), ...(values.pairs ? counterfactualPairLines(data(), counterfactualPairs(rs, span), top) : [])];
      })
      .join("\n");
  },
});
