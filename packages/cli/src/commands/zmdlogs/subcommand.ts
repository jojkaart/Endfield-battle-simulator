// A zmdlogs subcommand in a module of its own (round 25, the backlog's point 1 carried since round 22: every view of
// `efsim zmdlogs` meant three edits in commands/zmdlogs.ts, a usage block, an entry in the one options object and a
// branch of its one `run`). A subcommand module declares its usage lines, its options, whether it replays the kits
// (REPLAYING: --assume goes to its replay) and its run; zmdlogs/index.ts lists them, and commands/zmdlogs.ts places
// their usage, lists them as its Command.subcommands (cli.ts parses a view's arguments with zmdlogs' shared options
// and that view's own: since round 35, the backlog-after-round-34 point 1, two views may give one name two types;
// one declared unlike zmdlogs' shared option of that name throws when the CLI loads) and hands them the arguments.
// Since round 40 (the backlog-after-round-36 point 1) every view lives here: the older ones moved by
// scripts/zmdlogs-move.ts, their usage and output the same (tests/zmdlogs-cli.test.ts).

import type { ParseArgsOptionsConfig } from "node:util";
import type { GameData } from "@efsim/engine";
import type { LogSelection } from "@efsim/logs";
import type { ValuesOf } from "../../command.ts";

/** What a subcommand's run gets: its own options' values, and what zmdlogs.ts has read for every view already. */
export interface SubcommandContext<V> {
  /** The subcommand's options' values (typed from its declaration; zmdlogs' shared options are there too, untyped). */
  readonly values: V;
  /** The positionals after the subcommand's name (fixtures, ids). */
  readonly args: readonly string[];
  /** The game data with the run's readings' curve (withCurveReading), loaded on first use. */
  readonly data: () => GameData;
  /** --assume's readings (empty: the default replay); only a replaying subcommand gets any. */
  readonly assume: Readonly<Record<string, string>>;
  /** --operator's operators, by id (operatorNamed). */
  readonly operators: readonly string[];
  /** The fixtures named, --all and --fixtures-from (reports.ts selectedFiles reads it). */
  readonly selection: LogSelection;
  /** --workers, as given. */
  readonly workers: string | undefined;
  /** Whether the hit-record cache may be read and written (not --no-cache). */
  readonly cache: boolean;
  /** A line on stderr. */
  readonly progress: (line: string) => void;
  /** The whole usage text (efsim's; `which` reads zmdlogs' entries in it). */
  readonly usage: string;
}

export interface Subcommand {
  readonly name: string;
  /** Whether it replays the kits (takes --assume) or reads the log or the placement only (refuses it). */
  readonly replaying: boolean;
  /**
   * A view that doesn't replay but places the casts (logcasts.ts placeHits), whose placement reads some readings
   * (combo-operator-hold, the break holds): it takes --assume, its run traced (engine traceReadings), and a reading
   * the run didn't read is refused, naming those it read (round 40, the round-39-combo-hold report point 3). Its run
   * is synchronous: reads after an await aren't traced.
   */
  readonly placement?: boolean;
  /** Its lines of zmdlogs' usage text, each starting `  efsim zmdlogs <name>` or continuing one, ending in a newline. */
  readonly usage: string;
  readonly options: ParseArgsOptionsConfig;
  readonly run: (ctx: SubcommandContext<Record<string, unknown>>) => string | Promise<string>;
  /**
   * A replaying view that reads measure's kept records (packages/cli/src/measured.ts; round 44): how many logs its run
   * would still replay, by which zmdlogs.ts takes the test lock (viewlock.ts) instead of by --all or the fixtures named.
   */
  readonly replays?: (ctx: ReplaysContext<Record<string, unknown>>) => Promise<number>;
}

/** What a view's `replays` reads (its run's context, before the run). */
export type ReplaysContext<V> = Pick<SubcommandContext<V>, "values" | "args" | "assume" | "operators" | "selection">;

/** A subcommand, its `run` seeing its own options' values typed. */
export function subcommand<const O extends ParseArgsOptionsConfig>(c: {
  readonly name: string;
  readonly replaying: boolean;
  readonly placement?: boolean;
  readonly usage: string;
  readonly options: O;
  readonly run: (ctx: SubcommandContext<ValuesOf<O>>) => string | Promise<string>;
  readonly replays?: (ctx: ReplaysContext<ValuesOf<O>>) => Promise<number>;
}): Subcommand {
  return c as unknown as Subcommand;
}

/**
 * zmdlogs' shared options, checked against the subcommands': a subcommand's option of a shared name must be declared
 * the same (--operator, --from: zmdlogs.ts reads some for every view before its run), else this throws naming both,
 * when the CLI loads (tests/zmdlogs-cli.test.ts loads it). Two subcommands' options of one name may differ: each view
 * is parsed with its own (Command.subcommands, round 35).
 */
export function sharedOptions<const O extends ParseArgsOptionsConfig>(base: O, subs: readonly Subcommand[]): O {
  for (const s of subs) {
    for (const [name, def] of Object.entries(s.options)) {
      const was = base[name];
      if (was && JSON.stringify(was) !== JSON.stringify(def)) throw new Error(`zmdlogs ${s.name}: option --${name} is declared unlike zmdlogs's shared one (${JSON.stringify(def)} vs ${JSON.stringify(was)}): pick another name`);
    }
  }
  return base;
}
