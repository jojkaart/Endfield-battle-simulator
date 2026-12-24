// What a Lift, Knock Down, Crush, Breach, Shatter or Arts Reaction takes off the enemy's Stagger bar beside the hit
// that applies it (round 124; engine-rules P6): at every logged ms with one, the drop from the last logged bar to this
// one, less the Stagger the skill hits there list, less the Swordmancer hit's (the gear set's own, whose line lists
// none), less what the rule gives the status (poise 10 of its buff × (1 + the applier's Arts Intensity ÷ 200) × their
// Stagger efficiency; 0 for the others), × what the enemy takes of Stagger. A line lists the applying hit's Stagger on
// the status too, so only the bar tells. `left` is 0 where the rule is right and nothing unlisted fell in between.
// One-target development fights; a ms whose bar is 0 before or after says at most a bound and is counted apart.
//
//   node scripts/probes/stagger/status-stagger.ts [ids…] --out <file.jsonl>   replays the logs (minutes: under the lock)
//   node scripts/probes/stagger/status-stagger.ts --from <file.jsonl> [--list]   the tables; --list: each case off by more than 0.1
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { Attr, FPS, type GameData, type LandedHit } from "@efsim/engine";
import { devFixtures, landingKitStagger, landingStatusStagger, logBuffReplay, stageFactorsOf, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const STATUSES: readonly (readonly [RegExp, string])[] = [
  [/^buff_physical_airborne$/, "lift"],
  [/^buff_physical_knockdown$/, "knockdown"],
  [/^buff_physical_(do_)?crushed$/, "crush"],
  [/^buff_physical_(do_)?fracture$/, "breach"],
  [/^buff_common_cryst_triggered_physical_break$/, "shatter"],
  [/^buff_common_(fire|pulse|cryst|natural)_(fire|pulse|cryst|natural)_triggered$/, "reaction or burst"],
  [/^buff_common_natural_triggered$/, "corrosion"],
];
const SWORDMANCER = "buff_equipsuit_physuit_01";
const SWORDMANCER_POISE = 10;
const statusOf = (event: string) => STATUSES.find(([re]) => re.test(event))?.[1];

interface Row {
  readonly log: string;
  readonly enemy: string;
  readonly t: number;
  /** The statuses of the ms, joined; `none`: a kit hit that applies a Lift or Knock Down whose status the log doesn't show. */
  readonly statuses: string;
  readonly operator: string;
  readonly forced: boolean;
  readonly shatters: boolean;
  /** What the enemy takes of Stagger there: its attribute × a break phase's factor. */
  readonly taken: number;
  readonly before: number;
  readonly after: number;
  readonly listed: number;
  readonly swordmancer: number;
  readonly own: number;
  readonly left: number;
}

function rowsOf(all: GameData, log: string, fx: LogFixture): Row[] {
  const replay = logBuffReplay(all, fx).replay.hits;
  const enemy = all.enemies[fx.enemy.id];
  const attr = enemy?.staticAttrs[Attr.PoiseDamageTakenScalar] ?? 1;
  const phases = stageFactorsOf(fx).filter((w) => w.endsAtBreak !== undefined);
  const [inPhase, calm] = [(enemy?.breakPhases ?? []).reduce((f, p) => f * p.poiseDamageTaken, 1), phases.length ? (enemy?.breakPhases ?? []).reduce((f, p) => f * p.calmPoiseTaken, 1) : 1];
  const near = (h: LandedHit, t: number) => Math.abs((h.frame * 1000) / FPS - t) <= 50;
  const efficiency = (h: LandedHit | undefined) => h?.inputs?.panel.attrs[Attr.PoiseDamageOutputScalar]?.total ?? 1;
  const out: Row[] = [];
  let bar: number | null = null;
  for (const t of [...new Set(fx.hits.map((h) => h.t))].sort((a, b) => a - b)) {
    const group = fx.hits.filter((h) => h.t === t);
    const listed = group.filter((h) => h.poise);
    if (!listed.length) continue;
    let owed = 0;
    const after = Math.min(...listed.map((h) => h.poise?.bar as number));
    const statuses = group.flatMap((h) => statusOf(h.event) ?? []);
    const landings = replay.filter((h) => near(h, t));
    // One landing per logged status line, the nearest in time.
    const byTime = [...landings].sort((a, b) => Math.abs((a.frame * 1000) / FPS - t) - Math.abs((b.frame * 1000) / FPS - t));
    const taking = new Set<LandedHit>();
    for (const x of group) {
      const own = byTime.find((h) => !taking.has(h) && landingStatusStagger(all, h) > 0 && h.operator === x.operator && h.inputs?.kind === "status" && h.inputs.reaction.kind === statusOf(x.event));
      if (own) taking.add(own);
    }
    const lifted = [...taking];
    const refused = !statuses.length && landings.some((h) => h.inputs?.kind === "hit" && h.inputs.hit.applies?.some((a) => a.kind === "physicalStatus" && (a.status === "lift" || a.status === "knockdown") && a.forced !== true));
    if (bar !== null && (statuses.length > 0 || refused)) {
      const taken = attr * (phases.some((w) => t >= w.from && t <= w.to) ? inPhase : calm);
      // A kit's own hit, not a buff's line repeating another's (Endministrator's crystals list the hit that broke them).
      const hits = listed.filter((h) => /^chr_/.test(h.event));
      const proc = group.find((h) => h.event === SWORDMANCER);
      const swordmancer = proc ? SWORDMANCER_POISE * efficiency(landings.find((h) => h.operator === proc.operator)) * taken : 0;
      const own = lifted.reduce((s, h) => s + landingStatusStagger(all, h), 0) * taken;
      // A hit without a Stagger of its own lists its Lift's (Chen's combo), and now and then one with its own does
      // (b657 39.50, c4f3 158.32 s: the line reads the Lift's value and not the hit's): that line is the status's.
      const without = (h: LogFixture["hits"][number]) => {
        const off = (x: LandedHit) => Math.abs((x.frame * 1000) / FPS - t);
        const nearest = replay.filter((x) => x.operator === h.operator && x.inputs?.kind === "hit" && x.inputs.hit.events.includes(h.event) && off(x) <= 500).sort((a, b) => off(a) - off(b))[0];
        if (nearest?.inputs?.kind !== "hit") return false;
        if (nearest.inputs.hit.poise === undefined) return true;
        const line = h.poise?.dealt as number;
        const its = landingKitStagger(all, nearest) * efficiency(nearest) * taken;
        return Math.abs(line - its) > 0.1 && lifted.some((x) => x.operator === h.operator && Math.abs(line - landingStatusStagger(all, x) * taken) <= 0.1);
      };
      const dealt = hits.reduce((s, h) => s + (lifted.length && without(h) ? 0 : (h.poise?.dealt as number)), 0);
      const alone = lifted.length > 0 && hits.every(without);
      const applying = landings.find((h) => h.inputs?.kind === "hit" && h.inputs.hit.applies?.some((a) => a.kind === "physicalStatus"));
      const forced = applying?.inputs?.kind === "hit" && applying.inputs.hit.applies?.some((a) => a.kind === "physicalStatus" && a.forced === true) === true;
      // Ember's guard: a landing of Stagger alone, which no line lists (KitHit.poiseOnly).
      const poiseOnly = landings.reduce((s, h) => s + (h.inputs?.kind === "hit" && h.inputs.hit.poiseOnly ? landingKitStagger(all, h) * efficiency(h) : 0), 0) * taken;
      // Beside a hit without Stagger the bar listed is the one the Lift left, before the Swordmancer hit's: the next line shows it.
      if (alone) owed = swordmancer;
      out.push({
        log, enemy: fx.enemy.id, t, statuses: statuses.length ? [...new Set(statuses)].sort().join(" + ") : "none (no Vulnerable)", operator: (group.find((h) => statusOf(h.event)) ?? group[0])?.operator ?? "",
        forced, shatters: statuses.includes("shatter"), taken, before: bar, after, listed: dealt + poiseOnly, swordmancer: alone ? 0 : swordmancer, own, left: bar - after - dealt - poiseOnly - (alone ? 0 : swordmancer) - own,
      });
    }
    bar = after - owed;
  }
  return out;
}

const near0 = (x: number) => Math.abs(x) <= 0.1;

function table(rows: readonly Row[], title: string, of: (r: Row) => string): void {
  console.log(`\n${title}\n  ${"".padEnd(44)} cases  left 0  over  under   what the others leave (n)`);
  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(of(r), [...(groups.get(of(r)) ?? []), r]);
  for (const [key, rs] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    const off = new Map<string, number>();
    for (const r of rs) if (!near0(r.left)) off.set(r.left.toFixed(1), (off.get(r.left.toFixed(1)) ?? 0) + 1);
    const others = [...off].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([v, n]) => `${v}${n > 1 ? ` (${n})` : ""}`);
    console.log(`  ${key.padEnd(44)} ${String(rs.length).padStart(5)}  ${String(rs.filter((r) => near0(r.left)).length).padStart(6)}  ${String(rs.filter((r) => r.left > 0.1).length).padStart(4)}  ${String(rs.filter((r) => r.left < -0.1).length).padStart(5)}   ${others.join(", ")}`);
  }
}

