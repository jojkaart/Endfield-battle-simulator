// efsim repair: an example timeline that stops playing after an engine timing change (an EngineError: a step that
// can't start where it stands), fixed the way the gear ascent fixes a rotation for a new loadout (gear.ts
// repairRotation): each failing step tried as its other variants at the same time, then moved to the first later start
// that works, else dropped; the file rewritten with only its rotation changed (round-4 friction: two examples needed a
// hand-written repair script after buff-in-stop; the Haste round wrote frames where the file wants seconds).
//
// Round 48 (the round-47-combo-windows report point 1: one step's start moved, Perlica's combo found its window
// sooner, and the repair moved 16 steps and dropped 9 where setting that one `at` was enough): with `--against <ref>`
// each step's start at that commit's code (scripts/probes/timing/step-starts.ts through scripts/at-commit.ts --run) is
// tried first, one step at a time, earliest first, on each step whose start moved (or that fails here); the first that
// plays is the repair, else the usual one. `--assume` (point 2) runs it under another reading.
//
// Round 56 (the round-55-combo-order report point 1: an order rule, combo-queue `queue`, needs a step pressed before
// another, which later starts and drops can't do): `--reorder` searches reorders first (gear.ts reorderRotation) and
// keeps them where they beat the usual repair; `--priority` tries every combo priority order of the team.
//
// Round 140 (the round-134-a-field-s-hidden-readers report point 1: two repaired examples stood 5 and 15% below what
// a probe of round 106 wrote down from their rule lists in seconds): a scenario with rule lists has them played too, and
// the better timeline is kept (fromLists).

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EngineError, FPS, apply, createContext, init, playRules, simulate, type GameData, type TimelineScenario } from "@efsim/engine";
import { parseAssume, underAssume } from "../assume.ts";
import { command } from "../command.ts";
import { num, signedPct } from "../format.ts";
import { reorderRotation, repairRotation, type RepairedRotation, type ReorderMove } from "../gear.ts";
import { addPropertyEdit, applyEdits, parseSpans, prop } from "../jsonEdit.ts";
import { readRules } from "../rules.ts";
import { readScenario, refScenario, scenarioFile } from "../simulate.ts";

const sec = (frames: number) => +(frames / FPS).toFixed(4);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

/**
 * Each rotation step's cast start (frame) at this code, null from the first step that can't start (its EngineError's
 * message in `error`). scripts/probes/timing/step-starts.ts is the same loop, run at another commit's code.
 */
export function stepStarts(data: GameData, scenario: TimelineScenario): { readonly starts: readonly (number | null)[]; readonly error?: string } {
  const ctx = createContext(data, scenario);
  let state = init(ctx);
  const starts: (number | null)[] = [];
  for (const [i, action] of scenario.rotation.entries()) {
    try {
      const before = state.casts.length;
      state = apply(ctx, state, action);
      starts.push(state.casts.slice(before).filter((c) => !c.teammate && c.operator === action.operator).at(-1)?.frame ?? null);
    } catch (e) {
      if (!(e instanceof EngineError)) throw e;
      return { starts: [...starts, ...scenario.rotation.slice(i).map(() => null)], error: e.message };
    }
  }
  return { starts };
}

/** Each step's start at `ref`'s code (step-starts.ts run there by scripts/at-commit.ts --run; its tree under scratch/at/). */
export function startsAt(ref: string, file: string, assume: readonly string[] = []): readonly (number | null)[] {
  const probe = join(ROOT, "scripts/probes/timing/step-starts.ts");
  const args = [join(ROOT, "scripts/at-commit.ts"), ref, "--run", probe, "--", resolve(file), ...assume.flatMap((a) => ["--assume", a])];
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  const line = (r.stdout ?? "").split("\n").filter((l) => l.startsWith('{"starts"')).at(-1);
  if (r.status !== 0 || !line) throw new Error(`repair --against ${ref}: step-starts.ts failed there: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-4).join("\n")}`);
  return (JSON.parse(line) as { starts: (number | null)[] }).starts;
}

