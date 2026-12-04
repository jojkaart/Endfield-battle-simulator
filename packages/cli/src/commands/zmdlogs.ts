// efsim zmdlogs: the log tooling (list, per-hit numbers, raw details, import, the check, buff timing, reactions,
// refresh, scales).

// The logic is @efsim/logs' (reports.ts and the modules it calls); this module checks the arguments and calls it.
// Since round 25 a new view is a module of its own under zmdlogs/ (zmdlogs/subcommand.ts: its usage lines, options,
// whether it replays, its run; listed in zmdlogs/index.ts): this module places their usage, lists them as its
// subcommands (cli.ts parses a view with the shared options and its own) and hands them the arguments. The views
// below are still branches here; each moves there on its own.

import {
  battleIdOf,
  cacheRawDetail,
  cachedRawDetail,
  cachedRawExport,
  cacheRawExport,
  missingEnemyFacts,
  checkReactions,
  checkReport,
  findScalesReport,
  formatReactionCheck,
  importBattle,
  offsetsReport,
  operatorNamed,
  rawDir,
  readDevFixture,
  refreshFromDetail,
  scalesReport,
  readLogFixture,
  severalTargetsLines,
  severalTargetsScreen,
} from "@efsim/logs";
import { readFileSync } from "node:fs";
import { withCurveReading } from "@efsim/engine";
import { parseAssume } from "../assume.ts";
import { command, CommandDone } from "../command.ts";
import { lockedRerun, viewLockKind } from "../viewlock.ts";
import { SUBCOMMANDS } from "./zmdlogs/index.ts";
import { sharedOptions } from "./zmdlogs/subcommand.ts";

/**
 * The subcommands that replay the kits (logBuffReplay), so `--assume <id>=<reading>` changes what they show; every one
 * takes it (holds-and-placement report point 2: holds, ramp, bursts, stops and differences didn't, and each needed a
 * code edit the moment after a measure). The others read the log or the placement only and refuse it. A new
 * subcommand goes in one of the two (tests/zmdlogs-cli.test.ts checks every subcommand of the usage is in one). A
 * view moved into a module keeps its name here, so the lists print in the same order (a Set keeps the first place).
 */
