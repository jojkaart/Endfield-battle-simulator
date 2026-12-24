// Checks that the repository's relative Markdown links resolve: every `[text](path)` and `[text](path#anchor)` in a
// tracked .md file (outside data/, reference/, node_modules/ and scratch/) names a file or folder that exists and, for
// an anchor into a Markdown file, a heading there (GitHub's slugs). Links in code blocks and inline code are skipped,
// as are web links. tests/doc-links.test.ts runs it; after moving a doc or splitting one, run it to find what to fix.
//
// Also the prose citations of a source file's function, "<file>.ts <identifier>" or "<file>.ts `<identifier>`"
// (staleCitations; round 14's own report point 3: after buffreplay.ts's split some fifty cited it for functions then
// in other files, three of them wrong before the split): in the docs (the journal's, friction's and tried diffs'
// history aside) and the packages' and scripts' sources, each code-shaped identifier (camelCase, PascalCase,
// UPPER_CASE, or in backticks) must be declared in a file of that name. Printed as warnings; tests/doc-links.test.ts
// holds the tree to none. Each names the source files that declare the identifier now. An example of the form is no
// citation: one right after "e.g." ("e.g. `planning/search.ts STATE_KEY`"), or any on a line holding the marker
// "cite-example:" (a comment's prefix); round 60, the round-58-splitting-and-smoke report point 3: a tool about
// citations documents itself without a reworded example.
//
// CLAUDE.md is the lead's (docs/friction/README.md point 6), so a branch that moves a declaration CLAUDE.md cites can't
// fix the citation (round 58, the round-56-engine-records report point 2: a branch's premerge carried a known red
// doc-links line). The branch proposes the edit in docs/for-the-lead/<slug>.md, in scripts/edit.ts format inside a
// fenced block (`@@@ CLAUDE.md`, then the old and new text); a stale CLAUDE.md citation whose line such a block
// replaces by text without it is "proposed for the lead" (StaleCitation.proposed), printed but not failing. A block's
// new text is checked as CLAUDE.md would be: a citation there its old text doesn't hold, which no file of that name
// declares, fails on its line of the proposal's file, naming a test helper that declares it (round 64, the
// round-62-guards-paperwork report point 4: the lead fixed a proposed short form by hand on applying it). `npm run
// merge` names a merged branch's proposals; the lead applies them (`node scripts/edit.ts docs/for-the-lead/<slug>.md`)
// and `git rm`s the file in the merge.
//
// A heading that carries its own `<a id="…"></a>` (docs/in-game-tests.md's tests: `### <a id="test-100"></a>100. …
// (status)`) is linked by that id: a link by the heading's slug is broken, since the slug moves with the heading's
// text, its status for a test (round 40, the round-39-stages report point 1: a one-word status change broke the ready
// table's link, a 200-character slug rebuilt by hand). A missing anchor's line names the nearest one there (the anchor
// sharing the longest start, a heading's id first).
//
// docs/open-problems.md's items cite each other by quoted name ("The enemy's clock", below): such a name (before
// "below" or "above", after "in", "see" or "under") must open a heading or a bold item of its file (danglingNames,
// QUOTED_NAME_FILES; round 64, the round-63-laevatain-wulfgard report point 2: a cited item that was never written).
// Printed as warnings; tests/doc-links.test.ts holds the tree to none.
//
// A known model error (a cause and fix known, left for a round that may move what the fix moves) is a bold item under
// docs/open-problems.md's "Known model errors" heading; a test that pins it cites it in a comment by those bold words
// (cite-example: known model error "<name>"), and each such citation in packages/, scripts/ and tests/ must open one
// (knownErrorCitations; round 72, the round-71-unaided-views report point 3). An entry no source cites is a note.
// tests/known-model-errors.test.ts holds the tree to no dangling citation.
//
// A standing doc (docs/ outside its history) that cites a scratch script for a count, a `scratch/<file>.ts` path or
// "scratch probe(s)/script(s)", cites what leaves with its worktree (scratchCitations; round 73, the
// round-72-enemy-clock report point 2): a branch that adds one fails tests/doc-links.test.ts, the ones already there
// are notes (`--scratch` lists them) until a probe under scripts/probes/ or a command replaces each.
//
// Usage: node scripts/check-links.ts      (prints each broken link as file:line: target — why; exit 1 if any but an
//                                           older journal entry's to a heading or a docs/tried/ diff that has gone)
//        node scripts/check-links.ts --scratch   lists every scratch citation of the standing docs, not only the
//                                           ones this branch added
//        node scripts/check-links.ts --fix   rewrites the links it can: a heading's slug to its own id, and a missing
//                                           anchor that starts with a number ("#100-…") to the one heading of that
//                                           number there (its id, else its slug); then checks again
//        node scripts/check-links.ts --propose <slug>   appends to docs/for-the-lead/<slug>.md a block per stale
//                                           CLAUDE.md citation not yet proposed whose identifier one source file
//                                           declares: its line, the citation naming that file (proposedLine)
//        node scripts/check-links.ts --renumber-test <old> <new> [--since <ref>]   renumbers the in-game test this
//                                           branch added (round 68, the round-67-teammates report point 4: two agents
//                                           of one round took test 131, and a missed mention would have pointed at
//                                           the other's test and passed, `#test-131` existing): in the lines added
//                                           since <ref> (default: the merge base with main; the working tree's
//                                           changes and untracked .md and .ts files included), its heading's id and
//                                           number, every `#test-<old>` link, a queue row's `[<old>](`, a reply's
//                                           `` `<old>: `` and each "test <old>" (renumberTestLine); then the
//                                           mentions of <old> left in other lines, the other test's, to read. It
//                                           refuses a <new> docs/in-game-tests.md already has.
//        node scripts/check-links.ts --renumber-test <old> <new> --side ours|theirs   the same inside a merge
//                                           (MERGE_HEAD; refused there without --side): the lines whose text that
//                                           side added since the merge base and the other side didn't, conflict
//                                           regions included (round 70, the round-68-friction-tools report point 2:
//                                           the clash shows at the merge); resolve the regions after, keeping both
//                                           tests. premerge --preflight names a clash before the merge
//                                           (testNumberClashes).

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEdits } from "./edit.ts";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = /^(data|reference|node_modules|scratch|\.claude)\//;

