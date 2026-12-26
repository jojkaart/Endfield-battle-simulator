// The same efsim command at another commit's code and at this tree's, and what differs between the two outputs
// (friction round 7: "which bound moved this log" took two at-commit runs and a hand diff per question, four measure
// rounds in one task; round 5's parked point 8, "no harness for same CLI output"). The other commit runs in its own
// worktree under scratch/at/ (scripts/at-commit.ts: its own packages linked), this tree from here.
//
// Usage:
//   node scripts/cli-ab.ts <ref> [--key <regex>] [--all] [--raw] [--allow-fail] [--ignore-times] [--ignore <regex>]… -- <efsim args…>
//     --allow-fail: a side that exits non-zero compares as its output and a last line `[exit <n>] <its error>` (the
//     stderr's `efsim:` line, else its last), so a refusal's wording is compared as output (round 40, the
//     round-36-agent-a report point 1: a view moved without its required arguments failed on both sides and nothing
//     was compared); without it a failed side stops the run. --ignore <regex> (repeatable): each match replaced by
//     `<ignored>` on both sides before comparing; --ignore-times: the run-time forms views print (RUN_TIME_PATTERNS:
//     "1 log(s), 1.5 s", "in 12 s", "(3 s)", "secondsTaken"), never a game time ("82.4 s"); the count of the matches
//     replaced is said.
//   node scripts/cli-ab.ts <ref> --holds <fixture>    zmdlogs holds <fixture> --verbose, keyed by unit, bound and
//                                                     dropped bound: the bounds added and removed, each unit's and
//                                                     each bound's placement before and after, the bounds that pin
//                                                     each unit (holds.ts holdPins) and what each dropped bound
//                                                     conflicted with
//   node scripts/cli-ab.ts <ref> --placement [<fixture id>…] [--operator <name>] [--summary] [--joins]
//                                                     every development log's placement with its rules (`zmdlogs
//                                                     casts <fixture> --choices`, scripts/placement-lines.ts, one
//                                                     process per side): per log the CAST and HIT lines that
//                                                     differ, paired by a HIT's logged hit and a CAST's start and
//                                                     operator, then counts per log, per rule (this tree's ← the
//                                                     ref's) and per operator, by skill kind which way its casts went
//                                                     and by how many frames; --summary only the counts, --operator
//                                                     only its lines (round 17, the Zhuang Fangyi and Liino report
//                                                     point 2: a placement rule's false positives before a measure);
//                                                     then, for hits a kit gives a time after the start of a cast that
//                                                     moved, the view that compares that time with the logs;
//                                                     --joins: each HIT's join too (its rule and window: PlacedJoin
//                                                     rule and by) and each CAST's join rules that refused it
//                                                     (LoggedCast.notJoined), with a count per join change (this
//                                                     tree's ← the ref's): a join-rule refactor's check in one run
//                                                     (round 44, the round-42-structure report point 1: a reorder
//                                                     credited every combo join to the cooling rule, the summary
//                                                     "the same"); after the counts, the test files naming a moved log
//                                                     (testsNamingLogs: its id, or its four-digit id quoted) with the
//                                                     command to run them (round 52, the round-49-held-back report
//                                                     point 3: a placement rule moved a test's pinned buff instance in
//                                                     9a80, whose verdicts stayed, and only premerge found it)
//   node scripts/cli-ab.ts <ref> --hits-zones <fixture> [--assume <id>=<r>]
//                                                     `zmdlogs hits <fixture> --json` on both sides, paired by hit:
//                                                     for each hit whose verdict class or primary reading moved, its
//                                                     class and reading before and after and the modifiers (by kit
//                                                     buff, else source, and zone) that differ, one line each (round
//                                                     20, the Vesperwings report point 3: a removed press's Yinglung's
//                                                     Edge layer was found by comparing zone products by hand)
//   node scripts/cli-ab.ts <ref> --script <scripts/x.ts> [--outs] [--key <regex>] [--all] [--ignore <regex>]… -- <its args…>
//                                                     a script's own output at <ref>'s version of the script and at
//                                                     this tree's (round 50, the round-48-tools report point 1: measure's
//                                                     summary before and after a refactor took a hand copy of the old
//                                                     file): the ref's file is copied under the run's scratch folder
//                                                     (scratch/cli-ab/<hash>-<pid>/old-<name>, removed after), its
//                                                     relative imports and ROOT lines rewritten to this checkout's
//                                                     (scriptCopyText; round 52, the round-50-tools report point 3: a
//                                                     copy in scripts/ was seen by script-help and a measure's snapshot),
//                                                     so it imports this checkout's modules, and both run from here
//                                                     with the same args, one after the other (a script that queues for
//                                                     the lock queues twice). The stdout lines that differ, with the run
//                                                     times (RUN_TIME_PATTERNS), clock times, snapshot hashes, scratch
//                                                     run folders and the copy's name masked (SCRIPT_MASKS); --outs adds
//                                                     `--out scratch/cli-ab/<hash>-<pid>/{ref,here}` to each side's args
//                                                     and compares the two folders' files the same way, a file only on
//                                                     one side named. A measure's second side reads the answers the
//                                                     first kept (the same code): its "from the answer cache" line
//                                                     differs; pass --fresh to both to compare the runs themselves
//   … --patch <diff>                                  the patch applied on <ref>'s code first (git apply, in its own
//                                                     worktree scratch/at/<hash>-patched, made afresh): a view this
//                                                     tree added, run on the old code too (`git diff <base> --
//                                                     packages/logs/src/views.ts packages/logs/src/holds.ts >
//                                                     scratch/view.diff`), so both sides print what it prints
//
// The other side runs in scratch/at/<hash>/, so an output that prints paths (hits --json's `fixture`, census's rerun
// line) names that root: it is read as this checkout's before comparing (round 14's own report point 2: all 2,353 records
// of `hits --json` differed by their path alone); --raw keeps it.
//
// Lines only at <ref> print as "- ", only here as "+ ". With --key, a line's key is its first match of the regex (its
// first capture group when it has one): lines of the same key on both sides that differ print once as "~ " with the
// text at <ref> and here ("was … / now …"). Identical outputs print one line saying so. --all prints the lines the two
// share too ("  "). It exits 0 either way (1 when a side fails), so a script can read the difference.

