// Round 72 (the round-71-rossi-combo-ultimate report point 2): what an operator presses during her own ultimate, and
// which of her combo windows run out under its cantCastSkill channel (docs/design/assumptions.md
// "combo-window-ultimate", in-game test 140: the owner saw Rossi's combo icon greyed out while she performs her
// ultimate). Round 71 answered it with two scratch scripts that left with their worktree; this is them as a probe.
// Per development log, from the log check's replay (logBuffReplay):
//   1. each logged ultimate with a cantCastSkill channel (SkillTiming.channels) and its operator's next logged cast:
//      inside the channel (the replay placed it before the channel's end: placement, not a press the game allows), at
//      its end (within CHANNEL_EDGE_FRAMES), after it inside the ultimate's action (it cuts the recovery), or after
//      the action; the channel's and the action's ends are world frames of the ultimate's running action
//      (Acting.frame, its skips), read from the replay's state just before the next cast;
//   2. each combo window stretch of the window history (BuffReplay.windowHistory) of hers lit while that channel ran
//      (its last window started before the channel's end) that ran out after the ultimate's start, under the channel
//      or after it; `held`, the frames combo-window-ultimate `held` would add to it (timeline/casting.ts
//      ultimateChannelHold: the channel's own frames from the window's start, at her own slow-downs' scale); and her
//      next logged combo press within FOLLOW_SECONDS: on a window the replay found shut (MadeCast.window null) inside
//      the `held` frames (the press `held` explains: round 71's d572 128.00 s Rossi, 8555 53.70 s Camille), shut
//      later, on a new window, or none.
// Then per operator the counts (part 1 by the next cast's kind) and, with --list, every combo inside or at the end
// and every run-out with its press. Hold-out logs are never read (devFixtures).
// Run: node scripts/probes/timing/own-channel.ts [ids…] [--operator <name|id>] [--list] [--assume <id>=<r>]
// (every development log by default, about 10 min of one thread: under the lock,
//  node scripts/with-lock.ts --name own-channel --kind single node scripts/probes/timing/own-channel.ts --list;
//  a few ids run at once).

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { FPS, secondsOf, type GameData, type SkillTiming, type TimelineState } from "@efsim/engine";
import { devFixtures, fixtureData, logBuffReplay, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** A press this close to the channel's end (frames, either side) is "at its end". */
export const CHANNEL_EDGE_FRAMES = 1;
/** A run-out window's press looked for this long after it. */
export const FOLLOW_SECONDS = 10;

/** Where an operator's next logged cast after her ultimate came (part 1). */
export type NextPlace = "inside" | "at end" | "after channel" | "after action";

/** One logged ultimate with a cantCastSkill channel and the operator's next logged cast. */
export interface UltimateRow {
  readonly log: string;
  readonly operator: string;
  readonly frame: number;
  /** The channel's and the action's ends, world frames (the replay's state before the next cast). */
  readonly channelEnd: number;
  readonly actionEnd: number;
  /** The next logged cast of hers: its kind, skill, frame and place; absent: none in the fight. */
  readonly next?: { readonly kind: string; readonly skillId: string; readonly frame: number; readonly place: NextPlace };
}

/** One window stretch of hers lit while her own ultimate's channel ran, which ran out (part 2). */
export interface RunOutRow {
  readonly log: string;
  readonly operator: string;
  /** The window ran out at this frame; the channel's end (world frames); the frames `held` would add. */
  readonly frame: number;
  readonly channelEnd: number;
  readonly held: number;
  /** The next logged combo press of hers within FOLLOW_SECONDS: its frame and whether the replay found its window shut. */
  readonly press?: { readonly frame: number; readonly shut: boolean };
}

/** A run-out's class: its press on a shut window within the `held` frames, a shut one later, a new window, or none. */
export function runOutClass(r: RunOutRow): "held opens it" | "shut later" | "new window" | "no press" {
  if (!r.press) return "no press";
  if (!r.press.shut) return "new window";
  return r.press.frame <= r.frame + r.held ? "held opens it" : "shut later";
}

/** The world frame a running action reaches its own frame `x` (timeline/timing.ts actionFrame: its jumps' skips counted). */
export function actionFrameOf(cur: NonNullable<TimelineState["acting"][string]>, x: number): number {
  let f = cur.frame + x;
  for (const j of cur.skips ?? []) {
    if (x <= j.from) continue;
    if (x < j.to) return j.at;
    f -= j.length;
  }
  return f;
}

/** The last frame of a skill's cantCastSkill channels (its own frames), or null: none. */
export function channelEndOf(t: SkillTiming | null | undefined): number | null {
  const ends = (t?.channels ?? []).filter((c) => c.cantCastSkill && !c.finisher).map((c) => c.to);
  return ends.length ? Math.max(...ends) : null;
}

/** A log's rows (its replay once). */
export function ownChannelRows(data: GameData, log: string, fx: LogFixture, assume?: Readonly<Record<string, string>>): { readonly ultimates: UltimateRow[]; readonly runOuts: RunOutRow[] } {
  data = fixtureData(data, fx);
  const { replay } = logBuffReplay(data, fx, assume && Object.keys(assume).length ? { assume } : {});
  const made = replay.made.filter((m) => !m.cast.unlogged && m.skillId);
  const ultimates: UltimateRow[] = [];
  const runOuts: RunOutRow[] = [];
  for (const [i, u] of made.entries()) {
    if (u.cast.kind !== "ultimate") continue;
    const t = data.skills[u.skillId]?.timing;
    const end = channelEndOf(t);
    if (end === null || !t) continue;
    const op = u.cast.operator;
    const n = made.slice(i + 1).find((m) => m.cast.operator === op);
    // The ultimate's own action as the state just before the next cast (or at the fight's end) holds it.
    const at = n ? n.frame - 1 : u.frame + t.durationFrames;
    const cur = replay.stateAt(Math.max(u.frame, at))?.acting[op];
    const running = cur && cur.cast === u.index ? cur : undefined;
    const channelEnd = running ? actionFrameOf(running, end) : u.frame + end;
    const actionEnd = running ? actionFrameOf(running, t.durationFrames) : u.frame + t.durationFrames;
    const place = (f: number): NextPlace => (!running ? "after action" : Math.abs(f - channelEnd) <= CHANNEL_EDGE_FRAMES ? "at end" : f < channelEnd ? "inside" : f < actionEnd ? "after channel" : "after action");
    ultimates.push({ log, operator: op, frame: u.frame, channelEnd, actionEnd, ...(n ? { next: { kind: n.cast.kind ?? "", skillId: n.skillId, frame: n.frame, place: place(n.frame) } } : {}) });
    if (!running || u.skillId !== running.skill) continue;
    // Part 2: her windows lit while this channel ran that ran out after the ultimate's start.
    for (const w of replay.windowHistory ?? []) {
      if (w.operator !== op || w.end.how !== "ran out" || !Number.isFinite(w.end.frame)) continue;
      const f = w.end.frame;
      if (f <= u.frame || w.end.from >= channelEnd) continue;
      // `held`'s frames from the window's start (or the ultimate's) to the channel's end, at her own slow-downs' scale.
      const from = Math.max(0, Math.max(w.end.from, u.frame) - running.frame + (running.skips ?? []).filter((k) => k.at <= Math.max(w.end.from, u.frame)).reduce((a, k) => a + k.length, 0));
      let held = 0;
      for (let p = from; p < end; p++) {
        let scale = 1;
        for (const sd of t.slowdowns) if (p >= sd.from && p < sd.from + sd.scales.length) scale = Math.min(scale, sd.scales[p - sd.from] as number);
        held += scale;
      }
      const press = made.find((m) => m.cast.operator === op && m.cast.kind === "combo" && m.frame > f && m.frame <= f + FOLLOW_SECONDS * FPS);
      runOuts.push({ log, operator: op, frame: f, channelEnd, held: Math.round(held), ...(press ? { press: { frame: press.frame, shut: press.window === null } } : {}) });
    }
  }
  return { ultimates, runOuts };
}

const s = (f: number) => secondsOf(f).toFixed(2);

/** The summary: per operator, part 1's places by the next cast's kind, part 2's run-outs by their press; with `list` each case. */
export function ownChannelLines(data: Pick<GameData, "operators">, rows: { readonly ultimates: readonly UltimateRow[]; readonly runOuts: readonly RunOutRow[] }, list: boolean): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const ops = [...new Set([...rows.ultimates.map((r) => r.operator), ...rows.runOuts.map((r) => r.operator)])].sort((a, b) => name(a).localeCompare(name(b)));
  const places: readonly NextPlace[] = ["inside", "at end", "after channel", "after action"];
  const lines = [
    `Own ultimates with a cantCastSkill channel over ${new Set(rows.ultimates.map((r) => r.log)).size} log(s): her next logged cast inside the channel, at its end (±${CHANNEL_EDGE_FRAMES} frame), after it inside the ultimate's action, after the action (combos in brackets); then her combo windows lit while the channel ran that ran out (under it, or after), by her next combo press within ${FOLLOW_SECONDS} s: on a shut window inside the frames combo-window-ultimate \`held\` would add (held opens it), shut later, on a new window, none.`,
    "",
  ];
  const tally = { combo: new Map<NextPlace, number>(), all: new Map<NextPlace, number>() };
  for (const op of ops) {
    const u = rows.ultimates.filter((r) => r.operator === op);
    const r = rows.runOuts.filter((x) => x.operator === op);
    const by = places.map((p) => {
      const all = u.filter((x) => x.next?.place === p);
      const combo = all.filter((x) => x.next?.kind === "combo").length;
      tally.all.set(p, (tally.all.get(p) ?? 0) + all.length);
      tally.combo.set(p, (tally.combo.get(p) ?? 0) + combo);
      return `${p} ${all.length} (${combo})`;
    });
    const under = r.filter((x) => x.frame < x.channelEnd).length;
    const classes = (["held opens it", "shut later", "new window", "no press"] as const).map((c) => `${c} ${r.filter((x) => runOutClass(x) === c).length}`);
    lines.push(`${name(op)}: ${u.length} ultimate(s): ${by.join(", ")}${u.some((x) => !x.next) ? `, none after ${u.filter((x) => !x.next).length}` : ""}; windows run out ${r.length} (${under} under the channel): ${classes.join(", ")}`);
    if (!list) continue;
    for (const x of u.filter((y) => y.next?.kind === "combo" && (y.next.place === "inside" || y.next.place === "at end"))) lines.push(`  ${x.log} ${s(x.frame)}: combo at ${s(x.next?.frame ?? 0)}, ${x.next?.place} (channel to ${s(x.channelEnd)}, action to ${s(x.actionEnd)})`);
    for (const x of r) lines.push(`  ${x.log} ${s(x.frame)}: window ran out ${x.frame < x.channelEnd ? "under the channel" : "after it"} (channel to ${s(x.channelEnd)}, held +${s(x.held)} s); ${x.press ? `pressed ${s(x.press.frame)}, ${s(x.press.frame - x.channelEnd)} s after the channel, ${x.press.shut ? "on a shut window" : "on a new window"}` : "no press"}: ${runOutClass(x)}`);
  }
  lines.push("", `All: ${places.map((p) => `${p} ${tally.all.get(p) ?? 0} (${tally.combo.get(p) ?? 0})`).join(", ")}; windows run out ${rows.runOuts.length} (${rows.runOuts.filter((x) => x.frame < x.channelEnd).length} under the channel): ${(["held opens it", "shut later", "new window", "no press"] as const).map((c) => `${c} ${rows.runOuts.filter((x) => runOutClass(x) === c).length}`).join(", ")}`);
  return lines;
}

