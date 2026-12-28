// The order two operators' hits of one frame land in (round 138, docs/design/lean-core-stage5.md section 5): how often the
// log's is the lean core's own, and how much of a rule list's damage hangs on it.
// Run: node scripts/probes/order/core-order.ts [<fixture id>…]   the logs (all of them: under the lock)
//      node scripts/probes/order/core-order.ts --lists [seeds]   every example list, the operators' order turned round
// The logs: of each pair of hits of two operators on a frame, which came first by their ms, or on one ms by what they left
// of the Stagger bar; then which the core lands first when it isn't told. A pair neither tells apart isn't counted.
import { resolve } from "node:path";
import { loadGameData } from "@efsim/data";
import { type KitHit } from "@efsim/engine";
import { LeanCore, compileFight, compileRules, energyAtStart, type Seen, type Watched } from "@efsim/lean";
import { composeCheck, devFixtures } from "@efsim/logs";
import { playWatched, watchLog } from "../../../packages/cli/src/watchedlog.ts";
import { exampleTeams } from "../../../packages/cli/src/exampleteams.ts";
import { readFight } from "../../lean-fights.ts";
import { printHelp } from "../../usage.ts";

const LISTS_FROM = 1001;

type Told = "by the ms" | "by the bar";

interface Side {
  readonly operator: string;
  readonly hit: KitHit | undefined;
  readonly kind: string;
}

interface Pair {
  readonly told: Told;
  /** In the log's order. */
  readonly sides: readonly [Side, Side];
  readonly isOwn: boolean;
}

/** What tells two hits apart, and might say which comes first. */
const RULES: Readonly<Record<string, (side: Side) => boolean>> = {
  "uses up an infliction": ({ hit }) => (hit?.applies ?? []).some((x) => x.kind === "consumeInfliction"),
  "applies an infliction": ({ hit }) => (hit?.applies ?? []).some((x) => x.kind === "infliction"),
  "applies anything": ({ hit }) => (hit?.applies ?? []).length > 0,
  "flies": ({ hit }) => hit?.events.some((x) => x.includes("projhit")) ?? false,
  "is a combo's": ({ kind }) => kind === "combo",
  "is an ultimate's": ({ kind }) => kind === "ultimate",
  "is a battle skill's": ({ kind }) => kind === "battle",
  "is a basic attack's": ({ kind }) => kind === "basic",
};

/** The fight without the places the log gives its hits. */
function untold(seen: readonly Watched[]): Watched[] {
  return seen.map(([frame, what]): Watched => {
    if (typeof what !== "object" || !("cast" in what)) return [frame, what];
    const hits = what.cast.hits.map((x) => ({ ...x, seen: { ...x.seen, place: null } }));
    return [frame, { cast: { ...what.cast, hits } } satisfies Seen];
  });
}

export function pairsOf(id: string): Pair[] {
  const data = loadGameData();
  const [fixture] = devFixtures({ ids: [id] });
  if (!fixture) throw new Error(`no fixture ${id}`);
  const composed = composeCheck(data, fixture.fx);
  const log = watchLog(data, fixture.fx, composed);
  const { ctx, names } = log.compiled;
  const own = playWatched({ ...log, seen: untold(log.seen) }).statistics.record?.landings ?? [];
  const placeOf = (operator: string, skillId: string, frame: number) =>
    own.findIndex((x) => x.frame - log.lead === frame && "hit" in x.source && names.hits[x.source.hit]?.operator === operator && names.hits[x.source.hit]?.skillId === skillId);
  const byFrame = new Map<number, (Side & { readonly ms: number; readonly order: number | undefined; readonly place: number })[]>();
  for (const { cast, skillId } of composed.check().replay.made) {
    const skill = ctx.kits.get(cast.operator)?.skills.find((x) => x.skillId === skillId);
    for (const { hitId, frame, ms, order } of cast.landings) {
      const place = placeOf(cast.operator, skillId, frame);
      if (place >= 0) byFrame.set(frame, [...(byFrame.get(frame) ?? []), { operator: cast.operator, hit: skill?.hits.find((x) => x.id === hitId), kind: skill?.kind ?? "?", ms, order, place }]);
    }
  }
  return [...byFrame.values()].flatMap((all) =>
    all.flatMap((a, i) =>
      all.slice(i + 1).flatMap((b): Pair[] => {
        if (a.operator === b.operator) return [];
        const [first, second] = a.ms < b.ms || (a.ms === b.ms && (a.order ?? 0) < (b.order ?? 0)) ? [a, b] : [b, a];
        const told: Told | null = a.ms !== b.ms ? "by the ms" : a.order !== undefined && b.order !== undefined && a.order !== b.order ? "by the bar" : null;
        return told ? [{ told, sides: [first, second], isOwn: first.place < second.place }] : [];
      }),
    ),
  );
}

function printPairs(pairs: readonly Pair[]): void {
  const of = (some: readonly Pair[], is: (x: Pair) => boolean) => `${some.filter(is).length} of ${some.length}`;
  for (const told of ["by the ms", "by the bar"] as const) {
    const some = pairs.filter((x) => x.told === told);
    process.stdout.write(`${told}: the core's own order in ${of(some, (x) => x.isOwn)}\n`);
    for (const [name, rule] of Object.entries(RULES)) {
      const apart = some.filter(({ sides: [a, b] }) => rule(a) !== rule(b));
      process.stdout.write(`  one ${name}, the other not: it comes first in ${of(apart, ({ sides: [a] }) => rule(a))}; the core's own order in ${of(apart, (x) => x.isOwn)}\n`);
    }
  }
}

/** A list's damage with the operators' hits of a frame in their order, and in the other. */
function printLists(seeds: number): void {
  for (const team of exampleTeams().flatMap((name) => [name, `${name}-zero`])) {
    const { data, scenario, list } = readFight(`examples/${team}`);
    const { model, names } = compileFight(data, scenario);
    const { operators } = model as { readonly operators: readonly { readonly orderInFrame: number }[] };
    const turned = { ...model, operators: operators.map((x) => ({ ...x, orderInFrame: operators.length - 1 - x.orderInFrame })) };
    const rules = compileRules(names, list, null);
    const totals = [model, turned].map((one) => {
      const core = new LeanCore(one as typeof model);
      return Array.from({ length: seeds }, (_, i) => core.playOne(LISTS_FROM + i, { rules }, { energy: energyAtStart(names, scenario) }).statistics.damage);
    }) as [number[], number[]];
    const changes = totals[0].map((own, i) => 100 * ((totals[1][i] as number) / own - 1));
    const mean = changes.reduce((a, b) => a + b, 0) / seeds;
    const error = Math.sqrt(changes.reduce((a, b) => a + (b - mean) ** 2, 0) / (seeds - 1) / seeds);
    process.stdout.write(`${team}: ${mean >= 0 ? "+" : ""}${mean.toFixed(2)} ± ${error.toFixed(2)}% the other way round, ${changes.filter((x) => x !== 0).length} of ${seeds} fights differ\n`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "--lists") return printLists(Number(args[1] ?? 32));
  const ids = args.length > 0 ? args : devFixtures().map((x) => x.short);
  const pairs = ids.flatMap((id) => {
    try {
      return pairsOf(id);
    } catch (error) {
      process.stderr.write(`${id}: ${(error as Error).message.split("\n")[0]}\n`);
      return [];
    }
  });
  printPairs(pairs);
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