import { spawnSync } from "node:child_process";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { rawKitFile } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { CASTS_RECORD_ADDED, HOLDS_KEY, outputDiff } from "@efsim/logs";
import { atCommit, outputInTree, removeAtCommit, treeDataLine } from "./at-commit.ts";
import { runCommands } from "./test-inputs.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

// The line diff and the holds view's keys live in packages/logs (outputdiff.ts) since round 30, where `zmdlogs holds
// --against` reads them too; re-exported for this script's callers.
export { HOLDS_KEY, outputDiff };

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The run-time forms views print (--ignore-times): a log count's seconds (`zmdlogs timing`: "1 log(s), 1.5 s"), "in
 * <n> s", a bare parenthesised "(<n> s)" and a JSON `secondsTaken`; a game time ("82.4 s" after a word) is never one.
 */
export const RUN_TIME_PATTERNS: readonly RegExp[] = [/(?<=\blog\(s\), )\d+(?:\.\d+)? s\b/g, /(?<=\bin )\d+(?:\.\d+)? s\b/g, /(?<=\()\d+(?:\.\d+)? s(?=\))/g, /(?<="secondsTaken":)[0-9.e+-]+/g];

/** Each match of the patterns replaced by `<ignored>` (cli-ab --ignore, --ignore-times), and how many were. */
export function withIgnored(output: string, patterns: readonly RegExp[]): { readonly text: string; readonly n: number } {
  let n = 0;
  let text = output;
  for (const p of patterns)
    text = text.replace(new RegExp(p.source, p.flags.includes("g") ? p.flags : `${p.flags}g`), () => {
      n++;
      return "<ignored>";
    });
  return { text, n };
}

/** A side's output for comparing: stdout, and with --allow-fail a failed run's `[exit <n>] <error>` line (its stderr's `efsim:` line, else its last). */
export function sideText(r: { readonly status: number | null; readonly stdout: string; readonly stderr: string }): string {
  const out = r.stdout.replace(/\n$/, "");
  if (r.status === 0) return out;
  const lines = r.stderr.split("\n").map((l) => l.trimEnd()).filter(Boolean);
  const error = lines.find((l) => l.startsWith("efsim:")) ?? lines.at(-1) ?? "";
  return `${out ? `${out}\n` : ""}[exit ${r.status ?? "signal"}] ${error}`;
}

/** An output of the other side with its worktree's root read as this checkout's (a path it prints compares as this side's). */
export function withRoot(output: string, from: string, to: string): string {
  return from === to ? output : output.split(from).join(to);
}

/**
 * The key of a placement line (`zmdlogs casts --choices`): a HIT line by its logged hit (time, operator, event, value:
 * the text before " → "), a CAST line by its start and its operator's name (the words before the skill id).
 */
export const PLACEMENT_KEY = String.raw`^(\s*[0-9.]+\s+(?:HIT\s+.*?(?= → )|CAST\s+.+?(?= \S+ \([a-z]+\))))`;

/** A placement output's logs: the lines of each, by the `zmdlogs-<id>: placement` header line each starts with. */
export function placementLogs(text: string): Map<string, string> {
  const out = new Map<string, string[]>();
  let cur: string[] | undefined;
  for (const l of text.split("\n")) {
    const m = /^(zmdlogs-[0-9a-f]+): placement/.exec(l);
    if (m) out.set(m[1] as string, (cur = [l]));
    else cur?.push(l);
  }
  return new Map([...out].map(([k, ls]) => [k, ls.join("\n").replace(/\n+$/, "")]));
}

/** One record of scripts/placement-lines.ts's JSON output (packages/logs views.ts CastsRecord, its `log`; HEADER: the view's header). */
interface PlacementRecord {
  readonly log: string;
  readonly kind: string;
  readonly t?: number;
  readonly operator?: string;
  readonly name?: string;
  readonly skill?: string;
  readonly castKind?: string | null;
  readonly key?: string;
  readonly rule?: string;
  readonly value?: number;
  readonly cast?: { readonly skill: string; readonly start: number; readonly index: number; readonly frame?: number; readonly sameAs?: boolean };
  /** HIT: its join (PlacedJoin: the rule and the window `by`), where it joined a running cast. */
  readonly joined?: { readonly by: string; readonly rule?: string };
  /** CAST: why its first landing didn't join (NotJoined: the channel rule's failed conditions, the other rules within reach). */
  readonly notJoined?: { readonly failed: readonly string[]; readonly rules?: readonly { readonly rule: string }[] };
  /** HEADER: the records' fields' version (views.ts CASTS_RECORD_FIELDS; absent before round 46). */
  readonly fields?: number;
  readonly text: string;
}

/**
 * A side's records' fields' version: its HEADER's `fields` (round 46), else inferred for a ref before it (2 where a CAST
 * records its notJoined, round 44's field, else 1).
 */
export function recordsVersion(records: readonly PlacementRecord[]): number {
  const own = records.find((r) => r.kind === "HEADER" && r.fields !== undefined)?.fields;
  return own ?? (records.some((r) => r.notJoined) ? 2 : 1);
}

/**
 * Both sides' records with only the fields both versions have (views.ts CASTS_RECORD_ADDED), and a line per field left
 * out ("not compared: … (the ref's records predate it)"), so a field added later compares against an old ref with no
 * special case.
 */
export function commonFields(was: readonly PlacementRecord[], now: readonly PlacementRecord[]): { readonly was: PlacementRecord[]; readonly now: PlacementRecord[]; readonly notes: string[] } {
  const [va, vb] = [recordsVersion(was), recordsVersion(now)];
  const dropped = CASTS_RECORD_ADDED.filter((x) => x.version > Math.min(va, vb));
  if (!dropped.length) return { was: [...was], now: [...now], notes: [] };
  const strip = (rs: readonly PlacementRecord[]) => rs.map((r) => (dropped.some((x) => x.kind === r.kind) ? (Object.fromEntries(Object.entries(r).filter(([k]) => !dropped.some((x) => x.kind === r.kind && x.field === k))) as unknown as PlacementRecord) : r));
  const older = va < vb ? "the ref's" : "this tree's";
  return { was: strip(was), now: strip(now), notes: dropped.map((x) => `not compared: ${x.kind} ${x.field}, ${x.what} (${older} records predate it: fields ${Math.min(va, vb)} < ${x.version})`) };
}

