// A watched trigger's refusals (round 52, the backlog-after-round-50 point 3): ReplayProbe.refusals →
// TimelineScenario.watchTriggers → TimelineState.triggerRefusals (actions.ts runTriggers), read by `zmdlogs followups`'
// LOGONLY lines (followupsview.ts LogOnlyFollowUp.refusals).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { followUps, logBuffReplay, readLogFixture } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";

const data = loadGameData();
const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-b6aa15281db4.json", import.meta.url).pathname);
const ARCANE = "chr_0032_lizhiyan";

describe("a watched trigger's refusals", () => {
  const plain = logBuffReplay(data, fx).replay;
  const watched = logBuffReplay(data, fx, { probe: { refusals: [`${ARCANE}:cluster_strike`] } }).replay;

  it("names each event Arcane's Cluster Strike heard and refused, with the condition: b6aa 46.63 s, her own attack 5 while Si was controlled", () => {
    const at = (watched.triggerRefusals ?? []).filter((r) => Math.abs(secondsOf(r.frame) - 46.63) < 0.02);
    expect(at).toContainEqual(expect.objectContaining({ owner: ARCANE, trigger: "cluster_strike", reason: "by", detail: expect.stringMatching(/^by controlled: chr_0032_lizhiyan wasn't the controlled one \(chr_0036_jsspsi was\)$/) }));
    expect(new Set((watched.triggerRefusals ?? []).map((r) => r.reason))).toEqual(new Set(["by", "if"]));
    expect((watched.triggerRefusals ?? []).every((r) => r.trigger === "cluster_strike")).toBe(true);
  });

  it("is a record only: the replay without the probe records none and lands the same", () => {
    expect(plain.triggerRefusals).toEqual([]);
    expect(watched.hits.map((l) => `${l.frame} ${l.hitId} ${l.damage}`)).toEqual(plain.hits.map((l) => `${l.frame} ${l.hitId} ${l.damage}`));
  });

  it("gives each LOGONLY follow-up the refusals of the triggers landing its kit hit before it (an empty list where none)", () => {
    const { logOnly } = followUps(data, fx, ARCANE);
    expect(logOnly.length).toBeGreaterThan(0);
    for (const x of logOnly) expect(Array.isArray(x.refusals)).toBe(true);
  });
});

describe("a watched trigger that fired without its openCombo (reason `openCombo`, round 55)", () => {
  it("names Typhoeus's Sign firings below 8 Signs, the openCombo's failed leaf (00ae)", () => {
    const typhoeus = readLogFixture(new URL("../fixtures/pending/zmdlogs-00ae0a364ad4.json", import.meta.url).pathname);
    const { triggerRefusals } = logBuffReplay(data, typhoeus, { probe: { refusals: ["chr_0034_typhoea:talent_sign_team"] } }).replay;
    const below = (triggerRefusals ?? []).filter((r) => r.reason === "openCombo");
    expect(below.length).toBeGreaterThan(0);
    expect(below.every((r) => r.trigger === "talent_sign_team" && r.detail === JSON.stringify({ stack: "signs", atLeast: 8 }))).toBe(true);
  });
});
