// A landing has two damage values (round 36 of the friction rounds, the round-38-stages report point 1): its own,
// `LandedHit.exact` (the engine's: what its timeline sums into a recorded burst or an HP threshold), and the check's
// (packages/logs enginecheck.ts landingCheckValue: expected crits with the fixture's stage factors, a matched hit's
// reading, the log-only buffs), which the totals count. Round 38's 8915 read Si's Artful Intent bursts at 81,675 /
// 118,373 / 43,206 against the log's 39,395 / 44,641 / 8,182 because the record summed the engine's values. A static
// check, as tests/stage-factor-readers.test.ts does: every `.exact` read in packages/logs and packages/cli that isn't
// on a call's result (a damage path's own, `landingDamage(…).exact`) is listed here with why that value is right
// there; a new reader fails until it is listed, or reads landingCheckValue.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = new URL("..", import.meta.url).pathname;
const sources = (dir: string) =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));

/** Each listed reader: its file, a fragment of its line, and why it reads what it reads. */
const READERS: readonly { readonly file: string; readonly line: string; readonly why: string }[] = [
  { file: "packages/logs/src/enginecheck.ts", line: "if (!l.inputs) return l.exact;", why: "landingCheckValue itself: a landing without inputs has no damage path to value again" },
  { file: "packages/logs/src/enginecheck.ts", line: "counted: damage, own: l.exact", why: "RecordedValue.own: the engine's value printed beside the counted one (`zmdlogs record`)" },
  { file: "packages/logs/src/enginecheck.ts", line: "primaryDamage ??= roundDamage(d.exact)", why: "a damage path's result (HitDamage), not a landing" },
  { file: "packages/logs/src/enginecheck.ts", line: "readings.push({ predicted: roundDamage(d.exact)", why: "a damage path's result (HitDamage), not a landing" },
  { file: "packages/logs/src/enginecheck.ts", line: "return Math.abs(roundDamage(d.exact) - value) <= 1;", why: "a damage path's result (HitDamage), not a landing" },
  { file: "packages/logs/src/hitexport.ts", line: "predicted: predicted ?? roundDamage(d.exact)", why: "a damage path's result (the hit's reading)" },
  { file: "packages/logs/src/hitexport.ts", line: "error: hit.value / (predicted ?? roundDamage(d.exact)) - 1", why: "a damage path's result (the hit's reading)" },
  { file: "packages/logs/src/hitexport.ts", line: "exact: d.exact,", why: "a damage path's result (the hit's reading), the record's landing value" },
  { file: "packages/logs/src/buildoffsets.ts", line: "(r.landing?.exact ?? 0) > 0", why: "a hit record's reading (hitexport.ts `exact: d.exact`), not a LandedHit" },
  { file: "packages/logs/src/logcheck.ts", line: "yes.exact === no.exact", why: "damage path results (two readings), not landings" },
  { file: "packages/logs/src/logcheck.ts", line: "const p = roundDamage(r.exact);", why: "a damage path's result (a reading), not a landing" },
  { file: "packages/logs/src/logcheck.ts", line: "r: { exact: number } }).r.exact)", why: "damage path results (readings), not landings" },
  { file: "packages/logs/src/recordedburst.ts", line: "Math.abs(rate * total - burst.exact)", why: "the replay's own record: which run of its landings gives its landing's engine value (replayRecordRun); the totals value the run themselves (fightTotals, recordedValues)" },
  { file: "packages/logs/src/recordedburst.ts", line: "out[h.operator] = (out[h.operator] ?? 0) + h.exact", why: "the replay's own record by hitter, at the engine's values (replayRecordRun)" },
  { file: "packages/logs/src/recordview.ts", line: "the replay's ${landing ? Math.round(landing.exact)", why: "`zmdlogs record`: the replay landing's own value, labelled so (its totals value printed after it)" },
  { file: "packages/logs/src/recordview.ts", line: "the replay's landing ${landing ? `${Math.round(landing.exact)}", why: "`zmdlogs record`: the replay landing's own value, labelled so" },
  { file: "packages/logs/src/recordview.ts", line: "`${Math.round(y.exact)}  ×${(v / y.exact).toFixed(3)}`", why: "`zmdlogs record`: the replay's record's landings at the engine's values, as the record summed them" },
  { file: "packages/logs/src/recordview.ts", line: "String(Math.round(y.exact)).padStart(7)", why: "`zmdlogs record`: the replay's record's landings at the engine's values" },
  { file: "packages/logs/src/recordview.ts", line: "value: Math.round(landing.exact) } : null,", why: "`zmdlogs record --summary` (round 42): the replay landing's own value, labelled so, its totals value (the check's) in the row's `counted`" },
  { file: "packages/logs/src/onesided.ts", line: "const spare = [...uncounted].filter(([l]) => l.exact > 0);", why: "an uncounted landing (absent, away, after the kill): whether it dealt anything at all" },
  { file: "packages/logs/src/onesided.ts", line: "const ratio = l.exact / -h.damage;", why: "an uncounted landing as a log-only hit's twin, a ×3 band: the engine's value (the check's would move the one-sided kinds: an accuracy round's)" },
  { file: "packages/logs/src/onesided.ts", line: "damage: best[0].exact };", why: "the uncounted twin's value as the kinds view prints it (as above)" },
  { file: "packages/logs/src/targets.ts", line: "l.exact > 0 &&", why: "whether a kit hit's landing dealt anything (a shielded target's), not how much" },
  { file: "packages/logs/src/views.ts", line: "+ l.exact);", why: "`zmdlogs statuses`: the replay's status landings at its own values, a view of the replay" },
  { file: "packages/cli/src/commands/zmdlogs/record.ts", line: "(LandedHit.exact, the engine's values)", why: "a label" },
  { file: "packages/logs/src/twins.ts", line: "return cur.exact && cur.slots !== null", why: "TwinCast.exact, a flag (its slots all known), not a damage" },
  { file: "packages/cli/src/simulate.ts", line: "ticks.reduce((t, h) => t + h.exact, 0)", why: "a simulation's own landings: no log check" },
  { file: "packages/cli/src/commands.ts", line: "signedPct(other.exact / h.exact - 1)", why: "a simulation's own landings: no log check" },
  { file: "packages/cli/src/gear.ts", line: "hits.reduce((s, h) => s + h.exact, 0)", why: "`efsim repair --reorder` (round 56): a simulation's own total from a shared prefix state, no log check" },
];

