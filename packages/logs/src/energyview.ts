// The log replay's ultimate energy as lines of `zmdlogs replay --energy`, the twin of `--sp` (spview.ts): each grant
// (TimelineState.energyGained's change: the operator and source, `sp` the team's natural SP spent, `hits` its own hits,
// `kit:<trigger>` a kit trigger's grant) with the bar after and what a full bar lost (energyOverflow), each grant its
// block dropped (energyBlocked: an ultimate's energyBlockSeconds or a `blocksEnergy` buff, and which), and each spend
// (energySpent: an ultimate's cost, a kit action that empties the bar). Round 44 (the round-43-resources report point 1):
// the energy at a logged ultimate had no view, so Arcane's 10 s block after her second ultimate took a round's probe.
import { secondsOf, type GameData, type TimelineState } from "@efsim/engine";
import { ENERGY_LACK_MARGIN, energyLack, type BuffReplay } from "./buffreplay.ts";
import { shortSkill } from "./labels.ts";
import type { SpLine } from "./spview.ts";

const msOf = (frames: number) => secondsOf(frames) * 1000;
const label = (data: GameData, op: string) => data.operators[op]?.name ?? op.replace(/^chr_\d+_/, "");

/** An energy statistic's change between two states, per operator and source (TimelineState.energyGained or energyBlocked), the changes only. */
export function energyChanges(before: Readonly<Record<string, Readonly<Record<string, number>>>>, after: Readonly<Record<string, Readonly<Record<string, number>>>>): { readonly operator: string; readonly source: string; readonly energy: number }[] {
  const out: { operator: string; source: string; energy: number }[] = [];
  for (const [operator, by] of Object.entries(after)) {
    for (const [source, v] of Object.entries(by)) {
      const d = v - (before[operator]?.[source] ?? 0);
      if (d > 1e-6) out.push({ operator, source, energy: d });
    }
  }
  return out.sort((a, b) => a.operator.localeCompare(b.operator) || a.source.localeCompare(b.source));
}

/** An energy source's words: `sp` the team's natural SP spent, `hits` the operator's own hits, `kit:<trigger>` (the trigger's id, the operator prefix cut). */
export function energySourceWords(source: string): string {
  if (source === "sp") return "the team's natural SP spent";
  if (source === "hits") return "its own hits";
  return source.replace(/chr_\d+_[a-z0-9]+_/g, "");
}

/** Why an operator's gain was blocked between two samples: the ultimate's block (energyBlockedUntil) or its `blocksEnergy` buffs active then. */
function blockWhy(data: GameData, prev: TimelineState, st: TimelineState, op: string, from: number, to: number): string {
  const until = Math.max(prev.energyBlockedUntil[op] ?? -1, st.energyBlockedUntil[op] ?? -1);
  if (until > from) return `its ultimate's block to ${secondsOf(until).toFixed(2)} s`;
  const buffs = [...new Set([...prev.buffs, ...st.buffs].filter((b) => b.blocksEnergy && b.owner === op && b.appliedAt <= to && b.expiresAt > from).map((b) => b.id))];
  return buffs.length ? `its buff ${buffs.join(", ")} blocks energy` : `a block that ended by ${secondsOf(to).toFixed(2)} s`;
}

/**
 * `zmdlogs replay --energy`: at every landing and cast frame (the replay's states sampled there, as `--sp`), each energy
 * grant with its operator and source, the bar after (of its cap: BuffReplay.energyCap) and what a full bar lost; each
 * grant a block dropped (ENERGY blocked, and the block: TimelineState.energyBlocked, resources.ts energyBlockedAt); each
 * spend (an ultimate's cost, or a kit action emptying the bar: energySpent). An ultimate the replay made below its cost
 * (replayCast spends without the check: the game allowed it) reads "short by n".
 */
export function energyLines(data: GameData, replay: Pick<BuffReplay, "stateAt" | "hits" | "energyCap" | "ultimates">, f: { readonly from?: number; readonly to?: number; readonly operators?: readonly string[] } = {}): SpLine[] {
  const end = Math.max(0, ...replay.hits.map((h) => h.frame));
  const last = replay.stateAt(end);
  if (!last) return [];
  const frames = [...new Set([...replay.hits.map((h) => h.frame), ...last.casts.map((c) => c.frame)].map((fr) => Math.max(0, fr)))].sort((a, b) => a - b);
  const mine = (op: string) => !f.operators?.length || f.operators.includes(op);
  const bar = (st: TimelineState, op: string) => {
    const cap = replay.energyCap?.(op);
    return `${(st.energy[op] ?? 0).toFixed(1)}${cap !== undefined ? `/${cap.toFixed(0)}` : ""}`;
  };
  const out: SpLine[] = [];
  let prev: TimelineState | null = replay.stateAt(0);
  let prevFrame = 0;
  for (const fr of frames) {
    const st = replay.stateAt(fr);
    if (!st || !prev) continue;
    const t = msOf(fr);
    if (t >= (f.from ?? -Infinity) && t <= (f.to ?? Infinity)) {
      for (const g of energyChanges(prev.energyGained, st.energyGained)) {
        if (!mine(g.operator)) continue;
        const lost = (st.energyOverflow[g.operator] ?? 0) - (prev.energyOverflow[g.operator] ?? 0);
        out.push({ t, text: `ENERGY +${g.energy.toFixed(1)} ${label(data, g.operator)} from ${energySourceWords(g.source)}: its bar ${bar(st, g.operator)}${lost > 1e-6 ? ` (${lost.toFixed(1)} lost to a full bar)` : ""}` });
      }
      for (const g of energyChanges(prev.energyBlocked ?? {}, st.energyBlocked ?? {})) {
        if (mine(g.operator)) out.push({ t, text: `ENERGY blocked +${g.energy.toFixed(1)} ${label(data, g.operator)} from ${energySourceWords(g.source)}: not given, ${blockWhy(data, prev, st, g.operator, prevFrame, fr)}` });
      }
      // Each made ultimate at this frame spends min(bar, cost) (casting.ts: replayCast spends without the check, so a
      // short bar spends what it has, even nothing); what else left the bar was a kit action emptying it (actions.ts).
      const ults = (replay.ultimates ?? []).filter((u) => Math.max(0, u.frame) === fr);
      for (const op of [...new Set([...ults.map((u) => u.operator), ...Object.keys(st.energySpent)])].sort()) {
        if (!mine(op)) continue;
        const mineUlts = ults.filter((u) => u.operator === op);
        for (const u of mineUlts) {
          const short = energyLack(u) > ENERGY_LACK_MARGIN ? ` (short by ${energyLack(u).toFixed(1)} of its ${u.cost.toFixed(0)}: the replay spends without the check${u.first ? ", its first ultimate: the start bar isn't in the log" : ""})` : "";
          out.push({ t, text: `ENERGY −${Math.min(u.energy, u.cost).toFixed(1)} ${label(data, op)} ${shortSkill(u.skillId)}${short}: its bar ${bar(st, op)} after` });
        }
        const rest = (st.energySpent[op] ?? 0) - (prev.energySpent[op] ?? 0) - mineUlts.reduce((a, u) => a + Math.min(u.energy, u.cost), 0);
        if (rest > 0.05) out.push({ t, text: `ENERGY −${rest.toFixed(1)} ${label(data, op)}: a kit action emptied its bar (${bar(st, op)} after)` });
      }
    }
    prev = st;
    prevFrame = fr;
  }
  return out;
}
