// Where a lead's causes have lived before, for the lead splitting parallel work by files (round 13, the damage-factors
// report point 1: of five damage factors, the causes of four sat in files the brief had given another agent, so three
// fixes went back as held-back diffs). For each term (a fixture id such as 0c14, an operator's name, a mechanism word:
// Crush, Corrosion, in-turn), the code files changed by the commits whose message names it, most often first: a cheap
// prior for "which files will this question need", before the brief names any.
//
// Usage: node scripts/lead-files.ts <term>… [--ref <ref>] [--commits n] [--top n]
//        node scripts/lead-files.ts --family <name>   a family's files, one per line, for a brief to list (never a
//                                                     family's name: bursts-and-cooldowns report point 3, "the other
//                                                     replay modules" left an agent guessing whether two files were
//                                                     its); names: FAMILIES (replay, placement, check, holds, views,
//                                                     import, builds, assumptions, timeline); every file of
//                                                     packages/logs/src and the engine's timeline/ is in one
//                                                     (tests/lead-files.test.ts; split-module.ts adds a split's new
//                                                     files to its source's families)
//   --ref      the history searched (default main)
//   --commits  how many commits back (default 400)
//   --top      files shown per term (default 12)
//   --functions  per term also the functions those commits changed (`file:function`, from each diff hunk's enclosing
//              declaration, git's hunk-header context or a declaration its lines make), most often first: a brief can
//              share one function rather than a file (round 25, the same-ms report point 1: the logs decided a rule in
//              actions.ts runActions, a file the brief had given the other agent whole, so the fix went to docs/tried/)
//   --split <agent>=<file|family:<name>>,…   (repeatable) a planned split by files: per term, which agents' files its
//              earlier fixes touched; a term spanning two or more agents is flagged SHARED (round 19, the break
//              follow-ups report point 1: the cause sat in logcasts.ts, the other agent's file): split that lead by
//              question, or name the shared files in both briefs as "may touch with a note" (one function, its own
//              commit naming the other agent); then per term the source files its fixes touched that no agent holds,
//              for every brief's "may touch with a note" (round 26, the several-targets report point 2); last, the
//              replay and placement families' files no agent holds, whatever the terms' history (round 29, the round-30
//              team-buffs report point 2: both fixes of a lead landed in castassembly.ts, replayrun.ts and replaysteps.ts,
//              which the brief's list from earlier fixes missed): "may touch with a note" in every brief by default
// Each term also gets a line by family (FAMILIES: the replay's facts, the placement, the check, the holds, the views,
// the timeline): how many of its earlier commits touched each (round 24, the combo-openers report point 3: a lead
// briefed as a placement lead was fixed in the replay's makeCast, and the brief's files missed it).
// Each file is marked when another worktree's branch has changed it since main (scripts/runstate.ts --touching): a
// split that gives that file to someone else needs a held-back diff or a later merge (docs/tried/README.md, "held
// back"). Only code files are counted (packages/, scripts/, tests/ but not tests/snapshots/); docs, fixtures and the
// generated files are left out, hold-out paths never named.

import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { touching } from "./runstate.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A file counts as code: packages, scripts and tests, not the snapshots or fixtures. */
export const isCode = (f: string) => /^(packages|scripts|tests)\//.test(f) && !f.startsWith("tests/snapshots/") && !f.includes("fixtures/");

/**
 * The families of files a brief tends to name by a word ("the replay modules"), each file listed (round 15): a brief
 * pastes `--family <name>`'s list instead. tests/lead-files.test.ts checks every file exists, so a split or a rename
 * updates it.
 */
