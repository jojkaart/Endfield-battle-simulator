// Round 67 (combo windows, agent C): do icons that come up on one frame go by team slot order (timing.ts comboRank,
// no comboPriority) in the logs? Every pair of two operators' combo window stretches whose latest opening before their
// first press came on one frame, both pressed, in each one-target development log: which was pressed first (the
// press frames, the placement's; one frame by the cast order), split by how far apart the two presses came (within
// 1 s: the placement's order inside one slow-down, open-problems "Time gates" item 9). docs/open-problems.md "Time
// gates" item 9, round 67 (by slot: 96 in slot order, 211 against, 176 of those within 1 s).
// Round 69 (agent B) keyed the same pairs by the kind of event that opened each window (a reaction, forced or not, an
// infliction, a status consumed, a burst: WindowOpener `kind` and `forced`) in a copy, tie-kinds.ts: an infliction's
// icon before a forced reaction's 0 of 19, 5 beyond 1 s; docs/open-problems.md "The unaided simulation of the logs",
// in-game test 134.
// Round 70 (the round-69-team-chains report point 2: each key had cost a probe) merged both: `--by` names the keys a
// pair is classed by, several at once their cross table (each side's labels joined by " · "):
//   slot        its operator's team slot ("slot 0" first: the lower slot);
//   pair        its operator;
//   kind        its opening's event kind, " forced" for a forced reaction (none: the kit trigger that opened it);
//   opener      the operator whose event opened it ("by <name>");
//   controlled  whether its operator was the controlled one at the opening (TimelineState.controlled; --fresh only).
// Per pair of labels "A vs B": how often A (the alphabetically first) was pressed first, and beyond 1 s; a line per
// key sums it over every pair of two labels (slot: the lower slot first). By default it reads measure's kept combo
// windows (GateWindow: each opening, its stretch, the press that used it, its event; the cast order from the kept gate
// rows), at this code and readings or a commit's with --kept-from, and replays only the logs measure kept none for;
// an opening the log replay made for a press is left out: `forced` and `ahead` (replayrun.ts openerAhead) by
// GateWindow.kind, kept since round 71 (a record kept before has none: there `forced` by its source, and an `ahead`
// one counted like any other). --fresh replays every log and reads the window history (BuffReplay.windowHistory:
// every press, the unlogged ones too; `forced` and `ahead` left out), and the controlled operator.
// Round 124: is the order the player's? `--agree`: the pairs of two operators a fight has twice or more, how many go
// that fight's more frequent way, and the same over all fights (a rule of the game would hold across them): all, those
// pressed 0.2 s apart or more, and those beyond 1 s.
// Run: node scripts/probes/timing/tie-order.ts [--by slot|pair|kind|opener|controlled[,…]] [--fresh] [--kept-from <ref>] [--list] [--agree] [ids…]
//   (--by: default slot; --list: each pair)
// Every development log after `npm run measure`: seconds, no lock. Replaying them (--fresh, or no measure at this code):
//   node scripts/with-lock.ts --name tie-order --kind single node scripts/probes/timing/tie-order.ts --fresh
// The hold-outs aren't read.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, gateRows, keptElsewhere, keptElsewhereHint, keptLine, keptRecords, logBuffReplay, type GateRow, type GateWindow } from "@efsim/logs";
import { secondsOf, type WindowOpener } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

/** The keys a pair is classed by. */
export const TIE_KEYS = ["slot", "pair", "kind", "opener", "controlled"] as const;
export type TieKey = (typeof TIE_KEYS)[number];

/** One window stretch's first press and the latest opening before it. */
export interface TiePress {
  readonly op: string;
  /** The latest opening's frame at or before the press. */
  readonly open: number;
  readonly press: number;
  /** The press's place in the cast order (one press frame: the earlier cast first). */
  readonly order: number;
  /** The opening's event kind (`none(<trigger>)` without an event), and whose event it was. */
  readonly kind: string;
  readonly by: string;
  /** The controlled operator at the opening (--fresh only). */
  readonly controlled?: string;
}

/** An opening's kind words: the event's kind (else type), " forced" for a forced one; no event, its kit trigger. */
export const openingKind = (ev: WindowOpener | undefined, trigger: string | undefined): string => (ev ? `${ev.kind ?? ev.type}${ev.forced ? " forced" : ""}` : `none(${trigger ?? "?"})`);

/**
 * The presses from kept combo windows (GateWindow) and gate rows (GateRow, their order for the cast order): per stretch
 * with a press, its latest opening at or before the press, one the log replay made for a press left out
 * (GateWindow.kind `forced` or `ahead`; in a record kept before round 71, `forced` by its source).
 */
