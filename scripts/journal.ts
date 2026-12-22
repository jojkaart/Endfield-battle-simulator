// The journal: one file per entry under docs/journal/, and two files built from them (CLAUDE.md "Journal and
// roadmap"): docs/journal.md (the last RECENT entries in full, the session-start reading) and docs/journal/README.md
// (an index of every entry). Parallel branches add different entry files, so they never edit the same entry; the two
// built files are rebuilt, never merged by hand.
//
// An entry file is docs/journal/YYYY-MM-DD-NN-slug.md: NN orders the entries of one date (higher is newer; a tie
// between parallel branches sorts by slug). Its first line is the entry's heading, `## YYYY-MM-DD…: Title`, exactly as
// in the old single-file journal; no other `#`/`##` heading follows. Links in it are relative to docs/journal/.
//
//   node scripts/journal.ts              rebuild docs/journal.md and docs/journal/README.md   (npm run journal)
//   node scripts/journal.ts --check      fail if either is out of date or an entry is malformed (npm run journal:check)
//   node scripts/journal.ts new "Title"  a new entry file for today, to fill in and rebuild  (npm run journal:new -- "Title");
//                                        its number after every local branch's and worktree's entries of the day
//   node scripts/journal.ts new "Title" --print-path   writes nothing: prints the path `new` would write and the
//                                        entry's first line, for the Write tool where a session's permission check
//                                        refuses the writing form (round 66, the round-64-log-views report point 5);
//                                        a file written by hand with that name and first line is an entry like any
//                                        other (npm run journal reads it; a clash of numbers it renumbers)
//   node scripts/journal.ts round        what number the next round is: the last round number in use, with where it
//                                        was read (the entry files of every local branch and worktree, and the
//                                        "Round <n>…" / "Friction round <n>…" subjects of their recent commits, so a
//                                        round still running counts). Ask it before naming one-off work in a doc, a
//                                        comment or a title; `new` prints the same line (round 84, the
//                                        round-75-contribution report point 1: a brief without a number, a second
//                                        "round 74" in 12 files)
//   [--keep-from <ref>]                  build and --check: entries sharing a date and number (parallel branches,
//                                        round 28) are renumbered by build, the ones <ref> (default HEAD; after a
//                                        merge commit HEAD^1) has keeping theirs, and each renamed file's citations
//                                        rewritten (`journal: renumbered …`, `journal: rewrote <path>` lines); --check
//                                        fails on such a collision
//   node scripts/journal.ts adopt [file] [--from REV]
//       turns entries written the old way (`## YYYY-MM-DD: Title` blocks in a journal.md, conflict markers allowed)
//       into entry files: each dated entry whose heading no entry file has yet. Default input: docs/journal.md;
//       --from REV reads REV:docs/journal.md (e.g. MERGE_HEAD).                              (npm run journal:adopt)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { printSubcommandHelp } from "./usage.ts";

/** How many entries docs/journal.md shows in full. */
export const RECENT = 10;

export const ENTRY_FILE = /^(\d{4}-\d{2}-\d{2})-(\d{2,})-([a-z0-9][a-z0-9-]*)\.md$/;
const HEADING = /^## (\d{4}-\d{2}-\d{2})[^:\n]*: (.+)$/;
const PLACEHOLDER = "(Write the entry here";

export interface Entry {
  file: string;
  date: string;
  seq: number;
  heading: string;
  /** The file's text, trimmed, links relative to docs/journal/. */
  text: string;
}

