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
//                                                     files to its source's families); the families are data, in
//                                                     docs/lead-families.json (round 36), so a split outside
//                                                     scripts/ edits no script; a file of FAMILY_DIRS no family
//                                                     lists falls into its directory's default family (the data's
//                                                     `defaults`, a name pattern first: a new packages/logs/src
//                                                     module is `views`, `check` where its name says so; round 40,
//                                                     the round-36-friction-b report point 1), said on stderr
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
//              A `~<file>` entry is a file the agent may touch with a note, not one it holds; a CLI command module
//              (packages/cli/src/commands/) two agents hold or one holds and another may touch, or one the line every
//              brief pastes lists, is printed as "SHARED CLI module": each agent's new option names go in both briefs
//              (the round-70-unaided-variants report point 3: two agents added `--against` to `zmdlogs unaided`)
//              The run ends with the brief's line ready to paste ("May touch with a note …": the terms' unheld source
//              files and the always-shared families' unheld files together; round 50, the round-49-statuses report
//              point 2: castassembly.ts belonged to nobody, and the fix went back as a held-back diff)
//   --command <name>…   (repeatable; no terms needed) a CLI command or zmdlogs view (`raw`, `zmdlogs raw`, `kit`,
//              `simulate`) as the files its work lives in: its command module (packages/cli/src/commands/<name>.ts
//              or commands/zmdlogs/<name>.ts) and the package modules it imports directly, through the barrels too
//              (each imported name to the module that declares it), each marked by family, and a line ready to paste
//              into a brief (round 50, the round-48-views-and-records report point 1: a brief named "the raw and away
//              view modules", and the work lived in zmdraw.ts, windowsview.ts, screen.ts, measured.ts, casting.ts)
//   --record state[:<field>] | probe[:<field>] | scheduled[:<field>] | kept[:<kind>] | ticket[:<field>] | type:<Name>   (repeatable; no terms needed) the files a record passes
//              through on its way to a view, for a point that adds one (round 52, the round-50-views-records report
//              point 1: a trigger-refusal record needed ReplayProbe in buffreplay.ts and its reader replayrun.ts, a
//              window-event record a TimelineState field and its STATE_KEY rule, none of them in the brief, found after
//              reading the code and carried): `state`, a TimelineState field (state.ts, timeline/statekey.ts STATE_KEY and
//              tests/state-key.test.ts, the replay's record, BuffReplay, the run); `probe`, a ReplayProbe field (its
//              declaration, its readers, TimelineScenario); `scheduled`, a field of a scheduled item (PendingHit, …)
//              or of ActiveBuff (its record, its SCHEDULED_KEY or BUFF_KEY rule in timeline/statekey.ts, round 56:
//              the round-55-laevatain report point 2); `kept`, a record kind measure keeps for a view (RECORD_VIEWS,
//              the CLI's RECORD_MODULES, the worker's recordsOf and its job, WORKER_FILES' blobs, the views reading
//              kept records; round 66, the round-64-log-views report point 2: five files of three owners, found by a
//              grep through each layer); `ticket`, a field of the test lock's Ticket (the Ticket's file, found by its
//              declaration and named so in the header, round 70: the round-68-measure-lock report point 5; the jobs
//              whose runLockedAsync / holdLock calls make one, describeTicket; round 68, the round-66-lock report
//              point 3: a brief named the field's readers, and it was written at measure.ts's runLockedAsync call);
//              `type:<Name>`, a field of a sub-record other records hold (ChainStep in TimelineState.chainNext: its
//              declaration, the records holding it, the files reading a holder's field (TimelineScenario.enemyActions:
//              context.ts enemyActionsOf reads `scenario.enemyActions` and never names EnemyActionSpec; round 73, the
//              round-72-enemy-clock report point 1), every file naming it, where a field-by-field copy names its type;
//              typeRecord; round 70, the round-69-cast-locks report point 4: a ChainStep field needed state.ts and
//              clock.ts's copy, neither in the brief); paste it for any point adding a field to a spec or scenario
//              record, not only to TimelineState;
//              each step's file found by its declaration, so a module
//              move keeps it right. With `:<field>`, the files that name the field now too, and for `state` and
//              `scheduled` first the files that write it (an assignment's grep, writerPattern, under the timeline and
//              packages/logs/src; for `ticket` under scripts/; round 62, the round-60-records-paperwork report point 1: a brief named landing.ts
//              where actions.ts runActions opens a window). Ends with the line a brief lists whole (or as "may touch
//              with a note"), the writers first
//   --profile <file.cpuprofile|dir>   (no terms needed) a speed lead's files: the source files of the profile's top
//              --top inclusive functions (scripts/profile.ts summarize: node --cpu-prof's output, or profile.ts's own
//              scratch/profile/<time>/tree), each with its family, its seconds and its functions; with --split, whose
//              file each is or that no agent holds it, and the brief's line (round 56, the round-55-rule-driver report
//              point 4: the profile's next cost, situationAt, sat in timeline/situation.ts, which neither the brief's
//              files nor its "may touch" list named: a speed brief's files are its profile's, not its words' history)
//   --files-line <text>   (repeatable; no terms needed) a report point's Files line checked against the checkout: a
//              path that doesn't exist, a package named alone, an identifier of an entry's parenthesis its file doesn't
//              declare, each with the files that declare it (filesLineFlags; round 62, the round-60-lock-team-ab-rules
//              report point 2: "packages/data (the scenario reader)" lives in packages/cli/src/simulate.ts);
//              `node scripts/friction.ts size --files` prints the same flags under each point's Files line
// Each term also gets a line by family (FAMILIES: the replay's facts, the placement, the check, the holds, the views,
// the timeline): how many of its earlier commits touched each (round 24, the combo-openers report point 3: a lead
// briefed as a placement lead was fixed in the replay's makeCast, and the brief's files missed it).
// The terms' words also name kinds of rule, each with its one home (docs/lead-families.json `kinds`, RuleKind: "own
// hit" → status.ts OWN_HIT_SEES, "same-ms" → schedule.ts dueBefore, …), printed first; with --split, whose each is,
// and the unheld ones join the brief's "may touch with a note" line (round 64, the round-63-estella-akekuri report
// point 2: a mechanism's table sat in a file no earlier commit of the lead's operator touched). Pass the lead's words
// as a term ("a status's own hit") beside its operator or fixture.
// Each file is marked when another worktree's branch has changed it since main (scripts/runstate.ts --touching): a
// split that gives that file to someone else needs a held-back diff or a later merge (docs/tried/README.md, "held
// back"). Only code files are counted (packages/, scripts/, tests/ but not tests/snapshots/); docs, fixtures and the
// generated files are left out, hold-out paths never named.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { profileFiles, readProfile, summarize, type ProfileSummary } from "./profile.ts";
import { touching } from "./runstate.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A file counts as code: packages, scripts and tests, not the snapshots or fixtures. */
export const isCode = (f: string) => /^(packages|scripts|tests)\//.test(f) && !f.startsWith("tests/snapshots/") && !f.includes("fixtures/");