/** A CAST record's join rules that refused its first landing (`channel` when the channel rule's conditions failed), for --joins. */
const refusedBy = (r: PlacementRecord): string[] => (r.notJoined ? [...(r.notJoined.failed.length ? ["channel"] : []), ...(r.notJoined.rules ?? []).map((x) => x.rule).filter((x) => x !== "channel")] : []);

/** The fields of a `zmdlogs hits --json` record --hits-zones reads. */
interface HitZonesRecord {
  readonly t: number;
  readonly operator: string;
  readonly event: string;
  readonly value: number;
  readonly class: string;
  readonly predicted: number | null;
  readonly landing?: { readonly modifiers: readonly { readonly source: string; readonly zone: string; readonly value: number; readonly kitBuff?: string }[] };
}

/**
 * cli-ab --hits-zones: two `zmdlogs hits --json` outputs paired by hit (time, operator, event, value; repeats in
 * order), and for each hit whose class or primary reading moved, a line with both and a line per modifier that differs
 * (keyed by its kit buff, else its source, and its zone: "- was", "+ now", "~ was → now").
 */
export function hitsZonesDiff(was: string, now: string): string[] {
  const parse = (s: string) => s.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as HitZonesRecord);
  const keyed = (rs: readonly HitZonesRecord[]) => {
    const seen = new Map<string, number>();
    return new Map(rs.map((r) => {
      const k = `${r.t}|${r.operator}|${r.event}|${r.value}`;
      const n = seen.get(k) ?? 0;
      seen.set(k, n + 1);
      return [`${k}|${n}`, r] as const;
    }));
  };
  const [a, b] = [keyed(parse(was)), keyed(parse(now))];
  const mods = (r: HitZonesRecord | undefined) => {
    const m = new Map<string, number>();
    for (const x of r?.landing?.modifiers ?? []) {
      const k = `${x.kitBuff ?? x.source} ${x.zone}`;
      m.set(k, (m.get(k) ?? 0) + x.value);
    }
    return m;
  };
  const r4 = (x: number) => Number(x.toFixed(4));
  const out: string[] = [];
  let moved = 0;
  for (const [k, after] of b) {
    const before = a.get(k);
    if (before && before.class === after.class && before.predicted === after.predicted) continue;
    moved++;
    out.push(`${(after.t / 1000).toFixed(2).padStart(7)}  ${after.operator} ${after.event} ${after.value}: ${before ? `${before.class} ${before.predicted ?? "-"}` : "(not at the ref)"} → ${after.class} ${after.predicted ?? "-"}`);
    const [x, y] = [mods(before), mods(after)];
    for (const key of [...new Set([...x.keys(), ...y.keys()])].sort()) {
      const [p, q] = [x.get(key), y.get(key)];
      if (p !== undefined && q !== undefined && r4(p) === r4(q)) continue;
      out.push(p === undefined ? `    + ${key} ${r4(q as number)}` : q === undefined ? `    - ${key} ${r4(p)}` : `    ~ ${key} ${r4(p)} → ${r4(q)}`);
    }
  }
  return [moved ? `${moved} hit(s) whose class or primary reading moved, with the modifiers that differ (by kit buff, else source, and zone):` : "no hit's class or primary reading moved", ...out];
}

const short = (id: string) => id.replace(/^chr_\d+_[a-z]+_/, "");
const timeText = (ms: number) => (ms / 1000).toFixed(2).padStart(7);

/** A placement-lines output's records, or null where it is the view's text (a commit before castsRecords). */
function parseRecords(output: string): PlacementRecord[] | null {
  const lines = output.split("\n").filter((l) => l.trim());
  if (!lines.length || !lines[0]?.startsWith("{")) return null;
  return lines.map((l) => JSON.parse(l) as PlacementRecord);
}

/**
 * Records as the text placementDiff pairs (round 18, round 17's own report point 2): a CAST and a HIT line each built
 * from the record's fields, never from the view's wording, so a new note on a line (a HIT's [joined: …]) or a changed
 * word moves nothing; `display` maps each built line back to the view's own text for printing. `joins` (--joins): a
 * HIT line names its join (`[joined: <rule> by <window>]`) and a CAST line the join rules that refused its first
 * landing (`not joined: <rules>`), so a join that changes rule or window differs.
 */
export function recordsAsLines(records: readonly PlacementRecord[], joins = false): { readonly text: string; readonly display: ReadonlyMap<string, string> } {
  const out: string[] = [];
  const display = new Map<string, string>();
  for (const r of records) {
    if (r.kind === "HEADER") {
      out.push(`${r.log}: placement`);
      continue;
    }
    if (r.t === undefined) continue;
    let line: string | undefined;
    if (r.kind === "CAST") line = `${timeText(r.t)}  CAST   ${r.name} ${short(r.skill ?? "")} (${r.castKind ?? "none"}) key ${short(r.key ?? "")}  [${r.rule ?? "-"}]${joins && r.notJoined ? `  not joined: ${refusedBy(r).join(", ") || "-"}` : ""}`;
    else if (r.kind === "HIT") {
      const c = r.cast;
      line = `${timeText(r.t)}  HIT    ${r.name} ${short(r.skill ?? "")} ${r.value} → ${c ? `${short(c.skill)}@${(c.start / 1000).toFixed(2)} #${c.index}${c.frame !== undefined ? ` frame ${c.frame}` : ""}${c.sameAs ? " (same landing)" : ""}` : "unplaced"}${joins && r.joined ? `  [joined: ${r.joined.rule ?? "-"} by ${r.joined.by}]` : ""}`;
    }
    if (line === undefined) continue;
    out.push(line);
    display.set(line, `${timeText(r.t)}  ${r.text}`);
  }
  return { text: out.join("\n"), display };
}

/**
 * Records as the view prints them (header, then each line with its time): the text pairing's input when the other side
 * is text. A HIT's [joined: …] note (round 18) is left out, as the older side's view has none.
 */
export function recordsAsView(records: readonly PlacementRecord[]): string {
  return records.map((r) => (r.kind === "HEADER" ? r.text : `${timeText(r.t ?? 0)}  ${r.kind === "HIT" ? r.text.replace(/ {2}\[joined: [^\]]*\]$/, "") : r.text}`)).join("\n");
}

