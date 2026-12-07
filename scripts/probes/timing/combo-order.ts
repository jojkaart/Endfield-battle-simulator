// Round 51 (the combo queue; engine assumption combo-queue): does a logged combo press take the oldest combo icon up
// (the owner's description: one shared combo key, the icons fired in the order they became available), the newest,
// or neither? One replay per development log, traced for every operator's combo windows. Per logged combo press with
// its own window open, the other operators' windows open just before it whose combo is ready (an icon up), each
// icon's availability its window's latest opening or refresh ("back": a refresh moves it to the back of the queue) or,
// with --first, the first opening of its stretch (a refresh keeps its place), either no earlier than its combo's
// cooldown's end. A press with an older icon up is against `queue`, one with a newer icon up against `stack`. For each
// older icon: pressed later from its window with no refresh between (the icon was there all along), pressed later
// after a refresh, or never pressed. Also each second press from a window a press already ran in (combo-window-press
// `kept`). Rossi's sequence windows and other own-skill windows are their operator's. The windows are the replay's
// window history (BuffReplay.windowHistory: the engine's own record of each stretch's openings, refreshes, presses
// and end; round 52, the round-51-combo-queue report point 3: this probe matched window traces to presses by hand).
// Round 57: each press with an older icon up is classed by its least explained older icon: "inside this press's
// slow-down" (the older combo pressed within SAME_SLOWDOWN world frames after it: the placement can't order two presses
// inside one combo's slow-down, and the log's cast events put the older first in 27 of 28 such pairs that have both),
// "opened inside its cooldown" (its latest opening came while its combo was on cooldown: combo-window-cooldown
// `trigger`), or "other". A windowless combo (Camille's Hunter Pursuit: KitSkill.comboWindow false) sets no ready frame.
// Run: node scripts/probes/timing/combo-order.ts [--first] [--list] [--assume <id>=<reading>…] [ids…]
//   (--list: each out-of-order press and each press again from a pressed window; --assume: the replays' readings)
// Every development log: node scripts/with-lock.ts --name combo-order --kind single node scripts/probes/timing/combo-order.ts
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay, type WindowStretchRecord } from "@efsim/logs";
import { secondsOf, windowKey } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const first = args.includes("--first");
const list = args.includes("--list");
const assume = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a.split("=") as [string, string]] : [])));
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--assume");
const data = loadGameData();
const s = (f: number) => secondsOf(f).toFixed(2);
/** Two presses at most this many world frames apart are inside one combo's slow-down (its plateau runs at 0.01). */
const SAME_SLOWDOWN = 3;

/** A window at a press: its latest opening at or before it, its stretch's first opening, and its stretch. */
interface Win {
  from: number;
  stretch: number;
  record: WindowStretchRecord;
}
const tally: Record<string, number> = {};
const bump = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);
const lines: string[] = [];

