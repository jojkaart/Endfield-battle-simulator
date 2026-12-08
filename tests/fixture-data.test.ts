// No replay path reads the default game data (docs/design/data.md#game-versions; the owner, 2026-11-30: each log
// replays with the data of the game version it was played on). Two checks, as tests/assumption-readers.test.ts does
// for readings:
//   - by the sources: every exported function of packages/logs/src that takes the game data (`data` or `raw`) and a
//     fixture starts with `<data> = fixtureData(<data>, <fixture>)`; one that takes fixtures in a list, a `{ fx }` log
//     or a fixture reader calls fixtureData in its body, passes the list on whole, or hands its data to an exported
//     function the same scan found starting with fixtureData (round 56, the round-54-views-records report point 3:
//     gatingView calling gatingWindows(data, d.fx, …) was refused);
//   - by a run: a game-1.6 log's whole check (snapshotEntry: placement, replay, hidden holds, check, totals) handed the
//     newest data with every field but its provenance poisoned, and with the default version forbidden (a raw read
//     outside its version, a loadGameData() without one), gives exactly what it gives handed the 1.6 data; and the
//     same log replayed as a 1.7 one (provenance.dataVersion) differs, so the check can tell.
// 6339 (Camille on Lustrous Carmine, whose buffs are stackingType 4 at 1.6 and 1 at 1.7) runs in about a second.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { adoptAsLoaded, forbidDefaultVersion, loadGameData, newestVersion, versionOf } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { fixtureData, readLogFixture, snapshotEntry, type LogFixture } from "@efsim/logs";

const ROOT = new URL("..", import.meta.url).pathname;
const LOGS = join(ROOT, "packages/logs/src");

/** Top-level parameters of a parameter list (split at depth-0 commas). */
function topParams(params: string): string[] {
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

function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if ("({[".includes(text[i] as string)) depth++;
    else if (")}]".includes(text[i] as string)) depth--;
    if (depth === 0) return i;
  }
  return -1;
}

/** An exported function of packages/logs taking the game data and fixtures, as the scan reads it. */
interface Taker {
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
function offenders(takers: readonly Taker[] = fixtureTakers()): string[] {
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

/** Every exported function of packages/logs/src taking the game data (`data` or `raw`) and a fixture type. */
function fixtureTakers(): Taker[] {
  const out: Taker[] = [];
  for (const f of readdirSync(LOGS).filter((x) => x.endsWith(".ts") && x !== "fixturedata.ts")) {
    const text = readFileSync(join(LOGS, f), "utf8");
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
      out.push({ file: f, name: m[1] as string, dn, body, params, list, ...(single ? { single } : {}) });
    }
  }
  return out;
}

/**
 * The newest data with every field but its provenance throwing, taken as the loaded newest data itself (adoptAsLoaded:
 * fixtureData moves only data the loader made; the loaded object is frozen by tests/setup-shared-data.ts).
 */
function poisonedNewest(): GameData {
  const newest = loadGameData(newestVersion());
  const poison: Record<string, unknown> = {};
  for (const key of Object.keys(newest)) {
    if (key === "provenance") poison[key] = newest.provenance;
    else
      Object.defineProperty(poison, key, {
        enumerable: true,
        get() {
          throw new Error(`a replay path read the newest data's ${key}`);
        },
      });
  }
  return adoptAsLoaded(poison as unknown as GameData, newest);
}

afterEach(() => forbidDefaultVersion(false));

describe("replays read their fixture's game version", () => {
  it("every exported function of packages/logs taking the game data and a fixture takes the fixture's version (fixtureData)", () => {
    expect(offenders()).toEqual([]);
  });

  it("accepts a list-taker that hands its data to a function starting with fixtureData, and names the accepted forms otherwise", () => {
    const callee: Taker = { file: "a.ts", name: "windowsOf", dn: "data", body: "  data = fixtureData(data, fx);\n  return [];", params: ["data: GameData", "fx: LogFixture"], single: "fx: LogFixture", list: "fx" };
    const viewOf = (body: string): Taker => ({ file: "b.ts", name: "windowsView", dn: "data", body, params: ["data: GameData", "logs: readonly DevFixture[]"], list: "logs" });
    expect(offenders([callee, viewOf("  return logs.map((d) => windowsOf(data, d.fx, 3));")])).toEqual([]);
    const [refused] = offenders([callee, viewOf("  return logs.map((d) => otherOf(data, d.fx));")]);
    expect(refused).toMatch(/^b\.ts windowsView: takes fixtures .* call fixtureData per fixture \(stackView's form.*pass `\(data, logs` on whole, or hand data to an exported function that starts with `data = fixtureData\(data, fx\)`/);
  });

  it("a 1.6 log's whole check (6339) reads only the 1.6 data, handed the newest poisoned and the default forbidden", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-63398339803e.json"));
    expect(versionOf(fx)).toBe("1.6");
    expect(newestVersion()).not.toBe("1.6");
    const own = snapshotEntry(loadGameData("1.6"), fx);
    // A hand-made copy isn't the loader's: fixtureData refuses to move it rather than lose what was changed in it.
    expect(() => fixtureData({ ...loadGameData(newestVersion()) }, fx)).toThrow(/derived by hand/);
    // Its error names the other cause too: another module instance's GameData (a second tree loaded in the process;
    // round 64, the round-62-measure-reach report point 2).
    expect(() => fixtureData({ ...loadGameData(newestVersion()) }, fx)).toThrow(/another module instance \(another tree's @efsim\/data.*pass this instance's own loadGameData\(\)/);
    const poison = poisonedNewest();
    expect(() => poison.kits).toThrow(/a replay path read/);
    forbidDefaultVersion(true);
    expect(() => loadGameData()).toThrow(/forbidDefaultVersion/);
    const viaPoison = snapshotEntry(poison, fx);
    forbidDefaultVersion(false);
    expect(viaPoison.counts).toEqual(own.counts);
    expect(viaPoison.totals).toEqual(own.totals);
  });

  it("the same log replayed as a 1.7 one differs (Lustrous Carmine's stacking), so the run above can tell", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-63398339803e.json"));
    const as17: LogFixture = { ...fx, provenance: { ...fx.provenance, dataVersion: "1.7" } };
    const a = snapshotEntry(loadGameData("1.6"), fx);
    const b = snapshotEntry(loadGameData("1.6"), as17);
    expect(JSON.stringify(b.counts)).not.toBe(JSON.stringify(a.counts));
  });
});