/** GitHub's anchor for a heading: lower case, punctuation dropped (letters, digits, spaces, - and _ kept), spaces to -. */
export function slug(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[`*_]{1,2}([^`*_]+)[`*_]{1,2}/g, "$1")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** The text without fenced code blocks and inline code (blanked to keep line numbers). */
function withoutCode(text: string): string {
  return text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, (m) => m.replace(/[^\n]/g, " ")).replace(/`[^`\n]*`/g, (m) => " ".repeat(m.length));
}

const anchorCache = new Map<string, { readonly all: Set<string>; readonly ids: Map<string, string> }>();

/** A Markdown file's anchors (anchorsOf) and, per heading that carries an `<a id>`, its slug → that id. */
function anchorsAndIds(file: string): { readonly all: Set<string>; readonly ids: Map<string, string> } {
  const cached = anchorCache.get(file);
  if (cached) return cached;
  const out = new Set<string>();
  const ids = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const line of withoutCode(readFileSync(file, "utf8")).split("\n")) {
    const h = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    let headingSlug: string | undefined;
    if (h) {
      const base = slug(h[1] as string);
      const n = counts.get(base) ?? 0;
      counts.set(base, n + 1);
      headingSlug = n ? `${base}-${n}` : base;
      out.add(headingSlug);
    }
    for (const m of line.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) {
      out.add(m[1] as string);
      if (headingSlug !== undefined && headingSlug !== m[1]) ids.set(headingSlug, m[1] as string);
    }
  }
  const got = { all: out, ids };
  anchorCache.set(file, got);
  return got;
}

/** The anchors a Markdown file's headings make (duplicates numbered as GitHub does), and explicit <a id/name> ones. */
export function anchorsOf(file: string): Set<string> {
  return anchorsAndIds(file).all;
}

/** The anchor of a file nearest a missing one: the longest shared start (at least 3 characters), a heading's own id where it has one. */
export function nearestAnchor(file: string, anchor: string): string | undefined {
  const { all, ids } = anchorsAndIds(file);
  const want = anchor.toLowerCase();
  let best: { a: string; n: number } | undefined;
  for (const a of all) {
    let n = 0;
    while (n < a.length && n < want.length && a[n] === want[n]) n++;
    if (n >= 3 && (!best || n > best.n)) best = { a, n };
  }
  return best ? (ids.get(best.a) ?? best.a) : undefined;
}

/**
 * What a broken anchor should read (check-links --fix), or undefined: a heading's slug → its own id; a missing anchor
 * starting with a number ("100-…") → the one heading anchor of that number (`100-…`, or its id `test-100`), its id
 * where it has one.
 */
export function fixedAnchor(file: string, anchor: string): string | undefined {
  const { all, ids } = anchorsAndIds(file);
  const a = anchor.toLowerCase();
  if (ids.has(a)) return ids.get(a);
  if (all.has(a)) return undefined;
  const num = /^(\d+)-/.exec(a)?.[1];
  if (num === undefined) return undefined;
  const same = [...all].filter((x) => x.startsWith(`${num}-`) && !x.startsWith(`${num}-${num}`));
  return same.length === 1 ? (ids.get(same[0] as string) ?? same[0]) : undefined;
}

export interface BrokenLink {
  readonly file: string;
  readonly line: number;
  readonly target: string;
  readonly why: string;
  /** The link of an older journal entry to a heading or a docs/tried/ diff that has gone since: a note, no failure. */
  readonly past: boolean;
}

/** Where this branch left main (on main: HEAD), or undefined outside git. */
const branchBase = (root: string): string | undefined => [["merge-base", "HEAD", "main"], ["rev-parse", "HEAD"]].map((args) => spawnSync("git", args, { cwd: root, encoding: "utf8" })).find((r) => r.status === 0)?.stdout.trim();

/**
 * Whether a journal page held this link before this branch (on main the base is HEAD: every committed entry did): what
 * it names may go, and the entry stays as written.
 */
function wasInJournal(file: string, target: string, root: string): boolean {
  const base = /^docs\/journal(\/|\.md$)/.test(file) ? branchBase(root) : undefined;
  return base !== undefined && spawnSync("git", ["show", `${base}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).stdout.includes(`(${target})`);
}

/** The tracked Markdown files to check (git ls-files; untracked new ones too). */
export function markdownFiles(root: string = ROOT): string[] {
  const r = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "*.md"], { cwd: root, encoding: "utf8" });
  return r.stdout.split("\n").filter((f) => f && !SKIP.test(f) && existsSync(join(root, f)));
}

/** Every relative link in the files that doesn't resolve. */
export function brokenLinks(files: readonly string[] = markdownFiles(), root: string = ROOT): BrokenLink[] {
  const out: BrokenLink[] = [];
  for (const rel of files) {
    const file = join(root, rel);
    const lines = withoutCode(readFileSync(file, "utf8")).split("\n");
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
        const target = m[1] as string;
        if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // https:, mailto:, …
        const [path, anchor] = target.split("#", 2) as [string, string | undefined];
        const dest = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
        const bad = (why: string, goes = false) => out.push({ file: rel, line: i + 1, target, why, past: goes && wasInJournal(rel, target, root) });
        if (!existsSync(dest)) {
          bad("no such file", relative(root, dest).startsWith("docs/tried/"));
          continue;
        }
        if (anchor === undefined || anchor === "") continue;
        if (statSync(dest).isDirectory() || !dest.endsWith(".md")) continue;
        if (/^L\d+(-L\d+)?$/.test(anchor)) continue; // a line link
        const own = anchorsAndIds(dest).ids.get(anchor.toLowerCase());
        if (own !== undefined) bad(`the heading carries its own id: link #${own} (its slug moves with the heading's text)`);
        else if (!anchorsOf(dest).has(anchor.toLowerCase())) {
          const near = nearestAnchor(dest, anchor);
          bad(`no heading for #${anchor} in ${relative(root, dest)}${near ? ` (nearest: #${near})` : ""}`, true);
        }
      }
    });
  }
  return out;
}

export interface DamagedLine {
  readonly line: number;
  readonly why: string;
  readonly text: string;
}

/**
 * Lines of a Markdown text that look like a shell's substitution damage: what a doc edit passed through `python3 -c
 * "…"` or a heredoc leaves when the shell runs the text's `code spans` (or `$x`) as commands and puts their (empty)
 * output in their place (fight-totals report point 3: "the  assumption ()" in docs/open-problems.md). In prose, outside
 * fenced blocks, code spans and tables: an empty code span, two spaces between words, "()" not after a name, a space
 * before a comma, full stop or closing parenthesis. The docs have none of these on purpose; scripts/edit.ts checks the
 * files it edits, tests/doc-links.test.ts every doc.
 */
