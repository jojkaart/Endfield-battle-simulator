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
//   node scripts/friction.ts carry <backlog.md> <n,…> [--start <k>] [--label "<this backlog's name>"]
//                                  [--from-add <n>="<file> point k (…)"]…
//                                  [--lists [--park <n,…>] [--drop <words>]… [--close-part "<words>"="<sentence>"]…]
//     the backlog's points n,… renumbered from k (default 1), each `**From:**` line extended with where it was
//     carried from ("<label> point n"; default the backlog's file name), printed for the next backlog. With --lists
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
//     (round 27, round 26's own report point 2: both were a scratch assembly script).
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
//     wins over both (round 58, the round-56-cli-paperwork report point 2: a search-sized point weighed 1).
//   node scripts/friction.ts size [<report.md…>] --split <agent>=<report words>.<n>,… [--split …] [--paperwork <agent>]
//     a split's weighted total per agent (round 54, the round-52-views-records report point 4: about 15 weighted
//     points ran an agent's context out after its third engine record), each point named by a unique part of its
//     report's file name and its number (`round-53-stage.1`, `backlog-after-round-52.4`; joined by "+", one theme
//     several reports name, weighed once: `round-53-stage.2+round-53-laevatain.2`); exit 1 where an agent takes
//     more than AGENT_POINTS (12) weighted points, the paperwork agent more than PAPERWORK_POINTS (10), a point goes
//     to two agents or a name matches none; the points no agent takes are listed (the backlog's).
//
// All print to stdout and write nothing.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { printHelp } from "./usage.ts";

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
      for (const x of (m[1] as string).matchAll(/(\d+)(?:\s*\(([^)]*)\))?|\([^)]*\)/g)) {
        if (x[1] === undefined) continue;
        const n = Number(x[1]);
        const words = x[2]?.trim();
        out.set(n, [...(out.get(n) ?? []), words !== undefined ? { k: p.n, part: words, ...(WHOLE.test(words) ? { whole: true as const } : {}) } : { k: p.n }]);
      }
    }
  }
  return out;
}

export function outcomeSkeleton(text: string, round: number, backlog?: { readonly name: string; readonly carried: ReadonlyMap<number, readonly Carried[]> }, commits?: ReadonlyMap<number, readonly string[]>): string {
  const ps = points(text);
  const lines = ps.map((p) => {
    const cs = backlog?.carried.get(p.n) ?? [];
    const whole = cs.filter((c) => c.part === undefined).map((c) => c.k);
    const done = commits?.get(p.n) ?? [];
    const butParts = cs.filter((c) => c.part !== undefined && !c.whole).map((c) => `${c.part} (carried: ${backlog?.name} point ${c.k})`);
    // Round 34 (round 33's own report point 2): a point done by commits with a part carried reads as one sentence,
    // "done (<hashes>) but <part> (carried: …): ", not "done (…): ; done but …".
    const parts = [
      ...(done.length ? [`done (${done.join(", ")})${butParts.length ? ` but ${butParts.join(" and ")}` : ""}: `] : []),
      ...(whole.length ? [`carried (${backlog?.name} point${whole.length > 1 ? "s" : ""} ${whole.join(", ")})`] : []),
      ...cs.flatMap((c) => (c.part !== undefined && c.whole ? [`carried (${backlog?.name} point ${c.k}; ${c.part})`] : [])),
      ...(done.length ? [] : butParts.map((b) => `done but ${b}`)),
    ];
    return `- ${p.n} (${p.title.replace(/\.$/, "")}): ${parts.join("; ")}`;
  });
  return [`## Outcome (round ${round})`, "", ...(lines.length ? lines : ["- (no numbered points)"])].join("\n");
}

/**
 * How commit messages name a report (round 30, round 29's own report point 3: every "done (<commit>)" of an outcome
 * was a hash looked up by hand): by its file name, or by its slug, the file name without the date and `.md`, hyphens
 * or spaces between its words ("the round-31-arcane report point 2", "round 31 arcane point 2"); a round's own report
 * (`…-round-N-friction.md`) also as "round N's own report"; a backlog (`…-backlog-after-round-N.md`) also as "backlog
 * after round N". Then "point(s)" and its numbers ("points 1 and 3", "points 2, 4").
 */
