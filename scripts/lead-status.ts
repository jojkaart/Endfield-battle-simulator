// A lead's status in docs/open-problems.md before a brief names it (round 23, the placement-cases report point 1: a
// brief's lead, "the placement's log-only casts f879 95.10, 5082 45.06, 3aa6 125.65 s", had been fixed a day earlier,
// said in one section and still listed as open in another; 15 minutes went to finding that out).
//
// Usage: node scripts/lead-status.ts <lead>… [--all]
//   a lead: a fixture's short id and a time (`f879@95.10`, `f879:95.10`), a fixture alone (`f879`), or words
//   (`"Decisive Assault"`). Prints, per lead, every paragraph of docs/open-problems.md naming it, under its section,
//   each marked FIXED where the paragraph says the case was fixed or decided ("fixed", "Found and fixed", "Closed by",
//   "decided"), OPEN where it doesn't or says it isn't ("not fixed", "Diagnosed, not fixed", "Still possible", "still
//   open": round 24, the placement-paths report point 4, `8f32@38.50` read "fixed" off "Diagnosed, not fixed"), BOTH
//   where it says both (a fixed case with a "Still possible" part: the sentences that say each are printed), then one
//   verdict: open in every mention, fixed in every one, or both (a section left stale: shrink it to one line naming the
//   journal entry, as CLAUDE.md asks). Then the tests under tests/ (not tests/snapshots/) whose lines cite the lead,
//   the same matcher per line, LIVE where the line or one beside it says "a live lead" (round 36, the round-38-stages
//   report point 4: tests/stage-reads.test.ts pinned Tower 19's `shieldstack 3`, the lead itself, and only a 20-minute
//   `vitest related` found it once the lead was fixed): the tests a fix of it will break, before its first run.
// With several leads (round 68, the round-67-world-hold report point 5: `2ca3 Typhoeus hold` printed 154 KB, every
// paragraph naming "hold", and the sections that answered the lead were not first), the report starts with the
// docs/open-problems.md sections and the journal entries ranked by how many of the leads each names (all of them
// first; rankByLeads), then each lead's own mentions with those of the best-ranked sections first. Every list prints
// at most LINES_SHOWN lines and counts the rest:
//   --all      every line of every list

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OPEN_PROBLEMS = join(ROOT, "docs/open-problems.md");
const JOURNAL_DIR = join(ROOT, "docs/journal");

/** Words that say a paragraph's case was fixed or decided. */
const FIXED = /\bfixed\b|\bFound and fixed\b|\bClosed by\b|\bdecided\b|\bno longer\b/i;

/** Words that say a case is not fixed, or a part of it still open (read before FIXED: "not fixed" holds "fixed"). */
const NOT_FIXED = /\bnot (?:yet )?(?:fixed|decided)\b|\bunfixed\b|\bundecided\b|\bStill possible\b|\bstill open\b/gi;

/** One paragraph naming a lead: its section heading, first line number and text; `state` what it says of the case. */
export interface LeadMention {
  readonly section: string;
  readonly line: number;
  readonly text: string;
  readonly fixed: boolean;
  readonly state: "fixed" | "open" | "both";
  /** With `both`: the sentences that say it is open (a "Still possible" part, a "not fixed"). */
  readonly openPart?: string;
}

/** What a paragraph says of its case: fixed (FIXED and no NOT_FIXED), open (no FIXED once the negations are taken out), or both. */
export function paragraphState(p: string): { readonly state: LeadMention["state"]; readonly openPart?: string } {
  const open = new RegExp(NOT_FIXED.source, "i").test(p);
  const fixed = FIXED.test(p.replace(NOT_FIXED, ""));
  if (!open) return { state: fixed ? "fixed" : "open" };
  if (!fixed) return { state: "open" };
  const part = p.split(/(?<=[.;])\s+/).filter((x) => new RegExp(NOT_FIXED.source, "i").test(x)).join(" ");
  return { state: "both", openPart: part };
}

/** A lead's matcher: `f879@95.10` (the id, then the time as written, within the paragraph), `f879`, or words. */
export function leadMatcher(lead: string): (paragraph: string) => boolean {
  const m = /^([0-9a-f]{4,12})(?:[@:](\d+(?:\.\d+)?))?$/.exec(lead);
  if (!m) return (p) => p.toLowerCase().includes(lead.toLowerCase());
  const id = new RegExp(`\\b${m[1]}`);
  const time = m[2] !== undefined ? new RegExp(`(?<![\\d.])${(m[2] as string).replace(".", "\\.")}(?![\\d])`) : null;
  return (p) => id.test(p) && (!time || time.test(p));
}

