// What a CLI command is (one module per command under commands/, registered in commands/index.ts): its name, its
// lines of the usage text, the options it reads, and what it runs. cli.ts finds the command, parses the arguments with
// that command's options and the global ones (commandOptions), builds the usage text from every command's lines, then
// dispatches. A new command or option touches only its own module, so parallel branches don't collide in one file
// (friction round 1); option names are per command since round 14 (before, one parse held every command's, so a view's
// natural name, `--why`, was taken if another command declared it with another type).

import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import type { GameData } from "@efsim/engine";

type Config<O extends ParseArgsOptionsConfig> = { args: string[]; allowPositionals: true; allowNegative: true; options: O };

/** The parsed values of a command's options, typed from its declaration. */
export type ValuesOf<O extends ParseArgsOptionsConfig> = ReturnType<typeof parseArgs<Config<O>>>["values"];

export interface CommandContext<V> {
  /** The command's name as typed. */
  readonly command: string;
  /** The positional arguments after the command's name. */
  readonly args: readonly string[];
  /** Every option's value (the command's own, typed, and the global ones). */
  readonly values: V;
  /** The game data, loaded on first use (after the arguments are checked) with --kit applied. */
  readonly data: () => GameData;
  /** The whole usage text, for error messages that show it. */
  readonly usage: string;
  /**
   * Throws "<command> takes n argument(s)" with the usage text unless there are exactly n positionals; with `atLeast`,
   * "takes at least n arguments" unless there are n or more (round 62, the round-60-lock-team-ab-rules report point 3:
   * `efsim rules` with several lists hand-rolled the check).
   */
  readonly need: (n: number, opts?: NeedOptions) => void;
}

export interface NeedOptions {
  /** n or more positionals (a command taking a list: `efsim rules <scenario> <a> <b>…`). */
  readonly atLeast?: boolean;
}

/** CommandContext.need's check: null when `count` positionals fit, else the refusal's first line. */
export function needRefusal(command: string, count: number, n: number, opts: NeedOptions = {}): string | null {
  if (opts.atLeast ? count >= n : count === n) return null;
  return `${command} takes ${opts.atLeast ? "at least " : ""}${n} argument${n === 1 ? "" : "s"}`;
}

export interface Command {
  readonly name: string;
  /** The command's lines of the usage text (each ends with a newline), in the list of commands. */
  readonly usage: string;
  /** Sections after the list of commands (e.g. options shared by calc and compare); the same text is printed once. */
  readonly notes?: readonly string[];
  readonly options: ParseArgsOptionsConfig;
  /**
   * Subcommands with options of their own (zmdlogs' modules, zmdlogs/subcommand.ts): the parse takes the global
   * options, the command's and the named subcommand's only, so two subcommands may give one name two types (round 35,
   * the backlog-after-round-34 point 1).
   */
  readonly subcommands?: readonly { readonly name: string; readonly options: ParseArgsOptionsConfig }[];
  readonly run: (ctx: CommandContext<Record<string, unknown>>) => string | Promise<string>;
  /** Whether a call takes minutes without the test lock, whose wrapper would say how it ended: cli.ts ends it with `EFSIM-DONE <name> pass|fail` on stderr. */
  readonly long?: (values: Record<string, unknown>) => boolean;
}

/**
 * Thrown by a run whose output is already written by another process (a zmdlogs view run again under the test lock:
 * viewlock.ts): cli.ts exits with `code`, printing nothing more.
 */
export class CommandDone {
  readonly code: number;
  constructor(code: number) {
    this.code = code;
  }
}

/** A command, its `run` seeing its own options' values typed. */
export function command<const O extends ParseArgsOptionsConfig>(c: {
  readonly name: string;
  readonly usage: string;
  readonly notes?: readonly string[];
  readonly options: O;
  readonly subcommands?: Command["subcommands"];
  readonly run: (ctx: CommandContext<ValuesOf<O>>) => string | Promise<string>;
  readonly long?: (values: ValuesOf<O>) => boolean;
}): Command {
  return c as unknown as Command;
}

/**
 * One command's options for its parse (cli.ts): the global ones and its own. Names are per command (round 14; combo
 * hold report point 4: `--why` was a regex in `holds` and `--rules` a file in `gear`, so a view's boolean couldn't take
 * either while every command shared one parse); only a global name can't be redeclared otherwise (throws, naming it).
 * With `sub`, the subcommand's own options too (Command.subcommands; round 35: per subcommand, so `--kind` may be a
 * string in one view and a boolean in another), which go over the command's.
 */
