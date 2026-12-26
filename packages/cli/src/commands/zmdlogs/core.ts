// `efsim zmdlogs core`: logged fights played on the lean core beside the old log check (packages/cli/src/corecheck.ts).

import { FPS } from "@efsim/engine";
import { biasPct, devFixtures, fightCategory, type OperatorBias } from "@efsim/logs";
import { coreCheck, type CoreCheck } from "../../corecheck.ts";
import type { Parting } from "../../corestates.ts";
import { table } from "../../format.ts";
import { subcommand } from "./subcommand.ts";

/** A fight's record, as `--json` prints it. */
interface Fight extends CoreCheck {
  readonly id: string;
  /** Its stage has rules of its own, or its enemy (packages/logs fightcategory.ts). */
  readonly stage: boolean;
}

interface NotPlayed {
  readonly id: string;
  readonly why: string;
}

export default subcommand({
  name: "core",
  replaying: true,
  usage: `  efsim zmdlogs core <fixture…|--all>     A logged fight on the lean core beside the old check: what was seen of
                                          it (its casts as placed, its hits' frames and crits, the holds, the
                                          Staggers) is said to the core, which plays the rest by its own rules. A
                                          line per fight, old check / core: the hits within ±1 of the log, the
                                          damage against the log's, the first thing the two states part on for 10
                                          frames; one that can't be played, why. One fixture: also by operator, the
                                          first hit only the old check comes to, the first difference of each
                                          kind, and what of the log the core isn't told. Several: the totals, by operator, and how many fights each
                                          difference comes first in
                [--json]                  A record per fight
`,
  // --all and --json as zmdlogs' shared ones.
  options: { all: { type: "boolean", default: false }, json: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, progress }) => {
    if ((args.length > 0) === values.all) throw new Error("zmdlogs core takes fixtures (ids such as 0c14) or --all (every verified and pending development log)");
    if (Object.keys(assume).length > 0) throw new Error("zmdlogs core compares the default readings: the core plays few others");
    const logs = devFixtures(values.all ? {} : { ids: args });
    const fights: (Fight | NotPlayed)[] = [];
    for (const [i, { short: id, fx }] of logs.entries()) {
      progress(`core: ${id} (${i + 1} of ${logs.length})`);
      const checked = playable(() => coreCheck(data(), fx, { parts: logs.length === 1 ? "each kind" : "first" }));
      fights.push(typeof checked === "string" ? { id, why: checked } : { id, stage: fightCategory(data(), fx).category === "stage", ...checked });
    }
    if (values.json) return fights.map((fight) => JSON.stringify(fight)).join("\n");
    const lines = ["old check / core", ...fights.map(lineOf)];
    const played = fights.filter((fight): fight is Fight => !("why" in fight));
    if (played.length > 1) return [...lines, "", ...totalsOf(played)].join("\n");
    return [...lines, ...played.flatMap(detailsOf)].join("\n");
  },
});