export function damagedText(text: string): DamagedLine[] {
  const fill = (m: string) => m.replace(/[^\n]/g, "x");
  const lines = text.split("\n");
  // Fenced blocks blanked (kept as lines); then code spans, which may run over lines of one paragraph, filled with x.
  const unfenced = text.replace(/^(\s*)(```|~~~)[^\n]*\n[\s\S]*?^\s*\2[^\n]*$/gm, (m) => m.replace(/[^\n]/g, ""));
  // Double-backtick spans (`` ` ``) first, so what is left of "``" is an empty span.
  const doubled = unfenced.replace(/`` (?:[^`\n]|`(?!`)|\n(?!\s*\n))+? ``/g, fill);
  const raw = doubled.split("\n");
  const prose = doubled.replace(/(?<!`)`(?!`)(?:[^`\n]|\n(?!\s*\n))+`/g, fill).split("\n");
  const out: DamagedLine[] = [];
  const checks: [RegExp, string, "raw" | "prose"][] = [
    [/(^|[^`])``([^`]|$)/, "an empty code span", "raw"],
    [/\S {2,}\S/, "two spaces between words", "prose"],
    [/(^|[^\w\]])\(\s*\)/, '"()" with nothing in it', "prose"],
    [/\w [,.)](\s|$)/, "a space before a comma, full stop or parenthesis", "prose"],
    // A merge's conflict markers left in (round 15: docs/roadmap.md carried a `>>>>>>> 9e1904d` and two halves of one
    // item from a merge until this round found it).
    [/^(<<<<<<<|>>>>>>>)( \S+)?$/, "a merge's conflict marker", "raw"],
  ];
  prose.forEach((p, i) => {
    if (/^\s*\|/.test(p) || /^\s*<!--/.test(p)) return;
    for (const [re, why, which] of checks) {
      if (re.test(which === "raw" ? (raw[i] as string) : p)) {
        out.push({ line: i + 1, why, text: (lines[i] as string).trim().slice(0, 120) });
        break;
      }
    }
  });
  return out;
}

/** damagedText over the docs: file, line and why. */
export function damagedDocs(files: readonly string[] = markdownFiles(), root: string = ROOT): (DamagedLine & { readonly file: string })[] {
  return files.flatMap((rel) => damagedText(readFileSync(join(root, rel), "utf8")).map((d) => ({ file: rel, ...d })));
}

/** The docs whose items cite each other by quoted name (danglingNames; round 64). */
export const QUOTED_NAME_FILES: readonly string[] = ["docs/open-problems.md"];

/** A quoted item name no heading or bold item of its file starts with (danglingNames). */
export interface DanglingName {
  readonly line: number;
  readonly name: string;
}

/** A name as danglingNames compares it: lower case, markup and punctuation dropped (apostrophes kept), spaces collapsed. */
const nameKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The quoted names that cite an item of the same file but match none (round 64, the round-63-laevatain-wulfgard report
 * point 2: open-problems cited "Laevatain's Scorching Heart" below, an item never written): a `"Name"` (a capital
 * first, outside code) right before "below" or "above", or right after "in", "see" or "under" (another file's heading
 * comes after its path, "docs/x.md "Heading"", and is the links' business), must be the opening words of a heading or
 * of a `**bold**` item (over lines too) of the text. A quoted game text or example stands in no such place.
 */
export function danglingNames(text: string): DanglingName[] {
  const plain = withoutCode(text);
  const targets = [...plain.split("\n").flatMap((l) => /^#{1,6}\s+(.*)$/.exec(l)?.slice(1) ?? []), ...[...plain.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1] as string)].map(nameKey);
  const out: DanglingName[] = [];
  for (const m of plain.matchAll(/"([A-Z][^"]{3,100})"/g)) {
    const at = m.index ?? 0;
    const before = plain.slice(Math.max(0, at - 40), at).replace(/\s+/g, " ");
    const after = plain.slice(at + m[0].length, at + m[0].length + 12).replace(/\s+/g, " ");
    const cites = /^[,)]?\s*(below|above)\b/.test(after) || /(^|\s)(in|see|under)\s$/i.test(before);
    if (!cites) continue;
    const key = nameKey(m[1] as string);
    if (!targets.some((t) => t.startsWith(key))) out.push({ line: plain.slice(0, at).split("\n").length, name: (m[1] as string).replace(/\s+/g, " ") });
  }
  return out;
}

/** danglingNames over QUOTED_NAME_FILES: file, line and name. */
export function danglingDocs(files: readonly string[] = QUOTED_NAME_FILES, root: string = ROOT): (DanglingName & { readonly file: string })[] {
  return files.filter((f) => existsSync(join(root, f))).flatMap((rel) => danglingNames(readFileSync(join(root, rel), "utf8")).map((d) => ({ file: rel, ...d })));
}

/**
 * Where a known model error is written (round 72, the round-71-unaided-views report point 3: a tooling round's invariant
 * test found Laevatain's doubled teammate chain, pinned it as KNOWN_DOUBLED, and nothing but a hand-back recorded it):
 * a bold item opening an entry under a heading of this file that starts with these words. A test pinning the error
 * cites the entry in a comment (knownErrorCites; cite-example: known model error "<its bold words>").
 */
export const KNOWN_ERRORS = { file: "docs/open-problems.md", heading: "Known model errors" } as const;

/** The bold items of the known model errors' sections (KNOWN_ERRORS), each as nameKey compares it; a `**Fix:**` and the like left out. */
export function knownErrorNames(text: string): string[] {
  const out: string[] = [];
  let inside = false;
  const plain = withoutCode(text);
  for (const section of plain.split(/^(?=#{1,6}\s)/m)) {
    const heading = /^#{1,6}\s+(.*)$/m.exec(section.split("\n")[0] ?? "")?.[1];
    if (heading !== undefined) inside = heading.startsWith(KNOWN_ERRORS.heading);
    if (!inside) continue;
    for (const m of section.matchAll(/\*\*([^*]+)\*\*/g)) {
      const key = nameKey(m[1] as string);
      if (!/^\w+$/.test(key)) out.push(key);
    }
  }
  return out;
}

/** The known model error citations of a source text, one line each, but a line marked CITE_EXAMPLE (cite-example: known model error "<name>"). */
export function knownErrorCites(text: string): DanglingName[] {
  const out: DanglingName[] = [];
  for (const [i, line] of text.split("\n").entries()) {
    if (line.includes(CITE_EXAMPLE)) continue;
    for (const m of line.matchAll(/known model error "([^"]+)"/gi)) out.push({ line: i + 1, name: m[1] as string });
  }
  return out;
}

/**
 * The known model errors' citations in the sources (packages/, scripts/, tests/) that open no entry of KNOWN_ERRORS
 * (`dangling`: a test pinning an error nothing records, or an entry renamed or removed while its pin stayed), and the
 * entries no source cites (`unpinned`: no test pins the error, printed as a note).
 */
export function knownErrorCitations(root: string = ROOT): { readonly dangling: (DanglingName & { readonly file: string })[]; readonly unpinned: readonly string[] } {
  const docPath = join(root, KNOWN_ERRORS.file);
  const names = existsSync(docPath) ? knownErrorNames(readFileSync(docPath, "utf8")) : [];
  const sources = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "*.ts"], { cwd: root, encoding: "utf8" }).stdout.split("\n").filter((f) => /^(packages|scripts|tests)\//.test(f) && existsSync(join(root, f)));
  const dangling: (DanglingName & { readonly file: string })[] = [];
  const cited = new Set<string>();
  for (const f of sources) {
    for (const c of knownErrorCites(readFileSync(join(root, f), "utf8"))) {
      const key = nameKey(c.name);
      const entry = names.find((n) => n.startsWith(key));
      if (entry === undefined) dangling.push({ file: f, ...c });
      else cited.add(entry);
    }
  }
  return { dangling, unpinned: names.filter((n) => !cited.has(n)) };
}

/** Docs whose citations are history (an entry or report cites the code as it was then). */
const HISTORY = /^docs\/(journal\/|journal\.md$|friction\/|friction-done\/|tried\/|analysis\/|kit-batches\/)/;

/**
 * A scratch script cited in a standing doc (round 73, the round-72-enemy-clock report point 2: docs/design/
 * assumptions.md quoted round 71's counts from scratch scripts that left with their worktree, and the next agent
 * rebuilt the criterion from the prose): a `scratch/<file>.ts` path (the placeholder `scratch/x.ts` aside) or the
 * words "scratch probe(s)" / "scratch script(s)". A count a later round builds on comes with a probe under
 * scripts/probes/ or a command instead (CLAUDE.md "Scripts as files in scratch/").
 */
const SCRATCH_CITE = /(?<![\w/.-])scratch\/(?!x\.ts\b)[\w./-]*\.ts\b|\bscratch (?:probe|script)s?\b/gi;

/** The standing docs scratchCitations reads: docs/ outside its history and the lead's proposals. */
export const isStandingDoc = (file: string): boolean => file.startsWith("docs/") && !HISTORY.test(file) && !file.startsWith(`${FOR_THE_LEAD}/`);

/** A scratch citation's key: its path, or its words without the plural, lower case (a reflowed line keeps its key). */
const scratchKey = (cited: string) => (/\//.test(cited) ? cited : cited.toLowerCase().replace(/s$/, ""));

/**
 * The scratch citations of a text (SCRATCH_CITE), by line (1-based); inline code and code blocks included. The words
 * in a table row's first cell are no citation (round 84, the round-73-c-records-docs-checks report point 2: a question
 * table's "Which hit-record cache a scratch script should read" asks, its answer is the next cell); a path there is.
 */
export function scratchCites(text: string): { readonly line: number; readonly cited: string }[] {
  return text.split("\n").flatMap((l, i) => {
    const firstCell = /^\s*\|[^|]*\|/.exec(l)?.[0].length ?? 0;
    return [...l.matchAll(SCRATCH_CITE)].filter((m) => m[0].includes("/") || m.index >= firstCell).map((m) => ({ line: i + 1, cited: m[0] }));
  });
}

/** A scratch citation of a standing doc (scratchCitations): `added` where the doc has more of its key than at the base. */
export interface ScratchCitation {
  readonly file: string;
  readonly line: number;
  readonly cited: string;
  readonly added: boolean;
}

/**
 * Every scratch citation in the standing docs, each marked `added` where its file holds more citations of its key
 * than at `base` (default: the merge base with main, else HEAD; the working tree's changes and untracked docs
 * included): a count, not a line, so a reflowed paragraph keeps its old citations and a branch's new one fails
 * (tests/doc-links.test.ts). The ones the docs held before this check are warnings until a probe or a command
 * replaces them.
 */
export function scratchCitations(root: string = ROOT, base?: string): ScratchCitation[] {
  const git = (...args: string[]) => spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  const ref = base ?? branchBase(root);
  const out: ScratchCitation[] = [];
  for (const file of markdownFiles(root).filter(isStandingDoc).sort()) {
    const cites = scratchCites(readFileSync(join(root, file), "utf8"));
    if (!cites.length) continue;
    const before = new Map<string, number>();
    const shown = ref ? git("show", `${ref}:${file}`) : undefined;
    for (const c of shown?.status === 0 ? scratchCites(shown.stdout) : []) before.set(scratchKey(c.cited), (before.get(scratchKey(c.cited)) ?? 0) + 1);
    const now = new Map<string, number>();
    for (const c of cites) now.set(scratchKey(c.cited), (now.get(scratchKey(c.cited)) ?? 0) + 1);
    // No base (a copy outside git): nothing is called added.
    for (const c of cites) out.push({ file, ...c, added: ref !== undefined && (now.get(scratchKey(c.cited)) ?? 0) > (before.get(scratchKey(c.cited)) ?? 0) });
  }
  return out;
}

/** Keywords a backticked citation may start with (`case "jump"`, `if`): not identifiers. */
const KEYWORDS = new Set(["case", "if", "else", "return", "const", "let", "function", "for", "while", "new", "typeof", "await"]);

/** A prose citation of an identifier in a file that declares no such name (staleCitations). */
export interface StaleCitation {
  readonly file: string;
  readonly line: number;
  readonly cited: string;
  readonly identifier: string;
  readonly why: string;
  /** The source files (repository paths) that declare the identifier now, at most three. */
  readonly declaredIn: readonly string[];
  /** A citation in CLAUDE.md a docs/for-the-lead/ block replaces: that file (round 58). Not a failure. */
  readonly proposed?: string;
}

/** Where a branch proposes its CLAUDE.md edits (round 58, the round-56-engine-records report point 2). */
export const FOR_THE_LEAD = "docs/for-the-lead";

/** One proposed edit of CLAUDE.md: its file in docs/for-the-lead/, the old and the new text. */
export interface LeadProposal {
  readonly file: string;
  readonly old: string;
  readonly new: string;
  /** The new text's first line in its file (1-based), for a stale citation there (round 64). */
  readonly newLine: number;
}

/** The CLAUDE.md edits the files in docs/for-the-lead/ propose (README.md aside), in scripts/edit.ts format. */
export function leadProposals(root: string = ROOT): LeadProposal[] {
  const dir = join(root, FOR_THE_LEAD);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort()
    .flatMap((f) => {
      const file = `${FOR_THE_LEAD}/${f}`;
      return parseEdits(readFileSync(join(dir, f), "utf8"))
        .filter((e) => e.path === "CLAUDE.md")
        .flatMap((e) => e.blocks.map((b) => ({ file, old: b.old, new: b.new, newLine: b.line + (b.old ? b.old.split("\n").length : 0) + 2 })));
    });
}

/**
 * A CLAUDE.md line with its stale citation `cited` (`[dir/]file.ts id`) naming `declaredAt` (a repository path)
 * instead: as many folders before the file name as the citation gave.
 */
export function proposedLine(line: string, cited: string, declaredAt: string): string {
  const m = /^((?:[\w.-]+\/)*)([\w.-]+\.ts) (.*)$/.exec(cited);
  if (!m) return line;
  const depth = (m[1] as string).split("/").filter(Boolean).length;
  const parts = declaredAt.split("/");
  const named = parts.slice(Math.max(0, parts.length - 1 - depth)).join("/");
  return line.replace(cited, `${named} ${m[3] as string}`);
}

/** The names a TypeScript source declares (functions, consts, lets, classes, interfaces, types, enums, re-exports, members `name:` / `name(`). */
export function declaredNames(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/\b(?:function\*?|const|let|var|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1] as string);
  for (const m of text.matchAll(/export\s*(?:type\s*)?\{([^}]*)\}/g)) for (const n of (m[1] as string).split(",")) out.add(n.trim().split(/\s+as\s+/).pop()?.replace(/^type\s+/, "") ?? "");
  // Members and properties (an interface's fields, an object's keys, a method): `BuffReplay.made` cites its first part.
  for (const m of text.matchAll(/^\s*(?:readonly\s+|async\s+|static\s+|get\s+|private\s+|public\s+)*([A-Za-z_$][\w$]*)\??\s*[:(]/gm)) out.add(m[1] as string);
  // An inline type's fields (`| { readonly attr: AttrType }`).
  for (const m of text.matchAll(/\{\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*:/g)) out.add(m[1] as string);
  // A kind or case its code names as a string (an action's `case "openCombo"`, an expression's `kind: "attr"`).
  for (const m of text.matchAll(/(?:case\s+|kind:\s*|kind\s*===\s*)"([A-Za-z_$][\w$]*)"/g)) out.add(m[1] as string);
  return out;
}

/** Whether a cited word is code-shaped: camelCase, PascalCase with two parts, UPPER_CASE, or with a digit or underscore inside. */
const codeShaped = (w: string, quoted: boolean) => quoted || /[a-z][A-Z]/.test(w) || /^[A-Z][a-z0-9]+[A-Z]/.test(w) || /^[A-Z][A-Z0-9]*_[A-Z0-9_]+$/.test(w) || /^[a-z]+_[a-z_]+$/.test(w);

/**
 * An example of a citation, not a citation (round 60, the round-58-splitting-and-smoke report point 3: split-module.ts's
 * comment explaining citations failed doc-links on its own example): one right after "e.g." (in backticks or not), or
 * any on a line holding the marker CITE_EXAMPLE.
 */
const EXAMPLE_BEFORE = /\be\.g\.,?\s*`?$/;
export const CITE_EXAMPLE = "cite-example:";

/** Every "<file>.ts <identifier>" citation in the docs and sources whose file of that name declares no such identifier. */
export function staleCitations(root: string = ROOT): StaleCitation[] {
  const ls = (pattern: string) => spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", pattern], { cwd: root, encoding: "utf8" }).stdout.split("\n").filter((f) => f && !SKIP.test(f) && existsSync(join(root, f)));
  const sources = ls("*.ts").filter((f) => /^(packages|scripts)\//.test(f));
  const byName = new Map<string, Set<string>>();
  const texts = new Map<string, string>();
  const declaring = new Map<string, string[]>();
  for (const f of sources) {
    const text = readFileSync(join(root, f), "utf8");
    texts.set(f, text);
    const base = f.slice(f.lastIndexOf("/") + 1);
    const names = byName.get(base) ?? new Set<string>();
    for (const n of declaredNames(text)) {
      names.add(n);
      declaring.set(n, [...(declaring.get(n) ?? []), f]);
    }
    byName.set(base, names);
  }
  /** A line's citations whose file declares no such identifier: the cited text, the identifier, why, its declarers. */
  const staleIn = (line: string): Omit<StaleCitation, "file" | "line">[] => {
    if (line.includes(CITE_EXAMPLE)) return [];
    const found: Omit<StaleCitation, "file" | "line">[] = [];
    for (const m of line.matchAll(/([\w./-]*\/)?\b([a-z][\w-]*\.ts) (`?)([A-Za-z_$][\w$]*)((?:\.[\w$]+)*)(\*?)/g)) {
      const [, dir, file, tick, id, , star] = m as unknown as [string, string | undefined, string, string, string, string, string];
      if (star || KEYWORDS.has(id) || !codeShaped(id, tick === "`")) continue;
      if (EXAMPLE_BEFORE.test(line.slice(0, m.index))) continue;
      // A path cites that file (tests/helpers/buffs.ts buffHistory); a bare name any file of that name.
      const path = dir ? join(dir, file) : undefined;
      const names = path && !path.startsWith("packages/") && !path.startsWith("scripts/") && existsSync(join(root, path)) ? declaredNames(readFileSync(join(root, path), "utf8")) : byName.get(file);
      if (!names) continue; // a file outside packages/ and scripts/ (a test's, a scratch script's), or one gone: the links' and the reader's
      if (names.has(id)) continue;
      const declaredIn = (declaring.get(id) ?? []).slice(0, 3);
      found.push({ cited: m[0], identifier: id, why: `no file named ${file} declares ${id}${declaredIn.length ? ` (declared in ${declaredIn.join(", ")})` : ""}`, declaredIn });
    }
    return found;
  };
  // A branch's proposals carry the old citations on purpose: their files aren't checked as docs, but read for
  // CLAUDE.md's, and each block's new text is checked below as CLAUDE.md would be.
  const files = [...ls("*.md").filter((f) => !HISTORY.test(f) && !f.startsWith(`${FOR_THE_LEAD}/`)), ...sources];
  const proposals = leadProposals(root);
  const out: StaleCitation[] = [];
  for (const rel of files) {
    const text = texts.get(rel) ?? readFileSync(join(root, rel), "utf8");
    for (const [i, line] of text.split("\n").entries()) {
      for (const c of staleIn(line)) {
        const proposed = rel === "CLAUDE.md" ? proposals.find((p) => !p.new.includes(c.cited) && p.old.split("\n").some((o) => o.includes(c.cited) && line.includes(o.trim())))?.file : undefined;
        out.push({ file: rel, line: i + 1, ...c, ...(proposed ? { proposed } : {}) });
      }
    }
  }
  // Round 64 (the round-62-guards-paperwork report point 4): a proposal's new citation that would fail in CLAUDE.md
  // (cite-example: "state.ts windowOf" for tests/helpers/state.ts's) fails here, on its line of the proposal's file;
  // a citation its old text holds too is CLAUDE.md's own line's.
  // A test helper's declaration is named too (a path cites it: tests/helpers/x.ts name), never resolving a bare name.
  const helpers = proposals.length ? ls("tests/helpers/*.ts").map((f) => [f, declaredNames(readFileSync(join(root, f), "utf8"))] as const) : [];
  for (const p of proposals)
    for (const [j, line] of p.new.split("\n").entries())
      for (const c of staleIn(line)) {
        if (p.old.includes(c.cited)) continue;
        const inHelpers = helpers.filter(([, names]) => names.has(c.identifier)).map(([f]) => f);
        out.push({ file: p.file, line: p.newLine + j, ...c, why: `${c.why}; a proposed CLAUDE.md line: name the file that declares it${inHelpers.length ? ` (${inHelpers.join(", ")} by its path)` : ""}` });
      }
  return out;
}