/**
 * placementDiff over two placement-lines outputs: by the records' fields where both are records (the built lines,
 * printed as the view's text), else by the text (a side before castsRecords: the records side as the view prints it).
 */
export function placementOutputsDiff(was: string, now: string, opts: PlacementOpts = {}): string[] {
  const [a, b] = [parseRecords(was), parseRecords(now)];
  // A side before castsRecords has no join fields: the text pairing compares no join (a view's late-join note isn't one).
  if (!a || !b) return placementDiff(a ? recordsAsView(a) : was, b ? recordsAsView(b) : now, { ...opts, joins: false });
  // A field one side's records predate (a ref before it: views.ts CASTS_RECORD_ADDED) is compared on neither side.
  const common = commonFields(a, b);
  const [x, y] = [recordsAsLines(common.was, opts.joins), recordsAsLines(common.now, opts.joins)];
  // A diff line's text as the view has it: `~` / `+` / `now:` from this tree's records, `-` / `was:` from the ref's.
  // The fields left out are said only where the comparison would read them (a CAST's refusing rules: --joins).
  const notes = opts.joins ? common.notes : [];
  return [...notes, ...placementDiff(x.text, y.text, { timedHits: timedHitsOf([...a, ...b]), ...opts })].map((l) => {
    const m = /^(~ |\+ |- | {4}was: | {4}now: )(.*)$/.exec(l);
    if (!m) return l;
    const [prefix, rest] = [m[1] as string, m[2] as string];
    const map = prefix === "- " || prefix.trim() === "was:" ? x.display : y.display;
    const shown = map.get(rest) ?? map.get(`   ${rest.trimStart()}`) ?? [...map].find(([k]) => k.trim() === rest.trim())?.[1];
    return shown !== undefined ? `${prefix}${prefix === "~ " ? shown.trim() : shown}` : l;
  });
}

/** A CAST line's start (s), rule ("anchor", "window", …: the bracket logcasts.ts choose writes), operator, skill and kind. */
interface CastFacts {
  readonly t: number;
  readonly rule: string;
  readonly operator: string;
  readonly skill: string;
  readonly kind: string;
}

function castFacts(line: string): CastFacts | null {
  const m = /^\s*([0-9.]+)\s+CAST\s+(.+?) (\S+) \(([a-z]+)\).*?(?:\[(\w+)[:\]]|$)/.exec(line);
  return m ? { t: Number(m[1]), operator: (m[2] as string).trim(), skill: m[3] as string, kind: m[4] as string, rule: m[5] ?? "-" } : null;
}

/** A cast as the two sides have it; null: that side has none. */
interface MovedCast {
  readonly was: CastFacts | null;
  readonly now: CastFacts | null;
}

/** A cast gone at one start and new at another, of one operator and skill, is one that moved: the nearest two first. */
function pairedCasts(casts: readonly MovedCast[]): MovedCast[] {
  const [gone, added] = [casts.filter((c) => !c.now), casts.filter((c) => !c.was)] as [{ was: CastFacts }[], { now: CastFacts }[]];
  const pairs = gone.flatMap((from) => added.filter(({ now }) => now.operator === from.was.operator && now.skill === from.was.skill).map((to) => ({ from, to })));
  const used = new Set<object>();
  const moved = pairs.sort((a, b) => Math.abs(a.to.now.t - a.from.was.t) - Math.abs(b.to.now.t - b.from.was.t)).flatMap(({ from, to }) => {
    if (used.has(from) || used.has(to)) return [];
    used.add(from).add(to);
    return [{ was: from.was, now: to.now }];
  });
  return [...moved, ...casts.filter((c) => !used.has(c))];
}

/** Which way casts went and how far: "113 sooner (median 8 frames), 1 later (median 3 frames), 2 at the same start, 1 gone". */
function directionWords(casts: readonly MovedCast[]): string {
  const by = casts.flatMap(({ was, now }) => (was && now ? [(now.t - was.t) * FPS] : []));
  const words = (of: readonly number[], way: string) => {
    const far = of.map(Math.abs).sort((a, b) => a - b);
    return far.length ? [`${far.length} ${way} (median ${Math.round(far[far.length >> 1] as number)} frames)`] : [];
  };
  const count = (n: number, what: string) => (n ? [`${n} ${what}`] : []);
  return [
    ...words(by.filter((x) => x < 0), "sooner"),
    ...words(by.filter((x) => x > 0), "later"),
    ...count(by.filter((x) => x === 0).length, "at the same start"),
    ...count(casts.filter((c) => !c.was).length, "new"),
    ...count(casts.filter((c) => !c.now).length, "gone"),
  ].join(", ");
}

/** By operator's name and short skill id, the kit triggers that deal hits a time after such a cast's start. */
function timedHitsOf(records: readonly PlacementRecord[]): NonNullable<PlacementOpts["timedHits"]> {
  const operators = new Map(records.flatMap((r) => (r.kind === "CAST" && r.operator && r.name ? [[r.name, r.operator] as const] : [])));
  return (name, skill) => {
    const operator = operators.get(name);
    let triggers: readonly TimedTrigger[];
    try {
      triggers = (operator === undefined ? [] : (rawKitFile(operator).raw["triggers"] ?? [])) as readonly TimedTrigger[];
    } catch {
      // An operator without a kit.
      return [];
    }
    return triggers.filter((x) => x.on.event === "cast" && x.on.skills?.some((id) => short(id) === skill) && x.delay && x.do.some((action) => action.kind === "hits")).map(({ id }) => id);
  };
}

interface TimedTrigger {
  readonly id: string;
  readonly on: { readonly event: string; readonly skills?: readonly string[] };
  readonly delay?: number;
  readonly do: readonly { readonly kind: string }[];
}

/** So many logs a view replays outside the lock. */
const LOGS_AT_ONCE = 10;

/** A HIT line's operator (the words before its event id). */
const hitOperator = (line: string) => /^\s*[0-9.]+\s+HIT\s+(.+?) \S+ \d+ → /.exec(line)?.[1]?.trim() ?? "?";

