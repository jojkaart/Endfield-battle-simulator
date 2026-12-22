// The pace of a controlled operator's basic-attack chain in the logs against the engine's (round 91): the logged frames
// from one basic attack's first hit to the next one's, less what the data gives (to the frame the next may start from:
// its chain window, or for a chain head the action's exclusive frame too; then the next one's first hit), first without
// the operator's own hit-stops, then with them (castHitStops). An offset is a player's delay: the operators without
// stops show what it is. Fights against one target; pairs with a teammate's combo or ultimate near them are left out.
// Then the operator's own casts after such a hit (or a skill's) that carries a stop of 4 frames or more: how many frames
// after the hit each starts (the first 14), per kind, and how many start inside the stop (timing.ts actionGate).
// Run: node scripts/probes/hitstop/chain-offsets.ts [--steps] (a placement per log, about a minute, no lock; stdout,
// writes nothing). --steps: also per pair of steps.
import { loadGameData } from "@efsim/data";
import { castHitStops, FPS, heldFrames, hitLandingFrames } from "@efsim/engine";
import { controlSpans, devFixtures, distinctCasts, loggedFrames, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

interface Pair { readonly operator: string; readonly step: string; readonly raw: number; readonly held: number }
interface After { readonly kind: string; readonly skill: string; readonly held: number; readonly gap: number }

const short = (skill: string) => skill.replace(/^chr_\d+_/, "");

function main(): void {
  const args = process.argv.slice(2);
  if (printHelp(args, import.meta.url)) return;
  const data = loadGameData();
  const pairs: Pair[] = [];
  const after: After[] = [];
  const stopsOf = (operator: string, skill: string) => castHitStops(data.kits.operators[operator]?.triggers ?? [], skill);
  /** The frames the stops of a skill from its frame `since` on have held what comes at its frame `to`. */
  const heldBetween = (operator: string, skill: string, since: number, to: number) =>
    stopsOf(operator, skill).filter((s) => s.at >= since && s.at < to).reduce((n, s) => n + heldFrames(s.scales, to - s.at), 0);
  for (const { fx } of devFixtures()) {
    if (fx.severalTargets) continue;
    const placed = placeHits(data, fx);
    const casts = distinctCasts(placed).sort((a, b) => a.start - b.start);
    const spans = controlSpans(data, fx, placed);
    const inControl = (t: number) => spans.find((s) => t >= s.from && (s.to === null || t < s.to))?.operator;
    const slow = casts.filter((c) => c.kind === "combo" || c.kind === "ultimate");
    const hits = new Map<unknown, { t: number; frame: number }[]>();
    for (const [h, p] of placed.hits) {
      const k = p.hits[0]!;
      if (p.frame === undefined || p.sameAs || k.world || k.enemyDelay || k.detached || k.launch !== undefined) continue;
      const frame = hitLandingFrames(k)[loggedFrames(k)?.indexOf(p.frame) ?? -1];
      if (frame !== undefined) hits.set(p.cast, [...(hits.get(p.cast) ?? []), { t: h.t, frame }].sort((a, b) => a.t - b.t));
    }
    casts.forEach((a, i) => {
      const b = casts.slice(i + 1).find((c) => c.operator === a.operator);
      const [ha, hb] = [hits.get(a), b && hits.get(b)];
      if (!a.skillId || !b?.skillId || !ha || inControl(ha[0]!.t) !== a.operator) return;
      const last = ha.at(-1)!;
      const held = stopsOf(a.operator, a.skillId).filter((s) => s.at >= last.frame - 1 && s.at <= last.frame).reduce((n, s) => n + heldFrames(s.scales), 0);
      if (held >= 4 && b.kind !== "basic" && b.kind !== null) after.push({ kind: b.kind, skill: short(a.skillId), held, gap: ((b.start - last.t) * FPS) / 1000 });
      if (a.kind !== "basic" || b.kind !== "basic" || !hb || inControl(hb[0]!.t) !== a.operator) return;
      const timing = data.skills[a.skillId]?.timing;
      const window = timing?.windows.find((w) => w.skills.includes(b.skillId!) && !w.conditional);
      const [x, y] = [ha[0]!, hb[0]!];
      if (!timing || !window || slow.some((s) => s.start <= y.t && s.start >= x.t - (s.kind === "combo" ? 1500 : 5000))) return;
      const head = !data.kits.operators[a.operator]?.skills.find((s) => s.skillId === b.skillId)?.chainStep;
      const from = head ? Math.min(window.from, timing.exclusiveFrames) : window.from;
      pairs.push({
        operator: a.operator,
        step: `${short(a.skillId)} → ${short(b.skillId)}`,
        raw: ((y.t - x.t) * FPS) / 1000 - (from - x.frame) - y.frame,
        held: heldBetween(a.operator, a.skillId, x.frame, from) + heldBetween(a.operator, b.skillId, 0, y.frame),
      });
    });
  }
  const at = (xs: readonly number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!.toFixed(1);
  const near = (xs: readonly number[]) => `${Math.round((100 * xs.filter((x) => Math.abs(x) <= 2.5).length) / xs.length)}%`;
  const line = (label: string, rs: readonly Pair[]) => {
    const [raw, now] = [rs.map((r) => r.raw), rs.map((r) => r.raw - r.held)];
    process.stdout.write(`${label.padEnd(44)} n ${String(rs.length).padStart(4)} | without stops: median ${at(raw, 0.5).padStart(5)}, p10 ${at(raw, 0.1).padStart(5)}, within ±2.5 ${near(raw).padStart(4)} | with: median ${at(now, 0.5).padStart(5)}, p10 ${at(now, 0.1).padStart(5)}, within ±2.5 ${near(now).padStart(4)}\n`);
  };
  const by = <T>(xs: readonly T[], key: (x: T) => string): [string, T[]][] => {
    const groups = new Map<string, T[]>();
    for (const x of xs) groups.set(key(x), [...(groups.get(key(x)) ?? []), x]);
    return [...groups].sort((a, b) => b[1].length - a[1].length);
  };
  process.stdout.write("Offset of the next basic attack, frames:\n");
  for (const [operator, rs] of by(pairs, (r) => r.operator)) {
    const stops = rs.some((r) => r.held > 0);
    line(`${data.operators[operator]?.name ?? operator} (${short(rs[0]!.step.replace(/_.*/, ""))})${stops ? "" : ", no stops"}`, rs);
    if (args.includes("--steps")) for (const [step, xs] of by(rs, (r) => r.step)) if (xs.length >= 5) line(`   ${step}`, xs);
  }
  for (const [kind, rs] of by(after.filter((r) => r.gap > -3 && r.gap < 60), (r) => r.kind)) {
    process.stdout.write(`\nOwn ${kind} casts after a hit with a stop of 4 frames or more: ${rs.length}, ${rs.filter((r) => r.gap < r.held - 1.5).length} of them inside it (more than 1.5 frames before its end), ${rs.filter((r) => r.gap < r.held / 2).length} in its first half\n`);
    for (const [key, xs] of by(rs, (r) => `${r.skill}, held ${r.held}`)) process.stdout.write(`  ${key}: ${xs.map((r) => Math.round(r.gap)).sort((a, b) => a - b).slice(0, 14).join(" ")}\n`);
  }
}

if (import.meta.main) main();
