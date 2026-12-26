// Round 139: does what is made, or falls due, while a stop or a slow-down runs wait out its rest? Over the development
// logs, every case with the frame it comes at if the stop's rest doesn't hold it (`free`), if it counts what the stop
// really holds until then (`run`) and, for what was on its way already, if it comes the whole stop later (`whole`: both
// engines' rule until this round), against the logged hit's or press's:
//   trigger   a trigger's own hit fired inside a stop (the firing's frame and the delay the replay's; pinned hits aren't
//             among them), with the operator's own slow-downs left out for a hit on their own clock. Liino's volleys
//             prove nothing: the replay places their tick from the log's own event
//   window    a combo pressed out of an icon lit inside a stop: the icon's end, free and run, against the press
//   due       two logged landings of one cast, a teammate's combo slow-down starting between them and the second due
//             inside it: free, run, whole
//   within    two logged landings of one cast that began inside a teammate's combo slow-down, the first inside it: does
//             its rest hold a cast pressed in it (free: no; run: yes)
// Run: node scripts/probes/timing/made-in-stop.ts --out <absolute file.jsonl> [--placement] [ids…]
//        collects (a replay per log: under the lock; --placement: the last two alone, no replay)
//      node scripts/probes/timing/made-in-stop.ts --from <file.jsonl> [--list <case>]
//        per case how the logged times lie: near which answer, and the signed errors' spread, beside the control's
// Development logs only, never a hold-out; fights read per target are left out.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { COMBO_WINDOW_FRAMES, FPS, allActions, type GameData } from "@efsim/engine";
import { castFrames, castTimeStops, devFixtures, landingsOf, logBuffReplay, placeHits, replayClockStops, type LogFixture, type LogHit, type LoggedCast, type TimeStop } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export interface Row {
  readonly log: string;
  readonly what: "trigger" | "window" | "due" | "within";
  readonly who: string;
  readonly detail: string;
  /** Frames: when it was made (or the first landing), and each answer's frame; `logged` the log's. */
  readonly from: number;
  readonly free: number;
  readonly run: number;
  readonly whole?: number;
  readonly logged?: number;
  /** What the stop running then is: its caster and kind; for a trigger's hit how far it was, of its length. */
  readonly stop: string;
  /** The logged hit of the trigger's event less the replay's (frames). */
  readonly event?: number;
}

/** The frame a clock that `stops` hold has run `frames` frames from `from`. */
export function walk(stops: readonly Pick<TimeStop, "start" | "scales">[], from: number, frames: number): number {
  let run = 0;
  let f = from;
  const last = Math.max(from, ...stops.map((s) => s.start + s.scales.length));
  while (f < last && run < frames - 1e-9) {
    run += Math.min(1, ...stops.filter((s) => s.start <= f && f < s.start + s.scales.length).map((s) => s.scales[f - s.start] as number));
    f++;
  }
  return f + Math.max(0, Math.round(frames - run));
}

const running = <T extends Pick<TimeStop, "start" | "scales">>(stops: readonly T[], at: number): T[] => stops.filter((s) => s.start <= at && at < s.start + s.scales.length);
const lost = (s: Pick<TimeStop, "scales">) => Math.round(s.scales.reduce((n, x) => n + 1 - x, 0));
const fr = (ms: number) => (ms * FPS) / 1000;