/** A built HIT line's join (`[joined: <rule> by <window>]`, --joins), or null: it joined no running cast. */
const hitJoin = (line: string | undefined) => (line ? (/ {2}\[joined: ([^\]]*)\]$/.exec(line)?.[1] ?? null) : null);

/**
 * cli-ab --placement's report: per log the placement lines that differ (outputDiff by PLACEMENT_KEY), then the counts
 * per log, per rule of a CAST that differs (this tree's ← the ref's, "new"/"gone" for an unpaired one) and per operator.
 */
export function placementDiff(was: string, now: string, opts: PlacementOpts = {}): string[] {
  const [a, b] = [placementLogs(was), placementLogs(now)];
  const moved: string[] = [];
  const key = new RegExp(PLACEMENT_KEY);
  const perLog: string[] = [];
  const detail: string[] = [];
  const rules = new Map<string, number>();
  // A HIT whose join changed (--joins: the built lines name it): this tree's join ← the ref's.
  const joins = new Map<string, number>();
  const ops = new Map<string, { casts: number; hits: number }>();
  const op = (name: string) => ops.get(name) ?? (ops.set(name, { casts: 0, hits: 0 }).get(name) as { casts: number; hits: number });
  const movedCasts: MovedCast[] = [];
  /** By trigger, the logs where a cast it times its hits from moved. */
  const timed = new Map<string, Set<string>>();
  for (const [id, text] of b) {
    const before = a.get(id);
    if (before === undefined) {
      perLog.push(`  ${id.slice(8, 12)}  only in this tree`);
      moved.push(id);
      continue;
    }
    if (before === text) continue;
    let lines = outputDiff(before, text, { key });
    // Only CAST and HIT lines (a `~` keeps its was / now lines), of the operator if one is named.
    const groups: string[][] = [];
    for (const l of lines) if (/^ {4}(was|now): /.test(l)) groups.at(-1)?.push(l);
    else groups.push([l]);
    // Not a log's header line (its wording names CAST and HIT lines too: round 18's header changed so).
    const kept = groups.filter((g) => !/^[-+~] zmdlogs-[0-9a-f]+: placement/.test(g[0] ?? "") && /\b(CAST|HIT)\b/.test(g.join(" ")) && (!opts.operator || g.join(" ").includes(` ${opts.operator} `)));
    if (!kept.length) continue;
    lines = kept.flat();
    let hits = 0;
    const casts: MovedCast[] = [];
    for (const g of kept) {
      if (/\bCAST\b/.test(g[0] as string)) {
        const was = g.find((l) => /^ {4}was: |^- /.test(l));
        const now = g.find((l) => /^ {4}now: |^\+ /.test(l));
        casts.push({ was: was ? castFacts(was.replace(/^ {4}was: |^- /, "   ")) : null, now: now ? castFacts(now.replace(/^ {4}now: |^\+ /, "   ")) : null });
      } else {
        hits++;
        const l = (g.find((x) => /^ {4}now: |^\+ /.test(x)) ?? g.find((x) => /^ {4}was: |^- /.test(x)) ?? "").replace(/^ {4}(was|now): |^[-+] /, "   ");
        op(hitOperator(l)).hits++;
        const [jw, jn] = opts.joins ? [hitJoin(g.find((x) => /^ {4}was: |^- /.test(x))), hitJoin(g.find((x) => /^ {4}now: |^\+ /.test(x)))] : [null, null];
        if (jw !== jn) joins.set(`${jn ?? "no join"} ← ${jw ?? "no join"}`, (joins.get(`${jn ?? "no join"} ← ${jw ?? "no join"}`) ?? 0) + 1);
      }
    }
    const paired = pairedCasts(casts);
    movedCasts.push(...paired);
    for (const c of paired) {
      if (c.now && c.now.t !== c.was?.t) for (const trigger of opts.timedHits?.(c.now.operator, c.now.skill) ?? []) timed.set(trigger, (timed.get(trigger) ?? new Set()).add(id.slice(8, 12)));
      const k = `${c.now?.rule ?? "gone"} ← ${c.was?.rule ?? "new"}${c.now && c.was && c.now.skill === c.was.skill ? " (same skill)" : ""}`;
      rules.set(k, (rules.get(k) ?? 0) + 1);
      op((c.now ?? c.was)?.operator ?? "?").casts++;
    }
    perLog.push(`  ${id.slice(8, 12)}  ${paired.length} cast(s), ${hits} HIT line(s) differ`);
    moved.push(id);
    detail.push(`${id}:`, ...lines);
  }
  for (const id of a.keys()) if (!b.has(id)) perLog.push(`  ${id.slice(8, 12)}  only at the ref`);
  if (!perLog.length) return [`the placement of every log (${b.size}) is the same`];
  // Round 52 (the round-49-held-back report point 3): a placement change can move a test's pinned instance in a log
  // whose verdicts stay, which neither test-inputs --related nor snapshots:update names; the tests naming the logs do.
  const reading = opts.tests ? opts.tests(moved) : [];
  const testLines = opts.tests ? (reading.length ? [`Tests naming these logs (${reading.length}: a placement change can move what one pins in a log whose verdicts stay, round 49's 9a80; run them before premerge):`, ...runCommands(reading).map((l) => `  ${l}`)] : ["Tests naming these logs: none"]) : [];
  const sorted = (m: Map<string, number>) => [...m].sort((x, y) => y[1] - x[1]);
  const kindsOf = (name: string) => {
    const own = movedCasts.filter((c) => (c.now ?? c.was)?.operator === name);
    const kinds = [...new Set(own.map((c) => (c.now ?? c.was)?.kind))];
    return kinds.map((kind) => own.filter((c) => (c.now ?? c.was)?.kind === kind)).sort((x, y) => y.length - x.length).map((of) => `      ${(of[0]?.now ?? of[0]?.was)?.kind}: ${directionWords(of)}`);
  };
  const timedLogs = [...new Set([...timed.values()].flatMap((logs) => [...logs]))];
  const timedLines = timed.size
    ? [
        `Hits a kit gives a time after the start of a cast that moved (${timedLogs.length} log(s)${timedLogs.length > LOGS_AT_ONCE ? `, ${LOGS_AT_ONCE} of them here` : ""}): a time that fitted the old starts may be wrong by as much. Do the logged hits come when the kit says?`,
        `  npm run -s efsim -- zmdlogs landings ${timedLogs.slice(0, LOGS_AT_ONCE).join(" ")} --firings "${[...timed.keys()].join("|")}"`,
      ]
    : [];
  return [
    `Logs whose placement differs (${perLog.length} of ${b.size}):`,
    ...perLog,
    "By rule (a cast that differs, paired by its start or as one operator's same skill gone at one start and new at another: this tree's rule ← the ref's; new / gone: on one side only; `-`: no rule, the key names one skill):",
    ...sorted(rules).map(([k, n]) => `  ${String(n).padStart(4)}  ${k}`),
    ...(joins.size ? ["By join (a HIT whose join's rule or window differs, --joins: this tree's ← the ref's; `-`: no rule, stage 4's delayed or reach):", ...sorted(joins).map(([k, n]) => `  ${String(n).padStart(4)}  ${k}`)] : []),
    "By operator (casts and HIT lines that differ; by skill kind which way the casts went. A kind the change isn't about follows another cast):",
    ...[...ops].sort((x, y) => y[1].casts + y[1].hits - (x[1].casts + x[1].hits)).flatMap(([name, c]) => [`  ${name.padEnd(16)} ${String(c.casts).padStart(4)} casts ${String(c.hits).padStart(5)} hits`, ...kindsOf(name)]),
    ...timedLines,
    ...testLines,
    ...(opts.summary ? [] : ["", ...detail]),
  ];
}