export function pressesFromKept(windows: readonly GateWindow[], rows: readonly GateRow[]): TiePress[] {
  const groups = new Map<string, GateWindow[]>();
  for (const w of windows) {
    if (w.stretch === undefined || w.pressed === undefined) continue;
    const k = `${w.key ?? w.operator}|${w.stretch}`;
    groups.set(k, [...(groups.get(k) ?? []), w]);
  }
  const out: TiePress[] = [];
  for (const ws of groups.values()) {
    const press = ws[0]?.pressed;
    if (press === undefined) continue;
    const opening = ws.filter((w) => w.from <= press && w.kind === undefined && w.source !== "forced").sort((a, b) => a.from - b.from).at(-1);
    if (!opening) continue;
    const order = rows.findIndex((r) => r.kind === "combo" && r.operator === opening.operator && r.frame === press);
    out.push({ op: opening.operator, open: opening.from, press, order, kind: openingKind(opening.event, opening.trigger), by: opening.event?.operator ?? "?" });
  }
  return out;
}

/** One key's label for a press. */
export function tieLabel(key: TieKey, p: TiePress, team: readonly string[], name: (op: string) => string): string {
  switch (key) {
    case "slot":
      return `slot ${team.indexOf(p.op)}`;
    case "pair":
      return name(p.op);
    case "kind":
      return p.kind;
    case "opener":
      return `by ${p.by === "?" ? "?" : name(p.by)}`;
    case "controlled":
      return p.controlled === undefined ? "controlled ?" : p.controlled === p.op ? "controlled" : "not controlled";
  }
}

export interface TieCount {
  /** Pairs, and those whose alphabetically first label was pressed first (labels equal: none). */
  n: number;
  first: number;
  far: number;
  farFirst: number;
}

/** The pairs of two operators' presses whose openings came on one frame, classed by the keys' labels. */
export function tiePairs(presses: readonly TiePress[], label: (p: TiePress) => string, near = 1): { counts: Map<string, TieCount>; pairs: { a: TiePress; b: TiePress; far: boolean }[] } {
  const counts = new Map<string, TieCount>();
  const pairs: { a: TiePress; b: TiePress; far: boolean }[] = [];
  for (let i = 0; i < presses.length; i++) {
    for (let j = i + 1; j < presses.length; j++) {
      const [x, y] = [presses[i], presses[j]];
      if (!x || !y || x.op === y.op || x.open !== y.open) continue;
      const xFirst = x.press < y.press || (x.press === y.press && x.order < y.order);
      const [a, b] = xFirst ? [x, y] : [y, x];
      const [la, lb] = [label(a), label(b)];
      const [l1, l2] = [la, lb].sort();
      const key = l1 === l2 ? `${l1} = ${l2}` : `${l1} vs ${l2}`;
      const e = counts.get(key) ?? { n: 0, first: 0, far: 0, farFirst: 0 };
      const far = Math.abs(secondsOf(b.press - a.press)) > near;
      const won = la === l1 && l1 !== l2;
      e.n++;
      if (won) e.first++;
      if (far) {
        e.far++;
        if (won) e.farFirst++;
      }
      counts.set(key, e);
      pairs.push({ a, b, far });
    }
  }
  return { counts, pairs };
}

/** The table: a line per pair of labels, most pairs first, and the sum over the pairs of two labels. */
export function tieLines(counts: ReadonlyMap<string, TieCount>, by: readonly TieKey[], near = 1): string[] {
  const all = [...counts.values()];
  const n = all.reduce((s, c) => s + c.n, 0);
  const vs = [...counts].filter(([k]) => k.includes(" vs ")).map(([, c]) => c);
  const sum = (f: (c: TieCount) => number) => vs.reduce((s, c) => s + f(c), 0);
  return [
    `Pairs pressed from one opening frame, by ${by.join(" · ")}: ${n} (beyond ${near} s ${all.reduce((s, c) => s + c.far, 0)}); of the ${sum((c) => c.n)} between two labels, the alphabetically first label's first ${sum((c) => c.first)} (beyond ${near} s ${sum((c) => c.farFirst)} of ${sum((c) => c.far)})`,
    ...[...counts].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).map(([k, c]) => (k.includes(" vs ") ? `  ${k}: first label first ${c.first} of ${c.n}; beyond ${near} s ${c.farFirst} of ${c.far}` : `  ${k}: ${c.n}; beyond ${near} s ${c.far}`)),
  ];
}

/** Of the pairs whose group (`key`) has two or more, those that go the group's more frequent way (which operator first). */
export function tieAgreement(pairs: readonly { readonly log: string; readonly a: string; readonly b: string }[], key: "fight" | "all"): { groups: number; pairs: number; same: number } {
  const groups = new Map<string, Map<string, number>>();
  for (const p of pairs) {
    const k = `${key === "fight" ? p.log : ""}|${[p.a, p.b].sort().join("|")}`;
    const g = groups.get(k) ?? new Map<string, number>();
    groups.set(k, g.set(p.a, (g.get(p.a) ?? 0) + 1));
  }
  const out = { groups: 0, pairs: 0, same: 0 };
  for (const g of groups.values()) {
    const n = [...g.values()].reduce((x, y) => x + y, 0);
    if (n < 2) continue;
    out.groups++;
    out.pairs += n;
    out.same += Math.max(...g.values());
  }
  return out;
}