/** The families' data file (round 36, the round-35-friction-b report point 2: a split outside scripts/ stays outside it). */
export const FAMILIES_FILE = "docs/lead-families.json";

/** docs/lead-families.json's shape: the families, a note per family where one says why, the files in none with why. */
export interface FamiliesData {
  readonly about: string;
  readonly notes: Readonly<Record<string, string>>;
  readonly families: Readonly<Record<string, readonly string[]>>;
  readonly noFamily: Readonly<Record<string, string>>;
  /**
   * The family a file of a FAMILY_DIRS directory falls into when no family lists it, the first entry whose `dir` holds
   * it and whose `name` (a regex on the file name, when given) matches (round 40, the round-36-friction-b report point
   * 1: a new module in an agent's own package needed a line in this file, which a brief gave the other agent).
   */
  readonly defaults?: readonly { readonly dir: string; readonly name?: string; readonly family: string }[];
  /** The kinds of rule, each with the file and declaration that own it (RuleKind; round 64). */
  readonly kinds?: readonly RuleKind[];
}

/**
 * A kind of rule and its one home (round 64, the round-63-estella-akekuri report point 2: Estella's own-hit fix
 * belonged in status.ts OWN_HIT_SEES, a file no earlier Estella commit touched, so the history-based list missed it):
 * the words a lead's term may hold (each the start of a word there, case aside), the file and the declaration (an
 * identifier, or a quoted id such as an assumption's) that own it. tests/lead-files.test.ts checks each still is.
 */
export interface RuleKind {
  readonly kind: string;
  readonly words: readonly string[];
  readonly file: string;
  readonly declaration: string;
}

const familiesData = JSON.parse(readFileSync(join(ROOT, FAMILIES_FILE), "utf8")) as FamiliesData;

/**
 * The directories whose every file is in a family or in NO_FAMILY, with why (round 32, the round-33-typhoeus report
 * point 3: a module split out of a family's file joined none, so tests/lead-files.test.ts holds these directories to
 * it, and split-module.ts adds a new file to its source file's families); since round 40 a file no family lists
 * falls into its directory's default family (FamiliesData.defaults).
 */
export const FAMILY_DIRS = ["packages/logs/src", "packages/engine/src/timeline"] as const;
export const NO_FAMILY: Readonly<Record<string, string>> = familiesData.noFamily;

/**
 * The families with the files no family lists added by the defaults (`present`: each directory's .ts files), and
 * which files came by default. A file in noFamily, or matched by no default, stays out (the test names it).
 */
export function withDefaults(data: Pick<FamiliesData, "families" | "noFamily" | "defaults">, present: readonly string[]): { readonly families: Record<string, readonly string[]>; readonly defaulted: readonly string[] } {
  const listed = new Set([...Object.values(data.families).flat(), ...Object.keys(data.noFamily)]);
  const families: Record<string, string[]> = Object.fromEntries(Object.entries(data.families).map(([k, v]) => [k, [...v]]));
  const defaulted: string[] = [];
  for (const f of present) {
    if (listed.has(f)) continue;
    const name = f.slice(f.lastIndexOf("/") + 1);
    const d = (data.defaults ?? []).find((x) => f.startsWith(`${x.dir}/`) && !f.slice(x.dir.length + 1).includes("/") && (x.name === undefined || new RegExp(x.name).test(name)));
    if (!d) continue;
    (families[d.family] ??= []).push(f);
    defaulted.push(f);
  }
  return { families, defaulted };
}

const present = FAMILY_DIRS.flatMap((dir) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter((x) => x.endsWith(".ts")).sort().map((x) => `${dir}/${x}`) : []));
const withDefault = withDefaults(familiesData, present);

/**
 * The families of files a brief tends to name by a word ("the replay modules"), each file listed (round 15): a brief
 * pastes `--family <name>`'s list instead. Read from docs/lead-families.json (round 36), with the defaults' files
 * (round 40); tests/lead-files.test.ts checks every file exists, so a split or a rename updates it.
 */
export const FAMILIES: Readonly<Record<string, readonly string[]>> = withDefault.families;
/** The files of FAMILIES placed by the defaults, no line of their own in docs/lead-families.json. */
export const DEFAULTED: readonly string[] = withDefault.defaulted;

/** docs/lead-families.json's rule kinds (RuleKind). */
export const KINDS: readonly RuleKind[] = familiesData.kinds ?? [];

/** The rule kinds the terms' words name: a kind whose any word starts a word of a term (case aside), each once, in the data's order. */
export function kindsFor(terms: readonly string[], kinds: readonly RuleKind[] = KINDS): RuleKind[] {
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return kinds.filter((k) => k.words.some((w) => terms.some((t) => new RegExp(`(?:^|[^\\p{L}\\p{N}_])${esc(w)}`, "iu").test(t))));
}

/**
 * docs/lead-families.json's text (`text`) with `added` placed in every family that lists `source` (split-module.ts:
 * a split's new files join the families of the file they came from), or null when no family lists it. One file per
 * line, so two agents' additions merge as data.
 */
