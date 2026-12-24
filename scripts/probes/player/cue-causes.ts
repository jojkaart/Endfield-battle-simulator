// Round 117 (the roadmap's "Anticipation in the player model"): are the logged players faster on cues they could expect?
// Per logged press of each development log's replay (gatesview.ts earliestRows: the first frame it could have started, the
// gate that held it before) what set the cue off, and when the player last pressed something:
//   - `cause`: `skill` a battle skill, combo or ultimate the player pressed; `attack` a basic attack of the operator they
//     control (`final`: its Final Strike or a finisher); `auto` a teammate's own basic attack; `trigger` a kit trigger's
//     own hit, or a burst; `enemy` an attack of the enemy's (none so far: no log shows them, so such a press has no
//     icon); `time` nothing of anyone's lands or starts there (SP by itself, a buff's end, a cooldown);
//   - `lead`: frames from that cast's start to the cue;
//   - `usual`: of the fight's other casts of that skill, the share that set off the same icon (1: it always does);
//   - `signed`: the delay, below 0 where the game's own opener came after the press (the replay then opened the window
//     for it: a timing error of a few frames, or a press on the opener's own frame), absent for a press nothing explains;
//   - `atOnce`: of a press that couldn't have started a frame before, whether it could on its own frame, and what held it;
//   - `busy`: the player's other presses between the cue and this press; `after`: frames since the last one before it;
//   - `older`: combo icons that were up before this one; `stopped`: the frames of an ultimate's stop in the delay;
//   - `ready`: of a press that waited for SP, the combos and ultimates that could start as its SP was there (round 119).
// --from prints the comparisons, each inside one log and then over the logs, with the presses that say something else
// left out in steps (docs/design/rules.md "Expected cues"; round 117's answer: the same player presses an icon as fast
// whether that skill always lights it or seldom does); and the presses SP held up, by whether the player waited for it
// ("Where the player looks" there; round 119).
// Usage: node scripts/probes/player/cue-causes.ts --rows <file.jsonl> [ids…]     (about 15 min of one thread for all:
//          node scripts/with-lock.ts --kind single --name cue-causes node scripts/probes/player/cue-causes.ts --rows …)
//        node scripts/probes/player/cue-causes.ts --from <file.jsonl>[,<file.jsonl>…]

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS, advance, kitSkill, spAt, startsNow, windowKey, type GameData, type LandedHit, type WindowEvent } from "@efsim/engine";
import { devFixtures, earliestClass, earliestGates, earliestRows, fixtureData, logBuffReplay, type DevFixture, type EarliestRow } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export type Cause = "skill" | "attack" | "final" | "auto" | "trigger" | "enemy" | "time";

/** A logged press with what set its cue off (the file's header says each field). */
export interface CueRow extends EarliestRow {
  readonly cls: string;
  readonly cause?: Cause;
  /** The skill behind it, its operator's own or another's; the event that opened a window. */
  readonly by?: string;
  readonly event?: string;
  readonly lead?: number;
  readonly usual?: number;
  readonly signed?: number;
  readonly atOnce?: { readonly starts: boolean; readonly held: readonly string[] };
  readonly busy: number;
  readonly after?: number;
  readonly older: number;
  readonly stopped: number;
  readonly ready?: readonly string[];
  /** A press with a ring to wait for (KitSkill.pressRing). */
  readonly ring?: true;
  /** The logged press against the replay's (frames), where the log has its event. */
  readonly logged?: number;
}

/** How far after a press its opener may land and still be the one it was for (frames). */
const OPENER_LATE = 8;
/** How far back an infliction or a hit is looked for behind a burst (frames). */
const BURST_BACK = 25;

/** What set a cue off, and the cast it was (its place among the replay's). */
interface Found extends Pick<CueRow, "cause" | "by" | "lead"> {
  readonly cast?: number;
}

const CAUSES: readonly (Cause | undefined)[] = ["skill", "final", "attack", "auto", "trigger"];