export function commandOptions(c: Pick<Command, "name" | "options" | "subcommands">, global: ParseArgsOptionsConfig, sub?: string): ParseArgsOptionsConfig {
  const own = sub !== undefined ? c.subcommands?.find((s) => s.name === sub) : undefined;
  for (const [name, def] of [...Object.entries(c.options), ...Object.entries(own?.options ?? {})]) {
    const g = global[name];
    if (g && JSON.stringify(g) !== JSON.stringify(def)) throw new Error(`option --${name}: ${c.name}${own ? ` ${own.name}` : ""} declares it unlike the global option (${JSON.stringify(def)} vs ${JSON.stringify(g)})`);
  }
  return { ...global, ...c.options, ...own?.options };
}

/** The commands and subcommands that declare an option ("zmdlogs decisions"), for an unknown option's refusal. */
export function optionOwners(commands: readonly Pick<Command, "name" | "options" | "subcommands">[], option: string): string[] {
  return commands.flatMap((c) => [...(option in c.options ? [c.name] : []), ...(c.subcommands ?? []).filter((s) => option in s.options).map((s) => `${c.name} ${s.name}`)]);
}

/**
 * The command an argument list names: its first positional, the global options (whose values parse as theirs) aside.
 * A command's own options come after its name (`efsim zmdlogs replay 0c14 --from 10`), as every usage line writes them.
 */
export function commandName(argv: readonly string[], global: ParseArgsOptionsConfig): string | undefined {
  const { positionals } = parseArgs({ args: [...argv], allowPositionals: true, strict: false, options: global });
  return positionals[0];
}

/**
 * The parsed values with a record of which options the command read. A command's options are shared by its
 * subcommands (zmdlogs' views), so one a subcommand doesn't read is accepted and did nothing without a word
 * (physical-statuses report point 5: `zmdlogs hits --from/--to` silently ignored); cli.ts warns of each option given but
 * never read (unreadOptions).
 */
export function trackReads<V extends object>(values: V): { readonly values: V; readonly read: ReadonlySet<string> } {
  const read = new Set<string>();
  const proxy = new Proxy(values, {
    get(target, key, receiver) {
      if (typeof key === "string") read.add(key);
      return Reflect.get(target, key, receiver) as unknown;
    },
    ownKeys(target) {
      // A spread or Object.entries reads every option: count them all as read (no warning rather than a wrong one).
      for (const k of Reflect.ownKeys(target)) if (typeof k === "string") read.add(k);
      return Reflect.ownKeys(target);
    },
  });
  return { values: proxy, read };
}

/**
 * An option declared as `no-<x>` (zmdlogs `--no-cache`, `--no-foods`), which parseArgs' allowNegative reads as `<x>`
 * set false when no `<x>` is declared: the declared one set true, its token renamed (round 15: every `--no-cache` the
 * zmdlogs views took was dropped this way, the cache read all the same, and the unread-option warning named `--cache`).
 */
export function withDeclaredNegatives<V extends Record<string, unknown>>(values: V, tokens: { kind: string; name?: string; rawName?: string }[], options: ParseArgsOptionsConfig): V {
  const out: Record<string, unknown> = { ...values };
  const dropped = new Set<string>();
  for (const t of tokens) {
    if (t.kind !== "option" || t.name === undefined || t.rawName !== `--no-${t.name}`) continue;
    const declared = `no-${t.name}`;
    if (!(declared in options) || t.name in options || options[declared]?.type !== "boolean") continue;
    out[declared] = true;
    dropped.add(t.name);
    t.name = declared;
  }
  return Object.fromEntries(Object.entries(out).filter(([k]) => !dropped.has(k))) as V;
}

/** The options given on the command line (parseArgs tokens) that the command never read, global ones left out. */
export function unreadOptions(tokens: readonly { readonly kind: string; readonly name?: string }[], read: ReadonlySet<string>, global: ParseArgsOptionsConfig): string[] {
  const given = new Set(tokens.flatMap((t) => (t.kind === "option" && t.name !== undefined ? [t.name] : [])));
  return [...given].filter((n) => !read.has(n) && !(n in global));
}

/**
 * A command's usage lines as blocks: each `  efsim <command> <sub> …` line with the lines indented under it (`sub` its
 * second word), and the lines at column 0 after them (`sub` undefined: notes every block shares, such as zmdlogs'
 * --assume paragraph). Round 30 (the round-31 Tangtang report point 3): `efsim zmdlogs hits --help` printed all 700
 * lines of the usage.
 */