/**
 * check-links --propose <slug>: per stale CLAUDE.md citation not yet proposed whose identifier exactly one source file
 * declares, a block (scripts/edit.ts format, fenced) replacing its line by proposedLine's, appended to
 * docs/for-the-lead/<slug>.md (made with a header when new); what it wrote, or why a citation was left.
 */
export function writeProposals(stale: readonly StaleCitation[], slugName: string, root: string = ROOT): string[] {
  const out: string[] = [];
  const lines = readFileSync(join(root, "CLAUDE.md"), "utf8").split("\n");
  const blocks: string[] = [];
  for (const c of stale.filter((x) => x.file === "CLAUDE.md" && !x.proposed)) {
    if (c.declaredIn.length !== 1) {
      out.push(`CLAUDE.md:${c.line}: "${c.cited}" left: ${c.declaredIn.length ? `declared in ${c.declaredIn.length} files` : "declared nowhere"}: write its block by hand`);
      continue;
    }
    const line = lines[c.line - 1] as string;
    blocks.push(["", `CLAUDE.md line ${c.line}: "${c.cited}" (${c.identifier} is declared in ${c.declaredIn[0]} now).`, "", "```", "@@@ CLAUDE.md", "<<<<<<<", line, "=======", proposedLine(line, c.cited, c.declaredIn[0] as string), ">>>>>>>", "```"].join("\n"));
    out.push(`CLAUDE.md:${c.line}: "${c.cited}" → ${c.declaredIn[0]}`);
  }
  if (!blocks.length) return out.length ? out : ["nothing to propose"];
  const file = join(root, FOR_THE_LEAD, `${slugName}.md`);
  const head = existsSync(file) ? readFileSync(file, "utf8").trimEnd() : `# For the lead: ${slugName}\n\nThis branch's proposed CLAUDE.md edits (docs/for-the-lead/README.md): apply with \`node scripts/edit.ts ${FOR_THE_LEAD}/${slugName}.md\` on merge, then \`git rm\` this file.`;
  writeFileSync(file, `${head}\n${blocks.join("\n")}\n`);
  out.push(`wrote ${blocks.length} block(s) to ${FOR_THE_LEAD}/${slugName}.md`);
  return out;
}

