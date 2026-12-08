// `efsim zmdlogs fixture <id>`: a development fixture by its id, wherever its directory (round 50, the
// round-49-combo-gates report point 4: `jq … fixtures/*/zmdlogs-9c6e*` was refused, the glob reaching
// fixtures/holdout, and each look at a log around a moment took a scratch script over devFixtures). A hold-out is
// refused unread (resolveFixture: development logs only).

import { spawnSync } from "node:child_process";
import { relative } from "node:path";
import { readLogFixture, resolveFixture, type LogCast, type LogEffect, type LogFixture, type LogHit } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

/** Every key of T named once: a field the fixture type adds or drops fails the typecheck until its line here changes. */
type Fields<T> = { readonly [K in keyof T]-?: string };

/**
 * A fixture's record fields for jq (the round-61-arcane report point 5: `.ms` and `.damage` returned nulls, the fields
 * being `.t` and `.value`), each key of zmdlogs.ts LogFixture, LogHit, LogCast and LogEffect with a word on it. The
 * `Fields` type keeps the lists the types' own keys.
 */
export const FIXTURE_FIELDS = {
  fixture: { $schema: "", id: "", description: "", provenance: "{battleId, measured (its start), dataVersion?, notes…}", enemy: "{id, level}", stage: "DungeonTable id", team: "builds", hits: "", casts: "", absent: "hand-written", buildOverrides: "hand-written", stageFactors: "hand-written", severalTargets: "hand-written", openOffsets: "hand-written", pauses: "hand-written" } satisfies Fields<LogFixture>,
  hits: { t: "ms", operator: "id", target: "several targets only", event: "the logged key", value: "damage", uncapped: "before the cap", crit: "true | false | null", element: "", effects: "listed buffs", boundaryEffects: "starting or ending at it", unquantified: "{buff, since, source}", poise: "{dealt, bar, origin?}" } satisfies Fields<LogHit>,
  casts: { t: "ms", operator: "id", skill: "the logged slot or skill" } satisfies Fields<LogCast>,
  effects: { buff: "", zone: "", element: "", value: "", source: "", since: "" } satisfies Fields<LogEffect>,
} as const;

/** FIXTURE_FIELDS as help lines: `<list>: field (word), …`, wrapped under the usage's description column. */
export function fixtureFieldLines(width = 118, indent = 42): string[] {
  const lists: [string, Record<string, string>][] = [["top level", FIXTURE_FIELDS.fixture], ["hits[]", FIXTURE_FIELDS.hits], ["casts[]", FIXTURE_FIELDS.casts], ["hits[].effects[]", FIXTURE_FIELDS.effects]];
  const lines: string[] = [];
  for (const [name, fields] of lists) {
    const words = Object.entries(fields).map(([k, w]) => (w ? `${k} (${w})` : k));
    let line = `${name}: `;
    for (const [i, w] of words.entries()) {
      const piece = `${w}${i < words.length - 1 ? "," : ""}`;
      if (line.length + piece.length + 1 > width - indent && line.trim().length) {
        lines.push(line.trimEnd());
        line = "  ";
      }
      line += `${piece} `;
    }
    lines.push(line.trimEnd());
  }
  return lines.map((l) => `${" ".repeat(indent)}${l}`);
}

/** The logged hits and casts within `span` seconds of `at` (both in s), a line each in time order. */
export function aroundLines(fx: Pick<LogFixture, "hits" | "casts">, at: number, span: number): string[] {
  const [from, to] = [(at - span) * 1000, (at + span) * 1000];
  const rows: { t: number; line: string }[] = [];
  for (const h of fx.hits) {
    if (h.t < from || h.t > to) continue;
    const crit = h.crit === null ? "" : h.crit ? " crit" : "";
    const stagger = h.poise?.dealt ? ` stagger ${h.poise.dealt}` : "";
    rows.push({ t: h.t, line: `HIT   ${h.operator} ${h.event} ${h.value}${crit}${h.element ? ` ${h.element}` : ""}${h.target ? ` → ${h.target}` : ""}${stagger}` });
  }
  for (const c of fx.casts ?? []) if (c.t >= from && c.t <= to) rows.push({ t: c.t, line: `CAST  ${c.operator} ${c.skill}` });
  return rows.sort((a, b) => a.t - b.t).map((r) => `${(r.t / 1000).toFixed(3).padStart(8)}  ${r.line}`);
}

const fixture = subcommand({
  name: "fixture",
  replaying: false,
  usage: `  efsim zmdlogs fixture <id>              A development log's fixture by its id, whatever its directory (verified,
                                          pending): its path and JSON; a hold-out refused unread
                [--path]                  Only its path (for jq or an editor)
                [--jq <expr>]             A jq expression over it instead (jq '<expr>' <its file>)
                [--around s [--span s]]   The logged hits and casts within --span seconds (default 1) of a moment,
                                          a line each: time, operator, event or skill, value, crit, element, Stagger
                                          Its fields for --jq (zmdlogs.ts LogFixture, LogHit, LogCast, LogEffect):
${fixtureFieldLines().join("\n")}
`,
  options: { path: { type: "boolean", default: false }, jq: { type: "string" }, around: { type: "string" }, span: { type: "string" } },
  run: ({ values, args }) => {
    const [arg] = args;
    if (args.length !== 1 || !arg) throw new Error("zmdlogs fixture takes one fixture id (such as 0c14) or path");
    const file = resolveFixture(arg);
    const shown = relative(process.cwd(), file) || file;
    if (values["path"]) return `${shown}\n`;
    const expr = values["jq"] as string | undefined;
    if (expr !== undefined) {
      const r = spawnSync("jq", [expr, file], { encoding: "utf8", maxBuffer: 256 << 20 });
      if (r.error) throw new Error(`zmdlogs fixture --jq: jq didn't run (${r.error.message}); --path gives the file for another reader`);
      if (r.status !== 0) throw new Error(`zmdlogs fixture --jq ${expr}: ${r.stderr.trim()}`);
      return r.stdout;
    }
    const fx = readLogFixture(file);
    if (values["around"] !== undefined) {
      const at = Number(values["around"]);
      const span = values["span"] === undefined ? 1 : Number(values["span"]);
      if (!Number.isFinite(at) || !(span > 0)) throw new Error("zmdlogs fixture --around takes a time in seconds, --span a positive number of seconds");
      const lines = aroundLines(fx, at, span);
      return `${shown}: the logged hits and casts within ${span} s of ${at} s (times in s)\n${lines.length ? lines.join("\n") : "  none"}\n`;
    }
    if (values["span"] !== undefined) throw new Error("zmdlogs fixture --span goes with --around");
    return `${shown}\n${JSON.stringify(fx, null, 2)}\n`;
  },
});

export default fixture;