/** Every paragraph of `text` (a Markdown file) a lead names, under its nearest heading. */
export function leadMentions(text: string, lead: string): LeadMention[] {
  const matches = leadMatcher(lead);
  const out: LeadMention[] = [];
  let section = "(before any heading)";
  let para: string[] = [];
  let start = 0;
  const flush = () => {
    const p = para.join(" ");
    if (p.trim() && matches(p)) {
      const s = paragraphState(p);
      out.push({ section, line: start, text: p.replace(/\s+/g, " ").trim(), fixed: s.state === "fixed", state: s.state, ...(s.openPart !== undefined ? { openPart: s.openPart.replace(/\s+/g, " ").trim() } : {}) });
    }
    para = [];
  };
  text.split("\n").forEach((l, i) => {
    if (/^#{1,6} /.test(l)) {
      flush();
      section = l.replace(/^#+ /, "");
      return;
    }
    // A list item starts a paragraph of its own.
    if (!l.trim() || /^\s*([-*]|\d+\.) /.test(l)) flush();
    if (l.trim()) {
      if (!para.length) start = i + 1;
      para.push(l);
    }
  });
  flush();
  return out;
}

/** The verdict over a lead's mentions. */
export function leadVerdict(mentions: readonly LeadMention[]): string {
  if (!mentions.length) return "not in docs/open-problems.md";
  const fixed = mentions.filter((m) => m.state === "fixed").length;
  const both = mentions.filter((m) => m.state === "both").length;
  if (fixed === 0 && both === 0) return `open: ${mentions.length} mention(s), none says fixed`;
  if (fixed === mentions.length) return `fixed: every one of ${mentions.length} mention(s) says so (check the journal entry it names)`;
  return `BOTH: ${fixed} of ${mentions.length} mention(s) say fixed${both ? `, ${both} say fixed with a part still open (a "Still possible", a "not fixed")` : ""} and ${mentions.length - fixed - both} don't: a stale section, or a case with an open part; read them before briefing`;
}

/** A test line citing a lead: its file, line number and text; `live` where it or a line beside it says "a live lead". */
export interface LeadTestLine {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  readonly live: boolean;
}

/** The lines of `files` (path → text) a lead names, by leadMatcher per line, the LIVE ones first. */
export function leadTests(files: readonly { readonly path: string; readonly text: string }[], lead: string): LeadTestLine[] {
  const matches = leadMatcher(lead);
  const out: LeadTestLine[] = [];
  for (const f of files) {
    const lines = f.text.split("\n");
    lines.forEach((l, i) => {
      if (!matches(l)) return;
      const live = lines.slice(Math.max(0, i - 1), i + 2).some((x) => /\blive lead\b/i.test(x));
      out.push({ file: f.path, line: i + 1, text: l.trim(), live });
    });
  }
  return [...out.filter((t) => t.live), ...out.filter((t) => !t.live)];
}

/** The test files under tests/ (tests/snapshots/ aside: generated), relative to the root, with their text. */
function testFiles(): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "snapshots") walk(p);
      } else if (e.name.endsWith(".ts")) out.push({ path: relative(ROOT, p), text: readFileSync(p, "utf8") });
    }
  };
  walk(join(ROOT, "tests"));
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** How many test lines a lead's report prints (the LIVE ones first; the count says how many more). */
const TEST_LINES_SHOWN = 10;

/** How many lines each other list prints without --all: the ranked sections, the ranked journal entries, a lead's mentions. */
export const LINES_SHOWN = 20;

/** A part of a document (an open-problems section, a journal entry) and the leads it names. */
export interface RankedPart {
  readonly name: string;
  readonly line: number;
  readonly leads: readonly string[];
}