/**
 * check-links --fix: each broken link whose anchor fixedAnchor can tell rewritten in place (its file, its line, that
 * link's text only); the links rewritten, as `file:line: old → new`.
 */
export function fixLinks(broken: readonly BrokenLink[], root: string = ROOT): string[] {
  const done: string[] = [];
  const byFile = new Map<string, BrokenLink[]>();
  for (const b of broken) byFile.set(b.file, [...(byFile.get(b.file) ?? []), b]);
  for (const [rel, list] of byFile) {
    const file = join(root, rel);
    const lines = readFileSync(file, "utf8").split("\n");
    let changed = false;
    for (const b of list) {
      const [path, anchor] = b.target.split("#", 2) as [string, string | undefined];
      if (anchor === undefined) continue;
      const dest = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
      if (!existsSync(dest) || !dest.endsWith(".md")) continue;
      const to = fixedAnchor(dest, anchor);
      if (to === undefined) continue;
      const line = lines[b.line - 1] as string;
      const next = line.split(`(${b.target})`).join(`(${path}#${to})`);
      if (next === line) continue;
      lines[b.line - 1] = next;
      changed = true;
      done.push(`${rel}:${b.line}: #${anchor} → #${to}`);
    }
    if (changed) {
      writeFileSync(file, lines.join("\n"));
      anchorCache.delete(file);
    }
  }
  return done;
}