export const FAMILIES: Readonly<Record<string, readonly string[]>> = {
  // Round 26 (the several-targets report point 2): the pairings, the logged choices and entity events, the targets.
  replay: ["packages/logs/src/buffreplay.ts", "packages/logs/src/castassembly.ts", "packages/logs/src/replayrun.ts", "packages/logs/src/holdinputs.ts", "packages/logs/src/replaycrits.ts", "packages/logs/src/replayedhits.ts", "packages/logs/src/replayrecord.ts", "packages/logs/src/replaysteps.ts", "packages/logs/src/replaykeys.ts", "packages/logs/src/recordedburst.ts", "packages/logs/src/landingpairs.ts", "packages/logs/src/statuspairs.ts", "packages/logs/src/choices.ts", "packages/logs/src/entityevents.ts", "packages/logs/src/targets.ts", "packages/logs/src/replayclock.ts", "packages/logs/src/counterfactual.ts", "packages/logs/src/valuefirings.ts", "packages/logs/src/stage.ts", "packages/logs/src/lostfacts.ts"],
  // Round 32 (the round-33-typhoeus report point 3): ultimateevent.ts, split from castassembly.ts for logcasts.ts to
  // read, sat in no family, so a brief's list missed it; placementwords.ts holds the placement records' lines.
  placement: ["packages/logs/src/logcasts.ts", "packages/logs/src/castpairs.ts", "packages/logs/src/logeffects.ts", "packages/logs/src/ultimateevent.ts", "packages/logs/src/placementwords.ts", "packages/logs/src/twins.ts"],
  check: ["packages/logs/src/logcheck.ts", "packages/logs/src/enginecheck.ts", "packages/logs/src/assumptions.ts", "packages/logs/src/snapshotentry.ts", "packages/logs/src/onesided.ts", "packages/logs/src/reactioncheck.ts", "packages/logs/src/hitvalues.ts", "packages/logs/src/enemyfacts.ts"],
  holds: ["packages/logs/src/holds.ts", "packages/logs/src/holdinputs.ts", "packages/logs/src/rampsteps.ts"],
  views: ["packages/logs/src/views.ts", "packages/logs/src/query.ts", "packages/logs/src/reports.ts", "packages/logs/src/hitexport.ts", "packages/logs/src/clockview.ts", "packages/logs/src/clocksview.ts", "packages/logs/src/burstsview.ts", "packages/logs/src/decisionsview.ts", "packages/logs/src/assumedview.ts", "packages/logs/src/awayview.ts", "packages/logs/src/boundaryview.ts", "packages/logs/src/cooldownsview.ts", "packages/logs/src/endsview.ts", "packages/logs/src/eventlagsview.ts", "packages/logs/src/followupsview.ts", "packages/logs/src/listingview.ts", "packages/logs/src/passesview.ts", "packages/logs/src/recordview.ts", "packages/logs/src/spview.ts", "packages/logs/src/stackview.ts", "packages/logs/src/windowsview.ts", "packages/logs/src/worldclockview.ts", "packages/cli/src/commands/zmdlogs.ts", "packages/logs/src/damageclock.ts", "packages/logs/src/kitlanes.ts", "packages/logs/src/listinggaps.ts", "packages/logs/src/gapsview.ts", "packages/logs/src/runsview.ts", "packages/logs/src/targetsview.ts", "packages/logs/src/triggerstarts.ts", "packages/logs/src/landingoffsets.ts", "packages/logs/src/landingmoves.ts", "packages/logs/src/bufftiming.ts", "packages/logs/src/labels.ts", "packages/logs/src/outputdiff.ts", "packages/logs/src/breakhits.ts", "packages/logs/src/stagereads.ts"],
  // The fixtures' import and screens (round 32): the raw cache, the import, the screens before it and the versions.
  import: ["packages/logs/src/zmdlogs.ts", "packages/logs/src/zmdraw.ts", "packages/logs/src/logs.ts", "packages/logs/src/screen.ts", "packages/logs/src/candidates.ts", "packages/logs/src/severaltargets.ts", "packages/logs/src/gameversions.ts", "packages/logs/src/fixturedata.ts"],
  // The build screens and fits (round 32).
  builds: ["packages/logs/src/buildfit.ts", "packages/logs/src/buildoffsets.ts", "packages/logs/src/loggedas.ts"],
  assumptions: ["packages/engine/src/assumptions.ts", "packages/engine/src/replay-assumptions.ts", "packages/cli/src/commands/assumptions.ts"],
  timeline: ["packages/engine/src/timeline/actions.ts", "packages/engine/src/timeline/advance.ts", "packages/engine/src/timeline/casting.ts", "packages/engine/src/timeline/clock.ts", "packages/engine/src/timeline/drivers.ts", "packages/engine/src/timeline/landing.ts", "packages/engine/src/timeline/paths.ts", "packages/engine/src/timeline/resources.ts", "packages/engine/src/timeline/timing.ts", "packages/engine/src/timeline/state.ts", "packages/engine/src/timeline/buttons.ts", "packages/engine/src/timeline/context.ts", "packages/engine/src/timeline/curves.ts", "packages/engine/src/timeline/reach.ts", "packages/engine/src/timeline/rules.ts", "packages/engine/src/timeline/schedule.ts", "packages/engine/src/timeline/situation.ts", "packages/engine/src/timeline/stagerules.ts", "packages/engine/src/timeline/targets.ts", "packages/engine/src/timeline/teammates.ts", "packages/engine/src/timeline/wake.ts"],
};