export function usageBlocks(usage: string, command: string): { readonly sub: string | undefined; readonly text: string }[] {
  const out: { sub: string | undefined; lines: string[] }[] = [];
  const start = new RegExp(`^ {2}efsim ${command}(?: (\\S+))?`);
  for (const line of usage.split("\n")) {
    const m = start.exec(line);
    if (m) out.push({ sub: m[1] ?? "", lines: [line] });
    else if (/^\S/.test(line)) {
      const last = out.at(-1);
      if (last && last.sub === undefined) last.lines.push(line);
      else out.push({ sub: undefined, lines: [line] });
    } else if (line.trim() && out.length) (out.at(-1) as { lines: string[] }).lines.push(line);
  }
  return out.map((b) => ({ sub: b.sub === "" ? undefined : b.sub, text: b.lines.join("\n") }));
}

/**
 * The help a command prints for `efsim <command> [<sub>] --help`: the blocks of that subcommand (`efsim zmdlogs hits
 * --help`: hits' usage lines alone) with the shared notes, else the command's whole usage lines and notes; null for a
 * command whose usage names no such subcommand and has nothing of its own (the caller prints the whole usage).
 */
export function commandHelp(c: Pick<Command, "name" | "usage" | "notes">, sub: string | undefined): string {
  const blocks = usageBlocks(c.usage, c.name);
  const own = sub === undefined ? [] : blocks.filter((b) => b.sub === sub);
  const shared = blocks.filter((b) => b.sub === undefined && !b.text.startsWith("  "));
  const body = own.length ? [...own, ...shared].map((b) => b.text).join("\n") : c.usage.trimEnd();
  return `Usage:\n${body}\n${own.length ? "" : (c.notes ?? []).map((n) => `\n${n}`).join("")}`;
}

/** The option names a subcommand's usage blocks mention (`--name`), in their order. */
export function subcommandOptions(c: Pick<Command, "name" | "usage">, sub: string): string[] {
  const text = usageBlocks(c.usage, c.name).filter((b) => b.sub === sub).map((b) => b.text).join("\n");
  return [...new Set([...text.matchAll(/--([a-z][a-z0-9-]*)/g)].map((m) => m[1] as string))];
}

/** The subcommands whose usage blocks mention an option, in usage order; without one, all of them. */
export function subcommandsWith(c: Pick<Command, "name" | "usage">, option?: string): string[] {
  const re = option === undefined ? /^/ : new RegExp(`--${option.replace(/[-]/g, "\\-")}(?![a-z0-9-])`);
  return [...new Set(usageBlocks(c.usage, c.name).filter((b) => b.sub !== undefined && re.test(b.text)).map((b) => b.sub as string))];
}

/**
 * The known names nearest a mistyped one, best first, at most `max`: a name that contains it or is contained in it,
 * then one sharing a hyphen-separated part of four letters or more, then one within a small edit distance (round 30:
 * `--trace-kit-buff` was refused without a word of `--trace-buff` or `--kit-buff`).
 */
export function nearestNames(given: string, names: readonly string[], max = 4): string[] {
  const parts = (x: string) => x.split("-").filter((p) => p.length >= 4);
  const dist = (a: string, b: string) => {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) row.push(Math.min((prev[j] as number) + 1, (row[j - 1] as number) + 1, (prev[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1)));
      prev = row;
    }
    return prev[b.length] as number;
  };
  const scored = names.flatMap((n) => {
    if (n === given) return [];
    const d = dist(given, n);
    const shared = parts(given).filter((p) => parts(n).includes(p)).length;
    const score = n.includes(given) || given.includes(n) ? 0 : shared ? 1 - shared / 10 : d <= Math.max(2, Math.floor(given.length / 4)) ? 2 : null;
    return score === null ? [] : [{ n, score, d }];
  });
  return scored.sort((a, b) => a.score - b.score || a.d - b.d || (a.n < b.n ? -1 : 1)).slice(0, max).map((x) => x.n);
}

/** The usage text: the commands' lines in registry order, the global notes, then each command's notes once. */
export function usageText(commands: readonly Command[], globalNotes: readonly string[]): string {
  const notes = [...new Set([...globalNotes, ...commands.flatMap((c) => c.notes ?? [])])];
  return `Usage:\n${commands.map((c) => c.usage).join("")}\n${notes.join("\n")}`;
}
