// The account of a played log (docs/design.md principle 7, "A log's replay says what it rejected"; round 102): what became
// of every press and every hit the log has when the log is played, by the log check's replay or the unaided simulation.
// An account, not a list of known cases: each logged press and each logged hit has exactly one fate, the fates add up to
// the log's own counts and damage (accountProblems; tests/account.test.ts), and one nobody gave a fate is
// `unexplained`, so a new way of rejecting something can't stay quiet.
//
// This module is the record, how it adds up and how it reads: plain data, nothing of the engine's state, so any core
// can fill it (accountfill.ts fills it from the log check's replay and the unaided simulation).

import type { GameData } from "@efsim/engine";
import { operatorLabel, secondsText } from "./labels.ts";

/**
 * What became of a logged press or hit:
 * - `as logged`: played on its frame as what it was, nothing against it (a reason: only TIMING_NOISE);
 * - `late`: played after its logged frame;
 * - `other skill`: the press was made, but as another skill than the logged one;
 * - `against the rules`: played though the simulator thinks it wasn't possible then;
 * - `dropped`: a press not played; a hit no landing stands for;
 * - `unexplained`: none of the above was found for it.
 * A hit that landed has its press's fate; one of no press of the log's (a status, a trigger, a tick) is `as logged`.
 */
export type AccountFate = "as logged" | "late" | "other skill" | "against the rules" | "dropped" | "unexplained";

export const ACCOUNT_FATES: readonly AccountFate[] = ["as logged", "late", "other skill", "against the rules", "dropped", "unexplained"];

/** One reason of a press's or hit's fate; `amount`, how much of it, in its own unit (`unit`). */
export interface AccountReason {
  readonly reason: string;
  readonly amount?: number;
  /** `s`: seconds, the line gives the most; else summed (`energy`, `SP`). */
  readonly unit?: "s" | "energy" | "SP";
}

/** The reason of a press no further off than the logs' own timing noise (accountfill.ts NOISE_FRAMES): it counts as played as logged, and the first line says how many there are. */
export const TIMING_NOISE = "timing noise";

/** A logged press as the filler gives it: its time (ms), whose, its kind and skill (short id), the skill's name for a player, its own hits (indices into the account's hits). */
export interface AccountPress {
  readonly t: number;
  readonly operator: string;
  readonly kind: string;
  readonly skill: string;
  readonly name: string;
  readonly hits: readonly number[];
  /** Null: nothing says what became of it. */
  readonly fate: AccountFate | null;
  readonly reasons?: readonly AccountReason[];
}

/** A logged hit as the filler gives it: its damage uncapped; `landed` null: not known; `reason`: why it didn't land, where the filler knows better than its press's fate. */
export interface AccountHit {
  readonly t: number;
  readonly operator: string;
  readonly what: string;
  readonly damage: number;
  readonly landed: boolean | null;
  readonly reason?: string;
}

/** One press or hit named on a line. */
export interface AccountItem {
  readonly t: number;
  readonly operator: string;
  /** In a player's words; `id`: a press's skill (short id). */
  readonly what: string;
  readonly id?: string;
}

/** One reason's share of a fate's line. A press with two reasons counts under both, so these needn't add up to the line. */
export interface AccountReasonLine {
  readonly reason: string;
  readonly n: number;
  /** The logged damage of the presses' own hits, or of the hits. */
  readonly damage: number;
  readonly amount?: number;
  readonly unit?: AccountReason["unit"];
  /** ACCOUNT_ITEMS of them: those with the largest amount first, else the first in time (of hits: the largest). */
  readonly items: readonly AccountItem[];
}

export interface AccountLine {
  readonly fate: AccountFate;
  readonly n: number;
  readonly damage: number;
  /** How many of the presses have no hit of their own: no damage to lose, but what they give (SP, a hover, a buff) can change what follows. */
  readonly hitless?: number;
  /** The first of them, ms. */
  readonly from: number;
  readonly reasons: readonly AccountReasonLine[];
}

export interface ReplayAccount {
  readonly log: string;
  /** How the log was played: `check`, the log check's replay (each press at its logged frame); `unaided`, a simulation of its presses. */
  readonly side: "check" | "unaided";
  /** The logged presses (a teammate's own attacks in the check too) by fate; a line's damage: their own hits'. */
  readonly presses: { readonly n: number; readonly lines: readonly AccountLine[] };
  /** The logged hits by fate, and their damage (uncapped): what the shares are of. */
  readonly hits: { readonly n: number; readonly damage: number; readonly lines: readonly AccountLine[] };
  /** What the log has beside presses and hits, and isn't one: its cast events that are no press (a buff's tick, an entity's start), by kind. */
  readonly notPresses: Readonly<Record<string, number>>;
  /** The landings the log has no hit for. */
  readonly extra?: { readonly n: number; readonly damage: number };
  /** The replay stopped at this time (ms) with this error: nothing after it was played. */
  readonly stopped?: { readonly t: number; readonly why: string };
}

