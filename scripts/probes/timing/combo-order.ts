// Round 51 (the combo queue; engine assumption combo-queue): does a logged combo press take the oldest combo icon up
// (the owner's description: one shared combo key, the icons fired in the order they became available), the newest,
// or neither? One replay per development log, traced for every operator's combo windows. Per logged combo press with
// its own window open, the other operators' windows open just before it whose combo is ready (an icon up), each
// icon's availability its window's latest opening or refresh ("back": a refresh moves it to the back of the queue) or,
// with --first, the first opening of its stretch (a refresh keeps its place), either no earlier than its combo's
// cooldown's end. A press with an older icon up is against `queue`, one with a newer icon up against `stack`. For each
// older icon: pressed later from its window with no refresh between (the icon was there all along), pressed later
// after a refresh, or never pressed. Also each second press from a window a press already ran in (combo-window-press
// `kept`). Rossi's sequence windows and other own-skill windows are their operator's.
// Run: node scripts/probes/timing/combo-order.ts [--first] [--list] [--assume <id>=<reading>…] [ids…]
//   (--list: each out-of-order press and each press again from a pressed window; --assume: the replays' readings)
// Every development log: node scripts/with-lock.ts --name combo-order --kind single node scripts/probes/timing/combo-order.ts
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const first = args.includes("--first");
const list = args.includes("--list");
const assume = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a.split("=") as [string, string]] : [])));
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--assume");
const data = loadGameData();
const s = (f: number) => secondsOf(f).toFixed(2);

/** A window as the traces show it: its latest opening, end, its stretch's first opening, whether a press ran in it. */
interface Win {
  from: number;
  until: number;
  stretch: number;
  pressed: boolean;
}
const tally: Record<string, number> = {};
const bump = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);
const lines: string[] = [];

for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const d = fixtureData(data, fx);
  const ops = fx.team.map((b) => b.operator);
  const name = (op: string) => d.operators[op]?.name ?? op;
  const { replay } = logBuffReplay(d, fx, { trace: ops.map((o) => `window:${o}`), ...(Object.keys(assume).length ? { assume } : {}) });
  const presses = replay.made.filter((m) => m.window !== undefined && !m.cast.unlogged);
  const opOf = (k: string) => k.split(">")[0] as string;
  const combos = new Map(ops.map((op) => [op, (d.kits.operators[op]?.skills ?? []).filter((x) => x.kind === "combo").map((x) => x.skillId)]));
  const ready = new Map<string, number>();
  const readyOf = (op: string) => Math.min(...(combos.get(op) ?? []).map((id) => ready.get(id) ?? 0));
  const pressAt = new Map<string, typeof presses>();
  for (const m of presses) pressAt.set(`${m.cast.operator}@${m.frame}`, [...(pressAt.get(`${m.cast.operator}@${m.frame}`) ?? []), m]);
  const wins = new Map<string, Win>();
  // Per window stretch (`key|first opening`): its presses and refreshes, as the traces go.
  const stretchPresses = new Map<string, number[]>();
  const stretchRefreshes = new Map<string, number[]>();
  const seen: { m: (typeof presses)[number]; others: [string, Win & { ready: number }][]; own: (Win & { ready: number }) | null; again: boolean }[] = [];
  for (const x of replay.windowTraces) {
    const op = opOf(x.key);
    const pressStep = !!(x.to?.pressed && !x.from?.pressed) || (x.ready ?? []).some((r) => (combos.get(op) ?? []).includes(r.skillId) && r.to > x.frame);
    const m = pressStep ? pressAt.get(`${op}@${x.frame}`)?.shift() : undefined;
    if (m) {
      const cur = wins.get(x.key);
      const open = cur && cur.until >= x.frame ? cur : undefined;
      const others = [...wins].filter(([k, w]) => opOf(k) !== op && w.until >= x.frame && !w.pressed).map(([k, w]): [string, Win & { ready: number }] => [k, { ...w, ready: readyOf(opOf(k)) }]).filter(([, w]) => w.ready <= x.frame);
      seen.push({ m, others, own: open && !open.pressed ? { ...open, ready: readyOf(op) } : null, again: !!open?.pressed });
    }
    for (const r of x.ready ?? []) ready.set(r.skillId, r.to);
    const prev = wins.get(x.key);
    if (x.to) {
      if (!x.from || x.from.from !== x.to.from) {
        const fresh = !prev || prev.until < x.to.from || prev.pressed;
        if (fresh && !(m && prev && prev.until >= x.frame)) wins.set(x.key, { from: x.to.from, until: x.to.until, stretch: x.to.from, pressed: !!x.to.pressed });
        else if (prev) {
          wins.set(x.key, { ...prev, from: x.to.from, until: x.to.until, pressed: !!x.to.pressed });
          stretchRefreshes.set(`${x.key}|${prev.stretch}`, [...(stretchRefreshes.get(`${x.key}|${prev.stretch}`) ?? []), x.to.from]);
        }
      } else if (prev) wins.set(x.key, { ...prev, until: x.to.until, pressed: !!x.to.pressed });
      const w = wins.get(x.key);
      if (m && w) stretchPresses.set(`${x.key}|${w.stretch}`, [...(stretchPresses.get(`${x.key}|${w.stretch}`) ?? []), x.frame]);
    } else if (x.from) wins.delete(x.key);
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
      const later = (stretchPresses.get(`${k}|${w.stretch}`) ?? []).filter((f) => f >= m.frame)[0];
      const between = later === undefined ? [] : (stretchRefreshes.get(`${k}|${w.stretch}`) ?? []).filter((f) => f > m.frame && f <= later);
      const fate = later === undefined ? "never pressed" : between.length ? "pressed later after a refresh" : "pressed later, no refresh between";
      return { k, w, later, fate };
    });
    if (fates.some((f) => f.fate === "pressed later, no refresh between")) bump("  older one pressed later, no refresh between");
    else if (fates.some((f) => f.fate === "pressed later after a refresh")) bump("  older one pressed later after a refresh");
    else if (fates.length) bump("  older ones never pressed");
    if (newer.length && newer.every(([k]) => /liino|rossi/.test(k))) bump("  newer ones all Liino's or Rossi's");
    if (list && (older.length || newer.length)) {
      const words = (xs: [string, Win & { ready: number }][]) => xs.map(([k, w]) => `${name(opOf(k))} ${s(at(w))}`).join(", ");
      lines.push(`${short} ${s(m.frame)} ${name(m.cast.operator)} (available ${s(mine)})${older.length ? `; older: ${fates.map((f) => `${name(opOf(f.k))} ${s(at(f.w))} (${f.fate}${f.later !== undefined ? ` at ${s(f.later)}` : ""})`).join(", ")}` : ""}${newer.length ? `; newer: ${words(newer)}` : ""}`);
    }
  }
  process.stderr.write(`combo-order ${short}\n`);
}
if (list) process.stdout.write(`${lines.join("\n")}\n`);
process.stdout.write(`Combo presses over the development logs (icons ordered by ${first ? "their stretch's first opening" : "their latest opening or refresh"}, no earlier than the cooldown's end${Object.keys(assume).length ? `; under ${JSON.stringify(assume)}` : ""}):\n`);
for (const [k, v] of Object.entries(tally)) process.stdout.write(`  ${k}: ${v}\n`);