/**
 * One line with in-game test `from` renumbered to `to` (check-links --renumber-test): its heading's id and number
 * (`<a id="test-131"></a>131.`), a `#test-131` link, a queue row's `[131](`, a reply's `` `131: `` and a "test 131" /
 * "tests 131" mention, any case; a longer number (1310) or a decimal (131.5 s) untouched.
 */
export function renumberTestLine(line: string, from: number, to: number): string {
  const f = String(from);
  const t = String(to);
  return line
    .replace(new RegExp(`(test-)${f}(?!\\d)`, "g"), `$1${t}`)
    .replace(new RegExp(`(</a>)${f}(?=\\.\\s)`, "g"), `$1${t}`)
    .replace(new RegExp(`(\\[)${f}(\\]\\()`, "g"), `$1${t}$2`)
    .replace(new RegExp("(`)" + f + "(:)", "g"), `$1${t}$2`)
    .replace(new RegExp(`(\\btests? )${f}(?!\\d|\\.\\d)`, "gi"), `$1${t}`);
}

/** The lines a `git diff -U0` adds, per file (its path after `+++ b/`), 1-based in the new file. */
export function addedLines(diff: string): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  let file: string | null = null;
  for (const l of diff.split("\n")) {
    const plus = /^\+\+\+ (?:b\/(.*)|\/dev\/null)$/.exec(l);
    if (plus) {
      file = plus[1] ?? null;
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l);
    if (hunk && file) {
      const start = Number(hunk[1]);
      const n = hunk[2] === undefined ? 1 : Number(hunk[2]);
      const set = out.get(file) ?? new Set<number>();
      for (let i = 0; i < n; i++) set.add(start + i);
      out.set(file, set);
    }
  }
  return out;
}

