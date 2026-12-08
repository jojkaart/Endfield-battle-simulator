// Round 60 (the backlog-after-round-58 point 2, a totals-only measure): can a variant tree's entryOfCheck run on this
// tree's check? Per development log: this tree's check (snapshotentry.ts composeCheck: the replay, engineHits,
// checkLog), the variant tree's entryOfCheck on it (its @efsim/logs imported by path, beside this checkout's), and the
// variant tree's own snapshotEntry, compared entry for entry, with each part's seconds. A variant tree is an at-commit
// copy with the totals rule's patch (`node scripts/at-commit.ts HEAD --patch <diff>`).
// Run: node scripts/probes/totals/cross-tree-entry.ts <variant tree> <ids…>
// Round 60 with LEAVING_EDGE_MS ×4 (scratch patch on 825a5af): 3aa6, 9c6e, e82d, 40d9 the same entry as the variant's
// own (9c6e's moved), the cross entry 0.01–1.0 s against the variant's full 0.3–18 s. The variant's entryOfCheck needs
// the variant tree's own GameData (its fixtureData refuses another module instance's: "derived by hand"), so a worker
// loads the data twice. The hold-outs aren't read (devFixtures).
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadGameData } from "@efsim/data";
import { composeCheck, devFixtures, entryOfCheck, fixtureData, type SnapshotEntry } from "@efsim/logs";
import type { GameData } from "@efsim/engine";
import type { LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
const [tree, ...ids] = process.argv.slice(2);
if (!tree || !ids.length) throw new Error("usage: node scripts/probes/totals/cross-tree-entry.ts <variant tree> <ids…>");
/** The variant tree's own modules, of whatever commit: what the probe calls of them. */
interface VariantLogs {
  entryOfCheck(raw: GameData, fx: LogFixture, check: unknown): SnapshotEntry;
  snapshotEntry(raw: GameData, fx: LogFixture): SnapshotEntry;
}
const variant = (await import(pathToFileURL(join(resolve(tree), "packages/logs/src/index.ts")).href)) as VariantLogs;
const vdata = ((await import(pathToFileURL(join(resolve(tree), "packages/data/src/index.ts")).href)) as { loadGameData(): GameData }).loadGameData();
const data = loadGameData();
const sec = (a: number, b: number) => ((b - a) / 1000).toFixed(2);
for (const { short, fx } of devFixtures({ ids })) {
  const t0 = performance.now();
  const check = composeCheck(fixtureData(data, fx), fx);
  const t1 = performance.now();
  const own = entryOfCheck(data, fx, check);
  const cross = variant.entryOfCheck(vdata, fx, check);
  const t2 = performance.now();
  const full = variant.snapshotEntry(vdata, fx);
  const t3 = performance.now();
  const same = JSON.stringify(cross.entry) === JSON.stringify(full.entry);
  const moved = JSON.stringify(own.entry) !== JSON.stringify(full.entry);
  process.stdout.write(`${short}: the cross entry ${same ? "is" : "differs from"} the variant's own; the variant ${moved ? "moved" : "didn't move"} the entry; this tree's check ${sec(t0, t1)} s, the cross entry ${sec(t1, t2)} s, the variant's full entry ${sec(t2, t3)} s\n`);
  if (!same) for (const [k, v] of Object.entries(full.entry["totals"] ?? {})) if (cross.entry["totals"]?.[k] !== v) process.stdout.write(`  ${k}: cross ${cross.entry["totals"]?.[k]}, the variant's own ${v}\n`);
}
