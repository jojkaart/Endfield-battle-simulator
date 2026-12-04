// `efsim zmdlogs screen`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { battleIdOf, shownBattleId, cacheRawDetail, cachedRawDetail, cachedRawExport, rawExport, exportsCached, screenExport, ZMDLOGS_GAP_MS, developmentUploads, existingFixture, isHoldout, screenDetail, screenLines, rawDetail, rawDir } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { subcommand } from "./subcommand.ts";

const screen = subcommand({
  name: "screen",
  replaying: false,
  usage: `  efsim zmdlogs screen <battle id…>       A candidate log against docs/accuracy-plan.md "Choosing logs" before an
                                          import: parser v59+, every operator level 90 with a kit, one target, the
                                          stage in DungeonTable, the enemy in the data and the facts it lacks (rank,
                                          Stagger nodes, super armor), length, clear, already a fixture, its
                                          account's count of development logs (never its name); a hold-out is
                                          refused unread. From the raw cache; nothing written to the repository
                [--fetch]                 Download the details the cache lacks (4 s apart; into the cache)
                [--detail file]           One battle's already downloaded /api/battles/<id> response (then cached)
                [--export] [--version v]  The export stage instead (the 64 KB loadout, before the detail): levels,
                                          kits (the virtual Endministrator as the importer reads it), builds,
                                          weapons, and what the export carries of parser, stage, enemy, length and
                                          game version; each export read is a screened loadout (candidates --budget)
`,
  // --detail as zmdlogs' shared ones (other views read them too).
  options: { detail: { type: "string" }, export: { type: "boolean", default: false }, fetch: { type: "boolean", default: false }, version: { type: "string" } },
  run: async ({ values, args, data }) => {
    // Round 22 (the Estella-Akekuri report point 1): docs/accuracy-plan.md "Choosing logs" as checks, before import.
    const ids = args;
    if (!ids.length) throw new Error("zmdlogs screen takes battle ids (btl_upload_… or the 12-character id; --detail file for one, --fetch to download what isn't cached)");
    if (values.detail !== undefined && ids.length !== 1) throw new Error("zmdlogs screen --detail <file> goes with one battle id");
    const uploads = developmentUploads(rawDir());
    const out: string[] = [];
    let fetched = 0;
    if (values.export) {
      // Round 27 (the 1.7 log refresh report point 3): the export stage, each export read a screened loadout.
      if (values.detail !== undefined) throw new Error("zmdlogs screen --export reads exports (cached, --fetch downloads them); --detail is the detail stage's");
      let usable = 0;
      for (const arg of ids) {
        const battleId = battleIdOf(arg);
        if (isHoldout(battleId)) {
          out.push(`${shownBattleId(battleId)}: hold-out (refused, not read)`);
          continue;
        }
        let exported = cachedRawExport(battleId);
        if (exported === null && values.fetch) {
          if (fetched++) await new Promise((r) => setTimeout(r, ZMDLOGS_GAP_MS));
          exported = (await rawExport(battleId)).exported;
          process.stderr.write(`fetched ${shownBattleId(battleId)}'s export once from zmdlogs.com; cached in ${rawDir()}/exports\n`);
        }
        if (exported === null) {
          out.push(`${shownBattleId(battleId)}: no export (not in ${rawDir()}/exports: --fetch downloads it, 3.5 s apart)`);
          continue;
        }
        const row = screenExport(data(), battleId, exported, { fixture: existingFixture(battleId), ...(values.version !== undefined ? { version: values.version } : {}) });
        if (row.verdict === "usable") usable++;
        out.push(...screenLines(row));
      }
      out.push(`${usable} usable at the export; ${exportsCached()} export(s) in the cache (the screened loadouts: zmdlogs candidates --budget n --since <date>). Nothing here is written to the repository; no account is named.`);
      return out.join("\n");
    }
    for (const arg of ids) {
      const battleId = battleIdOf(arg);
      if (isHoldout(battleId)) {
        out.push(`${shownBattleId(battleId)}: hold-out (refused, not read)`);
        continue;
      }
      let detail: unknown = values.detail !== undefined ? (JSON.parse(readFileSync(values.detail, "utf8")) as unknown) : cachedRawDetail(battleId);
      if (detail === null && values.fetch) {
        // The documented gap between requests (docs/accuracy-plan.md "Choosing logs": 3 s or more).
        if (fetched++) await new Promise((r) => setTimeout(r, 4000));
        detail = (await rawDetail(battleId)).detail;
        process.stderr.write(`fetched ${shownBattleId(battleId)} once from zmdlogs.com; cached in ${rawDir()}\n`);
      }
      if (detail === null) {
        out.push(`${shownBattleId(battleId)}: no detail (not in ${rawDir()}: --fetch downloads it, 4 s apart; --detail <file> reads one)`);
        continue;
      }
      if (values.detail !== undefined) cacheRawDetail(battleId, detail);
      out.push(...screenLines(screenDetail(data(), battleId, detail, { uploads, fixture: existingFixture(battleId) })));
    }
    out.push("Nothing here is written to the repository; no account is named (a count of the cached development logs it uploaded). Import a usable one with efsim zmdlogs import <battle id>.");
    return out.join("\n");
  },
});

export default screen;