/** placementDiff's options: --summary, --operator, --joins, the tests naming a moved log (main passes testsNamingLogs), and timedHitsOf's answer for an operator's name and a skill. */
export interface PlacementOpts {
  readonly summary?: boolean;
  readonly operator?: string;
  readonly joins?: boolean;
  readonly tests?: (logs: readonly string[]) => readonly string[];
  readonly timedHits?: (operator: string, skill: string) => readonly string[];
}

/**
 * The test files that name a log (`zmdlogs-<12 hex>` or its id): the whole id, or its first four hex digits as a quoted
 * fixture id (`devFixtures({ ids: ["9a80"] })`, `"9a80…"`), never a bare hex run inside other text.
 */
export function testsNamingLogs(logs: readonly string[], files: readonly { readonly path: string; readonly text: string }[]): string[] {
  const ids = [...new Set(logs.map((l) => /(?:^|zmdlogs-)([0-9a-f]{4,12})(?![0-9a-f])/.exec(l)?.[1]).filter((x): x is string => !!x))];
  if (!ids.length) return [];
  const pats = ids.map((id) => new RegExp(`${id.length === 12 ? id : "(?!)"}|["'\`]${id.slice(0, 4)}[0-9a-f]*["'\`]|zmdlogs-${id.slice(0, 4)}`));
  return files.filter((f) => pats.some((p) => p.test(f.text))).map((f) => f.path).sort();
}

/** This checkout's test files (both suites) with their text, for testsNamingLogs. */
function testFiles(): { readonly path: string; readonly text: string }[] {
  const listed = spawnSync("git", ["ls-files", "tests"], { cwd: ROOT, encoding: "utf8" }).stdout ?? "";
  return listed.split("\n").filter((f) => f.endsWith(".test.ts")).map((path) => ({ path, text: readFileSync(join(ROOT, path), "utf8") }));
}

/**
 * What differs between two runs of one script whatever its code (cli-ab --script): clock times (an ISO stamp, a
 * `scratch/measure/<time>` folder), snapshot and HEAD hashes after the words that print them, and the run times.
 */
export const SCRIPT_MASKS: readonly RegExp[] = [
  /\d{4}-\d\d-\d\dT\d\d[:-]\d\d[:-]\d\d(?:[.-]\d+)?Z?/g,
  /(?<=\b(?:snapshot|HEAD|commit|at) )[0-9a-f]{7,40}\b/g,
  /(?<=\bqueued )\d+ min ago/g,
  /\b\d+(?:\.\d+)? (?:s|min|ms) (?:of CPU|elapsed|wall)\b/g,
  /(?<=\bload )[0-9. ]+(?=[→)])/g,
  ...RUN_TIME_PATTERNS,
];

/**
 * Where the ref's copy of a script runs (cli-ab --script): under the run's own scratch folder, never beside the script
 * (round 52, the round-50-tools report point 3: a copy in scripts/ was seen by tests/script-help.test.ts and by a
 * measure's snapshot commit while it ran). scriptCopyText makes it read this checkout as the original would.
 */
export const scriptCopyPath = (script: string, short: string, pid = process.pid) => join("scratch", "cli-ab", `${short}-${pid}`, `old-${basename(script)}`);

/**
 * The ref's script text as a copy elsewhere runs it against this checkout (round 52): each relative module specifier
 * (`from "./x.ts"`, `import("../y")`, `new URL("./z", import.meta.url)`) made the absolute file URL it names from the
 * original's folder `dir`, and the folder forms of import.meta (the scripts' ROOT lines: `resolve(dirname(fileURLToPath(
 * import.meta.url)), "..")`, `resolve(fileURLToPath(import.meta.url), "../..")`, `dirname(fileURLToPath(import.meta.url))`,
 * `import.meta.dirname`) the original's folders as text. A bare `import.meta.url` stays the copy's own: a script that
 * queues and runs itself again (measure, identity, team-ab) runs the copy, and its main check still holds.
 */
