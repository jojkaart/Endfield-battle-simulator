// An operator's combos the unaided simulation held or dropped by a shut window whose check opener was an event
// (UnaidedPress.openerClass `check-event`; round 74, agent D): the simulation's first opening of the operator's window
// from half a second before the check's opening to 10 s after it (unaidedRun's `watch` windows), classed: "late" (the
// same opener event, later), "other" (another event opened it first), "none" (no opening within 10 s). Run: node
// scripts/with-lock.ts --name late-openers node scripts/probes/unaided/late-openers.ts <operator name> <fixture…> (a
// replay and an unaided run per fixture). 2026-12-20 at 63499072, the Si and Rossi fights: Si 36 (15 late, median
// 1.43 s; 21 none, the check's openers Laevatain's 11, Last Rite's 5, Arcane's 3), Rossi 14 (3 late, 5 other, 6 none):
// the windows follow the team's inflictions and consumptions, not a trigger of Si's or Rossi's own.
import { loadGameData, operatorId } from "@efsim/data";
import { secondsOf } from "@efsim/engine";
import { devFixtures, logBuffReplay, unaidedRun, fixtureData } from "@efsim/logs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "../../usage.ts";

export function main(): void {
  const base = loadGameData();
  const [name, ...ids] = process.argv.slice(2);
  if (name === undefined) throw new Error("usage: late-openers.ts <operator name> <fixture…>");
  const op = operatorId(base, name);
  const classes = new Map<string, number[]>();
  for (const f of devFixtures({ ids })) {
    if (f.fx.severalTargets) continue;
    const data = fixtureData(base, f.fx);
    const replay = logBuffReplay(data, f.fx);
    const run = unaidedRun(data, f.short, f.fx, { replay, watch: op });
    const w = run.windows;
    if (!w) continue;
    for (const c of w.combos) {
      if (c.press.gate !== "window" || c.press.openerClass !== "check-event" || !c.check) continue;
      const opener = c.press.opener ?? "";
      const at = c.check.opened;
      const after = w.openings.filter((o) => o.frame >= at - 15 && o.frame <= at + 300 && o.key.startsWith(op) && o.kind !== "refreshed").sort((a, b) => a.frame - b.frame);
      const same = after.find((o) => (o.event ?? "") === opener || (o.event ?? "").split(" by ")[0] === opener.split(" by ")[0]);
      const first = after[0];
      let cls: string;
      let late = NaN;
      if (same && (!first || same.frame <= first.frame + 1)) {
        cls = "late: the same opener event, later";
        late = secondsOf(same.frame - at);
      } else if (first) {
        cls = "other: another event opened it first";
        late = secondsOf(first.frame - at);
      } else cls = "none within 10 s";
      classes.set(cls, [...(classes.get(cls) ?? []), late]);
      const sim = same ? `${secondsOf(same.frame).toFixed(2)} s by ${same.event}` : first ? `${secondsOf(first.frame).toFixed(2)} s by ${first.event} (other)` : "none";
      console.log(`${f.short} ${secondsOf(c.press.logged).toFixed(2)} s ${c.press.skillId.replace(/^chr_\d+_[a-z]+_/, "")} ${c.press.start === null ? "dropped" : "held"}: check opened ${secondsOf(at).toFixed(2)} s by ${opener}; sim ${sim}`);
    }
  }
  for (const [k, v] of classes) {
    const ls = v.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
    const lo = ls[0];
    const hi = ls.at(-1);
    const mid = ls[Math.floor(ls.length / 2)];
    console.log(`${k}: ${v.length}${lo !== undefined && hi !== undefined && mid !== undefined ? `, late by median ${mid.toFixed(2)} s (${lo.toFixed(2)}–${hi.toFixed(2)})` : ""}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
