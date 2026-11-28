// Round 25 (the same-ms report point 3): `zmdlogs record` (packages/logs/src/recordview.ts), a recording buff's burst,
// the log's record against the replay's run of landings, hit by hit.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readLogFixture, recordView } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

describe("zmdlogs record", () => {
  it("prints c3c7's 62.50 s Inksoul burst: the log's record, the replay's, by hitter and hit by hit", () => {
    const v = recordView(loadGameData(), readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c3c735dbb022.json")), { from: 62_000, to: 63_000 });
    expect(v).toMatch(/^62\.50 s Si chr_0036_jsspsi_normal_skill_inkmove_2 logged \d+; the log's record \d+ \(its window [\d.]+–[\d.]+ s/m);
    expect(v).toMatch(/^ {2}by hitter: Si log \d+ replay \d+; .*Xaihi log \d+ replay \d+/m);
    expect(v).toMatch(/^ {2}the log's window, hit by hit/m);
    expect(v).toMatch(/^ {4}41\.08 Si +chr_0036_jsspsi_normal_skill_abilityrange_1 +\d+ \| \d+ {2}×[\d.]+$/m);
    expect(v).toMatch(/^ {2}the replay's record's landings no logged hit of the window stands for:/m);
    expect(v).not.toMatch(/^6[01]\./m);
  });
});
