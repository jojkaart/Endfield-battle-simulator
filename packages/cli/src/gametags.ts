// `efsim gamedata who <query>`: what gives a tag of one of the game's queries. The game asks by them what an operator or an
// enemy may do now (GameplayTagPredefineTable; `DisableNormalSkill`: under a tag of it, no battle skill): a skill gives such
// a tag on some of its frames, a buff while it is on.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseJsonExact, sourceDir } from "@efsim/data";
import { conditionsOf, whoMentions, type Mention } from "./gamedata.ts";

interface TagQuery {
  /** 0: any of the tags. */
  readonly queryType: number;
  readonly tags: readonly { readonly tagId: number }[];
}

/** The game's queries by name. */
export function tagQueries(): ReadonlyMap<string, TagQuery> {
  const table = parseJsonExact(readFileSync(join(sourceDir("rmxlinux"), "Json/GameplayConfig/GameplayTagPredefineTable.json"), "utf8")) as { predefinedQuery: Record<string, TagQuery> };
  return new Map(Object.entries(table.predefinedQuery));
}

const queriesWith = (tag: number): string[] => [...tagQueries()].flatMap(([name, { tags }]) => (tags.some(({ tagId }) => tagId === tag) ? [name] : []));

/** `who <tag>`'s line on the queries the tag is in. */
export function queriesOfTag(id: string): string[] {
  const names = /^-?\d+$/.test(id) ? queriesWith(Number(id)) : [];
  return names.length ? [`in the game's queries ${names.join(", ")} (efsim gamedata who <query>: what gives a tag of it)`] : [];
}

/** Where nothing has the name asked for: the queries whose name has it. */
export function queriesNear(id: string): string[] {
  const near = [...tagQueries().keys()].filter((name) => name.toLowerCase().includes(id.toLowerCase()));
  return near.length ? [`the game's queries with it in their name: ${near.join(", ")}`] : [];
}

/** Lines shown of what creates one buff. */
const CREATORS_SHOWN = 6;

const isGiven = ({ action, path }: Mention): boolean => /^AddTag/.test(action ?? "") || /^\.(applyTags|tagsAfterTriggerExtendBuffAction)\[/.test(path);
const isMade = ({ action, path }: Mention): boolean => /^CreateBuff/.test(action ?? "") || path.startsWith(".switchToBuffConfig.");

/** Whose file it is: an operator's id, else what the file is of. */
const ownerOf = (file: string): string => /chr_\d+_[a-z]+/.exec(file)?.[0] ?? (file.includes("eny_") ? "enemies" : "others");

/** Where, when, to whom and under which checks. */
const place = (m: Mention, frames: string): string => `${m.folder}/${m.file}  ${m.action ?? "switchToBuffConfig"}${frames ? `  [${frames}]` : ""}${m.to ? ` to its ${m.to}` : ""}${conditionsOf(m)}`;

function creators(buff: string): string[] {
  const made = whoMentions(buff).filter(isMade);
  if (made.length === 0) return ["    no fetched file creates it"];
  if (made.length > CREATORS_SHOWN) return [`    ${made.length} places create it (efsim gamedata who ${buff}), as ${made[0]?.folder}/${made[0]?.file}`];
  return made.map((m) => `    ${place(m, m.context ?? "")}`);
}

function given(m: Mention): string[] {
  if (m.action !== null) return [`  ${place(m, `${m.context ?? ""}${m.until === undefined ? "" : ` to ${m.until}`}`)}`];
  const when = m.path.startsWith(".applyTags") ? "as long as it is on" : "once its action that prolongs a buff has run";
  return [`  ${m.folder}/${m.file}  ${when}`, ...creators(m.file)];
}

/** `efsim gamedata who <query>`. */
export function formatTagQuery(name: string, nameOf: (operator: string) => string | undefined): string {
  const query = tagQueries().get(name);
  if (!query) throw new Error(`${name}: no query of GameplayTagPredefineTable`);
  const [byOwner, others] = [new Map<string, Set<string>>(), new Map<string, number>()];
  for (const { tagId } of query.tags) {
    for (const m of whoMentions(String(tagId))) {
      if (!isGiven(m)) {
        others.set(m.action ?? m.path, (others.get(m.action ?? m.path) ?? 0) + 1);
        continue;
      }
      const owner = ownerOf(m.file);
      // A place that gives two of the tags is one.
      byOwner.set(owner, (byOwner.get(owner) ?? new Set()).add(given(m).join("\n")));
    }
  }
  return [
    `${name}: ${query.queryType === 0 ? "any" : `queryType ${query.queryType}, not "any",`} of ${query.tags.length} tag(s) of the game's (${query.tags.map(({ tagId }) => tagId).join(", ")}). What gives one, frames by each file's own timeline:`,
    ...[...byOwner].sort(([a], [b]) => a.localeCompare(b)).flatMap(([owner, places]) => [`${nameOf(owner) ?? owner}:`, ...places]),
    ...(byOwner.size === 0 ? ["nothing in the fetched files"] : []),
    ...(others.size ? [`named otherwise (efsim gamedata who -- <tag>): ${[...others].map(([what, n]) => `${what} ×${n}`).join(", ")}`] : []),
  ].join("\n");
}
