// Two outputs of one view, the lines that differ (round 30: from scripts/cli-ab.ts, which compares two commits' code,
// so `zmdlogs holds <fixture> --against <id>=<r>` compares two readings with the same keys; the backlog after round 29
// point 4). Lines only in the first print as "- ", only in the second as "+ "; with a key (a regex: a line's key is its
// first match, its first capture group when it has one), lines of one key on both sides that differ print once as
// "~ <key>" with "was:" and "now:"; `all` also prints the shared lines ("  ").

/** zmdlogs holds --verbose's lines by what they are: the header, a unit by its middle, a kept bound by its tag, a dropped one. */
export const HOLDS_KEY = String.raw`^(zmdlogs-[0-9a-f]+: |  unit [0-9.]+ s|  bound: .+?(?=: P\()|  dropped: .+?(?= \(asks))`;

/** The difference of two outputs as printed (see the file comment): `-`, `+`, `~` lines in this side's order, then the rest of the other's. */
export function outputDiff(was: string, now: string, opts: { readonly key?: RegExp; readonly all?: boolean } = {}): string[] {
  const [a, b] = [was.split("\n"), now.split("\n")];
  const keyOf = (l: string) => {
    if (!opts.key) return null;
    const m = opts.key.exec(l);
    return m ? (m[1] ?? m[0]) : null;
  };
  // Lines as multisets: a repeated line is shared as often as both sides have it.
  const left = new Map<string, number>();
  for (const l of a) left.set(l, (left.get(l) ?? 0) + 1);
  const shared = b.map((l) => {
    const n = left.get(l) ?? 0;
    if (n > 0) left.set(l, n - 1);
    return n > 0;
  });
  // The lines only `was` has, in its order (by index), queued by key for pairing.
  const onlyA: number[] = [];
  for (const [i, l] of a.entries()) {
    const n = left.get(l) ?? 0;
    if (n > 0) {
      left.set(l, n - 1);
      onlyA.push(i);
    }
  }
  const byKey = new Map<string, number[]>();
  for (const i of onlyA) {
    const k = keyOf(a[i] as string);
    if (k !== null) byKey.set(k, [...(byKey.get(k) ?? []), i]);
  }
  const paired = new Set<number>();
  const out: string[] = [];
  for (const [i, l] of b.entries()) {
    if (shared[i]) {
      if (opts.all) out.push(`  ${l}`);
      continue;
    }
    const k = keyOf(l);
    const j = k !== null ? byKey.get(k)?.shift() : undefined;
    if (j === undefined) out.push(`+ ${l}`);
    else {
      paired.add(j);
      out.push(`~ ${(k as string).trim()}`, `    was: ${(a[j] as string).trim()}`, `    now: ${l.trim()}`);
    }
  }
  for (const i of onlyA) if (!paired.has(i)) out.push(`- ${a[i] as string}`);
  return out;
}
