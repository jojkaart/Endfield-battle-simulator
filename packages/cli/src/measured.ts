// The per-fight records measure kept for a view (round 44, the round-43-resources report point 3 and the
// round-43-time-gates report point 3: `zmdlogs resources --all` and the gates' ranking replayed every development log,
// 25 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code), read from
// measure's answer cache (this checkout's code, the fixture's content, the run's readings) through @efsim/logs
// keptRecords (round 46, the round-44-tools report point 1: before, this module imported scripts/measured-records.ts
// at run time, typed by hand). `keptFrom` (a view's --kept-from <ref>; round 46, the round-45-time-gates report point
// 1): another commit's kept records, nothing replayed. Development logs only: devFixtures' files, a hold-out refused there.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { devFixtures, keptElsewhere, keptElsewhereHint, keptLine, keptRecords, RECORD_VIEW_MODULES, type AllSelection, type KeptRest, type MeasuredRecords, type RecordView } from "@efsim/logs";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/**
 * The module whose function makes each view's records: @efsim/logs RECORD_VIEW_MODULES, the kinds' one declaration
 * (round 68, the backlog-after-round-66 point 5: a new kind was a line here too).
 */
const RECORD_MODULES: Readonly<Record<MeasuredView, string>> = RECORD_VIEW_MODULES;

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

/**
 * Where a view's records come from: `fresh` none (every log replayed), `keptFrom` a commit's code (none replayed).
 * `all`: the selection was --all (allSelection), so the kept line says what it left out.
 */
export interface MeasuredOptions {
  readonly fresh?: boolean;
  readonly keptFrom?: string | undefined;
  readonly all?: AllSelection | undefined;
  /**
   * No line: a second record of the same kept answers beside the first's, whose line said it (gates' `gateWindows`
   * beside its `gates` rows: a log kept with rows but no windows is the view's own "Combo windows: none from n log(s)"
   * line). A view reading one record says its count with `rest` instead (round 70, the round-68-measure-lock report
   * point 6).
   */
  readonly quiet?: boolean;
  /** What the view does with the logs without kept records (keptLine's words): replays them (the default) or leaves them out. */
  readonly rest?: KeptRest;
}

/**
 * What an --all selection with these operators left out (round 60, the round-59-combo-windows report point 7): the
 * several-targets logs (devFixtures `multi`) with any of them, which the views' --all (verified and pending) skips;
 * undefined where the selection isn't --all.
 */
export function allSelection(all: boolean, operators: readonly string[]): AllSelection | undefined {
  if (!all) return undefined;
  return { severalLeftOut: devFixtures({ dirs: ["multi"] }).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator))).length };
}

/**
 * The records measure kept for these development fixtures (devFixtures' files) at this code (or `keptFrom`'s) and
 * readings, by file, and the line saying how many (empty and no line with `fresh`).
 */
export function measuredRecords<V extends MeasuredView>(view: V, files: readonly string[], assume: Readonly<Record<string, string>>, opts: MeasuredOptions = {}): { readonly kept: ReadonlyMap<string, NonNullable<MeasuredRecords[V]>>; readonly line: string | null } {
  if (opts.fresh && opts.keptFrom !== undefined) throw new Error("--fresh and --kept-from: one or the other (--fresh replays every log at this code, --kept-from reads a commit's kept records)");
  if (opts.fresh) return { kept: new Map(), line: null };
  const { kept } = keptRecords(view, files, assume, opts.keptFrom !== undefined ? { from: opts.keptFrom } : {});
  if (opts.quiet) return { kept, line: null };
  const note = opts.keptFrom !== undefined && kept.size ? keptFromNote(view, opts.keptFrom) : null;
  // None kept at this code for some logs: the newest commit whose code has them (round 60, the round-58-records-views
  // report point 1).
  const hint = opts.keptFrom === undefined && kept.size < files.length ? keptElsewhereHint(view, keptElsewhere(view, files, assume), files.length) : "";
  return { kept, line: `${keptLine(view, kept.size, files.length, opts.keptFrom, opts.all, opts.rest)}${note ? `\n${note}` : ""}${hint ? `\n${hint}` : ""}` };
}

/**
 * The line a view reading kept records prints before it replays the `left` logs measure kept none for at this code
 * (round 52, the round-51-energy report point 3: `resources --all` at a new commit replayed everything under the lock,
 * unannounced); null with nothing left or with --fresh (asked for).
 */
export function keptMissingLine(sub: string, left: number, fresh: boolean): string | null {
  if (!left || fresh) return null;
  // The commit replaysLeft found the records kept at (round 60, the round-58-records-views report point 1): said here,
  // before the lock's queue, where the agent decides whether to wait.
  const at = lastLeft ? keptElsewhere(lastLeft.view as MeasuredView, lastLeft.files, lastLeft.assume) : null;
  const ref = at ? `--kept-from ${at.commit} (measure kept ${at.kept} of these logs' records there, ${at.back ? `${at.back} commit(s) back` : "at HEAD"}: nothing replayed)` : "--kept-from <ref> (a commit measure ran at, nothing replayed)";
  return `zmdlogs ${sub}: no kept records at this code for ${left} log(s): \`npm run measure\` first (background mode, about a minute for every log, its records kept), or ${ref}; queueing for the test lock to replay them`;
}

/** The last replaysLeft call's selection (keptMissingLine's hint reads it: the dispatcher calls one, then the other). */
let lastLeft: { readonly view: string; readonly files: readonly string[]; readonly assume: Readonly<Record<string, string>> } | null = null;

/** How many of these fixtures a view would replay: those measure kept no records for (all with `fresh`, none with `keptFrom`). */
export function replaysLeft(view: MeasuredView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: MeasuredOptions = {}): number {
  if (opts.keptFrom !== undefined || opts.rest === "left out") return 0;
  lastLeft = { view, files, assume };
  if (opts.fresh) return files.length;
  return files.length - keptRecords(view, files, assume).kept.size;
}