function main(argv: readonly string[]): number {
  const opt = (k: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined);
  const assume: Record<string, string> = {};
  for (const [i, a] of argv.entries())
    if (a === "--assume") {
      const [id, r] = (argv[i + 1] ?? "").split("=");
      if (!id || !r) throw new Error("own-channel: --assume takes <id>=<reading>");
      assume[id] = r;
    }
  const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--operator" && argv[i - 1] !== "--assume");
  const data = loadGameData();
  const operator = opt("--operator");
  const op = operator ? (data.operators[operator] ? operator : operatorId(data, operator)) : undefined;
  const all = { ultimates: [] as UltimateRow[], runOuts: [] as RunOutRow[] };
  for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
    if (op && !fx.team.some((b) => b.operator === op)) continue;
    const t0 = performance.now();
    const r = ownChannelRows(data, short, fx, assume);
    all.ultimates.push(...r.ultimates.filter((x) => !op || x.operator === op));
    all.runOuts.push(...r.runOuts.filter((x) => !op || x.operator === op));
    process.stderr.write(`own-channel ${short}: ${r.ultimates.length} ultimates, ${r.runOuts.length} run-outs, ${((performance.now() - t0) / 1000).toFixed(1)} s\n`);
  }
  process.stdout.write(ownChannelLines(data, all, argv.includes("--list")).join("\n") + "\nEFSIM-DONE own-channel pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
