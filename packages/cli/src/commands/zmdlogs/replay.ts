// `efsim zmdlogs replay`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.

import { kitBuffKey, devFixtures, operatorNamed, readDevFixture, replayReport, windowPressesJson, spSummaryView } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

const replay = subcommand({
  name: "replay",
  replaying: true,
  usage: `  efsim zmdlogs replay <fixture>        The replay in time order: its landings with the logged hit each stands for
                                          (or "replay only"), logged hits without a landing and why, casts it
                                          couldn't make or made without the log, its Stagger windows
                [--kit-buff owner:id[@op]] Also a kit buff's windows at an operator (default its owner; repeatable),
                                          each saying which window it refreshes (the log keeps a refreshed run's since)
                [--against-lanes]         With --kit-buff: at the end, each logged run's since beside the replay's
                                          nearest window start (chains only) and the offset, unpaired ones on each
                                          side, the median offset: a kit trigger fix's check
                [--trace-buff owner:id]   Each change of a kit buff's expiry and the step that made it (a cast, a
                                          pause or stop, the log's Stagger steps; repeatable)
                [--trace-buff status:<s>] The same for an enemy status (corrosion, electrification, vulnerable, a
                                          physical status, infliction: its element and stacks by appliers;
                                          status:* every one), keyed by status and applier (a moved
                                          application is a hold), with the log's runs of it (LANE)
                [--trace-trigger owner:id] Each firing of a kit trigger (owner:id, or the id alone for any owner:
                                          suit_phy01.proc), its ready frame, and each shift of it with the step
                                          that made it (a stop, a hidden hold: a world clock's cooldown); repeatable
                [--against-starts <regex>] With --trace-trigger: at the end, each firing beside the nearest of the
                                          log's distinct starts (since) of the matching game buff from the trigger's
                                          owner (±400 ms, each once), the unpaired on both sides, the replay's SP
                                          before each firing: how many times did the log apply it?
                [--trace-stack owner:stack] Each change of a kit stack's value (efsim kit <operator> lists its
                                          stacks: a bank, a counter) and the step that made it; repeatable
                [--windows <operator>]    An operator's combo windows (WINDOW): what opened or refreshed each, when
                                          and by what (an infliction, a status), an event its cooldown kept out,
                                          each end (used by a press, ran out, its buff's end), its combos' ready
                                          frames, and each press with the window it found; repeatable. With
                                          --json, --all or several fixtures: each press as a JSON line
                                          (WindowPress: its window, opener, element, logged press), one operator
                [--stops]                 The slow-downs the replay's timeline applied (STOP), against the stop list
                                          the log tools build for its casts: where they differ, the list isn't the
                                          engine's
                [--targets]               In a fight read per target: each LAND line's target ([T<n>], [shielded]
                                          for the shielded slug, + the others it reached), then the replay passes
                                          and per pass its landing-target entries no landing took (a landing that
                                          vanished: a kit hit's \`if\` on that target)
                [--sp]                    The team's SP (SP lines): each grant with its operator and source (a hit,
                                          a kit trigger, a dodge: TimelineState.spGained) and each cast's spend,
                                          the SP after; TOPUP lines (always) the logged casts the replay's own SP
                                          couldn't pay, by how much
                [--sp --summary]          Over fixtures (ids) or --all instead: per fight, the TOPUP casts and the
                                          SP they lacked, and a total line
                [--energy]                Ultimate energy (ENERGY lines): each grant with its operator and source
                                          (the team's natural SP spent, its own hits, a kit trigger:
                                          TimelineState.energyGained), the bar after and what a full bar lost; each
                                          grant a block dropped (an ultimate's block, a blocksEnergy buff: which);
                                          each spend (an ultimate's, "short by" where the bar lacked its cost; a kit
                                          action emptying the bar)
                [--assume <id>=<reading>] Under another reading of an open assumption, as check's
                [--from s] [--to s]       Only this window; --operator: only these operators
`,
  // --all, --json as zmdlogs' shared ones (other views read them too).
  options: { "against-lanes": { type: "boolean", default: false }, "against-starts": { type: "string" }, all: { type: "boolean", default: false }, from: { type: "string" }, json: { type: "boolean", default: false }, "kit-buff": { type: "string", multiple: true, default: [] }, energy: { type: "boolean", default: false }, sp: { type: "boolean", default: false }, stops: { type: "boolean", default: false }, summary: { type: "boolean", default: false }, targets: { type: "boolean", default: false }, to: { type: "string" }, "trace-buff": { type: "string", multiple: true, default: [] }, "trace-stack": { type: "string", multiple: true, default: [] }, "trace-trigger": { type: "string", multiple: true, default: [] }, windows: { type: "string", multiple: true, default: [] } },
  run: ({ values, args, data, assume, operators, progress }) => {
    const [arg] = args;
    // `--trace-stack owner:stack`, the owner by id or name.
    const stackSpec = (x: string) => {
      const i = x.lastIndexOf(":");
      if (i <= 0) throw new Error(`--trace-stack ${x}: takes owner:stack (efsim kit <operator> lists its stacks)`);
      return `${operatorNamed(data(), x.slice(0, i))}:${x.slice(i + 1)}`;
    };
    const seconds = (v: string | undefined, name: "from" | "to") => {
      if (v === undefined) return {};
      const x = Number(v);
      if (!Number.isFinite(x)) throw new Error(`--${name} takes seconds`);
      return { [name]: x * 1000 };
    };
    if (values.summary) {
      // Round 34 (the round-36-stage report point 4): the SP a change left short, summed per fight over several logs.
      if (!values.sp) throw new Error("zmdlogs replay --summary goes with --sp (per fight, the TOPUP casts and the SP they lacked)");
      const named = args;
      if (!named.length && !values.all) throw new Error("zmdlogs replay --sp --summary takes fixtures (ids such as 6339) or --all (every verified and pending development log; --operator op, --assume id=reading)");
      if (named.length && values.all) throw new Error("zmdlogs replay --sp --summary: fixtures or --all, not both");
      return spSummaryView(data(), devFixtures(named.length ? { ids: named } : {}), { operators, assume, progress });
    }
    // Round 36 of the friction rounds (the round-38-window-element report point 1): each press as a record, over logs.
    if (values.windows.length && (values.json || values.all || args.length > 1)) {
      if (values.windows.length > 1) throw new Error("zmdlogs replay --windows <operator> --json: one operator");
      if (args.length === 0 && !values.all) throw new Error("zmdlogs replay --windows <operator> --json: name fixtures or --all");
      if (args.length > 0 && values.all) throw new Error("zmdlogs replay --windows --json: fixtures or --all, not both");
      return windowPressesJson(data(), devFixtures(args.length > 0 ? { ids: args } : {}), operatorNamed(data(), values.windows[0] ?? ""), { assume, progress });
    }
    if (args.length !== 1 || !arg) throw new Error(`zmdlogs replay takes one fixture file (--from s, --to s, --operator op, --kit-buff owner:id[@op], --assume id=reading)`);
    const filter = { ...seconds(values.from, "from"), ...seconds(values.to, "to"), operators };
    const fx = readDevFixture(arg);
    // An owner given by its name ("Zhuang Fangyi:suit_expend_spell01.spell_dmg"): its id (clockview.ts kitBuffKey).
    const keyed = (xs: readonly string[]) => xs.map((x) => kitBuffKey(data(), x));
    if (values["against-starts"] !== undefined && !values["trace-trigger"].length) throw new Error("zmdlogs replay --against-starts <regex> goes with --trace-trigger <owner:id> (the trigger whose firings make the game buff)");
    return replayReport(data(), fx, { ...filter, ...(values["against-starts"] !== undefined ? { againstStarts: new RegExp(values["against-starts"]) } : {}), buffs: keyed(values["kit-buff"]), trace: [...keyed(values["trace-buff"]), ...values["trace-trigger"].map((x) => `trigger:${x}`), ...values["trace-stack"].map((x) => `stack:${stackSpec(x)}`)], assume, stops: values.stops, sp: values.sp, energy: values.energy, againstLanes: values["against-lanes"], windows: values.windows.map((o) => operatorNamed(data(), o)), targets: values.targets });
  },
});

export default replay;