/** Parses one entry file; throws with the file's name on anything malformed. */
export function parseEntry(file: string, raw: string): Entry {
  const m = ENTRY_FILE.exec(file);
  if (!m) throw new Error(`${file}: the name isn't YYYY-MM-DD-NN-slug.md`);
  const text = raw.replace(/\r\n/g, "\n").trim();
  const lines = text.split("\n");
  const heading = lines[0] ?? "";
  const h = HEADING.exec(heading);
  if (!h) throw new Error(`${file}: the first line isn't "## YYYY-MM-DD: Title"`);
  if (h[1] !== m[1]) throw new Error(`${file}: the heading's date ${h[1]} isn't the file name's ${m[1]}`);
  const extra = lines.slice(1).find((l) => /^##? /.test(l));
  if (extra !== undefined) throw new Error(`${file}: a second top-level heading ("${extra}"); use ### inside an entry`);
  if (text.includes(PLACEHOLDER)) throw new Error(`${file}: still has the template's placeholder`);
  return { file, date: m[1] as string, seq: Number(m[2]), heading, text };
}

/** Newest first: by date, then sequence number, then file name. */
export function sortEntries(entries: Entry[]): Entry[] {
  return [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.seq - a.seq || b.file.localeCompare(a.file),
  );
}

// Relative markdown link targets (not a URL, an anchor or an absolute path).
const LINK = /\]\((?![a-z][a-z0-9+.-]*:|#|\/)([^)\s]+)\)/gi;

/** A link written relative to docs/journal/, as seen from docs/. */
export function linksToDocs(text: string): string {
  return text.replace(LINK, (_, t: string) => `](${t.startsWith("../") ? t.slice(3) : `journal/${t}`})`);
}

/** A link written relative to docs/, as seen from docs/journal/. */
export function linksToEntries(text: string): string {
  return text.replace(LINK, (_, t: string) => `](${t.startsWith("journal/") ? t.slice(8) : `../${t}`})`);
}

const GENERATED = "<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->";

export function buildJournal(entries: Entry[]): string {
  const sorted = sortEntries(entries);
  const recent = sorted.slice(0, RECENT);
  const head = [
    "# Journal",
    "",
    GENERATED,
    "",
    "A concise record of each working session: what was attempted, decisions and",
    "their reasons, dead ends, and anything a future session should know. Newest",
    `entry first; this page shows the last ${RECENT}. All ${sorted.length} entries: [journal/README.md](journal/README.md).`,
    "Each entry is a file under docs/journal/; add one with",
    '`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").',
  ].join("\n");
  return [head, ...recent.map((e) => linksToDocs(e.text))].join("\n\n") + "\n";
}

export function buildIndex(entries: Entry[]): string {
  const sorted = sortEntries(entries);
  const out = [
    "# Journal entries",
    "",
    GENERATED,
    "",
    "Every journal entry, newest first; [../journal.md](../journal.md) shows the",
    `last ${RECENT} in full. One file per entry: \`YYYY-MM-DD-NN-slug.md\`, its first line`,
    'the heading `## YYYY-MM-DD: Title` (CLAUDE.md "Journal and roadmap").',
  ];
  let month = "";
  for (const e of sorted) {
    if (e.date.slice(0, 7) !== month) {
      month = e.date.slice(0, 7);
      out.push("", `## ${month}`, "");
    }
    out.push(`- [${e.heading.slice(3).replace(/[[\]]/g, "\\$&")}](${e.file})`);
  }
  return out.join("\n") + "\n";
}

export function slugOf(title: string): string {
  const s = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length <= 60) return s || "entry";
  const cut = s.slice(0, 61);
  return cut.slice(0, cut.lastIndexOf("-") > 20 ? cut.lastIndexOf("-") : 60).replace(/-+$/, "");
}

/**
 * The file name for a new entry of `date`: the next sequence number after that date's entries, and after the numbers
 * `taken` elsewhere (round 28: two parallel branches each wrote a 2026-12-01-09 entry; `new` reads every local
 * branch's and every worktree's docs/journal/ for them, seqsElsewhere).
 */
export function newFileName(date: string, title: string, existing: Entry[], taken: readonly number[] = []): string {
  const seq = Math.max(0, ...existing.filter((e) => e.date === date).map((e) => e.seq), ...taken) + 1;
  return `${date}-${String(seq).padStart(2, "0")}-${slugOf(title)}.md`;
}

/** A round's own number in an entry's file name (`…-round-84-a-…`, `…-friction-round-73-…`) or a commit's subject. */
const ROUND_FILE = /^\d{4}-\d{2}-\d{2}-\d{2,}-(?:friction-|improvement-)?round-(\d+)(?:-|\.md$)/;
const ROUND_SUBJECT = /^(?:friction |improvement )?round (\d+)\b/i;

/** The highest round number among entry files' names and commit subjects, and the text it was read from (an entry's before a commit's). */
export function lastRound(files: readonly string[], subjects: readonly string[]): { readonly n: number; readonly from: string } | undefined {
  const found = [
    ...[...files].sort().reverse().map((f) => ({ m: ROUND_FILE.exec(f), from: `docs/journal/${f}` })),
    ...subjects.map((s) => ({ m: ROUND_SUBJECT.exec(s), from: `the commit "${s}"` })),
  ].flatMap(({ m, from }) => (m ? [{ n: Number(m[1]), from }] : []));
  return found.reduce<(typeof found)[number] | undefined>((best, x) => (best && best.n >= x.n ? best : x), undefined);
}

/**
 * The renames that make a date's sequence numbers unique again (round 28): within each group of entries sharing a
 * date and number, the ones `kept` names (the entries the merged-into side already had) keep theirs, and each other
 * one takes the next number after its date's highest, in slug order; a group none of which `kept` names keeps its
 * first by file name. Entries of a group all kept are left as they are (older ties: sorted by slug).
 */
export function renumberPlan(entries: readonly Entry[], kept: ReadonlySet<string>): { from: string; to: string }[] {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) groups.set(`${e.date}-${e.seq}`, [...(groups.get(`${e.date}-${e.seq}`) ?? []), e]);
  const top = new Map<string, number>();
  for (const e of entries) top.set(e.date, Math.max(top.get(e.date) ?? 0, e.seq));
  const out: { from: string; to: string }[] = [];
  for (const g of [...groups.values()].filter((x) => x.length > 1)) {
    const sorted = [...g].sort((a, b) => a.file.localeCompare(b.file));
    const stay = sorted.some((e) => kept.has(e.file)) ? sorted.filter((e) => kept.has(e.file)) : sorted.slice(0, 1);
    for (const e of sorted.filter((x) => !stay.includes(x))) {
      const seq = (top.get(e.date) as number) + 1;
      top.set(e.date, seq);
      out.push({ from: e.file, to: e.file.replace(ENTRY_FILE, (_m, d: string, _n: string, slug: string) => `${d}-${String(seq).padStart(2, "0")}-${slug}.md`) });
    }
  }
  return out;
}

