// Usage: node scripts/probes/enemy/missed-hits.ts [fixture id…] [--rows <file.jsonl>] | --from <file.jsonl> [--no-stages]
//
// Round 148: what an enemy that moves costs in the logs (docs/design/moving-enemy.md). A Staggered enemy stands still, so
// each number stands beside the same one inside a Stagger, which is what the log check's errors and the player's own habits
// make of it; what there is more of outside is the ceiling for an enemy out of reach (dodges and hits taken are in it too).
//
// Missed hits: of each operator's damage by basic attacks, battle skills, combos and ultimates, the part the replay lands
// and the log lacks inside a cast others of whose hits are logged ("missed": before, between or after them, a whiff
// included), and the part of casts the replay cut after their last logged hit ("cut": the usual damage of the hits after
// it), but for those the operator's own next press cut, the fight's end and a stretch without an enemy. A press none of
// whose hits is logged isn't in it. By kind, by reach (engine reachClass: far casts from over 10 m) and by operator, the
// standard error over the fights.
//
// Walks: the pauses of the controlled operator before a basic attack of its own (controlled-idle.ts's rows), in percent of
// the time it is controlled outside a Stagger and inside one, by reach, operator and enemy; "same enemy": by least squares
// with each enemy its own level, so that no reach stands better for the bosses it was played against. Errors from 400
// resamplings of the fights.
//
// Fights with several targets are left out; --no-stages: the high-difficulty stages (fightCategory) too. About 5 min of
// one thread over every development log (`node scripts/with-lock.ts --name missed-hits --kind single --expect 5 node
// scripts/probes/enemy/missed-hits.ts --rows <file>`); --from prints a file's tables.

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS, effectiveKit, isStaggered, reachClass, type GameData } from "@efsim/engine";
import { awayWindows, checkLog, devFixtures, engineHits, engineReport, fightCategory, fixtureData, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import { idleFight, type IdleFight } from "./controlled-idle.ts";

const KINDS = ["basic", "battle", "combo", "ultimate"];

/** One of the replay's landings: its logged value, or what the replay thinks of one the log lacks. */
interface Hit {
  readonly operator: string;
  readonly skill: string;
  readonly hit: string;
  readonly cast: number;
  readonly value: number;
  readonly missed: boolean;
}

interface Cast {
  readonly id: number;
  readonly operator: string;
  readonly skill: string;
  readonly kind: string;
  readonly frame: number;
  readonly teammate: boolean;
  readonly staggered: boolean;
  readonly landed: readonly string[];
  readonly cut: number | null;
}

interface Fight {
  readonly log: string;
  readonly enemy: string;
  readonly stage: boolean;
  readonly end: number;
  readonly away: readonly { readonly from: number; readonly to: number }[];
  readonly total: number;
  readonly hits: readonly Hit[];
  readonly casts: readonly Cast[];
  readonly idle: IdleFight;
}

type Fixture = Parameters<typeof logBuffReplay>[1];

function fightOf(all: GameData, short: string, fx: Fixture): Fight {
  const data = fixtureData(all, fx);
  const logged = logBuffReplay(data, fx);
  const { replay } = logged;
  const byHit = engineHits(data, fx, logged);
  const { totals } = engineReport(data, fx, logged, byHit, checkLog(data, fx, { replay: logged, engineHits: byHit }));
  const key = (operator: string, skill: string, hit: string, frame: number) => `${operator}|${skill} ${hit}|${frame}`;
  const castOf = new Map(replay.hits.map((h) => [key(h.operator, h.skillId, h.hitId, h.frame), h.cast]));
  const oneSided = totals.oneSided.filter((o) => o.side === "replay").map((o) => ({ ...o, frame: Math.round((o.t * FPS) / 1000) }));
  const rowOf = new Map(oneSided.map((o) => [`${o.operator}|${o.key}|${o.frame}`, o]));
  const hits: Hit[] = [];
  const add = (operator: string, skill: string, hit: string, frame: number, value: number, missed: boolean) => {
    const cast = castOf.get(key(operator, skill, hit, frame));
    if (cast !== undefined) hits.push({ operator, skill, hit, cast, value: Math.round(value), missed });
  };
  for (const p of totals.parts) {
    if (p.twin) continue;
    const row = rowOf.get(key(p.operator, p.skillId, p.hitId, p.frame));
    const isMissed = row && /^cast (gap|tail|head)$/.test(row.context) && !row.flags.some((f) => ["end", "away"].includes(f));
    if (p.logged) add(p.operator, p.skillId, p.hitId, p.frame, p.logged.value, false);
    else if (isMissed && !row.leftOut) add(p.operator, p.skillId, p.hitId, p.frame, p.damage, true);
  }
  for (const o of oneSided) if (o.leftOut) add(o.operator, ...(o.key.split(" ") as [string, string]), o.frame, o.damage, true);
  const kits = new Map(fx.team.map((b) => [b.operator, effectiveKit(data, b)]));
  const cuts = new Map(replay.tailCuts.map((c) => [c.cast, c.frame]));
  const casts = replay.made.filter((m) => !m.cast.expires).map((m): Cast => {
    const state = replay.stateAt(m.frame);
    return {
      id: m.index, operator: m.cast.operator, skill: m.skillId, frame: m.frame, teammate: Boolean(m.cast.teammate),
      kind: kits.get(m.cast.operator)?.skills.find((s) => s.skillId === m.skillId)?.kind ?? m.cast.kind ?? "?",
      staggered: state ? isStaggered(state, m.frame) : false, landed: m.cast.landings.map((l) => `${l.hitId}|${l.nth}`), cut: cuts.get(m.cast) ?? null,
    };
  });
  return {
    log: short, enemy: data.enemies[fx.enemy.id]?.name ?? fx.enemy.id, stage: fightCategory(data, fx).category === "stage",
    end: (Math.max(...fx.hits.map((h) => h.t)) * FPS) / 1000, away: awayWindows(fx).map((w) => ({ from: (w.from * FPS) / 1000, to: (w.to * FPS) / 1000 })),
    total: Object.values(totals.logged.perOperator).reduce((a, b) => a + b, 0), hits, casts, idle: idleFight(data, short, fx, replay),
  };
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** By fight, the damage there would have been and what of it is missing by a gap and by a cut, in shares of the fight's. */
type Missing = Map<string, [number, number, number]>;

/** What the logs lack, by a name for each group and by "outside" or "inside" a Stagger. */
function missing(data: GameData, fights: readonly Fight[]): Map<string, { outside: Missing; inside: Missing }> {
  const values = new Map<string, number[]>();
  const usual = new Map<string, { casts: number; landed: Map<string, number> }>();
  const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => (m.get(k) ?? m.set(k, []).get(k) as V[]).push(v);
  for (const f of fights) {
    for (const h of f.hits) if (!h.missed) push(values, `${h.skill}|${h.hit}`, h.value);
    for (const c of f.casts) {
      if (c.cut !== null || !c.landed.length) continue;
      const u = usual.get(c.skill) ?? { casts: 0, landed: new Map<string, number>() };
      u.casts++;
      for (const l of c.landed) u.landed.set(l, (u.landed.get(l) ?? 0) + 1);
      usual.set(c.skill, u);
    }
  }
  const worth = (skill: string, hit: string) => { const v = values.get(`${skill}|${hit}`) ?? [0]; return sum(v) / v.length; };
  const groups = new Map<string, { outside: Missing; inside: Missing }>();
  for (const f of fights) {
    const add = (c: Cast, part: 0 | 1 | 2, value: number) => {
      const kind = c.kind === "basic" ? (c.teammate ? "own attacks as a teammate" : "basic attacks, controlled") : c.kind;
      const reach = reachClass(data, c.operator) ?? "melee";
      for (const name of ["all", kind, `reach ${reach}`, `${kind}: ${reach}`, `operator ${data.operators[c.operator]?.name ?? c.operator}`]) {
        const g = groups.get(name) ?? { outside: new Map(), inside: new Map() };
        groups.set(name, g);
        const m = c.staggered ? g.inside : g.outside;
        const x = m.get(f.log) ?? [0, 0, 0];
        x[part] += value / f.total;
        m.set(f.log, x);
      }
    };
    const casts = new Map(f.casts.map((c) => [c.id, c]));
    const byCast = new Map<number, Hit[]>();
    for (const h of f.hits) {
      const c = casts.get(h.cast);
      // Liino's song goes out by its beats, no press of hers: open-problems "Missed hits".
      if (!c || !KINDS.includes(c.kind) || (c.kind === "ultimate" && c.operator === "chr_0035_liino")) continue;
      add(c, h.missed ? 1 : 0, h.value);
      if (!h.missed) push(byCast, h.cast, h);
    }
    for (const c of f.casts) {
      if (c.cut === null || !KINDS.includes(c.kind) || c.frame + 2 * FPS > f.end || f.away.some((a) => c.frame + 2 * FPS > a.from && c.frame < a.to)) continue;
      const next = f.casts.filter((x) => x.operator === c.operator && x.frame > c.frame).sort((a, b) => a.frame - b.frame)[0];
      if (next && next.frame <= c.cut + 4) continue;
      const landed = byCast.get(c.id) ?? [];
      const norm = sum(landed.map((h) => worth(h.skill, h.hit)));
      const u = usual.get(c.skill);
      if (!norm || !u) continue;
      const lost = [...u.landed].filter(([h, n]) => n >= 0.7 * u.casts && !c.landed.includes(h)).map(([h]) => worth(c.skill, h.split("|")[0] as string));
      add(c, 2, (sum(lost) * sum(landed.map((h) => h.value))) / norm);
    }
  }
  return groups;
}

function missedTable(data: GameData, fights: readonly Fight[]): string[] {
  const cell = (m: Missing) => {
    const xs = [...m.values()];
    const all = sum(xs.map((x) => sum(x)));
    if (!all) return "-".padStart(34);
    const share = sum(xs.map((x) => x[1] + x[2])) / all;
    const se = Math.sqrt(sum(xs.map((x) => (x[1] + x[2] - share * sum(x)) ** 2))) / all;
    const pct = (part: 1 | 2) => ((100 * sum(xs.map((x) => x[part]))) / all).toFixed(2);
    return `${String(xs.length).padStart(4)} ${pct(1).padStart(6)}${pct(2).padStart(6)}  ${(100 * share).toFixed(2).padStart(6)} ± ${(100 * se).toFixed(2)}`.padEnd(34);
  };
  const lines = [`${"Missing damage, %".padEnd(42)}outside: fights, missed, cut, both    inside a Stagger`];
  const groups = [...missing(data, fights)].filter(([k, g]) => !k.startsWith("operator") || g.outside.size >= 3).sort(([a], [b]) => (a < b ? -1 : 1));
  for (const [name, g] of groups) lines.push(`${name.padEnd(42)}${cell(g.outside)}   ${cell(g.inside)}`);
  return lines;
}

interface Walk {
  readonly log: string;
  readonly enemy: string;
  readonly operator: string;
  /** Frames controlled and frames paused, outside and inside. */
  readonly frames: readonly [number, number];
  readonly paused: readonly [number, number];
}

/** By group the share paused outside a Stagger, each enemy with a level of its own or none, and inside. */
function shares(walks: readonly Walk[], groupOf: (w: Walk) => string): Map<string, readonly [number, number, number]> {
  const by = <T>(f: (w: Walk) => T) => { const m = new Map<T, Walk[]>(); for (const w of walks) (m.get(f(w)) ?? m.set(f(w), []).get(f(w)) as Walk[]).push(w); return m; };
  const [groups, enemies] = [by(groupOf), by((w) => w.enemy)];
  const [G, E] = [new Map([...groups.keys()].map((g) => [g, 0])), new Map([...enemies.keys()].map((e) => [e, 0]))];
  const left = (ws: readonly Walk[], level: (w: Walk) => number) => sum(ws.map((w) => w.paused[0] - level(w) * w.frames[0])) / sum(ws.map((w) => w.frames[0]));
  for (let i = 0; i < 100; i++) {
    for (const [g, ws] of groups) G.set(g, left(ws, (w) => E.get(w.enemy) as number));
    for (const [e, ws] of enemies) E.set(e, left(ws, (w) => G.get(groupOf(w)) as number));
    const mean = sum(walks.map((w) => (E.get(w.enemy) as number) * w.frames[0])) / sum(walks.map((w) => w.frames[0]));
    for (const [e, x] of E) E.set(e, x - mean);
  }
  return new Map([...groups].map(([g, ws]) => {
    const inside = sum(ws.map((w) => w.frames[1]));
    return [g, [100 * left(ws, () => 0), 100 * (G.get(g) as number), inside ? (100 * sum(ws.map((w) => w.paused[1]))) / inside : NaN]];
  }));
}

function walkTable(data: GameData, fights: readonly Fight[]): string[] {
  const walks: Walk[] = fights.flatMap((f) => Object.entries(f.idle.controlled).filter(([, [outside]]) => outside >= 10 * FPS).map(([operator, frames]) => {
    const own = f.idle.rows.filter((r) => r.operator === operator && r.next.includes("attack"));
    const paused = (staggered: boolean) => sum(own.filter((r) => r.staggered === staggered).map((r) => r.idle));
    return { log: f.log, enemy: f.enemy, operator, frames, paused: [paused(false), paused(true)] };
  }));
  let state = 7;
  const draw = () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648;
  const logs = [...new Set(walks.map((w) => w.log))];
  const sd = (xs: readonly number[]) => { const ok = xs.filter((x) => !Number.isNaN(x)); const m = sum(ok) / ok.length; return Math.sqrt(sum(ok.map((x) => (x - m) ** 2)) / (ok.length - 1)); };
  const lines: string[] = [];
  const reachOf = (w: Walk) => reachClass(data, w.operator) ?? "melee";
  const by: readonly (readonly [string, (w: Walk) => string])[] = [["by reach", reachOf], ["by operator", (w) => `${data.operators[w.operator]?.name ?? w.operator} (${reachOf(w)})`], ["by enemy", (w) => w.enemy], ["all", () => "all"]];
  for (const [title, groupOf] of by) {
    lines.push("", `${`Pauses before an own attack, %, ${title}`.padEnd(50)}fights enemies   min   outside        same enemy     inside         outside - inside   a fight's quartiles outside`);
    const again = Array.from({ length: 400 }, () => shares(logs.flatMap(() => { const log = logs[Math.floor(draw() * logs.length)]; return walks.filter((w) => w.log === log); }), groupOf));
    for (const [g, [outside, same, inside]] of [...shares(walks, groupOf)].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const ws = walks.filter((w) => groupOf(w) === g);
      const minutes = sum(ws.map((w) => w.frames[0])) / FPS / 60;
      if (minutes < 1.5) continue;
      const err = (f: (x: readonly [number, number, number]) => number) => sd(again.flatMap((a) => (a.has(g) ? [f(a.get(g) as readonly [number, number, number])] : [])));
      const cell = (x: number, e: number) => `${x.toFixed(1).padStart(5)} ± ${e.toFixed(1)}`.padEnd(15);
      const spread = ws.map((w) => (100 * w.paused[0]) / w.frames[0]).sort((a, b) => a - b);
      const at = (q: number) => (spread[Math.min(spread.length - 1, Math.floor(q * spread.length))] as number).toFixed(0);
      lines.push(`${g.padEnd(50)}${String(new Set(ws.map((w) => w.log)).size).padStart(5)} ${String(new Set(ws.map((w) => w.enemy)).size).padStart(6)} ${minutes.toFixed(1).padStart(6)}  ${cell(outside, err((x) => x[0]))}${cell(same, err((x) => x[1]))}${cell(inside, err((x) => x[2]))}${cell(outside - inside, err((x) => x[0] - x[2]))}    ${at(0.25)} / ${at(0.5)} / ${at(0.75)}`);
    }
  }
  return lines;
}

function main(argv: readonly string[]): number {
  const given = (o: string) => (argv.includes(o) ? argv[argv.indexOf(o) + 1] : undefined);
  const [rowsFile, from] = [given("--rows"), given("--from")];
  const ids = argv.filter((a, i) => !a.startsWith("--") && !["--rows", "--from"].includes(argv[i - 1] ?? ""));
  const data = loadGameData();
  const fights: Fight[] = from ? readFileSync(from, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Fight) : [];
  if (rowsFile) writeFileSync(rowsFile, "");
  if (!from) {
    for (const { short, fx } of devFixtures(ids.length ? { ids } : {}).filter((d) => d.dir !== "multi" && !d.fx.severalTargets)) {
      const f = fightOf(data, short, fx);
      fights.push(f);
      process.stderr.write(`${short} ${f.enemy}\n`);
      if (rowsFile) appendFileSync(rowsFile, `${JSON.stringify(f)}\n`);
    }
  }
  const read = argv.includes("--no-stages") ? fights.filter((f) => !f.stage) : fights;
  process.stdout.write(`${read.length} fights, ${new Set(read.map((f) => f.enemy)).size} enemies\n${[...missedTable(data, read), ...walkTable(data, read)].join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