for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const d = fixtureData(data, fx);
  const ops = fx.team.map((b) => b.operator);
  const name = (op: string) => d.operators[op]?.name ?? op;
  const { replay } = logBuffReplay(d, fx, Object.keys(assume).length ? { assume } : {});
  const ctx = replay.context?.();
  const history = replay.windowHistory ?? [];
  if (!ctx) continue;
  const presses = replay.made.filter((m) => m.window !== undefined && !m.cast.unlogged);
  const opOf = (k: string) => k.split(">")[0] as string;
  const combos = new Map(ops.map((op) => [op, (d.kits.operators[op]?.skills ?? []).filter((x) => x.kind === "combo" && x.comboWindow !== false).map((x) => x.skillId)]));
  // A stretch open at a frame (a forced window, the log replay's for a shut press, is none) and no press in it before then.
  const openAt = (w: WindowStretchRecord, f: number) => w.first.kind !== "forced" && w.first.frame <= f && w.end.frame >= f && !(w.end.how === "used" && w.end.frame === f && w.presses.at(-1)?.frame !== f);
  const pressedBefore = (w: WindowStretchRecord, f: number) => w.presses.some((p) => p.frame < f);
  // World frames from a to b: each frame at the lowest scale of the run's slow-downs over it (the state after b: a
  // state drops the slow-downs that ended long before it).
  const worldFrames = (a: number, b: number) => {
    const slowdowns = replay.stateAt(b + 1)?.slowdowns ?? [];
    let n = 0;
    for (let g = a; g < b; g++) n += Math.min(1, ...slowdowns.filter((x) => x.start <= g && g < x.start + x.scales.length).map((x) => x.scales[g - x.start] as number));
    return n;
  };
  const winAt = (w: WindowStretchRecord, f: number): Win => ({ from: [w.first, ...w.refreshes].filter((e) => e.frame <= f).at(-1)?.frame ?? w.first.frame, stretch: w.first.frame, record: w });
  const seen: { m: (typeof presses)[number]; others: [string, Win & { ready: number }][]; own: (Win & { ready: number }) | null; again: boolean }[] = [];
  for (const m of presses) {
    const op = m.cast.operator;
    const before = replay.stateAt(m.frame - 1);
    const readyOf = (o: string) => Math.min(...(combos.get(o) ?? []).map((id) => before?.readyAt[id] ?? 0));
    const key = windowKey(ctx, op, m.skillId);
    const mine = history.find((w) => w.key === key && openAt(w, m.frame));
    const again = !!mine && pressedBefore(mine, m.frame);
    const others = history
      .filter((w) => opOf(w.key) !== op && openAt(w, m.frame) && w.end.frame > m.frame - 1 && !pressedBefore(w, m.frame) && w.first.frame < m.frame)
      .map((w): [string, Win & { ready: number }] => [w.key, { ...winAt(w, m.frame - 1), ready: readyOf(opOf(w.key)) }])
      .filter(([, w]) => w.ready <= m.frame);
    seen.push({ m, others, own: mine && !again && m.window !== null ? { ...winAt(mine, m.frame - 1), ready: readyOf(op) } : null, again });
  }
  for (const { m, others, own, again } of seen) {
    bump("presses");
    if (!own) {
      bump(again ? "in a window a press ran in" : "shut");
      if (again) lines.push(`${short} ${s(m.frame)} ${name(m.cast.operator)}: again from the window a press ran in`);
      continue;
    }
    if (!others.length) {
      bump("alone");
      continue;
    }
    bump("with another icon up");
    const at = (w: Win & { ready: number }) => Math.max(first ? w.stretch : w.from, w.ready);
    const mine = at(own);
    const older = others.filter(([, w]) => at(w) < mine);
    const newer = others.filter(([, w]) => at(w) > mine);
    if (older.length) bump("with an older icon up (against queue)");
    if (newer.length) bump("with a newer icon up (against stack)");
    if (!older.length && !newer.length) bump("ties only");
    const fates = older.map(([k, w]) => {
      const later = w.record.presses.map((p) => p.frame).filter((f) => f >= m.frame)[0];
      const between = later === undefined ? [] : w.record.refreshes.map((e) => e.frame).filter((f) => f > m.frame && f <= later);
      const fate = later === undefined ? "never pressed" : between.length ? "pressed later after a refresh" : "pressed later, no refresh between";
      // Round 57: why the older icon was up. Its combo pressed within SAME_SLOWDOWN world frames after this press: both
      // presses inside one combo's slow-down, where the placement (each start backed out of its own hits through the
      // other's stop) can't order them; else its window's latest opening came inside its combo's cooldown (its icon
      // placed at the cooldown's end: combo-window-cooldown `trigger`); else another cause.
      const world = later === undefined ? undefined : worldFrames(m.frame, later);
      const why = world !== undefined && world <= SAME_SLOWDOWN ? "inside this press's slow-down" : w.from < w.ready ? "opened inside its cooldown" : "other";
      return { k, w, later, fate, why, world };
    });
    const whyOrder = ["inside this press's slow-down", "opened inside its cooldown", "other"];
    if (fates.length) bump(`  by the least explained older icon: ${fates.map((f) => f.why).sort((a, b) => whyOrder.indexOf(a) - whyOrder.indexOf(b)).at(-1)}`);
    if (fates.some((f) => f.fate === "pressed later, no refresh between")) bump("  older one pressed later, no refresh between");
    else if (fates.some((f) => f.fate === "pressed later after a refresh")) bump("  older one pressed later after a refresh");
    else if (fates.length) bump("  older ones never pressed");
    if (newer.length && newer.every(([k]) => /liino|rossi/.test(k))) bump("  newer ones all Liino's or Rossi's");
    if (list && (older.length || newer.length)) {
      const words = (xs: [string, Win & { ready: number }][]) => xs.map(([k, w]) => `${name(opOf(k))} ${s(at(w))}`).join(", ");
      lines.push(`${short} ${s(m.frame)} ${name(m.cast.operator)} (available ${s(mine)})${older.length ? `; older: ${fates.map((f) => `${name(opOf(f.k))} ${s(at(f.w))} (${f.fate}${f.later !== undefined ? ` at ${s(f.later)}, ${f.world?.toFixed(1)} world frames later` : ""}; ${f.why})`).join(", ")}` : ""}${newer.length ? `; newer: ${words(newer)}` : ""}`);
    }
  }
  process.stderr.write(`combo-order ${short}\n`);
}
if (list) process.stdout.write(`${lines.join("\n")}\n`);
process.stdout.write(`Combo presses over the development logs (icons ordered by ${first ? "their stretch's first opening" : "their latest opening or refresh"}, no earlier than the cooldown's end${Object.keys(assume).length ? `; under ${JSON.stringify(assume)}` : ""}):\n`);
for (const [k, v] of Object.entries(tally)) process.stdout.write(`  ${k}: ${v}\n`);