export function reportMention(report: string): RegExp {
  const file = basename(report);
  const slug = file.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.md$/, "");
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = [esc(file), slug.split("-").map(esc).join("[- ]")];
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

/** Per point number, the commits (short hashes, in order) whose messages name the report's point (reportMention), quotes aside (unquoted). */
export function commitsNaming(report: string, log: readonly { readonly hash: string; readonly message: string }[]): Map<number, string[]> {
  const out = new Map<number, string[]>();
  const re = reportMention(report);
  for (const c of log) {
    for (const m of unquoted(c.message).matchAll(re)) {
      for (const n of (m[1] as string).match(/\d+/g) ?? []) {
        const list = out.get(Number(n)) ?? [];
        if (!list.includes(c.hash)) out.set(Number(n), [...list, c.hash]);
      }
    }
  }
  return out;
}

/** The commits of a range (`git log <range>`), oldest first: short hash and message. */
function commitLog(range: string): { hash: string; message: string }[] {
  const r = spawnSync("git", ["log", "--reverse", "--format=%h%x00%B%x01", range], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`git log ${range}: ${r.stderr.trim()}`);
  return r.stdout.split("\x01").flatMap((x) => {
    const [hash, message] = x.replace(/^\n/, "").split("\0");
    return hash && message !== undefined ? [{ hash, message }] : [];
  });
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

/** The mark a weighed point carries in size's lists: "" for 1, " (×n)" otherwise. */
const weightMark = (p: Point) => (pointWeight(p) === 1 ? "" : ` (×${pointWeight(p)})`);

/** `size`: each file's point count, the total, and one round or two (more than SPLIT_POINTS); `files`: each point's Files line. */
export function sizeReport(reports: readonly { readonly name: string; readonly text: string }[], files = false): string {
  const lines: string[] = [];
  let count = 0;
  let total = 0;
  for (const r of reports) {
    const ps = points(r.text);
    const heavy = ps.filter((p) => statedWeight(p) === null && pointWeight(p) === 2).length;
    const stated = ps.filter((p) => statedWeight(p) !== null).length;
    count += ps.length;
    total += ps.reduce((s, p) => s + pointWeight(p), 0);
    const notes = [...(heavy ? [`${heavy} touching the engine's state or records: ×2`] : []), ...(stated ? [`${stated} with a Weight line`] : [])];
    lines.push(`${String(ps.length).padStart(3)} point${ps.length === 1 ? " " : "s"}  ${r.name}${notes.length ? ` (${notes.join("; ")})` : ""}`);
    if (files) for (const p of ps) lines.push(`      ${p.n}. ${p.title}${weightMark(p) ? ` ${weightMark(p)}` : ""}\n         Files: ${filesOf(p) || "(none)"}`);
  }
  const weighted = total !== count ? ` (${total} weighted: an engine state or record point counts twice, a **Weight:** line its own)` : "";
  lines.push(`${String(count).padStart(3)} points in all${weighted}: ${total > SPLIT_POINTS ? `more than ${SPLIT_POINTS}, two rounds: split them by the Files lines (node scripts/lead-files.ts --split; --files lists them), one agent each, one writing the backlog and taking about two points fewer (the paperwork), each point committed before the next` : `at most ${SPLIT_POINTS}, one round`} (docs/friction/README.md step 2)`);
  return lines.join("\n");
}

/** The most weighted points one agent of a split round takes, and the paperwork agent's (about two points fewer). */
export const AGENT_POINTS = 12;
export const PAPERWORK_POINTS = 10;

/**
 * `size --split <agent>=<ref>,…` (round 54, the round-52-views-records report point 4: twelve points with three engine
 * records, about 15 weighted, ran an agent's context out after the third): each agent's weighted total from its points
 * (`<report words>.<n>`: a part of the report's file name, unique, and the point's number), refused (ok false) where
 * one exceeds AGENT_POINTS (the `paperwork` agent's PAPERWORK_POINTS), a ref names no point, or a point goes to two
 * agents; the points no agent took are listed.
 */
export function splitReport(reports: readonly { readonly name: string; readonly text: string }[], split: readonly (readonly [string, readonly string[]])[], paperwork?: string): { readonly ok: boolean; readonly text: string } {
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
        if (owner.has(hit.key)) problems.push(`${hit.report} point ${hit.p.n} goes to ${owner.get(hit.key)} and ${agent}`);
        owner.set(hit.key, agent);
        hits.push(hit);
      }
      if (!hits.length) continue;
      const w = Math.max(...hits.map((h) => pointWeight(h.p)));
      total += w;
      taken.push(`${hits.map((h) => `${h.report.replace(/^\d{4}-\d\d-\d\d-/, "").replace(/\.md$/, "")} ${h.p.n}`).join(" + ")}${w === 1 ? "" : ` (×${w})`}`);
    }
    const ceiling = agent === paperwork ? PAPERWORK_POINTS : AGENT_POINTS;
    lines.push(`${agent}: ${total} weighted point(s)${agent === paperwork ? " and the paperwork" : ""} (at most ${ceiling}): ${taken.join(", ") || "none"}`);
    if (total > ceiling) problems.push(`${agent} takes ${total} weighted points, more than ${ceiling}${agent === paperwork ? " (the paperwork agent's)" : ""}: move points to the other agent or to the next round's backlog`);
  }
  const left = all.filter((x) => !owner.has(x.key));
  if (left.length) lines.push(`no agent takes ${left.length} point(s) (carried: the backlog): ${left.map((x) => `${x.report.replace(/\.md$/, "")} ${x.p.n}${weightMark(x.p)}`).join(", ")}`);
  if (problems.length) lines.push("", "refused:", ...problems.map((p) => `  ${p}`));
  return { ok: !problems.length, text: lines.join("\n") };
}

