// The paperwork of an improvement round (docs/friction/README.md), which round 5 did with scratch Python:
//
//   node scripts/friction.ts outcomes <report.md…> [--round <n>] [--backlog <new backlog.md>] [--commits <base>..HEAD]
//     an "Outcome (round n)" skeleton per report: a line per `## N. title` heading ("- N (title): "), to fill in
//     and append to the report before it moves to docs/friction-done/; with --backlog, each point a **From:** line of
//     that backlog names ("<report's file> point(s) n") comes filled in: "carried (<backlog> point k)" (round 10's
//     own report point 2: outcomes written before the backlog was numbered needed a second pass). Write the new
//     backlog first, then the outcomes.
//     A **From:** entry with a parenthesis after its number ("<file> point 2 (its count)": only that part carried)
//     comes filled in as "done but its count (carried: <backlog> point k)" (round 16's own report point 2). A
//     parenthesis that starts "carried whole" or "the rest" ("<file> point 1 (carried whole: the KEPTPAST line)",
//     "(the rest: accuracy list)": nothing of the point done, its parts in several places) comes filled in as
//     "carried (<backlog> point k; <its words>)" (round 27, round 26's own report point 1). With --commits, each point a
//     commit of the range names comes with "done (<hashes>): " (round 30, round 29's own report point 3): a commit
//     names a report by its file name or its slug ("the round-31-arcane report point 2"; a round's own report also
//     "round N's own report point k"), then "point(s)" and the numbers; write the round's commit messages so.
//     Each done point's text is a first draft from its commits' subjects (subjectOf: the parenthesised report or agent
//     reference cut, several joined by "; "), each after the agent whose branch's merge brought it ("agent A: …"):
//     the range's merges name it ("Merge round 60 A: …" is agent A; "Merge branch '<b>'" is <b>, or its letter with
//     --agents <b>=A,…; a merge of main names nobody, the merges inside it do), and the commits on the checked-out
//     branch's own line are that branch's (round 60, the round-58-splitting-and-smoke report point 1: 23 subjects
//     reworded by hand). Edit the draft; it is no outcome yet. A paperwork commit (one that changes only
//     docs/for-the-lead/, the journal, the roadmap or docs/friction*/: isPaperwork) is left out of a point another
//     commit names (round 64, the round-62-guards-paperwork report point 3); a commit of docs alone (the journal,
//     open-problems, a design doc: isDocsOnly), of a point a code commit names (round 70, the round-68-paperwork report
//     point 1); a merge names no point (round 68, the round-66-paperwork report point 2). Ends on
//     stderr with the drafts' tally by kind (outcomeTally: done, done before, done in part, carried, to fill; round 68, the
//     round-66-paperwork report point 4), and with --backlog first the From flags over every point of it (fromFlags).
//   node scripts/friction.ts outcomes --apply <edited printout>
//     appends each section of outcomes' printout, edited, to its report (appliedOutcomes; round 70, the
//     round-68-paperwork report point 2: a scratch script per round did it), all or nothing: it refuses a path not
//     under docs/friction/, a report that already has that round's outcome (run twice), "round 0" (no --round), and a
//     point's line still a draft ("- n (title):" with nothing after). Prints the reports written and the edited
//     text's tally. Run it after editing the drafts, before move-links and the git mv.
//   node scripts/friction.ts summary <report.md…> --commits <base>..HEAD [--agents <branch>=<letter>,…] [--backlog <new backlog.md>] [--merge-tests "<text>"]
//     the round summary's first draft (summaryDraft): "Reports read" from the reports given; every point as "the <slug>
//     point n: <title>" under "Common causes", to group into causes (round 66, the round-64-paperwork report point 5);
//     "What changed" from the same rows as outcomes: per agent (by letter), a line per commit that names a point,
//     "<hash>: <subject> (<report slug> point n, …)" (round 60, the same report point; round 64, the
//     round-62-guards-paperwork report point 3: one line per commit, the paperwork left out as above); "How behaviour
//     was checked", a line per --agents letter with what premerge and snapshots:update recorded at its commits
//     (checksLine), the identity verdict to fill from its hand-back, and the lead's merge tests from --merge-tests (the brief's "n of n files, or
//     not run"; without it the line is left out: round 68, the round-66-paperwork report point 3); with --backlog,
//     the new backlog's "Task:" paragraph drafted, an agent a line (backlogTaskDraft; round 68, the round-66-paperwork
//     report point 4), and "What's left": each of its points, with the From entries naming this round's reports. A
//     backlog whose Task line is still `carry --title`'s placeholder (TASK_PLACEHOLDER) gets the Task draft in its
//     place, written to the file (round 70, the round-68-paperwork report point 3); the draft leaves out the
//     branches' journal commits.
//   node scripts/friction.ts move-links <report.md…> [--to <dir>]
//     the relative links that moving the reports to <dir> (default docs/friction-done) breaks, each with the target
//     that resolves after the move: run it before the git mv, and fix them in the move's commit (round 66, the
//     round-64-paperwork report point 2: docs/roadmap.md links the open backlog, found by check-links after the move).
//   node scripts/friction.ts carry <backlog.md> <n,…> [--title "<new backlog's title>"] [--start <k>] [--label "<this backlog's name>"]
//                                  [--from-add <n>="<file> point k (…)"]…
//                                  [--lists [--park <n,…>] [--drop <words>]… [--close-part "<words>"="<sentence>"]…]
//     the backlog's points n,… renumbered from k (default 1), each `**From:**` line extended with where it was
//     carried from ("<label> point n"; default the backlog's file name), printed for the next backlog; on stderr the
//     carried From entries `outcomes` would misread (fromFlags: a report path under docs/friction/, which moves this
//     round; a parenthesis after a number that reads as history, "findings above", which outcomes takes as the part
//     carried; round 62, the round-60-records-paperwork report point 3), each with what to write. With --lists
//     also its "Parked" section, the points --park names added at its top as one-line entries (title, where the full
//     text is), and its "Needs an accuracy or search task" list without the entries that carry a "Closed by" line or
//     whose first line holds a --drop text (round 16's own report point 1: both were copied by hand); the round adds
//     its new entries to them. A "Declined" section (round 20: suggestions declined for good, with why) is carried as
//     it is, between the two. --unpark <words> (repeatable) drops the parked entry whose line holds the words (a
//     paragraph left with no entry goes with it) and prints its full text, from the backlog file its paragraph names,
//     on stderr, for the new backlog's point or accuracy entry (round 20, round 19's own report point 2: a point a
//     new report brought back was removed by hand). --from-add <n>=<text> (repeatable) adds a source to the old point
//     n's From line (a new report hit it again) before the label; --close-part "<words>"="<sentence>" appends the
//     sentence ("Closed in part by <branch>, <commit>: …") to the accuracy entry whose first line holds the words
//     (round 27, round 26's own report point 2: both were a scratch assembly script). --title "Backlog after
//     improvement round <n> (<date>)" prints the new backlog's `# ` title and a Task placeholder line first, which
//     `summary --backlog` replaces with its draft (round 70, the round-68-paperwork report point 3): redirect carry's
//     stdout to the new backlog's file, then run outcomes and summary on it.
//   node scripts/friction.ts check <report.md…>
//     the numbered points without a `**Files:**` line (a backlog's: `**Needs:**`), which the lead splits a round by
//     (round 13's own report point 1); exit 1 when any. tests/friction.test.ts runs it over docs/friction/.
//   node scripts/friction.ts size [<report.md…>] [--files]
//     a round's size in numbered points (round 35, the round-34-friction report point 1: four reports of nineteen
//     points ran one context out): each report's and backlog's count (default every open one in docs/friction/), the
//     total, and whether it is one round or two (more than SPLIT_POINTS points: split by the Files lines, `node
//     scripts/lead-files.ts --split`); --files adds each point's title and its **Files:** (a backlog's **Needs:**)
//     line, for the split. A point whose Files line names the engine's state or records (packages/engine/src/
//     timeline/, model.ts, a TimelineState field: pointWeight) counts as two (round 50, the round-48-views-and-records
//     report point 5: one engine-record point carried STATE_KEY, identity, smoke, team-ab and a test per reader, and
//     its agent's context ran out after the eighth of nine points); the decision reads the weighted total. A point's
//     own `- **Weight:** n` line (its author's estimate: a search, a new rule, anything measured on examples or logs)
//     wins over both (round 58, the round-56-cli-paperwork report point 2: a search-sized point weighed 1). A point
//     with a "Closed by" line isn't counted but named apart, unless the line leaves something open (closedBy).
//   node scripts/friction.ts size [<report.md…>] --split <agent>=<report words>.<n>,… [--split …]
//     a split's weighted total per agent (round 54, the round-52-views-records report point 4: about 15 weighted
//     points ran an agent's context out after its third engine record), each point named by a unique part of its
//     report's file name and its number (`round-53-stage.1`, `backlog-after-round-52.4`; joined by "+", one theme
//     several reports name, weighed once: `round-53-stage.2+round-53-laevatain.2`); exit 1 where an agent takes
//     more than AGENT_POINTS (12) weighted points, a point goes to two agents or a name matches none; the points no
//     agent takes are listed (the backlog's); a closed point is refused with its closing line. The paperwork is a fresh agent's after the round's merges, no split's
//     (round 64, the round-62-guards-paperwork report point 1: the paperwork agent's context ran out right before it,
//     after a share of points two lighter); `--paperwork` is refused saying so.
//
// All print to stdout and write nothing, but `outcomes --apply` (the reports) and `summary --backlog` (the backlog's
// Task placeholder). `<subcommand> --help` prints that subcommand's lines above (scripts/usage.ts
// printSubcommandHelp; round 64, the round-62-guards-paperwork report point 5).

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { markdownFiles } from "./check-links.ts";
import { checkFilesLine } from "./lead-files.ts";
import { readStepRuns, stepRunsFile, type StepRun } from "./premerge.ts";
import { keptRuns } from "./snapshots.ts";
import { printSubcommandHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A report's numbered points: `## N. title` headings and the text up to the next heading. */
export interface Point {
  readonly n: number;
  readonly title: string;
  /** The section's lines after its heading, trailing blank lines dropped. */
  readonly body: readonly string[];
}

export function points(text: string): Point[] {
  const out: { n: number; title: string; body: string[] }[] = [];
  let cur: { n: number; title: string; body: string[] } | null = null;
  for (const line of text.split("\n")) {
    const m = /^## (\d+)\. (.+)$/.exec(line);
    if (m) {
      cur = { n: Number(m[1]), title: (m[2] as string).trim(), body: [] };
      out.push(cur);
    } else if (/^## /.test(line)) cur = null;
    else cur?.body.push(line);
  }
  return out.map((p) => {
    const body = [...p.body];
    while (body.length && (body.at(-1) as string).trim() === "") body.pop();
    return { ...p, body };
  });
}

/** A backlog point that carries a report's point: its number, and the part carried when the From entry names one. */
export interface Carried {
  readonly k: number;
  /** The parenthesis after the report point's number ("point 2 (its count)"): only that part was carried. */
  readonly part?: string;
  /**
   * The parenthesis says the point is carried whole ("(carried whole: <words>)", "(the rest: <words>)"): nothing of it
   * done, `part` then the words to say beside it.
   */
  readonly whole?: true;
}

/** A From parenthesis that says the point is carried whole, not that only its part is (round 27). */
const WHOLE = /^(carried whole|the rest)\b/i;

/**
 * Which of a backlog's points carry which points of a report: per report point number, the backlog points whose
 * **From:** paragraph names the report's file with that number ("2026-11-24-stats-candidates.md point 5", "…md
 * points 1 (the parts export) and 3": point 1's parts export, and point 3).
 */
/**
 * The names a From line may give a report by: its file name, and for a backlog the label `carry --label` writes for it
 * ("backlog after round 17", the README's form; round 19, round 18's own report point 2: round 17's backlog's own
 * carried point came out blank because only the file name was matched).
 */
export function reportNames(report: string): string[] {
  const file = basename(report);
  const m = /backlog-after-round-(\d+)\.md$/.exec(file);
  return m ? [file, `backlog after round ${m[1]}`] : [file];
}

/**
 * The point numbers of a From entry's text after "point(s)", each with its parenthesis when one follows it (the part
 * carried), a parenthesis by itself skipped with the numbers inside it; a parenthesis ends at its balancing `)`, so a
 * part naming a sub-part ("(the part carried: (a), the README's line)") is whole (round 68, the round-66-paperwork
 * report point 1: `[^)]*` cut it at "(a").
 */
export function numberedParts(s: string): { readonly n: number; readonly part?: string }[] {
  const out: { n: number; part?: string }[] = [];
  const close = (at: number) => {
    let depth = 0;
    for (let j = at; j < s.length; j++) {
      if (s[j] === "(") depth++;
      else if (s[j] === ")" && --depth === 0) return j + 1;
    }
    return s.length;
  };
  for (let i = 0; i < s.length; ) {
    if (s[i] === "(") {
      i = close(i);
      continue;
    }
    if (!/\d/.test(s[i] as string)) {
      i++;
      continue;
    }
    let j = i;
    while (j < s.length && /\d/.test(s[j] as string)) j++;
    let k = j;
    while (k < s.length && /\s/.test(s[k] as string)) k++;
    if (s[k] === "(") {
      const end = close(k);
      out.push({ n: Number(s.slice(i, j)), part: s.slice(k + 1, s[end - 1] === ")" ? end - 1 : end) });
      i = end;
    } else {
      out.push({ n: Number(s.slice(i, j)) });
      i = j;
    }
  }
  return out;
}

export function carriedFrom(backlog: string, report: string): Map<number, Carried[]> {
  const out = new Map<number, Carried[]>();
  const names = reportNames(report);
  for (const p of points(backlog)) {
    const from = p.body.findIndex((l) => /^- \*\*From:\*\* /.test(l));
    if (from < 0) continue;
    let text = p.body[from] as string;
    for (let i = from + 1; i < p.body.length && /^ {2}\S/.test(p.body[i] as string); i++) text += ` ${(p.body[i] as string).trim()}`;
    for (const part of text.split(";")) {
      const name = names.find((x) => part.includes(x));
      if (name === undefined) continue;
      const at = part.indexOf(name);
      // "<file> point n", or "<file>, point n" as `carry --label "<name>,"` (the README's form) writes it (round 15:
      // the carried point's outcome came out blank).
      const m = /^,?\s+points?\s+(.*)$/s.exec(part.slice(at + name.length));
      if (!m) continue;
      // A number with its parenthesis (the part carried), or a parenthesis alone (skipped, its numbers too).
      for (const x of numberedParts(m[1] as string)) {
        const words = x.part?.trim();
        out.set(x.n, [...(out.get(x.n) ?? []), words !== undefined ? { k: p.n, part: words, ...(WHOLE.test(words) ? { whole: true as const } : {}) } : { k: p.n }]);
      }
    }
  }
  return out;
}

export function outcomeSkeleton(text: string, round: number, backlog?: { readonly name: string; readonly carried: ReadonlyMap<number, readonly Carried[]> }, commits?: ReadonlyMap<number, readonly (string | CommitRow)[]>): string {
  const ps = points(text);
  const lines = ps.map((p) => {
    const cs = backlog?.carried.get(p.n) ?? [];
    const whole = cs.filter((c) => c.part === undefined).map((c) => c.k);
    const named = commits?.get(p.n) ?? [];
    const done = named.map((c) => (typeof c === "string" ? c : c.hash));
    // Round 60 (the round-58-splitting-and-smoke report point 1): a commit row's subject drafts the point's "how".
    const how = doneText(named.filter((c): c is CommitRow => typeof c !== "string"));
    const butParts = cs.filter((c) => c.part !== undefined && !c.whole).map((c) => `${c.part} (carried: ${backlog?.name} point ${c.k})`);
    // Round 34 (round 33's own report point 2): a point done by commits with a part carried reads as one sentence,
    // "done (<hashes>) but <part> (carried: …): ", not "done (…): ; done but …".
    const parts = [
      ...(done.length ? [`done (${done.join(", ")})${butParts.length ? ` but ${butParts.join(" and ")}` : ""}: ${how}`] : []),
      ...(whole.length ? [`carried (${backlog?.name} point${whole.length > 1 ? "s" : ""} ${whole.join(", ")})`] : []),
      ...cs.flatMap((c) => (c.part !== undefined && c.whole ? [`carried (${backlog?.name} point ${c.k}; ${c.part})`] : [])),
      ...(done.length ? [] : butParts.map((b) => `done but ${b}`)),
    ];
    // Nothing of this round's: what its "Closed by" line says of an earlier one.
    const closed = parts.length > 0 ? null : closedBy(p);
    return `- ${p.n} (${p.title.replace(/\.$/, "")}): ${closed === null ? parts.join("; ") : `done before (${closed.replace(/\.$/, "")})`}`;
  });
  return [`## Outcome (round ${round})`, "", ...(lines.length ? lines : ["- (no numbered points)"])].join("\n");
}

/**
 * A report's slug, as briefs, commits and summaries name it: its file name without the date and `.md`, and without a
 * trailing "-friction" unless that is all after the round ("round-64-paperwork" for
 * 2026-12-08-round-64-paperwork-friction.md; a round's own report `round-29-friction` keeps it).
 */
export function reportSlug(name: string): string {
  const slug = basename(name).replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.md$/, "");
  return /^round-\d+-friction$/.test(slug) ? slug : slug.replace(/-friction$/, "");
}

/**
 * How commit messages name a report (round 30, round 29's own report point 3: every "done (<commit>)" of an outcome
 * was a hash looked up by hand): by its file name, or by its slug, the file name without the date and `.md`, hyphens
 * or spaces between its words ("the round-31-arcane report point 2", "round 31 arcane point 2"); a round's own report
 * (`…-round-N-friction.md`) also as "round N's own report"; a backlog (`…-backlog-after-round-N.md`) also as "backlog
 * after round N". Then "point(s)" and its numbers ("points 1 and 3", "points 2, 4"). A report named
 * `…-<words>-friction.md` is also named by its short slug (reportSlug: "the round-64-paperwork report point 2" for
 * 2026-12-08-round-64-paperwork-friction.md; round 66, whose briefs named round 64's reports so).
 */
export function reportMention(report: string): RegExp {
  const file = basename(report);
  const slug = file.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.md$/, "");
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const words = (s: string) => s.split("-").map(esc).join("[- ]");
  const short = reportSlug(report);
  // The longer name first: the regex's alternation takes the first that matches.
  const names = [esc(file), words(slug), ...(short !== slug ? [words(short)] : [])];
  const own = /^round-(\d+)-friction$/.exec(slug);
  if (own) names.push(`round[- ]${own[1]}'s own`);
  return new RegExp(`(?:${names.join("|")})(?:'s)?(?:\\s+report)?,?\\s+points?\\s+(\\d+(?:\\s*(?:,|and|&)\\s*\\d+)*)`, "gi");
}

