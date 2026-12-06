// A watched trigger's refusals (round 52, the backlog-after-round-50 point 3): ReplayProbe.refusals →
// TimelineScenario.watchTriggers → TimelineState.triggerRefusals (actions.ts runTriggers), read by `zmdlogs followups`'
// LOGONLY lines (followupsview.ts LogOnlyFollowUp.refusals).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { followUps, logBuffReplay, readLogFixture, refusalLine, siblingFirings } from "@efsim/logs";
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
    expect(plain.triggerFirings).toEqual([]);
    expect((watched.triggerFirings ?? []).length).toBeGreaterThan(0);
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

// Round 56 (the round-55-typhoeus-team report point 2): `gates --openers` listed talent_sign_own's `by self` refusal of
// a teammate's burst with no sign that talent_sign_team took it (9c6e 47.73 s, a brief called the burst refused). A
// watched trigger's firings are recorded beside its refusals (TimelineState.triggerFirings), and a refusal's line names
// the sibling that took the event.
describe("a refusal another watched trigger of the same owner took (WatchedFiring)", () => {
  const TYPHOEUS = "chr_0034_typhoea";
  const dbae = readLogFixture(new URL("../fixtures/zmdlogs-dbaee23b801d.json", import.meta.url).pathname);
  const signs = ["talent_sign_own", "talent_sign_team"].map((t) => `${TYPHOEUS}:${t}`);
  const { triggerRefusals, triggerFirings } = logBuffReplay(data, dbae, { probe: { refusals: signs } }).replay;

  it("names talent_sign_team as taking Arcane's burst talent_sign_own refused (dbae 8.50 s)", () => {
    const r = (triggerRefusals ?? []).find((x) => x.trigger === "talent_sign_own" && x.event === `status ${ARCANE} burstApplied natural` && Math.abs(secondsOf(x.frame) - 8.5) < 0.02);
    if (!r) throw new Error("no talent_sign_own refusal of Arcane's burst at 8.50 s");
    expect(r.reason).toBe("by");
    expect(siblingFirings(r, triggerFirings ?? [])).toEqual(["talent_sign_team"]);
    expect(refusalLine(r, triggerFirings ?? [])).toBe(`      trigger talent_sign_own: refused status ${ARCANE} burstApplied natural at 8.50: by (by self: the event is ${ARCANE}'s, not ${TYPHOEUS}'s) (taken by ${TYPHOEUS}:talent_sign_team at the same frame)`);
  });

  it("matches only the same owner, frame and event: a firing on another event at that frame took nothing", () => {
    const r = { frame: 10, owner: TYPHOEUS, trigger: "a", event: "status x burstApplied natural", reason: "by" as const, detail: "" };
    expect(siblingFirings(r, [{ frame: 10, owner: TYPHOEUS, trigger: "b", event: "status x consumed natural" }, { frame: 11, owner: TYPHOEUS, trigger: "c", event: r.event }, { frame: 10, owner: ARCANE, trigger: "d", event: r.event }, { frame: 10, owner: TYPHOEUS, trigger: "a", event: r.event }])).toEqual([]);
    expect(refusalLine(r, [])).not.toContain("taken by");
  });
});
