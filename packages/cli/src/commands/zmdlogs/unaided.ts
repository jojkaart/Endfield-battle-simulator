// `efsim zmdlogs unaided`: the unaided simulation of logged fights (round 65, agent A; packages/logs/src/unaided.ts):
// the logged presses played as a simulation's rotation, each no earlier than its logged frame, everything else the
// engine's; per fight the presses its gates held or dropped and the damage against the log's, over several fights per
// operator beside the log check's own bias (measure's kept bias records, nothing replayed for them).

import { biasPct, byHitLines, byHitRows, chainOffsetLines, chainPairLines, chainPairs, devFixtures, kitBuffKey, runMoveLines, triggerPairLines, unaidedStaggerLines, unaidedStaggerRows, type UnaidedStaggerFight, unaidedElementLines, unaidedElementRows, unaidedHitStateLines, unaidedHitStateRows, unaidedStateLines, unaidedStateRows, unaidedTriggerPairs, type UnaidedElementRow, type UnaidedHitStateRow, type TriggerPair, type UnaidedStateRow, forcedTeammateCounts, keptElsewhere, keptUnaided, keptUnaidedLine, logBuffReplay, operatorNamed, teammateSteps, unaidedAgainstLines, simOpenerLines, unaidedLockLines, unaidedWindowLines, UNAIDED_HOLDS, unaidedFightLines, unaidedHitLines, unaidedHitRows, unaidedHoldsLines, unaidedOperatorLines, unaidedAb, unaidedAbLines, unaidedRun, type LogFixture, type UnaidedHolds, type UnaidedRun } from "@efsim/logs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FPS, type GameData } from "@efsim/engine";
import { measuredRecords } from "../../measured.ts";
import { parseAssume } from "../../assume.ts";
import { subcommand } from "./subcommand.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../..");

/** The development logs a run reads: the fixtures named or --all, those with every --operator. */
function selected(args: readonly string[], all: boolean, operators: readonly string[]) {
  if (!args.length && !all) throw new Error("zmdlogs unaided takes fixtures (ids such as 3f78) or --all");
  if (args.length && all) throw new Error("zmdlogs unaided: fixtures or --all, not both");
  return devFixtures(args.length ? { ids: [...args] } : {}).filter((d) => !operators.length || d.fx.team.some((b) => operators.includes(b.operator)));
}

/** `--replay`'s fixture ids (repeatable, comma-separated). */
const replayIds = (replay: readonly string[]) => replay.flatMap((r) => r.split(",")).map((r) => r.trim()).filter(Boolean);

/**
 * The files of the fights `--replay` names (replayed at this code, the rest read from --kept-from's runs): each one
 * of the run's selection, and only with --kept-from (round 71, the round-70-unaided-variants report point 4).
 */
function replayFiles(logs: readonly { readonly file: string; readonly short: string; readonly id: string }[], replay: readonly string[], keptFrom: string | undefined): Set<string> {
  const ids = replayIds(replay);
  if (!ids.length) return new Set();
  if (keptFrom === undefined) throw new Error("zmdlogs unaided --replay goes with --kept-from <ref> (the rest of the fights as that commit's kept runs)");
  const out = new Set<string>();
  for (const id of ids) {
    const hit = logs.filter((d) => d.short === id || d.id.startsWith(id));
    if (hit.length !== 1) throw new Error(`zmdlogs unaided --replay ${id}: ${hit.length ? "names several of the run's fights" : "not one of the run's fights (name it, or --all)"}`);
    out.add((hit[0] as (typeof hit)[number]).file);
  }
  return out;
}

/** The variant `--against…` names: readings run here, or code (a diff, an edits file, a constant) run in a copy. */
type Variant = { readonly kind: "reading"; readonly label: string; readonly readings: Readonly<Record<string, string>> } | { readonly kind: "code"; readonly label: string };

/**
 * What `--against` names: readings (`<id>=<r>`, repeatable: the variant run here) or one commit (`<ref>`: the runs
 * measure kept there, unaidedAgainstLines), never both.
 */
function againstOf(against: readonly string[]): { readonly readings: string[]; readonly ref?: string } {
  const readings = against.filter((a) => a.includes("="));
  const refs = against.filter((a) => !a.includes("="));
  if (refs.length > 1 || (refs.length && readings.length)) throw new Error("zmdlogs unaided --against takes readings (<id>=<r>, repeatable) or one commit (<ref>: its kept runs), not both");
  return { readings, ...(refs[0] !== undefined ? { ref: refs[0] } : {}) };
}

