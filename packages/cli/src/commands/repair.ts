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

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EngineError, FPS, apply, createContext, init, simulate, type GameData, type TimelineScenario } from "@efsim/engine";
import { parseAssume, underAssume } from "../assume.ts";
import { command } from "../command.ts";
import { num } from "../format.ts";
import { repairRotation, type RepairedRotation } from "../gear.ts";
import { applyEdits, parseSpans, prop } from "../jsonEdit.ts";
import { readScenario } from "../simulate.ts";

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
  const probe = join(ROOT, "scripts", "probes", "timing", "step-starts.ts");
  const args = [join(ROOT, "scripts", "at-commit.ts"), ref, "--run", probe, "--", resolve(file), ...assume.flatMap((a) => ["--assume", a])];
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

/** repairScenario's options: the file to write, the readings to run under, the other code's starts (startsAt) and its name. */
export interface RepairOptions {
  readonly out?: string;
  readonly assume?: Readonly<Record<string, string>>;
  readonly against?: { readonly ref: string; readonly starts: readonly (number | null)[] };
}

/** `efsim repair`: what the repair moved and dropped, the totals, and (with `out`) the file written. */
export function repairScenario(data: GameData, file: string, opts: RepairOptions | string = {}): string {
  const { out, assume = {}, against } = typeof opts === "string" ? { out: opts } : opts;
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
  const fixed: RepairedRotation = one
    ? { rotation: one.rotation, moved: [{ index: one.index, step: scenario.rotation[one.index] as TimelineScenario["rotation"][number], to: one.to, played: one.rotation[one.index] as TimelineScenario["rotation"][number] }], dropped: [], over: false }
    : usual();
  if (!fixed.moved.length && !fixed.dropped.length) return `${file}: plays as it is${before !== null ? ` (total ${num(Math.round(before), 0)})` : ""}; nothing to repair.`;
  const after = simulate(data, { ...scenario, rotation: fixed.rotation }).total;
  const lines = one
    ? [
        `${file}: doesn't play (an EngineError); repaired against ${against?.ref}: one step set to its start there; total ${num(Math.round(after), 0)}.`,
        `  set     ${step(one.index, scenario.rotation[one.index] as TimelineScenario["rotation"][number])} → at ${sec(one.to)} s (here it ${one.from === null ? "can't start" : `started at ${sec(one.from)} s`})`,
      ]
    : [
        `${file}: ${before === null ? "doesn't play (an EngineError)" : `plays (total ${num(Math.round(before), 0)}) but some steps don't start where they stand`}; repaired: ${fixed.moved.length} step(s) moved, ${fixed.dropped.length} dropped; total ${num(Math.round(after), 0)}.`,
        ...(against && before === null ? [`  (no single step set to its start at ${against.ref} plays: the usual repair)`] : []),
        ...fixed.moved.map((m) => `  moved   ${step(m.index, m.step)} → ${m.as ? `as ${m.as} ` : ""}at ${sec(m.to)} s`),
        ...fixed.dropped.map((d) => `  dropped ${step(d.index, d.step)}: no later start within 15 s works`),
      ];
  if (out) {
    writeFileSync(out, withRotation(readFileSync(file, "utf8"), scenario, fixed));
    const check = simulate(data, underAssume(readScenario(out), assume)).total;
    lines.push(`Wrote ${out} (only its rotation changed); it plays: total ${num(Math.round(check), 0)}. Then \`npm run snapshots:update\` for the examples' snapshot.`);
  }
  return lines.join("\n");
}

export default command({
  name: "repair",
  usage: `  efsim repair <scenario.json>            A timeline that stops playing (an EngineError after a timing change):
                                          each failing step tried as its other variants at the same time, then moved
                                          to the first later start that works, else dropped (gear.ts repairRotation);
                                          prints what moved
                [--write | --out <file>]  Rewrite the file (or write another) with only its rotation changed
                [--against <ref>]         First try each step whose start moved since <ref> (or that fails here) at
                                          its start there, one at a time, earliest first; the first that plays is the
                                          repair (<ref>'s code: scripts/at-commit.ts, a tree under scratch/at/)
                [--assume <id>=<reading>] Under another reading of an open assumption (repeatable; at <ref> too)
`,
  options: { write: { type: "boolean", default: false }, out: { type: "string" }, against: { type: "string" }, assume: { type: "string", multiple: true, default: [] } },
  run: (ctx) => {
    ctx.need(1);
    const file = ctx.args[0] as string;
    const out = (ctx.values.out as string | undefined) ?? (ctx.values.write ? file : undefined);
    const assumeArgs = ctx.values.assume as string[];
    const assume = parseAssume(ctx.data(), assumeArgs);
    const ref = ctx.values.against as string | undefined;
    const against = ref === undefined ? undefined : { ref, starts: startsAt(ref, file, assumeArgs) };
    return repairScenario(ctx.data(), file, { ...(out !== undefined ? { out } : {}), assume, ...(against ? { against } : {}) });
  },
});
