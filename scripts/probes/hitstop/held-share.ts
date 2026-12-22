// How long each named hit-stop curve holds its attacker (round 91; the curves char_normal_attack, char_hard_stop,
// common, … aren't in the data): over every development log against one target, the logged gap between two landings of
// one cast less their data frames, where the compiled skill has hit-stops of one curve between them
// (CompiledSkill.hitStops: the data's seconds and condition), split by whether its operator was in control. Gaps with a
// teammate's combo or ultimate before them are left out (its slow-down holds the caster). Per curve the share of the
// stop's length held, weighted by the gaps' standard errors, then each pair of landings. skillData.ts HIT_STOP_SHARES
// takes its shares from here and from the chains' offsets (`zmdlogs unaided --all --chain-pairs --offsets`: an attack's
// next press less its window's first frame, with the stops counted).
// Run: node scripts/probes/hitstop/held-share.ts (a placement per log, about a minute, no lock; stdout, writes nothing).
import { compileOperatorSkill, loadGameData } from "@efsim/data";
import { FPS, hitLandingFrames, type Predicate } from "@efsim/engine";
import { controlSpans, devFixtures, distinctCasts, loggedFrames, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]!;

function main(): void {
  if (printHelp(process.argv.slice(2), import.meta.url)) return;
  const data = loadGameData();
  const gaps = new Map<string, { operator: string; skill: string; from: number; to: number; controlled: boolean; extra: number[] }>();
  for (const { fx } of devFixtures()) {
    if (fx.severalTargets) continue;
    const placed = placeHits(data, fx);
    const casts = distinctCasts(placed);
    const spans = controlSpans(data, fx, placed);
    const inControl = (t: number) => spans.find((s) => t >= s.from && (s.to === null || t < s.to))?.operator;
    const stops = casts.filter((c) => c.kind === "combo" || c.kind === "ultimate");
    const byCast = new Map<unknown, { operator: string; skill: string; hits: { t: number; frame: number }[] }>();
    for (const [h, p] of placed.hits) {
      const kitHit = p.hits[0]!;
      if (p.cast.kind === null || p.frame === undefined || p.sameAs || kitHit.world || kitHit.enemyDelay || kitHit.detached) continue;
      const frame = hitLandingFrames(kitHit)[loggedFrames(kitHit)?.indexOf(p.frame) ?? -1];
      if (frame === undefined || !p.cast.skillId) continue;
      const c = byCast.get(p.cast) ?? { operator: p.cast.operator, skill: p.cast.skillId, hits: [] };
      byCast.set(p.cast, c);
      c.hits.push({ t: h.t, frame });
    }
    for (const { operator, skill, hits } of byCast.values()) {
      hits.sort((a, b) => a.t - b.t);
      hits.slice(1).forEach((b, i) => {
        const a = hits[i]!;
        if (b.frame <= a.frame || stops.some((s) => s.operator !== operator && s.start <= b.t && s.start >= a.t - (s.kind === "combo" ? 1500 : 5000))) return;
        const controlled = inControl(a.t) === operator;
        const key = [skill, a.frame, b.frame, controlled].join("|");
        const g = gaps.get(key) ?? { operator, skill, from: a.frame, to: b.frame, controlled, extra: [] };
        gaps.set(key, g);
        g.extra.push(((b.t - a.t) * FPS) / 1000 - (b.frame - a.frame));
      });
    }
  }
  const curves = new Map<string, { weighted: number; weight: number; lines: string[] }>();
  const asksControl = (p: Predicate | null) => p !== null && "controlled" in p;
  for (const g of gaps.values()) {
    const all = compileOperatorSkill(data, g.operator, g.skill)?.hitStops ?? [];
    const between = all.filter((s) => s.frame >= g.from && s.frame < g.to && s.steps.every((x) => asksControl(x.pred) && g.controlled));
    const one = [...new Map(between.map((s) => [`${s.frame} ${s.seconds} ${s.curve}`, s])).values()];
    // A gap far shorter than its data frames crosses a jump.
    if (g.extra.length < 4 || median(g.extra) < -5 || !one.length || one.some((s) => s.curve !== one[0]!.curve)) continue;
    const mid = median(g.extra);
    const near = g.extra.filter((x) => Math.abs(x - mid) <= 5);
    const mean = near.reduce((n, x) => n + x, 0) / near.length;
    const spread = Math.sqrt(near.reduce((n, x) => n + (x - mean) ** 2, 0) / Math.max(1, near.length - 1));
    const se = Math.max(0.3, spread / Math.sqrt(near.length));
    const length = one.reduce((n, s) => n + s.seconds * FPS, 0);
    const c = curves.get(one[0]!.curve) ?? { weighted: 0, weight: 0, lines: [] };
    curves.set(one[0]!.curve, c);
    c.weighted += (mean * length) / se ** 2;
    c.weight += length ** 2 / se ** 2;
    c.lines.push(`  ${g.skill} ${g.from} → ${g.to} ${g.controlled ? "controlled" : "teammate"}: ${near.length} of ${g.extra.length} gaps, ${length.toFixed(1)} frames long, held ${mean.toFixed(2)} ± ${se.toFixed(2)} (×${(mean / length).toFixed(2)})`);
  }
  for (const [curve, c] of curves) process.stdout.write(`${curve}: ×${(c.weighted / c.weight).toFixed(2)} ± ${(1 / Math.sqrt(c.weight)).toFixed(2)}\n${c.lines.join("\n")}\n`);
}

if (import.meta.main) main();
