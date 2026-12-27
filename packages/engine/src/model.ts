// Game data as the engine sees it. The data layer builds these from the
// tables; the engine never reads tables itself (docs/design.md#layers).

import type { AttrType, Element, SkillType } from "./attributes.ts";
import type { HitDecoration, HitKind, Zone } from "./effects.ts";
import type { ArtsElement } from "./reactions.ts";
import type { BuffCategory, HealTarget, KitTrigger } from "./events.ts";
import type { Predicate, ValueExpr } from "./expr.ts";
import type { HitApplication, PhysicalStatus, ReactionStatus } from "./status.ts";
import { EngineError } from "./errors.ts";

/**
 * How a modifier combines with an attribute (the tables' `formulaItem` /
 * `modifierType`). Final value =
 *   ((base + Σ add) × (1 + Σ percent) + Σ flat) × Π multiply.
 * add and percent are verified against an in-game stat panel; flat and
 * multiply follow the data patterns (flat ATK +12, cooldown ×0.85) and
 * End-DPScope's research notes, not yet an in-game check. Slot 0 appears
 * once (sk_wpn_funnel_0011's Nature DMG) and is treated as add; to be
 * confirmed by that weapon's logged hits.
 */
export const Slot = { Add: 5, Percent: 6, Flat: 7, Multiply: 8, AddUnverified: 0 } as const;
export type SlotId = number;

/** Which attribute a modifier targets: as written, or the operator's main / secondary attribute. */
export const Target = { AsWritten: 0, MainAttribute: 1, SecondaryAttribute: 2 } as const;

export interface AttrModifier {
  readonly attr: AttrType;
  readonly slot: SlotId;
  readonly target: number;
  readonly value: number;
}

/** A modifier whose value comes from a skill's blackboard key (or a literal). */
export interface SkillAttrModifier {
  readonly attr: AttrType;
  readonly slot: SlotId;
  readonly target: number;
  readonly key: string | null;
  readonly literal: number;
}

export type SkillValueOp = "add" | "multiply" | "set";

/**
 * A talent, potential or equipment effect. `activeCondition` names game
 * conditions (e.g. Arcane's `lizhiyan_wisd`) that must hold for it; the
 * operator's kit maps each to a Predicate (OperatorKit.activeConditions).
 */
export type Effect = EffectBody & { readonly activeCondition?: readonly string[] };

type EffectBody =
  | { readonly kind: "attr"; readonly modifier: AttrModifier }
  /**
   * A skill attached by a talent: its blackboard holds the talent's values at that level. `buffModifiers`: the
   * permanent attribute modifiers of the buffs a passive skill (castType 1) lists, keyed by the skill's own
   * blackboard (as its `assignItems` pass them on): stats in the panel, like a weapon skill's.
   */
  | { readonly kind: "skill"; readonly skillId: string; readonly blackboard: Readonly<Record<string, number>>; readonly buffModifiers?: readonly (SkillAttrModifier & { readonly buff: string })[] }
  | { readonly kind: "skillValue"; readonly skillId: string; readonly key: string; readonly op: SkillValueOp; readonly value: number }
  | { readonly kind: "buff"; readonly buffId: string; readonly blackboard: Readonly<Record<string, number>> }
  | { readonly kind: "skillParam"; readonly skillId: string; readonly param: "cost" | "cooldown"; readonly op: SkillValueOp; readonly value: number }
  | { readonly kind: "other"; readonly modifyType: number };

export interface SkillLevelData {
  readonly level: number;
  readonly blackboard: Readonly<Record<string, number>>;
  readonly coolDown: number;
  readonly costType: number;
  readonly costValue: number;
}

/**
 * When a skill lets its operator act again (SkillData; rules in
 * docs/design/timeline.md "Skill timing"), 30 FPS frames from its start.
 */
export interface SkillTiming {
  /** The whole action (durationFrame): after it, nothing is casting. */
  readonly durationFrames: number;
  /** Until here (exclusiveFrame) it can't be interrupted, except as `windows` and priorities allow. */
  readonly exclusiveFrames: number;
  /**
   * AllowNextSkillAction: from `from` to `to` (inclusive) these skills may
   * start. `conditional`: it's under a TogglableAction or an IfElse branch,
   * so it's open only when the kit says (KitSkill.windows).
   */
  readonly windows: readonly { readonly from: number; readonly to: number; readonly skills: readonly string[]; readonly conditional?: boolean }[];
  /**
   * ChannelingCastingAction: the caster can't cast skills / can't be swapped out, from `from` to `to`. `finisher`: the
   * channel is a finisher's disable-cast buff (buff_common_power_attack_disable_cast_skill), which an ultimate goes
   * through, cutting the finisher (engine assumption finisher-ultimate). `forbids`: the kinds of skill the caster can't
   * cast on these frames, by an AddTagAction with a tag of the game's query for them, DisableCastComboSkill or
   * DisableNormalSkill, a battle skill's (round 149: Rossi's battle skill, no combo on its frames 215 to 248, around her
   * wolves' launch at 230); `whileControlled`: only while the player controls the caster (Typhoeus's fifth attack in the air).
   */
  readonly channels: readonly { readonly from: number; readonly to: number; readonly cantCastSkill: boolean; readonly cantSwitch: boolean; readonly finisher?: true; readonly forbids?: readonly SkillType[]; readonly whileControlled?: true }[];
  /** skillSpecification: 1 basic attack, 3 battle skill, 4 combo, 5 ultimate, 6 plunging, 8 finisher. */
  readonly specification: number;
  /** dontInterruptCombo: casting it keeps the basic-attack chain's next step. */
  readonly keepsChain: boolean;
  /**
   * castData.startCdFrame: the skill's cooldown starts this many frames after its cast starts (resources.ts
   * castCooldowns), absent for 0. Nonzero on a few skills with a cooldown (Lifeng's combo 9, Lifeng's and Meurs's
   * ultimates 9, Rossi's combo 2 12) and on many basic attacks, which have none (round 45).
   */
  readonly startCdFrame?: number;
  /**
   * normalSkillSubType 1: a sub-skill on the battle-skill button, not the battle skill itself (Si's Initial and Final
   * Stroke, Liino's End Stance, Camille's, Mi Fu's and Purrchena's follow-ups). Whether others' CheckSkillType [2]
   * sees it is the engine assumption battle-sub-skills (packages/engine/src/assumptions.ts).
   */
  readonly subSkill?: true;
  /**
   * A basic attack's reach (skillSpecification 1): `ranged` its attackRangeType 1 (0 melee), `distance` its castData
   * castDistance (m) where the file sets one (useCustomCastDistance; absent: the game's own). Attack 1's is its
   * operator's (timeline/reach.ts reachClass): how far the controlled operator stands from the enemy, and a teammate
   * following it with her (engine assumption follower-reach).
   */
  readonly reach?: { readonly ranged: boolean; readonly distance?: number };
  /**
   * Global time slow-downs the skill causes for everyone but its caster
   * (UltimateTimeAction, global-layer TimeDilationAction): from frame
   * `from`, the world's time scale for each following frame. `priority`: the
   * dilation's priority tag (timeDilationPriority), which `resets` name.
   * `n`: which of the skill file's time-dilation actions it is (their index
   * in the file, RawSkillFile.dilations' `n`; absent in a hand-made timing):
   * its identity, so two at one frame (Rossi's combo_3, Pogranichnik's combo)
   * pair exactly (round 8's friction point 2). `curve`: the named curve its scales sample (the data names it, its
   * asset isn't in the data: ComboSkill), which a reading resamples (timeline/curves.ts withCurveReading).
   */
  readonly slowdowns: readonly { readonly from: number; readonly scales: readonly number[]; readonly priority?: number; readonly n?: number; readonly curve?: string }[];
  /**
   * How many frames an ultimate's cinematic takes from its start (UltimateShowAction; the longer where it has one for a
   * controlled caster and one for another): mostly its stop's, for a few less (Arcane's 41 of 47, Tangtang's 75 of 82)
   * or more (Da Pan's 41 of 36). No other ultimate starts before it is over (timeline/clock.ts showLength).
   */
  readonly showFrames?: number;
  /**
   * Global dilations back to scale 1 (TimeDilationAction, curve RESETto1) at frame `at`: every running slow-down of
   * the same priority ends there, the skill's own too (Arcane's combo at its frame 9; engine assumption combo-reset,
   * timeline/clock.ts resetSlowdowns).
   */
  readonly resets?: readonly { readonly at: number; readonly priority: number }[];
  /**
   * JumpToAction on the skill's own timeline (not inside a condition or an
   * event handler): at frame `at` the playhead moves forward to `to`, and the
   * frames between are skipped (their hits, windows, delayed actions; what's
   * after comes `to − at` frames sooner). `conditional`: its conditionAction
   * isn't empty; the kit says when it's taken (KitSkill.jumps).
   */
  readonly jumps: readonly { readonly at: number; readonly to: number; readonly conditional: boolean }[];
  /** InterruptCurSkillAction on its own timeline: the action ends at these frames, unless a jump skips them. */
  readonly ends: readonly number[];
  /**
   * CastSkill of another of the operator's own skills on its own timeline, with no check before it in its sequence:
   * the new cast takes the operator's action there, so a slow-down after it on that path never comes (clock.ts
   * pathSlowdowns), as after an end. The kit makes the new cast (a trigger): only the path's slow-downs read these.
   * Purrchena's shielded combo casts its loop at frame 250 (the path from its jump to 210) and 309 (from 270), so the
   * 210 path never reaches the frame-270 slow-down.
   */
  readonly recasts?: readonly number[];
  /**
   * MarkCanInterrupt on its own timeline, in frame order (one per path of a
   * skill whose jumps choose the path): once the playhead reaches the first
   * one no taken jump skipped, the cast counts as past its exclusive frame.
   */
  readonly interruptibleFrom?: readonly number[];
  /**
   * The skills a basic-attack input during it maps to (ComboCacheAction,
   * cmdType 0), when it has any: only these continue its basic-attack chain
   * (a window listing another chain step only gives that step's frames when
   * something else maps the input to it).
   */
  readonly inputMap?: readonly string[];
}

/** SP a grant gives: natural (spent, it gives the team ultimate energy, as regenerated SP does) or returned (spent first, gives none). */
export type SpKind = "natural" | "returned";