/**
 * A commit message without its quoted text (`"…"`, `“…”` and backticks): a mention there is an example of the
 * convention, not a claim (round 31, round 30's own report point 3: the commit that built --commits quoted "the
 * round-31-arcane report point 2" and was credited with it).
 */
export function unquoted(message: string): string {
  return message.replace(/\s+/g, " ").replace(/`[^`]*`|"[^"]*"|“[^”]*”/g, " ");
}

/** A commit of the range: its short hash, its message and, where known, the agent whose branch brought it (agentsOf). */
export interface CommitRow {
  readonly hash: string;
  readonly message: string;
  readonly agent?: string;
  /** The paths it changed (`git log --name-only`; none for a merge), where known: isPaperwork reads them. */
  readonly files?: readonly string[];
  /** A merge (two parents or more): its work is its parents' commits, so it names no point (round 68). */
  readonly merge?: true;
}

/** The paths a paperwork commit changes and nothing else: the lead's proposals, the journal, the roadmap, the friction folders. */
const PAPERWORK_PATH = /^docs\/(?:for-the-lead\/|journal\/|journal\.md$|roadmap(?:-details)?\.md$|friction(?:-done)?\/)/;

/**
 * Whether a commit is paperwork (round 64, the round-62-guards-paperwork report point 3: a for-the-lead file or a
 * journal entry named six points because every message names its points, and each outcome draft listed it): it changed
 * files, and only PAPERWORK_PATH ones.
 */
export function isPaperwork(c: { readonly files?: readonly string[] }): boolean {
  return c.files !== undefined && c.files.length > 0 && c.files.every((f) => PAPERWORK_PATH.test(f));
}

/** Whether a path is the docs': under docs/, or a Markdown file at the root (README.md, CLAUDE.md). */
function isDocsPath(f: string): boolean {
  return /^docs\//.test(f) || /^[^/]+\.md$/.test(f);
}

/** A commit that changed a file outside the docs (docs/ and the root's Markdown files). */
export function isCodeCommit(c: { readonly files?: readonly string[] }): boolean {
  return c.files !== undefined && c.files.some((f) => !isDocsPath(f));
}

/**
 * Whether a commit changed docs alone (isDocsPath), which beside a code commit naming the same point is paperwork:
 * round 68, the round-66-paperwork report point 2 (a branch's closing commit, "the journal; CLAUDE.md proposals", also
 * added a docs/design/rules.md section), and round 70, the round-68-paperwork report point 1 (9078f79, "the journal
 * entry, open-problems' unaided numbers, CLAUDE.md proposals", changed docs/open-problems.md too: every round keeps it
 * current, so each closing commit would be drafted under the points it names).
 */
export function isDocsOnly(c: { readonly files?: readonly string[] }): boolean {
  return c.files !== undefined && c.files.length > 0 && c.files.every(isDocsPath);
}

/**
 * Per point number, the commits (in order) whose messages name the report's point (reportMention), quotes aside
 * (unquoted); a paperwork commit (isPaperwork) is left out of a point another commit names (round 64), kept where it
 * is the point's only work (a process change in docs/friction/README.md); a commit of docs alone (isDocsOnly: the
 * journal, open-problems, a design doc) is left out of a point a code commit names (isCodeCommit), and a merge names no point: its body
 * quotes the merged branches' messages, whose commits are in the range themselves (round 68, the round-66-paperwork
 * report point 2: "Merge main into round 66 D" and D's closing commit were drafted as point 3's work).
 */
export function commitRowsNaming<C extends { readonly hash: string; readonly message: string; readonly files?: readonly string[]; readonly merge?: true }>(report: string, log: readonly C[]): Map<number, C[]> {
  const out = new Map<number, C[]>();
  const re = reportMention(report);
  for (const c of log) {
    if (c.merge) continue;
    for (const m of unquoted(c.message).matchAll(re)) {
      for (const n of (m[1] as string).match(/\d+/g) ?? []) {
        const list = out.get(Number(n)) ?? [];
        if (!list.includes(c)) out.set(Number(n), [...list, c]);
      }
    }
  }
  for (const [n, cs] of out) {
    if (cs.some(isCodeCommit)) out.set(n, cs.filter((c) => !isDocsOnly(c)));
    else if (cs.some((c) => !isPaperwork(c))) out.set(n, cs.filter((c) => !isPaperwork(c)));
  }
  return out;
}

/** Per point number, the short hashes of the commits that name it (commitRowsNaming). */
export function commitsNaming(report: string, log: readonly { readonly hash: string; readonly message: string }[]): Map<number, string[]> {
  return new Map([...commitRowsNaming(report, log)].map(([n, cs]) => [n, cs.map((c) => c.hash)]));
}

/**
 * A commit's subject as an outcome's first draft (round 60, the round-58-splitting-and-smoke report point 1: the
 * paperwork agent reworded 23 subjects by hand): the message's first line without a parenthesis that names a report's
 * point ("(the round-31-arcane report point 2)", "(round 29's own report point 1)") or an agent ("(round 59 agent
 * A)", which the outcome names apart), and without a closing full stop.
 */
export function subjectOf(message: string): string {
  const first = message.split("\n")[0] ?? "";
  return first
    .replace(/\s*\([^()]*(?:\bpoints?\s+\d|\bagent\s+[A-Z]\b)[^()]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.;,]$/, "");
}

/** The "how" of a done point from its commits: their subjects (subjectOf, each once), joined by "; ", each agent's after its name ("agent A: x; y; agent B: z"). */
export function doneText(rows: readonly CommitRow[]): string {
  const groups: { agent: string | undefined; subjects: string[] }[] = [];
  for (const r of rows) {
    const s = subjectOf(r.message);
    if (!s) continue;
    let g = groups.find((x) => x.agent === r.agent);
    if (!g) groups.push((g = { agent: r.agent, subjects: [] }));
    if (!g.subjects.includes(s)) g.subjects.push(s);
  }
  return groups.map((g) => `${g.agent !== undefined ? `${g.agent}: ` : ""}${g.subjects.join("; ")}`).join("; ");
}

/**
 * The agent a merge's subject names: "Merge round 59 A: …" is agent A; "Merge branch '<name>' …" is the branch, its
 * `--agents <branch>=<letter>` letter as "agent <letter>"; a merge of main (or master) names nobody (the commits it
 * brought are named by the merges inside it). Null when the subject is no merge of these shapes.
 */
export function mergeAgent(subject: string, agents: ReadonlyMap<string, string> = new Map()): string | null {
  const round = /^Merge round \d+ ([A-Z])\b/.exec(subject);
  if (round) return `agent ${round[1]}`;
  const branch = /^Merge (?:remote-tracking )?branch '([^']+)'/.exec(subject);
  if (!branch || /^(?:origin\/)?(?:main|master)$/.test(branch[1] as string)) return null;
  return branchAgent(branch[1] as string, agents);
}

/** A branch's name as an outcome names its agent: its `--agents` letter as "agent <letter>", else the name itself. */
export function branchAgent(branch: string, agents: ReadonlyMap<string, string>): string {
  const letter = agents.get(branch);
  return letter !== undefined ? `agent ${letter}` : branch;
}

/**
 * Which agent brought each commit, from the merges a range holds (round 60, the round-58-splitting-and-smoke report
 * point 1): a merge's second parent brings `<first>..<second>`; a commit several merges brought is the innermost's
 * (the smallest set whose merge names an agent: mergeAgent); a commit no such merge brought is on the range's tip's
 * own line, the branch checked out (`ownBranch`, named through `agents` too). `merges` are the range's merges (full
 * parents and subject); `brought(first, second)` lists the full hashes `git rev-list first..second` prints.
 */
export function agentsOf(commits: readonly string[], merges: readonly { readonly parents: readonly string[]; readonly subject: string }[], brought: (first: string, second: string) => readonly string[], agents: ReadonlyMap<string, string>, ownBranch: string | null): Map<string, string> {
  const sets: { agent: string; hashes: Set<string> }[] = [];
  const inMerge = new Set<string>();
  for (const m of merges) {
    const [first, second] = m.parents;
    if (first === undefined || second === undefined) continue;
    const hashes = new Set(brought(first, second));
    for (const h of hashes) inMerge.add(h);
    const agent = mergeAgent(m.subject, agents);
    if (agent !== null) sets.push({ agent, hashes });
  }
  sets.sort((a, b) => a.hashes.size - b.hashes.size);
  const out = new Map<string, string>();
  for (const c of commits) {
    const set = sets.find((s) => s.hashes.has(c));
    if (set) out.set(c, set.agent);
    else if (!inMerge.has(c) && ownBranch !== null) out.set(c, branchAgent(ownBranch, agents));
  }
  return out;
}

/** git's output for a command, or an error naming it. */
function git(args: readonly string[]): string {
  const r = spawnSync("git", [...args], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
}

/** The commits of a range (`git log <range>`), oldest first: short hash, message and the agent that brought it (agentsOf). */
function commitLog(range: string, agents: ReadonlyMap<string, string> = new Map()): CommitRow[] {
  const rows = git(["log", "--reverse", "--format=%H%x00%h%x00%P%x00%B%x01", range])
    .split("\x01")
    .flatMap((x) => {
      const [full, hash, parents, message] = x.replace(/^\n/, "").split("\0");
      return full && hash && parents !== undefined && message !== undefined ? [{ full, hash, parents: parents.split(" ").filter(Boolean), message }] : [];
    });
  const merges = rows.filter((r) => r.parents.length > 1).map((r) => ({ parents: r.parents, subject: r.message.split("\n")[0] ?? "" }));
  // The tip's own line belongs to the branch checked out when the range ends at HEAD, to the tip when it names a
  // branch, otherwise to nobody.
  const tip = range.includes("..") ? range.slice(range.lastIndexOf("..") + 2) || "HEAD" : range;
  const head = git(["rev-parse", "--abbrev-ref", "HEAD"]).trim();
  const atHead = git(["rev-parse", tip]).trim() === git(["rev-parse", "HEAD"]).trim();
  const named = spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${tip}`], { cwd: ROOT }).status === 0;
  const own = atHead && head !== "HEAD" ? head : named ? tip : null;
  const by = agentsOf(
    rows.map((r) => r.full),
    merges,
    (a, b) => git(["rev-list", `${a}..${b}`]).split("\n").filter(Boolean),
    agents,
    own,
  );
  const files = new Map<string, string[]>();
  let at: string[] = [];
  for (const line of git(["log", "--format=%x02%H", "--name-only", range]).split("\n")) {
    if (line.startsWith("\x02")) files.set(line.slice(1), (at = []));
    else if (line.trim()) at.push(line.trim());
  }
  return rows.map((r) => ({ hash: r.hash, message: r.message, files: files.get(r.full) ?? [], ...(r.parents.length > 1 ? { merge: true as const } : {}), ...(by.has(r.full) ? { agent: by.get(r.full) as string } : {}) }));
}

