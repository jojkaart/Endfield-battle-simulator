// `efsim zmdlogs import`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { battleIdOf, cacheRawDetail, cachedRawDetail, cachedRawExport, cacheRawExport, missingEnemyFacts, importBattle, offsetsReport, rawDir, readLogFixture, severalTargetsLines, severalTargetsScreen } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { subcommand } from "./subcommand.ts";

const importView = subcommand({
  name: "import",
  replaying: false,
  usage: `  efsim zmdlogs import <battle id>        Turn a ZMDLogs battle into fixtures/pending/zmdlogs-<id>.json
                                          (fixtures/multi-target/ when it hit several enemies), from the cached
                                          detail and export where screen left them (else fetched once, cached),
                                          then print the new log's build-offset screen (a candidate to fit, or to
                                          record as the fixture's openOffsets, before snapshots:update)
                [--enemy-level n]         (default: the stage's, else inferred from total damage on a clear)
                [--detail file] [--export-file file]  Use an already downloaded /api/battles/<id> response / export
                [--dir verified]          Into fixtures/ instead of fixtures/pending/
                [--no-offsets]            Skip the offsets screen (a replay of the new log: seconds to a minute)
                [--note text]             Extra provenance note (repeatable)
`,
  options: { detail: { type: "string" }, dir: { type: "string", multiple: true, default: [] }, "enemy-level": { type: "string" }, "export-file": { type: "string" }, "no-offsets": { type: "boolean", default: false }, note: { type: "string", multiple: true, default: [] } },
  run: async ({ values, args, data, usage }) => {
    const [arg] = args;
    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${usage}`;
    // Round 27 (the 1.7 log refresh report point 5): the cached detail and export first (screen leaves them), each
    // fetched once otherwise; a single-target log into fixtures/pending/ (`--dir verified`: fixtures/).
    if (args.length !== 1 || !arg) throw new Error(refusal);
    const battleId = battleIdOf(arg);
    const dir = values.dir.length ? values.dir : ["pending"];
    if (dir.length !== 1 || (dir[0] !== "pending" && dir[0] !== "verified")) throw new Error("zmdlogs import --dir takes pending (the default) or verified");
    const detail = values.detail !== undefined ? (JSON.parse(readFileSync(values.detail, "utf8")) as unknown) : cachedRawDetail(battleId);
    const exported = values["export-file"] !== undefined ? (JSON.parse(readFileSync(values["export-file"], "utf8")) as unknown) : cachedRawExport(battleId);
    if (values.detail !== undefined) cacheRawDetail(battleId, detail);
    if (values["export-file"] !== undefined) cacheRawExport(battleId, exported);
    const file = await importBattle(data(), battleId, {
      ...(values["enemy-level"] !== undefined ? { enemyLevel: Number(values["enemy-level"]) } : {}),
      notes: values.note,
      ...(detail !== null ? { detail } : {}),
      ...(exported !== null ? { exported } : {}),
      keepDetail: (d) => cacheRawDetail(battleId, d),
      keepExport: (e) => cacheRawExport(battleId, e),
      dir: dir[0],
    });
    const fetchedNote = [detail === null ? "the detail" : "", exported === null ? "the export" : ""].filter(Boolean);
    // Round 22 (the Estella-Akekuri report point 2): an enemy fact the data lacks stops a replay later, far from here.
    const enemy = (JSON.parse(readFileSync(file, "utf8")) as { enemy: { id: string } }).enemy.id;
    const missing = missingEnemyFacts(data(), enemy);
    const out = [`wrote ${file}${fetchedNote.length ? ` (fetched ${fetchedNote.join(" and ")} once; cached in ${rawDir()})` : " (from the cache: nothing fetched)"}`];
    if (missing.length) out.push(`the enemy ${enemy} lacks in the data: ${missing.join("; ")} (efsim gamedata enemy ${enemy})`);
    // Round 28 (the 1.7 builds report point 4): several targets under one id, from the hits alone, before any check.
    const written = readLogFixture(file);
    out.push(...severalTargetsLines(written, severalTargetsScreen(data(), written)));
    // Round 27 (the 1.7 log refresh report point 1): the new log's offsets screen now, not after a failed snapshots run.
    if (!values["no-offsets"] && !file.includes("/multi-target/")) {
      process.stderr.write(`zmdlogs import: the build-offset screen of the new log (a replay: seconds to a minute; --no-offsets skips it)\n`);
      out.push("", await offsetsReport(data, { named: [file] }, { workers: undefined, cache: false, progress: (l) => process.stderr.write(l + "\n") }));
    }
    out.push("", "Next (docs/accuracy-plan.md \"After import\"): the hold-out draw before any check is read (node scripts/holdout-split.ts draw --seed <n> <new fixtures…>).");
    return out.join("\n");
  },
});

export default importView;