export interface SkillData {
  readonly id: string;
  readonly levels: readonly SkillLevelData[];
  /** False when the skill's SkillData file isn't fetched; defaults, statModifiers and timing are then unknown. */
  readonly fileLoaded: boolean;
  /**
   * From SkillData: animation length, uninterruptible frames, first frame of
   * the cancel window (AllowNextSkillAction), all at 30 FPS. Null when the
   * file isn't loaded.
   */
  readonly timing: SkillTiming | null;
  /** Blackboard defaults from SkillData, for keys the level table doesn't set (e.g. `ratio`). */
  readonly defaults: Readonly<Record<string, number>>;
  /** The kind of SP each blackboard key grants in this skill's file (ObtainCostAction atbGainMethod); empty when not loaded. */
  readonly spKinds: Readonly<Record<string, SpKind>>;
  /** The atbSourceType of the SP each blackboard key grants in this file (ObtainCostAction: 1 basic attacks, 3 skills, 0 some extras); empty when not loaded. */
  readonly spSources: Readonly<Record<string, number>>;
  /** Permanent stat effects (`cardAttributeModifier`), e.g. weapon and gear set stats. */
  readonly statModifiers: readonly SkillAttrModifier[];
}

export interface OperatorLevelRow {
  readonly breakStage: number;
  readonly level: number;
  readonly attrs: Readonly<Record<number, number>>;
}

export interface AttributeNode {
  readonly nodeId: string;
  readonly breakStage: number;
  readonly modifiers: readonly AttrModifier[];
}

export interface TalentNode {
  readonly nodeId: string;
  /** Which talent (0 = first) and the level this node unlocks. */
  readonly index: number;
  readonly level: number;
  readonly effects: readonly Effect[];
}

export interface OperatorData {
  readonly id: string;
  readonly name: string;
  readonly rarity: number;
  /** From CharacterTable charTypeId (Fire → fire, Cryst → cryst, …). */
  readonly element: Element;
  /** CharacterTable profession (the class: Guard, Caster, …), as the game's number. */
  readonly profession: number;
  readonly weaponType: number;
  readonly mainAttr: AttrType;
  readonly subAttr: AttrType;
  readonly levelRows: readonly OperatorLevelRow[];
  /** Which skill level applies to each of the operator's skills. */
  readonly skillGroups: Readonly<Record<string, SkillType>>;
  /**
   * Its dive (plunging attack, skillSpecification 6): `end` the landing (a
   * rotation's dive action names it), `start` the fall before it when its
   * SkillData is loaded (a skill in `skillGroups` too, whose values are its
   * file's at every level).
   */
  readonly dive?: { readonly start?: string; readonly end: string };
  readonly attributeNodes: readonly AttributeNode[];
  readonly talentNodes: readonly TalentNode[];
  /** Effects per potential level; index 0 is P1. */
  readonly potentials: readonly (readonly Effect[])[];
}

export interface WeaponData {
  readonly id: string;
  readonly name: string;
  readonly rarity: number;
  readonly weaponType: number;
  readonly maxLevel: number;
  /** Base ATK by weapon level; index 0 is level 1. */
  readonly baseAtk: readonly number[];
  /** The weapon's three skills: two stat skills and its unique skill. */
  readonly skills: readonly string[];
}

export interface GearLine {
  /** 0 is the base stat (DEF); 1–3 are the stat lines artificing raises. */
  readonly line: number;
  readonly attr: AttrType;
  readonly slot: SlotId;
  readonly target: number;
  /** Value by artificing level 0–3. */
  readonly values: readonly number[];
}

export interface GearData {
  readonly id: string;
  readonly name: string;
  /** 0 armour, 1 gloves, 2 kit. */
  readonly part: number;
  readonly setId: string | null;
  readonly lines: readonly GearLine[];
}

export interface GearSetData {
  readonly id: string;
  readonly name: string;
  readonly piecesRequired: number;
  readonly skillId: string;
  readonly skillLevel: number;
}

export interface EnemyData {
  readonly id: string;
  readonly name: string;
  /** Attributes by level; index 0 is level 1. */
  readonly levels: readonly Readonly<Record<number, number>>[];
  readonly staticAttrs: Readonly<Record<number, number>>;
  /** Resistance points by element (100 = immune). */
  readonly resistance: Readonly<Record<Element, number>>;
  /** SP the team gets for a finisher on it (breakingAttackedAtbObtain). */
  readonly finisherSp: number;
  /** Stagger nodes: fractions of its stagger HP that trigger a small stagger (poiseKnotPctList). */
  readonly staggerNodes: readonly number[];
  /**
   * Super armor (EnemyAttributeTemplateTable initialSuperArmor, and
   * zeroPoiseSuperArmor while Staggered), for the `enemySuperArmor`
   * predicate (CheckSuperArmor); absent: unknown.
   */
  readonly superArmor?: { readonly initial: number; readonly staggered: number };
  /**
   * Its rank (EnemyTemplateDisplayInfoTable displayType; 555me's
   * DisplayEnemyTypeTable names them: 0 Common, 1 Elite, 2 Boss, 3 Advanced,
   * 4 Alpha), for the `enemyRank` predicate; absent when the table has no
   * entry for it (no rank a kit asks for in a simulation; a log's replay
   * stops at the question).
   */
  readonly rank?: number;
  /**
   * Control-immune: a freezing control status (Si's Immobilization, Tangtang's OLDEN STARE) doesn't stop its clock
   * (1.6: the tag 188749032 the freezes check; 1.7: their dilations `countAsControlled`; no table says per enemy). Set from the logs (packages/data/src/enemyFacts.ts,
   * with the evidence); absent: it freezes (in-game test 104: most bosses do). timeline/clock.ts controlImmune.
   */
  readonly controlImmune?: boolean;
  /**
   * A stage's rules on its statuses, which the enemy carries from its birth (EnemyTable bornBuffs, its numbers from the
   * DungeonTable paramList of the stages listing it: packages/data stageRules.ts; engine stage.ts applies them). Absent:
   * the ordinary status rules (status.ts), as on every other enemy.
   */
  readonly statusRules?: EnemyStatusRules;
  /**
   * The phases its born buff ends at a Stagger break (packages/data stageRules.ts: Hard 11's buff_eny_0091_wgshoal_hdg010
   * ends buff_eny_0090_wgabyss_State_Cold_hdg010, the boss's ×0.1 to every element but Ether, at abilityEvent 21). The
   * phase's start is the boss's own skill (its SkillData, not read): a log fixture's stageFactors entry names the buff
   * (`endsAtBreak`) and gives its start. Absent: none.
   */
  readonly breakPhases?: readonly EnemyBreakPhase[];
  /**
   * The Stagger its interrupted weaknesses deal (packages/data stageRules.ts loadWeaknessPoise, round 74): each value
   * once, ascending, over its skills that open a weakness (SkillData SetWeaknessAction, whose trigger creates an
   * interrupted buff with a `poise_value`: Hard 11's boss 100, the Rodin's 20, the Si boss's 15 and 20). An enemy
   * action `interrupt` deals one (timeline resources.ts interruptPoise). Absent: no such skill fetched.
   */
  readonly weaknessPoise?: readonly number[];
  /**
   * A number shield that takes whole hits (Hard 33's slugs: packages/data enemyFacts.ts NUMBER_SHIELD_ENEMIES) and the
   * team SP its count reaching 0 gives (BuffData buff_common_enemy_numshield_zero's ObtainCostAction, of `spKind`; the
   * stage's own unshielding is buff_common_enemy_numshield_zero_first, which gives none). Absent: no such shield.
   */
  readonly numberShield?: { readonly zeroSp: number; readonly spKind: SpKind };
  /**
   * A number shield it is born with (packages/data stageRules.ts loadOpeningShields, round 38: Gloomwald's Rage, whose
   * born buff creates buff_eny_0127_bigents_numshield with 5 stacks, 3 on Tower 19, 4 on Hard 32): while it holds,
   * buff_common_eny_numshield's −9999 product zone makes every hit deal 0 (its effects still apply); each battle, combo
   * or ultimate cast whose hit reaches it takes a stack (once per cast id), as does each Final Strike of the controlled
   * operator; the last stack's hit deals 0 too, and the count's 0 gives the team `zeroSp` SP of `spKind`. The log check
   * reads it (packages/logs enginecheck.ts fightTotals: the replay's landings before the log's first hit dealt 0); a
   * simulation doesn't (its opening deals in full). Absent: none.
   */
  readonly openingShield?: { readonly buff: string; readonly stacks: number; readonly zeroSp: number; readonly spKind: SpKind };
  /**
   * A stage's buff on the team, for the whole fight on every stage listing this enemy (packages/data stageRules.ts
   * STAGE_TEAM_BUFFS: Tower 25's buff_tower_025_combo_cd_down_on_combo, its numbers the stages' params; the engine's
   * timeline/stagerules.ts applies it). Absent: none.
   */
  readonly teamBuff?: StageTeamBuff;
  /**
   * A stage's extra Stagger on this enemy (packages/data stageRules.ts STAGE_STAGGER_BUFFS: Tower 22's 5 per instance of
   * Skill DMG it takes; the engine's timeline/stagerules.ts withStageStagger). Its buff's other part, a longer
   * Stagger, is in `staticAttrs`. Absent: none.
   */
  readonly stageStagger?: StageStagger;
  /**
   * A boss skill that trades its calm shield for an enraged one (packages/data stageRules.ts loadEnrageShields, round
   * 39: Hard 18's Skydrummer, eny_0082_hsbear_skill06_hdg018). Its cast is the boss's AI's (not in the data): a log
   * fixture's stageFactors entry names the skill and gives the cast's ms and the enraged shield's end (packages/logs
   * stage.ts stageFactorsOf, through stage.ts enrageWindows). Absent: none.
   */
  readonly enrage?: EnemyEnrage;
  /**
   * A life's end the level answers (packages/data stageRules.ts loadRevivals, round 45: the Si boss, eny_0134_jsspsi):
   * its passive skill sends the level `signal` when a hit takes its HP down to 1 (CheckHp ≤ 1; the passive's undead buff
   * keeps it there), and the boss comes back at full HP (buff_eny_0134_jsspsi_bossturn). The level's script answers
   * with the team's combos reset and SP set (`level`, round 47: engine resources.ts levelRevivalAnswer) but no energy
   * action (packages/data levelScript.ts): the logs show the team's ultimate bars full again (engine resources.ts
   * reviveTeam). A simulation names the moment with an enemy action `revival`; the log check's replay takes it from the
   * log (packages/logs stage.ts fixtureRevivals: where the enemy goes away as the damage reaches its Max HP). Absent: none.
   */
  readonly revival?: EnemyRevival;
  /**
   * How it attacks (round 82, the owner: "add enemy attacks so those combos light"): its attack skills from its
   * SkillData (packages/data enemyAttacks.ts attackSkillsOf: each skill's hit frames and elements) and its rhythm from
   * the logs (enemyAttacks.ts ATTACK_RHYTHMS: the gap between skills, the first attack, its charges). A simulation's
   * typical enemy actions (EnemyActionSpec `typical`, engine timeline/enemyattacks.ts) are drawn from it per seed.
   * Every enemy has one (the rhythm a default where no log measured it; no skill fetched: one hit at the pooled lead).
   */
  readonly attacks?: EnemyAttacks;
}

