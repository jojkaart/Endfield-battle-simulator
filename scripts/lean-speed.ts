// What the lean core costs (`node scripts/lean.ts speed`, whose header has the options): CPU of compiling a team, of a rule
// run and of the same fight by its presses alone, at several commits or in copies of them. A cost of each frame shows in a
// run's time, whatever the fights' landings; a commit whose rules give fewer landings looks dearer in a landing's. All
// cores load in one process and play the same seeds in turn, so that a busy machine slows them alike.
import type { PlayerProfile } from "@efsim/engine";
import { energyAtStart } from "@efsim/lean";
import type * as Lean from "@efsim/lean";
import { pairedRatio, type PairedRatio } from "./bench-noise.ts";
import type { Fight } from "./lean-fights.ts";

const SEEDS = Array.from({ length: 8 }, (_, i) => 1001 + i);
/** Rounds that don't count, while the code is still being compiled itself. */
const WARM_UP = 5;

/** The package as a commit has it. */
export interface Side {
  readonly name: string;
  readonly lean: typeof Lean;
}

/** What a side does in one round. */
interface Played {
  readonly ms: number;
  readonly landings: number;
  readonly presses: number;
}

type Way = () => Played;
/** Its frame and its skill's id; null: the player took his own operator back. */
type Press = readonly [frame: number, skill: string | null];

const WAYS = ["compiling the team", "a rule run", "its presses alone"] as const;

export const landingsOf = ({ hits, statuses }: Lean.Statistics) => [...hits, ...statuses].reduce((sum, x) => sum + x.landings, 0);

const middle = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b)[numbers.length >> 1] as number;

function cpuMs(run: () => void): number {
  const before = process.cpuUsage();
  run();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
}

function playing(play: () => readonly Lean.Report[]): Way {
  return () => {
    let reports: readonly Lean.Report[] = [];
    const ms = cpuMs(() => (reports = play()));
    const sum = (of: (report: Lean.Report) => number) => reports.reduce((all, report) => all + of(report), 0);
    return { ms, landings: sum(({ statistics }) => landingsOf(statistics)), presses: sum(({ run }) => run?.presses.length ?? 0) };
  };
}


/** A side's ways, in the order of `WAYS`; the presses are the same for every side, whatever its own player would do. */
function waysOf({ data, scenario, list }: Fight, { LeanCore, compileFight, compileRules }: typeof Lean, player: PlayerProfile | null, presses: readonly (readonly Press[])[]): Way[] {
  const { model, names } = compileFight(data, scenario);
  const [core, rules, energy] = [new LeanCore(model), compileRules(names, list, player), energyAtStart(names, scenario)];
  const numbered = presses.map((ofSeed) => ofSeed.map(([frame, id]) => [frame, id === null ? null : names.skills.findIndex((x) => x.id === id)] as const));
  return [
    () => ({ ms: cpuMs(() => SEEDS.forEach(() => compileFight(data, scenario))), landings: 0, presses: 0 }),
    playing(() => core.play(SEEDS, { rules }, { energy })),
    playing(() => SEEDS.map((seed, i) => core.playOne(seed, { presses: numbered[i] as Lean.Presses }, { energy }))),
  ];
}

/** What the last side's player presses. */
function pressesIn({ data, scenario, list }: Fight, { LeanCore, compileFight, compileRules }: typeof Lean, player: PlayerProfile | null): Press[][] {
  const { model, names } = compileFight(data, scenario);
  const reports = new LeanCore(model).play(SEEDS, { rules: compileRules(names, list, player) }, { energy: energyAtStart(names, scenario) });
  return reports.map(({ run }) => (run as Lean.Run).presses.map(([frame, skill]) => [frame, skill === null ? null : (names.skills[skill]?.id as string)] as const));
}

/** Each side against all before it, the last of them this tree. */
export function speedAgainst(fight: Fight, sides: readonly Side[], player: PlayerProfile | null, pairs: number, say: (line: string) => void): void {
  const presses = pressesIn(fight, (sides.at(-1) as Side).lean, player);
  const ways = sides.map(({ lean }) => waysOf(fight, lean, player, presses));
  const undecided: PairedRatio[] = [];
  for (const [way, what] of WAYS.entries()) {
    const rounds = Array.from({ length: WARM_UP + pairs }, () => ways.map((plays) => (plays[way] as Way)())).slice(WARM_UP);
    say(`${what} (CPU, median of ${pairs} times ${SEEDS.length}, in turn):`);
    for (const [i, { name }] of sides.entries()) {
      const ms = (side: number) => rounds.map((round) => (round[side] as Played).ms / SEEDS.length);
      const { landings, presses: pressed } = rounds[0]?.[i] as Played;
      const ofLandings = landings > 0 ? `, ${((middle(ms(i)) * 1000 * SEEDS.length) / landings).toFixed(2)} µs a landing (${(landings / SEEDS.length).toFixed(0)} landings${pressed > 0 ? `, ${(pressed / SEEDS.length).toFixed(0)} presses` : ""} a fight)` : "";
      say(`  ${middle(ms(i)).toFixed(2).padStart(6)} ms${ofLandings}  ${name}`);
      for (const [j, before] of sides.slice(0, i).entries()) {
        const ratio = pairedRatio(ms(j), ms(i));
        const others = (rounds[0]?.[j] as Played).landings;
        const ofALanding = others === landings ? "" : `, ${ratioWords(ratio, others / landings)} a landing`;
        say(`         ${ratioWords(ratio)}${ratio.decided ? "" : " undecided"}${ofALanding} against ${before.name}`);
        if (!ratio.decided) undecided.push(ratio);
      }
    }
  }
  if (undecided.length > 0) say(adviceOn(undecided));
}

/** The ratio with its 95% interval; `by`: of a landing, where the sides' fights had another number of them. */
function ratioWords({ mean, interval }: PairedRatio, by = 1): string {
  return `×${(mean * by).toFixed(3)}${interval ? ` (${interval.map((x) => (x * by).toFixed(3)).join(" to ")})` : ""}`;
}

function adviceOn(undecided: readonly PairedRatio[]): string {
  const need = Math.min(...undecided.map(({ pairsNeeded = Infinity }) => pairsNeeded));
  const more = Number.isFinite(need) ? `about ${need} pairs for the first of them (--pairs ${need})` : "more pairs (--pairs)";
  return `undecided: a change inside the noise. It takes ${more}, a quieter machine (node scripts/with-lock.ts --kind single …) or an exact count of instructions (node scripts/probes/speed/lean-instructions.ts)`;
}
