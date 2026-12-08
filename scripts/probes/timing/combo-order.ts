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
// Round 60 (the round-59-combo-windows report point 1: two runs of this probe held the lock 819 s and 873 s for counts
// measure's kept records describe): by default it reads measure's kept gate rows at this code and readings (GateRow.icons
// and its `why`, gatesview.ts pressIcons: the same classes, plus `pressed`, an older icon that is a window a press ran
// in, which this probe's replay counts as no icon), or a commit's with --kept-from, and replays only the logs measure
// kept none for (gateRows); --fresh replays every log with the full tally below. Both end with each class split by the
// older icon's operator.
// Run: node scripts/probes/timing/combo-order.ts [--fresh [--first]] [--kept-from <ref>] [--list] [--assume <id>=<reading>…] [ids…]
//   (--list: each out-of-order press (and with --fresh each press again from a pressed window); --assume: the
//   readings; --first (--fresh only): icons by their stretch's first opening)
// Every development log after `npm run measure`: seconds, no lock. Replaying them (--fresh, or no measure at this code):
//   node scripts/with-lock.ts --name combo-order --kind single node scripts/probes/timing/combo-order.ts --fresh
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, gateRows, keptElsewhere, keptElsewhereHint, keptLine, keptRecords, leastExplained, logBuffReplay, OLDER_WHY, SAME_SLOWDOWN, worldFramesBetween, type GateRow, type WindowStretchRecord } from "@efsim/logs";
import { secondsOf, windowCombos, windowKey } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const first = args.includes("--first");
const list = args.includes("--list");
const fresh = args.includes("--fresh");
const keptFrom = args.includes("--kept-from") ? args[args.indexOf("--kept-from") + 1] : undefined;
const assume = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a.split("=") as [string, string]] : [])));
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--assume" && args[i - 1] !== "--kept-from");
if (first && !fresh) throw new Error("combo-order: --first orders the icons by their stretch's first opening, which the kept rows don't: add --fresh");
if (fresh && keptFrom !== undefined) throw new Error("combo-order: --fresh replays at this code, --kept-from reads a commit's kept rows: one or the other");
const data = loadGameData();
const s = (f: number) => secondsOf(f).toFixed(2);
const nameOf = (op: string) => data.operators[op]?.name ?? op;
/** The words of a class (gatesview.ts OlderWhy) as this probe has always printed them. */
const WHY_WORDS: Readonly<Record<string, string>> = { pressed: "a window a press ran in (no icon in --fresh's count)", "slow-down": "inside this press's slow-down", cooldown: "opened inside its cooldown", other: "other" };
/** Each class's older icons by operator (a press counts each older icon of its least explained class). */
const byOperator = new Map<string, Map<string, number>>();
const countOlder = (why: string, ops: readonly string[]) => {
  const m = byOperator.get(why) ?? new Map<string, number>();
  for (const op of ops) m.set(op, (m.get(op) ?? 0) + 1);
  byOperator.set(why, m);
};
const operatorLines = () => [
  "By class, the older icons' operators (each older icon of a press's least explained class):",
  ...[...byOperator].map(([why, m]) => `  ${WHY_WORDS[why] ?? why}: ${[...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([op, n]) => `${nameOf(op)} ${n}`).join(", ")}`),
];

