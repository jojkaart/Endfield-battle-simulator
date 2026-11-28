// Trigger-made landings off their logged hits by an offset shared by kind (docs/open-problems.md "Trigger-made
// landings off their logged hits", 2026-11-28; scripts/probes/trigger-offsets/): Arcane's Cluster Strike lasers from the
// data (target_mark's one tick at once), Rossi's bleed ticks the placement joined to an earlier tick's cast
// (holdinputs.ts loggedTickLandings), the enemy's Combustion ticks from the log's (replay assumption status-ticks).
import { describe, expect, it } from "vitest";
import { allActions, FPS, type LandedHit, type OperatorKit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();
const fixture = (name: string) => readLogFixture(new URL(`../fixtures/pending/zmdlogs-${name}.json`, import.meta.url).pathname);
const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);

describe("trigger-made landings", () => {
  it("Arcane's Final Strike lasers land at 12, 16, 20, 24 frames, as her Finisher's (target_mark ticks at once, not at its 0.1 s end)", () => {
    const kit = data.kits.operators.chr_0032_lizhiyan as OperatorKit;
    const frames = (trigger: string) => allActions(kit.triggers.find((t) => t.id === trigger)?.do ?? []).flatMap((a) => (a.kind === "hits" ? a.hits : [])).find((h) => h.events.includes("chr_0032_lizhiyan_ultimate_skill_laser"))?.frames;
    expect(frames("cluster_strike")).toEqual([12, 16, 20, 24]);
    expect(frames("cluster_strike")).toEqual(frames("cluster_strike_finisher"));
  });

  it("Rossi's bleed tick at its logged frame where the placement joined it to the tick before (2fd9 20.20 s, 0.91 s after a tick logged late in a batch; 4 frames late before)", () => {
    const fx = fixture("2fd915292bb7");
    const { replay } = logBuffReplay(data, fx);
    const hit = fx.hits.find((h) => h.t === 20195 && h.event === "buff_chr_0028_wulfa_normal_bleed");
    const l = hit ? replay.landing(hit) : { unknown: "no hit" };
    expect("unknown" in l ? l.unknown : (l as LandedHit).frame).toBe(frameOf(20195));
  });

  it("a joined tick brings Rossi's bleed forward by the log's flush grain at most (8f32: its 70.85 s tick 8 frames early, an unlogged hold after; the Razor Clawmark still on at 78.3 s)", () => {
    const fx = fixture("8f3215963333");
    const { replay } = logBuffReplay(data, fx);
    const w = replay.kitWindows("chr_0028_wulfa:razor_clawmark", "chr_0028_wulfa").find((x) => x.start < 70000 && x.end > 70000);
    expect(w?.end ?? 0).toBeGreaterThan(78300);
  });

  it("the enemy's Combustion ticks at the log's under status-ticks `logged` (458b's Laevatain series from 113.65 s, 9 frames late on the replay's own clock)", () => {
    const fx = fixture("458b03609665");
    const tick = fx.hits.find((h) => h.t === 113649 && h.event === "buff_common_burning_status");
    const frame = (assume: Record<string, string>) => {
      const l = tick ? logBuffReplay(data, fx, { assume }).replay.statusLanding(tick) : { unknown: "no hit" };
      return "unknown" in l ? l.unknown : (l as LandedHit).frame;
    };
    expect(frame({ "status-ticks": "logged" })).toBe(frameOf(113649));
    expect(frame({ "status-ticks": "own" })).toBe(frameOf(113649) + 9);
  });
});