/**
 * The pathspec renumberTest reads: Markdown and TypeScript files, the fixtures and generated snapshots never, and the
 * hold-out paths by scripts/holdout-paths.ts (round 68).
 */
const RENUMBER_PATHS = ["*.md", "*.ts", ":!fixtures", ":!tests/snapshots", ":!data", ":!reference", ...HOLDOUT_PATHSPECS];

/** The texts of the lines a `git diff` adds, per file (its path after `+++ b/`): a merge's side, matched by text (renumberTest). */
export function addedTexts(diff: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  let file: string | null = null;
  for (const l of diff.split("\n")) {
    const plus = /^\+\+\+ (?:b\/(.*)|\/dev\/null)$/.exec(l);
    if (plus) {
      file = plus[1] ?? null;
      continue;
    }
    if (file && l.startsWith("+")) out.set(file, (out.get(file) ?? new Set<string>()).add(l.slice(1)));
  }
  return out;
}

/** A git runner at `root` for check-links' git readers, its failure naming `what`. */
function gitAt(root: string, what: string): (...args: string[]) => string {
  return (...args: string[]) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(`${what}: git ${args[0]} failed: ${r.stderr.trim()}`);
    return r.stdout;
  };
}

/** Whether `root` is inside a merge (MERGE_HEAD exists). */
function merging(root: string): boolean {
  return spawnSync("git", ["rev-parse", "-q", "--verify", "MERGE_HEAD"], { cwd: root, encoding: "utf8" }).status === 0;
}

/**
 * The in-game test numbers that clash (round 70, the round-68-friction-tools report point 2: a clash showed only as
 * conflict regions at the merge): a heading id `test-N` both `ours` and `theirs` added since their merge base, and one
 * docs/in-game-tests.md holds twice in the working tree (a merge already made). premerge --preflight names each with
 * the renumbering command.
 */
export function testNumberClashes(ours: string, theirs: string, root: string = ROOT): number[] {
  const git = gitAt(root, "check-links testNumberClashes");
  const base = git("merge-base", ours, theirs).trim();
  const ids = (lines: Iterable<string>) => [...lines].flatMap((l) => [...l.matchAll(/id="test-(\d+)"/g)].map((m) => Number(m[1])));
  const added = (ref: string) => new Set(ids(addedTexts(git("diff", "-U0", "--no-color", "--no-ext-diff", base, ref, "--", "docs/in-game-tests.md")).get("docs/in-game-tests.md") ?? []));
  const theirsAdded = added(theirs);
  const both = [...added(ours)].filter((n) => theirsAdded.has(n));
  const file = join(root, "docs/in-game-tests.md");
  const seen = new Map<number, number>();
  for (const n of existsSync(file) ? ids(readFileSync(file, "utf8").split("\n")) : []) seen.set(n, (seen.get(n) ?? 0) + 1);
  const twice = [...seen].filter(([, k]) => k > 1).map(([n]) => n);
  return [...new Set([...both, ...twice])].sort((a, b) => a - b);
}

/**
 * check-links --renumber-test: the lines it rewrote (`file:line: old → new`), then the mentions of `from` it left. On
 * the branch: the lines added since `since` (default the merge base with main). Inside a merge (MERGE_HEAD), `side`
 * names whose test `from` is, "ours" (HEAD) or "theirs" (MERGE_HEAD): the lines whose text that side added since the
 * merge base and the other side didn't, conflict regions included (round 70, the round-68-friction-tools report point
 * 2: the clash shows at the merge, where "added since the merge base with main" means only the working tree's
 * changes); refused without it, naming both ways.
 */