/** The first single step set to its start at the other code (`against`) that makes the scenario play: earliest first, each step whose start differs here or that fails here; null where none does. */
export function againstRepair(data: GameData, scenario: TimelineScenario, against: readonly (number | null)[]): { readonly index: number; readonly to: number; readonly from: number | null; readonly rotation: TimelineScenario["rotation"] } | null {
  if (against.length !== scenario.rotation.length) throw new Error(`repair --against: the rotation has ${scenario.rotation.length} steps here and ${against.length} there`);
  const here = stepStarts(data, scenario);
  const failing = here.starts.findIndex((s) => s === null);
  const last = here.error === undefined ? scenario.rotation.length - 1 : failing;
  for (let i = 0; i <= last; i++) {
    const to = against[i];
    const from = here.starts[i] ?? null;
    if (to === null || to === undefined || from === to) continue;
    const rotation = scenario.rotation.map((s, j) => (j === i ? { ...s, at: to } : s));
    try {
      simulate(data, { ...scenario, rotation });
      return { index: i, to, from, rotation };
    } catch (e) {
      if (!(e instanceof EngineError)) throw e;
    }
  }
  return null;
}

/**
 * A scenario file's text with its rotation replaced by `rotation` (frames → seconds), one step per line at the file's
 * indentation. Steps kept unmoved keep their own text when the file's rotation maps one to one onto the scenario's (no
 * `repeat`); moved steps get their new `at`.
 */
export function withRotation(text: string, scenario: TimelineScenario, fixed: RepairedRotation): string {
  const root = parseSpans(text);
  const node = prop(root, "rotation");
  if (!node || node.kind !== "array") throw new Error("the scenario file has no rotation array");
  const items = node.items.map((it) => text.slice(it.span.start, it.span.end));
  const oneToOne = items.length === scenario.rotation.length && !items.some((t) => /"repeat"\s*:/.test(t));
  const first = node.items[0];
  const indent = first ? text.slice(text.lastIndexOf("\n", first.span.start - 1) + 1, first.span.start) : "    ";
  const closing = text.slice(text.lastIndexOf("\n", node.span.end - 1) + 1, node.span.end - 1);
  // The kept steps in the order they were played: an unmoved one is the scenario's own step (its text kept), a moved one
  // a copy with its new start (and variant).
  const line = (x: TimelineScenario["rotation"][number]): string => {
    const i = scenario.rotation.indexOf(x);
    if (i >= 0 && oneToOne) return items[i] as string;
    return `{ "operator": ${JSON.stringify(x.operator)}, "skill": ${JSON.stringify(x.skill)}${x.at !== undefined ? `, "at": ${sec(x.at)}` : ""} }`;
  };
  const body = fixed.rotation.map((x) => `${indent}${line(x)}`).join(",\n");
  return applyEdits(text, [{ start: node.span.start, end: node.span.end, text: `[\n${body}\n${closing}]` }]);
}

/** The rule lists of a scenario's team, by their names: beside it and in variants/, for any player and either start. */
export function listsOf(file: string): string[] {
  const team = basename(file).replace(/(-zero)?\.scenario\.json$/, "");
  return [dirname(file), join(dirname(file), "variants")].filter(existsSync).flatMap((dir) =>
    readdirSync(dir).filter((f) => f.startsWith(team) && /^(-casual|-precise)?(-stronger)?\.rules\.json$/.test(f.slice(team.length))).sort().map((f) => join(dir, f)));
}

/** The seeds and reactions each list is played with, and what a list's timeline has to gain on one that plays. */
const LIST_SEEDS = 16;
const LIST_REACTIONS = [0, 0.1, 0.3];
const LIST_GAIN = 0.01;

/** The best timeline written down from runs of the lists on the scenario's own fight: what each run pressed, simulated. */
export function fromLists(data: GameData, scenario: TimelineScenario, lists: readonly string[]): { readonly total: number; readonly rotation: TimelineScenario["rotation"]; readonly from: string } | undefined {
  let best: ReturnType<typeof fromLists>;
  for (const path of lists) {
    const list = readRules(path, data, scenario.team);
    for (const reactionSeconds of LIST_REACTIONS) {
      for (let seed = 1001; seed < 1001 + LIST_SEEDS; seed++) {
        const { rotation } = playRules(data, scenario, list, { seed, reactionSeconds });
        try {
          const { total } = simulate(data, { ...scenario, rotation });
          if (total > (best?.total ?? 0)) best = { total, rotation, from: `${basename(path)}, seed ${seed}, reaction ${reactionSeconds} s` };
        } catch (e) {
          if (!(e instanceof EngineError)) throw e;
        }
      }
    }
  }
  return best;
}

/** repairScenario's options: the file to write, the readings to run under, the other code's starts (startsAt) and its name, the reorders' search (reorderRotation). */
export interface RepairOptions {
  readonly out?: string;
  readonly assume?: Readonly<Record<string, string>>;
  readonly against?: { readonly ref: string; readonly starts: readonly (number | null)[] };
  readonly reorder?: { readonly depth?: number; readonly repairs?: number };
}