/** How many items a reason's line names. */
export const ACCOUNT_ITEMS = 3;

const PRESS_WORDS: Readonly<Record<string, string>> = { battle: "battle skill", combo: "combo", ultimate: "ultimate" };
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** One of a line's entries: the item, its damage and its reasons. */
interface Entry extends AccountItem {
  readonly damage: number;
  readonly fate: AccountFate;
  readonly reasons: readonly AccountReason[];
  readonly hitless?: boolean;
}

function linesOf(entries: readonly Entry[], largest: boolean): AccountLine[] {
  return ACCOUNT_FATES.flatMap((fate): AccountLine[] => {
    const mine = entries.filter((e) => e.fate === fate);
    if (!mine.length) return [];
    const reasons = [...new Set(mine.flatMap((e) => e.reasons.map((r) => r.reason)))].map((reason): AccountReasonLine => {
      const xs = mine.filter((e) => e.reasons.some((r) => r.reason === reason));
      const of = xs.flatMap((e) => e.reasons.filter((r) => r.reason === reason && r.amount !== undefined));
      const unit = of[0]?.unit;
      const amounts = of.map((r) => r.amount as number);
      const amountOf = (e: Entry) => e.reasons.find((r) => r.reason === reason)?.amount ?? 0;
      const named = [...xs].sort((a, b) => (largest ? b.damage - a.damage : amountOf(b) - amountOf(a)) || a.t - b.t).slice(0, ACCOUNT_ITEMS);
      return {
        reason,
        n: xs.length,
        damage: sum(xs.map((e) => e.damage)),
        ...(amounts.length ? { amount: unit === "s" ? Math.max(...amounts) : sum(amounts) } : {}),
        ...(unit !== undefined ? { unit } : {}),
        items: named.map(({ t, operator, what, id }) => ({ t, operator, what, ...(id !== undefined ? { id } : {}) })),
      };
    });
    const hitless = mine.filter((e) => e.hitless).length;
    return [{ fate, n: mine.length, damage: sum(mine.map((e) => e.damage)), ...(hitless ? { hitless } : {}), from: Math.min(...mine.map((e) => e.t)), reasons: reasons.sort((a, b) => b.damage - a.damage || b.n - a.n || a.reason.localeCompare(b.reason)) }];
  });
}

/** Why a hit no landing stands for has none, by its press's fate (its own reason, where the filler gave one, first). */
const LOST_HIT_WORDS: Readonly<Record<AccountFate, string>> = {
  "as logged": "of presses played as logged",
  late: "of presses played late",
  "other skill": "of presses played as another attack",
  "against the rules": "of presses played against the rules",
  dropped: "of presses not played",
  unexplained: "of unexplained presses",
};

/** The account of the presses and hits a log has: each counted once, by its fate. */
export function buildAccount(x: Pick<ReplayAccount, "log" | "side" | "notPresses" | "extra" | "stopped"> & { readonly presses: readonly AccountPress[]; readonly hits: readonly AccountHit[] }): ReplayAccount {
  const pressOf = new Map(x.presses.flatMap((p) => p.hits.map((i) => [i, p] as const)));
  const hits = x.hits.map((h, i): Entry => {
    const press = pressOf.get(i);
    const from = press && (press.fate ?? "unexplained");
    const item = { t: h.t, operator: h.operator, what: h.what, damage: h.damage };
    if (h.landed === null) return { ...item, fate: "unexplained", reasons: h.reason !== undefined ? [{ reason: h.reason }] : [] };
    if (!h.landed) return { ...item, fate: "dropped", reasons: [{ reason: h.reason ?? (from ? LOST_HIT_WORDS[from] : "from triggers, statuses or teammates' own attacks") }] };
    // Landed though its press wasn't played: another landing stands for it.
    return { ...item, fate: from && from !== "dropped" ? from : "as logged", reasons: [] };
  });
  const presses = x.presses.map((p): Entry => ({
    t: p.t,
    operator: p.operator,
    what: p.fate === "other skill" ? p.name : (PRESS_WORDS[p.kind] ?? p.name),
    id: p.skill,
    ...(p.hits.length ? {} : { hitless: true }),
    damage: sum(p.hits.map((i) => x.hits[i]?.damage ?? 0)),
    fate: p.fate ?? "unexplained",
    reasons: p.reasons ?? [],
  }));
  return {
    log: x.log,
    side: x.side,
    presses: { n: x.presses.length, lines: linesOf(presses, false) },
    hits: { n: x.hits.length, damage: sum(x.hits.map((h) => h.damage)), lines: linesOf(hits, true) },
    notPresses: x.notPresses,
    ...(x.extra ? { extra: x.extra } : {}),
    ...(x.stopped ? { stopped: x.stopped } : {}),
  };
}