export function withFamilyMembers(text: string, source: string, added: readonly string[]): string | null {
  const data = JSON.parse(text) as FamiliesData;
  let hit = false;
  const families = Object.fromEntries(
    Object.entries(data.families).map(([name, files]) => {
      if (!files.includes(source)) return [name, files];
      hit = true;
      return [name, [...files, ...added.filter((f) => !files.includes(f))]];
    }),
  );
  return hit ? `${JSON.stringify({ ...data, families }, null, 2)}\n` : null;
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

/**
 * A `--split` entry `<agent>=<file|family:<name>|~file>,…` as its agent, the files it holds (a family's expanded:
 * FAMILIES) and the files it may touch with a note (`~<file>`: read by sharedCliModules only).
 */
export function parseSplit(entry: string): { readonly agent: string; readonly files: readonly string[]; readonly mayTouch: readonly string[] } {
  const at = entry.indexOf("=");
  if (at <= 0) throw new Error(`--split ${entry}: <agent>=<file|family:<name>|~file>,…`);
  const items = entry.slice(at + 1).split(",").filter(Boolean);
  const files = items
    .filter((x) => !x.startsWith("~"))
    .flatMap((x) => {
      if (!x.startsWith("family:")) return [x];
      const fam = FAMILIES[x.slice("family:".length)];
      if (!fam) throw new Error(`--split ${entry}: no family ${x.slice("family:".length)} (${Object.keys(FAMILIES).join(", ")})`);
      return [...fam];
    });
  return { agent: entry.slice(0, at), files, mayTouch: items.filter((x) => x.startsWith("~")).map((x) => x.slice(1)) };
}

/** A CLI command's module (a view's options are its own: Command.subcommands). */
const CLI_MODULE = /^packages\/cli\/src\/commands\/.+\.ts$/;

/**
 * The CLI command modules more than one agent may add options to (the round-70-unaided-variants report point 3: A held
 * zmdlogs/unaided.ts and B may touch it, and both added `--against`; the clash showed only at the merge): one two
 * agents hold, one an agent holds and another may touch (`~file`), or one in the line every brief pastes (`everyone`).
 */
export function sharedCliModules(split: readonly { readonly agent: string; readonly files: readonly string[]; readonly mayTouch?: readonly string[] }[], everyone: readonly string[] = []): { readonly file: string; readonly holders: readonly string[]; readonly touchers: readonly string[] }[] {
  const files = [...new Set([...split.flatMap((s) => [...s.files, ...(s.mayTouch ?? [])]), ...everyone])].filter((f) => CLI_MODULE.test(f));
  return files.flatMap((file) => {
    const holders = split.filter((s) => s.files.includes(file)).map((s) => s.agent);
    const touchers = everyone.includes(file) ? split.filter((s) => !s.files.includes(file)).map((s) => s.agent) : split.filter((s) => !s.files.includes(file) && (s.mayTouch ?? []).includes(file)).map((s) => s.agent);
    return holders.length + touchers.length >= 2 ? [{ file, holders, touchers }] : [];
  });
}

/** sharedCliModules' lines. */
export function sharedCliLines(shared: ReturnType<typeof sharedCliModules>): string[] {
  return shared.map((s) => `SHARED CLI module ${s.file}: ${[s.holders.length ? `held by ${s.holders.join(", ")}` : "", s.touchers.length ? `may be touched by ${s.touchers.join(", ")}` : ""].filter(Boolean).join("; ")}: name each agent's new option names in both briefs (an option is the view's interface: docs/friction/README.md)`);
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

/**
 * A brief's list of files (`--record`'s, `--command`'s, `--split`'s and `--profile`'s brief lines): each path whole,
 * in order, once. Whole, so `--files-line` and `friction.ts size --files` check the pasted line against the checkout
 * (the round-70-friction-docs report point 2: the lines had stripped `packages/`, which those checks flag as "no such
 * file or folder").
 */
export function briefFiles(files: readonly string[]): string {
  return [...new Set(files)].join(", ");
}

/** The brief's "may touch with a note" line (round 50): every file given, whole (briefFiles), in order, once. */
export function mayTouchLine(files: readonly string[]): string {
  const list = [...new Set(files)];
  return list.length ? `May touch with a note (one function per commit, its message naming the other agent): ${briefFiles(list)}` : "May touch with a note: none (every replay and placement file is an agent's)";
}

/**
 * A profile's source files (round 56): the files of its top `top` inclusive functions that are a checkout's code
 * (packages/, scripts/), in the order of their costliest function, each with that function's time and the functions.
 */
export function profileSourceFiles(s: ProfileSummary, top: number): { readonly file: string; readonly ms: number; readonly functions: readonly string[] }[] {
  const out = new Map<string, { file: string; ms: number; functions: string[] }>();
  for (const e of s.inclusive.filter((x) => /^(packages|scripts)\//.test(x.file)).slice(0, top)) {
    const f = out.get(e.file) ?? { file: e.file, ms: e.ms, functions: [] };
    if (!f.functions.includes(e.name)) f.functions.push(e.name);
    out.set(e.file, f);
  }
  return [...out.values()];
}

/** The source packages a command's imports are read in (`@efsim/<name>` → its src folder). */
const PACKAGE_SRC: Readonly<Record<string, string>> = { logs: "packages/logs/src", engine: "packages/engine/src", data: "packages/data/src", cli: "packages/cli/src" };

/** The names a TypeScript text declares at its top level with `export` (function, const, class, interface, type, enum). */
export function exportedDeclarations(text: string): string[] {
  return [...text.matchAll(/^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|class|interface|type|enum|abstract\s+class)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1] as string);
}

/** A text's named imports: each source (`@efsim/logs`, `./x.ts`) with the names it imports (an `as` alias read as its original name, `type` dropped). */
export function namedImports(text: string): { readonly from: string; readonly names: readonly string[] }[] {
  return [...text.matchAll(/^import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/gm)].map((m) => ({
    from: m[2] as string,
    names: (m[1] as string)
      .split(",")
      .map((x) => x.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0] as string)
      .filter(Boolean),
  }));
}

/** The .ts files under a folder (recursively, tests and index barrels aside), relative to ROOT. */
function sourceFiles(dir: string, root = ROOT): string[] {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sourceFiles(`${dir}/${e.name}`, root) : e.name.endsWith(".ts") && e.name !== "index.ts" ? [`${dir}/${e.name}`] : []));
}

