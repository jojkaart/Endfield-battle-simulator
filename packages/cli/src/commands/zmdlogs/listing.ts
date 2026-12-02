// `efsim zmdlogs listing <fixture…|--all>`: where a log's listing thins out, from the hit records (round 32, the
// round-33-arcane report point 2; packages/logs/src/listinggaps.ts).

import { basename } from "node:path";
import { listingGapLines, listingGaps, LISTING_STRETCH_MS, selectedRecords, shortId, type HitRecord, type ListingGap } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "listing",
  replaying: true,
  usage: `  efsim zmdlogs listing <fixture…|--all>  Where a log's listing thins out: per log the kit buffs the replay has
                                          at a hit and the log doesn't list, each read by the hit's damage (on:
                                          fits only with it, a listing gap; off: only without it, the replay's),
                                          the ${LISTING_STRETCH_MS / 1000} s stretches where on outnumbers off, and the buffs most often
                                          on; then the totals. Before calling an unlisted buff absent in the game.
                                          From the hit records' cache (--workers n, --no-cache)
                [--what <regex>] [--operator <op>]  Only these kit buffs (owner:id) / the hits of these operators
                [--verbose]               A line per ${LISTING_STRETCH_MS / 1000} s stretch too
`,
  options: { what: { type: "string" }, verbose: { type: "boolean", default: false } },
  run: async ({ values, data, selection, operators, workers, cache, assume, progress }) => {
    const what = values.what !== undefined ? new RegExp(values.what) : undefined;
    const records = await selectedRecords(data, selection, "listing", { workers, cache, assume, operators, progress });
    const byFixture = new Map<string, HitRecord[]>();
    for (const r of records) if (!operators.length || operators.includes(r.operator)) byFixture.set(r.fixture, [...(byFixture.get(r.fixture) ?? []), r]);
    const ops = data().operators;
    const name = (w: string) => w.split("+").map((x) => x.replace(/^(chr_\d+_[a-z0-9]+):/, (_, op: string) => `${ops[op]?.name ?? op}:`)).join("+");
    const all: ListingGap[] = [];
    const out: string[] = [];
    for (const [f, rs] of byFixture) {
      const gaps = listingGaps(rs, what);
      all.push(...gaps);
      out.push(...listingGapLines(shortId(basename(f, ".json")), gaps, { stretches: values.verbose, name }));
    }
    if (byFixture.size > 1) {
      const by = new Map<string, { on: number; off: number }>();
      for (const g of all) {
        const e = by.get(g.what) ?? { on: 0, off: 0 };
        if (g.side === "on") e.on++;
        if (g.side === "off") e.off++;
        by.set(g.what, e);
      }
      const on = all.filter((g) => g.side === "on").length;
      const off = all.filter((g) => g.side === "off").length;
      out.push("", `${byFixture.size} logs: ${all.length} engine-only kit buff(s) at hits, ${on} on by damage, ${off} off; the kit buffs most often on:`, ...[...by].filter(([, e]) => e.on > 0).sort((a, b) => b[1].on - a[1].on).slice(0, 10).map(([w, e]) => `  ${String(e.on).padStart(5)} on ${String(e.off).padStart(5)} off  ${name(w)}`));
    }
    return out.join("\n");
  },
});