export const REPLAYING = new Set(["hits", "check", "timing", "bursts", "statuses", "fit-build", "offsets", "replay", "stops", "totals", "stagger", "differences", "groups", "assumed", "boundaries", "clock", "ramp", "clocks", "worldtime", "away", "stack", "followups", ...SUBCOMMANDS.filter((s) => s.replaying).map((s) => s.name)]);
export const NOT_REPLAYING = new Set(["list", "which", "screen", "import", "refresh", "reactions", "placement", "scales", "find-scales", "casts", "instances", "census", "lanes", "ends", "control", "cadence", ...SUBCOMMANDS.filter((s) => !s.replaying).map((s) => s.name)]);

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
${usageOf("screen")}  efsim zmdlogs import <battle id>        Turn a ZMDLogs battle into fixtures/pending/zmdlogs-<id>.json
                                          (fixtures/multi-target/ when it hit several enemies), from the cached
                                          detail and export where screen left them (else fetched once, cached),
                                          then print the new log's build-offset screen (a candidate to fit, or to
                                          record as the fixture's openOffsets, before snapshots:update)
                [--enemy-level n]         (default: the stage's, else inferred from total damage on a clear)
                [--detail file] [--export-file file]  Use an already downloaded /api/battles/<id> response / export
                [--dir verified]          Into fixtures/ instead of fixtures/pending/
                [--no-offsets]            Skip the offsets screen (a replay of the new log: seconds to a minute)
                [--note text]             Extra provenance note (repeatable)
  efsim zmdlogs check <fixture.json>      Predict every logged hit and compare (kit buffs from the
                                          replay of the logged casts; where it and the log disagree;
                                          whether it verifies the fixture, matches per operator as
                                          plain / assumed / log-listing fallback, and their strength)
                [--log-buffs]             Kit buffs as the log lists them instead (the check before 2026-10-22)
                [--simulate]              Simulate the logged casts instead and compare each hit with its landing
                                          (crits, enemy HP and effects no kit models from the log)
                [--assume <id>=<reading>] Replay under another reading of a kit's or the engine's open assumption
                                          (e.g. control-immunity=bosses; repeatable; scripts/measure.ts --assume for
                                          every log)
${usageOf("timing")}  efsim zmdlogs reactions <fixture.json>  Replay the kits' inflictions; compare bursts and reactions
${usageOf("clocks")}${usageOf("placement")}${usageOf("statuses")}${usageOf("bursts")}  efsim zmdlogs refresh <fixture.json>    Add what the battle's detail records that an older import lacks
                                          (casts without damage, each hit's Stagger and its credited skill,
                                          buff effects' giver and start): from the raw cache, else fetched
                                          once; writes nothing when the detail's hits differ from the fixture's
                [--detail file]           Use an already downloaded /api/battles/<id> response
${usageOf("fit-build")}${usageOf("offsets")}  efsim zmdlogs scales <fixture> <op>     Multiplier each logged hit of an operator implies
  efsim zmdlogs find-scales <fixture> <op> Skill values (keys) that explain each logged event
${usageOf("casts")}${usageOf("replay")}${usageOf("stops")}${usageOf("totals")}${usageOf("stagger")}${usageOf("differences")}${usageOf("groups")}${usageOf("assumed")}${usageOf("boundaries")}The log itself (query.ts; no replay of buffs; every view takes ids such as 0c14 and operators by name):
${usageOf("instances")}${usageOf("census")}
${usageOf("lanes")}${usageOf("ends")}${usageOf("stack")}${usageOf("followups")}${usageOf("away")}${usageOf("worldtime")}${usageOf("clock")}
${usageOf("ramp")}${usageOf("control")}${usageOf("cadence")}${SUBCOMMANDS.filter((s) => !PLACED.has(s.name)).map((s) => s.usage).join("")}--assume <id>=<reading> (repeatable) goes with every subcommand that replays the kits (${[...REPLAYING].join(", ")}),
under another reading of a kit's or the engine's open assumption; the others read the log or the placement only and
refuse it. Their --operator takes ids or names, --from / --to seconds.
Progress lines (a fixture's path, [n/m]) go to stderr: stdout is the view's own (with --json, JSON lines only; add
2>/dev/null where a tool shows both streams together). efsim zmdlogs <view> --help prints that view's lines.
`,
  options: sharedOptions({

    dir: { type: "string", multiple: true, default: [] },
    operator: { type: "string", multiple: true, default: [] },
    workers: { type: "string" },

    "enemy-level": { type: "string" },
    detail: { type: "string" },
    note: { type: "string", multiple: true, default: [] },
    "log-buffs": { type: "boolean", default: false },
    simulate: { type: "boolean", default: false },

    steps: { type: "string" },
    assume: { type: "string", multiple: true, default: [] },



    all: { type: "boolean", default: false },
    event: { type: "string" },
    "fixtures-from": { type: "string" },
    "no-cache": { type: "boolean", default: false },

    why: { type: "string" },

    dropped: { type: "boolean", default: false },
    "export-file": { type: "string" },
    "no-offsets": { type: "boolean", default: false },

  }, SUBCOMMANDS),
  // Each module's own options join the parse of its view alone (cli.ts; round 35).
  subcommands: SUBCOMMANDS,
  run: async (ctx) => {
    const { values, args } = ctx;
    const [sub, arg, op] = args;
    if (sub !== undefined && values.assume.length && !REPLAYING.has(sub)) throw new Error(`zmdlogs ${sub} doesn't replay the kits, so --assume changes nothing there; the subcommands that do: ${[...REPLAYING].join(", ")}`);
    // The readings every replaying view runs under (none: the default replay, the very same call).
    const assume = values.assume.length ? parseAssume(ctx.data(), values.assume) : {};
    // Engine assumption combo-curve: every view's stop lists on the reading's curve, as its replay's timeline.
    const data = () => withCurveReading(ctx.data(), assume);
    const progress = (l: string) => process.stderr.write(l + "\n");
    // Operators by id, name or part of the id (operatorNamed), in every view.
    const operators = values.operator.map((o) => operatorNamed(data(), o));
    const selection = { named: args.slice(1), all: values.all, ...(values["fixtures-from"] !== undefined ? { fixturesFrom: values["fixtures-from"] } : {}) };
    // A replay per log over --all or many fixtures: the run again under the test lock (viewlock.ts, round 35).
    const lockKind = sub !== undefined ? viewLockKind({ sub, replaying: REPLAYING.has(sub), all: values.all, named: args.length - 1, cache: !values["no-cache"], workers: values.workers }) : null;
    if (sub !== undefined && lockKind) {
      const code = await lockedRerun(lockKind, sub, process.argv.slice(2));
      if (code !== null) throw new CommandDone(code);
    }
    // A subcommand of its own module (zmdlogs/): its run with what every view reads.
    const own = SUBCOMMANDS.find((s) => s.name === sub);
    if (own) return own.run({ values: values as Record<string, unknown>, args: args.slice(1), data, assume, operators, selection, workers: values.workers, cache: !values["no-cache"], progress, usage: ctx.usage });

    // The run's last refusal: an unknown view, and each view below given too few arguments (round 40: each view its
    // own branch, so the move tool takes each).
    const refusal = `zmdlogs takes import <battle id>, check <file>, reactions <file>, refresh <file>, scales <file> <op> or find-scales <file> <op>\n\n${ctx.usage}`;
    if (sub === "scales") {
      if (!arg || !op) throw new Error(refusal);
      const fx = readDevFixture(arg);
      return scalesReport(data(), fx, op);
    }
    if (sub === "find-scales") {
      if (!arg || !op) throw new Error(refusal);
      const fx = readDevFixture(arg);
      return findScalesReport(data(), fx, op);
    }
    if (sub === "refresh") {
      if (args.length !== 2 || !arg) throw new Error(refusal);
      const r = await refreshFromDetail(arg, values.detail !== undefined ? { detailFile: values.detail } : {});
      if (r.fetched) process.stderr.write(`fetched the detail once from zmdlogs.com; cached in ${rawDir()}\n`);
      const parser = r.parserVersion !== undefined ? `; ZMDLogs now parses it with ${r.parserVersion}` : "";
      const kept = r.keptUnquantified ? `; ${r.keptUnquantified} hit(s) keep their unquantified listing (the detail no longer marks it unvalued)` : "";
      return `${arg}: ${r.casts} cast(s), ${r.poise} hit(s) with Stagger; added ${r.added.length ? r.added.join(", ") : "nothing"}${parser}${kept}`;
    }
    if (sub === "reactions") {
      if (args.length !== 2 || !arg) throw new Error(refusal);
      const fx = readDevFixture(arg);
      return formatReactionCheck(checkReactions(data(), fx));
    }
    if (sub === "check") {
      if (args.length !== 2 || !arg) throw new Error(refusal);
      const fx = readDevFixture(arg);
      return checkReport(data(), fx, { logBuffs: values["log-buffs"], simulate: values.simulate, assume });
    }
    // Round 27 (the 1.7 log refresh report point 5): the cached detail and export first (screen leaves them), each
    // fetched once otherwise; a single-target log into fixtures/pending/ (`--dir verified`: fixtures/).
    if (sub === "import") {
      if (args.length !== 2 || !arg) throw new Error(refusal);
      const battleId = battleIdOf(arg);
      const dir = values.dir.length ? values.dir : ["pending"];
      if (dir.length !== 1 || (dir[0] !== "pending" && dir[0] !== "verified")) throw new Error("zmdlogs import --dir takes pending (the default) or verified");
      const detail = values.detail !== undefined ? (JSON.parse(readFileSync(values.detail, "utf8")) as unknown) : cachedRawDetail(battleId);
      const exported = values["export-file"] !== undefined ? (JSON.parse(readFileSync(values["export-file"], "utf8")) as unknown) : cachedRawExport(battleId);
      if (values.detail !== undefined) cacheRawDetail(battleId, detail);
      if (values["export-file"] !== undefined) cacheRawExport(battleId, exported);
      const file = await importBattle(data(), battleId, {
        ...(values["enemy-level"] !== undefined ? { enemyLevel: Number(values["enemy-level"]) } : {}),
        notes: values.note,
        ...(detail !== null ? { detail } : {}),
        ...(exported !== null ? { exported } : {}),
        keepDetail: (d) => cacheRawDetail(battleId, d),
        keepExport: (e) => cacheRawExport(battleId, e),
        dir: dir[0],
      });
      const fetchedNote = [detail === null ? "the detail" : "", exported === null ? "the export" : ""].filter(Boolean);
      // Round 22 (the Estella-Akekuri report point 2): an enemy fact the data lacks stops a replay later, far from here.
      const enemy = (JSON.parse(readFileSync(file, "utf8")) as { enemy: { id: string } }).enemy.id;
      const missing = missingEnemyFacts(data(), enemy);
      const out = [`wrote ${file}${fetchedNote.length ? ` (fetched ${fetchedNote.join(" and ")} once; cached in ${rawDir()})` : " (from the cache: nothing fetched)"}`];
      if (missing.length) out.push(`the enemy ${enemy} lacks in the data: ${missing.join("; ")} (efsim gamedata enemy ${enemy})`);
      // Round 28 (the 1.7 builds report point 4): several targets under one id, from the hits alone, before any check.
      const written = readLogFixture(file);
      out.push(...severalTargetsLines(written, severalTargetsScreen(data(), written)));
      // Round 27 (the 1.7 log refresh report point 1): the new log's offsets screen now, not after a failed snapshots run.
      if (!values["no-offsets"] && !file.includes("/multi-target/")) {
        process.stderr.write(`zmdlogs import: the build-offset screen of the new log (a replay: seconds to a minute; --no-offsets skips it)\n`);
        out.push("", await offsetsReport(data, { named: [file] }, { workers: undefined, cache: false, progress: (l) => process.stderr.write(l + "\n") }));
      }
      out.push("", "Next (docs/accuracy-plan.md \"After import\"): the hold-out draw before any check is read (node scripts/holdout-split.ts draw --seed <n> <new fixtures…>).");
      return out.join("\n");
    }
    throw new Error(refusal);
  },
});
