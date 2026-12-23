// Round 94 (engine assumption combo-window-cooldown): what becomes of a combo trigger that comes while its combo is on
// cooldown? Replays each development log once under the default readings (`trigger`) and writes a line a log:
// every combo window's openings with the battle event behind each, the ready frames its cooldown set, every logged cast,
// and at each logged combo press every other icon the replay has up, with whether its operator could have started it.
// cooldown-triggers-report.ts reads those lines (no replay) and prints the round's tables.
// Times are replay frames (30 a second) beside `w`, the world frames since the fight's start with every applied stop
// out (BuffReplay.appliedStops): a window's 6 s are world time, a cooldown runs through the stops.
// Run: node scripts/with-lock.ts --name cooldown-triggers --kind single --expect 12 --at worktree node scripts/probes/timing/cooldown-triggers.ts --out <absolute file.jsonl> [ids…]
// The hold-outs aren't read.
import { appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { allActions, FPS, iconQueue, secondsOf, startsNow, windowCombos, windowKey, type GameData, type TimelineState } from "@efsim/engine";
import { devFixtures, earliestGates, fixtureData, loggedOnHits, logBuffReplay, type BuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** An opening of a combo window as the replay made it (WindowEvent: opened, refreshed, replaced, forced, ahead). */
export interface OpeningRow {
  readonly f: number;
  readonly w: number;
  readonly kind: string;
  readonly by?: string;
  readonly event?: { readonly type: string; readonly kind?: string; readonly what?: string; readonly operator: string; readonly forced?: true };
  /** The ready frame of the window's combos just before it (0: never cast). */
  readonly ready: number;
  /** Its end as the state had it then (frames; later stops move it). */
  readonly until?: number;
  /** The operator the player controlled then: an opening by it is one the player saw coming. */
  readonly controlled?: string;
  /** The logged status hits within half a second that show its trigger's event; null where the log keys no such event. */
  readonly logged: number | null;
}

/** Another operator's icon up at a press. */
export interface IconRow {
  readonly key: string;
  /** Its place in the queue (engine queueFrame), its latest opening, its end and the ready frame of its combos. */
  readonly at: number;
  readonly from: number;
  readonly until: number;
  readonly ready: number;
  readonly pressed?: true;
  readonly forced?: true;
  readonly by?: string;
  /** Whether its operator could have started the combo the frame before the press (engine startsNow), else the gates. */
  readonly can: boolean;
  readonly gates?: readonly string[];
  /** What its operator was doing. */
  readonly acting?: string;
}

export interface PressRow {
  readonly f: number;
  readonly w: number;
  readonly operator: string;
  readonly skill: string;
  readonly key: string;
  /** The logged moment it was placed from (ms) and whether a cast event of the log's gave it. */
  readonly ms: number;
  readonly event: boolean;
  readonly shut: boolean;
  readonly own?: { readonly at: number; readonly from: number; readonly until: number; readonly ready: number; readonly by?: string };
  readonly icons: readonly IconRow[];
  readonly controlled: string;
}

export interface StateRow {
  readonly infliction?: readonly [string, number];
  readonly statuses: readonly string[];
  readonly vulnerable: number;
  readonly physical: readonly string[];
  readonly controls: readonly string[];
  readonly stacks: Readonly<Record<string, number>>;
}

export interface ReadyRow {
  readonly f: number;
  readonly w: number;
  readonly to: number;
  readonly wTo: number;
  readonly source: string;
  /** The enemy and the operator's stacks at the ready frame (the condition's state then), and its window's end there. */
  readonly state?: StateRow;
  readonly until?: number;
}

export interface LogRow {
  readonly log: string;
  readonly end: number;
  readonly several: boolean;
  readonly keys: readonly { readonly key: string; readonly operator: string; readonly name: string; readonly combos: readonly string[]; readonly openings: readonly OpeningRow[]; readonly readies: readonly ReadyRow[] }[];
  readonly presses: readonly PressRow[];
  readonly casts: readonly CastRow[];
}

/** A cast the replay made, and the frame its action let its operator's combo start from (BuffReplay.gateAt: the forced wait). */
export interface CastRow {
  readonly f: number;
  readonly w: number;
  readonly operator: string;
  readonly skill: string;
  readonly kind: string;
  readonly unlogged?: true;
  readonly free?: number;
  readonly why?: string;
}

const stateRow = (st: TimelineState, operator: string): StateRow => ({
  ...(st.enemy.infliction ? { infliction: [st.enemy.infliction.element, st.enemy.infliction.stacks] as const } : {}),
  statuses: st.enemy.statuses.filter((x) => x.expiresAt > st.frame).map((x) => x.status),
  vulnerable: st.enemy.vulnerable && st.enemy.vulnerable.expiresAt > st.frame ? st.enemy.vulnerable.stacks : 0,
  physical: st.enemy.physical.filter((x) => x.expiresAt > st.frame).map((x) => x.status),
  controls: st.enemy.controls.filter((x) => x.expiresAt > st.frame).map((x) => x.status),
  stacks: Object.fromEntries(Object.entries(st.stacks[operator] ?? {}).map(([k, v]) => [k, typeof v === "number" ? v : (v as { readonly count?: number }).count ?? 0])),
});

/** World frames since the start at each replay frame up to `end`, every applied stop out. */
export function worldClock(replay: Pick<BuffReplay, "appliedStops">, end: number): (f: number) => number {
  const scale = new Float64Array(end + 1).fill(1);
  for (const st of replay.appliedStops) for (let i = 0; i < st.scales.length; i++) if (st.start + i >= 0 && st.start + i <= end) scale[st.start + i] = Math.min(scale[st.start + i] as number, st.scales[i] as number);
  const sum = new Float64Array(end + 2);
  for (let f = 0; f <= end; f++) sum[f + 1] = (sum[f] as number) + (scale[f] as number);
  return (f) => (f <= end ? (sum[Math.max(0, f)] as number) : (sum[end + 1] as number) + (f - end - 1));
}

/** One log's rows, or null where its replay didn't run. */
export function collectLog(raw: GameData, log: string, fx: LogFixture, assume?: Readonly<Record<string, string>>): LogRow | null {
  const data = fixtureData(raw, fx);
  // Under `trigger`, so that an opening inside the cooldown is in the window's history too.
  const { replay } = logBuffReplay(data, fx, { assume: { "combo-window-cooldown": "trigger", "typhoeus-combo-kept": "shut", ...assume } });
  const ctx = replay.context?.();
  if (!ctx) return null;
  const end = Math.max(0, ...replay.made.map((m) => m.frame), ...replay.hits.map((h) => h.frame)) + 1;
  const w = worldClock(replay, end + 60 * FPS);
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const world = (f: number) => r1(w(Math.ceil(f)));
  const last = replay.stateAt(end);
  const keys = new Map<string, { key: string; operator: string; name: string; combos: string[]; openings: OpeningRow[]; readies: ReadyRow[] }>();
  for (const b of fx.team) {
    const kit = data.kits.operators[b.operator];
    for (const s of windowCombos(kit)) {
      const key = windowKey(ctx, b.operator, s.skillId);
      const k = keys.get(key) ?? { key, operator: b.operator, name: raw.operators[b.operator]?.name ?? b.operator, combos: [], openings: [], readies: [] };
      k.combos.push(s.skillId);
      keys.set(key, k);
    }
  }
  const readyOf = (st: TimelineState | null, combos: readonly string[]) => (st ? Math.ceil(Math.min(...combos.map((id) => st.readyAt[id] ?? 0))) : 0);
  for (const e of replay.windowEvents ?? []) {
    const k = keys.get(e.key);
    if (!k || !["opened", "refreshed", "replaced", "forced", "ahead"].includes(e.kind)) continue;
    const trigger = data.kits.operators[k.operator]?.triggers.find((t) => t.id === e.by && allActions(t.do).some((a) => a.kind === "openCombo"));
    const ms = (e.frame * 1000) / FPS;
    const shown = trigger ? loggedOnHits(fx, trigger.on, ms - 500, ms + 500) : null;
    k.openings.push({
      f: e.frame, w: world(e.frame), kind: e.kind, ready: readyOf(replay.stateAt(Math.max(0, e.frame - 1)), k.combos),
      ...(e.by !== undefined ? { by: e.by } : {}), ...(e.event ? { event: e.event } : {}), ...(e.until !== undefined && Number.isFinite(e.until) ? { until: e.until } : {}),
      controlled: replay.stateAt(e.frame)?.controlled ?? "",
      logged: shown === null ? null : shown.length,
    });
  }
  for (const k of keys.values()) {
    const sets = (last?.readySets ?? []).filter((x) => k.combos.includes(x.skillId));
    for (const x of sets) {
      const to = Math.ceil(x.to);
      const st = to <= end ? replay.stateAt(to) : null;
      const until = st?.comboWindow[k.key]?.until;
      k.readies.push({ f: x.frame, w: world(x.frame), to, wTo: world(to), source: x.source, ...(st ? { state: stateRow(st, k.operator) } : {}), ...(until !== undefined && Number.isFinite(until) ? { until } : {}) });
    }
  }
  const presses: PressRow[] = [];
  for (const m of replay.made) {
    if (m.cast.unlogged || m.cast.kind !== "combo" || m.skillId === null || m.window === undefined) continue;
    const key = windowKey(ctx, m.cast.operator, m.skillId);
    const k = keys.get(key);
    if (!k?.combos.includes(m.skillId)) continue;
    const f = m.frame - 1;
    const st = replay.stateAt(f);
    if (!st) continue;
    const queue = iconQueue(ctx, st, f);
    const own = st.comboWindow[key];
    presses.push({
      f: m.frame, w: world(m.frame), operator: m.cast.operator, skill: m.skillId, key, ms: m.cast.start, event: m.cast.fromEvent === true, shut: m.window === null,
      ...(own ? { own: { at: queue.find((x) => x.key === key)?.at ?? -1, from: own.from, until: own.until, ready: readyOf(st, k.combos), ...(own.by !== undefined ? { by: own.by } : {}) } } : {}),
      icons: queue.filter((x) => x.key.split(">")[0] !== m.cast.operator).map((x): IconRow => {
        const operator = x.key.split(">")[0] as string;
        const win = st.comboWindow[x.key];
        const combos = keys.get(x.key)?.combos ?? [];
        const can = combos.some((skill) => startsNow(ctx, st, { operator, skill }));
        const act = st.acting[operator];
        return {
          key: x.key, at: x.at, from: win?.from ?? -1, until: win?.until ?? -1, ready: readyOf(st, combos), can,
          ...(win?.pressed ? { pressed: true as const } : {}), ...(win?.forced ? { forced: true as const } : {}), ...(win?.by !== undefined ? { by: win.by } : {}),
          ...(can || !combos[0] ? {} : { gates: earliestGates(ctx, st, operator, combos[0], "combo", f) }), ...(act ? { acting: act.skill } : {}),
        };
      }),
      controlled: st.controlled,
    });
  }
  return {
    log, end, several: (fx as { readonly severalTargets?: unknown }).severalTargets !== undefined,
    keys: [...keys.values()], presses,
    casts: replay.made.filter((m) => m.skillId !== null).map((m, i, all): CastRow => {
      const combo = [...keys.values()].find((k) => k.operator === m.cast.operator)?.combos[0];
      const next = all.slice(i + 1).find((x) => x.cast.operator === m.cast.operator && x.frame > m.frame)?.frame ?? end;
      const gate = combo && next > m.frame + 1 ? replay.gateAt?.(m.cast.operator, combo, m.frame, next) : undefined;
      return { f: m.frame, w: world(m.frame), operator: m.cast.operator, skill: m.skillId, kind: m.cast.kind ?? "", ...(m.cast.unlogged ? { unlogged: true as const } : {}), ...(gate ? { free: Math.ceil(gate.frame), why: gate.words } : {}) };
    }),
  };
}

function main(): void {
  const args = process.argv.slice(2);

  const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const out = valueOf("--out");
  if (!out) throw new Error("cooldown-triggers: --out <absolute file.jsonl> (see --help)");
  const [id, reading] = (valueOf("--assume") ?? "").split("=");
  const ids = args.filter((a, i) => !a.startsWith("--") && !["--out", "--assume"].includes(args[i - 1] ?? ""));
  const data = loadGameData();
  writeFileSync(out, "");
  for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
    const t = performance.now();
    const row = collectLog(data, short, fx, id && reading ? { [id]: reading } : undefined);
    if (row) appendFileSync(out, `${JSON.stringify(row)}\n`);
    process.stderr.write(`cooldown-triggers ${short}: ${row ? `${row.presses.length} presses, ${secondsOf(row.end).toFixed(0)} s` : "no replay"} (${((performance.now() - t) / 1000).toFixed(1)} s)\n`);
  }
  process.stdout.write("EFSIM-DONE cooldown-triggers pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
