// The per-fight records measure kept for a view (round 44, the round-43-resources report point 3 and the
// round-43-time-gates report point 3: `zmdlogs resources --all` and the gates' ranking replayed every development log,
// 25 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code), read from
// measure's answer cache (this checkout's code, the fixture's content, the run's readings) through @efsim/logs
// keptRecords (round 46, the round-44-tools report point 1: before, this module imported scripts/measured-records.ts
// at run time, typed by hand). `keptFrom` (a view's --kept-from <ref>; round 46, the round-45-time-gates report point
// 1): another commit's kept records, nothing replayed. Development logs only: devFixtures' files, a hold-out refused there.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { keptLine, keptRecords, type MeasuredRecords, type RecordView } from "@efsim/logs";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/**
 * The module whose function makes each view's records (scripts/measured-records.ts recordsOf): what a kept record
 * judged at its commit (a gate row's window, a window's opener) is that module's code there.
 */
const RECORD_MODULES: Readonly<Record<MeasuredView, string>> = {
  resources: "packages/logs/src/resourcesview.ts",
  gates: "packages/logs/src/gatesview.ts",
  gateWindows: "packages/logs/src/gatesview.ts",
  bias: "packages/logs/src/bias.ts",
};

/**
 * With --kept-from: a note where the view's record module differs between `ref` and the tree (round 48, the
 * round-47-combo-windows report point 3: `gates --kept-from 735acfc` printed Camille's 16 shut presses a later
 * gatesview.ts no longer judges), else null.
 */
export function keptFromNote(view: MeasuredView, ref: string, root = ROOT): string | null {
  const file = RECORD_MODULES[view];
  const r = spawnSync("git", ["diff", "--quiet", ref, "--", file], { cwd: root });
  return r.status === 1 ? `${view}: ${file} differs between ${ref} and this tree: the kept records' own judgements are that commit's (--fresh replays with this code's)` : null;
}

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
  const note = opts.keptFrom !== undefined && kept.size ? keptFromNote(view, opts.keptFrom) : null;
  return { kept, line: `${keptLine(view, kept.size, files.length, opts.keptFrom)}${note ? `\n${note}` : ""}` };
}

/**
 * The line a view reading kept records prints before it replays the `left` logs measure kept none for at this code
 * (round 52, the round-51-energy report point 3: `resources --all` at a new commit replayed everything under the lock,
 * unannounced); null with nothing left or with --fresh (asked for).
 */
export function keptMissingLine(sub: string, left: number, fresh: boolean): string | null {
  if (!left || fresh) return null;
  return `zmdlogs ${sub}: no kept records at this code for ${left} log(s): \`npm run measure\` first (background mode, about a minute for every log, its records kept), or --kept-from <ref> (a commit measure ran at, nothing replayed); queueing for the test lock to replay them`;
}

/** How many of these fixtures a view would replay: those measure kept no records for (all with `fresh`, none with `keptFrom`). */
export function replaysLeft(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: MeasuredOptions = {}): number {
  if (opts.keptFrom !== undefined) return 0;
  return files.length - measuredRecords(view, files, assume, opts).kept.size;
}
