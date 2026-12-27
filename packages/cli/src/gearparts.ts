// The gear loop's end taken apart (docs/design/gear.md "Which piece to farm"): what each operator's change is worth alone,
// and each changed piece alone. A loadout is chosen whole, and one piece of it may do all it does.

import type { Build, GameData } from "@efsim/engine";
import { beyondNoise, mvText } from "./diagnose.ts";
import { num, table } from "./format.ts";

type Piece = Build["gear"][number];

/** A piece of an operator's changed: in the place `slot` of the build's list, `was` there; none: one more at its end. */
export interface PieceChange {
  readonly operator: string;
  readonly slot: number;
  readonly is: Piece;
  readonly was?: Piece;
}

/** Changes made together: one alone, or all of an operator's. */
export interface GearPart {
  readonly operator: string;
  readonly changes: readonly PieceChange[];
}

/** One with its gain over the given gear. */
export interface PlayedPart extends GearPart {
  readonly gain: number;
  readonly se: number;
}

const same = (a: Piece, b: Piece) => a.id === b.id && a.artifice.join() === b.artifice.join();

/** The pieces a build wears that the one before didn't, each in the place of one it took off: of the same id if there is one, else of the same part. */
function pieceChanges(data: GameData, before: Build, after: Build): PieceChange[] {
  const free = before.gear.map((piece, slot) => ({ piece, slot }));
  const take = (fits: (piece: Piece) => boolean) => free.splice(free.findIndex(({ piece }) => fits(piece)), free.some(({ piece }) => fits(piece)) ? 1 : 0)[0];
  const added = after.gear.filter((is) => take((piece) => same(piece, is)) === undefined);
  const part = ({ id }: Piece) => data.gear[id]?.part;
  return added.map((is): PieceChange => {
    const old = take((piece) => piece.id === is.id) ?? take((piece) => part(piece) === part(is));
    return { operator: before.operator, slot: old?.slot ?? before.gear.length, is, ...(old && { was: old.piece }) };
  });
}

/** What the gear of a team's end is made of: every operator's change where it has more pieces than one, and each piece's. */
export function gearParts(data: GameData, before: readonly Build[], after: readonly Build[]): GearPart[] {
  return before.flatMap((build): GearPart[] => {
    const { operator } = build;
    const changes = pieceChanges(data, build, after.find((x) => x.operator === operator) ?? build);
    return [...(changes.length > 1 ? [{ operator, changes }] : []), ...changes.map((change) => ({ operator, changes: [change] }))];
  });
}

/** A team with these changes made. */
export const withPart = (team: readonly Build[], { operator, changes }: GearPart): Build[] =>
  team.map((build) => {
    if (build.operator !== operator) return build;
    const gear = [...build.gear];
    for (const { slot, is, was } of changes) gear[was === undefined ? gear.length : slot] = is;
    return { ...build, gear };
  });

const nameOf = (data: GameData, id: string) => data.gear[id]?.name ?? id;
const inWords = (data: GameData, { is, was }: PieceChange) => (was === undefined ? `${nameOf(data, is.id)} in an empty slot` : was.id === is.id ? `${nameOf(data, is.id)} with full artifice` : `${nameOf(data, is.id)} for ${nameOf(data, was.id)}`);

/** The table of the parts, `all` of them together last; `seeds`, `first`: what they were played on; `where`: the team, where it isn't the loop's. */
export function partLines(data: GameData, parts: readonly PlayedPart[], all: { readonly gain: number; readonly se: number }, seeds: number, first: number, where?: string): string[] {
  if (parts.length === 0) return [];
  const name = (operator: string) => data.operators[operator]?.name ?? operator;
  const pays = (gain: { readonly gain: number; readonly se: number }) => (beyondNoise(gain) ? (gain.gain > 0 ? "pays" : "costs") : "not measurable");
  return [
    where !== undefined
      ? `The same in ${where}, with its own list on both sides:`
      : `The new gear taken apart: each change alone against the given gear, the final list on both sides (${num(seeds, 0)} seeds from ${first}, which chose nothing). Where the pieces alone don't add up to the whole, some pay only together:`,
    table(
      ["operator", "change", "gain", ""],
      [
        ...parts.map((part) => [name(part.operator), part.changes.length > 1 ? (part.changes.length === 2 ? "both pieces" : `all ${part.changes.length} pieces`) : `${parts.some((x) => x.operator === part.operator && x.changes.length > 1) ? "  " : ""}${inWords(data, part.changes[0] as PieceChange)}`, mvText(part), pays(part)]),
        ...(new Set(parts.map(({ operator }) => operator)).size > 1 ? [["everyone", "all of it", mvText(all), pays(all)]] : []),
      ],
      ["l", "l", "r", "l"],
    ),
  ];
}

/** The parts as cases of a forms file (docs/design/rules.md "Many lists in one file"), for a team page or `rules --forms`; `scenario`, `rules`: the files of the given gear and the final list. */
export function partForms(data: GameData, parts: readonly GearPart[], scenario: string, rules: string): string[] {
  const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const name = (operator: string) => data.operators[operator]?.name ?? operator;
  const buildLines = ({ operator, slot, is, was }: PieceChange, i: number, all: readonly PieceChange[]) => {
    const at = `build: ${name(operator)}.gear.${was === undefined ? slot + all.slice(0, i).filter((x) => x.was === undefined).length : slot}`;
    if (was === undefined) return [`${at}=${JSON.stringify(is)}`];
    return [...(was.id === is.id ? [] : [`${at}.id=${is.id}`]), ...(was.artifice.join() === is.artifice.join() ? [] : [`${at}.artifice=${JSON.stringify(is.artifice)}`])];
  };
  const taken = new Set<string>();
  const unique = (wanted: string): string => {
    const free = [wanted, ...Array.from({ length: 9 }, (_, i) => `${wanted}-${i + 2}`)].find((one) => !taken.has(one)) as string;
    taken.add(free);
    return free;
  };
  const cases = parts.map(({ operator, changes }) => [`# ${unique(`gear-${slug(name(operator))}${changes.length > 1 ? "" : `-${slug(nameOf(data, (changes[0] as PieceChange).is.id))}`}`)}`, "= list", ...changes.flatMap(buildLines)]);
  const operators = new Set(parts.map(({ operator }) => operator));
  const each = [...operators].map((operator) => parts.find((part) => part.operator === operator) as GearPart);
  const all = operators.size > 1 ? [["# gear-all", "= list", ...each.flatMap(({ changes }) => changes.flatMap(buildLines))]] : [];
  return [`@scenario ${scenario.replace(/\.scenario\.json$/, "")}`, "# list", `file: ${rules}`, ...[...cases, ...all].flat()];
}
