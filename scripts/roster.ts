// Another weapon or piece of gear for an operator of the owner's roster, written at once wherever their build stands: the
// entry of examples/roster.json, and every team scenario that has a copy of it (rosterTeams, which tests/examples.test.ts
// holds to the roster). It writes no words: what they say of the old build is printed, with the commands that come next.
//
// Usage: node scripts/roster.ts set <operator> [weapon=<weapon>] [gear.<n>=<piece>]…
//          <weapon>, <piece>: an id, or the whole name as the game has it. The weapon's skill levels are what the owner has
//          of it (examples/owned-weapons.json; a 4★ or 5★ one is at full dupes), so after a change there the same weapon again
//          writes them. Refused: one the owner lacks, that somebody else wears, or of another type than the operator's.
//          gear.<n>: the piece in place n of their build, from 0 (as rules --build-variant counts), artificed as the old one.
//          A scenario with other gear on purpose (OTHER_GEAR) keeps it.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import type { Build, GameData } from "@efsim/engine";
import { exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { applyEdits, parseSpans, prop, type JsonNode, type TextEdit } from "../packages/cli/src/jsonEdit.ts";
import { readRoster } from "../packages/cli/src/slot.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(import.meta.dirname, "..");

/** The scenarios whose builds are the roster's: the teams with a rule list, and every variant. The others of examples/ show a kit and take whatever build shows it. */
export function rosterTeams(root = ROOT): string[] {
  const [examples, variants] = [join(root, "examples"), join(root, "examples/variants")];
  return [...exampleTeams(root).flatMap((team) => ["", "-zero"].map((start) => join(examples, `${team}${start}.scenario.json`))), ...readdirSync(variants).filter((file) => file.endsWith(".scenario.json")).sort().map((file) => join(variants, file))];
}

/**
 * Gear in a team's scenario that isn't the roster's, and why that is right: every other difference is a copy a correction
 * missed (round 126: "every 5-star weapon at full dupes" was 13 scenario files).
 */
export const OTHER_GEAR: readonly { readonly teams: RegExp; readonly operators: readonly string[]; readonly why: string }[] = [
  { teams: /^si-mimino-rossi-endmin(-zero)?$/, operators: ["Si", "Mimino", "Rossi", "Endministrator"], why: "placeholders the owner asked for (2026-12-19); -owner-gear has theirs" },
  { teams: /-new-gear/, operators: ["Si", "Rossi"], why: "what to farm next (docs/teams/si-mimino-rossi-akekuri.md)" },
  { teams: /^ink-melt/, operators: ["Si"], why: "efsim gear's pick for a team the owner doesn't play (docs/teams/ink-melt.md)" },
  { teams: /^typhoeus-arcane-int/, operators: ["Arcane"], why: "the logs' loadout for INT mode, which is what this variant asks" },
];

/** Why this team has gear of its own for the operator. */
export const otherGear = (team: string, operator: string) => OTHER_GEAR.filter(({ teams, operators }) => teams.test(team) && operators.includes(operator));

const nodeAt = (node: JsonNode, key: string): JsonNode => {
  const found = prop(node, key);
  if (!found) throw new Error(`no ${key} there`);
  return found;
};
const itemsOf = (node: JsonNode): readonly JsonNode[] => (node.kind === "array" ? node.items : []);
const put = ({ span: { start, end } }: JsonNode, value: unknown): TextEdit => ({ start, end, text: JSON.stringify(value) });

/** The edits that turn one build into the other in its own formatting, by the pieces' ids: a copy may list them in another order. */
function buildEdits(text: string, node: JsonNode, was: Build, now: Build, gear: boolean): TextEdit[] {
  const weapon = nodeAt(node, "weapon");
  const levels = itemsOf(nodeAt(weapon, "skillLevels"));
  const edits = [put(nodeAt(weapon, "id"), now.weapon?.id), ...(now.weapon?.skillLevels ?? []).map((level, i) => put(levels[i] as JsonNode, level))];
  const left = itemsOf(nodeAt(node, "gear")).map((piece) => nodeAt(piece, "id"));
  for (const [i, { id }] of gear ? now.gear.entries() : []) {
    const at = left.findIndex(({ span: { start, end } }) => JSON.parse(text.slice(start, end)) === was.gear[i]?.id);
    if (at < 0) throw new Error(`no ${was.gear[i]?.id} there`);
    edits.push(put(left.splice(at, 1)[0] as JsonNode, id));
  }
  return edits;
}

/** JSON on one line, as the roster has its entries. */
const inline = (value: unknown): string =>
  Array.isArray(value) ? `[${value.map(inline).join(", ")}]` : value !== null && typeof value === "object" ? `{${Object.entries(value).map(([key, one]) => `${JSON.stringify(key)}: ${inline(one)}`).join(", ")}}` : JSON.stringify(value);

/** The one a word means, by its id or its whole name. */
function named<T extends { readonly id: string; readonly name: string }>(all: Readonly<Record<string, T>>, word: string, what: string): T {
  const found = Object.values(all).filter(({ id, name }) => id === word || name === word);
  if (found.length !== 1) throw new Error(`${found.length === 0 ? "no" : "more than one"} ${what} is called ${word}${found.length > 1 ? ` (${found.map(({ id }) => id).join(", ")})` : ""}`);
  return found[0] as T;
}

/** The weapon as the owner has it on this operator; throws where they can't wear it. */
function ownWeapon(data: GameData, root: string, id: string, word: string): NonNullable<Build["weapon"]> {
  const { name: who, weaponType } = data.operators[id] as GameData["operators"][string];
  const weapon = named(data.weapons, word, "weapon");
  if (weapon.weaponType !== weaponType) throw new Error(`${weapon.name} isn't a weapon of ${who}'s type`);
  const { dupes } = JSON.parse(readFileSync(join(root, "examples/owned-weapons.json"), "utf8")) as { dupes: Readonly<Record<string, number>> };
  const third = weapon.rarity === 4 || weapon.rarity === 5 ? 9 : 4 + (dupes[weapon.id] ?? NaN);
  if (Number.isNaN(third)) throw new Error(`the owner doesn't have ${weapon.name} (examples/owned-weapons.json)`);
  for (const [other, { build }] of readRoster(data, join(root, "examples/roster.json"))) if (other !== id && build.weapon?.id === weapon.id) throw new Error(`${data.operators[other]?.name} wears ${weapon.name}, and there is one: give them another first`);
  return { id: weapon.id, level: 90, skillLevels: [9, 9, third] };
}

export interface Change {
  /** Each file that changes, with its text. */
  readonly files: ReadonlyMap<string, string>;
  /** The names of what goes, or gets other levels: for the words that say them. */
  readonly names: readonly string[];
  readonly said: readonly string[];
}

/** What `set` writes under a repository's root, written by nobody yet. */
export function rosterChange(data: GameData, operator: string, settings: readonly string[], root = ROOT): Change {
  const path = join(root, "examples/roster.json");
  // By the roster's own: the Endministrator is two operators of one name in the game, and one here.
  const [id, own] = [...readRoster(data, path)].find(([one]) => one === operator || data.operators[one]?.name.toLowerCase() === operator.toLowerCase()) ?? [];
  if (!id || !own) throw new Error(`${operator} isn't in the roster`);
  const who = data.operators[id]?.name as string;
  const was = own.build;
  let now = was;
  if (settings.length === 0) throw new Error("set what? weapon=<weapon>, gear.<n>=<piece>");
  for (const setting of settings) {
    const [, part, n, word = ""] = /^(weapon|gear\.(\d))=(.+)$/.exec(setting) ?? [];
    if (part === undefined) throw new Error(`${setting}: weapon=<weapon> or gear.<n>=<piece>`);
    if (part === "weapon") now = { ...now, weapon: ownWeapon(data, root, id, word) };
    else {
      const old = was.gear[Number(n)];
      const piece = named(data.gear, word, "piece of gear");
      if (!old || data.gear[old.id]?.part !== piece.part) throw new Error(`${piece.name} doesn't go in place ${n}: ${was.gear.map((one, i) => `${i} ${data.gear[one.id]?.name}`).join(", ")}`);
      now = { ...now, gear: now.gear.map((one, i) => (i === Number(n) ? { ...one, id: piece.id } : one)) };
    }
  }
  const files = new Map<string, string>();
  const said: string[] = [];
  const write = (file: string, text: string, edits: TextEdit[]) => {
    const changed = applyEdits(text, edits);
    if (changed !== text) files.set(file, changed);
  };
  const teams = rosterTeams(root);
  const newGear = now.gear !== was.gear;
  for (const file of teams) {
    const text = readFileSync(file, "utf8");
    const place = (JSON.parse(text) as { team: readonly Build[] }).team.findIndex(({ operator: one }) => one === id);
    if (place < 0) continue;
    const [reason] = otherGear(basename(file, ".scenario.json"), who);
    if (reason && newGear) said.push(`${relative(root, file)} keeps its gear: ${reason.why}`);
    write(file, text, buildEdits(text, itemsOf(nodeAt(parseSpans(text), "team"))[place] as JsonNode, was, now, newGear && !reason));
  }
  const text = readFileSync(path, "utf8");
  const { [who]: entry } = JSON.parse(text) as Record<string, { readonly from?: string; readonly build?: Build; readonly note?: string }>;
  if (!entry) throw new Error(`${path}: ${who}'s entry has to go by that name`);
  const { from, build: _, note, ...rest } = entry;
  const node = nodeAt(parseSpans(text), who);
  if (from === undefined) write(path, text, buildEdits(text, nodeAt(node, "build"), was, now, true));
  // A file that shows a kit stays as it is, and the entry gets the build itself.
  else if (!teams.includes(join(root, "examples", from))) write(path, text, [{ ...node.span, text: inline({ build: now, note: `${note ?? "a default"}: ${from}`, ...rest }) }]);
  if (files.size === 0) throw new Error(`${who} wears that already, everywhere`);
  const parts = { weapon: JSON.stringify(now.weapon) !== JSON.stringify(was.weapon), gear: newGear };
  for (const part of ["weapon", "gear"] as const) if (parts[part] && own.confirmed?.[part]) said.push(`${relative(root, path)} says the owner named the old ${part} (${own.confirmed[part]}): the new day and doc by hand, or nothing there where it is our choice`);
  const names = [...(parts.weapon ? [data.weapons[was.weapon?.id ?? ""]?.name] : []), ...was.gear.flatMap(({ id: piece }, i) => (now.gear[i]?.id === piece ? [] : [data.gear[piece]?.name]))].filter((name) => name !== undefined);
  return { files, names: [...new Set(names)], said };
}

function main([command, operator, ...settings]: readonly string[]): void {
  if (command !== "set" || operator === undefined) throw new Error("node scripts/roster.ts set <operator> weapon=<weapon> gear.<n>=<piece>");
  const { files, names, said } = rosterChange(loadGameData(), operator, settings);
  for (const [file, text] of files) writeFileSync(file, text);
  const run = (command: string, ...args: string[]) => spawnSync(command, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1e9 }).stdout.split("\n");
  const words = names.flatMap((name) => run("git", "grep", "-n", "-F", "-e", name, "--", "docs/teams", "docs/roadmap-details.md", "examples").filter(Boolean).map((line) => {
    const at = line.indexOf(name);
    return `${line.split(":", 2).join(":")}: …${line.slice(Math.max(at - 40, line.split(":", 2).join(":").length + 1), at + name.length + 30).trim()}…`;
  }));
  console.log([
    `Written: ${[...files.keys()].map((file) => relative(ROOT, file)).join(", ")}`,
    ...said,
    ...(words.length > 0 ? [`These words name ${names.join(", ")}, and may no longer be right:`, ...words.map((line) => `  ${line}`)] : []),
    ...run(process.execPath, "scripts/team-pages.ts", "--check").filter((line) => /: (BEHIND|BROKEN): /.test(line)),
    "Then: EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/examples.test.ts, and npx vitest run tests/slot.test.ts",
  ].join("\n"));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`roster: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