export function renumberTest(from: number, to: number, since: string | undefined, root: string = ROOT, side?: "ours" | "theirs"): string[] {
  const git = gitAt(root, "check-links --renumber-test");
  const inMerge = merging(root);
  if (inMerge && side === undefined) throw new Error("check-links --renumber-test: a merge is in progress (MERGE_HEAD): add --side ours|theirs (whose test <old> is: ours the checked-out branch's, theirs the merged one's), or `git merge --abort`, renumber on the branch, then merge again");
  if (!inMerge && side !== undefined) throw new Error("check-links --renumber-test: --side goes with a merge in progress (no MERGE_HEAD here); on the branch, the lines added since --since <ref> are its own");
  // Per file, which of its lines are this side's: by number on the branch, by text inside a merge.
  const chosen = new Map<string, (n: number, text: string) => boolean>();
  let ref: string;
  if (inMerge) {
    const base = git("merge-base", "HEAD", "MERGE_HEAD").trim();
    const [mine, other] = side === "ours" ? ["HEAD", "MERGE_HEAD"] : ["MERGE_HEAD", "HEAD"];
    const texts = (r: string) => addedTexts(git("diff", "-U0", "--no-color", "--no-ext-diff", base, r, "--", ...RENUMBER_PATHS));
    const own = texts(mine);
    const others = texts(other);
    for (const [f, set] of own) chosen.set(f, (_n, t) => set.has(t) && !(others.get(f)?.has(t) ?? false));
    ref = `${mine}'s side of the merge base ${base.slice(0, 12)}`;
  } else {
    ref = since ?? git("merge-base", "HEAD", "main").trim();
    const added = addedLines(git("diff", "-U0", "--no-color", "--no-ext-diff", ref, "--", ...RENUMBER_PATHS));
    for (const f of git("ls-files", "--others", "--exclude-standard", "--", ...RENUMBER_PATHS).split("\n").filter(Boolean)) {
      added.set(f, new Set(readFileSync(join(root, f), "utf8").split("\n").map((_, i) => i + 1)));
    }
    for (const [f, set] of added) chosen.set(f, (n) => set.has(n));
  }
  const tests = readFileSync(join(root, "docs/in-game-tests.md"), "utf8");
  const testsChosen = chosen.get("docs/in-game-tests.md") ?? (() => false);
  const taken = tests.split("\n").findIndex((l, i) => l.includes(`id="test-${to}"`) && !(testsChosen(i + 1, l) && l.includes(`id="test-${from}"`)));
  if (taken >= 0) throw new Error(`check-links --renumber-test: docs/in-game-tests.md:${taken + 1} already has test ${to}`);
  const own = tests.split("\n").findIndex((l, i) => testsChosen(i + 1, l) && l.includes(`id="test-${from}"`));
  if (own < 0) throw new Error(`check-links --renumber-test: no heading of test ${from} among docs/in-game-tests.md's lines added ${inMerge ? `by ${ref}` : `since ${ref}`}: is it ${inMerge ? "that side's" : "this branch's"} test?`);
  const done: string[] = [];
  for (const [rel, isChosen] of [...chosen].sort(([a], [b]) => a.localeCompare(b))) {
    const file = join(root, rel);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8").split("\n");
    let changed = false;
    for (let i = 0; i < text.length; i++) {
      const n = i + 1;
      const line = text[i] as string;
      if (!isChosen(n, line)) continue;
      const next = renumberTestLine(line, from, to);
      if (next === line) continue;
      text[n - 1] = next;
      changed = true;
      done.push(`${rel}:${n}: ${line.trim().slice(0, 100)}`);
    }
    if (changed) {
      writeFileSync(file, text.join("\n"));
      anchorCache.delete(file);
    }
  }
  const left: string[] = [];
  for (const rel of new Set(git("ls-files", "--", ...RENUMBER_PATHS).split("\n").filter(Boolean))) {
    if (/^docs\/journal\//.test(rel) && !chosen.has(rel)) continue;
    const file = join(root, rel);
    if (!existsSync(file)) continue;
    readFileSync(file, "utf8").split("\n").forEach((l, i) => {
      if (renumberTestLine(l, from, to) !== l) left.push(`${rel}:${i + 1}: ${l.trim().slice(0, 100)}`);
    });
  }
  return [
    `renumbered test ${from} → ${to} in ${done.length} line(s) added ${inMerge ? `by ${ref}` : `since ${ref.slice(0, 12)}`}:`,
    ...done.map((d) => `  ${d}`),
    left.length ? `${left.length} line(s) still name test ${from}, outside those lines (the other test's? read each; the journal's history aside):` : `no other line names test ${from}`,
    ...left.map((d) => `  ${d}`),
  ];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  const renumberAt = process.argv.indexOf("--renumber-test");
  if (renumberAt >= 0) {
    const [from, to] = [Number(process.argv[renumberAt + 1]), Number(process.argv[renumberAt + 2])];
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) throw new Error("check-links: --renumber-test takes two different test numbers, <old> <new>");
    const sinceAt = process.argv.indexOf("--since");
    const sideAt = process.argv.indexOf("--side");
    const side = sideAt >= 0 ? process.argv[sideAt + 1] : undefined;
    if (side !== undefined && side !== "ours" && side !== "theirs") throw new Error("check-links: --side takes ours or theirs");
    try {
      for (const l of renumberTest(from, to, sinceAt >= 0 ? process.argv[sinceAt + 1] : undefined, ROOT, side)) process.stdout.write(`${l}\n`);
    } catch (e) {
      process.stderr.write(`${(e as Error).message}\n`);
      process.exit(1);
    }
  }
  if (process.argv.includes("--fix")) for (const l of fixLinks(brokenLinks())) process.stdout.write(`check-links --fix: ${l}\n`);
  const links = brokenLinks();
  for (const b of links) process.stdout.write(`${b.file}:${b.line}: ${b.past ? "note, an older entry: " : ""}${b.target} — ${b.why}\n`);
  const broken = links.filter(({ past }) => !past);
  const all = staleCitations();
  const proposeAt = process.argv.indexOf("--propose");
  if (proposeAt >= 0) {
    const slugArg = process.argv[proposeAt + 1];
    if (!slugArg || slugArg.startsWith("--")) throw new Error("check-links: --propose takes a slug (docs/for-the-lead/<slug>.md)");
    for (const l of writeProposals(all, slugArg)) process.stdout.write(`check-links --propose: ${l}\n`);
  }
  const stale = proposeAt >= 0 ? staleCitations() : all;
  for (const c of stale) process.stdout.write(`${c.file}:${c.line}: ${c.proposed ? `proposed for the lead in ${c.proposed}` : "warning"}: "${c.cited}": ${c.why}\n`);
  const failing = stale.filter((c) => !c.proposed);
  if (failing.length) process.stdout.write(`check-links: ${failing.length} stale citation(s) of a source file's identifier (warnings; tests/doc-links.test.ts fails on them${failing.some((c) => c.file === "CLAUDE.md") ? "; one in CLAUDE.md, the lead's: --propose <slug> writes its proposal" : ""})\n`);
  const dangling = danglingDocs();
  for (const d of dangling) process.stdout.write(`${d.file}:${d.line}: warning: "${d.name}" cites an item no heading or bold item of the file starts with (tests/doc-links.test.ts fails on it)\n`);
  const known = knownErrorCitations();
  for (const d of known.dangling) process.stdout.write(`${d.file}:${d.line}: warning: the known model error citation "${d.name}" opens no bold item under a "${KNOWN_ERRORS.heading}" heading of ${KNOWN_ERRORS.file} (tests/known-model-errors.test.ts fails on it)\n`);
  for (const n of known.unpinned) process.stdout.write(`check-links: note: the known model error entry "${n}" (${KNOWN_ERRORS.file}) has no test citing it\n`);
  const scratch = scratchCitations();
  const scratchAdded = scratch.filter((s) => s.added);
  for (const s of process.argv.includes("--scratch") ? scratch : scratchAdded) process.stdout.write(`${s.file}:${s.line}: ${s.added ? "warning" : "note"}: "${s.cited}" cites a scratch script${s.added ? ", added since the merge base with main (tests/doc-links.test.ts fails on it)" : ""}: move it to scripts/probes/ or name the command that reproduces the count\n`);
  if (scratch.length) process.stdout.write(`check-links: ${scratch.length} scratch citation(s) in the standing docs, ${scratchAdded.length} added by this branch (--scratch lists them all)\n`);
  const damaged = damagedDocs();
  for (const d of damaged) process.stdout.write(`${d.file}:${d.line}: ${d.why} (a shell substitution's damage?): ${d.text}\n`);
  process.stdout.write(`check-links: ${broken.length} broken relative link${broken.length === 1 ? "" : "s"}, ${damaged.length} damaged-looking line${damaged.length === 1 ? "" : "s"} in ${markdownFiles().length} Markdown files\n`);
  process.exitCode = broken.length || damaged.length ? 1 : 0;
}
