// efsim kit: an operator's compiled kit (skills with their timing and hits' frames, buffs, triggers), as the engine
// runs it: what agents otherwise read through a scratch script over createContext (round-4 friction: Si's attack-5 and
// battle-skill hit frames for a log's gaps took three attempts). Kit files have no frames; they come from SkillData.

import { ENERGY, FPS, priorityOf, type GameData, type KitApplication, type KitBuff, type KitHit, type KitSkill, type KitTrigger, type OperatorKit, type TriggerAction } from "@efsim/engine";
import { isSkillFileListed, readSkillFile, skillChanges, type SkillChange } from "@efsim/data";
import { chooseDecisionLine, chooseDecisions, type ChooseDecision, devFixtures, landingFrames, operatorNamed, stackListingLine, stackListings } from "@efsim/logs";
import { command } from "../command.ts";
import { heldFrames } from "../gamedata.ts";

const sec = (frames: number) => `${(frames / FPS).toFixed(2)} s`;
const pred = (p: unknown) => (p === undefined ? "" : JSON.stringify(p));
const valueWords = (v: unknown) => (typeof v === "number" ? `${v}` : JSON.stringify(v));

/** A trigger's `energy` action in words: its amount (a share of the bar with percentOfMax), and what it ignores. */
function energyActionWords(a: Extract<TriggerAction, { kind: "energy" }>): string {
  return `${a.percentOfMax ? `${valueWords(a.value)} × the bar` : valueWords(a.value)}${a.ignoreEfficiency ? ", not scaled by Ultimate Gain Efficiency" : ""}${a.ignoreBlock ? ", given through a block" : ""}${a.if !== undefined ? ` if ${pred(a.if)}` : ""}`;
}

/** The energy actions of a list (a `choose`'s options' too). */
function energyActions(actions: readonly TriggerAction[]): TriggerAction[] {
  return actions.flatMap((a) => (a.kind === "choose" ? a.options.flatMap((o) => energyActions(o.do)) : a.kind === "energy" || a.kind === "clearEnergy" ? [a] : []));
}

/**
 * A skill's ultimate energy in one line (round 44, the round-43-resources report point 2: Arcane's bar took the kit
 * JSON and a grep for `blocksEnergy` / `"kind": "energy"`): its hits' own grants (KitHit.energy, scaled by Ultimate Gain
 * Efficiency), the team energy its SP cost's natural part gives (ENERGY.perNaturalSp each teammate, at the cast or at
 * KitSkill.teamEnergy's frames), its block (energyBlockSeconds), and the kit triggers that grant or clear energy on it
 * (KitTrigger.skill, or a `skills` event naming it; source `kit:<trigger>` in TimelineState.energyGained). The buffs
 * that block their owner's gain say so on their own line.
 */
export function energyLine(data: GameData, s: KitSkill, kit: OperatorKit): string[] {
  const parts: string[] = [];
  const hits = s.hits.filter((h) => h.energy !== undefined);
  // A key's value at level 12 (or the last), as costLines reads its levels: a build's level and potentials apply in a run.
  const ls = data.skills[s.skillId]?.levels ?? [];
  const top = ls.find((l) => l.level === 12) ?? ls.at(-1);
  const keyed = (v: unknown) => (typeof v === "string" && top?.blackboard[v] !== undefined ? `${v} (${top.blackboard[v]} at level ${top.level})` : valueWords(v));
  if (hits.length) parts.push(`its hits ${hits.map((h) => `${h.id} ${keyed(h.energy)}`).join(", ")} (source \`hits\`, scaled by Ultimate Gain Efficiency)`);
  const spCost = data.skills[s.skillId]?.levels.some((l) => l.costType === 1 && l.costValue > 0);
  if (spCost) parts.push(`its SP cost's natural part ×${ENERGY.perNaturalSp} to each teammate${s.teamEnergy ? ` at frame ${s.teamEnergy.map((p) => `${p.frame} (×${p.ratio}${p.launch !== undefined ? `, out at ${p.launch}` : ""}${p.if !== undefined ? ` if ${pred(p.if)}` : ""})`).join(", ")}` : " at the cast"} (source \`sp\`)`);
  if (s.energyBlockSeconds) parts.push(`blocks its operator's gain for ${s.energyBlockSeconds} s after the cast (energyBlockSeconds)`);
  const triggers = kit.triggers.flatMap((t) => {
    const on = t.on as { readonly skills?: readonly string[] };
    if (t.skill !== s.skillId && !on.skills?.includes(s.skillId)) return [];
    return energyActions(t.do).map((a) => `trigger ${t.id} ${a.kind === "energy" ? `+${energyActionWords(a)}` : `clears the bar${a.if !== undefined ? ` if ${pred(a.if)}` : ""}`}`);
  });
  parts.push(...triggers);
  return parts.length ? [`      energy: ${parts.join("; ")}`] : [];
}