function main(): void {
  const args = process.argv.slice(2);
  const near = 1;
  const agree = args.includes("--agree");
  const firsts: { log: string; a: string; b: string; gap: number }[] = [];
  const list = args.includes("--list");
  const fresh = args.includes("--fresh");
  const keptFrom = args.includes("--kept-from") ? args[args.indexOf("--kept-from") + 1] : undefined;
  const byArg = args.includes("--by") ? (args[args.indexOf("--by") + 1] ?? "") : "slot";
  const by = byArg.split(",").filter(Boolean) as TieKey[];
  const bad = by.filter((k) => !TIE_KEYS.includes(k));
  if (bad.length || !by.length) throw new Error(`tie-order: --by takes ${TIE_KEYS.join("|")}[,…], not ${bad.join(",") || "nothing"}`);
  if (fresh && keptFrom !== undefined) throw new Error("tie-order: --fresh replays at this code, --kept-from reads a commit's kept windows: one or the other");
  if (by.includes("controlled") && !fresh) throw new Error("tie-order: --by controlled reads the replay's controlled operator: add --fresh");
  const ids = args.filter((a, i) => !a.startsWith("--") && !["--kept-from", "--by"].includes(args[i - 1] ?? ""));
  const data = loadGameData();
  const name = (op: string) => data.operators[op]?.name ?? op;
  const logs = devFixtures(ids.length ? { ids } : {}).filter((d) => !d.fx.severalTargets);
  const files = logs.map((d) => d.file);
  const keptWin = fresh ? new Map<string, readonly GateWindow[]>() : keptRecords("gateWindows", files, {}, keptFrom !== undefined ? { from: keptFrom } : {}).kept;
  const keptRows = fresh ? new Map<string, readonly GateRow[]>() : keptRecords("gates", files, {}, keptFrom !== undefined ? { from: keptFrom } : {}).kept;
  if (!fresh) {
    process.stderr.write(`${keptLine("tie-order", keptWin.size, files.length, keptFrom)}\n`);
    if (keptFrom === undefined && keptWin.size < files.length) {
      const hint = keptElsewhereHint("tie-order", keptElsewhere("gateWindows", files, {}), files.length);
      if (hint) process.stderr.write(`${hint}\n`);
    }
  }
  const counts = new Map<string, TieCount>();
  const listed: string[] = [];
  for (const { file, short, fx } of logs) {
    const team = fx.team.map((b) => b.operator);
    let presses: TiePress[];
    const win = keptWin.get(file);
    if (win && !fresh) presses = pressesFromKept(win, keptRows.get(file) ?? []);
    else if (!fresh) {
      if (keptFrom !== undefined) continue;
      process.stderr.write(`tie-order ${short}: replayed (no kept windows)\n`);
      const g = gateRows(data, short, fx, { windows: true });
      presses = pressesFromKept(g.windows, g.rows);
    } else {
      process.stderr.write(`tie-order: ${short}\n`);
      const { replay } = logBuffReplay(fixtureData(data, fx), fx, {});
      presses = (replay.windowHistory ?? []).flatMap((s) => {
        const p = s.press;
        const opening = p && [s.first, ...s.refreshes].filter((e) => e.frame <= p.frame && e.kind !== "forced" && e.kind !== "ahead").at(-1);
        const controlled = opening ? replay.stateAt(opening.frame)?.controlled : undefined;
        return p && opening ? [{ op: s.key.split(">")[0] as string, open: opening.frame, press: p.frame, order: p.cast ?? -1, kind: openingKind(opening.event, opening.by), by: opening.event?.operator ?? "?", ...(controlled ? { controlled } : {}) }] : [];
      });
    }
    const label = (p: TiePress) => by.map((k) => tieLabel(k, p, team, name)).join(" · ");
    const { counts: c, pairs } = tiePairs(presses, label, near);
    for (const [k, v] of c) {
      const e = counts.get(k) ?? { n: 0, first: 0, far: 0, farFirst: 0 };
      counts.set(k, { n: e.n + v.n, first: e.first + v.first, far: e.far + v.far, farFirst: e.farFirst + v.farFirst });
    }
    for (const { a, b } of pairs) firsts.push({ log: short, a: a.op, b: b.op, gap: secondsOf(b.press - a.press) });
    if (list) for (const { a, b } of pairs) listed.push(`${short} ${secondsOf(a.open).toFixed(2)}: first ${name(a.op)} (${label(a)}) ${secondsOf(a.press).toFixed(2)}, then ${name(b.op)} (${label(b)}) ${secondsOf(b.press).toFixed(2)}`);
  }
  if (list) process.stdout.write(`${listed.join("\n")}\n`);
  process.stdout.write(`${tieLines(counts, by, near).join("\n")}\n`);
  if (agree) {
    for (const [words, gap] of [["all", 0], ["0.2 s apart or more", 0.2], [`beyond ${near} s`, near]] as const) {
      const [fight, all] = (["fight", "all"] as const).map((k) => tieAgreement(firsts.filter((p) => p.gap >= gap), k)) as [ReturnType<typeof tieAgreement>, ReturnType<typeof tieAgreement>];
      process.stdout.write(`Two operators' pairs, ${words}: ${fight.same} of ${fight.pairs} go their fight's way (${fight.groups} fight-and-pair groups of two or more), ${all.same} of ${all.pairs} the way of all fights (${all.groups} groups)\n`);
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
