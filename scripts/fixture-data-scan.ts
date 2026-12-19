// The fixture-data rule's source scan (docs/design/data.md#game-versions; CLAUDE.md "Game versions"): every exported
// function of packages/logs/src that takes the game data (`data` or `raw`) and a fixture starts with
// `<data> = fixtureData(<data>, <fixture>)`; one that takes fixtures in a list, a `{ fx }` log or a fixture reader
// calls fixtureData in its body, passes the list on whole, or hands its data to an exported function the same scan
// found starting with fixtureData (round 56, the round-54-views-records report point 3: gatingView calling
// gatingWindows(data, d.fx, …) was refused).
//
// Moved out of tests/fixture-data.test.ts (round 72, the round-71-versions-casts-leadfiles report point 4: a function
// refactored to call a new helper broke the rule, and only the full test run said so, since `vitest related` misses a
// source-scan test): the test runs it, and lint:changed runs it first, in milliseconds, for a changed packages/logs/src
// file, each offender a line naming the function and the fix.
//
// Usage: imported (fixtureDataOffenders(); tests/fixture-data.test.ts, scripts/lint-changed.ts).

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The folder the scan reads. */
export const FIXTURE_DATA_DIR = "packages/logs/src";

/** Top-level parameters of a parameter list (split at depth-0 commas). */
export function topParams(params: string): string[] {
  const out: string[] = [];
  let [depth, cur] = [0, ""];
  for (let i = 0; i < params.length; i++) {
    const c = params[i] as string;
    if ("({[<".includes(c)) depth++;
    else if (")}]".includes(c) || (c === ">" && params[i - 1] !== "=")) depth--;
    if (c === "," && depth === 0) [out[out.length], cur] = [cur.trim(), ""];
    else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The index of the bracket closing the one at `open`, or -1. */
export function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if ("({[".includes(text[i] as string)) depth++;
    else if (")}]".includes(text[i] as string)) depth--;
    if (depth === 0) return i;
  }
  return -1;
}

/** An exported function of packages/logs taking the game data and fixtures, as the scan reads it. */
export interface Taker {
  readonly file: string;
  readonly name: string;
  /** The data parameter's name. */
  readonly dn: string;
  readonly body: string;
  readonly params: readonly string[];
  /** The single fixture's parameter, if it takes one. */
  readonly single?: string;
  /** The first fixture-typed parameter's name. */
  readonly list: string;
}

/** Each exported function taking the game data and fixtures, with what's wrong with how it takes their version. */
export function fixtureDataOffenders(takers: readonly Taker[] = fixtureTakers()): string[] {
  const out: string[] = [];
  const starts = new Set<string>();
  for (const t of takers.filter((x) => x.single)) {
    const fx = (t.single as string).split(/\??:/)[0] as string;
    if ((t.single as string).startsWith(`${fx}: Pick<`) && !(t.single as string).includes("provenance")) out.push(`${t.file} ${t.name}: its fixture is a Pick without provenance: add "provenance" and start with fixtureData`);
    else if (!new RegExp(`^\\s*(if \\(\\w+\\) )?${t.dn} = fixtureData\\(${t.dn}, ${fx}\\);`).test(t.body)) out.push(`${t.file} ${t.name}: doesn't start with ${t.dn} = fixtureData(${t.dn}, ${fx})`);
    else starts.add(t.name);
  }
  for (const t of takers.filter((x) => !x.single)) {
    if (/fixtureData\(/.test(t.body) || new RegExp(`\\(${t.dn}, ${t.list}[,)]`).test(t.body)) continue;
    // A call handing the data to a function that starts with fixtureData itself: it takes its fixture's version there.
    if ([...t.body.matchAll(new RegExp(`\\b(\\w+)\\(${t.dn},`, "g"))].some((c) => starts.has(c[1] as string))) continue;
    out.push(
      `${t.file} ${t.name}: takes fixtures (${t.params.filter((p) => /LogFixture|DevFixture/.test(p)).join("; ").slice(0, 80)}) but takes none's version: ` +
        `call fixtureData per fixture (stackView's form, \`f(fixtureData(${t.dn}, d.fx), d.fx, …)\`), pass \`(${t.dn}, ${t.list}\` on whole, or hand ${t.dn} to an exported function that starts with \`${t.dn} = fixtureData(${t.dn}, fx)\` (\`f(${t.dn}, d.fx, …)\`)`,
    );
  }
  return out;
}

/** The exported functions of one module's text taking the game data (`data` or `raw`) and a fixture type. */
export function takersOf(file: string, text: string): Taker[] {
  const out: Taker[] = [];
  for (const m of text.matchAll(/^export (?:async )?function (\w+)(?:<[^(]*>)?\(/gm)) {
    const open = (m.index ?? 0) + m[0].length - 1;
    const close = closeOf(text, open);
    const params = topParams(text.slice(open + 1, close));
    const data = params.find((p) => /^(data|raw)\??: GameData(\s|$)/.test(p));
    if (!data || !params.some((p) => /LogFixture|DevFixture/.test(p))) continue;
    const dn = data.split(/\??:/)[0] as string;
    // The body: the first line after the signature's close that ends in "{" and is no return type's object.
    const after = text.slice(close + 1).split("\n");
    let depth = 0;
    let start = 0;
    for (; start < after.length; start++) {
      const line = after[start] as string;
      for (let i = 0; i < line.length; i++) depth += "({[<".includes(line[i] as string) ? 1 : ")}]".includes(line[i] as string) || (line[i] === ">" && line[i - 1] !== "=") ? -1 : 0;
      if (/\{\s*$/.test(line) && depth === 1 && !/[:|&]\s*\{\s*$/.test(line)) break;
    }
    const lines = after.slice(start + 1);
    const end = lines.findIndex((l) => l === "}");
    const body = lines.slice(0, end < 0 ? undefined : end).join("\n");
    const single = params.find((p) => /^\w+\??: (LogFixture|Pick<LogFixture,[^>]*>)(\s*=.*)?$/.test(p));
    const list = params.find((p) => /LogFixture|DevFixture/.test(p))?.split(/\??:/)[0] as string;
    // A body that never reads the data hands it only to its default parameters' calls, which take the version themselves.
    if (!new RegExp(`\\b${dn}\\b`).test(body)) continue;
    out.push({ file, name: m[1] as string, dn, body, params, list, ...(single ? { single } : {}) });
  }
  return out;
}

/** Every exported function of packages/logs/src (under `root`) taking the game data and a fixture type. */
export function fixtureTakers(root = ROOT): Taker[] {
  const dir = join(root, FIXTURE_DATA_DIR);
  return readdirSync(dir)
    .filter((x) => x.endsWith(".ts") && x !== "fixturedata.ts")
    .flatMap((f) => takersOf(f, readFileSync(join(dir, f), "utf8")));
}
