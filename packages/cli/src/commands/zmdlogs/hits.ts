// `efsim zmdlogs hits`: moved from commands/zmdlogs.ts (round 36, the backlog-after-round-35 point 1, by scripts/zmdlogs-move.ts), its usage and output the same.

import { kitBuffKey, hitsCacheDir, hitsReport } from "@efsim/logs";
import { parseAssume } from "../../assume.ts";
import { subcommand } from "./subcommand.ts";

const hits = subcommand({
  name: "hits",
  replaying: true,
  usage: `  efsim zmdlogs hits <fixture…|--all>     The log check's numbers per logged hit, one line each (fixtures: paths or
                                          ids such as 0c14; --all every verified and pending development log; never
                                          a hold-out): logged value, verdict and class, the engine's primary reading
                                          and its error; with --json a JSON line with its scale parts, zones,
                                          modifiers, the log's reading (logReading: every kit buff as the log lists
                                          it), the landing's operator and, for kit hits, the enemy's statuses
                                          (applier, level, Arts Intensity). Cached per fixture and code in
                                          scratch/hits-cache/ (--no-cache: neither read nor write it; the current
                                          code's directory is linked as scratch/hits-cache/latest)
                [--cache-dir]             Instead: print this code's cache directory (a scratch script's input;
                                          hitsOf(data, fixture) from @efsim/logs reads one log through it)
                [--kind <k>] [--operator <op>]  Only this hit kind (skill, burst, reaction, combustionTick, lift,
                                          knockdown, crush, breach, shatter; another word is refused) / operator
                                          (id or name; repeatable)
                [--event <regex>]         Only hits whose logged event key matches
                [--from s] [--to s]       Only hits logged in this window (seconds, both ends included)
                [--assume <id>=<reading>] Under another reading of an open assumption, as check's (not cached)
                [--against <id>=<reading>] Instead: only the hits whose class or primary reading that reading (on top
                                          of --assume) changes, both sides and the modifiers only one has, then a
                                          count per change (measure --hits for these logs, no lock; repeatable)
                [--fixtures-from <file>]  Also the fixtures listed in a file, one per line (# comments)
                [--layers <owner:id>]     Instead: a layered kit buff per hit, the log's entries of its game buff
                                          (their lane starts), the replay's layers (its modifiers in the primary
                                          reading; "listing n" where the check read them from the log's listing, a
                                          kit buff the replay can't judge) and the layers the logged value implies,
                                          then by the log's count; reads only the fights whose team has the owner
                                          (--operator narrows the fights read further)
                [--by-cast]               With --layers: one line per consuming cast instead (its hits' medians:
                                          the log's count, the layers read, the implied ones, the plain hits)
                [--targets]               Instead: per fight read per target, how many replays it took and the hits
                                          whose check target, the replay's own (the assignment it was made on: ≠
                                          replay) and the landing's (≠ landing) disagree
                [--same-listing s]        Instead (one fixture): the hit at that moment and the nearest hits with the
                                          very same listing (buff, source, value), with their verdicts and a count by
                                          class: a listing difference that reads plain next door is no cause
                                          (--operator, --event, --kind pick the hit at the moment)
                [--against-hit s]         Instead (one fixture): each hit's zones, crit and modifiers as the
                                          difference from the hit at that moment (a plain neighbour: what one
                                          modifier the off hit has otherwise); --operator / --event pick it there
                [--listed <regex>]        Only hits listing a matching buff (effects or boundary); text lines end with
                                          those entries' sources, sinces and values (--all --event: one hit key's
                                          listings across logs)
                [--reading log]           Text lines also give the log's reading and its error: off under both is the
                                          build or a kit value, off only under the primary the replay's timing
                [--zones]                 Text lines also give the primary reading's zones, the replay's crit and
                                          its source (log, shown, layers, values, none) and the modifiers; with
                                          scripts/cli-ab.ts <ref> --key '^(\\S+  t=\\d+  \\S+  \\S+)' which zone moved
                [--at-breaks <ms>]        Instead: the hits at each logged Stagger break's ms (bar 0 after a bar
                                          above 0) and within <ms> after it (0: the ms alone), each with its listed
                                          bar, class, errors and the error's shape (×1.3, ×1/1.3, fits), then the
                                          counts at the ms and after it (several-targets fights left out)
                                          --json's record (packages/logs/src/hitexport.ts HitRecord; jq names):
                                          fixture, t (ms), operator, event, kind, value, crit (null: unknown),
                                          verdict, class, assumptions, predicted and error (the primary reading,
                                          logged / it − 1), totalsPredicted, totalsCrit, verdictReading and
                                          verdictError (what the verdict rests on), graded {logged, predicted,
                                          error}, logReading and logError (every kit buff as listed), unknownFacts,
                                          unknown (no landing: why) and dropped, target (an object: {index, how,
                                          drop, kills, landing, replay, replays}; jq .target.index), replayCrit,
                                          critSource, listed (game buffs), listedSinces, differences [{what, kind:
                                          engine|log|values, engine, log}], counterfactuals [{what, kind,
                                          reading}], landing {frame, cast, ref, fired, operator, skillId, hitId,
                                          exact, scaleParts, zones, modifiers, reaction, base, enemy}
                [--json] [--workers n]    JSON Lines; fixtures on n worker threads (default 1). With --operator only
                                          the logs whose team has one are read (an uncached --all takes ~8 s a log)
`,
  // --event, --from, --json, --kind, --no-cache, --targets, --to, --workers as zmdlogs' shared ones (other views read them too).
  options: { against: { type: "string", multiple: true, default: [] }, "against-hit": { type: "string" }, "at-breaks": { type: "string" }, "by-cast": { type: "boolean", default: false }, "cache-dir": { type: "boolean", default: false }, event: { type: "string" }, from: { type: "string" }, json: { type: "boolean", default: false }, kind: { type: "string" }, layers: { type: "string" }, listed: { type: "string" }, "no-cache": { type: "boolean", default: false }, reading: { type: "string" }, "same-listing": { type: "string" }, targets: { type: "boolean", default: false }, to: { type: "string" }, workers: { type: "string" }, zones: { type: "boolean", default: false } },
  run: ({ values, data, assume, operators, selection, progress }) => {
    const event = values.event !== undefined ? { event: new RegExp(values.event) } : {};
    const seconds = (v: string | undefined, name: "from" | "to") => {
      if (v === undefined) return {};
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`--${name} takes seconds`);
      return { [name]: x * 1000 };
    };
    if (values["cache-dir"]) return hitsCacheDir();
    if (values.reading !== undefined && values.reading !== "log" && values.reading !== "primary") throw new Error("--reading takes log (or primary)");
    const reading = values.reading === "log" ? "log" : "primary";
    const window = { ...seconds(values.from, "from"), ...seconds(values.to, "to") };
    const against = values.against.length ? parseAssume(data(), values.against) : {};
    if (values.against.length && values.json) throw new Error("zmdlogs hits --against prints the changed hits as text lines (no --json)");
    const sameAt = values["same-listing"] !== undefined ? Number(values["same-listing"]) * 1000 : undefined;
    if (sameAt !== undefined && !Number.isFinite(sameAt)) throw new Error("zmdlogs hits --same-listing takes seconds");
    if (sameAt !== undefined && (values.against.length || values.json || values.listed !== undefined)) throw new Error("zmdlogs hits --same-listing prints text lines alone (no --against, --json or --listed)");
    const atBreaks = values["at-breaks"] !== undefined ? Number(values["at-breaks"]) : undefined;
    if (atBreaks !== undefined && (!Number.isFinite(atBreaks) || atBreaks < 0)) throw new Error("zmdlogs hits --at-breaks takes the ms after each break to read (0: the break's ms alone)");
    if (atBreaks !== undefined && (values.json || values.against.length)) throw new Error("zmdlogs hits --at-breaks prints text lines (no --json or --against)");
    const againstHit = values["against-hit"] !== undefined ? Number(values["against-hit"]) * 1000 : undefined;
    if (againstHit !== undefined && !Number.isFinite(againstHit)) throw new Error("zmdlogs hits --against-hit takes seconds");
    if (againstHit !== undefined && (sameAt !== undefined || values.against.length || values.json || values.listed !== undefined)) throw new Error("zmdlogs hits --against-hit prints text lines alone (no --same-listing, --against, --json or --listed)");
    // --layers: an owner given by its name ("Liino:wpn_lance_0014.atk"): its id (clockview.ts kitBuffKey).
    const layers = values.layers !== undefined ? { layers: kitBuffKey(data(), values.layers) } : {};
    if (values.layers !== undefined && (values.json || values.against.length || sameAt !== undefined || againstHit !== undefined)) throw new Error("zmdlogs hits --layers prints text lines alone (no --json, --against, --same-listing or --against-hit)");
    if (values.targets && (values.json || values.against.length || sameAt !== undefined || againstHit !== undefined || values.layers !== undefined)) throw new Error("zmdlogs hits --targets prints text lines alone (no --json, --against, --same-listing, --against-hit or --layers)");
    if (values["by-cast"] && values.layers === undefined) throw new Error("zmdlogs hits --by-cast goes with --layers <owner:id>");
    return hitsReport(data, selection, { targets: values.targets, ...layers, byCast: values["by-cast"] === true, workers: values.workers, ...(values.kind !== undefined ? { kind: values.kind } : {}), operators, ...event, ...window, json: values.json, reading, zones: values.zones, cache: !values["no-cache"], assume, against, ...(sameAt !== undefined ? { sameListing: sameAt } : {}), ...(againstHit !== undefined ? { againstHit } : {}), ...(values.listed !== undefined ? { listed: new RegExp(values.listed) } : {}), ...(atBreaks !== undefined ? { atBreaks } : {}), progress });
  },
});

export default hits;