function replayRows(data: GameData, short: string, fx: LogFixture, name: (op: string) => string): Row[] {
  const { replay } = logBuffReplay(data, fx);
  const stops = replayClockStops(replay);
  const { byLanding } = landingsOf(replay, fx);
  const taken = new Set<LogHit>(byLanding.values());
  const rows: Row[] = [];
  const kits = new Map(fx.team.map((b) => [b.operator, data.kits.operators[b.operator]] as const));
  for (const l of replay.hits) {
    if (!l.fired || l.ref !== undefined) continue;
    const t = kits.get(l.operator)?.triggers.find((x) => x.id === l.fired!.trigger);
    const action = t && allActions(t.do).find((a) => a.kind === "hits" && a.hits.some((h) => h.id === l.hitId));
    if (!t || action?.kind !== "hits") continue;
    const hit = action.hits.find((h) => h.id === l.hitId)!;
    const its = stops.filter((s) => action.world || s.operator !== l.operator);
    const at = l.frame;
    // Its delay after the trigger acts, by its place among the firing's landings of the hit: what the replay's landing
    // comes later than that is what the stops after the firing held.
    const together = replay.hits.filter((x) => x.fired?.trigger === t.id && x.fired.frame === l.fired!.frame && x.operator === l.operator && x.hitId === l.hitId && x.ref === undefined).sort((a, b) => a.frame - b.frame);
    const frames = [...(hit.frames ?? [0])].sort((a, b) => a - b);
    if (together.length % frames.length !== 0) continue;
    const delay = frames[Math.floor((together.indexOf(l) * frames.length) / together.length)] as number;
    if (delay < 1) continue;
    const holding = running(its, l.fired.frame);
    const run = Math.max(at, walk(its.filter((s) => s.start + s.scales.length > l.fired!.frame), l.fired.frame, delay));
    const own = byLanding.get(l);
    // The logged hit of its events nearest either answer that no other landing stands for.
    const near = fx.hits
      .filter((h) => h.operator === l.operator && hit.events.includes(h.event) && (h === own || !taken.has(h)))
      .map((h) => fr(h.t))
      .filter((f) => f > at - 12 && f < run + 12)
      .sort((a, b) => Math.min(Math.abs(a - at), Math.abs(a - run)) - Math.min(Math.abs(b - at), Math.abs(b - run)))[0];
    // How the log's time of the event lies to the replay's (a hit's): the anchor's own error.
    const m = /^hit (\S+) (\S+)$/.exec(l.fired.event);
    const event = m ? replay.hits.find((x) => x.frame === l.fired!.frame - (t.delay ?? 0) && x.operator === m[1] && x.skillId === m[2] && byLanding.has(x)) : undefined;
    const cast = Math.max(-1, ...replay.made.filter((x) => x.cast.operator === l.operator && x.frame <= l.fired!.frame).map((x) => x.frame));
    rows.push({
      log: short, what: "trigger", who: name(l.operator), detail: `${t.id} ${l.hitId}${action.world ? " world" : ""} after ${delay}`, from: l.fired.frame, free: at, run, ...(near !== undefined ? { logged: near } : {}),
      stop: holding.map((s) => `${name(s.operator)} ${s.kind ?? "slow-down"} ${l.fired!.frame - s.start}/${s.scales.length}${cast > s.start ? ", their cast inside it" : ""}`).join("+"),
      ...(event ? { event: fr(byLanding.get(event)!.t) - event.frame } : {}),
    });
  }
  const forced = (k: string) => k === "forced" || k === "ahead";
  for (const m of replay.made) {
    if (m.cast.kind !== "combo" || m.cast.teammate || m.frame < 1) continue;
    const { operator } = m.cast;
    const real = (replay.windowHistory ?? []).filter((w) => (w.key === operator || w.key === `${operator}>${m.skillId}`) && w.first.frame <= m.frame && !forced(w.first.kind)).at(-1);
    const opening = real ? [real.first, ...real.refreshes].filter((e) => e.frame <= m.frame).at(-1) : undefined;
    if (!real || !opening || (real.press !== undefined && real.press.frame < m.frame)) continue;
    const inside = running(stops, opening.frame);
    const later = stops.filter((s) => s.start > opening.frame);
    rows.push({ log: short, what: "window", who: name(operator), detail: opening.by ?? "", from: opening.frame, free: walk(later, opening.frame, COMBO_WINDOW_FRAMES), run: walk([...inside, ...later], opening.frame, COMBO_WINDOW_FRAMES), logged: m.frame, stop: inside.map((s) => `${name(s.operator)} ${s.kind ?? "slow-down"}`).join("+") });
  }
  return rows;
}

function placementRows(data: GameData, short: string, fx: LogFixture, name: (op: string) => string): Row[] {
  const placement = placeHits(data, fx);
  const stops = castTimeStops(data, placement.casts, castFrames(placement));
  const rows: Row[] = [];
  const landings = new Map<LoggedCast, { t: number; frame: number }[]>();
  for (const [h, p] of placement.hits) {
    // On the cast's own clock: no landing of an entity's or a projectile's.
    if (p.frame === undefined || p.sameAs !== undefined || !p.hits.length || p.hits.some((x) => x.world || x.launch !== undefined || x.enemyDelay !== undefined)) continue;
    landings.set(p.cast, [...(landings.get(p.cast) ?? []), { t: fr(h.t), frame: p.frame }]);
  }
  const label = (s: TimeStop) => `${name(s.operator)} ${s.kind}`;
  for (const [cast, ls] of landings) {
    ls.sort((a, b) => a.frame - b.frame);
    const others = stops.filter((s) => s.operator !== cast.operator);
    for (let i = 1; i < ls.length; i++) {
      const [a, b] = [ls[i - 1]!, ls[i]!];
      const d = b.frame - a.frame;
      if (d < 2) continue;
      const at = Math.round(a.t);
      const between = others.filter((s) => s.start > at && s.start < at + d);
      const inside = running(others, at);
      const row = { log: short, who: name(cast.operator), detail: `${cast.kind} ${cast.skillId.replace(/^chr_\d+_[a-z]+_/, "")} ${a.frame}→${b.frame}`, from: at, free: at + d, logged: b.t - a.t + at };
      const [s] = between;
      if (between.length === 1 && s && !inside.length && s.kind === "combo") rows.push({ ...row, what: "due", run: walk([s], at, d), whole: at + d + lost(s), stop: label(s) });
      const [r] = inside;
      if (inside.length === 1 && !between.length && r && r.kind === "combo" && fr(cast.start) > r.start + 1) rows.push({ ...row, what: "within", run: walk([r], at, d), stop: label(r) });
    }
  }
  return rows;
}

