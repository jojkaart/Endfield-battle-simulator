// The diagnosis's line on how a team's ultimates come ready beside each other (docs/design/gear.md "Ultimates ready
// together").
import type { PolicyDiagnosis } from "@efsim/engine";

/** "Ultimates come ready: Rossi's (the most damage) every 31 s, Si's every 42 s, 9 s from Rossi's nearest, …". */
export function ultimatesReadyLine(d: PolicyDiagnosis, name: (operator: string) => string): string {
  const of = (o: PolicyDiagnosis["operators"][number]): string[] => {
    const u = o.ultimate;
    if (!u || (u.readyEvery === null && u.fromMain === null)) return [];
    const every = u.readyEvery === null ? "at most once" : `every ${u.readyEvery.toFixed(0)} s`;
    if (o.operator === d.main) return [`${name(o.operator)}'s (the most damage) ${every}`];
    return [`${name(o.operator)}'s ${every}${u.fromMain === null ? "" : `, ${u.fromMain.toFixed(0)} s from ${name(d.main)}'s nearest`}`];
  };
  const parts = [...d.operators].sort((a, b) => Number(b.operator === d.main) - Number(a.operator === d.main)).flatMap(of);
  return parts.length === 0 ? "No ultimate comes ready in the fight." : `Ultimates come ready: ${parts.join("; ")}.`;
}