function rowsOf(raw: GameData, { short, fx }: DevFixture): CueRow[] {
  const data = fixtureData(raw, fx);
  const { replay } = logBuffReplay(data, fx);
  const ctx = replay.context?.();
  if (!ctx) return [];
  const made = replay.made.filter((m) => m.skillId && !m.cast.unlogged);
  const byIndex = new Map(made.map((m) => [m.index, m]));
  const pressed = made.filter((m) => m.cast.kind !== "basic").map((m) => m.frame).sort((a, b) => a - b);
  const hitsAt = new Map<number, LandedHit[]>();
  for (const h of replay.hits) hitsAt.set(h.frame, [...(hitsAt.get(h.frame) ?? []), h]);

  const causeOfHit = (h: LandedHit, frame: number): Found => {
    const cast = h.cast === undefined ? undefined : byIndex.get(h.cast);
    if (!cast) return { cause: "trigger", ...(h.fired ? { by: h.fired.trigger } : {}) };
    const found = { by: cast.skillId, lead: frame - cast.frame, cast: cast.index };
    if (cast.cast.kind !== "basic") return { cause: "skill", ...found };
    if (cast.cast.teammate) return { cause: "auto", ...found };
    const last = "finalStrike" in h && h.finalStrike === true;
    return { cause: last || data.skills[cast.skillId]?.timing?.specification === 8 ? "final" : "attack", ...found };
  };
  /** What a frame's change came from: whoever's hit or cast is there, the player's own presses first. */
  const causeAt = (frame: number, operator?: string, back = 0): Found => {
    for (let f = frame; f >= frame - back; f--) {
      const cast = made.find((m) => m.frame === f && m.cast.kind !== "basic" && (operator === undefined || m.cast.operator === operator));
      const hits = (hitsAt.get(f) ?? []).filter((h) => operator === undefined || h.operator === operator);
      const causes = hits.map((h) => causeOfHit(h, frame));
      const best = causes.sort((a, b) => CAUSES.indexOf(a.cause) - CAUSES.indexOf(b.cause))[0];
      if (best && best.cause !== "trigger") return best;
      if (cast) return { cause: "skill", by: cast.skillId, lead: frame - f, cast: cast.index };
      if (best) return best;
    }
    return { cause: "time" };
  };

  const OPENS: readonly WindowEvent["kind"][] = ["opened", "refreshed", "replaced", "shut", "ahead"];
  const openings = (replay.windowEvents ?? []).filter((e) => e.event && OPENS.includes(e.kind));
  const causeOfWindow = ({ event, frame }: WindowEvent, at = frame): Found => {
    if (!event || event.type === "attacked" || event.type === "enemyCharge" || event.type === "perfectDodge") return { cause: "enemy" };
    if (event.type === "buffEnded" || event.type === "comboCooldownEnded") return { cause: "time" };
    const isOwners = ["hit", "cast", "status", "buffApplied"].includes(event.type);
    return causeAt(at, isOwners ? event.operator : undefined, event.kind === "burst" ? BURST_BACK : 0);
  };
  /** By window and the skill behind its opening, the casts that did. */
  const lit = new Map<string, Set<number>>();
  for (const e of openings) {
    const { by, cast } = causeOfWindow(e);
    const key = `${e.key}|${by}`;
    if (cast !== undefined) lit.set(key, (lit.get(key) ?? new Set()).add(cast));
  }
  const usualOf = (key: string, { by, cast }: Found): Pick<CueRow, "usual"> => {
    const others = made.filter((m) => m.skillId === by && m.index !== cast).map((m) => m.index);
    const did = lit.get(`${key}|${by}`);
    return others.length === 0 ? {} : { usual: others.filter((i) => did?.has(i)).length / others.length };
  };

  const at = new Map(made.map((m) => [`${m.cast.operator}|${m.skillId}|${m.frame}`, m]));
  return earliestRows(raw, short, fx, { replay }).map((row): CueRow => {
    const { operator, skillId, frame, delay } = row;
    const press = at.get(`${operator}|${skillId}|${frame}`);
    const cls = earliestClass(row);
    let cue = frame - delay;
    let signed: number | undefined = cls === "forced" ? undefined : delay;
    let found: Found & Pick<CueRow, "event" | "usual"> = {};
    const before = cls === "forced" ? replay.stateAt(frame - 1) : null;
    const atOnce = before && { starts: startsNow(ctx, advance(ctx, before, frame), { operator, skill: skillId }), held: earliestGates(ctx, before, operator, skillId, row.kind, frame - 1) };
    const skill = kitSkill(ctx, operator, skillId);
    if (row.kind === "combo" && (cls === "icon" || cls === "forced")) {
      const key = windowKey(ctx, operator, skillId);
      const mine = openings.filter((e) => e.key === key);
      const own = cls === "icon"
        ? mine.find((e) => e.frame === cue && e.kind !== "shut")
        : mine.find((e) => e.kind === "ahead" && e.frame === frame) ?? mine.find((e) => e.frame >= frame - 1 && e.frame <= frame + OPENER_LATE);
      if (own?.event) {
        if (cls === "forced") {
          cue = own.frame;
          signed = Math.min(0, frame - cue);
        }
        const { type, kind, what } = own.event;
        const cause = causeOfWindow(own);
        found = { event: [type, kind, what].filter(Boolean).join(" "), ...cause, ...usualOf(key, cause) };
      }
    } else if (cls === "gauge" || cls === "ultimate" || cls === "stagger") {
      const [now, last] = [replay.stateAt(cue), replay.stateAt(cue - 1)];
      const jumps = cls !== "gauge" || (now !== null && last !== null && spAt(now, cue) - spAt(last, cue - 1) > 1);
      found = jumps ? causeAt(cue) : { cause: "time" };
    }
    const mine = pressed.filter((f) => f !== frame);
    const lastBefore = mine.filter((f) => f <= frame).at(-1);
    const stops = replay.appliedStops.filter((s) => s.ultimate);
    const stopped = stops.reduce((sum, s) => sum + Math.max(0, Math.min(frame, s.start + s.scales.length) - Math.max(cue, s.start)), 0);
    const older = new Set((replay.windowHistory ?? []).filter((w) => w.operator !== operator && w.first.frame < cue && w.end.frame >= cue && w.end.how !== "ran out").map((w) => w.operator)).size;
    const there = cls === "gauge" ? replay.stateAt(cue) : null;
    const others = [...ctx.kits].flatMap(([owner, kit]) => kit.skills.filter((s) => s.kind === "combo" || s.kind === "ultimate").map((s) => ({ operator: owner, skill: s.skillId })));
    const ready = there && others.filter((s) => startsNow(ctx, there, s)).map((s) => s.skill);
    const event = press?.cast.pressedAt;
    const { cast: _cast, ...told } = found;
    return {
      ...row, cls, ...told, ...(signed !== undefined ? { signed } : {}), ...(atOnce ? { atOnce } : {}),
      busy: mine.filter((f) => f >= cue && f < frame).length,
      ...(lastBefore !== undefined ? { after: frame - lastBefore } : {}),
      older, stopped, ...(ready ? { ready } : {}),
      ...(skill?.pressRing !== undefined ? { ring: true as const } : {}),
      ...(event !== undefined ? { logged: Math.round((event * FPS) / 1000) - frame } : {}),
    };
  });
}