/**
 * What doesn't add up in an account against the log's own counts (empty: it balances): `log` counted from the log, not
 * from the account, `casts` its placed casts and the cast events none of them stands for, presses or not.
 */
export function accountProblems(a: ReplayAccount, log: { readonly casts: number; readonly hits: number; readonly damage: number }): string[] {
  const out: string[] = [];
  const same = (what: string, x: number, y: number) => {
    if (Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(y))) out.push(`${a.log} (${a.side}): ${what}: ${x} in the account, ${y} in the log`);
  };
  const none = sum(Object.values(a.notPresses));
  same("presses and what is none", a.presses.n + none, log.casts);
  same("the presses' fates and what is none", sum(a.presses.lines.map((l) => l.n)) + none, log.casts);
  same("hits", a.hits.n, log.hits);
  same("the hits' fates", sum(a.hits.lines.map((l) => l.n)), log.hits);
  same("the hits' damage", sum(a.hits.lines.map((l) => l.damage)), log.damage);
  return out;
}

const pctOf = (damage: number, of: number) => (of > 0 ? `${((100 * damage) / of).toFixed(1)}%` : "-");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const lineOf = (lines: readonly AccountLine[], fate: AccountFate): AccountLine => lines.find((l) => l.fate === fate) ?? { fate, n: 0, damage: 0, from: 0, reasons: [] };

/** A press line's words by fate (accountLines). */
const FATE_WORDS: Readonly<Record<Exclude<AccountFate, "as logged">, string>> = {
  dropped: "Not played",
  "other skill": "Played as another attack than logged",
  "against the rules": "Played though the simulator thinks it wasn't possible",
  late: "Played late",
  unexplained: "Unexplained",
};

/** How many reasons and examples a line gives unless asked for all (a line of about 200 characters). */
const REASONS = 2;
const EXAMPLES = 2;

/**
 * The account in lines: first how many presses were played as logged and how much of the damage landed (alone, where
 * that is all of it), then the hits that didn't land, and a line per other fate of the presses with its reasons and two
 * examples: the unexplained and the dropped presses, then the largest share of the log's damage first (a press's share:
 * its own hits', landed or not). `full`: every reason, more examples with their skill ids, the hits named, and what in
 * the log is no press.
 */
export function accountLines(data: Pick<GameData, "operators">, a: ReplayAccount, opts: { readonly full?: boolean } = {}): string[] {
  const all = a.hits.damage;
  const at = (x: AccountItem) => `${operatorLabel(data, x.operator)} ${x.what}${opts.full && x.id !== undefined ? ` [${x.id}]` : ""} ${secondsText(x.t)} s`;
  const named = (r: AccountReasonLine, most = ACCOUNT_ITEMS) => ` (${r.items.slice(0, most).map(at).join(", ")}${r.n > Math.min(most, r.items.length) ? ", …" : ""})`;
  const list = (l: AccountLine, words: (r: AccountReasonLine, i: number) => string) => {
    const shown = opts.full || l.reasons.length <= REASONS + 1 ? l.reasons : l.reasons.slice(0, REASONS);
    const rest = l.reasons.slice(shown.length);
    return [...shown.map(words), ...(rest.length ? [`${sum(rest.map((r) => r.n))} for ${rest.length} other reasons`] : [])].join("; ");
  };
  const amount = (r: AccountReasonLine) => (r.amount === undefined ? "" : r.unit === "s" ? `, by ${r.n > 1 ? "at most " : ""}${r.amount.toFixed(2)} s` : `, by ${Math.round(r.amount)}${r.n > 1 ? " in all" : ""}`);
  // The two examples of a line: both of its one reason, else one each of the first two.
  const examples = (l: AccountLine, r: AccountReasonLine, i: number) => (opts.full ? named(r) : l.reasons.length === 1 ? named(r, EXAMPLES) : i < EXAMPLES ? named(r, 1) : "");
  const share = (l: AccountLine) => {
    const none = l.hitless ?? 0;
    const words = "no hits of their own, but they can change what follows";
    if (none === l.n) return none === 1 ? "no hits of its own, but it can change what follows" : words;
    return `${pctOf(l.damage, all)} of the damage${none ? ` (${none} with ${words})` : ""}`;
  };
  const lines: { readonly first: number; readonly damage: number; readonly text: string }[] = [];
  for (const l of a.presses.lines) {
    if (l.fate === "as logged") continue;
    const reasons = l.reasons.length ? `: ${list(l, (r, i) => `${r.n} ${r.reason}${amount(r)}${examples(l, r, i)}`)}` : "";
    lines.push({ first: l.fate === "unexplained" ? 2 : l.fate === "dropped" ? 1 : 0, damage: l.damage, text: `${FATE_WORDS[l.fate]}: ${plural(l.n, "press", "presses")} from ${secondsText(l.from)} s, ${share(l)}${reasons}` });
  }
  const lost = lineOf(a.hits.lines, "dropped");
  const unknown = lineOf(a.hits.lines, "unexplained");
  const hits = [
    ...(lost.n ? [`Not landed: ${plural(lost.n, "hit")}, ${pctOf(lost.damage, all)} of the damage: ${list(lost, (r) => `${r.n} ${r.reason} ${pctOf(r.damage, all)}${opts.full ? named(r) : ""}`)}`] : []),
    ...(unknown.n && !lineOf(a.presses.lines, "unexplained").n ? [`Unexplained: ${plural(unknown.n, "hit")}, ${pctOf(unknown.damage, all)} of the damage`] : []),
  ];
  const stopped = a.stopped ? [`The replay stopped at ${secondsText(a.stopped.t)} s and played nothing after it: ${a.stopped.why}`] : [];
  const extra = a.extra?.n ? `; beside it ${plural(a.extra.n, "landing")} the log doesn't have, ${pctOf(a.extra.damage, all)}` : "";
  const noise = lineOf(a.presses.lines, "as logged").reasons.find((r) => r.reason === TIMING_NOISE)?.n ?? 0;
  const near = noise ? ` (${noise} of them up to 0.1 s off what the rules allow: timing noise)` : "";
  const head =
    lines.length || hits.length || noise
      ? `${lineOf(a.presses.lines, "as logged").n} of the log's ${plural(a.presses.n, "press", "presses")} played as logged${near}, ${pctOf(all - lost.damage - unknown.damage, all)} of its damage landed${extra}.`
      : `All of the log's ${plural(a.presses.n, "press", "presses")} and ${plural(a.hits.n, "hit")} played as logged${extra}.`;
  const no = Object.entries(a.notPresses).sort((x, y) => y[1] - x[1]);
  return [...stopped, head, ...hits.map((x) => `${x}.`), ...lines.sort((x, y) => y.first - x.first || y.damage - x.damage).map((l) => `${l.text}.`), ...(opts.full ? [`In the log but no press: ${no.length ? no.map(([k, n]) => `${n} ${k}`).join(", ") : "nothing"}.`] : [])];
}

