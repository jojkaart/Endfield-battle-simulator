// efsim gamedata: BuffData / SkillData files as trees, and who names an id.

import { command, type Command } from "../command.ts";
import { inVersion, isSkillFileListed, keptVersions, newestVersion, readSkillFile } from "@efsim/data";
import { outputDiff } from "@efsim/logs";
import type { GameData } from "@efsim/engine";
import { enemyView, stageCensusView, stagesView } from "../enemyview.ts";
import { textView } from "../textview.ts";
import { gameDataDiff } from "../gamedatadiff.ts";
import { formatTagQuery, queriesNear, queriesOfTag, tagQueries } from "../gametags.ts";
import { curveView, eventHandlers, findActions, formatFound, formatHandlers, formatMentions, formatTargetedDilations, gamedataTree, heldFrames, noneFound, targetedDilations, whoMentions, type FindOptions } from "../gamedata.ts";

/** `gamedata dilations`: each skill's time-dilation actions and what the compiler made of them (RawSkillFile.dilations). */
function dilationsView(data: GameData, re: RegExp | undefined, dropped: boolean): string {
  const lines: string[] = [];
  const why = new Map<string, number>();
  for (const id of Object.keys(data.skills).sort()) {
    if ((re && !re.test(id)) || !isSkillFileListed(id)) continue;
    const file = readSkillFile(id);
    // The compiled slow-downs (SkillTiming.slowdowns) and the world frames each holds (heldFrames), by their frame.
    const slowdowns = data.skills[id]?.timing?.slowdowns ?? [];
    const held = heldFrames(slowdowns);
    // A dilation's compiled slow-down is the one carrying its index (SkillTiming.slowdowns' `n`: Rossi's combo_3 has two at frame 0).
    const holds = (n: number) => {
      const i = slowdowns.findIndex((x) => x.n === n);
      if (i < 0) return "";
      return ` (${slowdowns[i]?.scales.length} frames, lowest ×${Number(Math.min(...(slowdowns[i]?.scales ?? [1])).toPrecision(2))}, holds ${(held.each[i] as number).toFixed(1)} frames)`;
    };
    let shown = 0;
    for (const d of [...(file?.dilations ?? [])].sort((a, b) => a.frame - b.frame)) {
      if (d.compiled.startsWith("dropped")) why.set(d.compiled, (why.get(d.compiled) ?? 0) + 1);
      if (dropped && !d.compiled.startsWith("dropped")) continue;
      shown++;
      lines.push(`${id} frame ${d.frame}: ${d.type}${d.layer !== null ? ` layer ${d.layer}` : ""}${d.curve ? ` (${d.curve})` : ""}${d.priority !== null ? ` priority ${d.priority}` : ""}: ${d.compiled}${d.compiled === "slow-down" ? holds(d.n) : ""}`);
    }
    if (shown && !dropped && slowdowns.length > 1) lines.push(`${id}: its ${slowdowns.length} slow-downs hold ${held.together.toFixed(1)} frames together at the lowest scale (each alone ${held.each.map((x) => x.toFixed(1)).join(" + ")}; a path's ends and jumps can leave some out: pathSlowdowns)`);
  }
  return [...lines, `${lines.length} dilation(s)${why.size ? `; dropped: ${[...why].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${n} ${w.replace(/^dropped: /, "")}`).join("; ")}` : ""}`].join("\n");
}

const gamedataCommand: Command = command({
  name: "gamedata",
  usage: `  efsim gamedata tree <id>                A BuffData or SkillData file as an event → action → condition tree:
                                          presentation and defaults left out, value fields as "key k (default v)",
                                          known enums named (docs/game-data-format.md)
                [--grep <regex>] [--depth n]  Only matching lines (with their ancestors and subtrees); levels shown
                [--path <json path>]      Only the subtree there (a path as \`who\` prints it: .a.b[3].c); a list of
                                          nothing but presentation says "(presentation only, left out: …)"
                                          An id with no file of its own (an ability entity's: abilityentity_…): the
                                          actions that name it with their fields, and the skill each spawn runs
                [--version <v>]           The file as a kept game version has it (packages/data/versions.json; the
                                          pins cache's), for tree, who, find, handlers and curve (default: the newest)
                [--against <v>]           tree: the lines that differ between --version's file (the newest) and this
                                          version's ("- " only in <v>, "+ " only in the other): a patch's change to one
                                          buff, e.g. 1.7's countAsControlled in place of 1.6's tag check on the freezes
  efsim gamedata enemy <enemy id|fixture> An enemy's tables: its EnemyTable row (template, AI, born buffs), Max HP,
                                          ATK, DEF at the fight's level, resistances and rank, every stage naming it
                                          or its template with the stage's English name, description and features
                                          (I18nTextTable_EN: several targets, shields, phases are written there),
                                          the files naming it; a fixture adds its logged total ÷ Max HP; a stage
                                          with params, its candidate buffs by their blackboard keys (an inference);
                                          each modifier of the buffs it has from birth (its passive skills' too) with
                                          the loader that reads it, or NOT READ
  efsim gamedata stages --params <key|text>  Every stage whose paramList has that key or whose features name the
                                          text: its params (the keys the project reads marked) and those feature
                                          lines with the values filled in (Tower 21's atb against Tower 25's)
  efsim gamedata stages --census           Every development log's stage: its paramList keys by the reader that
                                          models them (stage team buff, status rules, stage SP, opening shield)
                                          or NOT READ, the stages with an unread key first (a refresh's first
                                          look; round 34)
  efsim gamedata text <operator|id>       Every fetched table's row keyed by an operator, weapon or skill id (or a key
                                          starting with it) or naming it, each text resolved to English
                                          (I18nTextTable_EN: skill, talent and potential descriptions; round 26)
  efsim gamedata who <id>                 Every BuffData / SkillData file that names a buff or skill id: the action
                                          around it (who creates, finishes or checks it), its buff event or frame,
                                          the checks before it; a number (a tag: who -- -438154626) its applyTags
                                          and tagQuery places, and the game's queries it is in
  efsim gamedata who <query>              What gives a tag of one of the game's queries (DisableNormalSkill: no battle
                                          skill under it), operator by operator: a skill on which frames and to
                                          whom, a buff and what creates it, behind which checks
  efsim gamedata find <type>              Every action of a type (a regex the whole short $type fits, its "Action"
                                          aside: HitStop, TimeDilation, Slow|Seal, .*Armor.*) in the BuffData /
                                          SkillData files: file, buff / ability event or frame, its own fields (no
                                          selectors), JSON path; finding none, what comes near
                [--file <regex>] [--folder BuffData|SkillData] [--enabled]  Only these files; not switched off (by
                                          its own isEnable false or a disabled action above it, which a line says)
                [--fields a,b]            Only these fields, a selector or list too, as JSON
                [--count <field>]         Instead: the census of one field's values over the actions found, "(absent)"
                                          counted too: a report's claim about the data checked in one command
                                          (\`find '^CreateBuffAction$' --count finishWithNextSkillIfNotInherited\`:
                                          every one true, round 52's false premise; round 54)
  efsim gamedata handlers <abilityEvent|buffEvent> <n>  Every handler of that event in the BuffData / SkillData
                                          files (an object whose abilityEvent or buffEvent is n: 1 a target's death),
                                          the action types under it that run and those switched off, ALL DISABLED
                                          where nothing runs: a mechanism's listeners across kits in one list
                [--file <regex>] [--folder BuffData|SkillData]  Only these files
  efsim gamedata dilations [<skill regex>]  The time-dilation actions (ultimate stops, TimeDilationAction) of
                                          every compiled skill's SkillData file and what the compiler made of each:
                                          a slow-down (its frames, lowest scale and the world frames it holds,
                                          Σ(1 − scale); a skill's several together at the lowest scale), a reset,
                                          or dropped and why (a layer other than the world's, an unknown curve,
                                          switched off); the dropped ones counted by why
                [--dropped]               Only the dropped ones
                [--targeted]              Instead: every enabled TimeDilationAction with effectTargets in BuffData
                                          and SkillData (any layer: hit-stops, the statuses' attacker freezes, the
                                          ultimates' self-dilations), counted by layer, one line each (file and
                                          path, layer, frames, curve, frames held and lowest scale, on whom:
                                          holder, source or context target, priority, slot, countAsControlled);
                                          the regex selects files; --folder BuffData|SkillData one folder
  efsim gamedata curve <id>               Each TimeDilationAction of a BuffData or SkillData file (any layer: an
                                          entity's own slow-down too) evaluated as the compiler reads its curve (its
                                          keys, Hermite, or a named one; a named one the compiler doesn't know from
                                          the inline keys beside it, marked so): length, mean scale, the owner's
                                          time it lets pass, its scale at a few points
                [--path <json path>]      Only the one there (as \`who\` and \`tree --path\` print paths)
                [--frame n]               When the owner's frame n (from the action's start) comes in real frames;
                                          repeatable
  efsim gamedata diff <version> <version> What a patch changes in the data the engine reads: two kept game
                                          versions' compiled data (packages/data/versions.json; loadGameData per
                                          version) section by section, key by key: added, removed, and each changed
                                          key's paths and values (docs/design/data.md#game-versions)
                [--buffs]                 Every listed BuffData file too, as the buff reader normalises it
                [--section <name>] [--top n]  Only that section, every key of it; else up to n keys a section (12)
`,
  options: { version: { type: "string" }, against: { type: "string" }, params: { type: "string" }, grep: { type: "string" }, depth: { type: "string" }, path: { type: "string" }, file: { type: "string" }, folder: { type: "string" }, enabled: { type: "boolean", default: false }, fields: { type: "string" }, count: { type: "string" }, dropped: { type: "boolean", default: false }, targeted: { type: "boolean", default: false }, census: { type: "boolean", default: false }, frame: { type: "string", multiple: true, default: [] }, buffs: { type: "boolean", default: false }, section: { type: "string" }, top: { type: "string" } },
  run: (ctx): string | Promise<string> => {
    const { values, args } = ctx;
    const [sub, id] = args;
    // A kept version's files (round 31, the round-32-control-end report point 3: 1.7's change to Tangtang's and Si's
    // freezes was found by a hand diff of two pins' JSON): --version reads them, tree --against compares two.
    if (values.version !== undefined || values.against !== undefined) {
      if (sub !== "tree" && sub !== "who" && sub !== "find" && sub !== "handlers" && sub !== "curve") throw new Error("--version and --against go with tree, who, find, handlers and curve");
      if (values.against !== undefined && sub !== "tree") throw new Error("--against goes with tree: gamedata tree <id> --against <version> [--version <version>]");
      const kept = keptVersions();
      for (const v of [values.version, values.against]) if (v !== undefined && !kept.includes(v)) throw new Error(`no kept game version ${v} (packages/data/versions.json keeps ${kept.join(", ")})`);
      const at = values.version ?? newestVersion();
      const run = (v: string): string | Promise<string> => inVersion(v, () => gamedataCommand.run({ ...ctx, values: { ...values, version: undefined, against: undefined } }));
      if (values.against === undefined) return `game ${at}:\n${String(run(at))}`;
      const [was, now] = [String(run(values.against)), String(run(at))];
      const lines = outputDiff(was, now);
      return [`${id}: game ${values.against} against ${at} ("- " only in ${values.against}, "+ " only in ${at}; the tree's lines, so a moved block shows on both sides)`, ...(lines.length ? lines : ["  (the same in both)"])].join("\n");
    }
    if (sub === "diff") {
      const other = args[2];
      if (args.length !== 3 || !id || !other) throw new Error("gamedata diff takes two kept game versions (packages/data/versions.json), e.g. gamedata diff 1.6 1.7");
      const top = values.top === undefined ? undefined : Number(values.top);
      if (top !== undefined && !(Number.isInteger(top) && top >= 1)) throw new Error("--top takes a whole number ≥ 1");
      return gameDataDiff(id, other, { buffs: values.buffs, ...(top !== undefined ? { top } : {}), ...(values.section !== undefined ? { only: values.section } : {}) });
    }
    if (sub === "dilations" && values.targeted) {
      if (values.folder !== undefined && values.folder !== "BuffData" && values.folder !== "SkillData") throw new Error("--folder takes BuffData or SkillData");
      return formatTargetedDilations(targetedDilations({ ...(id !== undefined ? { file: new RegExp(id) } : {}), ...(values.folder !== undefined ? { folder: values.folder } : {}) }));
    }
    if (sub === "dilations") return dilationsView(ctx.data(), id === undefined ? undefined : new RegExp(id), values.dropped);
    if (sub === "stages") {
      if (values.census && args.length === 1) return stageCensusView(ctx.data());
      if (values.params === undefined || args.length !== 1) throw new Error("gamedata stages takes --params <paramList key | feature text>, e.g. gamedata stages --params atb, or --census");
      return stagesView(values.params);
    }
    if (sub === "curve") {
      if (args.length !== 2 || !id) throw new Error("gamedata curve takes one BuffData or SkillData id (--path <json path>, --frame n…)");
      const frames = values.frame.map(Number);
      if (frames.some((x) => !(Number.isFinite(x) && x >= 0))) throw new Error("--frame takes a frame count ≥ 0");
      return curveView(id, { ...(values.path !== undefined ? { path: values.path } : {}), frames });
    }
    if (sub === "handlers") {
      const n = Number(args[2]);
      if ((id !== "abilityEvent" && id !== "buffEvent") || args.length !== 3 || !Number.isInteger(n)) throw new Error("gamedata handlers takes abilityEvent <n> or buffEvent <n> (1: a target's death; docs/game-data-format.md names the events)");
      if (values.folder !== undefined && values.folder !== "BuffData" && values.folder !== "SkillData") throw new Error("--folder takes BuffData or SkillData");
      return formatHandlers(id, n, eventHandlers(id, n, { ...(values.file !== undefined ? { file: values.file } : {}), ...(values.folder !== undefined ? { folder: values.folder } : {}) }));
    }
    if (args.length !== 2 || !id || (sub !== "tree" && sub !== "who" && sub !== "find" && sub !== "enemy" && sub !== "text")) throw new Error(`gamedata takes tree <id>, who <id>, find <type>, enemy <enemy id|fixture>, text <operator|id>, curve <id>, dilations [<skill regex>] or diff <version> <version>\n\n${ctx.usage}`);
    if (sub === "enemy") return enemyView(ctx.data(), id);
    if (sub === "text") return textView(ctx.data(), id);
    if (sub === "find") {
      if (values.folder !== undefined && values.folder !== "BuffData" && values.folder !== "SkillData") throw new Error("--folder takes BuffData or SkillData");
      const fields = values.fields?.split(",") ?? [];
      const asked: FindOptions = { type: id, ...(values.file !== undefined ? { file: values.file } : {}), ...(values.folder !== undefined ? { folder: values.folder } : {}), enabled: values.enabled, fields: [...fields, ...(values.count !== undefined ? [values.count] : [])] };
      const found = findActions(asked);
      if (!found.length) return noneFound(asked);
      return formatFound(found, { fields, ...(values.count !== undefined ? { count: values.count } : {}) });
    }
    if (sub === "who") {
      if (tagQueries().has(id)) return formatTagQuery(id, (operator) => ctx.data().operators[operator]?.name);
      const found = whoMentions(id);
      return [formatMentions(id, found), ...queriesOfTag(id), ...(found.length ? [] : queriesNear(id))].join("\n");
    }
    const depth = values.depth === undefined ? undefined : Number(values.depth);
    if (depth !== undefined && !(Number.isInteger(depth) && depth >= 0)) throw new Error("--depth must be a whole number ≥ 0");
    return gamedataTree(id, { ...(values.grep !== undefined ? { grep: values.grep } : {}), ...(depth !== undefined ? { depth } : {}), ...(values.path !== undefined ? { path: values.path } : {}) });
  },
});
export default gamedataCommand;