/** One of an enemy's attack skills (EnemyData.attacks): its hits' frames from the skill's start, and their elements. */
export interface EnemyAttackSkill {
  readonly skill: string;
  readonly hits: readonly { readonly frame: number; readonly element: Element }[];
}

/**
 * An enemy's attacks (EnemyData.attacks): its attack skills (the data) and when it casts them (the logs). The AI that
 * picks a skill and its moment isn't in the data: a typical schedule draws the skills uniformly, each skill's start
 * `gapSeconds` (a lognormal of coefficient of variation `gapCv`) after the previous skill's last hit, the first at
 * `firstSeconds`; a charge (Catcher's combo trigger) at `chargeFirstSeconds`, then every `chargeGapSeconds` (cv
 * `chargeGapCv`). `target`: whom an attack hits (`team`: every operator; a boss's area attacks around it).
 */
export interface EnemyAttacks {
  readonly skills: readonly EnemyAttackSkill[];
  readonly firstSeconds: number;
  readonly gapSeconds: number;
  readonly gapCv: number;
  readonly chargeFirstSeconds: number;
  readonly chargeGapSeconds: number;
  readonly chargeGapCv: number;
  readonly target: "team" | "controlled";
  /** Where the rhythm's numbers come from (the logs it was measured on, or the default's). */
  readonly evidence: string;
}

/**
 * A boss's life's end that sends the level a signal (EnemyData.revival): the passive skill that sends it and the signal,
 * and what the level's script does to the team on it (`level`; absent where the stages' scripts aren't read).
 */
export interface EnemyRevival {
  readonly skill: string;
  readonly signal: string;
  readonly level?: RevivalLevelAnswer;
}

/**
 * What a stage's level script does to the team's resources on a boss's life's-end signal (packages/data levelScript.ts
 * levelScriptSignals, round 47: the Si boss's dung02_bdg007, on its cutscene's exit): ResetComboSkill (`comboReset`:
 * every combo skill as at the fight's start, its cooldown over and no window open; engine resources.ts
 * levelRevivalAnswer) and SetAtbValue (`sp`: "start" with `_setToInitValue`, the fight's starting team SP, else that
 * many SP). No level action gives ultimate energy (the refill is the logs': resources.ts reviveTeam).
 */
export interface RevivalLevelAnswer {
  readonly comboReset: boolean;
  readonly sp?: "start" | number;
}

/**
 * A stage's ultimate energy at the fight's start (GameData.stageEnergy, packages/data tables/enemies.ts
 * loadStageEnergy, round 45): every operator's bar full. The boss-rush stages (DungeonTable dungeonCategory
 * `dungeon_bossrush`), from the logs: 98 of their 103 first ultimates in the development logs came before the gain
 * since the start paid them, 16 at under 5% of the cost (a9d7's Pogranichnik at 2.83 s); Tower 19 by its feature
 * text ("Operators enter battle with max Ultimate Energy"; 15 of its 16 short at 0). Every other stage starts at 0:
 * of the other 208 first ultimates of the tower and Hard stages' development logs, 21 came short, all but the two
 * Endministrators' of Tower 24 (2ffa, c703: an open question) by under a third of the cost.
 */
export interface StageEnergy {
  readonly start: "full";
  /** Where it comes from: the stage's kind or its text. */
  readonly why: string;
}

/**
 * What a boss's enrage skill does to the damage it takes (EnemyData.enrage), its frames from the cast's start. Hard 18:
 * the calm shield (buff_eny_0082_hsbear_hdg018_shield, ×0.5) holds from the fight's start; the skill's own buff
 * (buff_eny_0082_hsbear_skill06, ratio_damagetaken −0.9 in the product zone) adds ×0.1 over frames 15 to 73; at frame 112
 * it ends the calm shield and starts buff_eny_0082_hsbear_skill06_hdg018, whose child shield (×0.2) holds for a count
 * of layers (5 + the phase buff's stacks + the Vortices it absorbed) that each Arts Reaction or Physical Status added
 * to it takes one of, or until its Stagger break; at its end the phase buff gains a stack and the skill's cooldown
 * restarts.
 */
export interface EnemyEnrage {
  /** The enrage skill's SkillData id. */
  readonly skill: string;
  /** The shield it holds before the skill (from the fight's start), with its damage taken per element. */
  readonly calm: { readonly buff: string; readonly damageTaken: Readonly<Record<Element, number>> };
  /** The skill's own damage-taken factor (the product zone) over [from, to) frames of the cast, on top of the calm shield. */
  readonly absorb: { readonly buff: string; readonly from: number; readonly to: number; readonly factor: number };
  /** The cast's frame at which the calm shield ends and the enraged one starts. */
  readonly switchFrame: number;
  /** The enraged shield: its holder buff, its child shield's damage taken, the layers it starts with, what takes one. */
  readonly enraged: {
    readonly buff: string;
    readonly shield: string;
    readonly damageTaken: Readonly<Record<Element, number>>;
    /** Its layers' literal base (5); the phase buff's stacks and the absorbed Vortices add to it. */
    readonly baseLayers: number;
    readonly phaseBuff: string;
    /** Each Arts Reaction (tag 1474064594) or Physical Status (−6380412) added to the boss takes a layer. */
    readonly countedTags: readonly number[];
    /** It also ends at the boss's Stagger break (abilityEvent 21). */
    readonly endsAtBreak: boolean;
  };
  /** The skill's cooldown (frames), restarted at the enraged shield's end. */
  readonly cooldownFrames: number;
}

/**
 * What a stage's team buff does (EnemyData.teamBuff): Tower 25's "Combo Skill DMG Dealt +50% [dmg 0.5]. When casting a
 * combo skill, the entire team gains Combo Skill Cooldown Reduction +4% [cd 0.04] (max stacks of this effect: 40
 * [max_stack 40]) and recovers 10 [atb 10] SP."
 */
export interface StageTeamBuff {
  /** The buff's BuffData id (the holder's: its damage modifier and its cast listener). */
  readonly buff: string;
  /** Its DMG bonus (the additive DMG-bonus zone, DamageScaleProcessor in NormalCalcZone) on hits counting as this skill type. */
  readonly damage?: { readonly skillType: SkillType; readonly value: number };
  /** At every cast of this skill type by a team member (abilityEvent 30 with CheckSkillType): team SP of `spKind`, and a layer. */
  readonly onCast?: {
    readonly skillType: SkillType;
    readonly sp: number;
    readonly spKind: SpKind;
    /** A layer of a team buff that adds `value` to `attr`, each layer for the rest of the fight, at most `maxLayers` (the oldest goes). */
    readonly layer?: { readonly buff: string; readonly attr: AttrType; readonly value: number; readonly maxLayers: number };
  };
}

/**
 * A stage's extra Stagger on its enemy (EnemyData.stageStagger): Tower 22's "For every instance of Skill DMG taken by
 * Maned Measure, it suffers 5 [poise 5] additional Stagger. Effect only triggers once every 0.05 [cd 0.05]s."
 */
export interface StageStagger {
  /** The enemy's buff's BuffData id. */
  readonly buff: string;
  /** The skill types whose damage sets it off (the buff's CheckDamageDecorateMask). */
  readonly skillTypes: readonly SkillType[];
  /** The Stagger it deals, with no attacker's scalar (the buff's own DamageAction, its attacker the enemy's buff). */
  readonly poise: number;
  /** The fewest frames between two (the buff's timed marker: 0.05 s, 1.5 frames, so 2). */
  readonly cooldownFrames: number;
}

/** A phase buff an enemy's born buff ends at its Stagger break (EnemyData.breakPhases), with what it changes. */
export interface EnemyBreakPhase {
  /** The phase's BuffData id. */
  readonly buff: string;
  /** Its damage-taken multiplier per element (the buff's DamageTakenScalar attributes, formulaItem 8; 1 where it has none). */
  readonly damageTaken: Readonly<Record<Element, number>>;
  /** Its Stagger-damage-taken factor (PoiseDamageTakenScalar, formulaItem 1: × (1 + value); 1 where it has none). */
  readonly poiseDamageTaken: number;
  /**
   * The boss's Stagger-damage-taken factor outside the phase: the calm state its Stagger recovery (and its passive,
   * from the fight's start) gives it, which the phase's buff finishes (packages/data stageRules.ts calmPoiseTaken;
   * Hard 11: ×0.2, round 74). 1 where it has none.
   */
  readonly calmPoiseTaken: number;
}

/**
 * A stage's conversions between the enemy's Arts Inflictions and its Vulnerable stacks (Tower 24's Siege File stages,
 * indie_battletower024*: born buff buff_tower_023_no_guard_on_consume_inflict_enemy and the team's
 * buff_tower_023_no_guard_on_consume_inflict, read by packages/data stageRules.ts, "For every 1 stack of Arts
 * Infliction consumed or absorbed, apply 1 stack of Vulnerability and recover {atb1:0} SP. For every 1 stack of
 * Vulnerability consumed or absorbed, apply 1 stack of Arts Infliction (of the element first applied in this battle)
 * and recover {atb2:0} SP."). Each stack the rule names is applied by the operator whose hit consumed the stacks (the
 * log credits the bursts it sets off to them: c703bd6824e1's Endministrator).
 */
