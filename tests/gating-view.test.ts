// `zmdlogs gating --kit-buff owner:id` (packages/logs/src/gatingview.ts, round 54, the round-53-laevatain report point
// 4): a gating buff's windows bracketed by the casts it gates, with the holds before each bound by kind. On 1a77's
// Laevatain and her Twilight: one window from 17.20 s, her last enhanced cast (ult_attack4) at 30.23 s and her first
// plain one (attack1) at 39.63 s; under --long (ReplayProbe.buffSeconds) the same bounds, the window running on.
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, gatedSkills, gatingVerdict, gatingView, gatingWindows, logBuffReplay, LONG_SECONDS, stepKind } from "@efsim/logs";

const data = loadGameData();
const logs = devFixtures({ ids: ["1a77"] });
const fx = (logs[0] as (typeof logs)[number]).fx;
const L = operatorId(data, "Laevatain");

describe("a gating buff's windows against the casts it gates (gatingWindows)", () => {
  it("reads the skills that need the buff and those it shuts from their availability", () => {
    const { needs, shut } = gatedSkills(data.kits.operators[L]?.skills ?? [], "twilight");
    expect([...needs]).toContain("chr_0016_laevat_normal_skill_during_ult");
    expect([...shut]).toContain("chr_0016_laevat_normal_skill");
    expect([...needs].some((x) => shut.has(x))).toBe(false);
  });
  const plain = gatingWindows(data, fx, L, "twilight");
  const long = gatingWindows(data, fx, L, "twilight", { long: true });
  it("brackets the window by its last enhanced cast and its first plain one, each bound's own clock its time less the holds", () => {
    expect(plain.seconds).toBe(15);
    expect(plain.windows.length).toBe(1);
    const [w] = plain.windows;
    expect(w?.lastNeed?.skillId).toMatch(/ult_attack/);
    expect(w?.firstShut?.skillId).toMatch(/attack1$/);
    for (const b of [w?.lastNeed, w?.firstShut]) {
      expect(b?.own).toBeCloseTo((b?.t ?? 0) - (w?.start ?? 0) - (b?.holds.total ?? 0), 0);
      expect(b?.holds.total).toBeCloseTo(b?.holds.parts.reduce((a, p) => a + p.ms, 0) ?? 0, 6);
    }
    expect(w?.lastNeed?.holds.parts.map((p) => p.kind)).toContain("own combo_skill");
    expect(gatingVerdict(w as NonNullable<typeof w>, plain.seconds)).toMatch(/the kit's 15 s inside$/);
  });
  it("--long runs the buff on past the kit's end (ReplayProbe.buffSeconds) with the same bounds", () => {
    const [a] = plain.windows;
    const [b] = long.windows;
    expect((b?.end ?? 0) - (b?.start ?? 0)).toBeGreaterThan(LONG_SECONDS * 1000 - 1);
    expect(b?.lastNeed?.own).toBeCloseTo(a?.lastNeed?.own ?? NaN, 6);
    expect(b?.firstShut?.own).toBeCloseTo(a?.firstShut?.own ?? NaN, 6);
  });
  it("splits the holds by each trace's cause record, not its printed words (round 56: BuffTrace.cause)", () => {
    const { replay } = logBuffReplay(data, fx, undefined, { trace: [`${L}:twilight`] });
    const traces = replay.traces.filter((x) => x.buff === `${L}:twilight`);
    expect(traces.length).toBeGreaterThan(0);
    for (const x of traces) {
      if (x.cause.kind === "cast") expect(x.step).toBe(`cast ${x.cause.skillId}`);
      if (x.cause.kind === "hold" && !x.cause.atBreak) expect(x.step).toMatch(/^a placed hidden hold of \d+ frame/);
      if (x.cause.kind === "stagger") expect(x.step).toMatch(/^the log's (Stagger|calm hit)/);
      if (x.cause.kind === "sample") expect(x.step).toMatch(/^time to the next sample/);
    }
    const own = traces.find((x) => x.cause.kind === "cast" && x.cause.operator === L);
    const kinds: Record<string, string> = { other_ult: "ultimate", other_combo: "combo" };
    const skillKind = (_op: string, id: string) => kinds[id];
    expect(own && stepKind(L, own.cause, skillKind)).toMatch(/^own /);
    expect(stepKind(L, { kind: "cast", operator: "x", skillId: "other_ult" }, skillKind)).toBe("others' ultimates");
    expect(stepKind(L, { kind: "cast", operator: "x", skillId: "other_combo" }, skillKind)).toBe("others' casts");
    expect(stepKind(L, { kind: "cast", operator: "x", skillId: "no_such_skill" }, skillKind)).toBe("cast no_such_skill");
    expect(stepKind(L, { kind: "hold" }, skillKind)).toBe("hidden holds");
    expect(stepKind(L, { kind: "hold", atBreak: true }, skillKind)).toBe("the holds at Stagger breaks");
    expect(stepKind(L, { kind: "stagger" }, skillKind)).toBe("the log's Stagger steps");
    expect(stepKind(L, { kind: "sample" }, skillKind)).toBe("time to the next sample");
  });
  it("prints a line per window, a line per bound and the counts", () => {
    const text = gatingView(data, logs, L, "twilight");
    expect(text).toMatch(/^1a77 {2}17\.20 → runs out [\d.]+: on its own clock \(/m);
    expect(text).toMatch(/last that needed it ult_attack\d at 30\.23: own clock/);
    expect(text).toMatch(/Windows: 1 with the kit's duration inside, 0 short, 0 long, 0 undecided/);
  });
});
