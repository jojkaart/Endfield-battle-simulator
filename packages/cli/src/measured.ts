// The per-fight records measure kept for a view (round 44, the round-43-resources report point 3 and the
// round-43-time-gates report point 3: `zmdlogs resources --all` and the gates' ranking replayed every development log,
// 25 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
// scripts/measured-records.ts reads them from measure's answer cache (this checkout's code, the fixture's content, the
// run's readings); it is imported at run time, as viewlock.ts spawns scripts/testlock.ts, so a checkout without it reads
// none and the view replays every log. Development logs only: devFixtures' files, a hold-out refused there.

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** The views whose records measure keeps (scripts/measured-records.ts RECORD_VIEWS). */
export type MeasuredView = "resources" | "gates" | "bias";

interface RecordsModule {
  keptRecords(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>): { kept: Map<string, unknown>; missing: string[] };
  keptLine(view: string, kept: number, total: number): string;
}

let mod: Promise<RecordsModule | null> | undefined;
const recordsModule = () =>
  (mod ??= (async () => {
    const file = join(ROOT, "scripts", "measured-records.ts");
    if (!existsSync(file)) return null;
    try {
      return (await import(pathToFileURL(file).href)) as RecordsModule;
    } catch {
      return null;
    }
  })());

/**
 * The records measure kept for these development fixtures (devFixtures' files) at this code and readings, by file, and
 * the line saying how many (empty and no line with `fresh`, or where the checkout can't read them).
 */
export async function measuredRecords<T>(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: { readonly fresh?: boolean } = {}): Promise<{ readonly kept: ReadonlyMap<string, T>; readonly line: string | null }> {
  const m = opts.fresh ? null : await recordsModule();
  if (!m) return { kept: new Map(), line: null };
  const { kept } = m.keptRecords(view, files, assume);
  return { kept: kept as Map<string, T>, line: m.keptLine(view, kept.size, files.length) };
}

/** How many of these fixtures a view would replay: those measure kept no records for (all with `fresh`). */
export async function replaysLeft(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: { readonly fresh?: boolean } = {}): Promise<number> {
  const { kept } = await measuredRecords(view, files, assume, opts);
  return files.length - kept.size;
}