export interface EnemyStatusRules {
  /** Each Arts Infliction stack consumed (a reaction) or absorbed: `vulnerable` Vulnerable stacks and `sp` team SP. */
  readonly inflictionConsumed?: { readonly vulnerable: number; readonly sp: number };
  /**
   * Each Vulnerable stack consumed (a Crush, a Breach): `infliction` stacks of the fight's first Arts element, one at
   * a time (each after the first of its element an Arts Burst), and `sp` team SP.
   */
  readonly vulnerableConsumed?: { readonly infliction: number; readonly sp: number };
  /**
   * The kind of the SP both conversions give (the team buff's ObtainCostAction atbGainMethod: 0 natural, which gives
   * ultimate energy when spent, as Tower 24's does); absent: returned SP.
   */
  readonly spKind?: SpKind;
}

export interface BattleConstants {
  readonly atkRateOfMain: number;
  readonly atkRateOfSub: number;
  readonly efficiencyOfDEF: number;
  readonly maxUltimateSp: number;
  /** What a perfect dodge does (BuffData buff_common_dash, buff_common_dash_behit_listener); absent when not fetched. */
  readonly perfectDodge?: PerfectDodge;
  /** Frames from a same-element infliction to its Arts Burst's damage and event, per element (BuffData buff_common_<e>_<e>_triggered: its first tick); 0 when not fetched. */
  readonly burstDelayFrames?: Partial<Record<ArtsElement, number>>;
  /**
   * What a Staggered enemy takes on top, in the multiplicative zone (BuffData
   * buff_common_poise_break_damage_taken_scale: a defender-side ProdCalcZone
   * DamageScaleProcessor, dmg_up 0.3): the damage pipeline's one representation of Stagger (damage.ts).
   */
  readonly staggerDamageTaken: number;
  /**
   * The Stagger a Lift and a Knock Down deal of their own, before their applier's Arts Intensity and Stagger efficiency
   * (BuffData buff_physical_airborne, buff_physical_knockdown: their DamageAction's Stagger unit); no other status has one.
   */
  readonly statusStagger: Readonly<Record<"lift" | "knockdown", number>>;
}

/** A perfect dodge (BuffData; docs/kit-batches/batch-2.md, E1). */
export interface PerfectDodge {
  /** The dash's immunity: an enemy hit landing within this many frames of its start is perfectly dodged. */
  readonly windowFrames: number;
  /** SP gained (natural: it gives ultimate energy when spent). */
  readonly sp: number;
  /** The world's time scale per frame after it, the dodger exempt; cooldowns run on. */
  readonly slowdown: readonly number[];
  /** The dodger's own time scale per frame after it (it freezes in its pose). */
  readonly dodgerSlowdown: readonly number[];
  /** Frames the perfect-dodge skill holds the dodger. */
  readonly busyFrames: number;
}

/**
 * A stage's own team-SP settings (DungeonTable paramList, read by packages/data loadStageSp), for the whole fight from
 * its start; a field left out is the ordinary rule's (timeline rules.ts SP). The tower's Glaiver File stages
 * (indie_battletower016*: "After the battle begins, operators' starting SP and Max SP are increased to {atb_max:0}"
 * and "All SP recovery and regeneration {get_atb_reduce:0%}", 700 and −50%): start and max 700, both scales 0.5.
 */
export interface StageSp {
  /** SP at the fight's start. */
  readonly start?: number;
  /** The team's Max SP. */
  readonly max?: number;
  /** Regeneration's rate × this (the ordinary SP.perSecond). */
  readonly regenScale?: number;
  /** Every SP grant × this (a skill's or kit's SP, a perfect dodge's): "SP recovery". */
  readonly gainScale?: number;
  /**
   * The grants of these kinds and atbSourceTypes (SkillData spSources: 1 basic attacks, 3 skills, 0 finishers and some
   * extras) × `scale`, on top of gainScale: a stage buff's atbGainModifier (Tower 21's buff_tower_021_atb_gain_up:
   * natural SP from skills × 1 + atb, 0.7; the text calls it "SP Regen Rate"). A grant whose source type isn't known
   * isn't scaled.
   */
  readonly filteredGain?: { readonly kinds: readonly SpKind[]; readonly sourceTypes: readonly number[]; readonly scale: number };
}

export interface GameData {
  /** The data sources' commits, and the kept game version they are (packages/data/versions.json; absent in a test's hand-built data). */
  readonly provenance: { readonly sources: readonly { readonly name: string; readonly commit: string }[]; readonly gameVersion?: string };
  readonly constants: BattleConstants;
  /** Default value per attribute type (AttributeMetaTable), used where a level row has none (e.g. crit DMG 0.5). */
  readonly attributeDefaults: Readonly<Record<number, number>>;
  /** Limits per attribute type where AttributeMetaTable sets them (stats.ts clampAttr): a total outside them is held at the limit. */
  readonly attributeLimits: Readonly<Record<number, { readonly min?: number; readonly max?: number }>>;
  readonly operators: Readonly<Record<string, OperatorData>>;
  readonly skills: Readonly<Record<string, SkillData>>;
  readonly weapons: Readonly<Record<string, WeaponData>>;
  readonly gear: Readonly<Record<string, GearData>>;
  readonly gearSets: Readonly<Record<string, GearSetData>>;
  readonly enemies: Readonly<Record<string, EnemyData>>;
  /** Each stage's enemies and their levels (DungeonTable), by stage ID; the log importer reads a fight's enemy level from it. */
  readonly stages?: Readonly<Record<string, readonly { readonly id: string; readonly level: number }[]>>;
  /** The stages with team-SP settings of their own (DungeonTable paramList), by stage ID; every other stage has the ordinary ones (timeline rules.ts SP). */
  readonly stageSp?: Readonly<Record<string, StageSp>>;
  /** The stages whose team starts with energy of its own (StageEnergy), by stage ID; every other stage starts at 0 (TimelineScenario.startEnergy's default). */
  readonly stageEnergy?: Readonly<Record<string, StageEnergy>>;
  /** Food buffs a build can hold (Build.food), by item ID (UseItemTable); absent: none loaded. */
  readonly foods?: Readonly<Record<string, FoodData>>;
  /** Usable items that aren't food buffs (heals, instant ultimate energy, vouchers), by item ID: why, for the error a build naming one gets. */
  readonly notFoods?: Readonly<Record<string, string>>;
  readonly kits: Kits;
}

/**
 * A food buff (UseItemTable: a consumable whose buffs persist on one
 * operator; all of them share one stacking key, so an operator holds one at
 * a time). Its buffs' attribute modifiers act like any other panel line
 * from the fight's start for `duration` seconds (stats.ts computeStats).
 */
export interface FoodData {
  /** The item ID, e.g. item_corp3_animal_1. */
  readonly id: string;
  readonly name: string;
  /** Seconds every one of its buffs lasts (the loader checks they agree with the item). */
  readonly duration: number;
  /** Its buffs (BuffData), each with its attribute modifiers at the item's values. */
  readonly buffs: readonly { readonly buffId: string; readonly modifiers: readonly AttrModifier[] }[];
}

// ── Kits: hand-written hit structure (docs/design/data.md#skills-and-buffs-from-skilldata--buffdata) ──

