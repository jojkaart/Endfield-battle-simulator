// Round 146: the logged combo presses for which our rules have no lit icon, each with what lies before and after it. Is
// the icon out too early, is an opener missing, does the cooldown end late, or is the press dated wrong? One line per
// press of a log's replay: the operator's previous press, the cooldown's end, the last trigger that lit the icon and its
// end, the triggers the cooldown swallowed, the next trigger after the press, the teammates' stops at this press and at
// the one before, the press's own cast event. The presses with a lit icon are kept too (their delay from the trigger is
// what an ordinary press looks like).
// Run: node scripts/with-lock.ts --name shut-icons --kind single --expect 8 node scripts/probes/timing/shut-icons.ts --out <absolute file.jsonl> [ids…]
//        a replay per development log; icon-life.ts reads the same rows
//      node scripts/probes/timing/shut-icons.ts --from <file.jsonl> [--list [<group>]]
//        the shape (how long after its trigger an icon is pressed), the groups (groupOf) by operator, and how the
//        opener's hit and the press are written in the group "same moment"; --list each press, of one group
// Whether a cooldown's end is right is cooldown-ends.ts's question; an icon's own end also icon-life.ts's.
// Left out of the tables: fights read per target, Tower 25 (combo cooldowns of its own) and operators whose icon only an
// enemy's attack lights, which no log records (said as counts). The hold-outs aren't read.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { allActions, COMBO_WINDOW_FRAMES, enemyOnlyOpener, FPS, windowCombos, windowKey } from "@efsim/engine";
import { devFixtures, fixtureData, logBuffReplay, openerWords, replayHolds, worldFramesBetween, type BuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** A trigger's event: its frame, the trigger, the battle event in words, and the world frames from it to the press. */
export interface EventRow { readonly f: number; readonly by: string; readonly what: string; readonly world: number }

export interface ShutRow {
  readonly log: string;
  readonly several: boolean;
  readonly tower: boolean;
  readonly enemyOnly: boolean;
  readonly name: string;
  readonly skill: string;
  readonly f: number;
  /** `lit`; `ahead`: lit by an event inside the combo's own slow-down, which the replay takes for it; `shut`. */
  readonly icon: "lit" | "ahead" | "shut";
  /** The press's own cast event and its first landing (frames), where the log has them. */
  readonly event?: number;
  readonly land?: number;
  readonly prev?: number;
  /** The combo's ready frame in the state before the press. */
  readonly ready: number;
  /**
   * The last trigger that lit the icon before the press (`on`: the kind of its event), whether an earlier press had used
   * that icon up, and how it ended. World frames from the trigger to the press's cast event (`toEvent`) and from the
   * icon's end to the press (`pastEnd`); `held`: what held its life, in frames.
   */
  readonly last?: EventRow & { readonly on: string; readonly used: boolean; readonly end: number; readonly how: string; readonly pastEnd: number; readonly toEvent?: number; readonly held: Held };
  /** Triggers inside the cooldown since the previous press, each with the cooldown's end as it stood then. */
  readonly swallowed: readonly (EventRow & { readonly ready: number })[];
  /** The next trigger of its icon after the press (up to 3 s, whatever became of it). */
  readonly next?: EventRow;
  /** Refusals of its openers in the 6 s before the press. */
  readonly refused: readonly string[];
  /** The stops of others running at the press or in the second before it, and the same at the previous press. */
  readonly stops: readonly string[];
  readonly prevStops: readonly string[];
}

export interface Held { readonly stops: number; readonly breaks: number; readonly hidden: number; readonly pauses: number }

/** The frames of [from, to) that casts' stops, a break, the hidden holds and the log's pauses held. */
function heldIn(replay: BuffReplay, fx: LogFixture, from: number, to: number): Held {
  const by = (breaks: boolean) => {
    let n = 0;
    for (let f = from; f < to; f++) n += 1 - Math.min(1, ...replay.appliedStops.filter((s) => (s.operator === "stagger-break") === breaks && s.start <= f && f < s.start + s.scales.length).map((s) => s.scales[f - s.start] as number));
    return Math.round(n * 10) / 10;
  };
  return {
    stops: by(false), breaks: by(true),
    hidden: Math.round(replayHolds(replay).filter((h) => h.frame >= from && h.frame < to).reduce((a, h) => a + h.frames, 0) * 10) / 10,
    pauses: Math.round((fx.pauses ?? []).map((p) => ({ at: (p.at * FPS) / 1000, frames: (p.ms * FPS) / 1000 })).filter((p) => p.at >= from && p.at < to).reduce((a, p) => a + p.frames, 0)),
  };
}

/** The others' stops that overlap [from, to]. */
function stopsOver(replay: BuffReplay, own: string, from: number, to: number, name: (op: string) => string): string[] {
  return replay.appliedStops.filter((s) => s.operator !== own && s.start <= to && s.start + s.scales.length > from)
    .map((s) => `${s.operator === "stagger-break" ? "break" : name(String(s.operator))} ${s.start}+${s.scales.length}${Math.min(...s.scales) <= 0.01 ? " full" : ""}`);
}

function collect(out: string, ids: readonly string[], assume: Readonly<Record<string, string>>): void {
  writeFileSync(out, "");
  const raw = loadGameData();
  const name = (op: string | null) => (op === null ? "?" : (raw.operators[op]?.name ?? op));
  for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
    const data = fixtureData(raw, fx);
    const openers = fx.team.flatMap((b) => (data.kits.operators[b.operator]?.triggers ?? []).filter((t) => allActions(t.do).some((a) => a.kind === "openCombo")).map((t) => `${b.operator}:${t.id}`));
    const { replay } = logBuffReplay(data, fx, { assume, ...(openers.length ? { probe: { refusals: openers } } : {}) });
    const ctx = replay.context?.();
    if (!ctx) continue;
    const events = replay.windowEvents ?? [];
    const casts = (fx.casts ?? []).filter((c) => /combo/.test(c.skill)).map((c) => ({ operator: c.operator, f: (c.t * FPS) / 1000 }));
    const world = (a: number, b: number) => Math.round((b >= a ? worldFramesBetween(replay, a, b) : -worldFramesBetween(replay, b, a)) * 10) / 10;
    const rows: ShutRow[] = [];
    const lastPress = new Map<string, number>();
    for (const m of replay.made) {
      const { operator } = m.cast;
      if (m.cast.kind !== "combo" || m.cast.teammate || m.cast.unlogged || m.skillId === null) continue;
      const kit = data.kits.operators[operator];
      const combos = windowCombos(kit);
      if (!combos.some((s) => s.skillId === m.skillId)) continue;
      const f = m.frame;
      const key = windowKey(ctx, operator, m.skillId);
      const mine = events.filter((e) => e.key === key);
      const row = (e: (typeof mine)[number]): EventRow => ({ f: e.frame, by: e.by ?? "?", what: openerWords(e, name, operator) ?? "?", world: world(e.frame, f) });
      const at = mine.find((e) => (e.kind === "forced" || e.kind === "ahead") && e.frame === f);
      const real = (replay.windowHistory ?? []).filter((w) => w.key === key && w.first.kind !== "forced" && w.first.kind !== "ahead" && w.first.frame <= f).at(-1);
      const prev = lastPress.get(key);
      const lit = real ? [real.first, ...real.refreshes].filter((e) => e.frame <= f).at(-1) : undefined;
      const st = replay.stateAt(Math.max(0, f - 1));
      const after = mine.find((e) => ["opened", "refreshed", "replaced", "shut"].includes(e.kind) && e.frame >= f && e.frame <= f + 3 * FPS && e !== lit);
      const event = casts.filter((e) => e.operator === operator && e.f > f - 3 * FPS && e.f < f + 2 * FPS).sort((a, b) => Math.abs(a.f - f) - Math.abs(b.f - f))[0]?.f;
      const land = m.cast.landings.length ? Math.min(...m.cast.landings.map((l) => l.frame)) : undefined;
      rows.push({
        log: short, several: !!fx.severalTargets, enemyOnly: enemyOnlyOpener(kit), name: name(operator), skill: m.skillId, f,
        tower: (replay.stateAt(f)?.readySets ?? []).some((r) => r.source.includes("tower_025")),
        icon: at ? (at.kind === "ahead" ? "ahead" : "shut") : "lit",
        ...(event !== undefined ? { event: Math.round(event * 10) / 10 } : {}), ...(land !== undefined ? { land } : {}), ...(prev !== undefined ? { prev } : {}),
        ready: Math.ceil(st?.readyAt[m.skillId] ?? 0),
        ...(real && lit ? { last: {
          ...row(lit), on: lit.event ? [lit.event.type, lit.event.kind].filter(Boolean).join(" ") : "no event", used: real.press !== undefined && real.press.frame < f,
          end: real.end.frame, how: real.end.how, pastEnd: world(real.end.frame, f), ...(event !== undefined ? { toEvent: world(lit.frame, Math.round(event)) } : {}),
          held: heldIn(replay, fx, lit.frame, Math.min(f, Math.max(lit.frame, real.end.frame))),
        } } : {}),
        swallowed: mine.filter((e) => e.kind === "shut" && e.frame <= f && e.frame > (prev ?? -1)).map((e) => ({ ...row(e), ready: Math.ceil(e.ready ?? 0) })),
        ...(after ? { next: row(after) } : {}),
        refused: (replay.triggerRefusals ?? []).filter((r) => r.owner === operator && r.frame > f - 6 * FPS && r.frame <= f + 10).map((r) => `${r.frame} ${r.trigger} ${r.event}: ${r.reason} ${r.detail}`),
        stops: stopsOver(replay, operator, f - FPS, f, name),
        prevStops: prev === undefined ? [] : stopsOver(replay, operator, prev - FPS, prev + 20, name),
      });
      lastPress.set(key, f);
    }
    appendFileSync(out, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
    process.stderr.write(`shut-icons ${short}: ${rows.filter((r) => r.icon === "shut").length} of ${rows.length} without an icon\n`);
  }
}

export type Group = "same moment" | "cooldown" | "ran out" | "nothing";

/** An icon's life (world frames), and how far past it a press still counts as one of that icon's. */
const ICON = COMBO_WINDOW_FRAMES;
const PAST = 60;

/**
 * What a press without a lit icon comes from: its opener's event stands in the replay after the press, no later than its
 * first landing ("same moment": the log wrote them together); a trigger the cooldown swallowed less than an icon's life
 * before it ("cooldown"); an icon that ran out up to 2 s before it ("ran out"); or nothing near.
 */
export function groupOf(r: ShutRow): Group {
  if (r.icon === "ahead") return "same moment";
  if (r.last?.how === "ran out" && r.last.pastEnd <= PAST) return "ran out";
  if ((r.swallowed.at(-1)?.world ?? Infinity) <= ICON) return "cooldown";
  if (r.next && r.next.f <= (r.land ?? r.f) + 1 && !r.next.what.endsWith("by self")) return "same moment";
  return "nothing";
}

/** Presses per half second of an icon's life, and how many more could have come then (the icon still up and unpressed). */
function shape(rows: readonly ShutRow[]): string[] {
  const ages = rows.filter((r) => r.icon === "lit" || groupOf(r) === "ran out").flatMap((r) => (r.last ? [r.icon === "lit" ? Math.min(r.last.world, ICON - 0.1) : ICON + r.last.pastEnd] : []));
  const step = FPS / 2;
  return Array.from({ length: 16 }, (_, i) => {
    const n = ages.filter((a) => a >= i * step && a < (i + 1) * step).length, left = ages.filter((a) => a >= i * step).length;
    return `    ${(i / 2).toFixed(1)}–${((i + 1) / 2).toFixed(1)} s: ${String(n).padStart(4)}  ${left ? `${Math.round((100 * n) / left)}% of those still to come` : ""}`;
  });
}

function tables(all: readonly ShutRow[]): string[] {
  const rows = all.filter((r) => !r.several && !r.enemyOnly && !r.tower);
  const shut = rows.filter((r) => r.icon !== "lit");
  const groups: readonly Group[] = ["same moment", "cooldown", "ran out", "nothing"];
  const names = [...new Set(rows.map((r) => r.name))].map((n) => ({ n, of: rows.filter((r) => r.name === n).length, by: groups.map((g) => shut.filter((r) => r.name === n && groupOf(r) === g).length) }));
  const together = shut.filter((r) => groupOf(r) === "same moment" && r.next);
  const event = together.filter((r) => r.event !== undefined);
  return [
    `${rows.length} combo presses in ${new Set(rows.map((r) => r.log)).size} logs, ${shut.length} without a lit icon (left out: ${all.filter((r) => r.several).length} presses of fights read per target, ${all.filter((r) => r.tower && !r.several).length} of Tower 25, ${all.filter((r) => r.enemyOnly && !r.several).length} of icons only an enemy's attack lights)`,
    "  how long after its last trigger an icon was pressed (world time; a lit one stands at most just under 6 s):", ...shape(rows),
    `  by operator: ${groups.join(" / ")}`,
    ...names.filter((x) => x.by.some((k) => k > 0)).sort((a, b) => b.of - a.of).map((x) => `    ${x.n.padEnd(16)} ${x.by.join(" / ").padEnd(18)} of ${x.of}`),
    `    ${"all".padEnd(16)} ${groups.map((g) => shut.filter((r) => groupOf(r) === g).length).join(" / ").padEnd(18)} of ${rows.length}`,
    `  same moment, ${together.length} with the opener's event after the press: a median ${s(together.map((r) => (r.next as EventRow).f - r.f).sort((a, b) => a - b)[together.length >> 1] ?? 0)} s after its placed start; of the ${event.length} whose own cast event the log has, ${event.filter((r) => Math.abs((r.event as number) - (r.next as EventRow).f) <= 1.5).length} are within a frame and a half of the opener's`,
  ];
}

const lines = (f: string): string[] => readFileSync(resolve(f), "utf8").split("\n").filter(Boolean);
const s = (f: number) => (f / FPS).toFixed(2);

function main(): void {
  const args = process.argv.slice(2);
  const valueOf = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const out = valueOf("--out");
  const assume = Object.fromEntries((valueOf("--assume") ?? "").split(",").filter(Boolean).map((x) => x.split("=") as [string, string]));
  if (out) collect(resolve(out), args.filter((a, i) => !a.startsWith("--") && !["--out", "--assume"].includes(args[i - 1] ?? "")), assume);
  const from = valueOf("--from");
  if (!from) return;
  const rows = lines(from).map((l) => JSON.parse(l) as ShutRow);
  process.stdout.write(`${tables(rows).join("\n")}\n`);
  if (!args.includes("--list")) return;
  const only = args[args.indexOf("--list") + 1];
  for (const r of rows.filter((x) => x.icon !== "lit" && !x.several && !x.enemyOnly && !x.tower && (only === undefined || only.startsWith("--") || groupOf(x) === only))) {
    process.stdout.write(`${r.log} ${s(r.f)} ${r.name} ${groupOf(r)} event ${r.event === undefined ? "-" : s(r.event)} land ${r.land === undefined ? "-" : s(r.land)} prev ${r.prev === undefined ? "-" : s(r.prev)} ready ${s(r.ready)}\n`);
    if (r.last) process.stdout.write(`    last lit ${s(r.last.f)} ${r.last.by} (${r.last.what}) ${r.last.how} ${s(r.last.end)}, ${r.last.pastEnd} past its end\n`);
    for (const e of r.swallowed) process.stdout.write(`    swallowed ${s(e.f)} ${e.by} (${e.what}), ${s(e.ready - e.f)} s before the cooldown's end ${s(e.ready)}, press ${e.world} world frames after\n`);
    if (r.next) process.stdout.write(`    next ${s(r.next.f)} ${r.next.by} (${r.next.what})\n`);
    if (r.stops.length || r.prevStops.length) process.stdout.write(`    stops ${r.stops.join("; ") || "none"} | at the previous press ${r.prevStops.join("; ") || "none"}\n`);
    for (const x of r.refused.slice(-6)) process.stdout.write(`    refused ${x.slice(0, 200)}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