/** A command's or view's module (`raw`, `zmdlogs raw`, `zmdlogs/raw`, `kit`), or null. */
export function commandModule(name: string, exists: (f: string) => boolean = (f) => existsSync(join(ROOT, f))): string | null {
  const words = name.trim().split(/[\s/]+/).filter(Boolean);
  const base = "packages/cli/src/commands";
  const candidates = words[0] === "zmdlogs" && words[1] ? [`${base}/zmdlogs/${words[1]}.ts`] : words[0] === "efsim" && words[1] ? [`${base}/${words[1]}.ts`, `${base}/zmdlogs/${words[1]}.ts`] : [`${base}/${words[0] ?? ""}.ts`, `${base}/zmdlogs/${words[0] ?? ""}.ts`];
  return candidates.find(exists) ?? null;
}

/**
 * The files a command module's work lives in: per package import (`@efsim/logs` …, through its barrel) each imported
 * name's declaring module, and each relative import, with the names it brings; `read` gives a file's text.
 */
export function commandSources(module: string, read: (f: string) => string, files: (pkg: string) => readonly string[]): { readonly file: string; readonly names: readonly string[] }[] {
  const out = new Map<string, Set<string>>();
  const index = new Map<string, Map<string, string>>();
  const declaring = (pkg: string, name: string): string | undefined => {
    if (!index.has(pkg)) {
      const m = new Map<string, string>();
      for (const f of files(pkg)) for (const n of exportedDeclarations(read(f))) if (!m.has(n)) m.set(n, f);
      index.set(pkg, m);
    }
    return index.get(pkg)?.get(name);
  };
  for (const imp of namedImports(read(module))) {
    const pkg = /^@efsim\/([a-z]+)/.exec(imp.from)?.[1];
    if (pkg && PACKAGE_SRC[pkg]) {
      for (const n of imp.names) {
        const f = declaring(pkg, n) ?? `${PACKAGE_SRC[pkg]} (barrel: ${n} not found)`;
        (out.get(f) ?? out.set(f, new Set()).get(f))?.add(n);
      }
    } else if (imp.from.startsWith(".")) {
      const f = join(dirname(module), imp.from).replace(/\\/g, "/");
      const s = out.get(f) ?? out.set(f, new Set()).get(f);
      for (const n of imp.names) s?.add(n);
    }
  }
  return [...out].map(([file, names]) => ({ file, names: [...names] }));
}

/** The families (FAMILIES) a file is in, "-" for none. */
export const familiesOf = (file: string) => Object.entries(FAMILIES).filter(([, fs]) => fs.includes(file)).map(([n]) => n).join(", ") || "-";

/** The last `n` commits of `ref`: hash, whole message, files changed (hold-out paths never listed: the pathspec excludes them). */
function history(ref: string, n: number): { commit: string; message: string; files: string[] }[] {
  const r = spawnSync("git", ["log", ref, `-n${n}`, "--name-only", "--format=%x00%h%x01%B%x01", "--", ".", ...HOLDOUT_PATHSPECS], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 });
  if (r.status !== 0) throw new Error(`git log ${ref}: ${r.stderr.trim()}`);
  return r.stdout
    .split("\0")
    .filter((x) => x.trim())
    .map((x) => {
      const [commit, message, rest] = x.split("\x01") as [string, string, string];
      return { commit: commit.trim(), message, files: (rest ?? "").split("\n").map((l) => l.trim()).filter(Boolean) };
    });
}

/** One step of a record's path: what it is there, the declaration that finds its file (a git grep -E pattern), or a test file. */
export interface RecordStep {
  readonly what: string;
  readonly decl?: string;
  readonly readers?: string;
  /** Where the readers are looked for (default packages/): the engine's and the logs' code for ReplayProbe (a CLI `probe` is another thing). */
  readonly under?: readonly string[];
  readonly test?: string;
  /** Printed as examples to follow and left out of the brief's line (the views reading kept records now: a new kind's view is its own). */
  readonly examples?: true;
}

/** One record kind of `--record`: what it is, its steps, and where a field's writers are looked for (none: not looked for). */
export interface RecordKind {
  readonly about: string;
  readonly steps: readonly RecordStep[];
  readonly writerDirs?: readonly string[];
  /** The files naming a field are looked for only among the steps' files (a field name common elsewhere: `ticket`). */
  readonly fieldInSteps?: true;
}

/**
 * The path an engine record takes to a view (`--record`; round 52, the round-50-views-records report point 1), each
 * step's file found by its declaration (decl) or its readers (every packages file naming the pattern).
 */
