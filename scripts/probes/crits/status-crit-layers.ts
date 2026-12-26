// Round 142: does the crit of a status's own damage (a Lift, a Knock Down, a Crush, a Breach, a Shatter, a burst, a
// reaction) give a layer of an "any crit" effect, Lupine Scarlet's Wolven Blood? Per moment of a wearer's hits (those
// within 40 ms) that holds a status's damage and whose crits the log all gives: how many of them crit against how many
// layers the log lists from that moment on. Moments where the layers were already at their most say nothing and are
// left out. MI Security's ATK, the other such effect, is listed without its layers. The log alone, nothing replayed.
//
//   node scripts/probes/crits/status-crit-layers.ts [--list]     (--list: every moment, not the sums alone)
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseReactionEvent } from "@efsim/engine";
import { devFixtures, type LogFixture } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** The hits of one moment lie no further apart, in ms. */
const TOGETHER = 40;
/** A layer shows on the wearer's hits up to so long after, in ms. */
const SHOWN = 4000;
const LAYER = "buff_wpn_sword_0022_layer";
const MOST = 16;

type Hit = LogFixture["hits"][number];

/** When the layers a hit's listing has began, one a layer. */
function starts(hit: Hit): number[] {
  const all = [...hit.effects, ...hit.boundaryEffects].filter((x) => x.buff === LAYER && x.source === hit.operator);
  // A layer of two elements is listed once for each.
  return all.filter((x) => x.element === all[0]?.element).flatMap((x) => (x.since === undefined || x.since === null ? [] : [x.since]));
}

/** An operator's hits, split where the next lies further from the first of its moment. */
function momentsOf(hits: readonly Hit[]): Hit[][] {
  const moments: Hit[][] = [];
  for (const hit of hits) {
    const last = moments.at(-1);
    if (last && hit.t <= (last[0] as Hit).t + TOGETHER) last.push(hit);
    else moments.push([hit]);
  }
  return moments;
}

const isStatus = (hit: Hit) => parseReactionEvent(hit.event) !== null;

function main(args: readonly string[]): void {
  const sums = new Map<string, { crits: number; moments: number; asMany: number; layers: number }>();
  for (const { short, fx } of devFixtures({})) {
    for (const operator of new Set(fx.hits.filter((x) => starts(x).length > 0).map((x) => x.operator))) {
      const own = fx.hits.filter((x) => x.operator === operator);
      for (const moment of momentsOf(own)) {
        const statuses = moment.filter(isStatus);
        if (statuses.length === 0 || moment.some((x) => x.crit === null || x.crit === undefined)) continue;
        const from = (moment[0] as Hit).t;
        const listed = own.filter((x) => x.t >= from && x.t <= from + SHOWN).map(starts);
        const most = (counts: (since: number) => boolean) => Math.max(0, ...listed.map((all) => all.filter(counts).length));
        const before = most((since) => since < from - 1);
        if (before >= MOST) continue;
        const made = most((since) => since >= from - 1 && since <= from + TOGETHER + 1);
        const crits = moment.filter((x) => x.crit === true).length;
        const ofStatuses = statuses.filter((x) => x.crit === true);
        if (args.includes("--list")) process.stdout.write(`${short} ${(from / 1000).toFixed(2)} ${operator}: ${moment.map((x) => `${x.event}${x.crit ? " CRIT" : ""}`).join(", ")}: ${before} + ${made} layers\n`);
        const key = `${[...new Set((ofStatuses.length ? ofStatuses : statuses).map((x) => x.event))].join(" + ")}, ${ofStatuses.length ? "which crit" : "no crit of it"}`;
        const sum = sums.get(key) ?? { crits: 0, moments: 0, asMany: 0, layers: 0 };
        sums.set(key, { moments: sum.moments + 1, crits: sum.crits + crits, layers: sum.layers + made, asMany: sum.asMany + (made === Math.min(crits, MOST - before) ? 1 : 0) });
      }
    }
  }
  for (const [key, { moments, crits, layers, asMany }] of [...sums].sort()) process.stdout.write(`${key}: ${moments} moments, ${crits} crits in all, ${layers} layers; as many layers as crits in ${asMany}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