/** A reorder's line: what moved where (step numbers the file's, from 1). */
function reorderLine(r: ReorderMove, step: (i: number) => string): string {
  const untimed = r.untimed ? `, untimed${r.at !== undefined ? `: at ${sec(r.at)} s` : ""}` : "";
  const other = r.other as number;
  if (r.kind === "later") return `  later   ${step(r.index)} → after ${step(other)}`;
  if (r.kind === "before") return `  before  ${step(other)} → before ${step(r.index)}${untimed}`;
  if (r.kind === "earlier") return `  earlier ${step(r.index)} → before ${step(other)}${untimed}`;
  return `  dropped ${step(r.index)}: the best move there`;
}

/**
 * `efsim repair --priority`: the scenario under every combo priority order of its team (scenario.comboPriority; at most
 * 24), each order's total or the first step it can't start, best first; with `out`, the best order that plays written as
 * the file's comboPriority where it beats the file's own (round 55: si-laevatain-liino-gilberta needed one, found by a
 * scratch script over all six orders; the round-55-combo-order report point 1).
 */
export function priorityView(data: GameData, file: string, opts: { readonly out?: string; readonly assume?: Readonly<Record<string, string>> } = {}): string {
  const scenario = underAssume(readScenario(file), opts.assume ?? {});
  const name = (op: string) => data.operators[op]?.name ?? op;
  const ops = scenario.team.map((b) => b.operator);
  const perms = (xs: readonly string[]): string[][] => (xs.length <= 1 ? [[...xs]] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
  const totalOf = (s: TimelineScenario): number | string => {
    const r = stepStarts(data, s);
    if (r.error === undefined) return simulate(data, s).total;
    const i = r.starts.findIndex((x) => x === null);
    const a = s.rotation[i] as TimelineScenario["rotation"][number];
    return `doesn't play from step ${i + 1} (${name(a.operator)} ${a.skill}${a.at !== undefined ? ` at ${sec(a.at)} s` : ""})`;
  };
  const own = totalOf(scenario);
  const rows = perms(ops).map((order) => ({ order, total: totalOf({ ...scenario, comboPriority: order }) }));
  rows.sort((a, b) => (typeof b.total === "number" ? b.total : -Infinity) - (typeof a.total === "number" ? a.total : -Infinity));
  const said = (t: number | string) => (typeof t === "number" ? num(Math.round(t), 0) : t);
  const lines = [
    `${file}: ${scenario.comboPriority ? `its combo priority ${scenario.comboPriority.map(name).join(" > ")}` : "no combo priority (team order)"}: ${said(own)}. Each order of its team (a tie between icons up on one frame fires the earlier first):`,
    ...rows.map((r) => `  ${r.order.map(name).join(" > ")}: ${said(r.total)}`),
  ];
  const best = rows[0];
  if (opts.out && best && typeof best.total === "number" && (typeof own !== "number" || best.total > own)) {
    const text = readFileSync(file, "utf8");
    const root = parseSpans(text);
    const value = JSON.stringify(best.order);
    const node = prop(root, "comboPriority");
    writeFileSync(opts.out, applyEdits(text, [node ? { start: node.span.start, end: node.span.end, text: value } : addPropertyEdit(text, root, "team", "comboPriority", value)]));
    const check = simulate(data, underAssume(readScenario(opts.out), opts.assume ?? {})).total;
    lines.push(`Wrote ${opts.out} with comboPriority ${value}; it plays: total ${num(Math.round(check), 0)}. Then \`npm run snapshots:update\` for the examples' snapshot.`);
  } else if (opts.out) lines.push(`Nothing written: no order plays better than the file's own.`);
  return lines.join("\n");
}

/** `efsim repair`: what the repair moved and dropped, the totals, and (with `out`) the file written. */
export function repairScenario(data: GameData, file: string, opts: RepairOptions | string = {}): string {
  const { out, assume = {}, against, reorder } = typeof opts === "string" ? ({ out: opts } as RepairOptions) : opts;
  const scenario = underAssume(readScenario(file), assume);
  const name = (op: string) => data.operators[op]?.name ?? op;
  let before: number | null;
  try {
    before = simulate(data, scenario).total;
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    before = null;
  }
  const step = (i: number, s: TimelineScenario["rotation"][number]) => `step ${i + 1} (${name(s.operator)} ${s.skill}${s.at !== undefined ? ` at ${sec(s.at)} s` : ""})`;
  const one = before === null && against ? againstRepair(data, scenario, against.starts) : null;
  const usual = (): RepairedRotation => repairRotation(data, scenario, { variants: true });
  // --reorder: the reorders' search (reorderRotation), kept where it beats the usual repair.
  const reordered = !one && before === null && reorder ? reorderRotation(data, scenario, reorder) : undefined;
  const plain = reordered ? usual() : undefined;
  const plainTotal = plain ? simulate(data, { ...scenario, rotation: plain.rotation }).total : undefined;
  const reorderTotal = reordered ? simulate(data, { ...scenario, rotation: reordered.rotation }).total : undefined;
  const win = reordered && reorderTotal !== undefined && plainTotal !== undefined && reorderTotal > plainTotal ? reordered : undefined;
  const fixed: RepairedRotation = one
    ? { rotation: one.rotation, moved: [{ index: one.index, step: scenario.rotation[one.index] as TimelineScenario["rotation"][number], to: one.to, played: one.rotation[one.index] as TimelineScenario["rotation"][number] }], dropped: [], over: false }
    : win
      ? win
      : (plain ?? usual());
  const asItIs = !fixed.moved.length && !fixed.dropped.length && !win;
  const after = simulate(data, { ...scenario, rotation: fixed.rotation }).total;
  // A scenario without a rotation is one its lists play alone.
  const listed = scenario.rotation.length ? fromLists(data, scenario, listsOf(file)) : undefined;
  const better = listed && listed.total > after * (before === null ? 1 : 1 + LIST_GAIN) ? listed : undefined;
  const listLine = listed ? [`  ${better ? "taken instead" : "not taken"}: the best run of its rule lists deals ${num(Math.round(listed.total), 0)} (${signedPct(listed.total / after - 1)}; ${listed.from})`] : [];
  if (asItIs && !better) return [`${file}: plays as it is${before !== null ? ` (total ${num(Math.round(before), 0)})` : ""}; nothing to repair.`, ...listLine].join("\n");
  const fromReorder = new Set(win ? win.reorders.filter((r) => r.kind === "drop").map((r) => r.index) : []);
  const stepAt = (i: number) => step(i, scenario.rotation[i] as TimelineScenario["rotation"][number]);
  const lines = asItIs
    ? [`${file}: plays as it is (total ${num(Math.round(after), 0)}).`]
    : win
    ? [
        `${file}: doesn't play (an EngineError); reordered: ${win.reorders.length} reorder(s), then ${fixed.moved.length} step(s) moved, ${fixed.dropped.length - fromReorder.size} dropped; total ${num(Math.round(after), 0)} (the usual repair ${num(Math.round(plainTotal ?? 0), 0)}).`,
        ...win.reorders.map((r) => reorderLine(r, stepAt)),
        ...fixed.moved.map((m) => `  moved   ${step(m.index, m.step)} → ${m.as ? `as ${m.as} ` : ""}at ${sec(m.to)} s`),
        ...fixed.dropped.filter((d) => !fromReorder.has(d.index)).map((d) => `  dropped ${step(d.index, d.step)}: no later start within 15 s works`),
      ]
    : one
    ? [
        `${file}: doesn't play (an EngineError); repaired against ${against?.ref}: one step set to its start there; total ${num(Math.round(after), 0)}.`,
        `  set     ${step(one.index, scenario.rotation[one.index] as TimelineScenario["rotation"][number])} → at ${sec(one.to)} s (here it ${one.from === null ? "can't start" : `started at ${sec(one.from)} s`})`,
      ]
    : [
        `${file}: ${before === null ? "doesn't play (an EngineError)" : `plays (total ${num(Math.round(before), 0)}) but some steps don't start where they stand`}; repaired: ${fixed.moved.length} step(s) moved, ${fixed.dropped.length} dropped; total ${num(Math.round(after), 0)}.`,
        ...(against && before === null ? [`  (no single step set to its start at ${against.ref} plays: the usual repair)`] : []),
        ...(reordered && reorderTotal !== undefined ? [`  (the reorders' best, ${num(Math.round(reorderTotal), 0)}, doesn't beat the usual repair)`] : []),
        ...fixed.moved.map((m) => `  moved   ${step(m.index, m.step)} → ${m.as ? `as ${m.as} ` : ""}at ${sec(m.to)} s`),
        ...fixed.dropped.map((d) => `  dropped ${step(d.index, d.step)}: no later start within 15 s works`),
      ];
  lines.push(...listLine);
  if (out) {
    writeFileSync(out, withRotation(readFileSync(file, "utf8"), scenario, better ? { rotation: [...better.rotation], moved: [], dropped: [], over: false } : fixed));
    const check = simulate(data, underAssume(readScenario(out), assume)).total;
    lines.push(`Wrote ${out} (only its rotation changed); it plays: total ${num(Math.round(check), 0)}. Then \`EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/examples.test.ts\` for the examples' snapshot (seconds), and \`node scripts/team-pages.ts --check\` for a page that quotes its total.`);
  }
  return lines.join("\n");
}

export default command({
  name: "repair",
  usage: `  efsim repair <scenario.json>            A timeline that stops playing (an EngineError after a timing change):
                                          each failing step tried as its other variants at the same time, then moved
                                          to the first later start that works, else dropped (gear.ts repairRotation);
                                          prints what moved. Where its team has rule lists (<team>.rules.json beside
                                          it, and in variants/), the timeline their best run presses instead, if that
                                          deals more (over 1% more where the file's own plays); 5 s a list
                                          (<ref>:<path>, as git show names it: the scenario at a commit, its builds
                                          read there too, under scratch/at-files/; --out, never --write)
                [--write | --out <file>]  Rewrite the file (or write another) with only its rotation changed
                [--against <ref>]         First try each step whose start moved since <ref> (or that fails here) at
                                          its start there, one at a time, earliest first; the first that plays is the
                                          repair (<ref>'s code: scripts/at-commit.ts, a tree under scratch/at/)
                [--assume <id>=<reading>] Under another reading of an open assumption (repeatable; at <ref> too)
                [--reorder]               An order rule's repair (a combo behind an older icon): at the first step
                                          that can't start, each reorder within the depth (the step later by 1..K
                                          places, a later step before it, it before an earlier step, timed and
                                          untimed, or dropped) scored by its total (with the usual repair after
                                          it); the best taken, then the next failing step; kept where it beats the
                                          usual repair (gear.ts reorderRotation; seconds, minutes on a long rotation)
                [--reorder-depth <K>]     How many steps either side a reorder reaches (default 10)
                [--reorder-repairs <n>]   Repair only the n moves that play furthest per step (default all; faster)
  efsim repair <scenario.json> --priority Every combo priority order of the team (comboPriority, at most 24): each
                                          order's total or the step it can't start, best first; with --write, the
                                          best order that plays, where it beats the file's own, as comboPriority
`,
  options: {
    write: { type: "boolean", default: false },
    out: { type: "string" },
    against: { type: "string" },
    assume: { type: "string", multiple: true, default: [] },
    reorder: { type: "boolean", default: false },
    "reorder-depth": { type: "string" },
    "reorder-repairs": { type: "string" },
    priority: { type: "boolean", default: false },
  },
  run: (ctx) => {
    ctx.need(1);
    const spec = ctx.args[0] as string;
    if (ctx.values.write && refScenario(spec)) throw new Error(`${spec} is a scenario at a commit: --out <file>, not --write`);
    const file = scenarioFile(spec);
    const out = (ctx.values.out as string | undefined) ?? (ctx.values.write ? file : undefined);
    const assumeArgs = ctx.values.assume as string[];
    const assume = parseAssume(ctx.data(), assumeArgs);
    const count = (name: "reorder-depth" | "reorder-repairs"): number | undefined => {
      const v = ctx.values[name];
      if (v === undefined) return undefined;
      if (!/^[1-9]\d*$/.test(v)) throw new Error(`--${name} takes a whole number ≥ 1, not ${v}`);
      return Number(v);
    };
    const depth = count("reorder-depth");
    const repairs = count("reorder-repairs");
    if ((depth !== undefined || repairs !== undefined) && !ctx.values.reorder) throw new Error("--reorder-depth and --reorder-repairs go with --reorder");
    if (ctx.values.priority) {
      if (ctx.values.reorder || ctx.values.against !== undefined) throw new Error("--priority goes alone (with --write, --out, --assume)");
      return priorityView(ctx.data(), file, { ...(out !== undefined ? { out } : {}), assume });
    }
    const ref = ctx.values.against as string | undefined;
    const against = ref === undefined ? undefined : { ref, starts: startsAt(ref, file, assumeArgs) };
    const reorder = ctx.values.reorder ? { ...(depth !== undefined ? { depth } : {}), ...(repairs !== undefined ? { repairs } : {}) } : undefined;
    return repairScenario(ctx.data(), file, { ...(out !== undefined ? { out } : {}), assume, ...(against ? { against } : {}), ...(reorder ? { reorder } : {}) });
  },
});