export const RECORD_PATHS: Readonly<Record<string, RecordKind>> = {
  state: {
    about: "a TimelineState field the timeline writes and a view reads (an engine state point: counts as two in a round's size)",
    writerDirs: ["packages/engine/src/timeline", "packages/logs/src"],
    steps: [
      { what: "the field (TimelineState), and the timeline module that writes it (the point names it)", decl: "export interface TimelineState\\b" },
      { what: "its search key rule (STATE_KEY: projected, kept out, or compared; tests/state-key.test.ts fails without one)", decl: "const STATE_KEY\\b" },
      { what: "the rule's test", test: "tests/state-key.test.ts" },
      { what: "the replay's record of the run (ReplayRecord, the recorder)", decl: "export interface ReplayRecord\\b" },
      { what: "the replay's run, which reads the record back (ReplayRun)", decl: "export interface ReplayRun\\b" },
      { what: "what the log replay hands the views (BuffReplay)", decl: "export interface BuffReplay\\b" },
    ],
  },
  probe: {
    about: "a ReplayProbe field: an option only a probe or a counterfactual sets, handed to the timeline's scenario",
    steps: [
      { what: "the option (ReplayProbe)", decl: "export interface ReplayProbe\\b" },
      { what: "its readers (the run that hands the scenario what it takes, the views that set it)", readers: "\\bReplayProbe\\b|\\bprobe\\??\\.[a-z]|\\bprobe: \\{", under: ["packages/logs/src", "packages/engine/src"] },
      { what: "the scenario field the timeline reads (TimelineScenario)", decl: "export interface TimelineScenario\\b" },
    ],
  },
  scheduled: {
    about: "a field of a scheduled item (PendingHit, PendingAction, …: Scheduled) or of a timed buff (ActiveBuff), which the search's key classifies (an engine record point: counts as two)",
    writerDirs: ["packages/engine/src/timeline", "packages/logs/src"],
    steps: [
      { what: "the scheduled items (Scheduled and its Pending* records)", decl: "export type Scheduled\\b" },
      { what: "the timed buff (ActiveBuff)", decl: "export interface ActiveBuff\\b" },
      { what: "its search key rule (SCHEDULED_KEY or BUFF_KEY, beside STATE_KEY: the typecheck fails without one)", decl: "const SCHEDULED_KEY\\b" },
      { what: "the replayed cast's options, where a replay-only field usually starts (ReplayCastOptions)", decl: "export interface ReplayCastOptions\\b" },
    ],
  },
  // Round 66 (the round-64-log-views report point 2): a kept record kind took five files of three owners, found by
  // grepping an existing kind through each layer; the brief had left out measured.ts.
  kept: {
    about: "a record kind measure keeps in its answers for a view (MeasuredRecords: packages/logs measuredrecords.ts), read back without a replay",
    steps: [
      { what: "the kinds and the record type (RECORD_VIEWS, MeasuredRecords; a hold-out's answer has none)", decl: "export const RECORD_VIEWS\\b" },
      { what: "each kind's module, for --kept-from's check (RECORD_MODULES, a Record of every kind: the typecheck fails there first)", decl: "const RECORD_MODULES\\b" },
      { what: "the worker's builder of each kind (recordsOf; a builder taking data and a fixture starts with fixtureData, tests/fixture-data.test.ts)", decl: "export function recordsOf\\b", under: ["scripts"] },
      { what: "the worker's job that writes them into its answers", readers: "\\brecordsOf\\(", under: ["scripts/measure-jobs"] },
      { what: "the worker files' blobs (WORKER_FILES: `node scripts/answer-cache.ts --worker-blob --write`; tests/answer-cache.test.ts says whether to bump a format)", decl: "export const WORKER_FILES\\b", under: ["scripts"] },
      { what: "the kept records' tests", test: "tests/measured-records.test.ts" },
      { what: "the views that read kept records now (measuredRecords; a packages/logs view takes the kept reader as an argument from the CLI: it may not import measuredrecords.ts, tests/answer-cache.test.ts)", readers: "\\bmeasuredRecords\\(", under: ["packages/cli/src/commands"], examples: true },
    ],
  },
  // Round 68 (the round-66-lock report point 3): a Ticket field's brief named the functions that read it (measure.ts
  // ticketAnswers, coveringPeers), and the field was written where measure.ts calls runLockedAsync.
  // Round 70 (the round-68-measure-lock report point 5): the about named testlock.ts by hand after the Ticket moved to
  // lockqueue.ts; `{decl}` is the first step's files, found by the declaration's search.
  ticket: {
    about: "a field of the test lock's Ticket ({decl}): the options a job's call of runLockedAsync or holdLock passes become its ticket's fields, which --status, the heartbeats and other waiters read",
    writerDirs: ["scripts"],
    fieldInSteps: true,
    steps: [
      { what: "the record (Ticket) and the lock's options it is made from (LockOptions)", decl: "export interface Ticket\\b", under: ["scripts"] },
      { what: "the jobs that make a ticket (their runLockedAsync / holdLock calls: where a new field's value is passed)", readers: "\\b(runLockedAsync|holdLock)\\(", under: ["scripts"] },
      { what: "the lines that print a ticket (describeTicket, --status)", decl: "export function describeTicket\\b", under: ["scripts"] },
      { what: "the lock's tests", test: "tests/testlock.test.ts" },
    ],
  },
};

/**
 * `--record type:<Name>`: a sub-record other records hold (ChainStep in TimelineState.chainNext; round 70, the
 * round-69-cast-locks report point 4: ChainStep.windowEnd needed state.ts and clock.ts shiftOperator, whose
 * field-by-field copy would have dropped it, and the brief named statekey.ts alone): its declaration, the records
 * holding it (their own `--record`, `state:<field>`), the files reading a holder's field (recordPath's `lines`; round
 * 73, the round-72-enemy-clock report point 1: context.ts enemyActionsOf reads `scenario.enemyActions`, an
 * EnemyActionSpec list, without naming the type), and every file naming it, where a function building or copying one
 * field by field names it as its type.
 */
export function typeRecord(name: string): RecordKind {
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) throw new Error(`lead-files --record type:${name}: a type's name (type:ChainStep)`);
  const under = ["packages", "scripts"];
  return {
    about: `a field of ${name} ({decl}), a record other records hold: its object literals are built and copied field by field, and a copy that names each field drops a new one silently (a test with a Required<${name}> catches it: tests/chain-shift.test.ts)`,
    steps: [
      { what: `its declaration (${name})`, decl: `(interface|type) ${name}\\b`, under },
      { what: `the records holding it (a field typed ${name}: its own --record too, e.g. state:<that field>)`, readers: holderPattern(name), under },
      { what: `the files naming it (where one is built, copied field by field, keyed or read)`, readers: `\\b${name}\\b`, under },
    ],
  };
}

/**
 * A git grep -E pattern for a field typed with a record (`readonly enemyActions?: readonly EnemyActionSpec[];`), not
 * one typed with a member of it (`kind: EnemyActionSpec["kind"]`).
 */