/** One kind of hit of a skill. Its multiplier is the product of the named blackboard values. */
export interface KitHit {
  readonly id: string;
  readonly label: string;
  readonly scale: readonly string[];
  /**
   * How many times the hit lands per use: a number, or a value judged at the cast for its caster (before a
   * `requires` uses stacks up; a triggered hit's when its action runs), e.g. one per Thunderlance on the field;
   * 0 lands nothing. Each landing is its own hit.
   */
  readonly count: ValueExpr;
  /** Event keys battle logs use for this hit (skill, projectile or ability-entity IDs). */
  readonly events: readonly string[];
  /**
   * Frame of each landing from the skill's start (30 FPS), when known; with a count that's a value, landings
   * past the list repeat its last frame, `framesEvery` frames apart.
   */
  readonly frames?: readonly number[];
  /** A count that's a value: frames between landings past `frames` (default 0: all at its last frame). */
  readonly framesEvery?: number;
  /** Which skill-type damage bonus applies (enhanced basic attacks during an ultimate are still "basic"); `none` for triggered hits of no skill type. */
  readonly damageType: SkillType | "none";
  readonly element: Element;
  /** What each landing does to the enemy's arts state (inflictions, forced reactions), in order. */
  readonly applies?: readonly KitApplication[];
  /** The hit only happens if the operator's stack is in range when the skill is cast; it may use the stack up. */
  readonly requires?: StackRequirement;
  /** Stacks the operator gains when the hit lands (after `applies`). */
  readonly gains?: readonly StackGain[];
  /** The hit's own bonuses from its skill's values, e.g. a projectile's extra damage bonus on its first target. */
  readonly bonuses?: readonly HitBonus[];
  /**
   * For this hit only, every modifier of a zone that reaches it (anyone's:
   * the panel's, buffs, the enemy's debuffs and statuses, only those reaching
   * the hit's element; an all-element one counts) × `value`, judged as it
   * lands: a damage unit's target-side InstantModifyAttribute with
   * formulaItem 8 on the zone's attribute (Last Rite's ultimate: attribute 73,
   * Cryo Susceptibility × `rate`; fixtures/zmdlogs-b7b3762d5da8.json, both
   * slashes ×1.1811 = (1 + 1.5 × 0.568) / 1.568: the whole zone, not her own
   * part).
   */
  readonly zoneScale?: readonly { readonly zone: Zone; readonly value: ValueExpr }[];
  /**
   * A periodic hit with the applier's side snapshotted (DamageAction
   * `takeAtkSnapshot`): a `buffTick` trigger's hit takes the ATK modifiers
   * (effects.ts ATK_SNAPSHOT_ZONES: ATK and the attributes behind it) its
   * owner had when the ticking buff was applied, not at the tick; its DMG
   * bonus, Amp, crit and the enemy's side are read at the tick (Rossi's
   * bleed, until 2026-11-22 snapshotted whole). Combustion keeps the whole
   * attacker side by itself (status.ts, SNAPSHOT_ZONES).
   */
  readonly atkSnapshot?: boolean;
  /** A Final Strike (SkillData decorate-mask bit 2097152, set by the data loader). */
  readonly finalStrike?: boolean;
  /** A dive attack's landing (SkillData decorate-mask bit 1024, set by the data loader). */
  readonly dive?: boolean;
  /** A literal multiplier from the skill graph (e.g. a SimpleCalcBB ÷ 2 splitting a value over two arrows). */
  readonly factor?: number;
  /** Damage computed as an arts reaction or burst (no skill-type bonus, level coefficient, Arts Intensity), times `scale`. */
  readonly reaction?: { readonly kind: "burst" | "reaction"; readonly element: ArtsElement; readonly level?: number };
  /**
   * Damage computed as a physical status's hit (no skill-type bonus; that status's level coefficient and Arts
   * Intensity; its kind for modifiers), times `scale` in place of the status's own base: a skill's "Crush DMG"
   * (DamageAction decorate-mask bit 16384; Mi Fu's World Splitter).
   */
  readonly status?: "crush";
  /** Extra multipliers that apply only in a situation (e.g. Typhoeus's burst ×1.3 when the enemy has a Nature infliction as the shot lands). */
  readonly extraScale?: readonly { readonly value: ValueExpr; readonly if: Predicate }[];
  /** A multiplier computed from values (e.g. `atk_scale2 + n × atk_scale2_1`), times `scale`. */
  readonly scaleValue?: ValueExpr;
  /**
   * What the hit's multiplier multiplies instead of ATK (MultiplyAttributeCalculation
   * on another attribute, e.g. 300 + 5 × DEF: Catcher's P1); every other zone as usual.
   */
  readonly base?: ValueExpr;
  /** The hit happens only in this situation, judged as it lands (before its own effects): a mode (Arcane), an enemy status (Estella's combo on a Solidified target)… */
  readonly if?: Predicate;
  /**
   * Alternatives of one landing (an IfElse in the skill graph): hits with the
   * same branch are judged together on the situation before any of them
   * lands, and only the first in kit order whose `if` holds lands, landing by
   * landing.
   */
  readonly branch?: string;
  /** Kit buffs (OperatorKit.buffs) this hit applies when it lands. */
  readonly buffs?: readonly BuffApplication[];
  /** Ultimate energy the operator gains when the hit lands (SkillData ObtainCostAction, e.g. a combo's `usp`), after its own effects. */
  readonly energy?: ValueExpr;
  /** SP the hit gives when it lands (SkillData ObtainCostAction costType 1 at this hit); then the skill's `atb` isn't added to its first hit. */
  readonly sp?: ValueExpr;
  /** Its kind; by default the skill's data says (SkillData.spKinds for a plain key), else returned. */
  readonly spKind?: SpKind;
  /**
   * The SP comes before the hit's damage (SkillData ObtainCostAction before the DamageAction in the same tick):
   * triggers on it act before the damage, so a buff they apply counts for this hit. Default: after the damage.
   */
  readonly spBeforeDamage?: true;
  /** Stagger damage the hit deals (SkillData damage units of damageAttributeType 1, e.g. the skill's `poise`). */
  readonly poise?: ValueExpr;
  /** Its stagger counts only while its operator is controlled (onlyEnableForMainChar, Final Strikes). */
  readonly poiseControlledOnly?: boolean;
  /**
   * A landing that deals only its `poise` (a SkillData DamageAction whose units are all stagger units): Stagger,
   * nodes and `staggered` events, no damage, crit or `hit` event; `scale` is empty.
   */
  readonly poiseOnly?: true;
  /**
   * Its frame is its projectile's launch, not its landing: the kit compiler sets it for a hit logged under a skill its
   * skill (or a file it reaches) launches with LaunchProjectile (packages/data skillData.ts projectileSkills), which
   * flies to the enemy for a time the data doesn't give (Liino's Pyrotechnics 0.1–0.8 s of the world's time). An
   * ability entity's hits (SpawnAbilityEntity) don't have it. The log placement reads it (logcasts.ts).
   */
  readonly travels?: true;
  /**
   * What deals it isn't on its operator's body: a projectile, an ability entity or a buff on the enemy, by the files its
   * skill reaches (packages/data skillData.ts thrownFrom) or its kit. It is on its operator's clock as every hit of
   * theirs, but their own ultimate's stop holds it (timeline/clock.ts slowDown; docs/design/timeline.md). A buff on
   * the operator's own body runs on through it (Arcane's combo).
   */
  readonly thrown?: true;
  /**
   * A projectile its operator launches from where she stands, aimed by no press of hers (a buff's tick, a timer):
   * off the field she follows the controlled operator, so it reaches the enemy only as often as the controlled
   * operator's reach keeps her near it (engine assumption follower-reach scales its damage by one of these shares;
   * what it gives the team, its heals and buffs, comes either way): the logs' share of its landings by the controlled
   * operator's reach class (timeline/reach.ts reachClass), and `close` the best logs' (close play). Liino's song
   * beats and finale (scripts/probes/liino/reach.ts).
   */
  readonly followsControlled?: FollowerShares;
  /**
   * Of a hit a projectile, an ability entity or a buff deals, the skill frame that leaves the skill's timeline on, one for each
   * landing or one for all. Until then it's the cast's own, so cutting the cast or a jump over the launch drops it and a
   * jump before it moves it; after it, it lands whatever happens. The kit loader reads it from the data
   * (packages/data kitMatch.ts hitFacts) and refuses a skill's hit from another file without it, so a shot not yet thrown
   * never outlives its cast: in the logs none due over 15 frames after the cut landed (scripts/probes/timing/cut-shots.ts;
   * docs/design/timeline.md "Starting a skill ends the operator's current one").
   *
   * It also delays the operator's next cast: another cast may cut this one only once its own launches are out
   * (timing.ts ownHitsLanded), so a late launch holds back every later cast of the operator that isn't `beside` it or
   * timed (Liino's finale, out at 508 of her stance, which she leaves by her battle button: her kit writes 0).
   */
  readonly launch?: number | readonly number[];
  /**
   * A channel's ticks capped per target before the channel ends (SkillData ChannelingAction maxCountPerTarget; the kit
   * compiler sets it from the data): `frames` are the earliest, for an enemy in reach from the channel's start, which
   * is where the engine lands them; an enemy that comes into reach later takes them later, up to this skill frame (the
   * channel's end). Si's attack 4: 6 ticks at frames 5–20 of a channel to frame 40. The log placement reads it
   * (logcasts.ts: no landing of a cast's channel past it). split:channel-end
   */
  readonly latestFrame?: number;
  /**
   * A hit a buff's timeline deals (a buff the cast puts on its operator whose triggers strike): on the
   * world's clock, so every slow-down holds it, the operator's own ultimate stop too (Zhuang Fangyi's Thunder Strikes
   * from buff_chr_0030_zhuangfy_normal_skill_trigger_sword: the logs resume them at her ultimate's end, d774 102.17 s,
   * 4d60 157.42 s). As a trigger's `world` hits (docs/design/timeline.md "Waiting on the enemy's clock").
   */
  readonly world?: true;
  /**
   * Its damage comes this many frames after the landing, on the enemy's clock (time stops hold it): a buff the landing
   * puts on the enemy deals it once its triggerInterval has passed (Typhoeus's Power Shot burst,
   * buff_common_natural_natural_triggered_typhoea, 0.35 s). What the landing does (applications, gains, buffs, SP,
   * energy, used-up stacks) happens at its frame, and the damage reads what that consumed; the hit event, its Stagger
   * and a burst's event come with the damage.
   */
  readonly enemyDelay?: number;
  /**
   * Of a delayed hit: the frames a hit-stop its cast makes at its landing holds the enemy's clock before its damage
   * (a timeDilation trigger on the skill's hits holding the target), which the log gives on top of `enemyDelay`. The
   * kit loader derives it (kits.ts withHitStopHolds); the engine holds the damage by the trigger itself. Typhoeus's
   * Power Shot burst after her 5th arrow: 8.
   */
  readonly enemyHeld?: number;
  /**
   * Per landing (its frames, a count past them included), the frames the hit-stops of its own cast hold the operator
   * before it lands (the unconditional timeDilation triggers on the skill's cast, their delay before the landing's
   * frame): the log gives the landing that much after its kit frame. The kit loader derives it (kits.ts
   * withOwnHitStops); the engine holds the hit by the triggers themselves. Rossi's perfect combo hit: 10.
   */
  readonly ownHeld?: readonly number[];
  /**
   * Fixed DMG: the hit deals exactly this value (no ATK, zones, crit, DEF,
   * RES or Staggered multiplier; SkillData damageType 8), and `scale` is
   * empty. A triggered hit's value is judged when its trigger fires.
   */
  readonly fixedDamage?: ValueExpr;
  /** Whom the hit heals (an event for heal triggers; amounts aren't modelled). */
  readonly heals?: Exclude<HealTarget, "eventOperator">;
  /**
   * A random number of the cast's landings happen (Ardelia's sheep fly at random: in-game test 96): an empirical
   * distribution of the count, each observed count equally likely, by potential. See LandedCount.
   */
  readonly landedCount?: LandedCount;
}

/**
 * How many of a skill hit's landings in one cast happen (KitHit.landedCount): `counts` are observed counts, each
 * equally likely; `fromPotential` replaces them from a potential on (the highest key at most the build's). The
 * landings they're out of are the cast's planned ones: its frames, less those its jumps decided at the cast skip
 * (timeline/casting.ts). Damage only: the hit has no effects of its own beyond its damage and hit event.
 *
 * - `expected` crits and `distribution` (also `never` / `always`): every planned landing lands, its damage × E[N] / L;
 *   the distribution counts the cast's landings as a random sum (moments.ts compoundMoments).
 * - `rolled`: N is drawn from the counts and N of the L landings chosen uniformly at random (stream `landed`).
 * - TimelineOptions.landedCounts `least` / `most`: the fewest / most observed, the first ones landing (bounds).
 */
export interface LandedCount {
  readonly counts: readonly number[];
  readonly fromPotential?: Readonly<Record<string, readonly number[]>>;
}

/**
 * The share of a follower's projectile's landings that reach the enemy (KitHit.followsControlled), by the reach class of
 * the operator controlled at its landing (timeline/reach.ts reachClass: `melee` attackRangeType 0, `ranged` a ranged
 * basic attack whose own castDistance is at most FAR_CAST_DISTANCE or the game's, `far` beyond it), and `close` the share close play
 * reaches (the best logs'). Each from 0 to 1. A kit writes the evidence in the hit's note.
 */
export interface FollowerShares {
  readonly melee: number;
  readonly ranged: number;
  readonly far: number;
  readonly close: number;
}

/** The observed counts of a landed-count hit for a potential (LandedCount.fromPotential: the highest key at most `potential`). */
export function landedCountsAt(lc: LandedCount, potential: number): readonly number[] {
  const keys = Object.keys(lc.fromPotential ?? {}).map(Number).filter((p) => p <= potential).sort((a, b) => b - a);
  return keys.length ? (lc.fromPotential as Record<string, readonly number[]>)[String(keys[0])] as readonly number[] : lc.counts;
}