function print(rows: readonly Row[], list: boolean): void {
  const open = rows.filter((r) => r.before > 0 && r.after > 0 && r.after <= r.before);
  console.log(`${rows.length} logged moments with a status on ${new Set(rows.map((r) => r.log)).size} one-target fights; ${rows.filter((r) => r.before === 0 && r.after === 0).length} on a Staggered enemy, ${rows.filter((r) => r.before > 0 && r.after === 0).length} that break the bar, ${rows.filter((r) => r.after > r.before).length} after a refill; ${open.length} read below`);
  const own = open.filter((r) => /lift|knockdown/.test(r.statuses));
  table(open, "By status", (r) => r.statuses);
  table(own, "Lift and Knock Down, by operator", (r) => `${r.operator} ${r.statuses}`);
  table(own, "Lift and Knock Down, forced or not", (r) => `${r.forced ? "forced" : "on a Vulnerable enemy"}${r.shatters ? ", Shatters" : ""}`);
  table(own, "Lift and Knock Down, by what the enemy takes", (r) => `× ${r.taken}`);
  table(own, "Lift and Knock Down, by what the rule gives", (r) => r.own.toFixed(2));
  if (list) for (const r of open.filter((x) => !near0(x.left))) console.log(`${r.log} ${(r.t / 1000).toFixed(2)} ${r.statuses} ${r.operator}: bar ${r.before.toFixed(2)} → ${r.after.toFixed(2)}, listed ${r.listed.toFixed(2)}, Swordmancer ${r.swordmancer}, own ${r.own.toFixed(2)}, left ${r.left.toFixed(2)}`);
}

function main(): void {
  const args = process.argv.slice(2);
  const value = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const from = value("--from");
  if (from) return print(readFileSync(from, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row), args.includes("--list"));
  const out = value("--out");
  const ids = args.filter((a) => !a.startsWith("--") && a !== out);
  const data = loadGameData();
  const rows = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets && fx.hits.some((h) => h.poise)).flatMap(({ short, fx }) => {
    process.stderr.write(`${short}\n`);
    return rowsOf(data, short, fx);
  });
  if (out) writeFileSync(out, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
  print(rows, args.includes("--list"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
