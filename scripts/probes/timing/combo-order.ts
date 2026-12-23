// Round 51 (the combo queue; engine assumption combo-queue): does a logged combo press take the oldest combo icon up
// (the owner's description: one shared combo key, the icons fired in the order they became available), the newest,
// or neither? Per logged combo press with its own window open, the other operators' icons up just before it, by the
// engine's own definition (round 62, the round-60-measure-records report point 2: this probe and the engine had each
// defined "an icon up", and their counts differed by a class nobody chose): engine timing.ts iconQueue / queueFrame,
// through gatesview.ts pressIcons, the same call measure's kept gate rows (GateRow.icons) come from. An icon is an open
// window whose combo is ready; it became available at its latest opening or refresh ("back": a refresh moves it to the
// back of the queue) or its combo's cooldown's end, whichever is later, the cooldown that of the window's own combos
// (an own-skill window, Rossi's combo 3, by its own skill); with --first (--fresh only), at its stretch's first opening
// (a refresh keeps its place), the rest the same. A window a press already ran in (combo-window-press `kept`) is an
// icon once its combo is ready, classed `pressed`. A press with an older icon up is against `queue`, one with a newer
// icon up against `stack`. Each press with an older icon up is classed by its least explained older icon (gatesview.ts
// OLDER_WHY, round 57): `pressed`; "inside this press's slow-down" (the older combo pressed within SAME_SLOWDOWN world
// frames after it: the placement can't order two presses inside one combo's slow-down, and the log's cast events put
// the older first in 13 of 14 such pairs at two different times; one ms says nothing, same-ms-order.ts); "opened inside its cooldown" (its icon's availability past
// its latest opening: combo-window-cooldown `trigger`); or "other". A windowless combo (Camille's Hunter Pursuit:
// KitSkill.comboWindow false) is no press here and sets no ready frame. The windows are the replay's window history
// (BuffReplay.windowHistory; round 52, the round-51-combo-queue report point 3).
// Round 60 (the round-59-combo-windows report point 1: two runs of this probe held the lock 819 s and 873 s for counts
// measure's kept records describe): by default it reads measure's kept gate rows at this code and readings, or a
// commit's with --kept-from, and replays only the logs measure kept none for (gateRows); --fresh replays every log and
// adds, per older icon, its fate (pressed later from its window with no refresh between, after a refresh, never), the
// presses with a newer icon up, and each second press from a window a press already ran in. Both print the same
// headline counts (since round 62 they are one definition) and each class split by the older icon's operator.
// Round 68 (the round-67-world-hold report point 3: Typhoeus's aerial combo against her ground one took jq passes):
// `--by skill` adds each pressing skill's presses, those with an older icon up and their classes (gatesview.ts
// skillOrders, the same count as `zmdlogs gates --by skill`'s order lines), from the same rows, no replay more.
// Run: node scripts/probes/timing/combo-order.ts [--fresh [--first]] [--kept-from <ref>] [--list] [--by skill] [--assume <id>=<reading>…] [ids…]
//   (--list: each out-of-order press (and with --fresh each press again from a pressed window); --assume: the
//   readings; --first (--fresh only): icons by their stretch's first opening; --by skill: the counts per pressing skill)
// Every development log after `npm run measure`: seconds, no lock. Replaying them (--fresh, or no measure at this code):
//   node scripts/with-lock.ts --name combo-order --kind single node scripts/probes/timing/combo-order.ts --fresh
// The hold-outs aren't read.
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, gateRows, keptElsewhere, keptElsewhereHint, keptLine, keptRecords, leastExplained, logBuffReplay, OLDER_WHY, pressIcons, skillOrders, skillOrderText, worldFramesBetween, type GateRow, type PressIcons, type WindowStretchRecord } from "@efsim/logs";
import { iconQueue, secondsOf, windowCombos, windowKey, type TimelineState } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const first = args.includes("--first");
const list = args.includes("--list");
const fresh = args.includes("--fresh");
const keptFrom = args.includes("--kept-from") ? args[args.indexOf("--kept-from") + 1] : undefined;
const by = args.includes("--by") ? args[args.indexOf("--by") + 1] : undefined;
if (by !== undefined && by !== "skill") throw new Error("combo-order: --by takes skill");
const assume = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a.split("=") as [string, string]] : [])));
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--assume" && args[i - 1] !== "--kept-from" && args[i - 1] !== "--by");
if (first && !fresh) throw new Error("combo-order: --first orders the icons by their stretch's first opening, which the kept rows don't: add --fresh");
if (fresh && keptFrom !== undefined) throw new Error("combo-order: --fresh replays at this code, --kept-from reads a commit's kept rows: one or the other");
const data = loadGameData();
const s = (f: number) => secondsOf(f).toFixed(2);
const nameOf = (op: string) => data.operators[op]?.name ?? op;
/** The words of a class (gatesview.ts OlderWhy) as this probe has always printed them. */
const WHY_WORDS: Readonly<Record<string, string>> = { pressed: "a window a press ran in", "slow-down": "inside this press's slow-down", cooldown: "opened inside its cooldown", other: "other" };
/** Each class's older icons by operator (a press counts each older icon of its least explained class). */
const byOperator = new Map<string, Map<string, number>>();
const countOlder = (why: string, ops: readonly string[]) => {
  const m = byOperator.get(why) ?? new Map<string, number>();
  for (const op of ops) m.set(op, (m.get(op) ?? 0) + 1);
  byOperator.set(why, m);
};
/** Every press counted (countPress), for --by skill. */
const counted: Pick<GateRow, "operator" | "skillId" | "icons">[] = [];
const operatorLines = () => [
  "By class, the older icons' operators (each older icon of a press's least explained class):",
  ...[...byOperator].map(([why, m]) => `  ${WHY_WORDS[why] ?? why}: ${[...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([op, n]) => `${nameOf(op)} ${n}`).join(", ")}`),
  ...(by === "skill" ? ["By pressing skill (each press with its window open; the classes of its least explained older icon):", ...skillOrders(counted).map((o) => `  ${nameOf(o.operator)} ${skillOrderText(o, WHY_WORDS)}`)] : []),
];