/**
 * An application to the enemy's arts state as kits write it: it can depend
 * on the situation (`if`, judged when it happens, after earlier ones), and
 * its stacks can be values (e.g. up to the room left in a stack).
 */
export type KitApplication = (
  | Exclude<HitApplication, { readonly kind: "infliction" | "consumeInfliction" | "physicalStatus" | "forcedReaction" }>
  /**
   * `level` judged when it happens, after the hit's earlier applications:
   * `{consumed: true}` is the stacks the preceding `consumeInfliction` took
   * (ForceSpellStatusAction `consumedLayer`); 0 applies nothing. `extraSeconds`
   * is added to this application's duration only.
   */
  | (Omit<Extract<HitApplication, { readonly kind: "forcedReaction" }>, "level" | "extraSeconds"> & { readonly level?: ValueExpr; readonly extraSeconds?: ValueExpr })
  /** `status: "event"`: the physical status of the event behind it (a combo's: the one that opened its window). */
  | (Omit<Extract<HitApplication, { readonly kind: "physicalStatus" }>, "status"> & { readonly status: Extract<HitApplication, { readonly kind: "physicalStatus" }>["status"] | "event" })
  /**
   * `element: "event"`: the infliction element of the event behind it (a combo's: the one that opened its window, as
   * the combo is cast). `element: "window"`: the element of the latest event its owner's combo-window trigger saw, as
   * the application happens (a reaction's: the infliction it consumed; for a combo's hit, landing.ts windowSourceAt).
   */
  | (Omit<Extract<HitApplication, { readonly kind: "infliction" }>, "stacks" | "element"> & { readonly element: Extract<HitApplication, { readonly kind: "infliction" }>["element"] | "event" | "window"; readonly stacks?: ValueExpr })
  | (Omit<Extract<HitApplication, { readonly kind: "consumeInfliction" }>, "stacks"> & { readonly stacks?: ValueExpr })
) & {
  readonly if?: Predicate;
  /**
   * A hit's application that runs (and has its `if` judged) after the hit's
   * damage, for data where a FinishBuffByTag or consumption follows the
   * DamageAction (Wulfgard's extra shot keeps the Electrification it then
   * consumes). Default: before the damage, which sees it (Gilberta's and
   * Arcane's logs). Hits only.
   */
  readonly afterDamage?: boolean;
};

/** What an event behind an effect was, for applications that repeat it (`element: "event"`, `status: "event"`: Antal's combo; `element: "window"`: Arcane's touch). */
export type EventSource = { readonly kind: "infliction"; readonly element: ArtsElement } | { readonly kind: "physical"; readonly status: PhysicalStatus };

/**
 * The arts-state application a kit application amounts to, with its values
 * resolved; null when it repeats the event behind it and that event isn't
 * of its kind (an infliction-opened combo window and a `status: "event"`),
 * or when it's a forced reaction of level 0 (nothing consumed). `window`: what
 * the owner's combo-window trigger last saw (`element: "window"`).
 */
export function resolveApplication(app: KitApplication, value: (v: ValueExpr) => number, source?: EventSource, window?: EventSource): HitApplication | null {
  if (app.kind === "infliction" && (app.element === "event" || app.element === "window")) {
    const from = app.element === "event" ? source : window;
    if (from?.kind !== "infliction") return null;
    return resolveApplication({ ...app, element: from.element }, value);
  }
  if (app.kind === "physicalStatus" && app.status === "event") {
    if (source?.kind !== "physical") return null;
    return resolveApplication({ ...app, status: source.status }, value);
  }
  const { if: _if, afterDamage: _after, ...rest } = app;
  if ((rest.kind === "infliction" || rest.kind === "consumeInfliction") && rest.stacks !== undefined) return { ...rest, stacks: value(rest.stacks) } as HitApplication;
  if (rest.kind === "forcedReaction") {
    const { level, extraSeconds, ...plain } = rest;
    const n = level === undefined ? undefined : value(level);
    if (n === 0) return null;
    const extra = extraSeconds === undefined ? 0 : value(extraSeconds);
    return { ...plain, ...(n !== undefined ? { level: n } : {}), ...(extra !== 0 ? { extraSeconds: extra } : {}) };
  }
  return rest as HitApplication;
}

/**
 * The frames of a hit's `n` landings (KitHit.count, resolved): its `frames` in order, landings past them at
 * the last one plus `framesEvery` per landing; frame 0 without frames.
 */
export function landingFrames(hit: Pick<KitHit, "id" | "frames" | "framesEvery">, n: number): number[] {
  if (!Number.isInteger(n) || n < 0) throw new EngineError(`hit ${hit.id} lands ${n} times: a count is a whole number ≥ 0`);
  const frames = hit.frames ?? [];
  const last = frames.length ? (frames[frames.length - 1] as number) : 0;
  return Array.from({ length: n }, (_, i) => (i < frames.length ? (frames[i] as number) : last + (i - Math.max(0, frames.length - 1)) * (hit.framesEvery ?? 0)));
}

/** The skill frame a hit's landing `i` leaves its cast on (KitHit.launch), or null where only its landing does. */
export function launchOf({ launch }: Pick<KitHit, "launch">, i: number): number | null {
  if (launch === undefined || typeof launch === "number") return launch ?? null;
  return launch[Math.min(i, launch.length - 1)] as number;
}

/**
 * How many frames after its kit frame a hit's damage is logged: a delayed hit's (KitHit.enemyDelay plus the hit-stop its
 * landing holds the enemy by, KitHit.enemyHeld) and its landing `k`'s held by its own cast's hit-stops (KitHit.ownHeld),
 * or undefined for a hit that is neither. The one reading of the fact the
 * log check's placement (logcasts.ts loggedFrames) and its views (views.ts's slot frame) share (round 33, the
 * round-34-hitstop report point 2: the hit-stop round moved 8 of the burst's frames into enemyHeld and the placement
 * and the views read the raw field apart).
 */
export function loggedDelay(h: Pick<KitHit, "enemyDelay" | "enemyHeld" | "ownHeld">, k: number): number | undefined {
  const own = h.ownHeld?.[k];
  if (h.enemyDelay === undefined) return own;
  return h.enemyDelay + (h.enemyHeld ?? 0) + (own ?? 0);
}

/** How an operator's kit changes the statuses it applies (Arcane's talent: Corrosion lasts longer and shreds more). */
export interface StatusTweak {
  readonly status: ReactionStatus;
  /** Seconds added to the status's duration. */
  readonly extraSeconds?: ValueExpr;
  /** Multiplier on its strength cap (Corrosion's shred cap). */
  readonly capScale?: ValueExpr;
  /** Where plain value keys come from. */
  readonly skill?: string;
}

export interface BuffApplication {
  readonly buff: string;
  /** Only in this situation (judged when the hit lands, after its applications). */
  readonly if?: Predicate;
  /** Whether the buff already acts on this hit (default: it doesn't; logs differ by skill). */
  readonly beforeDamage?: boolean;
  /** This application's seconds instead of the buff's (the CreateBuffAction's assigned duration; trigger action `buff` has it too). */
  readonly duration?: ValueExpr;
  /**
   * It ends at this skill frame of its operator's current skill, or when that
   * skill ends sooner (CreateBuffAction autoFinishByAction in a clip shorter
   * than the cast); trigger action `buff` has it too.
   */
  readonly untilFrame?: number;
  /**
   * A new instance that ends where the operator's active one ends (it replaces that one; with none active, the buff's
   * own duration): the data's SaveBuffLifeTime remain_time passed on as the new buff's duration (Camille's Vesperwings
   * moving to the next target with the time it had left).
   */
  readonly keepEnd?: true;
}

/** Kept for the kit loader's error messages; values are ValueExprs (expr.ts). */
export type ValueSpec = ValueExpr;

