// The modifier census's per-operator totals (round 84, the round-74-a-teammates report point 1): one operator's census
// read from a whole run's rows (scripts/probes/unaided/modifier-census.ts censusOf, `--from <rows> --operator <op>`)
// is the one a replay with `--operator` computes, and the operators' totals add up to the fight's.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { censusFight, censusOf, type CensusFight } from "../scripts/probes/unaided/modifier-census.ts";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();

/** A census with its numbers rounded (the sums add in another order) and its keys by name. */
const rounded = (f: CensusFight | null): unknown => (f ? JSON.parse(JSON.stringify({ ...f, keys: [...f.keys].sort((a, b) => a.key.localeCompare(b.key)) }, (_k, v: unknown) => (typeof v === "number" ? Math.round(v * 100) / 100 + 0 : v))) : null);

describe("the modifier census's rows", () => {
  // Round 84: c6d8's ×0.1 stood as two of its three largest keys, one the check's and one the simulation's.
  it("give a stage's factor one name, and tell a hit that both sides scale the same as no difference (c6d8)", () => {
    const key = censusFight(data, "c6d8", devFixture("c6d8")).keys.filter((k) => /stage factor|break phase/.test(k.key));
    expect(key.map((k) => k.key)).toEqual(["stage factor"]);
    expect(key[0]).toMatchObject({ simEver: true, checkEver: true, both: 0 });
  });

  it("answer one operator as its own replay does (b7b3), and refuse rows written before", () => {
    const fx = devFixture("b7b3");
    const whole = JSON.parse(JSON.stringify(censusFight(data, "b7b3", fx))) as CensusFight;
    const ops = Object.keys(whole.operators ?? {});
    expect(ops.length).toBeGreaterThan(1);
    for (const op of ops) expect(rounded(censusOf(whole, op))).toEqual(rounded(censusFight(data, "b7b3", fx, [op])));
    const sum = (f: (x: Pick<CensusFight, "logged" | "matched" | "unmatchedCheck">) => number) => ops.reduce((a, op) => a + f(whole.operators?.[op] as CensusFight), 0);
    expect(sum((x) => x.matched.n)).toBe(whole.matched.n);
    expect(sum((x) => x.unmatchedCheck.n)).toBe(whole.unmatchedCheck.n);
    expect(sum((x) => x.logged)).toBeCloseTo(whole.logged, 3);
    expect(censusOf(whole, "chr_none")).toBeNull();
    const { operators: _o, ...old } = whole;
    expect(() => censusOf(old, ops[0] as string)).toThrow(/predate per-operator totals.*replay with --operator/);
  });
});
