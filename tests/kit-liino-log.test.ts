// Liino's kit in the log check (accuracy round 31, docs/open-problems.md "Liino's own damage error"): her Cosmovoice
// at its finale's landing, and a Vocalist beat logged with her ultimate at its stop's end.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, logBuffReplay, readLogFixture, replayView } from "@efsim/cli";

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

  // Round 30 (the round-31 Liino report point 2): the skip is that event's (ReplayedCast.event), so the EVENT line names
  // it and not the 43.37 s event's skip, and the SKIP line says both times.
  it("its skip carries its event's time, and the views pair them by it", () => {
    const fx = pending("af7ca2c6337c");
    const { replay } = logBuffReplay(data, fx);
    const skip = replay.skipped.find((x) => x.cast.operator === LI && x.cast.skillId === `${LI}_normal_skill` && x.cast.start > 46000 && x.cast.start < 49500);
    expect(skip?.cast.event).toBe(49158);
    const text = replayView(data, fx, { from: 43000, to: 50000, operators: [LI] });
    expect(text).toMatch(/SKIP {3}Liino normal_skill \(logged at 49\.16, made at 46\.60\)/);
  });
});

// Round 59 (agent B, open-problems "Time gates" items 6 and 9): kit assumption liino-combo-cosmovoice. d774's only
// Cosmovoice combo (21.37 s): under `opens` Perlica's forced Electrification at 17.03 s, in Cosmovoice, refreshes the
// window her Vocalist reaction opened at 8.90 s; under `vocalist-only` it opens nothing, and the 8.90 s window, held by
// the stops since (both ultimates', Perlica's and Arcane's combos), is still open at the press.
describe("Liino's combo window in Cosmovoice (kit assumption liino-combo-cosmovoice)", () => {
  const sec = (f: number) => Math.round((f / 30) * 100) / 100;
  const liinoEvents = (assume: Record<string, string>) => {
    const { replay } = logBuffReplay(data, { ...pending("d774d0ce7bd3") }, { assume });
    return (replay.windowEvents ?? []).filter((e) => e.key === LI && e.frame < 21.5 * 30).map((e) => [sec(e.frame), e.kind, e.by ?? ""]);
  };
  it("opens: Perlica's 17.03 s reaction in Cosmovoice refreshes the window her 21.37 s press takes", () => {
    expect(liinoEvents({ "liino-combo-cosmovoice": "opens" })).toEqual([
      [8.9, "opened", "combo_on_reaction"],
      [17.03, "refreshed", "combo_on_reaction"],
      [21.37, "pressed", ""],
    ]);
  });
  it("vocalist-only: nothing opens in Cosmovoice; the 21.37 s press takes the window from 8.90 s", () => {
    expect(liinoEvents({ "liino-combo-cosmovoice": "vocalist-only" })).toEqual([
      [8.9, "opened", "combo_on_reaction"],
      [21.37, "pressed", ""],
    ]);
  });
});