/** The headline counts both paths print: presses with their window open, those with an older icon up, by class. */
const tally = { presses: 0, older: 0, unclassed: 0, ...Object.fromEntries(OLDER_WHY.map((w) => [w, 0])) } as Record<string, number>;
const lines: string[] = [];

/** One press with its window open, its icons (PressIcons, the engine's queue) counted; the class of its least explained older icon. */
function countPress(short: string, frame: number, operator: string, skillId: string, icons: PressIcons | undefined): string | undefined {
  tally["presses"] = (tally["presses"] ?? 0) + 1;
  counted.push({ operator, skillId, ...(icons ? { icons } : {}) });
  if (!icons?.older.length) return undefined;
  tally["older"] = (tally["older"] ?? 0) + 1;
  const why = leastExplained(icons);
  if (!why) {
    tally["unclassed"] = (tally["unclassed"] ?? 0) + 1;
    return undefined;
  }
  tally[why] = (tally[why] ?? 0) + 1;
  countOlder(why, icons.older.filter((_, i) => icons.why?.[i] === why));
  if (list && !fresh) lines.push(`${short} ${s(frame)} ${nameOf(operator)}; older: ${icons.older.map((op, i) => `${nameOf(op)} (${WHY_WORDS[icons.why?.[i] ?? ""] ?? "unclassed"})`).join(", ")}${icons.newer.length ? `; newer: ${icons.newer.map(nameOf).join(", ")}` : ""}`);
  return why;
}

/** The headline lines. */
function headline(source: string): string[] {
  return [
    `Combo presses with their window open over the development logs, ${source} (the engine's icon queue: engine timing.ts iconQueue, ${first ? "its stretch's first opening" : "its latest opening or refresh"}, no earlier than the cooldown's end of the window's own combos${Object.keys(assume).length ? `; under ${JSON.stringify(assume)}` : ""}):`,
    `  presses: ${tally["presses"]}`,
    `  with an older icon up: ${tally["older"]} (${(tally["older"] ?? 0) - (tally["pressed"] ?? 0)} with an older icon no press had run in)`,
    ...OLDER_WHY.map((w) => `    by the least explained older icon: ${WHY_WORDS[w]}: ${tally[w]}`),
    ...(tally["unclassed"] ? [`    unclassed (rows kept before round 60: --fresh, or measure again): ${tally["unclassed"]}`] : []),
  ];
}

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
  for (const { file, short, fx } of logs) {
    let rows: readonly GateRow[] | undefined = kept.get(file);
    if (!rows) {
      if (keptFrom !== undefined) continue;
      process.stderr.write(`combo-order ${short}: replayed (no kept rows)\n`);
      rows = gateRows(data, short, fx, Object.keys(assume).length ? { assume } : {}).rows;
    }
    for (const r of rows) if (r.kind === "combo" && r.window === true) countPress(short, r.frame, r.operator, r.skillId, r.icons);
  }
  if (list) process.stdout.write(`${lines.join("\n")}\n`);
  process.stdout.write([...headline("from measure's kept gate rows (GateRow.icons)"), ...operatorLines()].join("\n") + "\n");
  process.exit(0);
}

/** --fresh's own counts beside the headline. */
const extra: Record<string, number> = {};
const bump = (k: string) => (extra[k] = (extra[k] ?? 0) + 1);

