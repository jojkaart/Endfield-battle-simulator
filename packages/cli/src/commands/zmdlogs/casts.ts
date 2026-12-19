// `efsim zmdlogs casts`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { castsJson, eventLagsView, castGapsView, devFixtures, castsReport, operatorNamed, readDevFixture, passesView, eventsAgainstHoldsView, underReadings, loggedCastFates, LOGGED_CAST_FATE_RULES, type LoggedCastFate } from "@efsim/logs";
import type { GameData } from "@efsim/engine";
import { subcommand } from "./subcommand.ts";

const casts = subcommand({
  name: "casts",
  replaying: false,
  // Round 40 (the round-39-combo-hold report point 3): the readings its placement reads (combo-operator-hold, the
  // break holds, combo-curve's stop lists) under --assume; one it doesn't read refused.
  placement: true,
  usage: `  efsim zmdlogs casts <fixture>           The placement in time order: each logged hit with the cast, slot and
                                          frame it was placed at, the log's cast events, the placed casts and their
                                          time stops
                [--choices]               On each CAST line, the rule that chose its skill among those sharing its
                                          key (logcasts.ts choose: anchor, alike, window, restart, first, late);
                                          on a HIT that joined its cast over 1 s past its slot's frame, the join's
                                          rule and times (span, to come, paced, same ultimate, delayed, reach);
                                          on a HIT that is another target's landing of its slot, the twin rule
                                          (value, used; several targets: batch with its targets per landing,
                                          later); REALIGN lines: what the realignment by value did with a cast's key
                [--joins]                 On every HIT that joined a cast placed before it, the join's rule, times
                                          and inputs (the newer cast that superseded it, how far past its next
                                          slot's frame, on its way), not only the late ones --choices prints
                [--passes]                Instead: each placement pass's casts (CAST, DISTINCT) and the stops the
                                          second pass read (STOP: pass 1's casts' and the unplaced cast events'),
                                          beside the final placement's own: what a rule reading stops read
                [--fates]                 Instead: each of the log's cast events with its fate and the rule that
                                          decided it (castassembly.ts loggedCastFates, LOGGED_CAST_FATE_RULES: a
                                          placed cast's own, a buff's tick, a press or cast of its own, a
                                          follow-up, a move at a death, an entity's start, a slot swapped back,
                                          unknown), then the count per fate: which events aren't presses, before a
                                          bias says so (docs/design/data.md "Cast events that aren't presses")
                [--json]                  Instead: a JSON line per line (castsRecords: kind, t, operator, skill,
                                          key, rule, the hit's cast and slot, its join, the text)
                [--from s] [--to s]       Only this window (seconds); --operator: only these operators' hits, casts
                [--assume <id>=<reading>] The placement under a reading it reads (logcasts.ts placeWith:
                                          combo-operator-hold, break-held-starts and the break holds; combo-curve's
                                          stop lists): where the casts go; a reading the run didn't read is refused,
                                          naming those it did
  efsim zmdlogs casts --gaps <op> <fixture…|--all>  An operator's placed casts across fights: per landing key (cast,
                                          event, index, after which cast) its lag from its own cast's first landing
                                          and from the operator's previous cast's first landing, each anchor's range
                                          and spread, the tighter marked: a lag constant from the previous cast and
                                          varying from its own is the log's grain (a hit-stop) moving the anchor
                                          (--verbose each landing; keys with 2+ landings)
  efsim zmdlogs casts --event-lags <fixture…|--all>  Each operator's logged cast events against their casts' placed
                                          starts, per skill kind: n, median, 10–90%, min–max of the lag (log time;
                                          the median in world time too): a press's log time against a kit frame is
                                          off by this before anything is wrong (--operator op, --verbose each cast)
                [--against-holds]         Instead: per cast whose first landing has teammates' stops before it, the
                                          event's world lag from the start unheld and held by them (the event is
                                          on the world's clock: the right start gives the plain lag), per
                                          operator and kind (--verbose each cast with its stops)
`,
  // --against-starts, --all, --from, --json, --to as zmdlogs' shared ones (other views read them too).
  options: { "against-holds": { type: "boolean", default: false }, "against-starts": { type: "string" }, all: { type: "boolean", default: false }, choices: { type: "boolean", default: false }, "event-lags": { type: "boolean", default: false }, fates: { type: "boolean", default: false }, from: { type: "string" }, gaps: { type: "string" }, joins: { type: "boolean", default: false }, json: { type: "boolean", default: false }, passes: { type: "boolean", default: false }, to: { type: "string" }, verbose: { type: "boolean", default: false } },
  run: ({ values, args, data, assume, operators, progress }) => {
    const [arg] = args;
    const seconds = (v: string | undefined, name: "from" | "to") => {
      if (v === undefined) return {};
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`--${name} takes seconds`);
      return { [name]: x * 1000 };
    };
    if (values.gaps !== undefined) {
      // Round 32 (the round-33-typhoeus report point 2): each landing against its own cast and the previous one.
      const named = args;
      if (!named.length && !values.all) throw new Error("zmdlogs casts --gaps <operator> takes fixtures (ids such as fc63) or --all (every verified and pending development log with the operator)");
      if (named.length && values.all) throw new Error("zmdlogs casts --gaps: fixtures or --all, not both");
      const op = operatorNamed(data(), values.gaps);
      return castGapsView(data(), devFixtures(named.length ? { ids: named } : { withAllOperators: [op] }), op, { verbose: values.verbose, progress });
    }
    if (values["event-lags"]) {
      // Round 22 (the barrage-array report point 3): the log's cast events against the placed starts, over logs.
      const named = args;
      if (!named.length && !values.all) throw new Error("zmdlogs casts --event-lags takes fixtures (ids such as fc63) or --all (every verified and pending development log; --operator op, --verbose)");
      if (named.length && values.all) throw new Error("zmdlogs casts --event-lags: fixtures or --all, not both");
      const logs = devFixtures(named.length ? { ids: named } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
      // Round 24 (the overlap-clock report point 3): the event against the start unheld and held by teammates' stops.
      if (values["against-holds"]) return eventsAgainstHoldsView(data(), logs, { operators, verbose: values.verbose });
      return eventLagsView(data(), logs, { operators, verbose: values.verbose });
    }
    if (args.length !== 1 || !arg) throw new Error(`zmdlogs casts takes one fixture file (--from s, --to s, --operator op)`);
    const filter = { ...seconds(values.from, "from"), ...seconds(values.to, "to"), operators };
    const fx = readDevFixture(arg);
    // The batch-6-mimino report point 4: a cast event that isn't a press shows as a fate with its rule, not as a bias.
    if (values.fates) return castFatesView(data(), fx, filter);
    if (values.json) return castsJson(data(), fx, { ...filter, rules: values.choices, ...underReadings(assume) });
    // Round 24 (the placement-paths report point 1): the passes and the stops each read.
    if (values.passes) return passesView(data(), fx, { ...filter, ...(Object.keys(assume).length ? { assume } : {}) });
    if (values["against-starts"] !== undefined) throw new Error("zmdlogs replay --against-starts <regex> goes with --trace-trigger <owner:id> (the trigger whose firings make the game buff)");
    return castsReport(data(), fx, { ...filter, rules: values.choices, joins: values.joins, ...underReadings(assume) });
  },
});

