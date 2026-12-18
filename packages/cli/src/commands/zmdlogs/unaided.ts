// `efsim zmdlogs unaided`: the unaided simulation of logged fights (round 65, agent A; packages/logs/src/unaided.ts):
// the logged presses played as a simulation's rotation, each no earlier than its logged frame, everything else the
// engine's; per fight the presses its gates held or dropped and the damage against the log's, over several fights per
// operator beside the log check's own bias (measure's kept bias records, nothing replayed for them).

import { biasPct, devFixtures, forcedTeammateCounts, keptElsewhere, keptUnaided, keptUnaidedLine, logBuffReplay, operatorNamed, teammateSteps, unaidedWindowLines, UNAIDED_HOLDS, unaidedFightLines, unaidedHitLines, unaidedHitRows, unaidedHoldsLines, unaidedOperatorLines, unaidedAb, unaidedAbLines, unaidedRun, type LogFixture, type UnaidedHolds, type UnaidedRun } from "@efsim/logs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameData } from "@efsim/engine";
import { measuredRecords } from "../../measured.ts";
import { parseAssume } from "../../assume.ts";
import { subcommand } from "./subcommand.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../..");

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs unaided takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs unaided: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

/** The variant `--against…` names: readings run here, or code (a diff, an edits file, a constant) run in a copy. */
type Variant = { readonly kind: "reading"; readonly label: string; readonly readings: Readonly<Record<string, string>> } | { readonly kind: "code"; readonly label: string };

/** What the --against options name, or null; a reading and code at once are refused (one kind a run). */
function variantOf(data: GameData, values: { readonly against: string[]; readonly "against-patch": string[]; readonly "against-edits": string[]; readonly "against-set": string[] }): Variant | null {
  const code = [...values["against-patch"].map((p) => `--against-patch ${p}`), ...values["against-edits"].map((p) => `--against-edits ${p}`), ...values["against-set"].map((p) => `--against-set ${p}`)];
  if (values.against.length && code.length) throw new Error("zmdlogs unaided: --against (a reading) or --against-patch/-edits/-set (code), not both: one kind a run");
  if (values.against.length) return { kind: "reading", label: values.against.join(", "), readings: parseAssume(data, values.against) };
  return code.length ? { kind: "code", label: code.join(", ") } : null;
}

/** The fights' unaided runs under these readings, in-process (a reading's side of --against). */
function readingRuns(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], assume: Readonly<Record<string, string>>, strict: boolean, holds: UnaidedHolds, progress: (line: string) => void): UnaidedRun[] {
  return logs.map(({ short, fx }, i) => {
    progress(`unaided --against: ${short} (${i + 1}/${logs.length})`);
    return unaidedRun(data, short, fx, { assume, topUp: !strict, holds });
  });
}

/** The fights' unaided runs at the working tree with the code variant (scripts/unaided-at.ts: a copy under scratch/at/, removed after). */
function codeRuns(shorts: readonly string[], values: { readonly "against-patch": string[]; readonly "against-edits": string[]; readonly "against-set": string[]; readonly strict: boolean }, assume: Readonly<Record<string, string>>, holds: UnaidedHolds, progress: (line: string) => void): UnaidedRun[] {
  const own = [...values["against-patch"].flatMap((p) => ["--patch", resolve(p)]), ...values["against-edits"].flatMap((p) => ["--edits", resolve(p)]), ...values["against-set"].flatMap((p) => ["--set", p])];
  const rest = [...shorts, ...Object.entries(assume).flatMap(([k, v]) => ["--assume", `${k}=${v}`]), "--holds", holds, ...(values.strict ? ["--strict"] : [])];
  progress(`unaided --against: the variant's ${shorts.length} fight(s) in a copy of the working tree (scripts/unaided-at.ts)`);
  const r = spawnSync(process.execPath, [join(ROOT, "scripts", "unaided-at.ts"), ...own, "--", ...rest], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "inherit"] });
  if (r.status !== 0) throw new Error(`zmdlogs unaided --against: scripts/unaided-at.ts failed (exit ${r.status}): its lines above`);
  return r.stdout.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as UnaidedRun);
}