const quantile = (xs: readonly number[], q: number) => [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))] ?? NaN;

function print(rows: readonly Row[], list: string | undefined): void {
  const say = (s: string) => process.stdout.write(`${s}\n`);
  const spread = (xs: readonly number[]) => (xs.length ? [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => quantile(xs, q).toFixed(1).padStart(6)).join(" ") : "none");
  for (const what of ["trigger", "due", "within"] as const) {
    const all = rows.filter((r) => r.what === what);
    const seen = all.filter((r) => r.logged !== undefined);
    // The answers at least 5 frames apart: the log tells them.
    const apart = (r: Row) => Math.max(Math.abs(r.run - r.free), r.whole === undefined ? 0 : Math.abs(r.whole - r.run)) >= 5;
    const cases = seen.filter(apart);
    say(`${what}: ${cases.length} cases with their answers 5 frames apart (${all.filter(apart).length - cases.length} more without a logged hit); logged less each answer, frames at 10% 25% 50% 75% 90%`);
    for (const k of ["free", "run", "whole"] as const) {
      const xs = cases.filter((r) => r[k] !== undefined).map((r) => (r.logged as number) - (r[k] as number));
      if (xs.length) say(`  ${k.padEnd(6)} ${spread(xs)}   within 2 frames ${xs.filter((x) => Math.abs(x) <= 2).length}, nearest of the answers ${cases.filter((r) => r[k] !== undefined && (["free", "run", "whole"] as const).every((o) => r[o] === undefined || Math.abs((r.logged as number) - (r[k] as number)) <= Math.abs((r.logged as number) - (r[o] as number)))).length}`);
    }
    if (what === "trigger") say(`  control, fired with no stop running: ${spread(seen.filter((r) => r.stop === "").map((r) => (r.logged as number) - r.free))} (${seen.filter((r) => r.stop === "").length})`);
    if (list === what) for (const r of cases) say(`    ${r.log} ${(r.from / FPS).toFixed(2)} ${r.who} ${r.detail} [${r.stop}]: free ${r.free - r.from}, run ${r.run - r.from}${r.whole !== undefined ? `, whole ${r.whole - r.from}` : ""}, logged ${((r.logged as number) - r.from).toFixed(1)}${r.event !== undefined ? ` (event ${r.event.toFixed(1)})` : ""}`);
  }
  const windows = rows.filter((r) => r.what === "window");
  const inside = windows.filter((r) => r.run > r.free);
  const past = (r: Row) => (r.logged as number) - r.free;
  say(`window: ${windows.length} presses out of an unused icon, ${inside.length} of one lit inside a stop; of those pressed before the end without the stop's rest ${inside.filter((r) => past(r) < 0).length}, after it and before the end with it ${inside.filter((r) => past(r) >= 0 && (r.logged as number) < r.run).length}, within 30 frames after both ${inside.filter((r) => (r.logged as number) >= r.run && (r.logged as number) < r.run + 30).length}`);
  const plain = windows.filter((r) => r.run === r.free);
  say(`  control, lit with no stop running (${plain.length}): in the 30 frames before the end ${plain.filter((r) => past(r) < 0 && past(r) >= -30).length}, in the 30 after it ${plain.filter((r) => past(r) >= 0 && past(r) < 30).length}`);
  if (list === "window") for (const r of inside.filter((x) => past(x) > -30 && past(x) < 200)) say(`    ${r.log} ${(r.from / FPS).toFixed(2)} ${r.who} ${r.detail} [${r.stop}]: free ${r.free - r.from}, run ${r.run - r.from}, pressed ${(r.logged as number) - r.from}`);
}

function main(argv: readonly string[]): void {
  const at = (o: string) => (argv.includes(o) ? argv[argv.indexOf(o) + 1] : undefined);
  const out = at("--out");
  if (out) {
    const file = resolve(out);
    const ids = argv.filter((a, i) => !a.startsWith("--") && !["--out", "--from", "--list"].includes(argv[i - 1] ?? ""));
    writeFileSync(file, "");
    const data = loadGameData();
    const name = (op: string) => data.operators[op]?.name ?? op;
    const write = (rows: readonly Row[]) => appendFileSync(file, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
      if (fx.severalTargets) continue;
      write(placementRows(data, short, fx, name));
      if (!argv.includes("--placement")) write(replayRows(data, short, fx, name));
    }
  }
  const from = at("--from") ?? out;
  if (from) print(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row), at("--list"));
  process.stdout.write("EFSIM-DONE made-in-stop pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
