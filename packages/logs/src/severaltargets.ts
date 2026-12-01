// Several targets under one enemy id, screened from a log's hits alone (round 28, the 1.7 builds report point 4: aff7,
// Hard 1, is two Heavy Rams under one id: two kills, at 1.145 and 2.081 Max HP of damage, two bursts at one ms, and
// the stage text "the remaining enemies …"; the import marked nothing and the first checks read Kay's 0 plain as a kit
// or stage question). The checks of scripts/probes/targets/two-targets.ts (2026-11-27), as a module the import runs:
//   - status twins: one operator's status event (an Arts Burst, a reaction, a Combustion tick) logged twice within a
//     frame: one enemy can't burst twice at once (one twin alone may be one target's double infliction);
//   - kills before the fight's last hit: a hit capped at the HP left (`uncapped` above its value), with the damage so
//     far as a multiple of the enemy's Max HP at its level;
//   - the log's total as a multiple of Max HP (a whole number over 1: several targets, lives or a stage's scaling).
// "several targets?" when a kill falls short of the fight's end with twins or a total over Max HP beside it (every
// development log marked severalTargets, 6339, 7b54, 9c6e, aff7, f574, and no other); twins and a total over Max HP
// without a kill are also a stage's scaling and double inflictions (c703, Tower 24: 18 twins, 9.5 × Max HP, one
// target), said but not flagged. It reads the fixture only (no replay, no verdict), so it runs before the hold-out draw.

import { Attr, parseReactionEvent, type GameData } from "@efsim/engine";
import { fixtureData } from "./fixturedata.ts";
import type { LogFixture } from "./zmdlogs.ts";

/** A status event as the log names it (a status's event may carry its operator's suffix: …_natural_triggered_typhoea). */
const isStatus = (event: string) => parseReactionEvent(event) !== null || parseReactionEvent(event.replace(/_[a-z]+$/, "")) !== null;
/** Two logged status events of one operator this close (ms) are one moment: a frame and a flush. */
export const STATUS_TWIN_MS = 34;

export interface SeveralTargetsScreen {
  /** Status twins: the time (ms), the event and the two values. */
  readonly twins: readonly { readonly t: number; readonly event: string; readonly values: readonly [number, number] }[];
  /** Kills before the last hit: the time (ms) and the damage logged up to it as a multiple of Max HP (null: no Max HP). */
  readonly kills: readonly { readonly t: number; readonly multiple: number | null }[];
  /** The log's total and its multiple of the enemy's Max HP at its level (null: the data has no Max HP for it). */
  readonly total: number;
  readonly multiple: number | null;
  /** Whether the shape is several targets': a kill short of the end beside twins or a total over Max HP. */
  readonly suspect: boolean;
  /** Twins and a total over Max HP without a kill: a stage's scaling and double inflictions too (c703). */
  readonly weak: boolean;
}

export function severalTargetsScreen(data: GameData, fx: LogFixture): SeveralTargetsScreen {
  data = fixtureData(data, fx);
  const st = fx.hits.filter((h) => isStatus(h.event)).sort((a, b) => a.t - b.t);
  const twins: { t: number; event: string; values: [number, number] }[] = [];
  for (let i = 0; i + 1 < st.length; i++) {
    const [a, b] = [st[i], st[i + 1]];
    if (a && b && a.operator === b.operator && a.event === b.event && b.t - a.t <= STATUS_TWIN_MS) twins.push({ t: a.t, event: a.event, values: [a.value, b.value] });
  }
  const max = data.enemies[fx.enemy.id]?.levels[fx.enemy.level - 1]?.[Attr.MaxHp];
  const sorted = [...fx.hits].sort((a, b) => a.t - b.t);
  const last = sorted.length ? (sorted[sorted.length - 1]?.t as number) : 0;
  const kills: { t: number; multiple: number | null }[] = [];
  let sum = 0;
  for (const h of sorted) {
    sum += h.value;
    if (h.uncapped !== undefined && h.uncapped > h.value && h.t < last) kills.push({ t: h.t, multiple: max ? sum / max : null });
  }
  const total = sum;
  const multiple = max ? total / max : null;
  const over = multiple !== null && multiple > 1.05;
  const suspect = kills.length >= 1 && (twins.length >= 1 || over);
  return { twins, kills, total, multiple, suspect, weak: !suspect && twins.length >= 2 && over };
}

/** The import's lines for the screen (always one line; the evidence when the shape is several targets'). */
export function severalTargetsLines(fx: LogFixture, s: SeveralTargetsScreen): string[] {
  const s2 = (ms: number) => (ms / 1000).toFixed(2);
  const facts = [
    `status twins ${s.twins.length}${s.twins.length ? ` (${s.twins.slice(0, 4).map((x) => `${s2(x.t)} s ${x.event.replace("buff_common_", "")} ${x.values[0]} / ${x.values[1]}`).join("; ")}${s.twins.length > 4 ? "; …" : ""})` : ""}`,
    `kills before the last hit ${s.kills.length}${s.kills.length ? ` (${s.kills.map((k) => `${s2(k.t)} s at ${k.multiple === null ? "?" : k.multiple.toFixed(3)} × Max HP`).join(", ")})` : ""}`,
    `the total ${s.multiple === null ? `${Math.round(s.total)} (no Max HP in the data)` : `${s.multiple.toFixed(3)} × Max HP`}`,
  ];
  if (fx.severalTargets) return [`several targets: the fixture is marked severalTargets (${facts.join("; ")})`];
  if (s.weak) return [`several targets: no kill short of the end (${facts.join("; ")}): twins and a total over Max HP alone are also a stage's scaling and double inflictions (c703, Tower 24); the stage text decides (efsim gamedata enemy ${fx.enemy.id})`];
  if (!s.suspect) return [`several targets: no sign (${facts.join("; ")})`];
  return [
    `several targets? ${facts.join("; ")}: two status events of one operator at one ms and kills short of the fight's end are several enemies under one id (aff7, 9c6e, 6339). Read the stage text (efsim gamedata enemy ${fx.enemy.id}), then mark the fixture \`"severalTargets": true\` (rewriteFixture) before any check is read: its own accuracy row`,
  ];
}