/** `zmdlogs casts <fixture> --fates`: each logged cast event's fate (loggedCastFates) and the rule behind it. */
function castFatesView(data: GameData, fx: Parameters<typeof loggedCastFates>[1], f: { readonly from?: number; readonly to?: number; readonly operators: readonly string[] }): string {
  const s = (ms: number) => (ms / 1000).toFixed(2);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const short = (skill: string, op: string) => (skill.startsWith(`${op}_`) ? skill.slice(op.length + 1) : skill);
  const detail = (e: LoggedCastFate) =>
    e.fate === "placed" && e.cast
      ? `the cast at ${s(e.cast.start)} s (${s(e.cast.world)} s of world time apart)${e.variant ? `, as ${short(e.variant, e.operator)}` : ""}`
      : e.fate === "tick"
        ? `buff ${e.buff ?? "?"}`
        : e.fate === "move"
          ? `trigger ${e.move ?? "?"}`
          : e.swap
            ? `trigger ${e.swap}`
            : "";
  const shown = loggedCastFates(data, fx).filter((e) => (f.from === undefined || e.t >= f.from) && (f.to === undefined || e.t <= f.to) && (!f.operators.length || f.operators.includes(e.operator)));
  const kind = (e: LoggedCastFate) => (e.swap ? "swap" : e.fate);
  const lines = shown.map((e) => {
    const d = detail(e);
    return `${s(e.t).padStart(7)} s  ${name(e.operator).padEnd(14)} ${short(e.skill, e.operator)}${e.as ? ` (as ${short(e.as, e.operator)}: its slot)` : ""}  ${kind(e).toUpperCase()}: ${LOGGED_CAST_FATE_RULES[kind(e)]}${d ? `; ${d}` : ""}`;
  });
  const counts = new Map<string, number>();
  for (const e of shown) counts.set(kind(e), (counts.get(kind(e)) ?? 0) + 1);
  return [
    `${fx.id}: ${shown.length} logged cast event(s), each with its fate (castassembly.ts loggedCastFates; no replay: what the cast assembly makes of the event, the replay's own EVENT lines in \`zmdlogs replay\`)`,
    ...lines,
    "",
    `By fate: ${[...counts].map(([k, n]) => `${k} ${n}`).join(", ") || "none"}`,
  ].join("\n");
}

export default casts;
