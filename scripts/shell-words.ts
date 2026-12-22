// A shell command line's words, without a shell: what bench.ts reads a command's files from (with-lock.ts commandFiles)
// and with-lock --each its commands from (round 84). A library, no command of its own.

const TOKEN = /(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\;&|<>()])+/g;
const QUOTED = /"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g;

/** The words, their quotes off; operators (`&&`, `|`, `>`) are left out. */
export function commandWords(command: string): string[] {
  return [...command.matchAll(TOKEN)].map((m) => m[0].replace(QUOTED, (_, d?: string, s?: string, c?: string) => (d !== undefined ? d.replace(/\\(["\\$`])/g, "$1") : (s ?? c ?? ""))));
}

/** The first shell operator or unclosed quote outside the words, or undefined: a line with one needs a shell. */
export function shellOperator(command: string): string | undefined {
  return /\S+/.exec(command.replace(TOKEN, " "))?.[0];
}