/** A `.exact` read on a call's result (`landingDamage(…).exact`): a damage path's own value, never a landing's. */
const ON_CALL = /\)\.exact\b/;

describe("a landing's two damage values", () => {
  const lines = ["packages/logs/src", "packages/cli/src"].flatMap(sources).flatMap((f) =>
    readFileSync(join(ROOT, f), "utf8")
      .split("\n")
      .map((line, i) => ({ f, i, line }))
      .filter(({ line }) => /\.exact\b/.test(line.replace(ON_CALL, "")) && !/^\s*(\/\/|\/?\*)/.test(line)),
  );

  it("lists every reader of `.exact` outside a damage path's own result, with why (else: enginecheck.ts landingCheckValue)", () => {
    const unlisted = lines.filter(({ f, line }) => !READERS.some((r) => r.file === f && line.includes(r.line))).map(({ f, i, line }) => `${f}:${i + 1}: ${line.trim().slice(0, 140)}`);
    expect(unlisted, "a new reader of LandedHit.exact: read enginecheck.ts landingCheckValue (the check's value), or list it here with why the engine's value is right").toEqual([]);
  });

  it("has no listed reader that is gone", () => {
    const stale = READERS.filter((r) => !lines.some(({ f, line }) => f === r.file && line.includes(r.line))).map((r) => `${r.file}: ${r.line}`);
    expect(stale).toEqual([]);
  });
});
