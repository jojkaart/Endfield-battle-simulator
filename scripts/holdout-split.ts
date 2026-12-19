// Registers a log in the hold-out split's `development` list (fixtures/holdout/holdout.json) without anyone seeing
// the file: agents never open, list or grep fixtures/holdout/ (CLAUDE.md "Hold-out logs"), but a new development log
// counts as "earlier pending" on the scoreboard until that list has it. The script edits the list's text in place
// (the hold-out list and everything outside the development array stay byte for byte), checks the result by parsing
// it, and prints only the id it added and the development list's length; never a hold-out entry, never the file.
//
// Usage: node scripts/holdout-split.ts draw --seed <n|YYYY-MM-DD> <fixture…> [--dry-run]
//          (a date is read as the number with its dashes removed, 2026-12-18 → 20261218, and said so: the
//          batch-6-mimino report point 6: CLAUDE.md says `--seed <date>`)
//          a refresh's new logs (fixtures/pending/ or fixtures/, none in the split yet): a third of them (rounded) drawn
//          as hold-outs as Python's `random.seed(n); random.sample(sorted(ids), k)` draws them (scripts/pyrandom.ts:
//          earlier rounds' seeds draw the same logs), moved to fixtures/holdout/ and appended to the hold-out list; the
//          rest registered as development (moved to fixtures/pending/ when under fixtures/). Prints counts only, never
//          which log went where. Run it before any check of the new logs is read (docs/accuracy-plan.md "After import")
//        node scripts/holdout-split.ts add-development <fixture…>
//          a fixture under fixtures/pending/ (path, file name or id: zmdlogs-207fff414d82, 207fff414d82); then
//          `npm run snapshots:update` moves the log from "earlier pending" to "development" on the scoreboard
//        node scripts/holdout-split.ts group <fixture…>
//          for logs under fixtures/pending/: "development" or "earlier pending" (nothing about the hold-outs)
//
// A log that is in the hold-out list is refused without saying anything more. `draw` (round 27, the 1.7 log refresh
// report point 2: the 1.7 refresh drew its eight by a scratch Python script and a scratch JSON editor) is the only way
// a log becomes a hold-out here; it says how many, never which. Never `git diff` / `git show` holdout.json: its diff
// hunk may show hold-out ids beside the new line (the script warns when the file's layout would put one on a changed
// line). After a draw, commit with `git add fixtures/holdout fixtures/pending` and never `git status` without
// `-- . ':!fixtures/holdout'` (CLAUDE.md "Hold-out logs").

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { HOLDOUT_EXCLUDE_ARG } from "./holdout-paths.ts";
import { pythonSample } from "./pyrandom.ts";
import { printSubcommandHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SPLIT = "fixtures/holdout/holdout.json";

export interface AddResult {
  /** The file's new text (the same text when the id was there already). */
  readonly text: string;
  readonly added: boolean;
  /** The development list's length after the change. */
  readonly development: number;
  /** Whether a line the change touches also holds a hold-out id (then a diff of the file would show it). */
  readonly holdoutOnChangedLine: boolean;
}

/** A fixture argument as its id (zmdlogs-…), checked to be a log under fixtures/pending/ of `root`. */
export function pendingId(arg: string, root: string = ROOT): string {
  const name = basename(arg).replace(/\.json$/, "");
  const id = name.startsWith("zmdlogs-") ? name : `zmdlogs-${name}`;
  if (!/^zmdlogs-[0-9a-z]+$/.test(id)) throw new Error(`${arg}: not a log id (zmdlogs-<hex>)`);
  if (/(^|\/)holdout\//.test(arg)) throw new Error(`${arg}: a hold-out path; only fixtures/pending/ logs are registered`);
  if (!existsSync(join(root, "fixtures/pending", `${id}.json`))) throw new Error(`${arg}: no fixtures/pending/${id}.json`);
  return id;
}

interface Split {
  readonly development: readonly string[];
  readonly holdout: readonly string[];
}

function parseSplit(text: string): Split {
  const s = JSON.parse(text) as Partial<Split>;
  const strings = (x: unknown) => Array.isArray(x) && x.every((v) => typeof v === "string");
  if (!strings(s.development) || !strings(s.holdout)) throw new Error("holdout.json: expected { development: string[], holdout: string[] }");
  return s as Split;
}

/**
 * The split file's text with `id` added to its development list: in sorted position when the list is sorted, else
 * at its end, in the list's own separator. Only the development array's text changes; the result is parsed and
 * compared (the development list gains exactly `id`, the hold-out list is unchanged) before it's returned.
 */
export function addDevelopment(text: string, id: string): AddResult {
  const before = parseSplit(text);
  if (before.holdout.includes(id)) throw new Error(`${id} is in the hold-out list: not registered (and nothing more is said about that list)`);
  if (before.development.includes(id)) return { text, added: false, development: before.development.length, holdoutOnChangedLine: false };
  const next = insertInList(text, "development", id);
  const now = parseSplit(next);
  const expected = [...before.development, id].sort();
  if (JSON.stringify([...now.development].sort()) !== JSON.stringify(expected) || JSON.stringify(now.holdout) !== JSON.stringify(before.holdout)) {
    throw new Error("holdout.json: the edit didn't add exactly the one development entry; nothing written");
  }
  // The changed lines: those of the new text that the old text lacks (a line-level diff without showing either).
  const oldLines = new Set(text.split("\n"));
  const changed = next.split("\n").filter((l) => !oldLines.has(l));
  const holdoutOnChangedLine = changed.some((l) => before.holdout.some((h) => l.includes(h)));
  return { text: next, added: true, development: now.development.length, holdoutOnChangedLine };
}

/**
 * The split file's text with `id` added to its hold-out list (`draw`), the same way: only that array's text changes,
 * checked by parsing (the hold-out list gains exactly `id`, the development list is unchanged). Refuses an id already
 * in either list. Returns the text only: the caller prints counts.
 */
export function addHoldout(text: string, id: string): string {
  const before = parseSplit(text);
  if (before.holdout.includes(id) || before.development.includes(id)) throw new Error(`${id} is in the split already: not drawn`);
  const next = insertInList(text, "holdout", id);
  const now = parseSplit(next);
  if (JSON.stringify([...now.holdout].sort()) !== JSON.stringify([...before.holdout, id].sort()) || JSON.stringify(now.development) !== JSON.stringify(before.development)) {
    throw new Error("holdout.json: the edit didn't add exactly the one hold-out entry; nothing written");
  }
  return next;
}

/** `id` inserted into one of the split's arrays (sorted position when it's sorted, else its end; the array's own separator). */
function insertInList(text: string, list: "development" | "holdout", id: string): string {
  const key = new RegExp(`"${list}"\\s*:\\s*\\[`).exec(text);
  if (!key) throw new Error(`holdout.json: no ${list} array`);
  const open = key.index + key[0].length;
  const close = text.indexOf("]", open);
  if (close < 0) throw new Error(`holdout.json: the ${list} array isn't closed`);
  const body = text.slice(open, close);
  const items = [...body.matchAll(/"(?:[^"\\]|\\.)*"/g)].map((m) => ({ start: open + (m.index as number), end: open + (m.index as number) + m[0].length, value: JSON.parse(m[0]) as string }));
  const quoted = JSON.stringify(id);
  let next: string;
  if (!items.length) {
    next = text.slice(0, open) + quoted + text.slice(open);
  } else {
    const first = items[0] as (typeof items)[number];
    const sep = items.length > 1 ? text.slice(first.end, (items[1] as (typeof items)[number]).start) : ", ";
    const sorted = items.every((it, i) => i === 0 || (items[i - 1] as (typeof items)[number]).value <= it.value);
    const after = sorted ? items.find((it) => it.value > id) : undefined;
    if (after) next = text.slice(0, after.start) + quoted + sep + text.slice(after.start);
    else {
      const last = items[items.length - 1] as (typeof items)[number];
      next = text.slice(0, last.end) + sep + quoted + text.slice(last.end);
    }
  }
  return next;
}

/** A new log's id and file: under fixtures/pending/ or fixtures/ of `root`, never a hold-out path. */
export function newLogFile(arg: string, root: string = ROOT): { readonly id: string; readonly file: string } {
  const name = basename(arg).replace(/\.json$/, "");
  const id = name.startsWith("zmdlogs-") ? name : `zmdlogs-${name}`;
  if (!/^zmdlogs-[0-9a-z]+$/.test(id)) throw new Error(`${arg}: not a log id (zmdlogs-<hex>)`);
  if (/(^|\/)holdout\//.test(arg)) throw new Error(`${arg}: a hold-out path; draw takes new logs under fixtures/pending/ or fixtures/`);
  const file = ["fixtures/pending", "fixtures"].map((d) => join(root, d, `${id}.json`)).find((f) => existsSync(f));
  if (!file) throw new Error(`${arg}: no fixtures/pending/${id}.json or fixtures/${id}.json`);
  return { id, file };
}

/** The hold-out count a draw of n new logs takes: a third, rounded (docs/accuracy-plan.md "After import"). */
export const holdoutCount = (n: number) => Math.round(n / 3);

/**
 * The draw over a split's text (no file touched): `random.seed(seed); random.sample(sorted(ids), holdoutCount(n))`
 * as the hold-outs, the rest development; the new text with both lists extended. Refuses an id already in the split.
 */
export function drawSplit(text: string, ids: readonly string[], seed: number): { readonly text: string; readonly holdout: readonly string[]; readonly development: readonly string[] } {
  const sorted = [...new Set(ids)].sort();
  if (sorted.length !== ids.length) throw new Error("draw: an id named twice");
  const split = parseSplit(text);
  for (const id of sorted) if (split.holdout.includes(id) || split.development.includes(id)) throw new Error(`${id} is in the split already: draw takes new logs only (and says nothing more about that list)`);
  const drawn = new Set(pythonSample(seed, sorted, holdoutCount(sorted.length)));
  let next = text;
  for (const id of sorted.filter((x) => drawn.has(x))) next = addHoldout(next, id);
  for (const id of sorted.filter((x) => !drawn.has(x))) next = addDevelopment(next, id).text;
  return { text: next, holdout: sorted.filter((x) => drawn.has(x)), development: sorted.filter((x) => !drawn.has(x)) };
}

/**
 * `draw`: the split drawn (drawSplit), then the hold-outs' files moved to fixtures/holdout/ and the development logs'
 * to fixtures/pending/ (from fixtures/), the split written last. Returns the counts only (the caller prints nothing
 * else). `dryRun`: nothing moved or written.
 */
export function drawFiles(args: readonly string[], seed: number, opts: { readonly root?: string; readonly dryRun?: boolean } = {}): { readonly holdout: number; readonly development: number; readonly moved: number } {
  const root = opts.root ?? ROOT;
  const logs = args.map((a) => newLogFile(a, root));
  const splitFile = join(root, SPLIT);
  const r = drawSplit(readFileSync(splitFile, "utf8"), logs.map((l) => l.id), seed);
  let moved = 0;
  if (!opts.dryRun) {
    const fileOf = new Map(logs.map((l) => [l.id, l.file]));
    for (const id of r.holdout) renameSync(fileOf.get(id) as string, join(root, "fixtures/holdout", `${id}.json`));
    for (const id of r.development) {
      const from = fileOf.get(id) as string;
      const to = join(root, "fixtures/pending", `${id}.json`);
      if (resolve(from) !== resolve(to)) {
        renameSync(from, to);
        moved++;
      }
    }
    writeFileSync(splitFile, r.text);
  }
  return { holdout: r.holdout.length, development: r.development.length, moved };
}

/** A pending log's scoreboard group from the split: "development" or "earlier pending" (a hold-out id is refused). */
export function groupOfPending(text: string, id: string): "development" | "earlier pending" {
  const s = parseSplit(text);
  if (s.holdout.includes(id)) throw new Error(`${id} is in the hold-out list`);
  return s.development.includes(id) ? "development" : "earlier pending";
}

/**
 * A draw's seed from `--seed`: a whole number, or a date `YYYY-MM-DD` read as that number with its dashes removed (the
 * batch-6-mimino report point 6: CLAUDE.md's log refresh says `--seed <date>`, and the script refused 2026-12-18).
 * `from` names the date it was read from, for the line that says so.
 */
export function seedOf(text: string | undefined): { readonly seed: number; readonly from?: string } {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? "");
  const seed = date ? Number(date.slice(1).join("")) : Number(text);
  if (text === undefined || text === "" || !Number.isSafeInteger(seed) || seed < 0) throw new Error("draw takes --seed <n> or --seed <YYYY-MM-DD> (the round's date: 2026-12-01 is read as 20261201, as earlier rounds)");
  return date ? { seed, from: text } : { seed };
}

function main(argv: readonly string[]): number {
  const [command, ...args] = argv;
  if (command === "draw") {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { seed: { type: "string" }, "dry-run": { type: "boolean", default: false } } });
    const { seed, from } = seedOf(values.seed);
    if (!positionals.length) throw new Error("draw takes the new logs (ids or paths under fixtures/pending/ or fixtures/)");
    if (from) process.stdout.write(`holdout-split: --seed ${from} read as ${seed} (the date's digits)\n`);
    const r = drawFiles(positionals, seed, { dryRun: values["dry-run"] });
    process.stdout.write(`holdout-split: ${r.holdout} hold-out(s), ${r.development} development of ${r.holdout + r.development} new log(s) (seed ${seed}: Python's random.sample over the sorted ids)${values["dry-run"] ? "; dry run: nothing moved or written" : `; the hold-outs moved to fixtures/holdout/, the split written${r.moved ? `, ${r.moved} moved to fixtures/pending/` : ""}`}\n`);
    if (!values["dry-run"]) process.stdout.write(`holdout-split: commit with \`git add fixtures/holdout fixtures/pending\` and no \`git status\` or diff stat over fixtures/holdout (\`git status ${HOLDOUT_EXCLUDE_ARG}\`); next the development logs' first checks, then \`npm run snapshots:update\`\n`);
    return 0;
  }
  if ((command !== "add-development" && command !== "group") || !args.length) {
    process.stderr.write("usage: node scripts/holdout-split.ts draw --seed <n|YYYY-MM-DD> <fixture…> | add-development|group <fixture…>\n");
    return 2;
  }
  const file = join(ROOT, SPLIT);
  let text = readFileSync(file, "utf8");
  for (const arg of args) {
    const id = pendingId(arg);
    if (command === "group") {
      process.stdout.write(`${id}: ${groupOfPending(text, id)}\n`);
      continue;
    }
    const r = addDevelopment(text, id);
    text = r.text;
    process.stdout.write(r.added ? `holdout-split: added ${id} to the development list (${r.development} development logs now); the hold-out list unchanged\n` : `holdout-split: ${id} is in the development list already\n`);
    if (r.holdoutOnChangedLine) process.stdout.write("holdout-split: the file keeps hold-out ids on a changed line: never git diff or git show it\n");
  }
  if (command === "add-development") {
    writeFileSync(file, text);
    process.stdout.write("holdout-split: next `npm run snapshots:update` (the log moves from earlier pending to development)\n");
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printSubcommandHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`holdout-split: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