function main(argv: readonly string[]): number {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { files: { type: "boolean" }, split: { type: "string", multiple: true }, paperwork: { type: "string" }, commits: { type: "string" }, round: { type: "string" }, start: { type: "string" }, label: { type: "string" }, backlog: { type: "string" }, lists: { type: "boolean" }, park: { type: "string" }, drop: { type: "string", multiple: true }, unpark: { type: "string", multiple: true }, "from-add": { type: "string", multiple: true }, "close-part": { type: "string", multiple: true } },
  });
  const [cmd, ...rest] = positionals;
  if (cmd === "outcomes" && rest.length) {
    const round = Number(values.round ?? NaN);
    const backlog = values.backlog !== undefined ? readFileSync(values.backlog, "utf8") : undefined;
    const log = values.commits !== undefined ? commitLog(values.commits) : undefined;
    for (const f of rest) {
      const carried = backlog !== undefined ? { name: basename(values.backlog as string), carried: carriedFrom(backlog, f) } : undefined;
      process.stdout.write(`${f}:\n\n${outcomeSkeleton(readFileSync(f, "utf8"), Number.isFinite(round) ? round : 0, carried, log ? commitsNaming(f, log) : undefined)}\n\n`);
    }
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
    process.stdout.write(carry(text, wanted, Number(values.start ?? 1), values.label ?? basename(file), fromAdd));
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
  if (cmd === "size") {
    const dir = resolve(ROOT, "docs/friction");
    const files = rest.length ? rest : readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort().map((f) => join(dir, f));
    const reports = files.map((f) => ({ name: basename(f), text: readFileSync(f, "utf8") }));
    process.stdout.write(`${sizeReport(reports, values.files === true)}\n`);
    if (values.split?.length) {
      const split = values.split.map((s): [string, string[]] => {
        const at = s.indexOf("=");
        if (at <= 0) throw new Error(`--split takes <agent>=<report words>.<n>,… (got ${s})`);
        return [s.slice(0, at), s.slice(at + 1).split(",").filter(Boolean)];
      });
      const r = splitReport(reports, split, values.paperwork);
      process.stdout.write(`\n${r.text}\n`);
      return r.ok ? 0 : 1;
    }
    if (values.paperwork !== undefined) throw new Error("--paperwork goes with --split");
    return 0;
  }
  process.stderr.write("usage: node scripts/friction.ts outcomes <report.md…> [--round n] [--backlog <new backlog.md>] [--commits <range>] | carry <backlog.md> <n,…> [--start k] [--label text] [--from-add n=text]… [--lists [--park n,…] [--drop text]… [--unpark text]… [--close-part words=sentence]…] | check <report.md…> | size [<report.md…>] [--files] [--split <agent>=<report words>.<n>,…]… [--paperwork <agent>]\n");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`friction: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
