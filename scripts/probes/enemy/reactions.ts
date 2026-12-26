// Usage: node scripts/probes/enemy/reactions.ts | --armor [<operator name or id part>…]
//
// Round 137: what an enemy's attack does to the operator it hits, from the game's files (docs/design/failed-dodge.md).
// Plain: per enemy with a development log its reactions, a blow (BlowOffCharacterAction: thrown into the air and down) or
// a flinch (CharHurtAnimAction), counted over its SkillData and BuffData files, switched-off actions left out; an enemy
// whose files aren't fetched is named, not counted. Then the strengths (overrideSuperArmorLimit) those reactions carry:
// "default" (-1 in the file) is one the files don't show.
// --armor: what an operator's armor (SetSuperArmorAction) is in each skill, as "from-to: value" in the skill's own
// frames, then its own buffs' and the common buffs' (a dash, an ultimate); all operators, or those named.
//
// Reads the newest game version's files; seconds, no lock, nothing written.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listedFile, listedFiles, loadGameData, nodeType } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

type Folder = "SkillData" | "BuffData";
type Json = Record<string, unknown>;

const isObj = (x: unknown): x is Json => typeof x === "object" && x !== null && !Array.isArray(x);
/** A number in the files, plain or in its `{useBlackboardKey, value}` form. */
const num = (x: unknown): number => Number(isObj(x) ? x["value"] : x);

/** Every action under `x` that isn't switched off, itself or by one above it. */
function* actions(x: unknown): Generator<Json> {
  if (Array.isArray(x)) for (const y of x) yield* actions(y);
  else if (isObj(x) && x["isEnable"] !== false) {
    if (x["$type"] !== undefined) yield x;
    for (const y of Object.values(x)) yield* actions(y);
  }
}

const read = (folder: Folder, id: string): Json => JSON.parse(readFileSync(listedFile(folder, id) as string, "utf8")) as Json;

/** The strengths of an enemy's reactions, blows and flinches apart, or null when none of its skill files is fetched. */
function reactionsOf(template: string): { readonly blows: number[]; readonly flinches: number[] } | null {
  const skills = listedFiles("SkillData", `${template}_`);
  if (!skills.length) return null;
  const files = [...skills.map((id) => read("SkillData", id)), ...listedFiles("BuffData", `buff_${template}_`).map((id) => read("BuffData", id))];
  const all = files.flatMap((f) => [...actions(f)]);
  const limits = (type: string) => all.filter((a) => nodeType(a["$type"]) === type).map((a) => num(a["overrideSuperArmorLimit"]));
  return { blows: limits("BlowOffCharacterAction"), flinches: limits("CharHurtAnimAction") };
}

function enemies(data: GameData): string[] {
  const logs = new Map<string, { name: string; n: number }>();
  for (const { fx } of devFixtures()) {
    const id = fx.enemy?.id ?? "";
    const template = /^eny_\d+_[a-z0-9]+/.exec(id)?.[0];
    if (!template) continue;
    const e = logs.get(template) ?? { name: data.enemies[id]?.name ?? template, n: 0 };
    logs.set(template, { ...e, n: e.n + 1 });
  }
  const lines = [`${"enemy".padEnd(20)}${"named".padEnd(32)}logs  blows  flinches`];
  const missing: string[] = [];
  const strengths = new Map<number, [number, number]>();
  let [blows, all] = [0, 0];
  for (const [template, { name, n }] of [...logs].sort((a, b) => b[1].n - a[1].n)) {
    const r = reactionsOf(template);
    if (!r) {
      missing.push(`${name} (${template}, ${n})`);
      continue;
    }
    blows += r.blows.length;
    all += r.blows.length + r.flinches.length;
    for (const [i, limits] of [r.blows, r.flinches].entries()) for (const s of limits) {
      const c = strengths.get(s) ?? [0, 0];
      c[i as 0 | 1]++;
      strengths.set(s, c);
    }
    lines.push(`${template.padEnd(20)}${name.padEnd(32)}${String(n).padStart(4)}${String(r.blows.length).padStart(7)}${String(r.flinches.length).padStart(10)}`);
  }
  lines.push(`${blows} of ${all} reactions are blows`);
  lines.push(`no skill file fetched (enemy, logs): ${missing.join(", ")}`);
  lines.push("by strength, blows and flinches:");
  for (const [s, [b, f]] of [...strengths].sort((a, b) => a[0] - b[0])) lines.push(`  ${(s === -1 ? "default" : String(s)).padStart(7)}${String(b).padStart(6)}${String(f).padStart(6)}`);
  return lines;
}

const armorIn = (x: unknown): number[] => [...actions(x)].filter((a) => nodeType(a["$type"]) === "SetSuperArmorAction").map((a) => num(a["superArmorValue"]));

/** The armor lines of the buffs of one prefix. */
const buffArmor = (prefix: string): string[] =>
  listedFiles("BuffData", prefix).flatMap((id) => {
    const values = armorIn(read("BuffData", id));
    return values.length ? [`  buff ${id.slice("buff_".length)}: ${[...new Set(values)].join(", ")}`] : [];
  });

function armor(data: GameData, names: readonly string[]): string[] {
  const wanted = Object.keys(data.operators).filter((id) => !names.length || names.some((n) => id.includes(n) || data.operators[id]?.name.toLowerCase() === n.toLowerCase()));
  const lines: string[] = [];
  for (const op of wanted.sort()) {
    lines.push(`${data.operators[op]?.name ?? op} (${op})`);
    for (const id of listedFiles("SkillData", `${op}_`)) {
      const skill = read("SkillData", id);
      const timeline = (isObj(skill["actionGroupData"]) ? skill["actionGroupData"]["timelineActions"] : undefined) as Json[] | undefined;
      const spans = (timeline ?? []).flatMap((a) => armorIn(a["_sequenceActionData"]).map((v) => `${num(a["_startFrame"] ?? 0)}-${num(a["_endFrame"] ?? 0)}: ${v}`));
      if (spans.length) lines.push(`  ${id.slice(op.length + 1)}: ${spans.join(", ")}`);
    }
    lines.push(...buffArmor(`buff_${op}_`));
  }
  return [...lines, "common buffs", ...buffArmor("buff_common_")];
}

function main(argv: readonly string[]): number {
  const data = loadGameData();
  const lines = argv.includes("--armor") ? armor(data, argv.filter((a) => a !== "--armor")) : enemies(data);
  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
