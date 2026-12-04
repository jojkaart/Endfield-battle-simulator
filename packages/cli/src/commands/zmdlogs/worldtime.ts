// `efsim zmdlogs worldtime`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { worldTimeView, worldClockLines, seriesClockView, replayTimeStops, logBuffReplay, placeHits, operatorNamed, readDevFixture } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const worldtime = subcommand({
  name: "worldtime",
  replaying: true,
  usage: `  efsim zmdlogs worldtime <fixture> <from s> <to s>  The world's time between two log moments under the time
                                          stops of the replay's casts (placed, from cast events, inferred), and the
                                          stops between (operator, skill, frames, lowest scale): the hold
                                          placement's own list, so an event the replay read as a buff's tick is a
                                          line without frames (--assume: under another reading)
                [--holds] [--without <op>] Also the world with the hidden holds out on top (the engine adds them to
                                          any stop) and with an operator's own stops left in (they don't hold her
                                          clock), per stop source: the list and the timeline's applied slow-downs
  efsim zmdlogs worldtime <fixture> --series <regex>  Each chain of a tick series (holds.ts tickChains) on the replay's
                                          clock: log span, world with every applied stop out, with the series
                                          operator's own left in, with the hidden holds out too, against (ticks − 1)
                                          × period: which holds hold an entity's or a status's ticks
                [--period ms] [--operator <op>]  A series outside HOLD_SERIES at this period; these operators only
                [--gap ms]                A chain's next tick up to this past the period in log time (default 1500:
                                          an ultimate's stop inside an array splits it; 3000 spans one)
`,
  options: { gap: { type: "string" }, holds: { type: "boolean", default: false }, period: { type: "string" }, series: { type: "string" }, without: { type: "string" } },
  run: ({ values, args, data, assume, operators }) => {
    const [arg] = args;
    const period = values.period !== undefined ? Number(values.period) : undefined;
    if (period !== undefined && !(period > 0)) throw new Error("zmdlogs worldtime --period takes ms (a tick series' period)");
    if (values.series !== undefined) {
      // Round 22 (the barrage-array report point 1): a tick series' chains on the replay's clock.
      if (args.length !== 1 || !arg) throw new Error("zmdlogs worldtime --series <regex> takes one fixture (--period ms for an event outside HOLD_SERIES, --operator op, --assume id=reading)");
      const fx = readDevFixture(arg);
      const replay = logBuffReplay(data(), fx, placeHits(data(), fx, assume), { assume }).replay;
      const gap = values.gap !== undefined ? Number(values.gap) : undefined;
      if (gap !== undefined && !(gap >= 0)) throw new Error("zmdlogs worldtime --gap takes ms (how far past its period a tick may come and still be the chain's next)");
      return seriesClockView(data(), fx, replay, { event: new RegExp(values.series), ...(period !== undefined ? { period } : {}), ...(gap !== undefined ? { gap } : {}), operators });
    }
    const [from, to] = [Number(args[1]), Number(args[2])];
    if (args.length !== 3 || !arg || !Number.isFinite(from) || !Number.isFinite(to)) throw new Error("zmdlogs worldtime takes one fixture and two times in seconds: <fixture> <from s> <to s> (or --series <regex>)");
    if (period !== undefined) throw new Error("zmdlogs worldtime --period goes with --series");
    // The replay's own stops (an event it read as a buff's tick holds nothing: round 15), under --assume.
    const fx = readDevFixture(arg);
    const placement = placeHits(data(), fx, assume);
    const replay = logBuffReplay(data(), fx, placement, { assume }).replay;
    const text = worldTimeView(data(), fx, from * 1000, to * 1000, replay, placement);
    if (!values.holds && values.without === undefined) return text;
    const without = values.without !== undefined ? { without: operatorNamed(data(), values.without) } : {};
    return [text, ...worldClockLines(data(), from * 1000, to * 1000, replayTimeStops(data(), fx, placement, replay), replay, { ...without, holds: values.holds })].join("\n");
  },
});

export default worldtime;