/** The order of the summary's agents: "agent A", "agent B", … by letter, then other branch names by name, nobody's last. */
export function agentOrder(a: string | undefined, b: string | undefined): number {
  const key = (x: string | undefined) => (x === undefined ? "2" : /^agent [A-Z]$/.test(x) ? `0${x}` : `1${x}`);
  return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
}

/**
 * The round summary's "What changed" first draft (round 60, the round-58-splitting-and-smoke report point 1): per
 * agent (agentOrder: by letter; commits no merge names last), a line per commit that names a point of the reports, in
 * the range's order, "<hash>: <subject> (<report slug> point n, <report slug> point m)" (round 64, the
 * round-62-guards-paperwork report point 3: a commit naming two points came twice, the agents by first commit); a
 * paperwork commit only where it is a point's only work (commitRowsNaming).
 */
export function changeSummary(reports: readonly { readonly name: string; readonly text: string }[], log: readonly CommitRow[]): string {
  const refs = new Map<CommitRow, string[]>();
  for (const r of reports) {
    const slug = reportSlug(r.name);
    const named = commitRowsNaming(r.name, log);
    for (const p of points(r.text)) for (const c of named.get(p.n) ?? []) refs.set(c, [...(refs.get(c) ?? []), `${slug} point ${p.n}`]);
  }
  if (!refs.size) return "(no commit of the range names a point of these reports)";
  const commits = log.filter((c) => refs.has(c));
  const agents = [...new Set(commits.map((c) => c.agent))].sort(agentOrder);
  return agents
    .flatMap((a) => [`- **${a ?? "(no agent's merge)"}**:`, ...commits.filter((c) => c.agent === a).map((c) => `  - ${c.hash}: ${doneText([{ hash: c.hash, message: c.message }])} (${(refs.get(c) as string[]).join(", ")})`)])
    .join("\n");
}