/** A view's text with a fight's account under its first line. */
export function withAccount(data: Pick<GameData, "operators">, text: string, a: ReplayAccount): string {
  const [head, ...rest] = text.split("\n");
  return [head, ...accountLines(data, a).map((l) => `  ${l}`), ...rest].join("\n");
}

/** Several fights' accounts in one line: each fate's presses and share of the damage summed, and the three fights where most was rejected. `all`: undefined, a run kept without an account. */
export function accountsLine(all: readonly (ReplayAccount | undefined)[]): string {
  const known = all.filter((a): a is ReplayAccount => a !== undefined);
  const lacking = all.length - known.length;
  const left = lacking ? ` (${lacking} of the ${plural(all.length, "run")} kept without an account, from before round 102: --fresh)` : "";
  if (!known.length) return `What the log has and the simulation rejected: not recorded${left}`;
  const damage = sum(known.map((a) => a.hits.damage));
  const lost = sum(known.map((a) => lineOf(a.hits.lines, "dropped").damage + lineOf(a.hits.lines, "unexplained").damage));
  const n = (f: AccountFate) => sum(known.map((a) => lineOf(a.presses.lines, f).n));
  const words: Readonly<Record<Exclude<AccountFate, "as logged">, string>> = { dropped: "not played", late: "late", "other skill": "as another attack", "against the rules": "though the simulator thinks it wasn't possible", unexplained: "unexplained" };
  const others = ACCOUNT_FATES.flatMap((f) => (f === "as logged" || !n(f) ? [] : [{ text: `${n(f)} ${words[f]} (${pctOf(sum(known.map((a) => lineOf(a.presses.lines, f).damage)), damage)})`, d: sum(known.map((a) => lineOf(a.presses.lines, f).damage)) }])).sort((x, y) => y.d - x.d);
  const most = known.map((a) => ({ log: a.log, share: lineOf(a.hits.lines, "dropped").damage / (a.hits.damage || 1) })).filter((x) => x.share > 0).sort((x, y) => y.share - x.share).slice(0, ACCOUNT_ITEMS);
  const presses = sum(known.map((a) => a.presses.n));
  return `What of ${plural(known.length, "log")} was played: ${n("as logged")} of ${plural(presses, "press", "presses")} as logged${others.length ? `, ${others.map((o) => o.text).join(", ")} (each with its share of the damage)` : ""}; ${pctOf(lost, damage)} of the damage didn't land${most.length ? `, most in ${most.map((m) => `${m.log} ${(100 * m.share).toFixed(1)}%`).join(", ")}` : ""}${left}`;
}