for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const d = fixtureData(data, fx);
  const { replay } = logBuffReplay(d, fx, Object.keys(assume).length ? { assume } : {});
  const ctx = replay.context?.();
  const history = replay.windowHistory ?? [];
  if (!ctx) continue;
  const opOf = (k: string) => k.split(">")[0] as string;
  const stretchAt = (key: string, f: number): WindowStretchRecord | undefined => history.find((w) => w.key === key && w.first.frame <= f && w.end.frame >= f);
  // --first: each window as if it became available at its stretch's first opening (the engine's queueFrame otherwise).
  const asFirst = (st: TimelineState | null, f: number): TimelineState | null => (st && first ? { ...st, comboWindow: Object.fromEntries(Object.entries(st.comboWindow).map(([k, w]) => [k, { ...w, from: stretchAt(k, f)?.first.frame ?? w.from }])) } : st);
  const view = { stateAt: (f: number) => asFirst(replay.stateAt(f), f), ...(replay.windowHistory ? { windowHistory: replay.windowHistory } : {}), ...(replay.appliedStops ? { appliedStops: replay.appliedStops } : {}) };
  // The presses gateRows counts: logged combo presses of a window-gated combo (GateRow.window).
  const gated = (op: string, skillId: string) => windowCombos(d.kits.operators[op]).some((x) => x.skillId === skillId);
  for (const m of replay.made) {
    if (m.cast.unlogged || m.cast.kind !== "combo" || m.window === undefined || m.skillId === null || !gated(m.cast.operator, m.skillId)) continue;
    const op = m.cast.operator;
    const skillId = m.skillId;
    if (m.window === null) {
      bump("shut (the replay's window shut at the press)");
      continue;
    }
    const own = stretchAt(windowKey(ctx, op, skillId), m.frame - 1);
    if (own?.presses.some((p) => p.frame < m.frame)) {
      bump("again from a window a press ran in");
      if (list) lines.push(`${short} ${s(m.frame)} ${nameOf(op)}: again from the window a press ran in`);
    }
    const icons = pressIcons(ctx, view, op, skillId, m.frame);
    const why = countPress(short, m.frame, op, skillId, icons);
    if (!icons) continue;
    bump("with another icon up");
    if (icons.newer.length) bump("with a newer icon up (against stack)");
    if (!icons.older.length && !icons.newer.length) bump("ties only");
    if (!icons.older.length) continue;
    // The older icons' keys, in pressIcons' order (the same iconQueue, the same filter).
    const before = view.stateAt(m.frame - 1);
    const queue = before ? iconQueue(ctx, before, m.frame - 1) : [];
    const mineAt = queue.find((x) => x.key === windowKey(ctx, op, skillId))?.at ?? Infinity;
    const olderKeys = queue.filter((x) => opOf(x.key) !== op && x.at < mineAt).map((x) => x.key);
    const fates = olderKeys.map((k, i) => {
      const w = stretchAt(k, m.frame - 1);
      const later = w?.presses.map((p) => p.frame).find((f) => f >= m.frame);
      const between = later === undefined || !w ? [] : w.refreshes.filter((e) => e.frame > m.frame && e.frame <= later);
      const fate = later === undefined ? "never pressed" : between.length ? "pressed later after a refresh" : "pressed later, no refresh between";
      const at = queue.find((x) => x.key === k)?.at ?? NaN;
      return { k, at, later, fate, why: icons.why?.[i], world: later === undefined ? undefined : worldFramesBetween(replay, m.frame, later) };
    });
    if (fates.some((f) => f.fate === "pressed later, no refresh between")) bump("  older one pressed later, no refresh between");
    else if (fates.some((f) => f.fate === "pressed later after a refresh")) bump("  older one pressed later after a refresh");
    else bump("  older ones never pressed");
    if (icons.newer.length && icons.newer.every((o) => /liino|rossi/.test(o))) bump("  newer ones all Liino's or Rossi's");
    if (list) lines.push(`${short} ${s(m.frame)} ${nameOf(op)} (available ${s(mineAt)}; least explained: ${WHY_WORDS[why ?? ""] ?? "unclassed"}); older: ${fates.map((f) => `${nameOf(opOf(f.k))} ${s(f.at)} (${f.fate}${f.later !== undefined ? ` at ${s(f.later)}, ${f.world?.toFixed(1)} world frames later` : ""}; ${WHY_WORDS[f.why ?? ""] ?? "unclassed"})`).join(", ")}${icons.newer.length ? `; newer: ${icons.newer.map(nameOf).join(", ")}` : ""}`);
  }
  process.stderr.write(`combo-order ${short}\n`);
}
if (list) process.stdout.write(`${lines.join("\n")}\n`);
process.stdout.write([...headline("replayed (--fresh)"), "  --fresh's own counts:", ...Object.entries(extra).map(([k, v]) => `  ${k}: ${v}`), ...operatorLines()].join("\n") + "\n");