/** The kinds an outcome draft's line falls in (outcomeTally). */
export type OutcomeKind = "done" | "done before" | "done in part" | "carried" | "to fill";

/** What one outcome line's draft says (the text after "- n (title): "): done, done by an earlier round, done but a part carried, carried, or blank. */
export function outcomeKind(draft: string): OutcomeKind {
  const d = draft.trim();
  if (!d) return "to fill";
  if (/^done but /.test(d) || /^done \([^)]*\) but /.test(d) || (/^done \(/.test(d) && /; carried \(/.test(d))) return "done in part";
  if (/^done \(/.test(d)) return "done";
  if (/^done before \(/.test(d)) return "done before";
  return /^carried \(/.test(d) ? "carried" : "to fill";
}

/**
 * The tally of outcome drafts by kind (round 68, the round-66-paperwork report point 4: the summary's "37 done, five
 * in part …" was counted by hand from the outcomes, first wrong): `reports` with their skeletons (outcomeSkeleton).
 */
export function outcomeTally(drafts: readonly { readonly text: string; readonly skeleton: string }[]): string {
  const counts = new Map<OutcomeKind, number>([["done", 0], ["done before", 0], ["done in part", 0], ["carried", 0], ["to fill", 0]]);
  for (const r of drafts) {
    const lines = r.skeleton.split("\n").filter((l) => l.startsWith("- "));
    points(r.text).forEach((p, i) => {
      const line = lines[i] ?? "";
      const prefix = `- ${p.n} (${p.title.replace(/\.$/, "")}): `;
      const kind = outcomeKind(line.startsWith(prefix) ? line.slice(prefix.length) : "");
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    });
  }
  const total = [...counts.values()].reduce((s, n) => s + n, 0);
  return `${total} point(s): ${[...counts].map(([k, n]) => `${n} ${k}`).join(", ")} (to fill: already so, dropped, or done by docs no commit names)`;
}

/**
 * The new backlog's "Task:" paragraph's first draft (round 68, the round-66-paperwork report point 4: written by hand
 * from the same rows as the summary): per agent (agentOrder), the subjects of its commits that name a point of the
 * reports (doneText), to shorten; a branch's journal commit (docs alone, a journal entry among them) is left out even
 * where it is a point's only work (round 70, the round-68-paperwork report point 3: agent A's line was about 110 words
 * of subjects, its journal commits among them).
 */
export function backlogTaskDraft(reports: readonly { readonly name: string; readonly text: string }[], log: readonly CommitRow[]): string {
  const named = new Set<CommitRow>();
  const journal = (c: CommitRow) => isDocsOnly(c) && (c.files ?? []).some((f) => f.startsWith("docs/journal/"));
  for (const r of reports) for (const cs of commitRowsNaming(r.name, log).values()) for (const c of cs) if (!journal(c)) named.add(c);
  const rows = log.filter((c) => named.has(c));
  const agents = [...new Set(rows.map((c) => c.agent))].sort(agentOrder);
  if (!agents.length) return "(no commit of the range names a point of these reports)";
  return agents.map((a) => `- ${a ?? "(no agent's merge)"}: ${doneText(rows.filter((c) => c.agent === a).map((c) => ({ hash: c.hash, message: c.message })))}`).join("\n");
}

/** A point's **From:** paragraph as one line (its continuation lines joined), or null where it has none. */
export function fromLine(p: Point): string | null {
  const at = p.body.findIndex((l) => /^- \*\*From:\*\* /.test(l));
  if (at < 0) return null;
  let text = (p.body[at] as string).replace(/^- \*\*From:\*\* /, "");
  for (let i = at + 1; i < p.body.length && /^ {2}\S/.test(p.body[i] as string); i++) text += ` ${(p.body[i] as string).trim()}`;
  return text;
}

/** What premerge and snapshots:update recorded of their runs (every worktree's, by commit). */
export interface CheckRuns {
  readonly steps: readonly StepRun[];
  readonly snapshots: readonly { readonly commit?: string }[];
}

/** An agent's final checks as recorded: the last full snapshots:update at one of its `commits` (short hashes), and the suites at the last of them premerge ran at. */
export function checksLine(commits: readonly string[], runs: CheckRuns): string {
  const own = <T extends { readonly commit?: string }>(all: readonly T[]) => all.filter(({ commit }) => commit !== undefined && commits.some((hash) => commit.startsWith(hash)));
  const short = (run: { readonly commit?: string }) => (run.commit as string).slice(0, 8);
  const snapshot = own(runs.snapshots).at(-1);
  const steps = own(runs.steps);
  const last = steps.at(-1);
  const suites = steps
    .filter(({ commit }) => commit === last?.commit)
    .map((s) => `${s.step}${s.rerun ? " again" : ""} ${s.ok ? "passed" : s.timeouts ? `timed out in ${s.timeouts} file(s)` : `FAILED${s.failed ? ` in ${s.failed.join(", ")}` : ""}`} (${s.files} files, ${Math.round(s.ms / 60_000)} min)`);
  return `snapshots:update: ${snapshot ? `a full run at ${short(snapshot)} (its verdict line: from the hand-back)` : "no full run recorded"}; premerge: ${last ? `${suites.join(", ")} at ${short(last)}` : "no suite recorded"}; identity: (verdict, or not run: from the hand-back)`;
}

/**
 * The whole round summary's first draft (round 66, the round-64-paperwork report points 1 and 5: "Reports read", the
 * grouping of causes and "What's left" were by hand from the report titles and the new backlog's From lines, and "How
 * behaviour was checked" was pieced together from four places): "Reports read" from the reports given; every point as
 * "<slug> point n: <title>" under "Common causes", to group (the grouping stays the agent's); "What changed"
 * (changeSummary); a "How behaviour was checked" line per agent from the recorded `runs` (checksLine); with
 * `backlog`, "What's left": each of its points with the From entries naming this round's reports.
 */
export function summaryDraft(reports: readonly { readonly name: string; readonly text: string }[], log: readonly CommitRow[], opts: { readonly agents?: ReadonlyMap<string, string>; readonly backlog?: { readonly name: string; readonly text: string }; readonly mergeTests?: string; readonly runs?: CheckRuns } = {}): string {
  const out: string[] = ["## Reports read", ""];
  for (const r of reports) out.push(`- ${basename(r.name)} (${points(r.text).length} points)`);
  out.push("", "## Common causes, ranked by what they cost", "", "(Group these into causes, each with its points; the points as the reports title them:)", "");
  for (const r of reports) for (const p of points(r.text)) out.push(`- the ${reportSlug(r.name)} point ${p.n}: ${p.title.replace(/\.$/, "")}`);
  out.push("", "## What changed (commits on the round's branches)", "", changeSummary(reports, log), "", "## How behaviour was checked", "");
  const checks = (agent: string) => checksLine(log.flatMap((c) => (c.agent === agent ? [c.hash] : [])), opts.runs ?? { steps: [], snapshots: [] });
  if (opts.agents?.size) for (const [branch, letter] of opts.agents) out.push(`- agent ${letter} (${branch}): ${checks(`agent ${letter}`)}`);
  else for (const agent of [...new Set(log.flatMap((c) => c.agent ?? []))].sort(agentOrder)) out.push(`- ${agent}: ${checks(agent)}`);
  // Round 68 (the round-66-paperwork report point 3): the merge tests' line was a placeholder nothing in the
  // paperwork's inputs filled; the brief carries the result and --merge-tests puts it in, else the line is left out.
  if (opts.mergeTests !== undefined) out.push(`- The lead's merge tests (npm run merge -- --tests): ${opts.mergeTests}`);
  out.push("- The paperwork's final snapshots:update: (its last lines); its premerge: in the hand-back (it runs at the commit that holds the journal entry)");
  if (opts.backlog) {
    out.push("", `## The new backlog's "Task:" paragraph (a draft: each agent's work in a line, to shorten into ${basename(opts.backlog.name)}'s opening)`, "", backlogTaskDraft(reports, log));
    out.push("", `## What's left (${basename(opts.backlog.name)})`, "");
    const names = reports.flatMap((r) => reportNames(r.name));
    for (const p of points(opts.backlog.text)) {
      const from = fromLine(p);
      const ours = (from ?? "").split(";").map((x) => x.trim().replace(/\.$/, "")).filter((x) => names.some((n) => x.includes(n)));
      out.push(`- point ${p.n}: ${p.title.replace(/\.$/, "")}${ours.length ? ` (from ${ours.join("; ")})` : " (carried from an earlier backlog)"}`);
    }
  }
  return out.join("\n");
}

/**
 * The new backlog's Task line `carry --title` prints under its title, which `summary --backlog` replaces with its draft
 * (round 70, the round-68-paperwork report point 3: the paperwork wrote a placeholder file by hand so summary could
 * read the backlog, then pasted the draft over it).
 */
export const TASK_PLACEHOLDER = "Task: (a placeholder: `node scripts/friction.ts summary … --backlog <this file>` replaces this line with its draft)";

/** The head `carry --title` prints above the carried points: the backlog's title and the Task placeholder line. */
export function backlogHead(title: string): string {
  return `# ${title.replace(/^#+\s*/, "").trim()}\n\n${TASK_PLACEHOLDER}\n\n`;
}

/** The backlog's text with its TASK_PLACEHOLDER line replaced by the Task draft (backlogTaskDraft), or null where it has none. */
export function withTaskDraft(backlog: string, draft: string): string | null {
  const lines = backlog.split("\n");
  const at = lines.indexOf(TASK_PLACEHOLDER);
  if (at < 0) return null;
  lines.splice(at, 1, "Task: (a draft from the round's commits, an agent a line: shorten it into the paragraph)", ...draft.split("\n"));
  return lines.join("\n");
}

/** One report's part of an `outcomes` printout: the path line's report and its "## Outcome (round n)" section. */
export interface OutcomeSection {
  readonly path: string;
  readonly section: string;
}

/** The sections of an `outcomes` printout (its format: a `<report path>:` line, a blank line, the section), in order. */
export function outcomeSections(blob: string): OutcomeSection[] {
  const out: { path: string; lines: string[] }[] = [];
  for (const line of blob.split("\n")) {
    const m = /^(\S.*\.md):$/.exec(line);
    if (m) out.push({ path: m[1] as string, lines: [] });
    else if (out.length) (out[out.length - 1] as { lines: string[] }).lines.push(line);
    else if (line.trim()) throw new Error(`outcomes --apply: text before the first "<report path>:" line: ${line}`);
  }
  return out.map((s) => ({ path: s.path, section: s.lines.join("\n").trim() }));
}

/**
 * What `outcomes --apply` writes (round 70, the round-68-paperwork report point 2: the edited sections were appended
 * to ten reports by a scratch script): each section of the edited printout appended to its report, all or nothing.
 * Refused, naming every problem: a report path not under docs/friction/ (`rel` gives the path from the repository's
 * root), a path twice, a section without its "## Outcome (round n)" heading or of round 0 (no --round), a report that
 * already has that round's outcome (an append run twice), and a point's line still a draft ("- n (title):" with
 * nothing after, or "done (…):" without its how).
 */
export function appliedOutcomes(blob: string, read: (path: string) => string, rel: (path: string) => string): { readonly writes: readonly { readonly path: string; readonly text: string }[]; readonly tally: string } {
  const sections = outcomeSections(blob);
  if (!sections.length) throw new Error("outcomes --apply: no \"<report path>:\" line (the file is outcomes' printout, edited)");
  const problems: string[] = [];
  const writes: { path: string; text: string }[] = [];
  const drafts: { text: string; skeleton: string }[] = [];
  const seen = new Set<string>();
  for (const s of sections) {
    const r = rel(s.path);
    if (!/^docs\/friction\/[^/]+\.md$/.test(r) || r === "docs/friction/README.md") problems.push(`${s.path}: not a report under docs/friction/`);
    if (seen.has(r)) problems.push(`${s.path}: twice in the file`);
    seen.add(r);
    const round = /^## Outcome \(round (\d+)\)/.exec(s.section);
    if (!round) {
      problems.push(`${s.path}: its section doesn't start "## Outcome (round n)"`);
      continue;
    }
    if (round[1] === "0") problems.push(`${s.path}: "Outcome (round 0)": outcomes ran without --round`);
    const unfilled = s.section.split("\n").filter((l) => /^- \d+ \(/.test(l) && /:$/.test(l.trimEnd()));
    for (const l of unfilled) problems.push(`${s.path}: a draft still to fill: ${l.trimEnd()}`);
    let text: string;
    try {
      text = read(s.path);
    } catch {
      problems.push(`${s.path}: can't be read`);
      continue;
    }
    if (text.split("\n").includes(`## Outcome (round ${round[1]})`)) problems.push(`${s.path}: already has "## Outcome (round ${round[1]})"`);
    writes.push({ path: s.path, text: `${text.trimEnd()}\n\n${s.section}\n` });
    drafts.push({ text, skeleton: s.section });
  }
  if (problems.length) throw new Error(`outcomes --apply wrote nothing:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  return { writes, tally: outcomeTally(drafts) };
}

/** A Markdown file's lines with fenced code blocks blanked and inline code cut (links there are no links). */
function proseLines(text: string): string[] {
  let fenced = false;
  return text.split("\n").map((l) => {
    if (/^\s*(```|~~~)/.test(l)) {
      fenced = !fenced;
      return "";
    }
    return fenced ? "" : l.replace(/`[^`]*`/g, "");
  });
}

/** A relative link that a move breaks: where it is, its target now, and the target that resolves after the move. */
export interface MovedLink {
  readonly file: string;
  readonly line: number;
  readonly target: string;
  readonly after: string;
}

/**
 * The relative links that moving `moves` (repository path → new path) breaks (round 66, the round-64-paperwork report
 * point 2: moving the reports broke docs/roadmap.md's link to the old backlog, found by check-links after the git mv):
 * a link anywhere to a moved file, and a moved file's link that no longer resolves from its new folder. Each with the
 * target that resolves after the move (an anchor kept). `files`: repository paths and their texts.
 */
export function movedLinks(files: readonly { readonly path: string; readonly text: string }[], moves: ReadonlyMap<string, string>): MovedLink[] {
  const out: MovedLink[] = [];
  const norm = (p: string) => posix.normalize(p);
  for (const f of files) {
    const dir = posix.dirname(f.path);
    const newDir = posix.dirname(moves.get(f.path) ?? f.path);
    proseLines(f.text).forEach((line, i) => {
      for (const m of line.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
        const target = m[1] as string;
        if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("/")) continue;
        const [path, anchor] = target.split("#", 2) as [string, string | undefined];
        const dest = norm(posix.join(dir, decodeURIComponent(path)));
        const wanted = moves.get(dest) ?? dest;
        if (norm(posix.join(newDir, decodeURIComponent(path))) === wanted) continue;
        const rel = posix.relative(newDir, wanted) || posix.basename(wanted);
        out.push({ file: f.path, line: i + 1, target, after: `${rel}${anchor !== undefined ? `#${anchor}` : ""}` });
      }
    });
  }
  return out;
}

/** A `## ` section's lines after its heading, up to the next `## ` heading (trailing blank lines dropped), or null. */
function section(text: string, heading: RegExp): string[] | null {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => /^## /.test(l) && heading.test(l));
  if (at < 0) return null;
  const end = lines.findIndex((l, i) => i > at && /^## /.test(l));
  const body = lines.slice(at + 1, end < 0 ? undefined : end);
  while (body.length && (body.at(-1) as string).trim() === "") body.pop();
  return body;
}

/** A list's entries: each `- ` line at the margin with its indented continuation lines; the other lines as they are. */
function entries(body: readonly string[]): { readonly lines: readonly string[]; readonly entry: boolean }[] {
  const out: { lines: string[]; entry: boolean }[] = [];
  for (const l of body) {
    if (/^- /.test(l)) out.push({ lines: [l], entry: true });
    else if (/^ {2}\S/.test(l) && out.at(-1)?.entry) (out.at(-1) as { lines: string[] }).lines.push(l);
    else out.push({ lines: [l], entry: false });
  }
  return out;
}

export const PARKED = /^## Parked\b/;
export const ACCURACY_LIST = /^## Needs an accuracy or search task/;
/**
 * A backlog's "Declined" section: suggestions a round declined for good (round 20: the moved hold-outs' casts by kind
 * and shift, declined for blindness by the lead), carried into every next backlog as it is (carryLists), so a later
 * round doesn't rebuild one.
 */
export const DECLINED = /^## Declined\b/;

/**
 * The backlog's lists for the next one (carry --lists): its Parked section with `park`'s points added at the top as
 * one-line entries ("- n. title", under a line naming where their full text is), and its accuracy list without the
 * entries that carry a "Closed by" line or whose first line holds a `drop` text. Throws for a --drop text no entry has.
 */
export function carryLists(text: string, file: string, park: readonly number[] = [], drop: readonly string[] = [], unpark: readonly string[] = [], closePart: readonly (readonly [string, string])[] = []): string {
  const out: string[] = [];
  const ps = points(text);
  const parked = section(text, PARKED) ?? [];
  while (parked.length && (parked[0] as string).trim() === "") parked.shift();
  const intro = parked.findIndex((l, i) => i > 0 && l.trim() === "" && (parked[i - 1] as string).trim() !== "");
  const head = intro < 0 ? parked : parked.slice(0, intro);
  const rest = withoutParked(intro < 0 ? [] : parked.slice(intro), unpark);
  const parkedNow = park.map((n) => {
    const p = ps.find((x) => x.n === n);
    if (!p) throw new Error(`--park ${n}: no point ${n} (the file has ${ps.map((x) => x.n).join(", ")})`);
    return `- ${n}. ${p.title.replace(/\.$/, "")}.`;
  });
  out.push("## Parked", "", ...(head.length ? head : ["A new report that hits one brings it back with its full text from there."]));
  if (parkedNow.length) out.push("", `Point${park.length > 1 ? "s" : ""} ${park.join(", ")} of ${file} (full text there under the same number), carried twice without a new report:`, "", ...parkedNow);
  out.push(...rest, "");
  const declined = section(text, DECLINED);
  if (declined) out.push(text.split("\n").find((l) => DECLINED.test(l)) as string, ...declined, "");
  const list = section(text, ACCURACY_LIST);
  if (list) {
    const used = new Set<string>();
    const kept = entries(list).filter((e) => {
      if (!e.entry) return true;
      if (e.lines.some((l) => /Closed by/.test(l))) return false;
      const hit = drop.find((d) => (e.lines[0] as string).includes(d));
      if (hit !== undefined) used.add(hit);
      return hit === undefined;
    });
    const unused = drop.filter((d) => !used.has(d));
    if (unused.length) throw new Error(`--drop: no accuracy-list entry's first line holds ${unused.map((d) => `"${d}"`).join(", ")}`);
    // --close-part: a sentence appended to the entry (round 27), wrapped as its continuation lines.
    const closing = new Map<(typeof kept)[number], string[]>();
    for (const [words, sentence] of closePart) {
      const hit = kept.filter((e) => e.entry && (e.lines[0] as string).includes(words));
      if (hit.length !== 1) throw new Error(`--close-part "${words}": ${hit.length} accuracy-list entries' first lines hold it (one wanted)`);
      closing.set(hit[0] as (typeof kept)[number], [...(closing.get(hit[0] as (typeof kept)[number]) ?? []), ...wrap(sentence, 118, "  ")]);
    }
    const heading = text.split("\n").find((l) => ACCURACY_LIST.test(l)) as string;
    // Blank lines the dropped entries left in a row collapse into one.
    const lines = kept.flatMap((e) => [...e.lines, ...(closing.get(e) ?? [])]).filter((l, i, a) => !(i > 0 && l.trim() === "" && (a[i - 1] as string).trim() === ""));
    out.push(heading, ...lines, "");
  }
  return out.join("\n");
}

/** A parked entry --unpark brought back: its line, the backlog file its paragraph names and the point's number there. */
export interface Unparked {
  readonly line: string;
  readonly file: string | null;
  readonly n: number | null;
}

/** The paragraphs of a Parked section's lines (split at blank lines), each with its entries. */
function paragraphs(lines: readonly string[]): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const l of lines) {
    if (l.trim() === "") {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push(l);
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * The parked entries --unpark's words name (each must name exactly one), with the backlog file the paragraph before
 * them names ("… of docs/friction-done/<file> …", "full text in docs/friction-done/<file> …") and their number.
 */
export function unparked(text: string, unpark: readonly string[]): Unparked[] {
  const ps = paragraphs(section(text, PARKED) ?? []);
  return unpark.map((words) => {
    const found: Unparked[] = [];
    let file: string | null = null;
    for (const p of ps) {
      const named = /docs\/friction-done\/[\w.-]+\.md/.exec(p.join(" "));
      const list = entries(p);
      if (!list.some((e) => e.entry)) {
        file = named ? named[0] : file;
        continue;
      }
      for (const e of list) {
        if (!e.entry || !e.lines.join(" ").includes(words)) continue;
        const n = /^- (\d+)/.exec(e.lines[0] as string);
        found.push({ line: e.lines.join(" "), file, n: n ? Number(n[1]) : null });
      }
    }
    if (found.length !== 1) throw new Error(`--unpark "${words}": ${found.length} parked entries hold it (one wanted)`);
    return found[0] as Unparked;
  });
}

/** The Parked section's later paragraphs without the entries --unpark names, and without an intro left with none. */
function withoutParked(rest: readonly string[], unpark: readonly string[]): string[] {
  if (!unpark.length) return [...rest];
  const out: string[] = [];
  const ps = paragraphs(rest);
  const isList = (p: readonly string[]) => entries(p).some((e) => e.entry);
  const gone = (e: { entry: boolean; lines: readonly string[] }) => e.entry && unpark.some((w) => e.lines.join(" ").includes(w));
  const left = ps.map((p) => (isList(p) ? entries(p).filter((e) => !gone(e)).flatMap((e) => e.lines) : [...p]));
  ps.forEach((p, i) => {
    let l = left[i] as string[];
    if (!l.length) return;
    // An intro whose list after it lost every entry goes too.
    const next = ps[i + 1];
    if (!isList(p) && next !== undefined && isList(next) && !(left[i + 1] as string[]).length) return;
    // An intro whose list lost some: the numbers it names lose them too (round 21, round 20's own report point 1).
    if (!isList(p) && next !== undefined && isList(next)) {
      const ns = entries(next).filter(gone).flatMap((e) => {
        const m = /^- (\d+)\./.exec(e.lines[0] ?? "");
        return m ? [Number(m[1])] : [];
      });
      if (ns.length) {
        const text = withoutNumbers(l.join("\n"), ns);
        if (text === null) process.stderr.write(`friction: --unpark: the intro "${(l[0] ?? "").slice(0, 80)}…" names no "points …" list holding ${ns.join(", ")}: fix its numbers by hand\n`);
        else l = text.split("\n");
      }
    }
    out.push("", ...l);
  });
  return out;
}

/**
 * A parked paragraph's intro without these point numbers in its "points …" list (`1–10, 12 and 14` less 14: `1–10 and
 * 12`; a range split around a number: `1–10` less 5, `1–4 and 6–10`), "points" to "point" where one is left; null where
 * the intro has no such list holding every one of them.
 */
export function withoutNumbers(intro: string, ns: readonly number[]): string | null {
  const m = /\b(points?) ((?:\d+(?:–\d+)?)(?:(?:,\s*|,?\s+and\s+)\d+(?:–\d+)?)*)/.exec(intro);
  if (!m) return null;
  const tokens = (m[2] as string).split(/,\s*(?:and\s+)?|\s+and\s+/).map((t) => t.trim()).filter(Boolean);
  let spans = tokens.map((t) => {
    const [a, b] = t.split("–").map(Number) as [number, number | undefined];
    return [a, b ?? a] as [number, number];
  });
  for (const n of ns) {
    if (!spans.some(([a, b]) => a <= n && n <= b)) return null;
    spans = spans.flatMap(([a, b]): [number, number][] => (n < a || n > b ? [[a, b]] : [...(a < n ? [[a, n - 1] as [number, number]] : []), ...(n < b ? [[n + 1, b] as [number, number]] : [])]));
  }
  if (!spans.length) return null;
  const words = spans.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`));
  const list = words.length === 1 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
  const one = words.length === 1 && spans[0]?.[0] === spans[0]?.[1];
  return intro.slice(0, m.index) + `${one ? "point" : "points"} ${list}` + intro.slice(m.index + m[0].length);
}

/** An unparked point's full text from its backlog file (its `## n.` section), or a note why there is none. */
export function unparkedText(u: Unparked, read: (file: string) => string): string {
  if (u.file === null || u.n === null) return `${u.line}\n(no backlog file or number named: copy its text by hand)\n`;
  const p = points(read(u.file)).find((x) => x.n === u.n);
  if (!p) return `${u.line}\n(${u.file} has no point ${u.n})\n`;
  return [`From ${u.file} point ${u.n}:`, "", `## ${p.n}. ${p.title}`, ...p.body, ""].join("\n");
}

/** Words as lines of at most `width` characters, each but the first starting with `indent` (the first too). */
export function wrap(text: string, width: number, indent: string): string[] {
  const out: string[] = [];
  let cur = indent;
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (cur.trim() && cur.length + 1 + w.length > width) {
      out.push(cur);
      cur = indent;
    }
    cur += cur.trim() ? ` ${w}` : w;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/**
 * The points `wanted` renumbered from `start`, each From line extended with "<label> point n". `fromAdd`: per old
 * point number, sources added before the label (a new report that hit it again; round 27, round 26's own report point
 * 2), each "; <text>".
 */
export function carry(text: string, wanted: readonly number[], start: number, label: string, fromAdd: ReadonlyMap<number, readonly string[]> = new Map()): string {
  const ps = points(text);
  for (const n of fromAdd.keys()) if (!wanted.includes(n)) throw new Error(`--from-add ${n}: point ${n} isn't carried (${wanted.join(", ") || "none"})`);
  const out: string[] = [];
  wanted.forEach((n, i) => {
    const p = ps.find((x) => x.n === n);
    if (!p) throw new Error(`no point ${n} (the file has ${ps.map((x) => x.n).join(", ")})`);
    // The From paragraph is its line and the indented lines after it (wrapped): extend its last line (round 7: the first
    // line of a wrapped one got the addition in its middle).
    const body = [...p.body];
    const added = (fromAdd.get(n) ?? []).map((t) => `${t.replace(/\.?\s*$/, "")}; `).join("");
    const from = body.findIndex((l) => /^- \*\*From:\*\* /.test(l));
    if (from < 0) body.push(`- **From:** ${added}${label} point ${n}.`);
    else {
      let last = from;
      while (last + 1 < body.length && /^ {2}\S/.test(body[last + 1] as string)) last++;
      body[last] = `${(body[last] as string).replace(/\.?\s*$/, "")}; ${added}${label} point ${n}.`;
    }
    out.push(`## ${start + i}. ${p.title}`, ...body, "");
  });
  return out.join("\n");
}

/** A From parenthesis that reads as history, not as a part of the point (round 62). */
const HISTORY = /\b(?:above|below|findings|earlier|see)\b/i;

/**
 * The carried points' From entries that `outcomes` would misread (round 62, the round-60-records-paperwork report
 * point 3: "docs/friction/2026-12-07-round-58-records-views.md point 2 (round 58's findings above)" came out as the
 * carried part of a point done in part): an entry naming a report under docs/friction/ (moved to docs/friction-done/
 * by the round's end: name the file alone), and a parenthesis after a point number that reads as history rather
 * than a part ("findings above", "round N's"; "carried whole: …" and "the rest: …" are fine). Each line names the old
 * point, the entry and what to write.
 */
export function fromFlags(text: string, wanted: readonly number[]): string[] {
  const out: string[] = [];
  for (const p of points(text).filter((x) => wanted.includes(x.n))) {
    const from = p.body.findIndex((l) => /^- \*\*From:\*\* /.test(l));
    if (from < 0) continue;
    let line = (p.body[from] as string).replace(/^- \*\*From:\*\* /, "");
    for (let i = from + 1; i < p.body.length && /^ {2}\S/.test(p.body[i] as string); i++) line += ` ${(p.body[i] as string).trim()}`;
    for (const part of line.split(";").map((x) => x.trim()).filter(Boolean)) {
      if (/(?:^|[\s(])docs\/friction\/[\w.-]+\.md/.test(part)) out.push(`point ${p.n}: "${part}" names a report under docs/friction/, which moves to docs/friction-done/ this round: write its file name alone (outcomes matches the name)`);
      const at = /\bpoints?\s+\d/.exec(part);
      for (const m of at ? numberedParts(part.slice(at.index)) : []) {
        if (m.part === undefined) continue;
        const words = m.part.trim();
        if (!WHOLE.test(words) && HISTORY.test(words)) out.push(`point ${p.n}: "(${words})" after point ${m.n} reads as history, yet outcomes takes a parenthesis as the part carried ("done but ${words} …"): drop it, or write the part ("(its count)") or "(carried whole: …)"`);
      }
    }
  }
  return out;
}

/** `--from-add n=text` and `--close-part words=sentence` values as pairs (split at the first "="). */
export function pairsOf(values: readonly string[], flag: string): [string, string][] {
  return values.map((v) => {
    const at = v.indexOf("=");
    if (at <= 0 || at === v.length - 1) throw new Error(`${flag} takes <key>=<text> (got ${v})`);
    return [v.slice(0, at).trim(), v.slice(at + 1).trim()];
  });
}

/** The numbered points of a report with no `- **Files:**` line (nor a backlog's `- **Needs:**`): their numbers. */
export function missingFiles(text: string): number[] {
  return points(text).filter((p) => !p.body.some((l) => /^- \*\*(Files|Needs):\*\* \S/.test(l))).map((p) => p.n);
}

/** More numbered points than this (the open reports' and the backlog's) are two rounds (docs/friction/README.md step 2). */
export const SPLIT_POINTS = 15;

/** A point's `**Files:**` (a backlog's `**Needs:**`) text, its wrapped lines joined; "" without one. */
export function filesOf(p: Point): string {
  const at = p.body.findIndex((l) => /^- \*\*(Files|Needs):\*\*/.test(l));
  if (at < 0) return "";
  const out = [(p.body[at] as string).replace(/^- \*\*(Files|Needs):\*\*\s*/, "")];
  for (const l of p.body.slice(at + 1)) {
    if (!/^\s+\S/.test(l)) break;
    out.push(l.trim());
  }
  return out.join(" ");
}

/** A point's own `- **Weight:** n` line (its author's estimate, a positive whole number), or null without one. */
export function statedWeight(p: Point): number | null {
  for (const l of p.body) {
    const m = /^- \*\*Weight:\*\*\s*(\d+)\b/.exec(l);
    if (m) return Math.max(1, Number(m[1]));
  }
  return null;
}

/**
 * A point's weight in a round's size (round 50, the round-48-views-and-records report point 5): 2 when its Files (or
 * Needs) line names the engine's state or records (packages/engine/src/timeline/, model.ts, state.ts, a TimelineState
 * field, STATE_KEY: the fixed cost of identity, smoke, team-ab and a test per reader), else 1. A `- **Weight:** n` line
 * (round 58, the round-56-cli-paperwork report point 2: a new search measured on examples weighed 1, like a help line)
 * is its author's estimate and wins over both.
 */
export function pointWeight(p: Point): number {
  return statedWeight(p) ?? (/packages\/engine\/src\/(?:timeline\/|model\.ts|state\.ts)|TimelineState|STATE_KEY/.test(filesOf(p)) ? 2 : 1);
}

/**
 * What closed a point: the paragraph under it that starts "Closed by" (docs/friction/README.md step 4), or null. One that
 * leaves something open ("but for", "in part", "still open") closes nothing: the point is counted until it is done, or
 * until the line says "the rest is declined". In bold as well, as the points' other lines begin.
 */
export function closedBy(p: Point): string | null {
  const at = p.body.findIndex((l) => /^(?:- )?(?:\*\*)?Closed by /.test(l) || /^(?:- )?\*\*Closed by\*\* /.test(l));
  if (at < 0) return null;
  const rest = p.body.slice(at);
  const end = rest.findIndex((l, i) => i > 0 && (l.trim() === "" || l.startsWith("- ")));
  const text = rest.slice(0, end < 0 ? undefined : end).map((l) => l.trim()).join(" ").replace(/^- /, "").replace(/^\*\*(.*?)\*\*/, "$1");
  return /\b(?:but for|in part|still open)\b/.test(text) && !/\bthe rest is declined\b/i.test(text) ? null : text;
}

/** The mark a weighed point carries in size's lists: "" for 1, " (×n)" otherwise. */
const weightMark = (p: Point) => (pointWeight(p) === 1 ? "" : ` (×${pointWeight(p)})`);

/** `size`: each file's count of open points (the closed ones named apart), the total, and one round or two (more than SPLIT_POINTS); `files`: each point's Files line. */
export function sizeReport(reports: readonly { readonly name: string; readonly text: string }[], files = false, flagsOf?: (filesLine: string) => readonly string[]): string {
  const lines: string[] = [];
  let count = 0;
  let total = 0;
  for (const r of reports) {
    const all = points(r.text);
    const ps = all.filter((p) => closedBy(p) === null);
    const closed = all.filter((p) => !ps.includes(p)).map((p) => p.n);
    const heavy = ps.filter((p) => statedWeight(p) === null && pointWeight(p) === 2).length;
    const stated = ps.filter((p) => statedWeight(p) !== null).length;
    count += ps.length;
    total += ps.reduce((s, p) => s + pointWeight(p), 0);
    const notes = [...(closed.length ? [`closed, not counted: ${closed.join(", ")}`] : []), ...(heavy ? [`${heavy} touching the engine's state or records: ×2`] : []), ...(stated ? [`${stated} with a Weight line`] : [])];
    lines.push(`${String(ps.length).padStart(3)} point${ps.length === 1 ? " " : "s"}  ${r.name}${notes.length ? ` (${notes.join("; ")})` : ""}`);
    if (files)
      for (const p of ps) {
        lines.push(`      ${p.n}. ${p.title}${weightMark(p) ? ` ${weightMark(p)}` : ""}\n         Files: ${filesOf(p) || "(none)"}`);
        // Round 62 (the round-60-lock-team-ab-rules report point 2): a path that isn't there, a package alone, a name declared elsewhere.
        for (const f of filesOf(p) && flagsOf ? flagsOf(filesOf(p)) : []) lines.push(`         ! ${f}`);
      }
  }
  const weighted = total !== count ? ` (${total} weighted: an engine state or record point counts twice, a **Weight:** line its own)` : "";
  lines.push(`${String(count).padStart(3)} points in all${weighted}: ${total > SPLIT_POINTS ? `more than ${SPLIT_POINTS}, two rounds: split them by the Files lines (node scripts/lead-files.ts --split; --files lists them), one agent each, each point committed before the next, the paperwork a fresh agent's after the merges` : `at most ${SPLIT_POINTS}, one round`} (docs/friction/README.md step 2)`);
  return lines.join("\n");
}

/** The most weighted points one agent of a split round takes (the paperwork is a fresh agent's after the merges: round 64). */
export const AGENT_POINTS = 12;

/**
 * `size --split <agent>=<ref>,…` (round 54, the round-52-views-records report point 4: twelve points with three engine
 * records, about 15 weighted, ran an agent's context out after the third): each agent's weighted total from its points
 * (`<report words>.<n>`: a part of the report's file name, unique, and the point's number), refused (ok false) where
 * one exceeds AGENT_POINTS, a ref names no point or a closed one, or a point goes to two
 * agents; the open points no agent took are listed.
 */
export function splitReport(reports: readonly { readonly name: string; readonly text: string }[], split: readonly (readonly [string, readonly string[]])[]): { readonly ok: boolean; readonly text: string } {
  const all = reports.flatMap((r) => points(r.text).map((p) => ({ report: r.name, p, key: `${r.name}#${p.n}` })));
  const lines: string[] = [];
  const problems: string[] = [];
  const owner = new Map<string, string>();
  for (const [agent, refs] of split) {
    let total = 0;
    const taken: string[] = [];
    // A ref joined by "+" is one theme several reports name (round 54: three reports' EISDIR crash): its heaviest weight.
    for (const theme of refs) {
      const hits: (typeof all)[number][] = [];
      for (const ref of theme.split("+")) {
        const m = /^(.+)\.(\d+)$/.exec(ref);
        const files = m ? [...new Set(all.filter((x) => x.report.includes(m[1] as string)).map((x) => x.report))] : [];
        const hit = m && files.length === 1 ? all.find((x) => x.report === files[0] && x.p.n === Number(m[2])) : undefined;
        if (!hit) {
          problems.push(`${agent}: ${ref} names no one point (<report words>.<n>: ${!m ? "no .<n>" : files.length ? `${files.length} reports match ${m[1]}` : `no report matches ${m[1]}`})`);
          continue;
        }
        const closed = closedBy(hit.p);
        if (closed !== null) problems.push(`${agent}: ${hit.report} point ${hit.p.n} is closed: "${closed}"`);
        if (owner.has(hit.key)) problems.push(`${hit.report} point ${hit.p.n} goes to ${owner.get(hit.key)} and ${agent}`);
        owner.set(hit.key, agent);
        hits.push(hit);
      }
      if (!hits.length) continue;
      const w = Math.max(...hits.map((h) => pointWeight(h.p)));
      total += w;
      taken.push(`${hits.map((h) => `${h.report.replace(/^\d{4}-\d\d-\d\d-/, "").replace(/\.md$/, "")} ${h.p.n}`).join(" + ")}${w === 1 ? "" : ` (×${w})`}`);
    }
    lines.push(`${agent}: ${total} weighted point(s) (at most ${AGENT_POINTS}): ${taken.join(", ") || "none"}`);
    if (total > AGENT_POINTS) problems.push(`${agent} takes ${total} weighted points, more than ${AGENT_POINTS}: move points to another agent or to the next round's backlog`);
  }
  const left = all.filter((x) => !owner.has(x.key) && closedBy(x.p) === null);
  if (left.length) lines.push(`no agent takes ${left.length} point(s) (carried: the backlog): ${left.map((x) => `${x.report.replace(/\.md$/, "")} ${x.p.n}${weightMark(x.p)}`).join(", ")}`);
  if (problems.length) lines.push("", "refused:", ...problems.map((p) => `  ${p}`));
  return { ok: !problems.length, text: lines.join("\n") };
}

/** `--agents <branch>=<letter>,…` as a map (round 60). */
export function agentMap(spec: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const pair of (spec ?? "").split(",").filter(Boolean)) {
    const at = pair.lastIndexOf("=");
    if (at <= 0 || at === pair.length - 1) throw new Error(`--agents takes <branch>=<letter>,… (got ${pair})`);
    out.set(pair.slice(0, at), pair.slice(at + 1));
  }
  return out;
}

function main(argv: readonly string[]): number {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { apply: { type: "string" }, title: { type: "string" }, to: { type: "string" }, files: { type: "boolean" }, agents: { type: "string" }, split: { type: "string", multiple: true }, paperwork: { type: "string" }, commits: { type: "string" }, round: { type: "string" }, start: { type: "string" }, label: { type: "string" }, backlog: { type: "string" }, lists: { type: "boolean" }, park: { type: "string" }, drop: { type: "string", multiple: true }, unpark: { type: "string", multiple: true }, "from-add": { type: "string", multiple: true }, "close-part": { type: "string", multiple: true }, "merge-tests": { type: "string" } },
  });
  const [cmd, ...rest] = positionals;
  if (cmd === "outcomes" && values.apply !== undefined) {
    if (rest.length) throw new Error("outcomes --apply <edited file> takes no reports: the file names them");
    const { writes, tally } = appliedOutcomes(readFileSync(values.apply, "utf8"), (f) => readFileSync(f, "utf8"), (f) => relative(ROOT, resolve(f)).split("\\").join("/"));
    for (const w of writes) {
      writeFileSync(w.path, w.text);
      process.stdout.write(`appended its outcome: ${w.path}\n`);
    }
    process.stdout.write(`outcomes --apply: ${writes.length} report(s); ${tally}\n`);
    return 0;
  }
  if (cmd === "outcomes" && rest.length) {
    const round = Number(values.round ?? NaN);
    const backlog = values.backlog !== undefined ? readFileSync(values.backlog, "utf8") : undefined;
    const log = values.commits !== undefined ? commitLog(values.commits, agentMap(values.agents)) : undefined;
    if (log === undefined && values.agents !== undefined) throw new Error("--agents goes with --commits");
    // Round 68 (the round-66-paperwork report point 1): the new backlog's hand-written points' From lines too, not only
    // those `carry` carried.
    const flags = backlog !== undefined ? fromFlags(backlog, points(backlog).map((p) => p.n)) : [];
    if (flags.length) process.stderr.write(`From lines of ${values.backlog} outcomes may misread (fix them, then run outcomes again):\n${flags.map((f) => `  ${f}\n`).join("")}\n`);
    const drafts: { text: string; skeleton: string }[] = [];
    for (const f of rest) {
      const carried = backlog !== undefined ? { name: basename(values.backlog as string), carried: carriedFrom(backlog, f) } : undefined;
      const text = readFileSync(f, "utf8");
      const skeleton = outcomeSkeleton(text, Number.isFinite(round) ? round : 0, carried, log ? commitRowsNaming(f, log) : undefined);
      drafts.push({ text, skeleton });
      process.stdout.write(`${f}:\n\n${skeleton}\n\n`);
    }
    // Round 68 (the round-66-paperwork report point 4): the tally the summary's "Reports read" counts.
    process.stderr.write(`outcomes: ${outcomeTally(drafts)}\n`);
    return 0;
  }
  if (cmd === "summary" && rest.length) {
    if (values.commits === undefined) throw new Error("summary takes --commits <base>..HEAD");
    const agents = agentMap(values.agents);
    const log = commitLog(values.commits, agents);
    const backlog = values.backlog !== undefined ? { name: values.backlog, text: readFileSync(values.backlog, "utf8") } : undefined;
    if (values["merge-tests"] === undefined) process.stderr.write("friction summary: no --merge-tests \"<n of n files, or not run>\" (the lead's npm run merge -- --tests result, from the brief): the draft leaves its line out\n");
    // Round 70 (the round-68-paperwork report point 3): the Task placeholder `carry --title` printed gets the draft.
    if (backlog) {
      const filled = withTaskDraft(backlog.text, backlogTaskDraft(rest.map((f) => ({ name: f, text: readFileSync(f, "utf8") })), log));
      if (filled !== null) {
        writeFileSync(backlog.name, filled);
        process.stderr.write(`friction summary: ${backlog.name}'s Task placeholder replaced by the draft (to shorten)\n`);
      }
    }
    process.stdout.write(`${summaryDraft(rest.map((f) => ({ name: f, text: readFileSync(f, "utf8") })), log, { agents, runs: { steps: readStepRuns(stepRunsFile()), snapshots: keptRuns() }, ...(backlog ? { backlog } : {}), ...(values["merge-tests"] !== undefined ? { mergeTests: values["merge-tests"] } : {}) })}\n`);
    return 0;
  }
  if (cmd === "move-links" && rest.length) {
    const to = (values.to ?? "docs/friction-done").replace(/\/+$/, "");
    const moves = new Map(rest.map((f) => {
      const path = relative(ROOT, resolve(f)).split("\\").join("/");
      return [path, `${to}/${basename(path)}`] as const;
    }));
    const files = markdownFiles(ROOT).map((path) => ({ path, text: readFileSync(join(ROOT, path), "utf8") }));
    const broken = movedLinks(files, moves);
    for (const b of broken) process.stdout.write(`${b.file}:${b.line}: ${b.target} → ${b.after}\n`);
    process.stdout.write(broken.length ? `${broken.length} link(s) the move breaks: fix them in the move's commit (docs/roadmap.md's friction line links the new backlog instead; docs/friction/README.md step 5)\n` : `no link breaks by moving ${moves.size} file(s) to ${to}/\n`);
    return 0;
  }
  if (cmd === "carry" && rest.length === 2) {
    const [file, list] = rest as [string, string];
    // "none": only the lists (every point closed or parked).
    const wanted = list === "none" ? [] : list.split(",").map(Number);
    if (wanted.some((n) => !Number.isInteger(n))) throw new Error("carry takes point numbers: 3,5,12");
    const text = readFileSync(file, "utf8");
    const fromAdd = new Map<number, string[]>();
    for (const [k, t] of pairsOf(values["from-add"] ?? [], "--from-add")) {
      if (!Number.isInteger(Number(k))) throw new Error(`--from-add takes <point number>=<text> (got ${k})`);
      fromAdd.set(Number(k), [...(fromAdd.get(Number(k)) ?? []), t]);
    }
    // Round 70 (the round-68-paperwork report point 3): the new backlog's title and Task placeholder (backlogHead).
    if (values.title !== undefined) process.stdout.write(backlogHead(values.title));
    process.stdout.write(carry(text, wanted, Number(values.start ?? 1), values.label ?? basename(file), fromAdd));
    const flags = fromFlags(text, wanted);
    if (flags.length) process.stderr.write(`\nFrom lines to fix before outcomes reads them (round 62: a parenthesis is the part carried):\n${flags.map((f) => `  ${f}\n`).join("")}`);
    if (values.lists) {
      const park = values.park !== undefined ? values.park.split(",").map(Number) : [];
      if (park.some((n) => !Number.isInteger(n))) throw new Error("--park takes point numbers: 1,4");
      const unpark = values.unpark ?? [];
      const back = unparked(text, unpark);
      process.stdout.write(`\n${carryLists(text, `docs/friction-done/${basename(file)}`, park, values.drop ?? [], unpark, pairsOf(values["close-part"] ?? [], "--close-part"))}`);
      for (const u of back) process.stderr.write(`\nUnparked (for the new backlog's point or accuracy entry):\n${unparkedText(u, (f) => readFileSync(resolve(ROOT, f), "utf8"))}`);
    } else if (values.park !== undefined || values.drop || values.unpark || values["close-part"]) throw new Error("--park, --drop, --unpark and --close-part go with --lists");
    return 0;
  }
  if (cmd === "check" && rest.length) {
    let bad = 0;
    for (const f of rest) {
      const missing = missingFiles(readFileSync(f, "utf8"));
      if (missing.length) bad++;
      process.stdout.write(`${f}: ${missing.length ? `point(s) ${missing.join(", ")} without a **Files:** line (the files its suggestion touches: docs/friction/README.md)` : "every point names its files"}\n`);
    }
    return bad ? 1 : 0;
  }
  if (values.paperwork !== undefined) throw new Error("--paperwork is gone (round 64, the round-62-guards-paperwork report point 1): the paperwork is a fresh agent's after the round's merges, and every agent of a split takes up to AGENT_POINTS (docs/friction/README.md steps 2 and 5)");
  if (cmd === "size") {
    const dir = resolve(ROOT, "docs/friction");
    const files = rest.length ? rest : readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort().map((f) => join(dir, f));
    const reports = files.map((f) => ({ name: basename(f), text: readFileSync(f, "utf8") }));
    process.stdout.write(`${sizeReport(reports, values.files === true, checkFilesLine)}\n`);
    if (values.split?.length) {
      const split = values.split.map((s): [string, string[]] => {
        const at = s.indexOf("=");
        if (at <= 0) throw new Error(`--split takes <agent>=<report words>.<n>,… (got ${s})`);
        return [s.slice(0, at), s.slice(at + 1).split(",").filter(Boolean)];
      });
      const r = splitReport(reports, split);
      process.stdout.write(`\n${r.text}\n`);
      return r.ok ? 0 : 1;
    }
    return 0;
  }
  process.stderr.write("usage: node scripts/friction.ts outcomes <report.md…> [--round n] [--backlog <new backlog.md>] [--commits <range> [--agents <branch>=<letter>,…]] | outcomes --apply <edited printout> | summary <report.md…> --commits <range> [--agents …] [--backlog <new backlog.md>] [--merge-tests <text>] | move-links <report.md…> [--to <dir>] | carry <backlog.md> <n,…> [--title text] [--start k] [--label text] [--from-add n=text]… [--lists [--park n,…] [--drop text]… [--unpark text]… [--close-part words=sentence]…] | check <report.md…> | size [<report.md…>] [--files] [--split <agent>=<report words>.<n>,…]…\n");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printSubcommandHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`friction: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