/**
 * The directories whose every file is in a family or here, with why (round 32, the round-33-typhoeus report point 3:
 * a module split out of a family's file joined none, so tests/lead-files.test.ts holds these directories to it, and
 * split-module.ts adds a new file to its source file's families).
 */
export const FAMILY_DIRS = ["packages/logs/src", "packages/engine/src/timeline"] as const;
export const NO_FAMILY: Readonly<Record<string, string>> = {
  "packages/logs/src/index.ts": "the package's exports",
  "packages/logs/src/hitsworker.ts": "the worker threads' entry",
};

/**
 * The lines of lead-files.ts' own source with `added` placed in every family that lists `source` (split-module.ts:
 * a split's new files join the families of the file they came from), or null when no family lists it.
 */
export function withFamilyMembers(text: string, source: string, added: readonly string[]): string | null {
  let hit = false;
  const out = text
    .split("\n")
    .map((line) => {
      const m = /^ {2}([a-z]+): \[(.*)\],$/.exec(line);
      if (!m || !line.includes(`"${source}"`)) return line;
      hit = true;
      const more = added.filter((f) => !line.includes(`"${f}"`)).map((f) => `"${f}"`);
      return more.length ? line.replace(/\],$/, `, ${more.join(", ")}],`) : line;
    })
    .join("\n");
  return hit ? out : null;
}

/**
 * Per term, the code files of the commits (`log`: commit → message and files) whose message names it (case aside),
 * with how many such commits changed each, most first.
 */
export function leadFiles(log: readonly { readonly commit: string; readonly message: string; readonly files: readonly string[] }[], terms: readonly string[]): Map<string, { commits: number; files: [string, number][] }> {
  const out = new Map<string, { commits: number; files: [string, number][] }>();
  for (const term of terms) {
    const t = term.toLowerCase();
    const mine = log.filter((c) => c.message.toLowerCase().includes(t));
    const count = new Map<string, number>();
    for (const c of mine) for (const f of new Set(c.files.filter(isCode))) count.set(f, (count.get(f) ?? 0) + 1);
    out.set(term, { commits: mine.length, files: [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) });
  }
  return out;
}

/**
 * Per family (FAMILIES), how many of a term's commits touched one of its files (`log` as leadFiles reads it), most
 * first; "other" for commits that touched code in none. A file in two families counts for both.
 */