/** docs/open-problems.md's sections: each heading's own text, up to the next heading of any level. */
export function sectionsOf(text: string): { readonly name: string; readonly line: number; readonly text: string }[] {
  const out: { name: string; line: number; text: string }[] = [];
  let cur = { name: "(before any heading)", line: 1, lines: [] as string[] };
  const flush = () => {
    if (cur.lines.join("").trim()) out.push({ name: cur.name, line: cur.line, text: cur.lines.join("\n") });
  };
  text.split("\n").forEach((l, i) => {
    if (/^#{1,6} /.test(l)) {
      flush();
      cur = { name: l.replace(/^#+ /, ""), line: i + 1, lines: [l] };
    } else cur.lines.push(l);
  });
  flush();
  return out;
}

/**
 * The parts naming at least one of the leads, ranked by how many they name (all of them first), then in the parts'
 * order (round 68, the round-67-world-hold report point 5). The heading counts as part of its section's text.
 */
export function rankByLeads(parts: readonly { readonly name: string; readonly line: number; readonly text: string }[], leads: readonly string[]): RankedPart[] {
  const matchers = leads.map((l) => [l, leadMatcher(l)] as const);
  return parts
    .map((p, i) => {
      const flat = p.text.replace(/\s+/g, " ");
      return { i, part: { name: p.name, line: p.line, leads: matchers.filter(([, m]) => m(flat)).map(([l]) => l) } };
    })
    .filter((x) => x.part.leads.length)
    .sort((a, b) => b.part.leads.length - a.part.leads.length || a.i - b.i)
    .map((x) => x.part);
}

/** The journal entries (docs/journal/*.md, its README aside), newest first, each named by its file and title line. */
function journalEntries(): { name: string; line: number; text: string }[] {
  return readdirSync(JOURNAL_DIR)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort()
    .reverse()
    .map((f) => {
      const text = readFileSync(join(JOURNAL_DIR, f), "utf8");
      const title = (text.split("\n")[0] ?? "").replace(/^#+ /, "");
      return { name: `docs/journal/${f} (${title})`, line: 1, text };
    });
}

/** `rows`, at most `cap` of them, then a line counting the rest (`cap` Infinity: all). */
export function capped(rows: readonly string[], cap: number, indent: string): string[] {
  if (rows.length <= cap) return [...rows];
  return [...rows.slice(0, cap), `${indent}… ${rows.length - cap} more (--all prints them)`];
}

function main(args: readonly string[]): number {
  const all = args.includes("--all");
  const argv = args.filter((a) => a !== "--all");
  if (!argv.length) {
    process.stderr.write("usage: node scripts/lead-status.ts <lead>… [--all]   (f879@95.10, f879, or words; the header has more)\n");
    return 2;
  }
  const cap = all ? Infinity : LINES_SHOWN;
  const text = readFileSync(OPEN_PROBLEMS, "utf8");
  const tests = testFiles();
  const out: string[] = [];
  // The best-ranked sections first: a lead's mentions follow their section's rank.
  const sectionRank = new Map<string, number>();
  if (argv.length > 1) {
    const ranked = rankByLeads(sectionsOf(text), argv);
    ranked.forEach((s, i) => sectionRank.set(s.name, i));
    const row = (p: RankedPart) => `  ${p.leads.length}/${argv.length} line ${p.line} ${p.name}  [${p.leads.join(", ")}]`;
    out.push(`docs/open-problems.md sections by the leads they name (all ${argv.length} first): ${ranked.length}`, ...capped(ranked.map(row), cap, "  "));
    const journal = rankByLeads(journalEntries(), argv);
    out.push(`journal entries by the leads they name (all first, then newest): ${journal.length}`, ...capped(journal.map((p) => `  ${p.leads.length}/${argv.length} ${p.name}  [${p.leads.join(", ")}]`), cap, "  "), "");
  }
  for (const lead of argv) {
    const ms = leadMentions(text, lead);
    const rank = (m: LeadMention) => sectionRank.get(m.section) ?? Infinity;
    const ordered = sectionRank.size ? [...ms].sort((a, b) => rank(a) - rank(b) || a.line - b.line) : ms;
    out.push(`${lead}: ${leadVerdict(ms)}`);
    const rows: string[] = [];
    for (const m of ordered) {
      rows.push(`  ${m.state === "fixed" ? "FIXED" : m.state === "both" ? "BOTH " : "OPEN "} line ${m.line} (${m.section}): ${m.text.slice(0, 220)}${m.text.length > 220 ? "…" : ""}${m.openPart ? `\n        open part: ${m.openPart.slice(0, 220)}${m.openPart.length > 220 ? "…" : ""}` : ""}`);
    }
    out.push(...capped(rows, cap, "  "));
    const cited = leadTests(tests, lead);
    const live = cited.filter((t) => t.live).length;
    out.push(`  tests citing it: ${cited.length ? `${cited.length} line(s) in ${new Set(cited.map((t) => t.file)).size} file(s), ${live} marked "a live lead" (a fix of the lead breaks those: update them in its commit)` : "none"}`);
    const testRows = cited.map((t) => `    ${t.live ? "LIVE " : "     "}${t.file}:${t.line}: ${t.text.slice(0, 160)}${t.text.length > 160 ? "…" : ""}`);
    out.push(...capped(testRows, all ? Infinity : TEST_LINES_SHOWN, "    "));
  }
  process.stdout.write(`${out.join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