export default subcommand({
  name: "unaided",
  replaying: true,
  usage: `  efsim zmdlogs unaided <fixture…|--all>  The unaided simulation of logged fights: the presses the log check's
                                          replay made, played as a rotation (each no earlier than its logged frame,
                                          per operator in order, the attack input's chain presses before a logged
                                          step), everything else the engine's (cooldowns, SP, energy, combo windows
                                          and their queue, cast locks, buffs, expected crits, teammates' own
                                          attacks); per fight and operator the damage against the log's, the
                                          presses a gate held (and how long) or dropped by gate (cooldown, lock, sp,
                                          energy, window, queue, control, other), the presses' drift; over several
                                          fights per operator the mean, median and mean |error|, per damage kind,
                                          and the log check's mean bias in the same fights beside it (measure's
                                          kept bias records: --kept-from's, else this code's, else the nearest
                                          commit's; seconds per log, --all under the lock in the background);
                                          beside each teammate line of a replayed fight the forced run's count
                                          (teammatesteps.ts: the log's presses at their frames, the model's steps
                                          against the log's in the log's free time), and the held combos by what
                                          opened the check's window (openerClass)
                [--operator <op>[,<op>…]] [--presses] [--json]  Only these operators (repeatable) / each held or dropped press with
                                          its gate in words / each fight's record as a JSON line (UnaidedRun)
                [--fights]                With several fights: each fight's lines too
                [--check-from <ref>]      The log check's bias from the records measure kept at that commit
                [--kept-from <ref>] [--fresh]  The runs measure kept at that commit's code (\`measure --unaided\`;
                                          nothing replayed, no lock; a log it kept none for is left out); without
                                          it the runs kept at this code are read and the rest replayed (--fresh:
                                          every log replayed). Not with --hits or several --holds
                [--hits [--from s] [--to s]]  One fixture: per logged hit (of --operator, in the window) the log
                                          check's landing and the unaided run's nearest landing of the same skill
                                          and hit (s, value), the zones and the modifiers only one side has (or at
                                          another value), then the modifiers by how many hits each side lacks them
                                          at (--json: a record each, UnaidedHitRow)
                [--windows <op>]          One fixture: the operator's combo windows in the simulation (the openings
                                          its states showed at the presses), and per combo a window or the queue
                                          held or dropped: its fate, the log check's window (stretch, the opening
                                          it read), the simulation's window at its frame, and the check's opener
                                          followed back in the simulation, press by press (--json: a record each,
                                          UnaidedWindowCombo)
                [--holds <h>[,<h>…]]    The log's clock holds the simulation applies: none; pauses (the default:
                                          the fixture's whole-game pauses, every clock held); hidden (the pauses and
                                          the log check's hidden holds on the world's clock, engine assumption
                                          hidden-holds' placement: a simulation makes none). Several: every fight
                                          run under each (one replay), the per-operator mean errors side by side
                [--strict]                Drop an ultimate whose energy (or a press whose SP) the simulation lacks
                                          by its operator's next press; by default it is topped up at its logged
                                          frame and counted (the gate's "topped up (n short)"), so one short bar
                                          doesn't take the ultimate's damage and what it enables with it
                [--against <id>=<r>[,…]] [--against-patch <diff>] [--against-edits <file>] [--against-set <file>:<CONST>=<v>]
                                          The same fights under a reading (in-process) or a code variant (the working
                                          tree with the diff, the edits file or the constant, in a copy under
                                          scratch/at/ removed after: scripts/unaided-at.ts) beside the plain runs
                                          (--kept-from's or this code's): per fight the error before → after, per
                                          operator mean, median and mean |·| before → after, the presses held and
                                          dropped by gate, the presses whose start or gate moved (--presses lists
                                          them; --json: one UnaidedAb record, packages/logs unaidedab.ts). One kind
                                          a run (several --against-patch/-edits/-set: all applied together)
`,
  options: {
    presses: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    fights: { type: "boolean", default: false },
    "check-from": { type: "string" },
    "kept-from": { type: "string" },
    fresh: { type: "boolean", default: false },
    strict: { type: "boolean", default: false },
    holds: { type: "string" },
    hits: { type: "boolean", default: false },
    // As `zmdlogs replay --windows` declares it (one name, the options are parsed together); this view takes one.
    windows: { type: "string", multiple: true, default: [] },
    from: { type: "string" },
    to: { type: "string" },
    against: { type: "string", multiple: true, default: [] },
    "against-patch": { type: "string", multiple: true, default: [] },
    "against-edits": { type: "string", multiple: true, default: [] },
    "against-set": { type: "string", multiple: true, default: [] },
  },
  // Round 68 (the round-67-teammates report point 3): the runs measure --unaided kept (keptUnaided) replay nothing.
  replays: async ({ values, args, assume, operators, selection }) => {
    const files = selected(args, selection.all === true, operators).map((d) => d.file);
    if (values.hits || (values.holds ?? "").includes(",")) return files.length;
    // --against…: the variant side replays every fight (a code variant in its copy), beside the plain side.
    const variant = values.against.length + values["against-patch"].length + values["against-edits"].length + values["against-set"].length > 0 ? files.length : 0;
    if (values["kept-from"] !== undefined) return variant;
    if (variant) return variant + (values.fresh ? files.length : keptUnaided(files, assume, { holds: values.holds, strict: values.strict }).missing.length);
    return values.fresh ? files.length : keptUnaided(files, assume, { holds: values.holds, strict: values.strict }).missing.length;
  },
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    let logs = selected(args, selection.all === true, operators);
    if (values.fresh && values["kept-from"] !== undefined) throw new Error("zmdlogs unaided: --fresh or --kept-from, not both");
    if ((values.from !== undefined || values.to !== undefined) && !values.hits) throw new Error("zmdlogs unaided --from and --to go with --hits");
    const holdsList = (values.holds ?? "pauses").split(",").map((h) => h.trim()) as UnaidedHolds[];
    for (const h of holdsList) if (!UNAIDED_HOLDS.includes(h)) throw new Error(`zmdlogs unaided --holds takes ${UNAIDED_HOLDS.join(", ")} (comma-separated for several), not ${h}`);
    if (holdsList.length > 1 && (values.hits || values.json || values.fights || values.presses)) throw new Error("zmdlogs unaided --holds with several values prints the per-operator table alone (no --hits, --json, --fights or --presses)");
    const holds = holdsList[0] as UnaidedHolds;
    if ((values["kept-from"] !== undefined || values.fresh) && (values.hits || holdsList.length > 1)) throw new Error("zmdlogs unaided --kept-from and --fresh read the plain runs: not with --hits or several --holds");
    const variant = variantOf(data(), values);
    if (variant && (values.hits || values.windows.length || holdsList.length > 1 || values.fights)) throw new Error("zmdlogs unaided --against… pairs the plain runs with the variant's: not with --hits, --windows, --fights or several --holds");
    // Round 66 (the round-65-unaided report point 4): one fight's hits, both engine landings side by side.
    if (values.hits) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all) throw new Error("zmdlogs unaided --hits takes one fixture (an id such as 3f78; --operator, --from s, --to s narrow it)");
      const ms = (v: string | undefined, what: string) => {
        if (v === undefined) return undefined;
        const x = Number(v);
        if (!Number.isFinite(x)) throw new Error(`zmdlogs unaided --${what} takes seconds`);
        return x * 1000;
      };
      const [from, to] = [ms(values.from, "from"), ms(values.to, "to")];
      progress(`unaided --hits: ${one.short}`);
      const rows = unaidedHitRows(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), operators, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}), topUp: !values.strict, holds });
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedHitLines(data(), rows).join("\n");
    }
    // Round 68 (the round-67-combo-windows report point 2): why the simulation itself shut a window, one fight.
    const windows = values.windows as string[];
    if (windows.length) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all || windows.length > 1) throw new Error("zmdlogs unaided --windows takes one fixture and one operator (an id such as 3f78; --windows Liino)");
      const watch = operatorNamed(data(), windows[0] as string);
      if (!one.fx.team.some((b) => b.operator === watch)) throw new Error(`zmdlogs unaided --windows: ${windows[0]} isn't in ${one.short}'s team`);
      progress(`unaided --windows: ${one.short}`);
      const run = unaidedRun(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), topUp: !values.strict, holds, watch });
      return values.json ? (run.windows?.combos ?? []).map((c) => JSON.stringify(c)).join("\n") : unaidedWindowLines(data(), run).join("\n");
    }
    if (holdsList.length > 1) {
      // Round 67: every fight under each hold choice, one replay each, the per-operator errors side by side.
      const by = new Map<UnaidedHolds, UnaidedRun[]>(holdsList.map((h) => [h, []]));
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --holds ${holdsList.join(",")}: ${short} (${++k}/${logs.length})`);
        const replay = logBuffReplay(data(), fx, Object.keys(assume).length ? { assume } : {});
        for (const h of holdsList) by.get(h)?.push(unaidedRun(data(), short, fx, { ...(Object.keys(assume).length ? { assume } : {}), replay, topUp: !values.strict, holds: h }));
      }
      return unaidedHoldsLines(data(), by, { operators }).join("\n");
    }
    // The runs measure kept (measure --unaided): a commit's (--kept-from, the rest left out) or this code's (the rest replayed).
    const keptFrom = values["kept-from"];
    const { kept } = values.fresh ? { kept: new Map<string, UnaidedRun>() } : keptUnaided(logs.map((d) => d.file), assume, { holds, strict: values.strict, ...(keptFrom !== undefined ? { from: keptFrom } : {}) });
    if (!values.fresh && (kept.size || keptFrom !== undefined)) progress(keptUnaidedLine(kept.size, logs.length, keptFrom));
    if (keptFrom !== undefined) logs = logs.filter((d) => kept.has(d.file));
    const runs: UnaidedRun[] = [];
    let n = 0;
    for (const { file, short, fx } of logs) {
      // A kept run (measure's unaided job) carries no forced teammate count: its teammate lines go without one.
      const k = kept.get(file);
      if (k) {
        runs.push(k);
        continue;
      }
      progress(`unaided: ${short} (${++n}/${logs.length - kept.size})`);
      const readings = Object.keys(assume).length ? { assume } : {};
      const replay = logBuffReplay(data(), fx, readings);
      const run = unaidedRun(data(), short, fx, { ...readings, replay, topUp: !values.strict, holds });
      // Round 68 (the round-67-teammates report point 2): the teammate model's own count beside the run's, from the
      // forced run on the same replay (teammatesteps.ts; about a tenth more time).
      runs.push(variant ? run : { ...run, forcedTeammates: forcedTeammateCounts(teammateSteps(data(), short, fx, { ...readings, replay })) });
    }
    // Round 70 (the round-69-team-chains report point 1): the same fights under a reading or a code variant, paired.
    if (variant) {
      const after = variant.kind === "reading" ? readingRuns(data(), logs, { ...assume, ...variant.readings }, values.strict, holds, progress) : codeRuns(logs.map((d) => d.short), values, assume, holds, progress);
      const ab = unaidedAb(variant.label, runs, after);
      return values.json ? JSON.stringify(ab) : unaidedAbLines(data(), ab, { presses: values.presses, operators }).join("\n");
    }
    if (values.json) return runs.map((r) => JSON.stringify(r)).join("\n");
    const fights = logs.length === 1 || values.fights ? runs.flatMap((r) => [...unaidedFightLines(data(), r, { presses: values.presses, operators }), ""]) : [];
    if (logs.length === 1) return fights.join("\n");
    // The log check's own per-operator bias in the same fights, from measure's kept records (no replay).
    const files = logs.map((d) => d.file);
    // --kept-from's commit first: a measure --unaided there kept its bias records too.
    const from = values["check-from"] ?? keptFrom ?? keptElsewhere("bias", files, assume)?.commit;
    const check = new Map<string, { mean: number; fights: number }>();
    if (from !== undefined) {
      const { kept } = measuredRecords("bias", files, assume, { keptFrom: from, quiet: true });
      const sums = new Map<string, number[]>();
      const runOf = new Map(logs.map((d, i) => [d.file, runs[i] as UnaidedRun]));
      for (const [file, rows] of kept) {
        if (runOf.get(file)?.several) continue;
        for (const row of rows) {
          const p = biasPct(row.all);
          if (p !== null) sums.set(row.operator, [...(sums.get(row.operator) ?? []), p]);
        }
      }
      for (const [op, xs] of sums) check.set(op, { mean: xs.reduce((a, b) => a + b, 0) / xs.length, fights: xs.length });
      progress(`unaided: the log check's bias from measure's records kept at ${from} (${kept.size} of ${files.length} logs)`);
    } else progress("unaided: no kept bias records at this code or a recent commit (`npm run measure` keeps them): no check column");
    return [...fights, ...unaidedOperatorLines(data(), runs, { check, operators })].join("\n");
  },
});