/**
 * The dated `## ` entries of a journal written the old way (links relative to docs/), oldest first. An entry runs to
 * the next `#`/`##` heading. A conflicted docs/journal.md can be read as it is: conflict markers are dropped, and an
 * entry also ends where one side of a conflict ends (`|||||||`, `=======`), so one side's text isn't glued to the other's.
 */
export function splitOldJournal(text: string): { heading: string; text: string }[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: { heading: string; text: string }[] = [];
  let cur: string[] | undefined;
  const flush = () => {
    if (cur) out.push({ heading: cur[0] as string, text: linksToEntries(cur.join("\n").trim()) });
    cur = undefined;
  };
  for (const l of lines) {
    if (/^(<{7}|>{7})( |$)/.test(l)) continue;
    if (/^(\|{7}|={7})( |$)/.test(l)) flush();
    else if (/^##? /.test(l)) {
      flush();
      if (HEADING.test(l)) cur = [l];
    } else if (l.startsWith("<!-- Built by `npm run journal`")) {
      flush();
    } else cur?.push(l);
  }
  flush();
  return out.reverse();
}

/** Entry files to write for old-way entries whose heading no entry has; and those whose heading exists with other text. */
export function adoptPlan(
  old: { heading: string; text: string }[],
  existing: Entry[],
): { write: { file: string; text: string }[]; differ: string[] } {
  const byHeading = new Map(existing.map((e) => [e.heading, e]));
  const all = [...existing];
  const write: { file: string; text: string }[] = [];
  const differ: string[] = [];
  for (const o of old) {
    const have = byHeading.get(o.heading);
    if (have) {
      if (have.text !== o.text) differ.push(have.file);
      continue;
    }
    const h = HEADING.exec(o.heading) as RegExpExecArray;
    const file = newFileName(h[1] as string, h[2] as string, all);
    const entry = parseEntry(file, o.text);
    all.push(entry);
    byHeading.set(o.heading, entry);
    write.push({ file, text: o.text + "\n" });
  }
  return { write, differ };
}

