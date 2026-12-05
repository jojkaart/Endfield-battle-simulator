// The per-fight records measure kept for a view (round 44, the round-43-resources report point 3 and the
// round-43-time-gates report point 3: `zmdlogs resources --all` and the gates' ranking replayed every development log,
// 25 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code), read from
// measure's answer cache (this checkout's code, the fixture's content, the run's readings) through @efsim/logs
// keptRecords (round 46, the round-44-tools report point 1: before, this module imported scripts/measured-records.ts
// at run time, typed by hand). `keptFrom` (a view's --kept-from <ref>; round 46, the round-45-time-gates report point
// 1): another commit's kept records, nothing replayed. Development logs only: devFixtures' files, a hold-out refused there.

import { keptLine, keptRecords, type MeasuredRecords, type RecordView } from "@efsim/logs";

/** The views whose records measure keeps (@efsim/logs RECORD_VIEWS). */
export type MeasuredView = RecordView;

/** Where a view's records come from: `fresh` none (every log replayed), `keptFrom` a commit's code (none replayed). */
export interface MeasuredOptions {
  readonly fresh?: boolean;
  readonly keptFrom?: string | undefined;
}

/**
 * The records measure kept for these development fixtures (devFixtures' files) at this code (or `keptFrom`'s) and
 * readings, by file, and the line saying how many (empty and no line with `fresh`).
 */
export function measuredRecords<V extends MeasuredView>(view: V, files: readonly string[], assume: Readonly<Record<string, string>>, opts: MeasuredOptions = {}): { readonly kept: ReadonlyMap<string, NonNullable<MeasuredRecords[V]>>; readonly line: string | null } {
  if (opts.fresh && opts.keptFrom !== undefined) throw new Error("--fresh and --kept-from: one or the other (--fresh replays every log at this code, --kept-from reads a commit's kept records)");
  if (opts.fresh) return { kept: new Map(), line: null };
  const { kept } = keptRecords(view, files, assume, opts.keptFrom !== undefined ? { from: opts.keptFrom } : {});
  return { kept, line: keptLine(view, kept.size, files.length, opts.keptFrom) };
}

/** How many of these fixtures a view would replay: those measure kept no records for (all with `fresh`, none with `keptFrom`). */
export function replaysLeft(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: MeasuredOptions = {}): number {
  if (opts.keptFrom !== undefined) return 0;
  return files.length - measuredRecords(view, files, assume, opts).kept.size;
}