export function holderPattern(name: string): string {
  return `^\\s*(readonly )?[A-Za-z_$][A-Za-z0-9_$]*\\??: .*\\b${name}\\b([^[]|\\[\\]|$)`;
}

/** The field names of holderPattern's lines (`enemyActions` of `  readonly enemyActions?: readonly EnemyActionSpec[];`). */
export function holderFields(lines: readonly string[]): string[] {
  return [...new Set(lines.map((l) => /^\s*(?:readonly )?([A-Za-z_$][A-Za-z0-9_$]*)\??:/.exec(l)?.[1]).filter((f): f is string => !!f))].sort();
}

/**
 * `--record <kind>[:<field>]`'s steps with their files: `grep(pattern, words)` lists the packages files matching a
 * git grep -E pattern (or naming a word, `words`). Unknown kinds throw with the known ones. A `state` or `scheduled`
 * field's writers come first (round 62, the round-60-records-paperwork report point 1: a brief named landing.ts as
 * where a window opens, and actions.ts runActions writes comboWindow): the engine's and the logs' files that assign it
 * (writerPattern), then the steps, then the files naming it. With `lines(pattern, under)` (the matching lines), a
 * `type:<Name>` adds after its holders the code files reading each holder's field by its word (round 73, the
 * round-72-enemy-clock report point 1).
 */
export function recordPath(spec: string, grep: (pattern: string, word: boolean, under?: readonly string[]) => readonly string[], lines?: (pattern: string, under: readonly string[]) => readonly string[]): { readonly about: string; readonly steps: readonly { readonly what: string; readonly files: readonly string[] }[]; readonly field?: { readonly name: string; readonly files: readonly string[]; readonly writers?: readonly string[]; readonly writerDirs?: readonly string[] }; readonly files: readonly string[] } {
  const [kind, given] = spec.split(":", 2) as [string, string | undefined];
  if (kind === "type" && !given) throw new Error(`lead-files --record type: takes a type's name (type:ChainStep)`);
  const path = kind === "type" ? typeRecord(given as string) : RECORD_PATHS[kind];
  if (!path) throw new Error(`lead-files --record ${spec}: no record kind ${kind} (${[...Object.keys(RECORD_PATHS), "type:<Name>"].join(", ")})`);
  // A type's name is the record itself, no field of it.
  const name = kind === "type" ? undefined : given;
  const steps = path.steps.map((s) => ({ what: s.what, files: s.test ? [s.test] : s.decl ? grep(s.decl, false, s.under) : s.readers ? grep(s.readers, false, s.under) : [] }));
  if (kind === "type" && lines) {
    const holders = path.steps[1] as RecordStep;
    const fields = holderFields(lines(holders.readers as string, holders.under ?? ["packages"]));
    if (fields.length) {
      const readers = grep(`\\b(${fields.join("|")})\\b`, false, holders.under).filter((f) => f.endsWith(".ts"));
      steps.splice(2, 0, { what: `the files reading a holder's field (${fields.map((f) => `.${f}`).join(", ")}: where its values are read or converted without naming ${given})`, files: readers });
    }
  }
  const writers = name && path.writerDirs ? grep(writerPattern(name), false, path.writerDirs) : undefined;
  const stepFiles = new Set(steps.flatMap((s) => s.files));
  const named = name ? grep(name, true, path.writerDirs ?? ["packages"]).filter((f) => !path.fieldInSteps || stepFiles.has(f)) : [];
  const field = name ? { name, files: named, ...(writers ? { writers, writerDirs: path.writerDirs } : {}) } : undefined;
  const files = [...new Set([...(writers ?? []), ...steps.flatMap((s, i) => (path.steps[i]?.examples ? [] : s.files)), ...(field?.files ?? [])])];
  const about = path.about.replace("{decl}", steps[0]?.files.join(", ") || "its declaration not found");
  return { about, steps, ...(field ? { field } : {}), files };
}

/** Where a state or scheduled field's writers are looked for: the timeline and the log replay (planning's probes write copies). */
export const WRITER_DIRS = ["packages/engine/src/timeline", "packages/logs/src"] as const;

/**
 * A git grep -E pattern for the lines that write a record field: a spread with it (`{ ...st, field: …}`, its
 * shorthand `{ ...out, field }`), an initial record's line (`  field: {},`), an assignment (`.field =`, `.field[k] =`).
 */
export function writerPattern(field: string): string {
  const f = field.replace(/\$/g, "\\$");
  return [`\\.\\.\\.[A-Za-z_$][A-Za-z0-9_$.]*,[^}]*\\b${f}\\s*[:,}]`, `^\\s*${f}\\s*:\\s*[^ (]`, `\\.${f}(\\[[^]]*\\])?\\s*=[^=>]`].join("|");
}

/**
 * A report's Files line checked against the checkout (round 62, the round-60-lock-team-ab-rules report point 2: a
 * Files line put "the scenario reader" in packages/data, and it lives in packages/cli/src/simulate.ts): per entry (a
 * path, then its parenthesis), a path that doesn't exist (a glob aside), a package named alone, and each name of its
 * parenthesis the named file never mentions while another file declares it, with the files that do (a field the
 * file holds is mentioned there: no flag). `exists(path)` says "file", "dir" or null; `declaring(name)` lists the code
 * files declaring a name; `mentions(path, name)` whether a file names it at all.
 */
export interface FilesLineCheckout {
  readonly exists: (path: string) => "file" | "dir" | null;
  readonly declaring: (name: string) => readonly string[];
  readonly mentions: (path: string, name: string) => boolean;
}

