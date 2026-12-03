// efsim examples --against <enemy>: every example scenario (examples/*.scenario.json) retargeted at another enemy,
// whether it plays there, its total and its casts per skill type (round 34, the round-36-stage report point 3: a stage
// test needed a fight against one enemy with several combos; the Kay example cast none, the Perlica one threw against
// it, and a scratch script retargeted every example to find one that plays).

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { SKILL_TYPES, simulate, type GameData, type SkillType, type TimelineScenario } from "@efsim/engine";
import { command } from "../command.ts";
import { num } from "../format.ts";
import { readScenario } from "../simulate.ts";
import { ROOT } from "./shared.ts";

/** An enemy by its id, or by a word of its id or name that names one enemy. */
export function enemyNamed(data: GameData, word: string): string {
  if (data.enemies[word]) return word;
  const w = word.toLowerCase();
  const hits = Object.values(data.enemies).filter((e) => e.id.toLowerCase().includes(w) || e.name.toLowerCase().includes(w));
  if (hits.length === 1) return (hits[0] as { id: string }).id;
  throw new Error(hits.length ? `"${word}" names ${hits.length} enemies: ${hits.slice(0, 8).map((e) => e.id).join(", ")}${hits.length > 8 ? ", …" : ""}` : `no enemy "${word}" (efsim find --enemies)`);
}

export interface ExampleAgainst {
  readonly file: string;
  /** null: it doesn't play against the enemy (the error's first line in `error`). */
  readonly total: number | null;
  readonly casts: Readonly<Record<SkillType, number>>;
  readonly error?: string;
}

/** One scenario retargeted at `enemy` (its level kept), played. */
export function playAgainst(data: GameData, file: string, scenario: TimelineScenario, enemy: string): ExampleAgainst {
  const casts = Object.fromEntries(SKILL_TYPES.map((t) => [t, 0])) as Record<SkillType, number>;
  try {
    const r = simulate(data, { ...scenario, target: { ...scenario.target, enemy } });
    for (const c of r.casts) {
      const kind = data.kits.operators[c.operator]?.skills.find((s) => s.skillId === c.skill)?.kind;
      if (kind) casts[kind] += 1;
    }
    return { file, total: r.total, casts };
  } catch (e) {
    return { file, total: null, casts, error: (e instanceof Error ? e.message : String(e)).split("\n")[0] ?? "" };
  }
}

/** The table: plays first, most casts of `count` (else most casts) first; those that don't play last, with why. */
export function examplesAgainstLines(rows: readonly ExampleAgainst[], enemy: string, count?: SkillType): string[] {
  const all = (r: ExampleAgainst) => SKILL_TYPES.reduce((s, t) => s + r.casts[t], 0);
  const key = (r: ExampleAgainst) => (count ? r.casts[count] : all(r));
  const plays = rows.filter((r) => r.total !== null).sort((a, b) => key(b) - key(a) || a.file.localeCompare(b.file));
  const fails = rows.filter((r) => r.total === null).sort((a, b) => a.file.localeCompare(b.file));
  const width = Math.max(8, ...rows.map((r) => r.file.length));
  return [
    `${rows.length} example(s) against ${enemy} (each scenario's target enemy replaced, its level kept): ${plays.length} play, ${fails.length} don't${count ? `; sorted by ${count} casts` : ""}`,
    `  ${"example".padEnd(width)}  ${"total".padStart(10)}  ${SKILL_TYPES.map((t) => t.padStart(9)).join("")}`,
    ...plays.map((r) => `  ${r.file.padEnd(width)}  ${num(Math.round(r.total ?? 0), 0).padStart(10)}  ${SKILL_TYPES.map((t) => String(r.casts[t]).padStart(9)).join("")}`),
    ...fails.map((r) => `  ${r.file.padEnd(width)}  doesn't play: ${r.error}`),
  ];
}

export default command({
  name: "examples",
  usage: `  efsim examples --against <enemy>        Every example scenario (examples/*.scenario.json) with its target enemy
                                          replaced: whether it plays there, its total and its casts per skill type
                                          (a fight against one enemy for a stage or enemy test); <enemy>: an id or a
                                          word of one enemy's id or name
                [--count <skillType>]     Sort by that type's casts (basic, battle, combo, ultimate)
                [<scenario.json>…]        Only these scenarios
`,
  options: { against: { type: "string" }, count: { type: "string" } },
  run: (ctx) => {
    const word = ctx.values.against;
    if (!word) throw new Error(`examples takes --against <enemy>\n\n${ctx.usage}`);
    const count = ctx.values.count;
    if (count !== undefined && !(SKILL_TYPES as readonly string[]).includes(count)) throw new Error(`--count takes one of ${SKILL_TYPES.join(", ")}`);
    const data = ctx.data();
    const enemy = enemyNamed(data, word);
    const dir = join(ROOT, "examples");
    const files = ctx.args.length ? [...ctx.args] : readdirSync(dir).filter((f) => f.endsWith(".scenario.json")).sort().map((f) => join(dir, f));
    const shown = (f: string) => (f.startsWith(`${dir}/`) ? f.slice(dir.length + 1) : f);
    const rows = files.map((f) => playAgainst(data, shown(f), readScenario(f), enemy));
    return examplesAgainstLines(rows, enemy, count as SkillType | undefined).join("\n");
  },
});
