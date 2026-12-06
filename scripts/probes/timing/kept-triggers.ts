// Round 49 (time gates; in-game test 60's rest): does a combo window a trigger opened inside the combo's cooldown count
// its 6 s from the trigger (engine assumption combo-window-cooldown `trigger`) or from the cooldown's end (`ready`)?
// One replay per development log under `shut`, traced for every operator's combo windows: there every openCombo event
// is recorded, the ones inside the cooldown as kept shut, beside the ready frames. Per combo press of the regular
// window (comboWindow not false; own-window skills such as Rossi's sequences left out), with the cooldown its last cast
// set: the triggers since the operator's previous press. A press after an EXPIRED kept trigger (its last in-cooldown
// trigger's 6 s ended before the cooldown did) and within 6 s of the cooldown's end is one of:
//   before-fresh: pressed before any trigger after the cooldown's end: only `ready` (or a missing trigger) opens it
//   after-fresh:  pressed after a fresh trigger that came at least --min-wait s (default 1) after the cooldown's end:
//                 under `ready` its button had been lit since the cooldown's end, under `trigger` it lit at the fresh
//                 trigger (the press's delay from the fresh trigger tells which the players saw)
// Windows here are 6 s of world frames (a stop inside one isn't added: a window crossing a stop reads short).
// Run: node scripts/probes/timing/kept-triggers.ts [--operator <op>] [--list] [ids…]   (--list: each such press)
// Every development log: node scripts/with-lock.ts --name kept-triggers --kind single node scripts/probes/timing/kept-triggers.ts
// The hold-outs aren't read.
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay } from "@efsim/logs";
import { secondsOf, framesOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const valueOf = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = valueOf("--operator");
const minWait = Number(valueOf("--min-wait") ?? "1");
const list = args.includes("--list");
const ids = args.filter((a, i) => !a.startsWith("--") && !["--operator", "--min-wait"].includes(args[i - 1] ?? ""));
const raw = loadGameData();
const opFilter = only ? (raw.operators[only] ? only : operatorId(raw, only)) : undefined;
const W = framesOf(6);
const s = (f: number) => secondsOf(f).toFixed(2);
const median = (xs: readonly number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN);
interface Tally { presses: number; expired: number; before: number[]; after: { wait: number; delay: number }[] }
const tally = new Map<string, Tally>();
const lines: string[] = [];
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const data = fixtureData(raw, fx);
  const ops = fx.team.map((b) => b.operator).filter((op) => !opFilter || op === opFilter);
  if (!ops.length) continue;
  process.stderr.write(`kept-triggers ${short}\n`);
  const { replay } = logBuffReplay(data, fx, { trace: ops.map((op) => `window:${op}`), assume: { "combo-window-cooldown": "shut" } });
  for (const op of ops) {
    const combos = new Set((data.kits.operators[op]?.skills ?? []).filter((x) => x.kind === "combo" && x.comboWindow !== false).map((x) => x.skillId));
    const triggers: number[] = [];
    const readyAt: { frame: number; to: number }[] = [];
    for (const x of replay.windowTraces) {
      if (x.key !== op) continue;
      for (const r of x.ready ?? []) if (combos.has(r.skillId)) readyAt.push({ frame: x.frame, to: r.to });
      if (x.trigger && !triggers.includes(x.trigger.frame)) triggers.push(x.trigger.frame);
      // Round 53: not the window the log replay opens for a press that found it shut (replayCast: no source, no
      // trigger), which round 49's count took for a fresh trigger at the press itself (delay 0.00).
      const forced = x.to && x.to.source === undefined && x.to.by === undefined && !x.trigger;
      if (x.to && !forced && (!x.from || x.to.from !== x.from.from) && !triggers.includes(x.to.from)) triggers.push(x.to.from);
    }
    triggers.sort((a, b) => a - b);
    const name = raw.operators[op]?.name ?? op;
    const t = tally.get(name) ?? { presses: 0, expired: 0, before: [], after: [] };
    tally.set(name, t);
    let prev = -Infinity;
    for (const m of replay.made.filter((x) => x.cast.operator === op && !x.cast.unlogged && x.window !== undefined && combos.has(x.skillId))) {
      const p = m.frame;
      const rs = readyAt.filter((r) => r.frame < p && r.frame >= prev);
      const last = rs.at(-1);
      const ready = last ? Math.min(...rs.filter((r) => r.frame === last.frame).map((r) => r.to)) : 0;
      const since = prev;
      prev = p;
      if (p < ready) continue;
      t.presses++;
      const before = triggers.filter((x) => x <= p && x > since);
      const kept = before.filter((x) => x < ready).at(-1);
      if (kept === undefined || kept + W >= ready || p - ready > W) continue;
      t.expired++;
      const fresh = before.find((x) => x >= ready);
      if (fresh === undefined) t.before.push(p - ready);
      else if (fresh - ready >= framesOf(minWait)) t.after.push({ wait: fresh - ready, delay: p - fresh });
      else continue;
      if (list) lines.push(`${short} ${name} ${s(p)}: kept trigger ${s(kept)}, ready ${s(ready)} (+${s(p - ready)} s), ${fresh === undefined ? "no fresh trigger: before-fresh" : `fresh ${s(fresh)} (${s(fresh - ready)} s after ready, the press ${s(p - fresh)} s after it): after-fresh`}`);
    }
  }
}
process.stdout.write(`Per operator: presses judged; after an expired kept trigger within 6 s of ready; before-fresh (only ready opens it: n, median s after ready); after-fresh with a fresh trigger >= ${minWait} s after ready (n, median wait for it, median delay of the press after it)\n`);
for (const [name, t] of [...tally].sort((a, b) => b[1].expired - a[1].expired)) {
  if (!t.expired) continue;
  process.stdout.write(`  ${name}: ${t.presses}; ${t.expired}; before-fresh ${t.before.length}${t.before.length ? ` (${s(median(t.before))})` : ""}; after-fresh ${t.after.length}${t.after.length ? ` (wait ${s(median(t.after.map((x) => x.wait)))}, delay ${s(median(t.after.map((x) => x.delay)))})` : ""}\n`);
}
const all = [...tally.values()];
const others = all.filter((_, i) => [...tally.keys()][i] !== "Typhoeus");
const sum = (ts: Tally[], f: (t: Tally) => number) => ts.reduce((a, t) => a + f(t), 0);
process.stdout.write(`All but Typhoeus: before-fresh ${sum(others, (t) => t.before.length)}, after-fresh ${sum(others, (t) => t.after.length)} (delay median ${s(median(others.flatMap((t) => t.after.map((x) => x.delay))))} s, wait median ${s(median(others.flatMap((t) => t.after.map((x) => x.wait))))} s)\n`);
if (list) process.stdout.write(`\n${lines.join("\n")}\n`);
process.stdout.write("EFSIM-DONE kept-triggers pass\n");