export function filesLineFlags(line: string, { exists, declaring, mentions }: FilesLineCheckout): string[] {
  const entries: string[] = [];
  let depth = 0;
  let cur = "";
  for (const c of line.replace(/^\s*-?\s*\*\*(?:Files|Needs):\*\*\s*/, "")) {
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    if ((c === "," || c === ";") && depth === 0) {
      entries.push(cur);
      cur = "";
    } else cur += c;
  }
  entries.push(cur);
  const flags: string[] = [];
  for (const raw of entries) {
    const entry = raw.trim().replace(/\.$/, "");
    const path = /^`?((?:packages|scripts|tests|docs)\/[\w./@-]*)`?/.exec(entry)?.[1]?.replace(/\/$/, "");
    if (!path || /^\/?[*?[]/.test(entry.slice(entry.indexOf(path) + path.length))) continue;
    const kind = exists(path);
    // A name: a camelCase, PascalCase or CONST_CASE word (a plain lowercase word, `replays`, is too common to place).
    const words = [...new Set([...entry.slice(entry.indexOf(path) + path.length).matchAll(/\b([a-z]+[A-Z][\w$]*|[A-Z][a-z]+[A-Z][\w$]*|[A-Z]{2,}_[A-Z_]+)\b/g)].map((m) => m[1] as string))];
    const where = (w: string) => {
      const d = declaring(w);
      return `${w} is declared in ${d.length ? d.slice(0, 3).join(", ") + (d.length > 3 ? `, … ${d.length - 3} more` : "") : "no code file (a new name?)"}`;
    };
    if (kind === null) flags.push(`${path}: no such file or folder (a new one? say so)${words.length ? `; ${words.map(where).join("; ")}` : ""}`);
    else if (kind === "dir") {
      // A folder of a package names no file (scripts/measure-jobs/, tests/helpers/ are fine: their files are few and alike).
      if (!/^packages\/[^/]+(?:\/src)?$/.test(path)) continue;
      flags.push(`${path}: a package named alone, no file${words.length ? `; ${words.map(where).join("; ")}` : ": name the files (lead-files --command, --record, or a grep for the function)"}`);
    } else if (path.endsWith(".ts")) {
      const elsewhere = words.filter((w) => !mentions(path, w) && declaring(w).length > 0);
      if (elsewhere.length) flags.push(`${path}: ${elsewhere.map(where).join("; ")}`);
    }
  }
  return flags;
}

/** The code files (packages/, scripts/) declaring a name at their top level or as an exported member: git grep -E. */
export function declaringFiles(name: string): string[] {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) return [];
  const pattern = `^\\s*(export\\s+)?(declare\\s+)?(default\\s+)?(async\\s+)?(function\\*?|const|let|class|interface|type|enum)\\s+${name.replace(/\$/g, "\\$")}\\b`;
  const r = spawnSync("git", ["grep", "-l", "-E", "-e", pattern, "--", "packages", "scripts"], { cwd: ROOT, encoding: "utf8" });
  return (r.stdout ?? "").split("\n").filter((f) => f.endsWith(".ts")).sort();
}

/** filesLineFlags over this checkout. */
export function checkFilesLine(line: string): string[] {
  const exists = (p: string): "file" | "dir" | null => {
    if (!existsSync(join(ROOT, p))) return null;
    try {
      readdirSync(join(ROOT, p));
      return "dir";
    } catch {
      return "file";
    }
  };
  const mentions = (p: string, name: string) => new RegExp(`\\b${name.replace(/\$/g, "\\$")}\\b`).test(readFileSync(join(ROOT, p), "utf8"));
  return filesLineFlags(line, { exists, declaring: declaringFiles, mentions });
}

/** recordPath's lines over this checkout (git grep -h -E: the matching lines themselves). */
function packagesLines(pattern: string, under: readonly string[]): string[] {
  const r = spawnSync("git", ["grep", "-h", "-E", "-e", pattern, "--", ...under, ":!scripts/lead-files.ts"], { cwd: ROOT, encoding: "utf8" });
  return (r.stdout ?? "").split("\n").filter(Boolean);
}

/** recordPath's grep over this checkout's packages (git grep -l, -E or -w). */
function packagesGrep(pattern: string, word: boolean, under: readonly string[] = ["packages"]): string[] {
  const r = spawnSync("git", ["grep", "-l", word ? "-w" : "-E", word ? "-F" : "-e", pattern, "--", ...under, ":!scripts/lead-files.ts"], { cwd: ROOT, encoding: "utf8" });
  return (r.stdout ?? "").split("\n").filter(Boolean).sort();
}

