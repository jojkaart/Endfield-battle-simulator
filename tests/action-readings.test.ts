// A trigger action's own `reading` (round 31, the round-32-control-end report point 4: a kit reading gated whole
// triggers only, so Tangtang's stare freeze took a duplicated 76-frame trigger and a copy of the dive trigger). The
// timeline marks an action of another reading `off` (context.ts underReadings) and runActions skips it, the others in
// their places; the loader checks the reading names one of the kit's assumptions. Tangtang's both readings are
// tests/kit-tangtang.test.ts's.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData, withKitFiles } from "@efsim/data";
import { allActions, createContext, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const TT = "chr_0027_tangtang";
const kitFile = new URL(`../packages/data/kits/operators/${TT}.json`, import.meta.url).pathname;

/** The stare's applies under a reading of tangtang-stare-freeze: whether each is off, and whether it freezes. */
function stareApplies(reading?: string): { off: boolean; freezes: boolean }[] {
  const example = readScenario(new URL("../examples/tangtang-whirlpools.scenario.json", import.meta.url).pathname);
  const scenario = { ...example, options: { ...example.options, ...(reading ? { assume: { ...example.options.assume, "tangtang-stare-freeze": reading } } : {}) } } as TimelineScenario;
  const kit = createContext(data, scenario).kits.get(TT);
  const t = kit?.triggers.find((x) => x.id === "olden_stare");
  return allActions(t?.do ?? []).flatMap((a) => (a.kind === "apply" ? [{ off: a.off === true, freezes: a.applies.some((x) => x.kind === "control" && x.freezes === true) }] : []));
}

describe("a trigger action's reading", () => {
  it("leaves the other reading's action in place, off", () => {
    expect(stareApplies()).toEqual([{ off: false, freezes: false }, { off: true, freezes: true }]);
    expect(stareApplies("dive")).toEqual([{ off: true, freezes: false }, { off: false, freezes: true }]);
  });

  it("names one of the kit's assumptions and one of its readings, or the loader refuses it", () => {
    const dir = mkdtempSync(join(tmpdir(), "action-reading-"));
    try {
      const text = readFileSync(kitFile, "utf8").replace('"reading": { "assumption": "tangtang-stare-freeze", "reading": "dive" }', '"reading": { "assumption": "tangtang-stare-freeze", "reading": "nope" }');
      writeFileSync(join(dir, `${TT}.json`), text);
      expect(() => withKitFiles(data, [join(dir, `${TT}.json`)])).toThrow(/trigger olden_stare: action 1 \(apply\): assumption tangtang-stare-freeze has no reading nope/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
