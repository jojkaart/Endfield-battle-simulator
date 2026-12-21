// Usage: node scripts/probes/enemy/attack-evidence.ts [fixture id…]   (default: every development log whose team has an attack-lit kit)
//
// Round 82: the enemy's attacks and charges no log records, read from what they set off: Ember's ferric_atk listing (a run's
// start: she took damage), Ember's and Purrchena's combos (the controlled operator attacked), Catcher's combo (a charge),
// Snowshine's and Catcher's battle-skill bash (an attack during the shield), Purrchena's blocks (normal_skill_counter).

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, loggedSkillInstances } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const EMBER = "chr_0009_azrila";
const PURR = "chr_0038_purrche";
const CATCHER = "chr_0020_meurs";
const SNOW = "chr_0014_aurora";
const FLUORITE = "chr_0022_bounda";
const ANTAL = "chr_0023_antal";
const LIT = [EMBER, PURR, CATCHER, SNOW, FLUORITE, ANTAL];

export interface Evidence {
  readonly kind: string;
  readonly t: number;
}

export function gaps(ts: readonly number[]): number[] {
  const s = [...ts].sort((a, b) => a - b);
  return s.slice(1).map((t, i) => t - (s[i] as number));
}

export function stats(xs: readonly number[]): string {
  if (!xs.length) return "none";
  const s = [...xs].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / s.length);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] as number;
  return `n ${s.length} mean ${(mean / 1000).toFixed(2)} s sd ${(sd / 1000).toFixed(2)} min ${(q(0) / 1000).toFixed(2)} q25 ${(q(0.25) / 1000).toFixed(2)} med ${(q(0.5) / 1000).toFixed(2)} q75 ${(q(0.75) / 1000).toFixed(2)} max ${(q(1) / 1000).toFixed(2)}`;
}

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const ids = argv.filter((a) => !a.startsWith("--"));
  const list = ids.length ? devFixtures({ ids }) : devFixtures().filter((d) => d.fx.team.some((b) => LIT.includes(b.operator)));
  for (const { short, fx } of list) {
    const team = fx.team.map((b) => data.operators[b.operator]?.name ?? b.operator).join(", ");
    const end = Math.max(...fx.hits.map((h) => h.t));
    process.stdout.write(`\n== ${short} ${fx.enemy?.id ?? "?"} ${(end / 1000).toFixed(1)} s: ${team}\n`);
    const ev: Evidence[] = [];
    const since = new Set<number>();
    for (const h of fx.hits) for (const e of h.effects) if (e.buff === "buff_chr_0009_azrila_talent_2_buff" && e.since !== undefined) since.add(e.since);
    for (const s of since) ev.push({ kind: "ember-hurt", t: s });
    const fl = new Set<number>();
    for (const h of fx.hits) for (const e of h.effects) if (e.buff === "buff_chr_0022_bounda_talent_2_atkup" && e.since !== undefined) fl.add(e.since);
    for (const s of fl) ev.push({ kind: "fluorite-arts-hurt", t: s });
    for (const i of loggedSkillInstances(data, fx)) {
      const t = i.firstHit ?? i.start;
      if (i.kind === "combo" && [EMBER, PURR, CATCHER, SNOW].includes(i.operator)) ev.push({ kind: `${data.operators[i.operator]?.name}-combo`, t });
      if (i.operator === SNOW && i.skillId === `${SNOW}_normal_skill` && i.hits > 0) ev.push({ kind: "Snowshine-bash", t });
      if (i.operator === CATCHER && i.skillId === `${CATCHER}_normal_skill` && i.hits > 0) ev.push({ kind: "Catcher-bash", t });
      if (i.operator === PURR && /counter|block/.test(i.skillId)) ev.push({ kind: `Purrchena-${i.skillId.replace(`${PURR}_`, "")}`, t });
    }
    // Cast events with no hits of these (a Snowshine/Catcher battle skill pressed and never bashing).
    for (const c of fx.casts ?? []) if ((c.operator === SNOW || c.operator === CATCHER) && /normal_skill$/.test(c.skill)) ev.push({ kind: `${data.operators[c.operator]?.name}-skill-event`, t: c.t });
    const kinds = [...new Set(ev.map((e) => e.kind))].sort();
    for (const k of kinds) {
      const ts = ev.filter((e) => e.kind === k).map((e) => e.t).sort((a, b) => a - b);
      process.stdout.write(`  ${k.padEnd(28)} ${ts.length}: first ${(ts[0] as number / 1000).toFixed(2)} s; gaps ${stats(gaps(ts))}\n`);
      if (argv.includes("--times")) process.stdout.write(`    ${ts.map((t) => (t / 1000).toFixed(2)).join(" ")}\n`);
    }
    // Every attack-type evidence (not Catcher's combo, a charge) as one series.
    const attack = ev.filter((e) => !/Catcher-combo|skill-event/.test(e.kind)).map((e) => e.t);
    const merged = [...attack].sort((a, b) => a - b).filter((t, i, s) => i === 0 || t - (s[i - 1] as number) > 1000);
    process.stdout.write(`  ${"any attack (1 s merged)".padEnd(28)} ${merged.length}: per minute ${((merged.length / end) * 60000).toFixed(1)}; gaps ${stats(gaps(merged))}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