/** One application of a hit (KitHit.applies): kind, element or status, stacks or level, condition (rule-objective report: "which button inflicts which element"). */
function application(a: KitApplication): string {
  const x = a as unknown as Record<string, unknown>;
  const what = [x["element"], x["status"], x["reaction"]].filter((v) => typeof v === "string").join(" ");
  const n = x["stacks"] ?? x["level"];
  return `${a.kind}${what ? ` ${what}` : ""}${n !== undefined ? ` ${typeof n === "number" ? n : JSON.stringify(n)}` : ""}${a.if !== undefined ? ` if ${pred(a.if)}` : ""}`;
}

function hitLine(h: KitHit, indent = "      "): string {
  const frames = landingFrames(h);
  const parts = [
    `${h.id}${h.label ? ` "${h.label}"` : ""}`,
    `frames ${frames ? frames.join(",") : "none (a trigger's, or landing order unknown)"}${h.latestFrame !== undefined ? ` (a channel's: up to frame ${h.latestFrame} for an enemy in reach late)` : ""}`, // split:channel-end
    `${h.damageType} ${h.element}`,
    ...(h.events.length ? [`keys ${h.events.join(", ")}`] : []),
    // Round 26 (the Kay combo-paths report point 2: a jumped path's first hit was dropped, and with it the skill's SP).
    ...(h.sp !== undefined ? [`sp ${typeof h.sp === "number" ? h.sp : JSON.stringify(h.sp)}${h.spBeforeDamage ? " (before its damage)" : ""}`] : []),
    // Round 44 (the round-43-resources report point 2: Arcane's combo energy was only in the kit file).
    ...(h.energy !== undefined ? [`energy ${valueWords(h.energy)}`] : []),
    ...(h.poise !== undefined ? [`poise ${JSON.stringify(h.poise)}${h.poiseControlledOnly ? " (controlled only)" : ""}`] : []),
    ...(h.enemyDelay !== undefined ? [`lands ${h.enemyDelay} frames after (enemyDelay)`] : []),
    ...(h.launch !== undefined ? [`out at ${[h.launch].flat().join(",")}`] : []),
    ...(h.world ? ["on the world's clock (an entity's ticks: a `hit` trigger on its skill fires on each)"] : []),
    ...(h.finalStrike ? ["final strike"] : []),
    ...(h.if !== undefined ? [`if ${pred(h.if)}`] : []),
    ...(h.applies?.length ? [`applies ${h.applies.map(application).join(", ")}`] : []),
  ];
  return `${indent}${parts.join("; ")}`;
}

/** The fields of an action other than its kind and `if`, compactly (`key value`; objects as JSON). */
function fields(a: object, skip: readonly string[] = []): string {
  return Object.entries(a)
    .filter(([k]) => !["kind", "if", ...skip].includes(k))
    .map(([k, v]) => `${k} ${typeof v === "string" || typeof v === "number" ? v : JSON.stringify(v)}`)
    .join(", ");
}

/**
 * A trigger's actions, a line each (one-sided report point 4, physical-statuses report point 2: a trigger's hits,
 * gains, buffs and jumps were only in the kit file): hits with their frames, keys and conditions as a skill's; a
 * `choose` with its options' actions below it.
 */
function actionLines(actions: readonly TriggerAction[], indent: string): string[] {
  return actions.flatMap((a): string[] => {
    const cond = a.if !== undefined ? ` if ${pred(a.if)}` : "";
    switch (a.kind) {
      case "hits":
        return [`${indent}hits${a.now ? " (now)" : ""}${a.world ? " (on the world's clock)" : ""}${cond}:`, ...a.hits.map((h) => hitLine(h, `${indent}  `))];
      case "gain":
        return [`${indent}gain ${a.gains.map((g) => `${g.stack} ${typeof g.amount === "number" ? g.amount : JSON.stringify(g.amount)}${g.if !== undefined ? ` if ${pred(g.if)}` : ""}`).join(", ")}${cond}`];
      case "apply":
        return [`${indent}apply ${a.applies.map(application).join(", ")}${cond}`];
      case "jump":
        return [`${indent}jump ${a.skill}: from frame ${a.from} until ${a.until} to ${a.to}${cond}`];
      case "choose":
        return [`${indent}choose one${cond}:`, ...a.options.flatMap((o, i) => [`${indent}  option ${i + 1}, weight ${pred(o.weight)}:`, ...actionLines(o.do, `${indent}    `)])];
      default: {
        const f = fields(a);
        return [`${indent}${a.kind}${f ? `: ${f}` : ""}${cond}`];
      }
    }
  });
}

/**
 * A trigger: its event and settings on one line, its cooldown's clock and the game's mechanism behind it, then its
 * actions, then per `choose` whether the log check decides it or it rolls (choices.ts chooseDecisions; the
 * round-61-liino report point 1). `owner`: the kit its chooses are judged in (the operator's, or the equipment's).
 */
function triggerLines(t: KitTrigger, kit?: OperatorKit, owner: Pick<OperatorKit, "buffs" | "triggers"> | undefined = kit, data?: GameData): string[] {
  const settings = fields(t, ["id", "on", "do", "label", "note", "notes", "cooldownFrom"]);
  const chooses = owner ? kitChooses(data, owner, t).map((d) => `      choose ${chooseDecisionLine(d).slice(t.id.length + 1)}`) : [];
  return [`  ${t.id}: on ${JSON.stringify(t.on)}${settings ? `; ${settings}` : ""}${t.if !== undefined ? `; if ${pred(t.if)}` : ""}`, ...(kit ? hitTriggerLines(t, kit) : []), ...cooldownLines(t), ...actionLines(t.do, "      "), ...chooses];
}

/** Every `choose` of a kit (an operator's, a weapon's or a gear set's) with whether the log check decides it (`efsim kit <id> --chooses`; lint:changed reads it for a changed kit file). */
export function chooseLines(data: GameData, operator: string): string[] {
  const id = data.kits.equipment[operator] ? operator : operatorNamed(data, operator);
  const kit = data.kits.equipment[id] ?? data.kits.operators[id];
  if (!kit) throw new Error(`${id}: no kit`);
  return kit.triggers.flatMap((t) => kitChooses(data, kit, t).map((d) => `${id} ${chooseDecisionLine(d)}`));
}

/**
 * chooseDecisions of an operator's trigger, and where a choose rolls with the operator's kit alone but the log decides
 * it with some equipment worn (the log check judges the worn kit, effectiveKit: Liino's reach is read from Medicant, her
 * weapon's heal buff), the equipment named: "log-decided (tick) with wpn_… worn; rolls otherwise".
 */
function kitChooses(data: GameData | undefined, kit: Pick<OperatorKit, "buffs" | "triggers">, t: KitTrigger): ChooseDecision[] {
  const own = chooseDecisions(kit, t);
  if (!data || !own.some((d) => d.decided === "rolls")) return own;
  const worn = Object.entries(data.kits.equipment).map(([id, eq]) => ({ id, ds: chooseDecisions({ buffs: [...kit.buffs, ...eq.buffs], triggers: [...kit.triggers, ...eq.triggers] }, t) }));
  return own.map((d, i) => {
    if (d.decided !== "rolls") return d;
    const by = worn.filter((w) => w.ds[i] && w.ds[i].decided !== "rolls");
    const first = by[0]?.ds[i];
    return first ? { ...first, why: `with ${by.map((w) => w.id).join(", ")} worn: ${first.why}; without, it rolls (${d.why})` } : d;
  });
}

/**
 * The hits of a `hit` trigger's skills that an entity or a field deals on the world's clock (KitHit.world: a field's
 * ticks), which fire it too, a hit's skill being its cast's whatever dealt it: a line per such skill, its hits with their
 * counts. Round 50 (the round-49-combo-gates report point 2: an end put on Typhoeus's combo hits fired on its Barrage
 * Array's 18 ticks, and took three replays to find).
 */
export function hitTriggerLines(t: KitTrigger, kit: OperatorKit): string[] {
  if (t.on.event !== "hit" || !t.on.skills?.length) return [];
  return t.on.skills.flatMap((id) => {
    const s = kit.skills.find((x) => x.skillId === id);
    if (!s?.hits.some((h) => h.world)) return [];
    const words = s.hits.map((h) => `${h.id}${(h.frames?.length ?? 1) > 1 ? ` ×${h.frames?.length}` : ""}${h.world ? " (an entity's ticks, on the world's clock)" : ""}`);
    return [`      fires on every hit of ${id}, its entity's ticks too: ${words.join(", ")} (once per cast: a cast trigger with a delay)`];
  });
}

/** The game's mechanisms (cooldown-clock report point 3, KitTrigger.cooldownFrom) a timer's kind names. */
const COOLDOWN_KINDS: Readonly<Record<string, string>> = { globalCd: "a CD timer (AddGlobalCDTimer)", cdBuff: "a `_cd` buff", marker: "a timed marker (CreateTimedMarker)" };

/**
 * A trigger's cooldown: the clock it runs on (KitTrigger.cooldownClock: the world's, held by stops and holds, or raw
 * time) and the game's mechanism the compiler found for it (KitTrigger.cooldownFrom, kits.ts cooldownClockOf), or that
 * the data shows none (the kit's own cooldownClock, with its evidence in the trigger's note, or raw).
 */
export function cooldownLines(t: KitTrigger): string[] {
  if (t.cooldown === undefined) return [];
  const clock = t.cooldownClock === "world" ? "the world's clock (held by stops and holds)" : "raw time";
  const from = (t.cooldownFrom ?? []).map((x) => `${COOLDOWN_KINDS[x.kind] ?? x.kind} in ${x.source}, length ${typeof x.length === "number" ? `${x.length} s` : `key ${x.length}`}`);
  const why = from.length ? from.join("; ") : t.cooldownClock === "world" ? "none in the data: the kit's own cooldownClock (its note)" : "none in the data";
  return [`      cooldown ${JSON.stringify(t.cooldown)} on ${clock}: ${why} (engine assumption trigger-cooldowns can put every trigger on one clock)`];
}

/** The triggers that judge a kit jump's `if` once more, where the data's check runs later than the cast's start (judgeJump). */
function judgedAgain(kit: OperatorKit, skillId: string, at: number): string {
  return kit.triggers.flatMap((t) => (t.do.some((a) => a.kind === "judgeJump" && a.skill === skillId && a.at === at) ? [` and again ${t.delay ?? 0} frames after it (trigger ${t.id})`] : [])).join("");
}

/** The triggers' jumps and end-actions on a skill (they move or end its playhead from outside its own timeline). */
function triggerJumps(kit: OperatorKit, skillId: string): string[] {
  return kit.triggers.flatMap((t) =>
    t.do.flatMap((a) => (a.kind === "jump" && a.skill === skillId ? [`trigger ${t.id} (on ${JSON.stringify(t.on)}) jumps it from frame ${a.from} until ${a.until} to ${a.to}${a.if !== undefined ? ` if ${pred(a.if)}` : ""}`] : [])),
  );
}

/**
 * A skill's costs from its levels (SkillData: coolDown, costType, costValue; round 24, the combo-windows report point
 * 2: 3f78's early combo took a scratch script over `levels[].coolDown`): its cooldown and cost at level 12 (or its
 * last), the other levels' where they differ (each with `levels`), and the kit triggers' `cooldown` actions that can
 * change it (this kit's own for its kind, any kit's that reach a squad slot or the event's operator). A build's
 * modifiers (a talent's or potential's skillParam, attribute 47's combo scalar, 93's recovery rate) apply on top in a
 * run (skillCosts).
 */
export function costLines(data: GameData, operator: string, s: KitSkill, levels = false): string[] {
  const ls = data.skills[s.skillId]?.levels ?? [];
  if (!ls.length || ls.every((l) => l.coolDown === 0 && l.costValue === 0)) return [];
  const words = (l: (typeof ls)[number]) => `cooldown ${l.coolDown} s, ${l.costValue === 0 ? "no cost" : l.costType === 1 ? `SP ${l.costValue}` : l.costType === 0 ? `energy ${l.costValue}` : `cost type ${l.costType} ${l.costValue}`}`;
  const top = ls.find((l) => l.level === 12) ?? (ls.at(-1) as (typeof ls)[number]);
  // Runs of levels alike (levels 1–8 one line), all of them with `levels`, else those that differ from the top's.
  const runs: { from: number; to: number; text: string }[] = [];
  for (const l of ls) {
    if (l === top || (!levels && words(l) === words(top))) continue;
    const last = runs.at(-1);
    if (!levels && last && last.text === words(l) && last.to === l.level - 1) last.to = l.level;
    else runs.push({ from: l.level, to: l.level, text: words(l) });
  }
  const others = runs.map((r) => ({ level: r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`, text: r.text }));
  const changes = Object.entries({ ...data.kits.operators, ...data.kits.equipment }).flatMap(([owner, k]) =>
    k.triggers.flatMap((t) =>
      t.do.flatMap((a) => (a.kind === "cooldown" && a.skills === s.kind && ((owner === operator && a.who === "self") || a.who !== "self") ? [`${owner === operator ? "" : `${data.operators[owner]?.name ?? owner}'s `}${t.id} (${a.who === "self" ? "self" : JSON.stringify(a.who)}: ${fields(a, ["who", "skills"])})`] : [])),
    ),
  );
  return [
    `      costs at level ${top.level}: ${words(top)}${others.length ? `; ${levels ? "per level" : "other levels"}: ${others.map((l) => `${l.level} ${l.text}`).join("; ")}` : ""} (a build's skillParam modifiers and the combo scalars apply on top: skillCosts)`,
    ...(changes.length ? [`      cooldown changed by: ${changes.join("; ")}`] : []),
  ];
}

/** A skill slot's name as the swap line prints it. */
const shortSkill = (id: string) => id.replace(/^chr_\d+_[a-z0-9]+_/, "");

/**
 * The data's swaps that put a skill in its slot (buffData.ts skillChanges; round 70, the round-69-fire-chains report
 * point 3): a line each, the action's owner (a buff or a skill, and where in it), the slot and what it turns back to,
 * its own timer (duration, lifeTimeType), the buff whose end finishes it (a buff's while-enabled action, buffEvent 5),
 * and whether it takes the replaced skill's cooldown progress. Printed beside the kit's `available`, so a gate that
 * differs from the data's timer shows.
 */
export function swapLines(changes: readonly SkillChange[], skillId: string): string[] {
  return changes
    .filter((c) => c.target === skillId)
    .map((c) => {
      const owner = `${c.folder === "BuffData" ? "buff" : "skill"} ${c.file}${c.at ? ` (${c.at})` : ""}`;
      const timer = [c.duration !== null ? `duration ${typeof c.duration === "number" ? `${c.duration} s` : c.duration}` : "no duration", c.lifeTimeType !== null ? `lifeTimeType ${c.lifeTimeType}` : ""].filter(Boolean).join(", ");
      const ends = c.folder === "BuffData" && c.at === "buffEvent 5" ? `; ends with buff ${c.file} (its while-enabled actions)` : "";
      return `      swapped in by ${owner}: ${c.slot ?? "slot ?"} slot${c.reverts ? `, back to ${shortSkill(c.reverts)}` : ""}; ${timer}${ends}${c.inheritsCooldown ? "; takes the replaced skill's cooldown progress" : ""}${c.disabled ? " (disabled in the data)" : ""}`;
    });
}

function skillLines(data: GameData, operator: string, s: KitSkill, kit: OperatorKit, levels = false, changes: readonly SkillChange[] = []): string[] {
  const t = data.skills[s.skillId]?.timing;
  // The world frames each slow-down holds, and all of them together (a path's ends and jumps aside: pathSlowdowns).
  const held = heldFrames(t?.slowdowns ?? []);
  const timing = t
    ? `skillSpecification ${t.specification} (interrupt priority ${priorityOf(t)}), duration ${t.durationFrames} frames (${sec(t.durationFrames)}), uncuttable to frame ${t.exclusiveFrames}${t.channels.length ? `, channels ${t.channels.map((c) => `${c.from}–${c.to} ${[c.cantCastSkill ? "cantCastSkill" : "", c.cantSwitch ? "cantSwitch" : "", c.finisher ? "finisher" : "", c.forbids ? `no ${c.forbids.join("/")}` : "", c.whileControlled ? "whileControlled" : ""].filter(Boolean).join("+")}`).join("; ")}` : ""}${t.windows.length ? `, windows ${t.windows.map((w) => `${w.from}–${w.to} ${w.skills.map((x) => x.replace(/^chr_\d+_[a-z0-9]+_/, "")).join("/")}`).join("; ")}` : ""}${t.slowdowns.length ? `, slow-downs from frame ${t.slowdowns.map((d, i) => `${d.from} (${d.scales.length} frames, lowest ${Math.min(...d.scales).toFixed(2)}, holds ${(held.each[i] as number).toFixed(1)})`).join(", ")}${t.slowdowns.length > 1 ? ` (together ${held.together.toFixed(1)} frames held at the lowest scale)` : ""}` : ""}${t.reach ? `, reach ${t.reach.ranged ? "ranged" : "melee"} (castDistance ${t.reach.distance !== undefined ? `${t.reach.distance} m` : "the game's"})` : ""}`
    : "no SkillData timing";
  // The skill's group in CharGrowthTable (its levels): a basic attack in the battle skill's or ultimate's group is an
  // enhanced one (the finisher-gate report: the Finisher's gate rests on it).
  const group = data.operators[operator]?.skillGroups[s.skillId];
  const kind = group !== undefined && group !== s.kind ? `${s.kind}; skill group ${group}${s.kind === "basic" ? ": an enhanced basic attack" : ""}` : s.kind;
  // Every time-dilation action in its SkillData file and what the compiler made of it (a reset, a priority, or dropped:
  // friction round 7, Arcane's combo reset was dropped silently).
  const file = isSkillFileListed(s.skillId) ? readSkillFile(s.skillId) : null;
  const dilations = [...(file?.dilations ?? [])].sort((a, b) => a.frame - b.frame).map((d) => `frame ${d.frame} ${d.type === "UltimateTimeAction" ? "ultimate stop" : `dilation layer ${d.layer ?? "?"}${d.curve ? ` (${d.curve})` : ""}`}${d.priority !== null ? ` priority ${d.priority}` : ""}: ${d.compiled}`);
  // Where its playhead jumps or the action ends (the data's, the kit's conditions, the triggers'): a landing after an
  // end or inside a jump never lands, without a word in the replay (physical-statuses report point 2).
  const paths = [
    ...(t?.jumps ?? []).map((j) => `jump at frame ${j.at} to ${j.to}${j.conditional ? " (conditional)" : ""}`),
    ...(s.jumps ?? []).map((j) => `kit: jump at frame ${j.at}${j.to !== undefined ? ` to ${j.to}` : ""}${j.if ? ` if ${pred(j.if)}, judged at the cast's start${judgedAgain(kit, s.skillId, j.at)}` : ""}${j.reading ? ` under ${j.reading.assumption} ${j.reading.reading}` : ""}`),
    ...(t?.ends.length ? [`ends at frame ${t.ends.join(", ")}`] : []),
    ...(t?.recasts?.length ? [`casts its next skill at frame ${t.recasts.join(", ")}`] : []),
    ...(t?.interruptibleFrom?.length ? [`interruptible from frame ${t.interruptibleFrom.join(", ")}`] : []),
    ...triggerJumps(kit, s.skillId),
  ];
  return [
    `  ${s.skillId} (${kind}) "${s.label}": ${timing}`,
    ...costLines(data, operator, s, levels),
    ...energyLine(data, s, kit),
    ...(dilations.length ? [`      time dilations: ${dilations.join("; ")}`] : []),
    ...(paths.length ? [`      paths: ${paths.join("; ")}`] : []),
    ...(s.available !== undefined ? [`      available if ${pred(s.available)}`] : []),
    ...swapLines(changes, s.skillId),
    ...(s.beside !== undefined ? [`      beside the running cast ${s.beside === true ? "always" : `if ${pred(s.beside)}`}`] : []),
    ...(s.followUpOnly ? ["      only as a follow-up (a skill's own cast action starts it)"] : []),
    // Which hit gives the skill's SP (round 26, the Kay combo-paths report point 2: the default was silent).
    ...(s.hits.length && !s.hits.some((h) => h.sp !== undefined) ? [`      SP: no hit names it, so the engine gives the skill's own (its atb, if any) to its first hit, ${s.hits[0]?.id} (kits.ts: the data's SP places didn't add up to the skill's): a path that skips that hit gives none`] : []),
    ...s.hits.map((h) => hitLine(h)),
  ];
}

/** `efsim kit <operator>`: the compiled kit's skills (timing, hits and frames), buffs and triggers; `skill`: only skills matching. */
export function kitView(data: GameData, operator: string, skill?: RegExp, levels = false): string {
  // A weapon's or gear set's kit by its id (wpn_…, suit_…): its buffs and triggers (cooldown-clock report point 3:
  // Swordmancer's CD timer is a gear set's).
  const equipment = data.kits.equipment[operator];
  if (equipment) return [`${operator}: the compiled equipment kit`, "Buffs:", ...equipment.buffs.map(buffLine), "Triggers:", ...equipment.triggers.flatMap((t) => triggerLines(t, undefined, equipment))].join("\n");
  const id = operatorNamed(data, operator);
  const kit: OperatorKit | undefined = data.kits.operators[id];
  if (!kit) throw new Error(`${id}: no kit`);
  const skills = kit.skills.filter((s) => !skill || skill.test(s.skillId));
  const changes = skillChanges(id);
  const out = [`${data.operators[id]?.name ?? id} (${id}): the compiled kit (frames at ${FPS} a second; a hit's frames are its landings' in its cast; timing from SkillData)`, "Skills:", ...skills.flatMap((s) => skillLines(data, id, s, kit, levels, changes))];
  if (!skill) {
    if (kit.stacks.length) out.push("Stacks (each one's game buff, StackDef.gameBuff; does a development log list it?):", ...stackLines(id, kit));
    out.push("Buffs:", ...kit.buffs.map(buffLine));
    out.push("Triggers:", ...kit.triggers.flatMap((t) => triggerLines(t, kit, kit, data)));
  }
  return out.join("\n");
}

/**
 * Per kit stack, its game buff (StackDef.gameBuff) and whether the development logs with the operator list it (round
 * 52, the round-50-signs report point 3: "never listed: the replay's count only" for Typhoeus's Signs; round 54: the
 * game buff a field of the compiled stack, no longer read from the kit file's note).
 */
function stackLines(id: string, kit: OperatorKit): string[] {
  return stackListings(kit.stacks, devFixtures({ withAllOperators: [id] }).map((d) => d.fx)).map(stackListingLine);
}

/** A kit buff on one line: its target, duration, the game buff it is logged as, its ticks, whether it ends with its cast, whether it blocks its owner's energy gain. */
function buffLine(b: KitBuff): string {
  return `  ${b.id} "${b.label}": ${b.target}${b.duration !== undefined ? `, duration ${JSON.stringify(b.duration)}` : ""}${b.gameBuff ? `, logged as ${b.gameBuff}` : ""}${b.loggedAs?.length ? ` / ${b.loggedAs.join(", ")}` : ""}${b.every !== undefined ? `, ticks every ${JSON.stringify(b.every)}` : ""}${b.endsWithCast ? ", ends with its cast" : ""}${b.blocksEnergy ? ", blocks its owner's energy gain while active (blocksEnergy)" : ""}`;
}

export default command({
  name: "kit",
  usage: `  efsim kit <operator>                    An operator's compiled kit (id, name or part of the id): skills with their
                                          cooldown and cost (and the kit triggers that change the cooldown),
                                          ultimate energy (its hits' grants, its SP's team energy, its block,
                                          the triggers granting or clearing it on the skill; a buff that blocks
                                          energy says so),
                                          duration, uncuttable frames, windows and slow-downs, paths (the data's
                                          jumps and ends, the kit's and the triggers' jumps), the data's swaps
                                          that put a skill in its slot (owner, timer, the buff whose end
                                          finishes it: ChangeSkillAction), skill group when it
                                          isn't the kind (an enhanced basic attack), each hit's frames, keys,
                                          poise, conditions and applications (inflictions, statuses, reactions);
                                          stacks (the game buff each note names, and in how many of the
                                          development logs with the operator a hit lists it: "never listed" is the
                                          replay's count only),
                                          buffs (logged as which game buff) and triggers with each action
                                          (hits as a skill's, gains, buffs, jumps, a choice's options), and each
                                          cooldown's clock with the game's mechanism behind it (a CD timer, a _cd
                                          buff, a timed marker: KitTrigger.cooldownFrom)
  efsim kit <weapon or gear-set id>       Its buffs and triggers (wpn_…, suit_…; ids: efsim find <name>)
                [--skill <regex>]         Only skills matching (no buffs or triggers)
                [--levels]                Each skill's cooldown and cost at every level (default: level 12, and the
                                          levels that differ from it)
                [--chooses]               Only each kit \`choose\` (the triggers list them too), and whether the log
                                          check decides it (log-decided: a cast trigger's from the logged hits, a
                                          logged tick's reach from the listing) or it rolls on the replay's chance
                                          stream, its outcomes' buffs clocks of the hidden holds (choices.ts
                                          chooseDecisions; npm run lint:changed prints it for a changed kit file)
`,
  options: {
    skill: { type: "string" },
    levels: { type: "boolean", default: false },
    chooses: { type: "boolean", default: false },
  },
  run: (ctx) => {
    ctx.need(1);
    if (ctx.values.chooses === true) {
      const lines = chooseLines(ctx.data(), ctx.args[0] as string);
      return lines.length ? lines.join("\n") : `${ctx.args[0] as string}: no choose in its kit`;
    }
    const skill = ctx.values.skill as string | undefined;
    return kitView(ctx.data(), ctx.args[0] as string, skill !== undefined ? new RegExp(skill) : undefined, ctx.values.levels === true);
  },
});