if (!fresh) {
  // The kept gate rows (measure's records), the logs measure kept none for replayed (none with --kept-from).
  const logs = devFixtures(ids.length ? { ids } : {});
  const files = logs.map((d) => d.file);
  const { kept } = keptRecords("gates", files, assume, keptFrom !== undefined ? { from: keptFrom } : {});
  process.stderr.write(`${keptLine("combo-order", kept.size, files.length, keptFrom)}\n`);
  if (keptFrom === undefined && kept.size < files.length) {
    const hint = keptElsewhereHint("combo-order", keptElsewhere("gates", files, assume), files.length);
    if (hint) process.stderr.write(`${hint}\n`);
  }
  const tally = { presses: 0, older: 0, unclassed: 0, ...Object.fromEntries(OLDER_WHY.map((w) => [w, 0])) } as Record<string, number>;
  const lines: string[] = [];
  for (const { file, short, fx } of logs) {
    let rows: readonly GateRow[] | undefined = kept.get(file);
    if (!rows) {
      if (keptFrom !== undefined) continue;
      process.stderr.write(`combo-order ${short}: replayed (no kept rows)\n`);
      rows = gateRows(data, short, fx, Object.keys(assume).length ? { assume } : {}).rows;
    }
    for (const r of rows) {
      if (r.kind !== "combo" || r.window !== true) continue;
      tally["presses"] = (tally["presses"] ?? 0) + 1;
      if (!r.icons?.older.length) continue;
      tally["older"] = (tally["older"] ?? 0) + 1;
      const why = leastExplained(r.icons);
      if (!why) {
        tally["unclassed"] = (tally["unclassed"] ?? 0) + 1;
        continue;
      }
      tally[why] = (tally[why] ?? 0) + 1;
      countOlder(why, r.icons.older.filter((_, i) => r.icons?.why?.[i] === why));
      if (list) lines.push(`${short} ${s(r.frame)} ${nameOf(r.operator)}; older: ${r.icons.older.map((op, i) => `${nameOf(op)} (${WHY_WORDS[r.icons?.why?.[i] ?? ""] ?? "unclassed"})`).join(", ")}${r.icons.newer.length ? `; newer: ${r.icons.newer.map(nameOf).join(", ")}` : ""}`);
    }
  }
  if (list) process.stdout.write(`${lines.join("\n")}\n`);
  const counted = (tally["older"] ?? 0) - (tally["pressed"] ?? 0);
  process.stdout.write(
    [
      `Combo presses with their window open over the development logs, from measure's kept gate rows (GateRow.icons: the engine's icon queue, latest opening or refresh, no earlier than the cooldown's end${Object.keys(assume).length ? `; under ${JSON.stringify(assume)}` : ""}):`,
      `  presses: ${tally["presses"]}`,
      `  with an older icon up: ${tally["older"]} (${counted} without the presses whose older icons are all windows a press ran in: --fresh's "with an older icon up")`,
      ...OLDER_WHY.map((w) => `    by the least explained older icon: ${WHY_WORDS[w]}: ${tally[w]}`),
      ...(tally["unclassed"] ? [`    unclassed (rows kept before round 60: --fresh, or measure again): ${tally["unclassed"]}`] : []),
      ...operatorLines(),
    ].join("\n") + "\n",
  );
  process.exit(0);
}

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
  const combos = new Map(ops.map((op) => [op, windowCombos(d.kits.operators[op]).map((x) => x.skillId)]));
  // A stretch open at a frame (a forced window, the log replay's for a shut press, is none) and no press in it before then.
  const openAt = (w: WindowStretchRecord, f: number) => w.first.kind !== "forced" && w.first.frame <= f && w.end.frame >= f && !(w.end.how === "used" && w.end.frame === f && w.presses.at(-1)?.frame !== f);
  const pressedBefore = (w: WindowStretchRecord, f: number) => w.presses.some((p) => p.frame < f);
  // World frames from a to b: each frame at the lowest scale of the slow-downs the replay applied over it (round 58:
  // replayclock.ts worldFramesBetween, from BuffReplay.appliedStops; a state's own list drops the ended ones).
  const worldFrames = (a: number, b: number) => worldFramesBetween(replay, a, b);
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
    const least = fates.map((f) => f.why).sort((a, b) => whyOrder.indexOf(a) - whyOrder.indexOf(b)).at(-1);
    if (fates.length) bump(`  by the least explained older icon: ${least}`);
    if (least !== undefined) countOlder(OLDER_WHY[whyOrder.indexOf(least) + 1] as string, fates.filter((f) => f.why === least).map((f) => opOf(f.k)));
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
process.stdout.write(`${operatorLines().join("\n")}\n`);