export interface KitBuffModifier {
  /** A damage zone… */
  readonly zone?: Zone;
  /** …or an attribute (mapped to its zone like any stat; one that doesn't act on hits, e.g. Ultimate Gain Efficiency 44, is read where the game reads it). One of the two. */
  readonly attr?: AttrType;
  readonly value: ValueExpr;
  /** One modifier per listed element; any element when absent (zones only). */
  readonly elements?: readonly Element[];
  readonly skillType?: SkillType;
  readonly onlyKinds?: readonly HitKind[];
  /** Only while this holds at each hit (judged per hit for the hitter: `enemyControl`, `enemyStatus`, …). */
  readonly if?: Predicate;
  /**
   * An attribute's percentage (BuffData formulaItem 6; the loader takes it
   * from the game buff): while active it adds value × (base + Σ add) of the
   * receiver's panel line (× its Π multiply), the panel formula's percent
   * slot, summed with the panel's percentages, not compounded with them.
   * Only for attributes read where the game reads them (DEF, Strength, …),
   * not those feeding a zone. Strength, Agility, Intellect and Will (flat
   * or percentage) also raise ATK through its attribute bonus, as the
   * panel computes it (effects.ts zone `attribute`).
   */
  readonly percent?: boolean;
  /**
   * Only on landings with any of these decorations (BuffData
   * CheckDamageDecorateMask: Final Strikes, finishers, dive attacks), for a
   * zone, an attribute feeding one, or Stagger efficiency (26), which the
   * Stagger of the landings it reaches reads with this modifier's filters.
   */
  readonly decorations?: readonly HitDecoration[];
}
export interface KitBuff {
  /** Unique within the kit. Reapplying replaces the active instance and resets its duration. */
  readonly id: string;
  readonly label: string;
  /** A state the player sees without buff icons (on the character or its skill button): rule lists may read it (policy.ts buff cue), in these words. */
  readonly visible?: VisibleState;
  readonly target: "self" | "team" | "enemy";
  /** Seconds (0: not applied, e.g. below the potential that unlocks it); absent: until something ends it. */
  readonly duration?: ValueExpr;
  /** Layered: up to this many instances from one owner, each with its own duration (BuffData stackingType 2 / 11); at the maximum a new one replaces the oldest. */
  readonly maxStacks?: ValueExpr;
  /** Layers share one timer that each new layer refreshes (BuffData stackingType 8 or 10; the loader sets it from the game buff). */
  readonly sharedTimer?: boolean;
  /**
   * While active, its owner's basic-attack input is this skill (a
   * ComboCacheAction in the game buff's buffEvent 5; the loader sets it from
   * the game buff): it starts as a chain head or inside any window listing
   * it, another step's open chain window doesn't defer it, and the owner's
   * other basic attacks (not finishers) can't start. Judged at the start.
   */
  readonly basicAttack?: string;
  /**
   * A team buff that counts as one Link stack while active: the next battle
   * skill or ultimate that uses Link uses it too, and that ends it
   * (Akekuri's talent 2: global_buff_combo_trigger).
   */
  readonly link?: boolean;
  /** A team buff reaches only the members this holds for (judged per member at application, the applier as owner: `isOwner`, `operatorProfession`, …). */
  readonly recipients?: Predicate;
  /**
   * Consumed by the next cast of these kinds by someone it reaches (Link,
   * Jade Vessel's combo bonus): it then acts on that cast's hits only, and
   * on no others (or as `consumedScope` says).
   */
  readonly consumedBy?: readonly SkillType[];
  /**
   * What a consumed buff acts on: `cast` (default), the consuming cast's own
   * hits only (a damage modifier that checks the cast ID, CheckSkillCastId:
   * Jade Vessel, Bonekrusha, Type 50 Yinglung); `whileCasting`, every hit of
   * the consuming caster from the cast until it ends (cut short or run out)
   * and the cast's own hits after (a buff the game attaches to the cast,
   * CreateBuffAttachingSkill: Grand Vision's Physical DMG also on the
   * Endministrator's Crush and crystal hit, fixtures/pending/zmdlogs-7e19489ae503.json
   * t=33734). The loader sets it from the data where it can tell.
   */
  readonly consumedScope?: "cast" | "whileCasting";
  /** While active, its owner gains no ultimate energy (SkillData / BuffData RefrainObtainUsp, e.g. for as long as an ultimate's state lasts). */
  readonly blocksEnergy?: boolean;
  /** Periodic: a `buffTick` event every this many seconds while active (Liino's soundwave every 3 s), for triggers. */
  readonly every?: ValueExpr;
  /** The first tick comes when it's applied (default: one interval later). */
  readonly tickOnApply?: boolean;
  /**
   * No tick on its end frame: it ends before a tick due then (default: that tick comes first, as Rossi's 25 s bleed
   * ticking every 1 s from its application logs 26 ticks). Liino's Cosmovoice song, 15 s ticking every 1.5 s from its
   * start: the logs have 10 beats, never 11.
   */
  readonly noTickAtEnd?: boolean;
  /**
   * A skill of the kit whose cast-event key a battle log records each tick under, without damage (Liino's Vocalist
   * Stance beats under her battle skill): the log check's replay reads such an event while the buff is on as a tick
   * there, not a press (cli buffreplay.ts). The engine doesn't read it.
   */
  readonly ticksLoggedAs?: string;
  /**
   * A battle log shows each tick by the hits a trigger on it (`buffTick`) fires (Liino's volleys): the log check's replay
   * holds or brings its ticks to those logged casts' starts (cli holdinputs.ts loggedTickLandings). The engine doesn't
   * read it.
   */
  readonly ticksShownByHits?: boolean;
  /**
   * Its end is a fixed time after its tick: one game timer gives both (Arcane's Imprisonment, whose one tick at
   * trigger_time = duration − 0.5 s casts its explosion). Where the log check's replay moves a tick to the log's
   * (ticksLoggedAs, ticksShownByHits), its end moves as far (cli holdinputs.ts loggedTick, heldTicks). The engine
   * doesn't read it.
   */
  readonly endFollowsTick?: boolean;
  /**
   * An enemy buff whose timer and ticks run on through a freezing control status on the enemy (Si's Immobilization,
   * which holds the other debuffs: timeline/actions.ts runTriggers). Arcane's Imprisonment: b6aa15281db4 at 19.56 s
   * (Si's freeze inside it) and ad7f5ee2c91c at 3.91 s end on time, not 1–1.5 s later.
   */
  readonly runsThroughFreeze?: boolean;
  /**
   * An enemy buff its owner's ability entity holds while the entity finds its target: the entity checks every `every`
   * seconds from the buff's application and, its target gone, finishes, the buff with it (Camille's Vesperwings:
   * buff_chr_0033_camille_normal_skill_bat_checktarget, triggerInterval 0.5, FinishOwnerAction; the buff
   * autoFinishByAction on the entity's skill). The log check's replay ends it at the first check after the enemy left
   * (an away stretch), as the kit's assumption `assumption` reads it (readings `kept`, `away`, `listed`: cli
   * buffreplay.ts targetLosses). The engine doesn't read it: a simulation's enemy never leaves.
   */
  readonly targetCheck?: { readonly every: number; readonly assumption: string };
  /**
   * A child of another buff of the kit (CreateBuffAction asChildBuff in the parent's game buff): applied with it for the
   * same time. Where the log check's replay moves the parent's end (endFollowsTick), an instance that ended with it
   * moves too (cli holdinputs.ts movedTick). The engine doesn't read it: the kit gives both the same duration.
   */
  readonly childOf?: string;
  /**
   * Ends with the action that applied it (CreateBuffAction autoFinishByAction):
   * when its owner's current skill ends or the owner starts another one.
   * Applied while its owner isn't in a skill, it isn't applied.
   */
  readonly endsWithCast?: boolean;
  /**
   * An enemy buff that records `rate` × the damage of every hit on its
   * target while active, from anyone (reactions and ticks included, Fixed
   * DMG hits not); `buffEnded` triggers read the total as
   * `{eventRecorded: true}`. Si's Artful Intent (unique: kit-unique.md).
   */
  readonly records?: { readonly rate: ValueExpr };
  /**
   * Instances in the same group don't add up, whoever applied them: only the
   * strongest of each modifier counts. Set by the data loader from the game
   * buff the kit buff stands for (BuffData stackingType 1, "effects of the
   * same name don't stack"), e.g. Arts Susceptibility from two operators.
   */
  readonly stackGroup?: string;
  /**
   * Instances of one buff with a priority (BuffData stackingType 1 with a
   * priority key; the loader sets it from the game buff, `maxStackCnt` or
   * the applying skill's `maxStackCntKey`): a reapplication by the same owner
   * keeps up to this many instances (0: no limit), each with its own
   * duration, and only the strongest acts (its `stackGroup`); a weaker one
   * doesn't replace a stronger one. At the limit the weakest instance goes
   * (ties: the oldest), the new one included: an interim, as the data
   * doesn't say which (batch 3 B1). Its `buffEnded` comes with the last one.
   */
  readonly instances?: ValueExpr;
  /**
   * What instances in a stack group are ranked by (BuffData
   * stackingSettings.priorityKey): `value` at application, for an applier
   * among `skills` (absent: every applier), else `otherwise`. The loader
   * sets it (`from`): `effect`, the priority key is what one of the game
   * buff's attribute modifiers reads, so the value of the kit modifier
   * standing for it; `kit`, the kit states it (a kit buff's `priority`, a
   * ValueExpr) where the game fills the key at creation from another value
   * and no attribute modifier reads it; `key`, the key itself, from the
   * skills that have it, the game buff's own value for the others.
   * tests/kits-priority.test.ts checks the choice against every
   * CreateBuffAction in the data. The highest acts whole (ties: the
   * latest), and at the instance limit the lowest goes. A group without a
   * priority key: the latest applied acts (an interim; the data says no
   * more).
   */
  readonly priority?: { readonly from: "effect" | "kit" | "key"; readonly value: ValueExpr; readonly skills?: readonly string[]; readonly otherwise?: number };
  /** The BuffData buff it stands for (kits name it; predicates and triggers by game buff read it). */
  readonly gameBuff?: string;
  /**
   * Further BuffData buffs a battle log lists its effects under (beside gameBuff and the affix buffs the game buff's
   * Susceptibility and Amp actions create): the game gives them in its place to some recipients. The log check
   * verifies its modifiers against them rather than adding them (cli logcheck.ts); the engine doesn't read it.
   */
  readonly loggedAs?: readonly string[];
  /**
   * What it is for category triggers and the `operatorBuff` predicate, in
   * place of what its modifiers say (buffs.ts buffReach): e.g. `[]` for a
   * buff that only raises an active Amp's rate (an EnhancedAction), which
   * isn't gaining one. The loader sets it, with `shield`, for a buff whose
   * game buff has the shield tag (−1757502026).
   */
  readonly categories?: readonly BuffCategory[];
  readonly modifiers: readonly KitBuffModifier[];
}

export interface HitBonus {
  readonly zone: Zone;
  /** Blackboard key of the hit's skill, at the build's level, after potentials. */
  readonly key: string;
}

/** An operator's own counter, e.g. Laevatain's Melting Flame. */
export interface StackDef {
  readonly id: string;
  readonly label: string;
  /** A stack the game's HUD shows: rule lists may read it (policy.ts stacks cue). */
  readonly visible?: { readonly why: string };
  readonly max: number;
  /** At the start of a fight (default 0), e.g. from a talent's attached buff: `{ key, skill }`. */
  readonly initial?: ValueExpr;
  /**
   * The game buff whose layers carry the count, for the views (`efsim kit`'s Stacks: does a log list it?); the engine
   * never reads it (round 54, the round-52-views-records report point 2: it was parsed out of the kit file's note).
   */
  readonly gameBuff?: string;
}

/**
 * An open reading of a kit (docs/design/rules.md "Rule-based rotations", assumption switches): its readings by ID with what
 * each says, the one the kit stands by, and the in-game test that decides it.
 */
export interface KitAssumption {
  readonly id: string;
  readonly test?: string;
  readonly question: string;
  readonly default: string;
  readonly readings: Readonly<Record<string, string>>;
}

/** A kit buff the player sees (KitBuff.visible): after the operator's name while it's on and off ("is hovering", "is on the ground"), and how it shows. */
export interface VisibleState {
  readonly on: string;
  readonly off: string;
  readonly why: string;
}

export interface StackRequirement {
  readonly stack: string;
  /** Judged at the cast, before the cast uses anything up. */
  readonly atLeast?: number;
  readonly below?: number;
  /**
   * What the hit uses up: all of the stack (true), or this many (a value).
   * A cast uses a stack up once, by the largest amount its happening hits
   * name (two hit entries of one Power Shot use one arrow).
   */
  readonly consume?: boolean | ValueExpr;
  /** When it's used up: at the cast (default), or when the requiring hit lands (Laevatain's Melting Flame, after earlier hits added to it). */
  readonly consumeAt?: "cast" | "hit";
}

