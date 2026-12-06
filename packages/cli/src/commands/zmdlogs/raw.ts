// `efsim zmdlogs raw <fixture | id>`: a battle's raw detail as ZMDLogs recorded it (packages/logs/src/zmdraw.ts), moved
// out of commands/zmdlogs.ts in round 32 (the backlog's point 1: the older views one per edit, their usage and output
// the same), with `--lanes` (round 32, the round-33-stages report point 1). Offline unless `--fetch` (round 52, the
// round-50-signs report point 1: a no-network round fetched an uncached battle without asking).

import { battleIdOf, cachedRawDetail, formatRaw, rawDetail, rawDir, rawLaneSummary, readDevFixture, shownBattleId } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "raw",
  replaying: false,
  usage: `  efsim zmdlogs raw <fixture | id>        A battle's raw detail as ZMDLogs recorded it: buff lanes (key, target,
                                          source, start–end, effects) and events (key, value, the skill a Stagger is
                                          credited to). A lane's end is a logged event's time near its last listed
                                          hit, not the buff's expiry (zmdlogs lanes brackets it). From the
                                          git-ignored cache (filled by import and refresh) only; never a hold-out
                [--fetch]                 An uncached battle: fetch it once from zmdlogs.com into the cache (refused
                                          without it: "not cached")
                [--buffs <regex>] [--events <regex>]  Only buff lanes / events whose key matches
                [--from s] [--to s]       Only events inside the window and lanes overlapping it (a lane spanning
                                          an edge marked so): what the log records inside an away stretch
                [--lanes]                 Instead: per lane type its count, sources and targets (does the log
                                          record an enemy's actions? an enemy lane?), and for a fixture its buff
                                          lane keys against the buffs its hits list (does the export record a
                                          buff at all? the lanes are the listing but for a few, round 54); never
                                          read the cache's files (node_modules/.cache/efsim/zmdlogs/ holds the
                                          hold-outs' too)
`,
  options: { buffs: { type: "string" }, events: { type: "string" }, lanes: { type: "boolean", default: false }, from: { type: "string" }, to: { type: "string" }, fetch: { type: "boolean", default: false } },
  run: async ({ values, args, progress }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error("zmdlogs raw takes one fixture file, fixture id or battle id (--buffs <regex>, --events <regex>)");
    // A fixture's file or id (0c14, as every view takes it) first, then a battle id (round 25, the same-ms report
    // point 4: `raw 2fd9` asked zmdlogs.com for btl_upload_2fd9).
    const fixture = (() => {
      if (arg.startsWith("btl_")) return undefined;
      if (arg.endsWith(".json")) return readDevFixture(arg);
      try {
        return readDevFixture(arg);
      } catch {
        return undefined;
      }
    })();
    const battleId = fixture?.provenance.battleId ?? battleIdOf(arg);
    const cached = cachedRawDetail(battleId);
    if (cached === null && !values.fetch) throw new Error(`zmdlogs raw: not cached: ${shownBattleId(battleId)} (not in ${rawDir()}); zmdlogs raw ${arg} --fetch downloads it once from zmdlogs.com`);
    const { detail, fetched } = cached !== null ? { detail: cached, fetched: false } : await rawDetail(battleId);
    if (fetched) progress(`fetched ${shownBattleId(battleId)} once from zmdlogs.com; cached in ${rawDir()}`);
    if (values.lanes) return rawLaneSummary(detail, fixture);
    const ms = (v: string | undefined, name: string) => {
      if (v === undefined) return undefined;
      const s = Number(v);
      if (!Number.isFinite(s)) throw new Error(`zmdlogs raw: --${name} takes seconds (as the fight's clock prints them: 104.88)`);
      return Math.round(s * 1000);
    };
    const [fromMs, toMs] = [ms(values.from, "from"), ms(values.to, "to")];
    return formatRaw(detail, { ...(values.buffs !== undefined ? { buffs: values.buffs } : {}), ...(values.events !== undefined ? { events: values.events } : {}), ...(fromMs !== undefined ? { fromMs } : {}), ...(toMs !== undefined ? { toMs } : {}) });
  },
});
