// Round 28: `efsim zmdlogs away <fixture…|--all> --casts` (packages/logs/src/awayview.ts stretchedCasts) is this probe as
// a view, a basic cast listed only across 2 s without a hit.
// Casts whose own landings (none they have thrown) lie further apart in the log than their kit frames, beyond the stops between
// them (2026-12-01, round 29's Typhoeus branch: 2ca3's pause, LogFixture.pauses): an unlogged hold of the caster's own
// clock (a whole-game pause holds every clock, the casters' too). Every development log (devFixtures); prints each pair
// stretched by more than MIN s (argument, default 0.8), the stops between and the longest stretch without anyone's
// logged hit. Basic strings stretch often (a placement's pairing across swings); a non-basic cast stretched over a
// hitless stretch was, on 2026-12-01, only 2ca3's Kay ultimate (3.64 s over 3.96 s without a hit).
// Run: node scripts/probes/pauses/stretched-casts.ts [MIN] (stdout; ends with an EFSIM-DONE line; about a minute).
import { loadGameData } from "@efsim/data";
import { effectiveKit, FPS } from "@efsim/engine";
import { assembleCasts, devFixtures, placeHits, replayStops } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const MIN = Number(process.argv[2] ?? 0.8);
const data = loadGameData();
for (const { short, fx } of devFixtures({})) {
  const placement = placeHits(data, fx);
  const kits = fx.team.flatMap((b) => {
    const k = effectiveKit(data, b);
    return k ? [k] : [];
  });
  const casts = assembleCasts(data, fx, placement, kits);
  let stops: readonly { start: number; scales: readonly number[]; operator?: string; caster?: string }[] = [];
  try {
    stops = replayStops(data, kits, casts, casts).stops as never;
  } catch {
    stops = [];
  }
  // World frames a stop takes from [a, b) for someone other than its caster: frames at scale < 1, weighted.
  const held = (a: number, b: number, who: string) => {
    let n = 0;
    for (let f = a; f < b; f++) {
      let m = 1;
      for (const s of stops) {
        const c = (s as { operator?: string; caster?: string }).operator ?? (s as { caster?: string }).caster;
        if (c === who) continue;
        if (f >= s.start && f < s.start + s.scales.length) m = Math.min(m, s.scales[f - s.start] as number);
      }
      n += 1 - m;
    }
    return n;
  };
  for (const c of casts) {
    const kit = kits.find((k) => k.operator === c.operator);
    const skill = kit?.skills.find((s) => s.skillId === c.skillId);
    if (!skill || c.landings.length < 2) continue;
    const own = c.landings
      .map((l) => {
        const h = skill.hits.find((x) => x.id === l.hitId);
        const kf = h?.frames?.[l.nth];
        return h && h.launch === undefined && kf !== undefined ? { l, kf } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.l.ms - b.l.ms);
    for (let i = 1; i < own.length; i++) {
      const [p, q] = [own[i - 1], own[i]] as [(typeof own)[number], (typeof own)[number]];
      const dt = (q.l.ms - p.l.ms) / 1000;
      const df = (q.kf - p.kf) / FPS;
      const st = held(Math.round((p.l.ms * FPS) / 1000), Math.round((q.l.ms * FPS) / 1000), c.operator) / FPS;
      const extra = dt - df - st;
      if (extra < MIN) continue;
      const between = fx.hits.filter((h) => h.t > p.l.ms && h.t < q.l.ms);
      const gap = Math.max(0, ...[p.l.ms, ...between.map((h) => h.t), q.l.ms].map((t, k, a) => (k ? t - (a[k - 1] as number) : 0))) / 1000;
      process.stdout.write(`${short} ${(p.l.ms / 1000).toFixed(2)}–${(q.l.ms / 1000).toFixed(2)} ${c.operator.replace(/^chr_\d+_/, "")} ${c.skillId.replace(/^chr_\d+_[a-z]+_/, "")} ${p.l.hitId}#${p.l.nth}→${q.l.hitId}#${q.l.nth}: log ${dt.toFixed(2)} s, frames ${df.toFixed(2)} s, stops ${st.toFixed(2)} s, extra ${extra.toFixed(2)} s; ${between.length} hit(s) between, longest gap ${gap.toFixed(2)} s\n`);
    }
  }
}
process.stdout.write("EFSIM-DONE stretched pass\n");