/** What the --against options name as a variant, or null; a reading and code at once are refused (one kind a run). */
function variantOf(data: GameData, values: { readonly against: string[]; readonly "against-patch": string[]; readonly "against-edits": string[]; readonly "against-set": string[] }): Variant | null {
  const { readings } = againstOf(values.against);
  const code = [...values["against-patch"].map((p) => `--against-patch ${p}`), ...values["against-edits"].map((p) => `--against-edits ${p}`), ...values["against-set"].map((p) => `--against-set ${p}`)];
  if (values.against.length && code.length) throw new Error("zmdlogs unaided: --against (a reading or a commit) or --against-patch/-edits/-set (code), not both: one kind a run");
  if (readings.length) return { kind: "reading", label: readings.join(", "), readings: parseAssume(data, readings) };
  return code.length ? { kind: "code", label: code.join(", ") } : null;
}

/** The fights' unaided runs under these readings, in-process (a reading's side of --against). */
function readingRuns(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], assume: Readonly<Record<string, string>>, strict: boolean, holds: UnaidedHolds, progress: (line: string) => void): UnaidedRun[] {
  return logs.map(({ short, fx }, i) => {
    progress(`unaided --against: ${short} (${i + 1}/${logs.length})`);
    return unaidedRun(data, short, fx, { assume, topUp: !strict, holds });
  });
}

/** The fights' unaided runs at the working tree with the code variant (scripts/unaided-at.ts: a copy under scratch/at/, removed after). */
function codeRuns(shorts: readonly string[], values: { readonly "against-patch": string[]; readonly "against-edits": string[]; readonly "against-set": string[]; readonly strict: boolean }, assume: Readonly<Record<string, string>>, holds: UnaidedHolds, progress: (line: string) => void): UnaidedRun[] {
  const own = [...values["against-patch"].flatMap((p) => ["--patch", resolve(p)]), ...values["against-edits"].flatMap((p) => ["--edits", resolve(p)]), ...values["against-set"].flatMap((p) => ["--set", p])];
  const rest = [...shorts, ...Object.entries(assume).flatMap(([k, v]) => ["--assume", `${k}=${v}`]), "--holds", holds, ...(values.strict ? ["--strict"] : [])];
  progress(`unaided --against: the variant's ${shorts.length} fight(s) in a copy of the working tree (scripts/unaided-at.ts)`);
  const r = spawnSync(process.execPath, [join(ROOT, "scripts", "unaided-at.ts"), ...own, "--", ...rest], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "inherit"] });
  if (r.status !== 0) throw new Error(`zmdlogs unaided --against: scripts/unaided-at.ts failed (exit ${r.status}): its lines above`);
  return r.stdout.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as UnaidedRun);
}