/** What the core can't play is said in a line; any other error is one. */
function playable(check: () => CoreCheck): CoreCheck | string {
  try {
    return check();
  } catch (error) {
    if (error instanceof Error && /^the lean core can't /.test(error.message)) return error.message.replace(/\s*\n\s*/g, " ");
    throw error;
  }
}

const sum = (counts: Readonly<Record<string, number>>) => Object.values(counts).reduce((a, b) => a + b, 0);
const share = (part: number, of: number) => ((100 * part) / of).toFixed(1);
const signed = (value: number) => `${value < 0 ? "" : "+"}${value.toFixed(1)}`;
const at = (frame: number) => `${(frame / FPS).toFixed(2)} s (frame ${frame})`;
const wordsOf = ({ what, frame, old, core }: Parting) => `${what} ${old} / ${core} at ${at(frame)}`;

function lineOf(fight: Fight | NotPlayed): string {
  if ("why" in fight) return `${fight.id}  ${fight.why}`;
  const { id, old, core, parts } = fight;
  const hits = sum(fight.hits);
  const first = [...parts].sort((a, b) => a.frame - b.frame)[0];
  return `${id}  ${String(hits).padStart(4)} hits  plain ${share(sum(old.plain), hits)} / ${share(sum(core.plain), hits)}%  damage ${signed(old.damageError)} / ${signed(core.damageError)}%  ${first ? wordsOf(first) : "the states never part"}`;
}

function detailsOf(fight: Fight): string[] {
  const [first] = fight.lost;
  const hit = first && `the first hit only the old check comes to: ${first.event} at ${(first.t / 1000).toFixed(3)} s, logged ${first.logged}, ${first.old} / ${first.core === null ? "no landing" : Math.round(first.core)}`;
  return ["", notSaidOf([fight]), "", byOperator([fight]), "", hit ?? "every hit the old check comes to the core does too", ...fight.parts.map((part) => `${part.kind}: ${wordsOf(part)}`), "", ...whyLost([fight])];
}

/** What the core isn't told of the logs, though the old replay is. */
function notSaidOf(fights: readonly Fight[]): string {
  const counts = new Map<string, number>();
  for (const { notSaid } of fights) for (const [what, n] of Object.entries(notSaid)) counts.set(what, (counts.get(what) ?? 0) + n);
  const words = [...counts].map(([what, n]) => `${n} ${what}`);
  return `of the log the old replay is told and the core isn't: ${words.length > 0 ? words.join(", ") : "nothing"}`;
}

/** What raises the hits only the old check comes to on one side alone: the more hits, the more a cause there costs. */
function whyLost(fights: readonly Fight[]): string[] {
  const hits = new Map<string, number>();
  const ids = new Map<string, Set<string>>();
  for (const { id, lost } of fights) {
    for (const { core, apart } of lost) {
      for (const why of core === null ? ["no landing"] : apart.length > 0 ? apart : ["raised alike"]) {
        hits.set(why, (hits.get(why) ?? 0) + 1);
        ids.set(why, (ids.get(why) ?? new Set()).add(id));
      }
    }
  }
  const rows = [...hits].sort((a, b) => b[1] - a[1]).map(([why, n]) => `${String(n).padStart(5)}  ${why}  ${[...(ids.get(why) as Set<string>)].join(" ")}`);
  return ["the hits only the old check comes to, by what raises them on one side alone (+: more in the core):", ...rows];
}

function byOperator(fights: readonly Pick<Fight, "hits" | "old" | "core">[]): string {
  const rows = [...new Set(fights.flatMap(({ hits }) => Object.keys(hits)))].sort().map((operator) => {
    const total = (counts: (fight: (typeof fights)[number]) => Readonly<Record<string, number>>) => fights.reduce((n, fight) => n + (counts(fight)[operator] ?? 0), 0);
    const hits = total((x) => x.hits);
    const bias = (side: "old" | "core") => mean(fights.flatMap((x) => biasOf(x[side].bias[operator])));
    return [operator, String(fights.filter((x) => operator in x.hits).length), String(hits), share(total((x) => x.old.plain), hits), share(total((x) => x.core.plain), hits), signed(bias("old")), signed(bias("core"))];
  });
  return table(["operator", "fights", "hits", "plain", "core", "bias", "core"], rows, ["l", "r", "r", "r", "r", "r", "r"]);
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
const biasOf = (bias: OperatorBias | undefined) => (bias ? [biasPct(bias.all)].filter((x) => x !== null) : []);

function totalsOf(fights: readonly Fight[]): string[] {
  const line = (which: string, some: readonly Fight[]) => {
    const hits = some.reduce((n, x) => n + sum(x.hits), 0);
    const plain = (side: "old" | "core") => share(some.reduce((n, x) => n + sum(x[side].plain), 0), hits);
    const error = (side: "old" | "core") => mean(some.map((x) => Math.abs(x[side].damageError))).toFixed(1);
    return `${which}: ${some.length} fights, ${hits} hits, plain ${plain("old")} / ${plain("core")}%, damage off by ${error("old")} / ${error("core")}% a fight`;
  };
  const firsts = new Map<string, string[]>();
  for (const { id, parts } of fights) for (const { what } of parts) firsts.set(what, [...(firsts.get(what) ?? []), id]);
  const without = fights.filter((x) => !x.stage);
  return [
    line("all", fights),
    ...(without.length > 0 && without.length < fights.length ? [line("without a stage's own rules", without)] : []),
    "",
    notSaidOf(fights),
    "",
    byOperator(fights),
    "",
    ...whyLost(fights),
    "",
    "what the states part on first, by the fights it is that in:",
    ...[...firsts].sort((a, b) => b[1].length - a[1].length).map(([what, ids]) => `${String(ids.length).padStart(3)}  ${what}  ${ids.join(" ")}`),
  ];
}
