// scripts/faults.ts: how a file of faults is read, and what a run of the tests says of one.
import { describe, expect, it } from "vitest";
import { faultsOf, outcomeOf } from "../scripts/faults.ts";

const FAULTS = `@@@ a.ts
a cue is seen at once
<<<<<<<
from + delay
=======
from
>>>>>>>
<<<<<<<
stop();
=======
>>>>>>>

@@@ b.ts
<<<<<<< all
30
=======
60
>>>>>>>
`;

describe("scripts/faults.ts", () => {
  it("takes each block as a fault of its own, named by the line above it or by its change", () => {
    const faults = faultsOf(FAULTS);
    expect(faults.map(({ name }) => name)).toEqual(["a.ts: a cue is seen at once", "a.ts: stop();  ->  (left out)", "b.ts: 30  ->  60"]);
    expect(faults.map(({ edit }) => [edit.path, edit.blocks.length])).toEqual([["a.ts", 1], ["a.ts", 1], ["b.ts", 1]]);
    expect(() => faultsOf("@@@ new c.ts\n<<<<<<< end\nx\n")).toThrow("a file that is there");
  });

  it("tells a failed test, no failed test and tests that couldn't run apart", () => {
    const file = (message: string, ...statuses: string[]) => ({ name: "/x/tests/a.test.ts", message, assertionResults: statuses.map((status, i) => ({ status, fullName: `test ${i}` })) });
    const broken = file("Transform failed\n  at");
    expect(outcomeOf(1, { testResults: [file("", "passed", "failed"), broken] })).toEqual({ kind: "noticed", why: ["a.test.ts: test 1", "a.test.ts didn't load: Transform failed"] });
    expect(outcomeOf(0, { testResults: [file("", "passed")] })).toEqual({ kind: "nothing", why: [] });
    expect(outcomeOf(1, { testResults: [file("", "passed"), broken] })).toEqual({ kind: "unrun", why: ["a.test.ts didn't load: Transform failed"] });
    expect(outcomeOf(1, { testResults: [] }).kind).toBe("unrun");
    expect(outcomeOf(1, undefined)).toEqual({ kind: "unrun", why: ["vitest ended with 1 and no failed test"] });
  });

  // vitest ends with 0 when one of the files it is given runs: a fault only the other would notice read "NOTHING FAILS".
  it("doesn't call a fault untested where a named file ran no test", () => {
    const file = (name: string, ...statuses: string[]) => ({ name: `/x/tests/${name}`, message: "", assertionResults: statuses.map((status) => ({ status, fullName: "t" })) });
    const of = (...files: string[]) => outcomeOf(0, { testResults: [file("a.test.ts", "passed"), file("filtered.test.ts", "skipped")] }, files);
    expect(of("tests/a.test.ts")).toEqual({ kind: "nothing", why: [] });
    // A typo, a tests/slow/ file without its config, a -t that matches nothing in the file, a name without its ending.
    for (const name of ["tests/aa.test.ts", "tests/slow/b.test.ts", "tests/filtered.test.ts", "tests/a.tst.ts"]) expect(of("tests/a.test.ts", name)).toEqual({ kind: "unrun", why: [`no test of ${name} ran`] });
    expect(outcomeOf(1, { testResults: [file("a.test.ts", "failed")] }, ["tests/a.test.ts", "tests/aa.test.ts"]).kind).toBe("noticed");
  });
});