function main(argv: string[]): number {
  if (printHelp(argv, import.meta.url)) return 0;
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { ref: { type: "string", default: "main" }, commits: { type: "string", default: "400" }, top: { type: "string", default: "12" }, family: { type: "string" }, split: { type: "string", multiple: true, default: [] }, functions: { type: "boolean", default: false }, command: { type: "string", multiple: true, default: [] }, record: { type: "string", multiple: true, default: [] }, profile: { type: "string" }, "files-line": { type: "string", multiple: true, default: [] } } });
  const split = values.split.map(parseSplit);
  if (values["files-line"].length) {
    for (const line of values["files-line"]) {
      const flags = checkFilesLine(line);
      process.stdout.write(`--files-line ${line}\n${flags.length ? flags.map((f) => `  ! ${f}\n`).join("") : "  every path exists, and every named identifier is its file's\n"}`);
    }
    if (!positionals.length && !values.command.length && !values.record.length && values.profile === undefined) return 0;
  }
  // A package named alone in a split holds no file: the agent's list matches nothing (round 62).
  for (const s of split) for (const f of s.files) if (/^packages\/[^/]+(?:\/src)?\/?$/.test(f)) process.stderr.write(`lead-files: --split ${s.agent}=${f}: a package named alone holds no file of the split; name its files\n`);
  if (values.profile !== undefined) {
    const files = profileFiles(values.profile);
    const s = summarize(files.map(readProfile));
    const top = Number(values.top);
    const src = profileSourceFiles(s, top);
    process.stdout.write(`--profile ${values.profile}: ${files.length} profile(s), ${(s.totalMs / 1000).toFixed(2)} s sampled; the source files of its top ${top} inclusive functions (seconds of the costliest; family):\n`);
    const holder = (f: string) => split.find((x) => x.files.includes(f))?.agent;
    for (const f of src) process.stdout.write(`  ${(f.ms / 1000).toFixed(2).padStart(7)} s  ${f.file}  (${familiesOf(f.file)})${split.length ? `  ${holder(f.file) ?? "NO AGENT HOLDS IT"}` : ""}: ${f.functions.slice(0, 5).join(", ")}${f.functions.length > 5 ? ", …" : ""}\n`);
    const free = src.map((f) => f.file).filter((f) => !holder(f));
    process.stdout.write(`For a speed brief (its files are the profile's: each held, or "may touch with a note"): ${split.length ? mayTouchLine(free) : briefFiles(src.map((f) => f.file))}\n`);
    if (!positionals.length && !values.command.length && !values.record.length) return 0;
  }
  if (values.record.length) {
    for (const spec of values.record) {
      const r = recordPath(spec, packagesGrep, packagesLines);
      process.stdout.write(`--record ${spec}: ${r.about}; the files it passes through on its way to a view:\n`);
      if (r.field?.writers) process.stdout.write(`  the files that write ${r.field.name} (first: where the record is made; an assignment's grep under ${(r.field.writerDirs ?? WRITER_DIRS).join(", ")}): ${r.field.writers.length ? r.field.writers.join(", ") : "none (a new field: the point names its writer)"}\n`);
      for (const s of r.steps) process.stdout.write(`  ${s.what}: ${s.files.length ? s.files.join(", ") : "(none found: its declaration moved? see RECORD_PATHS)"}\n`);
      if (r.field) process.stdout.write(`  the files naming ${r.field.name} now: ${r.field.files.length ? r.field.files.join(", ") : "none (a new field)"}\n`);
      process.stdout.write(`For the brief (the agent building the record holds these, or each is "may touch with a note"; the view's own module beside them): ${briefFiles(r.files)}\n`);
    }
    if (!positionals.length && !values.command.length) return 0;
  }
  if (values.command.length) {
    const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
    const pkgFiles = (pkg: string) => sourceFiles(PACKAGE_SRC[pkg] as string);
    const brief: string[] = [];
    for (const name of values.command) {
      const module = commandModule(name);
      if (!module) throw new Error(`lead-files --command ${name}: no module packages/cli/src/commands/<name>.ts or commands/zmdlogs/<name>.ts`);
      const sources = commandSources(module, read, pkgFiles).filter((s) => !/commands\/(zmdlogs\/)?(subcommand|shared)\.ts$|cli\/src\/command\.ts$/.test(s.file));
      process.stdout.write(`${name}: ${module}; the modules it imports (its work, through the barrels; family):\n`);
      for (const s of sources) process.stdout.write(`  ${s.file}  (${familiesOf(s.file)}): ${s.names.slice(0, 6).join(", ")}${s.names.length > 6 ? `, … ${s.names.length - 6} more` : ""}\n`);
      brief.push(`${name}: ${briefFiles([module, ...sources.filter((s) => !s.file.includes("(barrel")).map((s) => s.file)])}`);
    }
    process.stdout.write(`\nFor the brief (the files, not the command's name):\n${brief.map((l) => `  ${l}`).join("\n")}\n`);
    if (!positionals.length) return 0;
  }
  if (values.family !== undefined) {
    const files = FAMILIES[values.family];
    if (!files) throw new Error(`lead-files: no family ${values.family} (${Object.keys(FAMILIES).join(", ")})`);
    for (const f of files) process.stdout.write(`${f}\n`);
    const byDefault = files.filter((f) => DEFAULTED.includes(f));
    if (byDefault.length) process.stderr.write(`lead-files: by ${FAMILIES_FILE}'s defaults (no line of their own; add one to move them): ${byDefault.join(", ")}\n`);
    return 0;
  }
  if (!positionals.length) {
    process.stderr.write("usage: node scripts/lead-files.ts <term>… [--ref <ref>] [--commits n] [--top n] (--help)\n");
    return 2;
  }
  // Round 64 (the round-63-estella-akekuri report point 2): the kinds of rule the terms' words name, with their homes.
  const kinds = kindsFor(positionals);
  const holder = (f: string) => split.find((x) => x.files.includes(f))?.agent;
  if (kinds.length) {
    process.stdout.write(`The kinds of rule the terms name (${FAMILIES_FILE} \`kinds\`): each kind's home, whatever the history below${split.length ? ", and whose it is in the split" : ""}:\n`);
    for (const k of kinds) process.stdout.write(`  ${k.kind}: ${k.file} ${k.declaration}${split.length ? `  ${holder(k.file) ?? "NO AGENT HOLDS IT"}` : ""}\n`);
    process.stdout.write("\n");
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
      process.stdout.write(`  ${term}: ${free.length ? free.slice(0, Number(values.top)).map(([f, n]) => `${f} ${n}`).join(", ") : "none"}${free.length > Number(values.top) ? `, … ${free.length - Number(values.top)} more` : ""}\n`);
    }
    const unheld = unheldFamilyFiles(split);
    if (unheld.length) process.stdout.write(`\nThe ${ALWAYS_SHARED_FAMILIES.join(" and ")} families' files no agent holds, whatever the terms' history (where a fix for "the log shows a cast or an event the replay lacks" lands): "may touch with a note" in every brief by default:\n  ${briefFiles(unheld)}\n`);
    // Round 50 (the round-49-statuses report point 2): the line every brief carries, ready to paste.
    const free = [...found.values()].flatMap(({ files }) => unclaimedFiles(files, split).slice(0, Number(values.top)).map(([f]) => f));
    const kindFree = kinds.map((k) => k.file).filter((f) => !holder(f));
    process.stdout.write(`\nFor every brief (paste as it is${kindFree.length ? "; the terms' rule kinds' homes included" : ""}):\n  ${mayTouchLine([...kindFree, ...unheld, ...free])}\n`);
    const cli = sharedCliLines(sharedCliModules(split, [...kindFree, ...unheld, ...free]));
    if (cli.length) process.stdout.write(`\n${cli.join("\n")}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