export interface StackGain {
  readonly stack: string;
  /** Only in this situation (judged when it happens). */
  readonly if?: Predicate;
  /** How many, e.g. 1, or `{ consumed: true }` for the infliction stacks this hit consumed. */
  readonly amount: ValueExpr;
}

export interface KitSkill {
  readonly skillId: string;
  readonly label: string;
  /**
   * What kind of action casting it is (basic attacks need the operator to be
   * controlled; combos need their window). Not always the skill's level group:
   * Laevatain's enhanced attacks level with her ultimate but are basic attacks.
   */
  readonly kind: SkillType;
  /**
   * When the team's energy for the SP it spends comes, in parts (SkillData
   * CreateBuff buff_common_obtain_ultimate_sp, each with its `ratio`): frames
   * from the cast; a part the cast is cut short before, or whose `if` (for
   * the caster) doesn't hold at its frame, gives nothing; a part with a
   * `launch` comes from something the skill leaves behind on that frame (an
   * ability entity), so a cut or a jump after it doesn't drop it. All at the
   * cast when absent.
   */
  readonly teamEnergy?: readonly { readonly frame: number; readonly ratio: number; readonly if?: Predicate; readonly launch?: number }[];
  /**
   * When the skill's conditional jumps (SkillTiming.jumps, by their frame
   * `at`) are taken: `if` judged for the caster at the cast (the data's
   * conditions read state the skill sets up as it starts, e.g. Laevatain's
   * has_max_energy at frame 3). A conditional jump not listed isn't taken;
   * `to` tells apart two jumps from the same frame (an IfElse's branches).
   * `reading`: listed only under that reading of one of the kit's assumptions (as KitTrigger.reading), for a condition
   * the simulation can't read (Kay's combo paths by the target's distance: kit assumption kay-combo-path); `if`
   * absent: always, where listed. `off`: a reading's jump the run's readings leave out (context.ts underReadings):
   * not taken. The log check takes a jump with a `reading` as the cast's landings show it, whatever the run's reading
   * (paths.ts landingPathJumps).
   */
  readonly jumps?: readonly { readonly at: number; readonly to?: number; readonly if?: Predicate; readonly reading?: { readonly assumption: string; readonly reading: string }; readonly off?: true }[];
  /** The operator gains no ultimate energy for this long after the cast (SkillData RefrainObtainUsp, e.g. Laevatain's ultimate). */
  readonly energyBlockSeconds?: number;
  /** Castable only when this holds for the operator at the start frame (a state: `buffActive`; replaced by a stance: `not`). */
  readonly available?: Predicate;
  /** Only a skill's own cast action (CastSkill, a trigger's `cast`) starts it; rotations can't (Typhoeus's hover idle and end, Liino's resumed stance). */
  readonly followUpOnly?: boolean;
  /**
   * The game times this skill's press with a ring closing on its icon (a ShowComboRingQte action): the operator's own
   * buff that is up while a press counts as perfect timing, which a delayed trigger of the operator gives. A jump of the
   * skill reads it; the player waits for it (buttons.ts pressRing, the rule driver). Rossi's sequence 2.
   */
  readonly pressRing?: string;
  /** The caster becomes the controlled operator at the cast (an ultimate's "becomes the controlled operator"). */
  readonly takesControl?: boolean;
  /**
   * When this holds at the cast, the skill runs beside the operator's
   * current action instead of ending it (SkillData switchToBuffConfig with
   * asSkillCast: Liino's combo during Cosmovoice): the current skill keeps
   * its hits, lock and chain. `true`: always (a switchToBuffConfig whose
   * condition always holds: Si's Final Stroke; round 46, the
   * round-45-time-gates report point 2: a predicate had no constant, and a
   * guess at one left a forced cast on her timeline). Read through besideAt.
   */
  readonly beside?: Predicate | true;
  /** A basic-attack chain step (attack2…): castable only while the chain points at it (the previous step's window lists it). The loader sets it from the data. */
  readonly chainStep?: boolean;
  /** Skills of one group share a cooldown: casting one puts every member on its own cooldown (Typhoeus's two combos). */
  readonly cooldownGroup?: string;
  /**
   * `false`: casting this member leaves the group's other members' cooldowns as they are, while casting one of them
   * still puts this one on its cooldown (a slot swap whose ChangeSkillAction has inheritOriginSkillCdProgress one way
   * only: Zhuang Fangyi's Empyrean combo takes the plain combo's progress at the swap, and the revert gives nothing
   * back; round 59, 4bfc 98.23 s: her plain combo 5.17 s before the ready frame her Empyrean combo had set).
   */
  readonly cooldownGroupSets?: false;
  /**
   * When the skill's conditional windows (SkillTiming.windows marked
   * `conditional`, by their frame `from` and, to tell apart two at one
   * frame, their `skills`; without them, every one at that frame) are open:
   * when `if` holds for the caster at the cast (as for `jumps`), always
   * without one. A conditional window not listed stays closed.
   */
  readonly windows?: readonly { readonly from: number; readonly skills?: readonly string[]; readonly if?: Predicate }[];
  /**
   * `false`: a combo-kind skill cast without the combo window (from another
   * button, e.g. under a ChangeSkillAction of the battle skill), with its
   * own cost and cooldown and gated by `available`; a combo for everything
   * else (its cast and hits are of kind combo, it doesn't use Link). It
   * neither needs nor uses up the operator's combo window, and an
   * `openCombo` doesn't look at its cooldown.
   */
  readonly comboWindow?: false;
  /**
   * Skill frames [from, until) on the cast's playhead in which the
   * controlled operator doesn't dash at an enemy attack, with dodging on: a
   * counter that isn't a jump (a guard that wants to be hit). The attack
   * lands and its triggers fire.
   */
  readonly noDodge?: readonly [number, number];
  /** Hits may be none: a skill that only changes state (Laevatain's ultimate, Liino's End Stance) does it with triggers on its cast. */
  readonly hits: readonly KitHit[];
}

export interface OperatorKit {
  readonly operator: string;
  readonly stacks: readonly StackDef[];
  readonly buffs: readonly KitBuff[];
  /** What the game's condition IDs on this operator's talent and potential effects mean (e.g. Arcane's `lizhiyan_wisd`). */
  readonly activeConditions?: Readonly<Record<string, Predicate>>;
  /**
   * What the kit does when things happen in the fight (events.ts): combo
   * windows, team effects, talents. Without an `openCombo` trigger the
   * combo skill can be cast whenever it's off cooldown.
   */
  readonly triggers: readonly KitTrigger[];
  /** Open readings that move results and wait for an in-game test: a trigger with `reading` exists only under that reading (TimelineOptions.assume). */
  readonly assumptions?: readonly KitAssumption[];
  /** How the statuses this operator applies differ from the standard ones. */
  readonly statusTweaks?: readonly StatusTweak[];
  readonly skills: readonly KitSkill[];
}

/**
 * An operator's combo skills that a combo window gates (kind combo, KitSkill.comboWindow not false): "the operator's
 * combo" whose cooldown says when its icon is up. A combo-kind skill cast without a window (Camille's Hunter Pursuit,
 * from her battle-skill button) has no window and no ready frame of its own to read (round 58, the
 * round-57-combo-windows report point 3: a probe's `kind === "combo"` read her ready frame as 0). A window of the
 * operator's own skills (Rossi's sequences: context.ts windowSkills) narrows this list further.
 */
export function windowCombos(kit: Pick<OperatorKit, "skills"> | undefined): KitSkill[] {
  return (kit?.skills ?? []).filter((s) => s.kind === "combo" && s.comboWindow !== false);
}

/**
 * Whether only an enemy's action opens the kit's combo window: it has an openCombo trigger and every one is on an
 * enemy's attack or charge (`attacked`, `enemyCharge`: Ember's, Purrchena's, Snowshine's, Catcher's), which no log
 * records. The unaided simulation forces such a window at each logged combo (packages/logs unaided.ts), as the log
 * check's replay forces any window a logged press found shut (drivers.ts forceComboWindow). Round 68 (the
 * round-67-combo-windows report point 3): the test had been inline in unaided.ts.
 */
export function enemyOnlyOpener(kit: Pick<OperatorKit, "triggers"> | undefined): boolean {
  const opens = (actions: readonly KitTrigger["do"][number][]): boolean => actions.some((a) => a.kind === "openCombo" || (a.kind === "choose" && a.options.some((o) => opens(o.do))));
  const openers = (kit?.triggers ?? []).filter((t) => opens(t.do));
  return openers.length > 0 && openers.every((t) => t.on.event === "attacked" || t.on.event === "enemyCharge");
}

/**
 * Whether a kit has a trigger on an enemy's attack on someone (`attacked`: Ember's, Purrchena's and Snowshine's combo
 * windows, the shields' bashes and blocks, Fluorite's and Antal's talents; round 82): the rules' attack cues are worth
 * a made-up list's try only in a team with one (scripts/lean-random.ts rulePool).
 */
export function readsEnemyAttacks(kit: Pick<OperatorKit, "triggers"> | undefined): boolean {
  return (kit?.triggers ?? []).some((t) => t.on.event === "attacked");
}

/**
 * A weapon's or gear set's kit (docs/kit-process.md, "Equipment is
 * generic"): it acts for whoever wears it, so its triggers and buffs are
 * the wearer's. Its stack, buff and trigger IDs start with `<id>.`; its
 * values come from its own skills.
 */
export interface EquipmentKit {
  /** Weapon or gear-set ID. */
  readonly id: string;
  readonly stacks: readonly StackDef[];
  readonly buffs: readonly KitBuff[];
  readonly triggers: readonly KitTrigger[];
}

export interface Kits {
  readonly operators: Readonly<Record<string, OperatorKit>>;
  /** Weapon and gear-set kits, by weapon or gear-set ID. */
  readonly equipment: Readonly<Record<string, EquipmentKit>>;
  /**
   * The assumption ids of the kits an older game version's data leaves out (an operator a later patch added: Kay's
   * kay-pickups in 1.6; docs/design/data.md#game-versions): a run's reading of one is accepted and reads nothing, so
   * one set of readings serves logs of every kept version.
   */
  readonly absentAssumptions?: readonly string[];
}