// --from: the comparisons.

const seconds = (frames: number) => (frames / FPS).toFixed(2);
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);
const at = (xs: readonly number[], p: number) => sorted(xs)[Math.floor(p * (xs.length - 1))] as number;
const share = (xs: readonly number[], frames: number) => `${((100 * xs.filter((x) => x <= frames).length) / xs.length).toFixed(0)}%`.padStart(4);
const delays = (rows: readonly CueRow[]) => rows.map((r) => r.signed as number);

function spread(name: string, xs: readonly number[]): string {
  if (!xs.length) return `  ${name.padEnd(40)}    0`;
  return `  ${name.padEnd(40)} ${String(xs.length).padStart(4)}  ${[0.1, 0.25, 0.5, 0.75, 0.9].map((p) => seconds(at(xs, p))).join("  ")}   ${share(xs, 3)} ${share(xs, 6)}`;
}

/** A generator with a seed: the same errors at each run. */
function draws(seed: number): () => number {
  let x = seed;
  return () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

/**
 * Two kinds of press inside each log, then over the logs that have both, weighted by what each can tell (n·m / (n + m)):
 * how often a press of the first kind is the quicker, the median of the differences, and the ratio of the mean log delays
 * (a delay under 3 frames as 3). The errors are from drawing the logs again.
 */
function within(name: string, rows: readonly CueRow[], first: (r: CueRow) => boolean, second: (r: CueRow) => boolean): string {
  const logs = new Map<string, readonly [number[], number[]]>();
  for (const r of rows) {
    const pair = logs.get(r.log) ?? [[], []];
    if (first(r)) pair[0].push(r.signed as number);
    else if (second(r)) pair[1].push(r.signed as number);
    logs.set(r.log, pair);
  }
  const both = [...logs.values()].filter(([a, b]) => a.length && b.length).map(([a, b]) => {
    const apart = a.flatMap((x) => b.map((y) => y - x));
    const logMean = (xs: readonly number[]) => xs.reduce((s, x) => s + Math.log(Math.max(x, 3)), 0) / xs.length;
    const quicker = apart.reduce((s, d) => s + (d > 0 ? 1 : d === 0 ? 0.5 : 0), 0) / apart.length;
    return { weight: (a.length * b.length) / (a.length + b.length), values: [quicker, (at(apart, 0.5) - at(apart.map((d) => -d), 0.5)) / 2 / FPS, logMean(b) - logMean(a)], n: [a.length, b.length] };
  });
  if (both.length < 5) return `  ${name.padEnd(48)} only ${both.length} logs`;
  const mean = (xs: typeof both, i: number) => xs.reduce((s, x) => s + x.weight * (x.values[i] as number), 0) / xs.reduce((s, x) => s + x.weight, 0);
  const next = draws(7);
  const again = Array.from({ length: 1000 }, () => both.map(() => both[Math.floor(next() * both.length)] as (typeof both)[number]));
  const told = [0, 1, 2].map((i) => {
    const values = again.map((xs) => mean(xs, i));
    const m = values.reduce((s, x) => s + x, 0) / values.length;
    const se = Math.sqrt(values.reduce((s, x) => s + (x - m) ** 2, 0) / values.length);
    return i < 2 ? `${mean(both, i).toFixed(2)} ± ${se.toFixed(2)}` : `×${Math.exp(mean(both, i)).toFixed(2)} ± ${(se * Math.exp(mean(both, i))).toFixed(2)}`;
  });
  const n = [0, 1].map((i) => both.reduce((s, x) => s + (x.n[i] as number), 0));
  return `  ${name.padEnd(48)} ${String(both.length).padStart(3)}  ${n.join("/").padStart(9)}  ${told.join("   ")}`;
}

function report(rows: readonly CueRow[]): string {
  const icons = rows.filter((r) => r.kind === "combo" && (r.cls === "icon" || r.cls === "forced") && r.signed !== undefined && r.cause !== "enemy");
  const alone = icons.filter((r) => !r.ring && r.busy === 0);
  const plain = alone.filter((r) => !r.older && !r.stopped);
  const isAttack = (r: CueRow) => r.cause === "attack" || r.cause === "final";
  const isSkill = (r: CueRow) => r.cause === "skill";
  const usually = (r: CueRow) => (r.usual ?? 0) >= 0.75;
  const head = `${"".padEnd(44)}  n   p10   p25   p50   p75   p90   ≤0.1 s ≤0.2 s`;
  const lines = [`${rows.length} presses, ${icons.length} on a combo's icon; delays in seconds`, "", head];
  for (const [name, kept] of [["every icon press", icons], ["no other press between", alone], ["and no ring, older icon or ultimate stop", plain]] as const) {
    lines.push(spread(name, delays(kept)));
    for (const [cause, is] of [["lit by an own skill", isSkill], ["by an own attack", isAttack], ["by a trigger's hit or a burst", (r: CueRow) => r.cause === "trigger"], ["by a teammate's own attack", (r: CueRow) => r.cause === "auto"], ["by time", (r: CueRow) => r.cause === "time"]] as const) lines.push(spread(`  ${cause}`, delays(kept.filter(is))));
  }
  const between = icons.filter((r) => !r.ring && r.busy > 0);
  lines.push(spread("another press between: from the icon", delays(between)), spread("  from the last press", between.flatMap((r) => r.after ?? [])));
  const locks = rows.filter((r) => r.busy === 0 && (r.cls === "lock" || (r.atOnce?.starts && r.atOnce.held.join() === "lock")));
  lines.push(spread("no icon: an own action's end", locks.map((r) => r.signed ?? 0)));
  for (const cls of ["ultimate", "gauge", "stagger"]) lines.push(spread(`no icon: ${cls}`, delays(rows.filter((r) => r.cls === cls && r.busy === 0 && r.signed !== undefined))));
  const spent = rows.filter((r) => r.cls === "gauge");
  const somethingElse = (r: CueRow) => (r.ready?.length ?? 0) + r.older > 0;
  const waits = [
    ["SP was the last gate", spent],
    ["  nothing pressed since, nothing else ready", spent.filter((r) => !r.busy && !somethingElse(r))],
    ["  a combo or ultimate ready, and left", spent.filter((r) => !r.busy && somethingElse(r))],
    ["  something else pressed since", spent.filter((r) => r.busy)],
  ] as const;
  lines.push("", head, ...waits.map(([name, of]) => spread(name, of.map((r) => r.signed ?? r.delay))));
  lines.push(spread("    from that last press", spent.flatMap((r) => (r.busy ? (r.after ?? []) : []))));
  lines.push("", "Inside one log                                    logs   presses  first quicker   by (s)          slower by");
  for (const [name, kept] of [["every icon press", icons], ["no ring, no press between, older icon or stop", plain], ["those within 2 s", plain.filter((r) => (r.signed as number) <= 2 * FPS)]] as const) {
    lines.push(name, within("lit by an own skill / by an own attack", kept, isSkill, isAttack), within("own skill / anything else", kept, isSkill, (r) => !isSkill(r)));
    lines.push(within("own skill: it usually lights it / it seldom does", kept.filter((r) => isSkill(r) && r.usual !== undefined), usually, () => true));
    lines.push(within("own attack: usually / seldom", kept.filter((r) => isAttack(r) && r.usual !== undefined), usually, () => true));
    lines.push(within("own skill, cast 0.3 to 1 s before / longer", kept.filter((r) => isSkill(r) && (r.lead ?? 0) > 0.3 * FPS), (r) => (r.lead as number) <= FPS, () => true));
  }
  const byLog = new Map<string, number[]>();
  for (const r of plain) byLog.set(r.log, [...(byLog.get(r.log) ?? []), r.signed as number]);
  const fast = (xs: readonly number[]) => xs.filter((x) => x <= 0.2 * FPS).length;
  const [p, some] = [fast(delays(plain)) / plain.length, [...byLog.values()].filter((xs) => xs.length >= 4)];
  const chi = some.reduce((s, xs) => s + (fast(xs) - xs.length * p) ** 2 / (xs.length * p * (1 - p)), 0);
  const medians = sorted([...byLog.values()].filter((xs) => xs.length >= 6).map((xs) => at(xs, 0.5)));
  lines.push("", `Between logs: within 0.2 s of the icon ${(100 * p).toFixed(0)}% of the plain presses; chi² ${chi.toFixed(0)} on ${some.length - 1} over the logs with 4 or more;`);
  lines.push(`the medians of the ${medians.length} logs with 6 or more: tenth ${seconds(at(medians, 0.1))}, middle ${seconds(at(medians, 0.5))}, ninetieth ${seconds(at(medians, 0.9))}`);
  return `${lines.join("\n")}\n`;
}

function main(argv: readonly string[]): number {
  const opt = (name: string) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const file = opt("--rows");
  if (file) {
    const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--rows");
    const raw = loadGameData();
    writeFileSync(file, "");
    for (const log of devFixtures(ids.length ? { ids } : {})) {
      const rows = rowsOf(raw, log);
      appendFileSync(file, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
      process.stderr.write(`cue-causes ${log.short}: ${rows.length} presses\n`);
    }
    process.stdout.write("EFSIM-DONE cue-causes pass\n");
  }
  const from = opt("--from");
  if (from) process.stdout.write(report(from.split(",").flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CueRow))));
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
