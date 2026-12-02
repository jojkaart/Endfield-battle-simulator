// Liino's kit in the log check (accuracy round 31, docs/open-problems.md "Liino's own damage error"): her Cosmovoice
// at its finale's landing, and a Vocalist beat logged with her ultimate at its stop's end.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();
const LI = "chr_0035_liino";
const pending = (id: string) => readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname);

describe("Liino's finale lands inside Cosmovoice (the stance's aura ends at the ultimate's frame 527, the finale launched at 508)", () => {
  it("9090afbacec9 79.82 s: the replay's own clock ended the stance at the finale's frame; its landing reads plain with her ATK and Amp", () => {
    const fx = pending("9090afbacec9");
    const r = logBuffReplay(data, fx);
    const finale = fx.hits.find((h) => h.operator === LI && h.event === `${LI}_ultimate_skill_soundwave_02_projhit`);
    const verdicts = checkLog(data, fx, { replay: r });
    const v = verdicts.find((x) => x.hit === finale);
    expect(v?.kind === "match" && v.class).toBe("plain");
    // Gaining nothing new, it fires no "Amp applied" trigger: her usp02 set's team DMG doesn't come again (80.14 s, Typhoeus).
    const after = verdicts.find((x) => x.hit.t === 80137 && x.hit.operator === "chr_0034_typhoea");
    expect(after?.kind === "match" && after.class).toBe("plain");
  });
});

describe("A Vocalist beat logged at the ms of Liino's ultimate event, at that ultimate's stop's end", () => {
  it("af7ca2c6337c 49.16 s: read as the stance's tick before the ultimate ended it, not a battle-skill press", () => {
    const { replay } = logBuffReplay(data, pending("af7ca2c6337c"));
    const at = (c: { readonly start: number }) => c.start > 46000 && c.start < 49500;
    expect(replay.made.filter((m) => m.cast.operator === LI && m.skillId === `${LI}_normal_skill` && at(m.cast))).toHaveLength(0);
    expect(replay.skipped.filter((x) => x.cast.operator === LI && x.cast.skillId === `${LI}_normal_skill` && at(x.cast))).toHaveLength(1);
  });
});
