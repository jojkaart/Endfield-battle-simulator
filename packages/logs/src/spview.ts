// The log replay's team SP as lines of `zmdlogs replay`: TOPUP, the SP a logged cast lacked (BuffReplay.spTopUps:
// drivers.ts replayCast raises SP to the cost silently), always; with `--sp`, SP each grant (TimelineState.spGained's
// change: the operator and source, `hit <skill> <hit>`, `kit:<trigger>`, `dodge`) and each cast's spend, with the team's
// SP after. Round 23 (the team-SP report points 1 and 3): the shortfall was visible only to a probe replaying every log,
// and where the replay's SP came from took a frame-by-frame scan (scripts/probes/sp/grants.ts) and a wrong patch.
import { secondsOf, spAt, STAGE_CAST_SP_SOURCE, type GameData, type TimelineState } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import { shortSkill } from "./labels.ts";

const msOf = (frames: number) => secondsOf(frames) * 1000;
const label = (data: GameData, op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");

/** One SP line of the replay view: its time (ms) and text. */
export interface SpLine {
  readonly t: number;
  readonly text: string;
}

/** TOPUP lines: each logged cast the replay's own SP couldn't pay, and by how much (BuffReplay.spTopUps). */
export function topUpLines(data: GameData, replay: Pick<BuffReplay, "spTopUps">, f: { readonly from?: number; readonly to?: number; readonly operators?: readonly string[] } = {}): SpLine[] {
  return replay.spTopUps.flatMap((x) => {
    const t = msOf(x.frame);
    if (t < (f.from ?? -Infinity) || t > (f.to ?? Infinity) || (f.operators?.length && !f.operators.includes(x.operator))) return [];
    return [{ t, text: `TOPUP  ${label(data, x.operator)} ${shortSkill(x.skillId)}: the replay's SP was ${x.sp.toFixed(1)} short of its cost (drivers.ts replayCast raises it to the cost: docs/open-problems.md "Team SP")` }];
  });
}

/** The SP granted between two states, per operator and source (TimelineState.spGained), the changes only. */
export function spGrants(before: Pick<TimelineState, "spGained">, after: Pick<TimelineState, "spGained">): { readonly operator: string; readonly source: string; readonly sp: number }[] {
  const out: { operator: string; source: string; sp: number }[] = [];
  for (const [operator, by] of Object.entries(after.spGained ?? {})) {
    for (const [source, v] of Object.entries(by)) {
      const d = v - (before.spGained?.[operator]?.[source] ?? 0);
      if (d > 1e-6) out.push({ operator, source, sp: d });
    }
  }
  return out.sort((a, b) => a.operator.localeCompare(b.operator) || a.source.localeCompare(b.source));
}

/**
 * `zmdlogs replay --sp`: each SP grant (at the landing or cast frame it was seen by: the replay's states sampled at
 * every landing and cast) with its operator and source, and each cast with what it spent and the team's SP after;
 * regeneration is the rest (8/s unless paused, engine assumption sp-regen). A stage's grant at a cast (STAGE_CAST_SP_SOURCE:
 * Tower 25's 10 per combo, stagerules.ts withStageCast on the cast's event) comes after the cast's record (Cast.spAfter),
 * so it is a grant line of its own ("stage grant at its cast") and no part of the cast's spend (round 35, the
 * round-37-stage report point 3: c28e's combos read "−10.0", a stage rule taking SP that isn't there). A level's set
 * of the team's SP (TimelineState.spSets: the Si boss's revival, round 47) is a line at its frame, which is sampled
 * too, so no cast's spend reads across it.
 */
export function spLines(data: GameData, replay: Pick<BuffReplay, "stateAt" | "hits" | "spTopUps">, f: { readonly from?: number; readonly to?: number; readonly operators?: readonly string[] } = {}): SpLine[] {
  const end = Math.max(0, ...replay.hits.map((h) => h.frame));
  const last = replay.stateAt(end);
  if (!last) return [];
  // A pre-fight press's cast (af7c's at frame −30) is sampled at 0: the replay's states start there.
  const frames = [...new Set([...replay.hits.map((h) => h.frame), ...last.casts.map((c) => c.frame), ...(last.spSets ?? []).map((s) => s.frame)].map((fr) => Math.max(0, fr)))].sort((a, b) => a - b);
  const mine = (op: string) => !f.operators?.length || f.operators.includes(op);
  const out: SpLine[] = [];
  let prev: TimelineState | null = replay.stateAt(0);
  for (const fr of frames) {
    const st = replay.stateAt(fr);
    if (!st || !prev) continue;
    const t = msOf(fr);
    if (t >= (f.from ?? -Infinity) && t <= (f.to ?? Infinity)) {
      const grants = spGrants(prev, st);
      const sp = spAt(st, fr);
      const atCast = (g: { readonly operator: string; readonly source: string }) => g.source === STAGE_CAST_SP_SOURCE && st.casts.some((c) => Math.max(0, c.frame) === fr && c.operator === g.operator);
      for (const s of (st.spSets ?? []).filter((x) => x.frame === fr)) out.push({ t, text: `SP     set ${s.from.toFixed(1)} → ${s.to.toFixed(1)} by ${s.source}: the team's SP ${sp.toFixed(1)}` });
      for (const g of grants) if (mine(g.operator)) out.push({ t, text: atCast(g) ? `SP     +${g.sp.toFixed(1)} stage grant at ${label(data, g.operator)}'s cast (${g.source}, after the cast's spend): the team's SP ${sp.toFixed(1)}` : `SP     +${g.sp.toFixed(1)} from ${label(data, g.operator)} ${g.source.replace(/chr_\d+_[a-z0-9]+_/g, "")}: the team's SP ${sp.toFixed(1)}` });
      // The grants before the casts' records: a stage's grant at a cast comes after (withStageCast on the cast's event).
      const granted = grants.filter((g) => !atCast(g)).reduce((a, g) => a + g.sp, 0);
      // Two casts at one frame (9847 64.53 s: Avywenna's battle skill and Gilberta's basic attack): each spends from the
      // SP the one before it left (Cast.spAfter), not each the frame's whole drop (round 51).
      let before = spAt(prev, fr) + granted;
      for (const c of st.casts) {
        if (Math.max(0, c.frame) !== fr) continue;
        // A cast the replay topped up (TOPUP) spent its whole cost: the top-up came first.
        const topUp = replay.spTopUps.filter((x) => x.frame === fr && x.operator === c.operator).reduce((a, x) => a + x.sp, 0);
        const spent = before + topUp - c.spAfter;
        before = c.spAfter;
        if (!mine(c.operator)) continue;
        if (spent > 0.05) out.push({ t, text: `SP     −${spent.toFixed(1)} ${label(data, c.operator)} ${shortSkill(c.skill)}${topUp > 0 ? ` (${topUp.toFixed(1)} of it the replay's top-up)` : ""}: the team's SP ${c.spAfter.toFixed(1)} after` });
      }
    }
    prev = st;
  }
  return out;
}