export function scriptCopyText(text: string, dir: string): string {
  const abs = (spec: string) => pathToFileURL(resolve(dir, spec)).href + (spec.endsWith("/") ? "/" : "");
  return text
    .replace(/(\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)(["'])(\.\.?\/[^"']*)\2/gm, (_m, lead: string, q: string, spec: string) => `${lead}${q}${abs(spec)}${q}`)
    .replace(/new URL\((["'])(\.\.?\/?[^"']*)\1,\s*import\.meta\.url\)/g, (_m, q: string, spec: string) => `new URL(${q}${abs(spec)}${q})`)
    .replace(/resolve\(dirname\(fileURLToPath\(import\.meta\.url\)\),\s*"\.\."\)/g, JSON.stringify(resolve(dir, "..")))
    .replace(/resolve\(fileURLToPath\(import\.meta\.url\),\s*"\.\.\/\.\."\)/g, JSON.stringify(resolve(dir, "..")))
    .replace(/dirname\(fileURLToPath\(import\.meta\.url\)\)/g, JSON.stringify(dir))
    .replace(/import\.meta\.dirname/g, JSON.stringify(dir));
}

/** A script side's output for comparing: its paths (the copy's, its out folder) read as the other side's, then masked. */
export function scriptSideText(text: string, replace: readonly (readonly [string, string])[], extra: readonly RegExp[] = []): string {
  let out = text;
  for (const [from, to] of replace) if (from) out = out.split(from).join(to);
  return withIgnored(out, [...SCRIPT_MASKS, ...extra]).text;
}

/** The files under a folder, relative to it (none when it doesn't exist). */
function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? filesUnder(p).map((x) => join(f, x)) : [f];
  });
}

/** Two out folders' files compared (cli-ab --script --outs): a file on one side only, and each common file's lines that differ. */
export function outFoldersDiff(a: string, b: string, text: (side: "ref" | "here", file: string) => string, opts: { readonly key?: RegExp; readonly all?: boolean } = {}): string[] {
  const [fa, fb] = [filesUnder(a), filesUnder(b)];
  const out: string[] = [];
  for (const f of fa.filter((x) => !fb.includes(x))) out.push(`only at the ref: ${f}`);
  for (const f of fb.filter((x) => !fa.includes(x))) out.push(`only here: ${f}`);
  for (const f of fb.filter((x) => fa.includes(x)).sort()) {
    const [was, now] = [text("ref", join(a, f)), text("here", join(b, f))];
    if (was === now) continue;
    out.push(`${f}:`, ...outputDiff(was, now, opts).map((l) => `  ${l}`));
  }
  return out.length ? out : [`the out folders' ${fb.length} file(s) are the same`];
}

/** cli-ab --script: the ref's copy of the script and this tree's, run from here with the same args. */
function scriptMain(ref: string, short: string, script: string, own: readonly string[], args: readonly string[]): number {
  const rel = relative(ROOT, resolve(ROOT, script));
  if (rel.startsWith("..") || !existsSync(join(ROOT, rel))) throw new Error(`cli-ab --script ${script}: no such file in this checkout`);
  const shown = spawnSync("git", ["show", `${ref}:${rel}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  if (shown.status !== 0) throw new Error(`cli-ab --script ${rel}: not at ${ref}`);
  const copy = join(ROOT, scriptCopyPath(rel, short));
  const opt = (name: string) => {
    const i = own.indexOf(name);
    return i >= 0 ? own[i + 1] : undefined;
  };
  const outs = own.includes("--outs");
  const outRoot = join(ROOT, "scratch", "cli-ab", `${short}-${process.pid}`);
  const outOf = (side: "ref" | "here") => join(outRoot, side);
  const extra = own.flatMap((a, i) => (a === "--ignore" && own[i + 1] !== undefined ? [new RegExp(own[i + 1] as string, "g")] : []));
  mkdirSync(dirname(copy), { recursive: true });
  writeFileSync(copy, scriptCopyText(shown.stdout, dirname(join(ROOT, rel))));
  const say = (l: string) => process.stdout.write(l + "\n");
  try {
    const run = (side: "ref" | "here") => {
      const file = side === "ref" ? copy : join(ROOT, rel);
      process.stderr.write(`cli-ab --script: ${rel} at ${side === "ref" ? ref : "this tree"}…\n`);
      const r = spawnSync(process.execPath, [file, ...args, ...(outs ? ["--out", outOf(side)] : [])], { cwd: ROOT, env: youngGenerationEnv(process.env), encoding: "utf8", maxBuffer: 256 << 20 });
      return { r, text: sideText(r) };
    };
    const [a, b] = [run("ref"), run("here")];
    const replace = (side: "ref" | "here"): [string, string][] => (side === "ref" ? [[copy, join(ROOT, rel)], [relative(ROOT, copy), rel], [basename(copy), basename(rel)], [outOf("ref"), "<out>"]] : [[outOf("here"), "<out>"]]);
    const [was, now] = [scriptSideText(a.text, replace("ref"), extra), scriptSideText(b.text, replace("here"), extra)];
    const key = opt("--key");
    const diffOpts = { ...(key ? { key: new RegExp(key) } : {}), all: own.includes("--all") };
    say(`cli-ab --script: ${rel} ${args.join(" ")}: ${ref} (${short}, -) against this tree (+), exit ${a.r.status} / ${b.r.status}; times, snapshot hashes and run folders masked (SCRIPT_MASKS)${extra.length ? ` and ${extra.map((p) => `/${p.source}/`).join(", ")}` : ""}`);
    if (was === now) say("the outputs are identical");
    else for (const l of outputDiff(was, now, diffOpts)) say(l);
    if (outs) {
      say(`The out folders (${relative(ROOT, outRoot)}/{ref,here}):`);
      for (const l of outFoldersDiff(outOf("ref"), outOf("here"), (side, f) => scriptSideText(existsSync(f) ? readFileSync(f, "utf8") : "", replace(side), extra), diffOpts)) say(`  ${l}`);
    }
    return a.r.status === 0 && b.r.status === 0 ? 0 : 1;
  } finally {
    rmSync(copy, { force: true });
    // The run's folder goes with the copy unless it holds the out folders (--outs keeps them to read).
    if (!outs) rmSync(dirname(copy), { recursive: true, force: true });
  }
}

function main(argv: string[]): number {
  const dash = argv.indexOf("--");
  const own = dash >= 0 ? argv.slice(0, dash) : argv;
  let efsim = dash >= 0 ? argv.slice(dash + 1) : [];
  const ref = own[0];
  const opt = (name: string) => {
    const i = own.indexOf(name);
    return i >= 0 ? own[i + 1] : undefined;
  };
  let key = opt("--key");
  const holds = opt("--holds");
  if (holds !== undefined) {
    efsim = ["zmdlogs", "holds", holds, "--verbose"];
    key ??= HOLDS_KEY;
  }
  const placement = own.includes("--placement");
  const hitsZones = opt("--hits-zones");
  if (hitsZones !== undefined) {
    const assume = opt("--assume");
    efsim = ["zmdlogs", "hits", hitsZones, "--json", ...(assume !== undefined ? ["--assume", assume] : [])];
  }
  if (!ref || ref.startsWith("--") || (efsim.length === 0 && !placement && !own.includes("--script"))) {
    process.stderr.write("usage: node scripts/cli-ab.ts <ref> [--key <regex>] [--all] [--raw] [--allow-fail] [--ignore-times] [--ignore <regex>]… [--patch <diff>] -- <efsim args…> | <ref> [--patch <diff>] --holds <fixture> | <ref> --placement [<fixture id>…] [--operator <name>] [--summary] [--joins] | <ref> [--patch <diff>] --hits-zones <fixture> [--assume <id>=<r>]\n");
    return 2;
  }
  const scriptOpt = opt("--script");
  if (ref && !ref.startsWith("--") && scriptOpt !== undefined) {
    const s = spawnSync("git", ["rev-parse", "--short=9", "--verify", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
    if (s.status !== 0) throw new Error(`cli-ab: no commit ${ref}`);
    return scriptMain(ref, s.stdout.trim(), scriptOpt, own, efsim);
  }
  const short = spawnSync("git", ["rev-parse", "--short=9", "--verify", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
  if (short.status !== 0) throw new Error(`cli-ab: no commit ${ref}`);
  // --patch repeatable (round 25, round 24's own report point 2: a tried diff with a view's diff on one base), in order.
  const sepAt = argv.indexOf("--");
  const patches = argv.flatMap((a, i) => (a === "--patch" && (sepAt < 0 || i < sepAt) && argv[i + 1] !== undefined ? [argv[i + 1] as string] : []));
  const patch = patches.length ? patches.join(", then ") : undefined;
  const tree = join(ROOT, "scratch", "at", `${short.stdout.trim()}${patch !== undefined ? "-patched" : ""}`);
  // A patched tree is made afresh: the patch may have changed since the last run.
  if (patch !== undefined && existsSync(join(tree, ".git"))) removeAtCommit(tree);
  atCommit(ref, tree, patches);
  // Each side reads its own commit's game data (at-commit.ts linkTreeData).
  process.stderr.write(`cli-ab: ${treeDataLine(`at ${ref}`, tree)}; ${treeDataLine("here", ROOT)}\n`);
  if (placement) {
    // The fixture ids: own's positionals after the ref, not an option's value.
    const valued = new Set(["--patch", "--operator", "--key"]);
    const ids = own.slice(1).filter((x, i, all) => !x.startsWith("--") && !valued.has(all[i - 1] ?? ""));
    const script = join(ROOT, "scripts", "placement-lines.ts");
    const now = spawnSync(process.execPath, [script, ...ids], { cwd: ROOT, env: youngGenerationEnv(process.env), encoding: "utf8", maxBuffer: 256 << 20 });
    if (now.status !== 0) throw new Error(`cli-ab: placement-lines failed in this tree: ${(now.stderr || now.stdout).trim().split("\n").slice(-5).join("\n")}`);
    const was = outputInTree(tree, script, ids);
    const fields = parseRecords(was) !== null && parseRecords(now.stdout) !== null;
    const joins = own.includes("--joins");
    process.stdout.write(`cli-ab --placement: zmdlogs casts --choices for ${ids.length ? ids.join(", ") : "every development log"}: ${ref} (${short.stdout.trim()}, -) against this tree (+), lines paired by a HIT's logged hit and a CAST's start and operator (~)${fields ? `, compared by their records' fields (a cast's skill, kind, key and rule; a hit's cast and slot${joins ? "; a hit's join, its rule and window; a cast's join rules that refused it" : ""})` : ", compared by their text (a side's code is older than castsRecords)"}\n`);
    const operator = opt("--operator");
    for (const l of placementOutputsDiff(was, now.stdout, { summary: own.includes("--summary"), joins, ...(operator !== undefined ? { operator } : {}), tests: (logs) => testsNamingLogs(logs, testFiles()) })) process.stdout.write(l + "\n");
    return 0;
  }
  const allowFail = own.includes("--allow-fail");
  const run = (root: string) => {
    const r = spawnSync(process.execPath, [join(root, "packages/cli/src/main.ts"), ...efsim], { cwd: root, env: youngGenerationEnv(process.env), encoding: "utf8", maxBuffer: 256 << 20 });
    if (r.status !== 0 && !allowFail) throw new Error(`cli-ab: efsim ${efsim.join(" ")} failed at ${root === ROOT ? "this tree" : ref}: ${(r.stderr || r.stdout).trim().split("\n").slice(-5).join("\n")}\n(--allow-fail compares a refusal: the exit status and its error line)`);
    return sideText(r);
  };
  const ignore = [...own.flatMap((a, i) => (a === "--ignore" && own[i + 1] !== undefined ? [new RegExp(own[i + 1] as string, "g")] : [])), ...(own.includes("--ignore-times") ? RUN_TIME_PATTERNS : [])];
  const [rawWas, rawNow] = [own.includes("--raw") ? run(tree) : withRoot(run(tree), tree, ROOT), run(ROOT)];
  const [ia, ib] = [withIgnored(rawWas, ignore), withIgnored(rawNow, ignore)];
  const [was, now] = [ia.text, ib.text];
  const say = (l: string) => process.stdout.write(l + "\n");
  if (ignore.length) say(`cli-ab: ${ia.n} match(es) at ${ref} and ${ib.n} here replaced by <ignored> (${ignore.map((p) => `/${p.source}/`).join(", ")})`);
  if (hitsZones !== undefined) {
    say(`cli-ab --hits-zones: efsim ${efsim.join(" ")}: ${ref} (${short.stdout.trim()}${patch !== undefined ? ` with ${patch}` : ""}) against this tree`);
    for (const l of hitsZonesDiff(was, now)) say(l);
    return 0;
  }
  say(`cli-ab: efsim ${efsim.join(" ")}: ${ref} (${short.stdout.trim()}${patch !== undefined ? ` with ${patch}` : ""}, -) against this tree (+)${key ? `, lines paired by /${key}/ (~)` : ""}`);
  if (was === now) {
    say("the outputs are identical");
    return 0;
  }
  for (const l of outputDiff(was, now, { ...(key ? { key: new RegExp(key) } : {}), all: own.includes("--all") })) say(l);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