export function familyCounts(log: readonly { readonly message: string; readonly files: readonly string[] }[], term: string): [string, number][] {
  const t = term.toLowerCase();
  const count = new Map<string, number>();
  for (const c of log.filter((x) => x.message.toLowerCase().includes(t))) {
    const code = c.files.filter(isCode);
    if (!code.length) continue;
    const fams = Object.entries(FAMILIES).filter(([, fs]) => code.some((f) => fs.includes(f))).map(([name]) => name);
    for (const name of fams.length ? fams : ["other"]) count.set(name, (count.get(name) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** A declaration's name in a line of TypeScript (a hunk header's context or a changed line), or null. */
export function declaredIn(line: string): string | null {
  const m =
    /\bfunction\*?\s+([A-Za-z_$][\w$]*)/.exec(line) ??
    /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/.exec(line) ??
    /^\s*(?:export\s+)?(?:interface|type|class|enum)\s+([A-Za-z_$][\w$]*)/.exec(line) ??
    /^\s*(?:(?:private|public|protected|static|async|readonly)\s+)*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?::[^{]+)?\{\s*$/.exec(line);
  const name = m?.[1];
  return name && !["if", "for", "while", "switch", "catch", "return"].includes(name) ? name : null;
}

/**
 * The functions a commit's diff (git show -U0) changed: per hunk, `file:name` of the declaration git's hunk header
 * names, else of one its added lines declare; "file:(top level)" when neither.
 */
export function changedFunctions(diff: string): string[] {
  const out = new Set<string>();
  let file: string | null = null;
  let hunk: { readonly context: string; readonly lines: string[] } | null = null;
  const close = () => {
    if (!file || !hunk) return;
    const name = declaredIn(hunk.context) ?? hunk.lines.map(declaredIn).find((x) => x !== null) ?? "(top level)";
    out.add(`${file}:${name}`);
  };
  for (const l of diff.split("\n")) {
    const d = /^diff --git a\/\S+ b\/(\S+)/.exec(l);
    if (d) {
      close();
      hunk = null;
      file = isCode(d[1] as string) && /\.ts$/.test(d[1] as string) ? (d[1] as string) : null;
      continue;
    }
    const h = /^@@ [^@]+ @@ ?(.*)$/.exec(l);
    if (h) {
      close();
      hunk = { context: h[1] ?? "", lines: [] };
      continue;
    }
    if (hunk && (l.startsWith("+") || l.startsWith("-")) && !l.startsWith("+++") && !l.startsWith("---")) hunk.lines.push(l.slice(1));
  }
  close();
  return [...out];
}

/** A `--split` entry `<agent>=<file|family:<name>>,…` as its agent and files (a family's expanded: FAMILIES). */
export function parseSplit(entry: string): { readonly agent: string; readonly files: readonly string[] } {
  const at = entry.indexOf("=");
  if (at <= 0) throw new Error(`--split ${entry}: <agent>=<file|family:<name>>,…`);
  const files = entry
    .slice(at + 1)
    .split(",")
    .filter(Boolean)
    .flatMap((x) => {
      if (!x.startsWith("family:")) return [x];
      const fam = FAMILIES[x.slice("family:".length)];
      if (!fam) throw new Error(`--split ${entry}: no family ${x.slice("family:".length)} (${Object.keys(FAMILIES).join(", ")})`);
      return [...fam];
    });
  return { agent: entry.slice(0, at), files };
}

/**
 * A term's source files (packages/, the commits' counts) no agent of a split holds, most often first (round 26, the
 * several-targets report point 2: the brief split by files before the cause was known, and the ranked landings'
 * causes sat in landingpairs.ts and replayrun.ts, nobody's files, which the agent touched "with a note" on its own
 * initiative): a question-first brief lists them as "may touch with a note" for every agent the question reaches.
 */
export function unclaimedFiles(files: readonly (readonly [string, number])[], split: readonly { readonly files: readonly string[] }[]): [string, number][] {
  const held = new Set(split.flatMap((s) => s.files));
  return files.filter(([f]) => f.startsWith("packages/") && !held.has(f)).map(([f, n]): [string, number] => [f, n]);
}

/** The families every split's briefs list as "may touch with a note" where no agent holds their files (unheldFamilyFiles). */
export const ALWAYS_SHARED_FAMILIES = ["replay", "placement"] as const;

/** The files of the always-shared families (ALWAYS_SHARED_FAMILIES) no agent of a split holds, in the families' order. */
export function unheldFamilyFiles(split: readonly { readonly files: readonly string[] }[]): string[] {
  const held = new Set(split.flatMap((s) => s.files));
  return [...new Set(ALWAYS_SHARED_FAMILIES.flatMap((f) => FAMILIES[f] ?? []))].filter((f) => !held.has(f));
}

/** Per term, the agents of a split whose files its earlier fixes touched (with how many commits each), and whether it spans two or more. */
export function splitSpans(found: ReadonlyMap<string, { readonly files: readonly [string, number][] }>, split: readonly { readonly agent: string; readonly files: readonly string[] }[]): Map<string, { readonly agents: [string, number][]; readonly shared: boolean }> {
  const out = new Map<string, { agents: [string, number][]; shared: boolean }>();
  for (const [term, { files }] of found) {
    const agents = split.map((s): [string, number] => [s.agent, files.filter(([f]) => s.files.includes(f)).reduce((n, [, c]) => n + c, 0)]).filter(([, n]) => n > 0);
    out.set(term, { agents, shared: agents.length >= 2 });
  }
  return out;
}

/** The last `n` commits of `ref`: hash, whole message, files changed (hold-out paths never listed: the pathspec excludes them). */
function history(ref: string, n: number): { commit: string; message: string; files: string[] }[] {
  const r = spawnSync("git", ["log", ref, `-n${n}`, "--name-only", "--format=%x00%h%x01%B%x01", "--", ".", ":!fixtures/holdout"], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 });
  if (r.status !== 0) throw new Error(`git log ${ref}: ${r.stderr.trim()}`);
  return r.stdout
    .split("\0")
    .filter((x) => x.trim())
    .map((x) => {
      const [commit, message, rest] = x.split("\x01") as [string, string, string];
      return { commit: commit.trim(), message, files: (rest ?? "").split("\n").map((l) => l.trim()).filter(Boolean) };
    });
}

function main(argv: string[]): number {
  if (printHelp(argv, import.meta.url)) return 0;
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { ref: { type: "string", default: "main" }, commits: { type: "string", default: "400" }, top: { type: "string", default: "12" }, family: { type: "string" }, split: { type: "string", multiple: true, default: [] }, functions: { type: "boolean", default: false } } });
  const split = values.split.map(parseSplit);
  if (values.family !== undefined) {
    const files = FAMILIES[values.family];
    if (!files) throw new Error(`lead-files: no family ${values.family} (${Object.keys(FAMILIES).join(", ")})`);
    for (const f of files) process.stdout.write(`${f}\n`);
    return 0;
  }
  if (!positionals.length) {
    process.stderr.write("usage: node scripts/lead-files.ts <term>… [--ref <ref>] [--commits n] [--top n] (--help)\n");
    return 2;
  }
  const busy = new Set(touching("main").filter((l) => l.startsWith("  ")).map((l) => l.trim().replace(/ \(uncommitted\)$/, "")));
  const log = history(values.ref, Number(values.commits));
  const found = leadFiles(log, positionals);
  for (const [term, { commits, files }] of found) {
    process.stdout.write(`${term}: ${commits} commit(s) of the last ${values.commits} on ${values.ref} name it; their code files:\n`);
    const fams = familyCounts(log, term);
    if (fams.length) process.stdout.write(`  by family (commits touching it): ${fams.map(([f, n]) => `${f} ${n}`).join(", ")} (--family <name> lists one's files)\n`);
    for (const [f, n] of files.slice(0, Number(values.top))) process.stdout.write(`  ${String(n).padStart(3)}  ${f}${busy.has(f) ? "  (changed by another worktree's branch now)" : ""}\n`);
    if (files.length > Number(values.top)) process.stdout.write(`  … ${files.length - Number(values.top)} more\n`);
    if (values.functions) {
      const t = term.toLowerCase();
      const count = new Map<string, number>();
      for (const c of log.filter((x) => x.message.toLowerCase().includes(t))) {
        const code = c.files.filter((f) => isCode(f) && f.endsWith(".ts"));
        if (!code.length) continue;
        const r = spawnSync("git", ["show", "--format=", "-U0", c.commit, "--", ...code], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 });
        for (const fn of changedFunctions(r.stdout)) count.set(fn, (count.get(fn) ?? 0) + 1);
      }
      const fns = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      process.stdout.write(`  the functions they changed (commits; a brief can share one: "may touch <function> with a note"):\n`);
      for (const [f, n] of fns.slice(0, Number(values.top))) process.stdout.write(`  ${String(n).padStart(3)}  ${f}\n`);
      if (fns.length > Number(values.top)) process.stdout.write(`  … ${fns.length - Number(values.top)} more\n`);
    }
  }
  if (split.length) {
    process.stdout.write(`\nThe split (${split.map((s) => `${s.agent}: ${s.files.length} file(s)`).join("; ")}): per term, whose files its earlier fixes touched (commits); SHARED: two or more agents', split it by question or name the shared files as "may touch with a note" in both briefs:\n`);
    for (const [term, { agents, shared }] of splitSpans(found, split)) process.stdout.write(`  ${term}: ${agents.length ? agents.map(([a, n]) => `${a} ${n}`).join(", ") : "none of the split's files"}${shared ? "  SHARED" : ""}\n`);
    // The source files each term's fixes touched that nobody holds: "may touch with a note" in every brief.
    process.stdout.write(`\nPer term, the source files its earlier fixes touched that no agent of the split holds (commits; a question-first brief lists them as "may touch with a note", one function per commit naming the others):\n`);
    for (const [term, { files }] of found) {
      const free = unclaimedFiles(files, split);
      process.stdout.write(`  ${term}: ${free.length ? free.slice(0, Number(values.top)).map(([f, n]) => `${f.replace(/^packages\//, "")} ${n}`).join(", ") : "none"}${free.length > Number(values.top) ? `, … ${free.length - Number(values.top)} more` : ""}\n`);
    }
    const unheld = unheldFamilyFiles(split);
    if (unheld.length) process.stdout.write(`\nThe ${ALWAYS_SHARED_FAMILIES.join(" and ")} families' files no agent holds, whatever the terms' history (where a fix for "the log shows a cast or an event the replay lacks" lands): "may touch with a note" in every brief by default:\n  ${unheld.map((f) => f.replace(/^packages\//, "")).join(", ")}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
