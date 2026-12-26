// efsim zmdlogs: the log tooling (list, per-hit numbers, raw details, import, the check, buff timing, reactions,
// refresh, scales).

// The logic is @efsim/logs' (reports.ts and the modules it calls); this module checks the arguments and calls it.
// Every view is a module of its own under zmdlogs/ (zmdlogs/subcommand.ts: its usage lines, options, whether it
// replays, its run; listed in zmdlogs/index.ts; since round 40, the backlog-after-round-36 point 1, none is a branch
// here): this module places their usage, lists them as its subcommands (cli.ts parses a view with the shared options
// and its own), reads what every view reads (--assume, --operator, the selection, the test lock) and hands them the
// arguments. A new view: a module there.

import { operatorNamed } from "@efsim/logs";
import { traceReadings, withCurveReading } from "@efsim/engine";
import { parseAssume } from "../assume.ts";
import { command, CommandDone } from "../command.ts";
import { keptMissingLine } from "../measured.ts";
import { cachedWork, cachedWorkLine, lockedRerun, viewLockKind } from "../viewlock.ts";
import { SUBCOMMANDS } from "./zmdlogs/index.ts";
import { sharedOptions } from "./zmdlogs/subcommand.ts";

/**
 * The subcommands that replay the kits (logBuffReplay), so `--assume <id>=<reading>` changes what they show; every one
 * takes it (holds-and-placement report point 2: holds, ramp, bursts, stops and differences didn't, and each needed a
 * code edit the moment after a measure). The others refuse it, but PLACING. A new
 * subcommand goes in one of the two (tests/zmdlogs-cli.test.ts checks every subcommand of the usage is in one): its
 * module's `replaying` puts it there. The names written here are the views moved from this module's branches, kept
 * so the lists print in the same order (a Set keeps the first place).
 */
export const REPLAYING = new Set(["hits", "check", "timing", "bursts", "statuses", "fit-build", "offsets", "replay", "stops", "totals", "stagger", "differences", "groups", "assumed", "boundaries", "clock", "ramp", "clocks", "worldtime", "away", "stack", "followups", ...SUBCOMMANDS.filter((s) => s.replaying).map((s) => s.name)]);
export const NOT_REPLAYING = new Set(["list", "which", "screen", "import", "refresh", "reactions", "placement", "scales", "find-scales", "casts", "instances", "census", "lanes", "ends", "control", "cadence", ...SUBCOMMANDS.filter((s) => !s.replaying).map((s) => s.name)]);
/**
 * Of NOT_REPLAYING, the views that place the casts and take --assume for the readings their placement reads
 * (Subcommand.placement; round 40, the round-39-combo-hold report point 3: casts refused combo-operator-hold, which
 * logcasts.ts placeWith reads).
 */
export const PLACING = new Set(SUBCOMMANDS.filter((s) => s.placement && !s.replaying).map((s) => s.name));

/**
 * The operators of every view's --operator values: each repeatable and a comma list (round 68, the
 * round-67-combo-windows report point 4: `--operator Liino,Laevatain` had been refused after a locked run's queue; an
 * id or name never holds a comma), each by id, name or a unique part (operatorNamed).
 */
export function operatorsOf(data: Parameters<typeof operatorNamed>[0], values: readonly string[]): string[] {
  return values.flatMap((o) => o.split(",")).map((o) => o.trim()).filter((o) => o !== "").map((o) => operatorNamed(data, o));
}

/**
 * The usage lines of a module's view placed where the view's lines stood before it moved (round 35, the
 * backlog-after-round-34 point 1: the usage text the same); the modules not placed so follow zmdlogs' own lines.
 */
const PLACED = new Set<string>();
function usageOf(name: string): string {
  const s = SUBCOMMANDS.find((x) => x.name === name);
  if (!s) throw new Error(`zmdlogs: no subcommand module ${name}`);
  PLACED.add(name);
  return s.usage;
}

