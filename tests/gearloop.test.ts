// The gear loop's command (efsim gear-loop, packages/cli/src/gearloop.ts): its outputs never land on an example, and
// its report names the player profile, the stop reason and the gain.

import { describe, expect, it } from "vitest";
import { notAnExample } from "../packages/cli/src/commands/gear-loop.ts";
import { ROOT } from "../packages/cli/src/commands/shared.ts";

describe("efsim gear-loop", () => {
  it("refuses an output inside examples/, takes one elsewhere", () => {
    expect(() => notAnExample("examples/si-mimino-rossi-akekuri.rules.json", "--out")).toThrow(/inside examples\//);
    expect(() => notAnExample(`${ROOT}/examples/new.rules.json`, "--gear-out")).toThrow(/never an example/);
    expect(notAnExample("scratch/gear/si.rules.json", "--out")).toBe("scratch/gear/si.rules.json");
    expect(notAnExample(`${ROOT}/examples-copy/x.json`, "--out")).toBe(`${ROOT}/examples-copy/x.json`);
  });
});