// ---- CLI ----

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "docs", "journal");
const journalPath = join(root, "docs", "journal.md");
const indexPath = join(dir, "README.md");

function readEntries(): Entry[] {
  const errors: string[] = [];
  const entries: Entry[] = [];
  for (const f of readdirSync(dir).sort()) {
    if (f === "README.md") continue;
    try {
      entries.push(parseEntry(f, readFileSync(join(dir, f), "utf8")));
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  if (errors.length) throw new Error(`journal: malformed entries in docs/journal/:\n  ${errors.join("\n  ")}`);
  return entries;
}

/** The entry files a ref's tree has (none when the ref doesn't resolve). */
function entriesAt(ref: string): Set<string> {
  try {
    return new Set(execFileSync("git", ["ls-tree", "--name-only", `${ref}:docs/journal`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean));
  } catch {
    return new Set();
  }
}

const git = (...args: string[]): string => {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
  } catch {
    return "";
  }
};

/** The entry files of every local branch's docs/journal/ and every worktree's (an entry written but not committed there yet). */
function entryFilesElsewhere(): Set<string> {
  const files = new Set<string>();
  for (const ref of git("for-each-ref", "--format=%(refname)", "refs/heads").split("\n").filter(Boolean)) for (const f of entriesAt(ref)) files.add(f);
  for (const line of git("worktree", "list", "--porcelain").split("\n")) {
    const wt = /^worktree (.+)$/.exec(line)?.[1];
    if (!wt || !existsSync(join(wt, "docs", "journal"))) continue;
    for (const f of readdirSync(join(wt, "docs", "journal"))) files.add(f);
  }
  return files;
}

/** The sequence numbers of `date` other branches and worktrees already use. */
function seqsElsewhere(date: string, files: ReadonlySet<string>): number[] {
  return [...files].flatMap((f) => {
    const m = ENTRY_FILE.exec(f);
    return m && m[1] === date ? [Number(m[2])] : [];
  });
}

/** The line `round` and `new` print. */
function roundLine(files: ReadonlySet<string>): string {
  const last = lastRound([...files], git("log", "--branches", "--no-merges", "-n", "400", "--format=%s").split("\n").filter(Boolean));
  return last ? `journal: the last round in use: ${last.n} (${last.from}); new work your brief gives no number is round ${last.n + 1}` : "journal: no round number in the journal's entries or the recent commits";
}

/**
 * Renumbers entries whose date and number collide (renumberPlan, kept: the entries `keepRef` has), and rewrites each
 * renamed file's name wherever a tracked file outside the hold-outs cites it. Prints `journal: renumbered <a> → <b>`
 * and `journal: rewrote <path>` lines (scripts/merge.ts stages those paths).
 */
function renumber(keepRef: string): void {
  const plan = renumberPlan(readEntries(), entriesAt(keepRef));
  for (const { from, to } of plan) {
    renameSync(join(dir, from), join(dir, to));
    console.log(`journal: renumbered docs/journal/${from} → ${to} (its number was taken by an entry ${keepRef} has)`);
    let cited: string[];
    try {
      cited = execFileSync("git", ["grep", "-l", "-F", from, "--", ".", ...HOLDOUT_PATHSPECS, ":!docs/journal.md", ":!docs/journal/README.md"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean);
    } catch {
      cited = []; // git grep exits 1 when nothing matches
    }
    for (const f of cited) {
      const p = join(root, f);
      if (!existsSync(p)) continue;
      writeFileSync(p, readFileSync(p, "utf8").split(from).join(to));
      console.log(`journal: rewrote ${f}`);
    }
  }
}

function build(keepRef = "HEAD"): void {
  renumber(keepRef);
  const entries = readEntries();
  writeFileSync(journalPath, buildJournal(entries));
  writeFileSync(indexPath, buildIndex(entries));
  console.log(`journal: built docs/journal.md (${Math.min(RECENT, entries.length)} entries) and docs/journal/README.md (${entries.length})`);
}

function check(keepRef = "HEAD"): void {
  const entries = readEntries();
  const clash = renumberPlan(entries, entriesAt(keepRef));
  if (clash.length) throw new Error(`journal: ${clash.map((c) => c.from).join(", ")} share a date and number with an entry ${keepRef} has; run: npm run journal (it renumbers them)`);
  const stale = [
    [journalPath, buildJournal(entries)],
    [indexPath, buildIndex(entries)],
  ].filter(([p, want]) => !existsSync(p as string) || readFileSync(p as string, "utf8") !== want);
  if (stale.length) {
    const names = stale.map(([p]) => (p as string).slice(root.length + 1)).join(", ");
    const current = existsSync(journalPath) ? readFileSync(journalPath, "utf8") : "";
    const { write } = adoptPlan(splitOldJournal(current), entries);
    const fix = write.length
      ? `docs/journal.md has entries no file has (written the old way?): ${write.map((w) => w.file).join(", ")}; ` +
        "run: npm run journal:adopt"
      : "run: npm run journal";
    throw new Error(`journal: ${names} out of date with docs/journal/; ${fix}`);
  }
  console.log(`journal: up to date (${entries.length} entries)`);
}

function create(args: readonly string[]): void {
  const printOnly = args.includes("--print-path");
  const title = args.filter((a) => a !== "--print-path").join(" ");
  if (!title.trim()) throw new Error('journal: usage: npm run journal:new -- "Title"');
  const date = new Date().toISOString().slice(0, 10);
  const elsewhere = entryFilesElsewhere();
  const file = newFileName(date, title, readEntries(), seqsElsewhere(date, elsewhere));
  if (printOnly) {
    // Round 66 (the round-64-log-views report point 5): where a session refuses the writing form, the entry is
    // written with the Write tool at this path, its first line as below; `npm run journal` takes it as any other.
    console.log(`docs/journal/${file}`);
    console.log(`## ${date}: ${title.trim()}`);
    console.error(roundLine(elsewhere));
    return;
  }
  const text = [
    `## ${date}: ${title.trim()}`,
    "",
    `${PLACEHOLDER}: goal, what was done, decisions and why, dead ends or problems.`,
    "Short; details belong in the docs the work produced. A game file you didn't read: \"not fetched\" (data-ls lists",
    "it) or \"not in the source\", never \"no data\". Then: npm run journal.)",
    "",
  ].join("\n");
  writeFileSync(join(dir, file), text);
  console.log(`journal: wrote docs/journal/${file}; write the entry, then: npm run journal`);
  console.log(roundLine(elsewhere));
}

function adopt(args: string[]): void {
  const i = args.indexOf("--from");
  let text: string;
  let source: string;
  if (i >= 0) {
    const rev = args[i + 1];
    if (!rev) throw new Error("journal: --from needs a revision (e.g. MERGE_HEAD)");
    source = `${rev}:docs/journal.md`;
    text = execFileSync("git", ["show", source], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 });
  } else {
    source = args[0] ?? journalPath;
    text = readFileSync(source, "utf8");
  }
  const { write, differ } = adoptPlan(splitOldJournal(text), readEntries());
  for (const w of write) {
    writeFileSync(join(dir, w.file), w.text);
    console.log(`journal: adopted docs/journal/${w.file}`);
  }
  if (!write.length) console.log(`journal: no new entries in ${source}`);
  for (const d of differ)
    console.warn(`journal: ${source} has docs/journal/${d}'s heading with other text: not changed; compare by hand`);
  build();
}

function main(argv: string[]): void {
  mkdirSync(dir, { recursive: true });
  const k = argv.indexOf("--keep-from");
  const keepRef = k >= 0 ? argv[k + 1] : undefined;
  if (k >= 0 && !keepRef) throw new Error("journal: --keep-from needs a ref (the merged-into side, e.g. HEAD^1 after a merge commit)");
  const [cmd, ...rest] = k >= 0 ? [...argv.slice(0, k), ...argv.slice(k + 2)] : argv;
  if (cmd === undefined || cmd === "build") build(keepRef);
  else if (cmd === "--check" || cmd === "check") check(keepRef);
  else if (cmd === "new") create(rest);
  else if (cmd === "round") console.log(roundLine(entryFilesElsewhere()));
  else if (cmd === "adopt") adopt(rest);
  else throw new Error(`journal: unknown command ${cmd} (build, --check, new "Title", round, adopt [file] [--from REV])`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printSubcommandHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