export default command({
  name: "zmdlogs",
  usage: `${usageOf("which")}${usageOf("list")}${usageOf("hits")}
${usageOf("screen")}${usageOf("import")}${usageOf("check")}${usageOf("timing")}${usageOf("reactions")}${usageOf("clocks")}${usageOf("placement")}${usageOf("statuses")}${usageOf("bursts")}${usageOf("core")}${usageOf("refresh")}${usageOf("fit-build")}${usageOf("offsets")}${usageOf("scales")}${usageOf("find-scales")}${usageOf("casts")}${usageOf("replay")}${usageOf("stops")}${usageOf("totals")}${usageOf("stagger")}${usageOf("differences")}${usageOf("groups")}${usageOf("assumed")}${usageOf("boundaries")}The log itself (query.ts; no replay of buffs; every view takes ids such as 0c14 and operators by name):
${usageOf("instances")}${usageOf("census")}
${usageOf("lanes")}${usageOf("ends")}${usageOf("stack")}${usageOf("followups")}${usageOf("away")}${usageOf("worldtime")}${usageOf("clock")}
${usageOf("ramp")}${usageOf("control")}${usageOf("cadence")}${SUBCOMMANDS.filter((s) => !PLACED.has(s.name)).map((s) => s.usage).join("")}--assume <id>=<reading> (repeatable) goes with every subcommand that replays the kits (${[...REPLAYING].join(", ")}),
under another reading of a kit's or the engine's open assumption; ${[...PLACING].join(", ")} only the readings the
placement reads (one the run didn't read refused); the others read the log only and refuse it. Their --operator takes
ids or names, repeated or as a comma list (--operator Liino,Laevatain), --from / --to seconds.
Progress lines (a fixture's path, [n/m]) go to stderr: stdout is the view's own (with --json, JSON lines only; add
2>/dev/null where a tool shows both streams together). efsim zmdlogs <view> --help prints that view's lines.
`,
  // What this module reads for every view, and the options modules read without declaring them (--steps, --why,
  // --dropped, --event): node scripts/zmdlogs-move.ts --options lists a view's.
  options: sharedOptions({
    operator: { type: "string", multiple: true, default: [] },
    workers: { type: "string" },
    steps: { type: "string" },
    assume: { type: "string", multiple: true, default: [] },
    all: { type: "boolean", default: false },
    event: { type: "string" },
    "fixtures-from": { type: "string" },
    "no-cache": { type: "boolean", default: false },
    why: { type: "string" },
    dropped: { type: "boolean", default: false },
  }, SUBCOMMANDS),
  // Each module's own options join the parse of its view alone (cli.ts; round 35).
  subcommands: SUBCOMMANDS,
  run: async (ctx) => {
    const { values, args } = ctx;
    const [sub] = args;
    if (sub !== undefined && values.assume.length && !REPLAYING.has(sub) && !PLACING.has(sub)) throw new Error(`zmdlogs ${sub} doesn't replay the kits, so --assume changes nothing there; the subcommands that do: ${[...REPLAYING].join(", ")} (and ${[...PLACING].join(", ")}: the readings the placement reads)`);
    // The readings every replaying view runs under (none: the default replay, the very same call).
    const assume = values.assume.length ? parseAssume(ctx.data(), values.assume) : {};
    // Engine assumption combo-curve: every view's stop lists on the reading's curve, as its replay's timeline.
    const data = () => withCurveReading(ctx.data(), assume);
    const progress = (l: string) => process.stderr.write(l + "\n");
    // Operators by id, name or part of the id (operatorNamed), in every view.
    const operators = operatorsOf(data(), values.operator);
    const selection = { named: args.slice(1), all: values.all, ...(values["fixtures-from"] !== undefined ? { fixturesFrom: values["fixtures-from"] } : {}) };
    // A subcommand of its own module (zmdlogs/): its run with what every view reads.
    const own = SUBCOMMANDS.find((s) => s.name === sub);
    // A view reading measure's kept records (round 44, measured.ts) replays only the logs they lack: the lock goes by those.
    const left = own?.replays ? await own.replays({ values: values as Record<string, unknown>, args: args.slice(1), assume, operators, selection }) : undefined;

    // A replay per log over --all or many fixtures: the run again under the test lock (viewlock.ts, round 35).
    const lockKind = sub !== undefined ? viewLockKind({ sub, replaying: REPLAYING.has(sub), all: values.all, named: args.length - 1, left, cache: !values["no-cache"], workers: values.workers }) : null;
    // Said before it queues for the lock (round 52): the kept records it lacks, and how not to queue.
    const missing = sub !== undefined && lockKind && left !== undefined ? keptMissingLine(sub, left, (values as Record<string, unknown>)["fresh"] === true) : null;
    if (missing) progress(missing);
    if (sub !== undefined && lockKind) {
      const code = await lockedRerun(lockKind, sub, process.argv.slice(2));
      if (code !== null) throw new CommandDone(code);
    }
    // A cached view over many logs (round 50): its work said before the first replay.
    if (sub !== undefined && !lockKind && (values.all || args.length - 1 > 1) && !Object.keys(assume).length) {
      const work = cachedWork({ sub, all: values.all, named: args.slice(1), cache: !values["no-cache"], workers: values.workers });
      if (work && work.total > 1) progress(cachedWorkLine(sub, work, values.workers));
    }
    const run = () => own?.run({ values: values as Record<string, unknown>, args: args.slice(1), data, assume, operators, selection, workers: values.workers, cache: !values["no-cache"], progress, usage: ctx.usage });
    if (own && PLACING.has(own.name) && Object.keys(assume).length) {
      // A placement view: the readings its run read (traced), a given one it didn't read refused.
      const read = new Set<string>();
      const out = await traceReadings((r) => void read.add(r.id), run);
      const unread = Object.entries(assume).filter(([id]) => !read.has(id));
      if (unread.length) throw new Error(`zmdlogs ${own.name} --assume ${unread.map(([id, r]) => `${id}=${r}`).join(", ")}: its run read no such reading, so it changes nothing there; the readings it read: ${[...read].sort().join(", ") || "none"} (the subcommands that replay the kits take every one: ${[...REPLAYING].join(", ")})`);
      return out as string;
    }
    if (own) return run() as string | Promise<string>;
    // No view or an unknown one: the refusal scales, find-scales, refresh, reactions, check and import repeat for too
    // few arguments (each module's `refusal`; the text the run's last branch printed before round 40).
    throw new Error(`zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${ctx.usage}`);
  },
});