export default subcommand({
  name: "unaided",
  replaying: true,
  usage: `  efsim zmdlogs unaided <fixture…|--all>  The unaided simulation of logged fights: the presses the log check's
                                          replay made, played as a rotation (each no earlier than its logged frame,
                                          per operator in order, the attack input's chain presses before a logged
                                          step), everything else the engine's (cooldowns, SP, energy, combo windows
                                          and their queue, cast locks, buffs, expected crits, teammates' own
                                          attacks); per fight and operator the damage against the log's, the
                                          presses a gate held (and how long) or dropped by gate (cooldown, lock, sp,
                                          energy, window, queue, control, other), the presses' drift; over several
                                          fights per operator the mean, median and mean |error|, per damage kind,
                                          and the log check's mean bias in the same fights beside it (measure's
                                          kept bias records: --kept-from's, else this code's, else the nearest
                                          commit's; seconds per log, --all under the lock in the background);
                                          beside each teammate line of a replayed fight the forced run's count
                                          (teammatesteps.ts: the log's presses at their frames, the model's steps
                                          against the log's in the log's free time), under it the logged teammate
                                          casts by skill (the top three by damage, the simulation's count of the
                                          same skill beside, "never as a teammate" where it cast none:
                                          UnaidedRun.teammateSkills), the held combos by what opened the
                                          check's window (openerClass), those behind an older icon by whether the
                                          check pressed past the same icon there (the combo-queue reading's
                                          question), had it on the same frame, or only the simulation had it
                                          (UnaidedPress.ahead), and per skill the presses its kit's
                                          \`available\` held or dropped, by the failed part (UnaidedPress.unavailable;
                                          a run kept before round 71 carries none)
                [--operator <op>[,<op>…]] [--presses] [--json]  Only these operators (repeatable) / each held or dropped press with
                                          its gate in words / each fight's record as a JSON line (UnaidedRun)
                [--fights]                With several fights: each fight's lines too
                [--account]               Each fight's account whole. Its short form is always printed: how many of the
                                          log's presses were played as logged and the damage that landed, then what
                                          didn't land or wasn't played, or was played late, as another attack or
                                          though the simulator thinks it wasn't possible, with why (ReplayAccount)
                [--check-from <ref>]      The log check's bias from the records measure kept at that commit
                [--kept-from <ref>] [--fresh]  The runs measure kept at that commit's code (\`measure --unaided\`;
                                          nothing replayed, no lock; a log it kept none for is left out); without
                                          it the runs kept at this code are read and the rest replayed (--fresh:
                                          every log replayed). Not with --hits or several --holds
                [--kept-from <ref> --replay <id>[,<id>…]]  These fights replayed at this code, the rest as
                                          <ref>'s kept runs: a whole-set number after a change whose reach is a
                                          known few fights (outside the lock with ten or fewer), valid only where
                                          the change reaches none of the rest; the output's first line says so
                [--hits [--from s] [--to s]]  One fixture: per logged hit (of --operator, in the window) the log
                                          check's landing and the unaided run's nearest landing of the same skill
                                          and hit (s, value), the zones and the modifiers only one side has (or at
                                          another value), then the modifiers by how many hits each side lacks them
                                          at (--json: a record each, UnaidedHitRow)
                [--windows <op>]          One fixture: the operator's combo windows in the simulation (the openings
                                          its states showed at the presses), and per combo a window or the queue
                                          held or dropped: its fate, the log check's window (stretch, the opening
                                          it read), the simulation's window at its frame, and the check's opener
                                          followed back in the simulation, press by press (--json: a record each,
                                          UnaidedWindowCombo)
                [--windows <op>[,<op>…]|all --summary [--list]]  Over the fights (kept runs serve: --kept-from,
                                          seconds): per operator the combos held or dropped shut where an event
                                          opened the check's window, late openers counted: the same event later
                                          (median s), a different one first, only an earlier one, or none within
                                          10 s and whose events the check's were (UnaidedPress.simOpener; --list
                                          each; --json: a record each)
                [--holds <h>[,<h>…]]    The log's clock holds the simulation applies: none; pauses (the default:
                                          the fixture's whole-game pauses, every clock held); hidden (the pauses and
                                          the log check's hidden holds on the world's clock, engine assumption
                                          hidden-holds' placement: a simulation makes none). Several: every fight
                                          run under each (one replay), the per-operator mean errors side by side
                [--strict]                Drop an ultimate whose energy (or a press whose SP) the simulation lacks
                                          by its operator's next press; by default it is topped up at its logged
                                          frame and counted (the gate's "topped up (n short)"), so one short bar
                                          doesn't take the ultimate's damage and what it enables with it
                [--against <id>=<r>[,…]] [--against-patch <diff>] [--against-edits <file>] [--against-set <file>:<CONST>=<v>]
                                          The same fights under a reading (in-process) or a code variant (the working
                                          tree with the diff, the edits file or the constant, in a copy under
                                          scratch/at/ removed after: scripts/unaided-at.ts) beside the plain runs
                                          (--kept-from's or this code's): per fight the error before → after, per
                                          operator mean, median and mean |·| before → after, the presses held and
                                          dropped by gate, the presses whose start or gate moved (--presses lists
                                          them; --json: one UnaidedAb record, packages/logs unaidedab.ts). One kind
                                          a run (several --against-patch/-edits/-set: all applied together)
                [--locks [--top n]]       The cast-lock holds (gate lock) as roots (the previous press on time, this
                                          one judged from its logged frame) and drift: the roots by kind, the
                                          placement's apart (a shared key's choice, a cast opened beside its key's
                                          running one: UnaidedPress placedBy, sharedKey, split; a shared key's
                                          roots split by whether another of its key's skills would have started
                                          on time from the same state, otherFits: only those a placement lead),
                                          every hold by its
                                          run's root, per operator, the top n (25) root pairs with the log's gap and
                                          the simulation's (unaidedlocks.ts; with --kept-from, seconds, no lock)
                [--by-hit [--top n]]      Fewer hits or weaker hits: the damage gap (simulated − logged) over the fights
                                          and per operator split exactly in count (the simulation's landings less the
                                          check's, at the check's value a hit), value (its landings at their value
                                          less the check's) and check (the check's own error and the logged hits no
                                          landing takes), then the top n (25) landing keys by gap with both sides'
                                          counts and values a hit (unaidedbyhit.ts, from UnaidedRun.byHit: with
                                          --kept-from, seconds, no lock; --json: a record per key, ByHitRow)
                [--chain-pairs [--through-skill] [--list]]  The logged consecutive basic presses by the second's
                                          gap against the first's chain window and action, by what it was (the next
                                          step, the same step, a chain head, another basic); --through-skill: basic →
                                          skill → basic, the gap from the skill against its exclusive end + 30 and
                                          its action, by its keepsChain; --list each pair (--json: a record each,
                                          its window's frames and offset too)
                [--chain-pairs --offsets]  The next chain steps by their gap less the window's first frame (each
                                          offset from −4 to +4), over every operator, per operator and pair of
                                          steps: a window off by a constant, or a grain every operator shares
                [--against <ref>]         (A commit, no "=": an <id>=<r> is a reading's variant, above.)
                                          The runs measure kept at <ref> (\`measure --at <ref> --unaided\`) against
                                          these (--kept-from's or this code's): the fights' mean error, the lock
                                          holds and gates at each, each fight whose error moved (--top n, 20), each
                                          operator whose mean moved; and, here and after a variant's, the landings
                                          only one side has or both have at another value (runLandingMoves): one fight,
                                          each of the largest with its frame, "past the fight's end" where the other
                                          side lands it after the log ends; several, by landing key
                [--stack <owner:stack> | --kit-buff <owner:id>] [--diff]  Per press of the owner (--operator: of
                                          these), the kit stack's value (the kit buff's layers and time left) the
                                          frame before its logged press in the log check's replay and at its start
                                          in the simulation, DIFF where they part (--diff: those alone; --json: a
                                          record each, UnaidedStateRow; unaidedstate.ts; a replay and a simulation
                                          a fight)
                [--stack|--kit-buff … --at-hits <regex>]  Per landing whose skillId:hitId matches (the owner's, or
                                          --operator's) on both sides, the value the frame before it landed (what a
                                          consuming hit read: \`--stack chr_0016_laevat:melting_flame --at-hits
                                          'normal_skill.*:.*extra'\`), then per side the landings by value (--json:
                                          a record each, UnaidedHitStateRow)
                [--element <element>]     Both sides' status events of one element (inflictions, consumptions,
                                          reactions with their level, bursts) in time order, per side a count by
                                          kind (--json: a record each, UnaidedElementRow)
                [--stagger] [--diff]      Per press the enemy's Stagger bar: the log's last listed one (and whether
                                          the check's replay has it Staggered) against the simulation's at the
                                          press's start (Staggered, inside a boss's break phase), DIFF where they
                                          part (--diff: those alone); per fight and over the fights each side's
                                          spans of Staggered landings and their share of its damage (--json: a
                                          record a fight, UnaidedStaggerFight)
                [--trigger <owner:trigger>] [--within s] [--list]  A kit trigger's firings in the check's replay and
                                          the simulation, paired nearest first within s (1); each unpaired one
                                          classed by the other side's refusal of the trigger near it (its reason and
                                          condition) or "no event"; per fight and over the fights the count per
                                          class (--list: each unpaired firing; --json: a record each, TriggerPair)
`,
  options: {
    account: { type: "boolean", default: false },
    presses: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    fights: { type: "boolean", default: false },
    "check-from": { type: "string" },
    "kept-from": { type: "string" },
    fresh: { type: "boolean", default: false },
    strict: { type: "boolean", default: false },
    holds: { type: "string" },
    hits: { type: "boolean", default: false },
    // As `zmdlogs replay --windows` declares it (one name, the options are parsed together); this view takes one.
    windows: { type: "string", multiple: true, default: [] },
    summary: { type: "boolean", default: false },
    from: { type: "string" },
    to: { type: "string" },
    // `<id>=<r>` (repeatable: a reading's variant) or one `<ref>` (the runs measure kept there): againstOf.
    against: { type: "string", multiple: true, default: [] },
    "against-patch": { type: "string", multiple: true, default: [] },
    "against-edits": { type: "string", multiple: true, default: [] },
    "against-set": { type: "string", multiple: true, default: [] },
    locks: { type: "boolean", default: false },
    "by-hit": { type: "boolean", default: false },
    "chain-pairs": { type: "boolean", default: false },
    "through-skill": { type: "boolean", default: false },
    offsets: { type: "boolean", default: false },
    list: { type: "boolean", default: false },
    top: { type: "string" },
    stack: { type: "string" },
    "kit-buff": { type: "string" },
    diff: { type: "boolean", default: false },
    stagger: { type: "boolean", default: false },
    trigger: { type: "string" },
    within: { type: "string" },
    replay: { type: "string", multiple: true, default: [] },
    "at-hits": { type: "string" },
    element: { type: "string" },
  },
  // Round 68 (the round-67-teammates report point 3): the runs measure --unaided kept (keptUnaided) replay nothing.
  replays: async ({ values, args, assume, operators, selection }) => {
    const files = selected(args, selection.all === true, operators).map((d) => d.file);
    if (values.hits || (values.holds ?? "").includes(",") || values.stack !== undefined || values["kit-buff"] !== undefined || values.trigger !== undefined || values.element !== undefined || values.stagger) return files.length;
    // --against <id>=<r> and --against-patch/-edits/-set: the variant side replays every fight (a code variant in its
    // copy), beside the plain side; --against <ref> reads that commit's kept runs.
    const variant = againstOf(values.against).readings.length + values["against-patch"].length + values["against-edits"].length + values["against-set"].length > 0 ? files.length : 0;
    if (values["kept-from"] !== undefined) return variant + replayIds(values.replay).length;
    if (variant) return variant + (values.fresh ? files.length : keptUnaided(files, assume, { holds: values.holds, strict: values.strict }).missing.length);
    return values.fresh ? files.length : keptUnaided(files, assume, { holds: values.holds, strict: values.strict }).missing.length;
  },
  run: async ({ values, args, data, assume, operators, selection, progress }) => {
    let logs = selected(args, selection.all === true, operators);
    if (values.fresh && values["kept-from"] !== undefined) throw new Error("zmdlogs unaided: --fresh or --kept-from, not both");
    if ((values.from !== undefined || values.to !== undefined) && !values.hits) throw new Error("zmdlogs unaided --from and --to go with --hits");
    const holdsList = (values.holds ?? "pauses").split(",").map((h) => h.trim()) as UnaidedHolds[];
    for (const h of holdsList) if (!UNAIDED_HOLDS.includes(h)) throw new Error(`zmdlogs unaided --holds takes ${UNAIDED_HOLDS.join(", ")} (comma-separated for several), not ${h}`);
    if (holdsList.length > 1 && (values.hits || values.json || values.fights || values.presses)) throw new Error("zmdlogs unaided --holds with several values prints the per-operator table alone (no --hits, --json, --fights or --presses)");
    const holds = holdsList[0] as UnaidedHolds;
    // Round 70 (the round-69-cast-locks report point 2): the chain and lock questions over the runs' presses.
    // Round 70 (the round-69-fire-chains report points 1 and 2): the simulation's state and a trigger's firings per press.
    const states = [values.stack !== undefined && "--stack", values["kit-buff"] !== undefined && "--kit-buff", values.trigger !== undefined && "--trigger", values.element !== undefined && "--element", values.stagger && "--stagger"].filter((q): q is string => typeof q === "string");
    if (values["at-hits"] !== undefined && values.stack === undefined && values["kit-buff"] === undefined) throw new Error("zmdlogs unaided --at-hits goes with --stack or --kit-buff");
    if (values["at-hits"] !== undefined && values.diff) throw new Error("zmdlogs unaided --at-hits prints every landing (--diff goes with the per-press rows)");
    // `--against <ref>` (A's: the kept runs there) and a variant (B's: `--against <id>=<r>`, --against-patch/-edits/-set)
    // are questions of their own: one a run.
    const againstRef = againstOf(values.against).ref;
    const variant = variantOf(data(), values);
    const questions = [values.locks && "--locks", values["by-hit"] && "--by-hit", values["chain-pairs"] && "--chain-pairs", againstRef !== undefined && "--against <ref>", variant && "--against… (a variant)", ...states].filter((q): q is string => typeof q === "string");
    if (questions.length > 1) throw new Error(`zmdlogs unaided: one of ${questions.join(", ")}`);
    // A variant's --presses lists the presses it moved (unaidedAbLines); the other questions take none.
    if (questions.length && (values.hits || (values.windows as string[]).length || holdsList.length > 1 || values.fights || (values.presses && !variant))) throw new Error(`zmdlogs unaided ${questions[0]} reads the runs' presses over the fights: not with --hits, --windows, several --holds, --fights${variant ? "" : " or --presses"}`);
    if (states.length && (values["kept-from"] !== undefined || values.fresh)) throw new Error(`zmdlogs unaided ${states[0]} replays each fight (a kept run has no state): not with --kept-from or --fresh`);
    if (values.offsets && (!values["chain-pairs"] || values["through-skill"] || values.list || values.json)) throw new Error("zmdlogs unaided --offsets goes with --chain-pairs alone (--json's rows carry each pair's offset)");
    if (values["through-skill"] && !values["chain-pairs"]) throw new Error("zmdlogs unaided --through-skill goes with --chain-pairs");
    if (values.summary && !(values.windows as string[]).length) throw new Error("zmdlogs unaided --summary goes with --windows <op>[,<op>…] or --windows all");
    if (values.list && !values["chain-pairs"] && values.trigger === undefined && !values.summary) throw new Error("zmdlogs unaided --list goes with --chain-pairs, --trigger or --windows … --summary");
    if (values.diff && values.stack === undefined && values["kit-buff"] === undefined && !values.stagger) throw new Error("zmdlogs unaided --diff goes with --stack or --kit-buff, or --stagger");
    if (values.within !== undefined && values.trigger === undefined) throw new Error("zmdlogs unaided --within goes with --trigger");
    const readings = Object.keys(assume).length ? { assume } : {};
    // Round 71 (the round-70-unaided-views report point 6): unaided-stack.ts's --consumer/--hit and --element as the view's.
    if (values.element !== undefined) {
      const rows: UnaidedElementRow[] = [];
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --element: ${short} (${++k}/${logs.length})`);
        rows.push(...unaidedElementRows(data(), short, fx, values.element, { ...readings, topUp: !values.strict, holds }));
      }
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedElementLines(data(), rows, values.element).join("\n");
    }
    if (values.stagger) {
      const fights: UnaidedStaggerFight[] = [];
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --stagger: ${short} (${++k}/${logs.length})`);
        const f = fx.severalTargets ? null : unaidedStaggerRows(data(), short, fx, { ...readings, topUp: !values.strict, holds, operators });
        if (f) fights.push(f);
        else progress(`unaided --stagger: ${short} left out (${fx.severalTargets ? "several targets" : "no Stagger bar"})`);
      }
      return values.json ? fights.map((f) => JSON.stringify(f)).join("\n") : unaidedStaggerLines(data(), fights, { diff: values.diff }).join("\n");
    }
    if ((values.stack !== undefined || values["kit-buff"] !== undefined) && values["at-hits"] !== undefined) {
      const q = values.stack !== undefined ? { stack: kitBuffKey(data(), values.stack) } : { kitBuff: kitBuffKey(data(), values["kit-buff"] as string) };
      const re = new RegExp(values["at-hits"]);
      const rows: UnaidedHitStateRow[] = [];
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided ${states[0]} --at-hits: ${short} (${++k}/${logs.length})`);
        rows.push(...unaidedHitStateRows(data(), short, fx, q, re, { ...readings, topUp: !values.strict, holds, operators }));
      }
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedHitStateLines(data(), rows).join("\n");
    }
    if (values.stack !== undefined || values["kit-buff"] !== undefined) {
      const q = values.stack !== undefined ? { stack: kitBuffKey(data(), values.stack) } : { kitBuff: kitBuffKey(data(), values["kit-buff"] as string) };
      const rows: UnaidedStateRow[] = [];
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided ${states[0]}: ${short} (${++k}/${logs.length})`);
        rows.push(...unaidedStateRows(data(), short, fx, q, { ...readings, topUp: !values.strict, holds, operators }));
      }
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedStateLines(data(), rows, { diff: values.diff }).join("\n");
    }
    if (values.trigger !== undefined) {
      const within = values.within === undefined ? 1 : Number(values.within);
      if (!(within >= 0)) throw new Error("zmdlogs unaided --within takes seconds");
      const pairs: TriggerPair[] = [];
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --trigger: ${short} (${++k}/${logs.length})`);
        pairs.push(...unaidedTriggerPairs(data(), short, fx, kitBuffKey(data(), values.trigger), { ...readings, topUp: !values.strict, holds, within: Math.round(within * FPS) }));
      }
      return values.json ? pairs.map((p) => JSON.stringify(p)).join("\n") : triggerPairLines(pairs, kitBuffKey(data(), values.trigger), { list: values.list, within: Math.round(within * FPS) }).join("\n");
    }
    if (values.top !== undefined && !values.locks && !values["by-hit"] && againstRef === undefined) throw new Error("zmdlogs unaided --top goes with --locks, --by-hit or --against <ref>");
    const top = values.top === undefined ? undefined : Number(values.top);
    if (top !== undefined && !(Number.isInteger(top) && top >= 0)) throw new Error("zmdlogs unaided --top takes a count");
    if ((values.locks || againstRef !== undefined) && values.json) throw new Error(`zmdlogs unaided ${questions[0]} prints lines (--json goes with --chain-pairs and --by-hit: a record each)`);
    if ((values["kept-from"] !== undefined || values.fresh) && (values.hits || holdsList.length > 1)) throw new Error("zmdlogs unaided --kept-from and --fresh read the plain runs: not with --hits or several --holds");

    // Round 66 (the round-65-unaided report point 4): one fight's hits, both engine landings side by side.
    if (values.hits) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all) throw new Error("zmdlogs unaided --hits takes one fixture (an id such as 3f78; --operator, --from s, --to s narrow it)");
      const ms = (v: string | undefined, what: string) => {
        if (v === undefined) return undefined;
        const x = Number(v);
        if (!Number.isFinite(x)) throw new Error(`zmdlogs unaided --${what} takes seconds`);
        return x * 1000;
      };
      const [from, to] = [ms(values.from, "from"), ms(values.to, "to")];
      progress(`unaided --hits: ${one.short}`);
      const rows = unaidedHitRows(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), operators, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}), topUp: !values.strict, holds });
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : unaidedHitLines(data(), rows).join("\n");
    }
    // Round 68 (the round-67-combo-windows report point 2): why the simulation itself shut a window, one fight.
    const windows = values.windows as string[];
    if (windows.length && !values.summary) {
      const one = logs[0];
      if (logs.length !== 1 || !one || selection.all || windows.length > 1) throw new Error("zmdlogs unaided --windows takes one fixture and one operator (an id such as 3f78; --windows Liino), or --summary over several");
      const watch = operatorNamed(data(), windows[0] as string);
      if (!one.fx.team.some((b) => b.operator === watch)) throw new Error(`zmdlogs unaided --windows: ${windows[0]} isn't in ${one.short}'s team`);
      progress(`unaided --windows: ${one.short}`);
      const run = unaidedRun(data(), one.short, one.fx, { ...(Object.keys(assume).length ? { assume } : {}), topUp: !values.strict, holds, watch });
      return values.json ? (run.windows?.combos ?? []).map((c) => JSON.stringify(c)).join("\n") : unaidedWindowLines(data(), run).join("\n");
    }
    if (holdsList.length > 1) {
      // Round 67: every fight under each hold choice, one replay each, the per-operator errors side by side.
      const by = new Map<UnaidedHolds, UnaidedRun[]>(holdsList.map((h) => [h, []]));
      let k = 0;
      for (const { short, fx } of logs) {
        progress(`unaided --holds ${holdsList.join(",")}: ${short} (${++k}/${logs.length})`);
        const replay = logBuffReplay(data(), fx, Object.keys(assume).length ? { assume } : {});
        for (const h of holdsList) by.get(h)?.push(unaidedRun(data(), short, fx, { ...(Object.keys(assume).length ? { assume } : {}), replay, topUp: !values.strict, holds: h }));
      }
      return unaidedHoldsLines(data(), by, { operators }).join("\n");
    }
    // The runs measure kept (measure --unaided): a commit's (--kept-from, the rest left out) or this code's (the rest replayed).
    const keptFrom = values["kept-from"];
    const { kept: keptRuns } = values.fresh ? { kept: new Map<string, UnaidedRun>() } : keptUnaided(logs.map((d) => d.file), assume, { holds, strict: values.strict, ...(keptFrom !== undefined ? { from: keptFrom } : {}) });
    if (!values.fresh && (keptRuns.size || keptFrom !== undefined)) progress(keptUnaidedLine(keptRuns.size, logs.length, keptFrom));
    // Round 71 (the round-70-unaided-variants report point 4): --replay's fights at this code, the rest as <ref> kept them.
    const replayed = replayFiles(logs, values.replay, keptFrom);
    const kept = new Map([...keptRuns].filter(([file]) => !replayed.has(file)));
    if (keptFrom !== undefined) logs = logs.filter((d) => kept.has(d.file) || replayed.has(d.file));
    const replayLine = replayed.size ? [`Replayed at this code (--replay): ${logs.filter((d) => replayed.has(d.file)).map((d) => d.short).join(", ")}; the other ${logs.length - replayed.size} fight(s) as at ${keptFrom}'s kept runs (the rest as at ${keptFrom}: valid only where the change reaches none of them)`] : [];
    const runs: UnaidedRun[] = [];
    let n = 0;
    for (const { file, short, fx } of logs) {
      // A kept run (measure's unaided job) carries no forced teammate count: its teammate lines go without one.
      const k = kept.get(file);
      if (k) {
        runs.push(k);
        continue;
      }
      progress(`unaided: ${short} (${++n}/${logs.length - kept.size})`);
      const readings = Object.keys(assume).length ? { assume } : {};
      const replay = logBuffReplay(data(), fx, readings);
      const run = unaidedRun(data(), short, fx, { ...readings, replay, topUp: !values.strict, holds });
      // Round 68 (the round-67-teammates report point 2): the teammate model's own count beside the run's, from the
      // forced run on the same replay (teammatesteps.ts; about a tenth more time).
      runs.push(variant || questions.length || values.summary ? run : { ...run, forcedTeammates: forcedTeammateCounts(teammateSteps(data(), short, fx, { ...readings, replay })) });
    }
    // Round 70 (the round-69-team-chains report point 1): the same fights under a reading or a code variant, paired.
    if (variant) {
      const after = variant.kind === "reading" ? readingRuns(data(), logs, { ...assume, ...variant.readings }, values.strict, holds, progress) : codeRuns(logs.map((d) => d.short), values, assume, holds, progress);
      const ab = unaidedAb(variant.label, runs, after);
      return values.json ? JSON.stringify(ab) : [...replayLine, ...unaidedAbLines(data(), ab, { presses: values.presses, operators }), ...runMoveLines(data(), runs, after, { operators })].join("\n");
    }
    if (values.summary) {
      const named = windows.flatMap((w) => w.split(",")).map((w) => w.trim()).filter(Boolean);
      const ops = named.includes("all") ? operators : named.map((w) => operatorNamed(data(), w));
      if (values.json) return runs.flatMap((r) => (r.several ? [] : r.presses.filter((p) => p.simOpener && (!ops.length || ops.includes(p.operator))).map((p) => JSON.stringify({ log: r.log, ...p })))).join("\n");
      return [...replayLine, ...simOpenerLines(data(), runs, { operators: ops, list: values.list })].join("\n");
    }
    if (values.locks) return [...replayLine, ...unaidedLockLines(data(), runs, { operators, ...(top !== undefined ? { top } : {}) })].join("\n");
    if (values["by-hit"]) return values.json ? byHitRows(runs, { operators }).map((r) => JSON.stringify(r)).join("\n") : [...replayLine, ...byHitLines(data(), runs, { operators, ...(top !== undefined ? { top } : {}) })].join("\n");
    if (values["chain-pairs"]) {
      const pairs = chainPairs(data(), runs, { throughSkill: values["through-skill"], operators });
      return values.json ? pairs.map((p) => JSON.stringify(p)).join("\n") : values.offsets ? [...replayLine, ...chainOffsetLines(data(), pairs)].join("\n") : [...replayLine, ...chainPairLines(data(), pairs, { throughSkill: values["through-skill"], list: values.list })].join("\n");
    }
    if (againstRef !== undefined) {
      const ref = againstRef;
      const base = keptUnaided(logs.map((d) => d.file), assume, { holds, strict: values.strict, from: ref });
      progress(keptUnaidedLine(base.kept.size, logs.length, ref));
      if (!base.kept.size) throw new Error(`zmdlogs unaided --against ${ref}: no unaided run kept at ${ref} (\`npm run measure -- --at ${ref} --unaided\` keeps them)`);
      return [...replayLine, ...unaidedAgainstLines(data(), [...base.kept.values()], runs, { labels: [ref, keptFrom ?? "this code"], operators, ...(top !== undefined ? { top } : {}) }), ...runMoveLines(data(), [...base.kept.values()], runs, { operators, ...(top !== undefined ? { top } : {}) })].join("\n");
    }
    if (values.json) return runs.map((r) => JSON.stringify(r)).join("\n");
    const fights = logs.length === 1 || values.fights ? runs.flatMap((r) => [...unaidedFightLines(data(), r, { presses: values.presses, account: values.account, operators }), ""]) : [];
    if (logs.length === 1) return fights.join("\n");
    // The log check's own per-operator bias in the same fights, from measure's kept records (no replay).
    const files = logs.map((d) => d.file);
    // --kept-from's commit first: a measure --unaided there kept its bias records too.
    const from = values["check-from"] ?? keptFrom ?? keptElsewhere("bias", files, assume)?.commit;
    const check = new Map<string, { mean: number; fights: number }>();
    if (from !== undefined) {
      const { kept, line } = measuredRecords("bias", files, assume, { keptFrom: from, rest: "left out" });
      const sums = new Map<string, number[]>();
      const runOf = new Map(logs.map((d, i) => [d.file, runs[i] as UnaidedRun]));
      for (const [file, rows] of kept) {
        if (runOf.get(file)?.several) continue;
        for (const row of rows) {
          const p = biasPct(row.all);
          if (p !== null) sums.set(row.operator, [...(sums.get(row.operator) ?? []), p]);
        }
      }
      for (const [op, xs] of sums) check.set(op, { mean: xs.reduce((a, b) => a + b, 0) / xs.length, fights: xs.length });
      // keptLine's shared "left out" form (round 70, the round-68-measure-lock report point 6), not a count of its own.
      if (line) progress(`unaided: the log check's ${line}`);
    } else progress("unaided: no kept bias records at this code or a recent commit (`npm run measure` keeps them): no check column");
    return [...replayLine, ...fights, ...unaidedOperatorLines(data(), runs, { check, operators })].join("\n");
  },
});
