// What happens in a fight, as events, and the kit triggers that react to
// them (docs/kit-abstractions.md, "Triggers"). One mechanism for combo
// windows, team effects (Laevatain's Heat absorption), weapon and gear-set
// effects and talents: a trigger says which event it listens to, whose
// events count, when (a Predicate), how often, and what it does.

import type { Element, SkillType } from "./attributes.ts";
import type { HitDecoration, Modifier } from "./effects.ts";
import type { Predicate, ValueExpr } from "./expr.ts";
import type { KitApplication, KitHit, SpKind, StackGain } from "./model.ts";
import type { ArtsElement } from "./reactions.ts";
import type { PhysicalStatus, ReactionStatus, StatusEvent } from "./status.ts";

export type BattleEvent =
  /** A kit hit landed (after its damage). */
  | {
      readonly type: "hit";
      readonly frame: number;
      readonly operator: string;
      readonly skillId: string;
      readonly kind: SkillType | "none";
      readonly element: Element;
      readonly finalStrike: boolean;
      /** A finisher's landing (its skill is of skillSpecification 8: decorate-mask bit 4). */
      readonly finisher: boolean;
      /** A dive attack's landing (KitHit.dive: decorate-mask bit 1024). */
      readonly dive?: boolean;
      /** Its damage is a reaction's or burst's (KitHit.reaction), not the skill's own. */
      readonly reaction?: boolean;
      /** Whether the hitter was the controlled operator when it landed. */
      readonly controlled: boolean;
      /** The index of the hit's cast (a triggered hit has none). */
      readonly cast?: number;
      /** It crit: with rolled crits, by its roll; every hit that can with `always`; none with `never` or `expected`. */
      readonly crit?: boolean;
    }
  /** A skill was cast. */
  /**
   * A skill was cast; `cast` is its index, `count` a combo's window count (ValueExpr `eventCount`); `beside`: it runs
   * beside its operator's current action (KitSkill.beside), which it doesn't end; `unseenByKind`: a sub-skill
   * (SkillTiming.subSkill) that triggers listening by `kinds` don't see (engine assumption battle-sub-skills, main-only).
   */
  | { readonly type: "cast"; readonly frame: number; readonly operator: string; readonly skillId: string; readonly kind: SkillType; readonly finisher: boolean; readonly controlled: boolean; readonly cast?: number; readonly count?: number; readonly followUp?: boolean; readonly beside?: boolean; readonly unseenByKind?: true }
  /** Something the enemy's arts state did (status.ts); `fromKind`: the kind of the hit that caused it (`none` for a trigger's or a tick's). */
  /**
   * `crit`: the event's own damage (a physical status's, a reaction's or burst's hit, a Shatter) crit, in `element`;
   * triggers on crits with no filter a status's damage can't pass see it as a crit (eventMatches, statusCritMatches).
   */
  | { readonly type: "status"; readonly frame: number; readonly operator: string; readonly event: StatusEvent; readonly fromKind: SkillType | "none"; readonly cast?: number; readonly crit?: { readonly element: Element } }
  /**
   * `operator` applied one of its kit buffs; `categories`: what the buff is (BuffCategory), `reach`: per category the
   * elements its modifiers of that category reach (every element for one without an element, and for weakness,
   * protection and shield; absent: every element in each); `recipients`: the operators it reaches (none for an enemy
   * buff; absent: none); `fromKind`: the kind of the skill behind it.
   */
  | {
      readonly type: "buffApplied"; readonly frame: number; readonly operator: string; readonly buff: string; readonly categories: readonly BuffCategory[];
      readonly reach?: Readonly<Partial<Record<BuffCategory, readonly Element[]>>>; readonly recipients?: readonly string[]; readonly fromKind?: SkillType | "none"; readonly gameBuff?: string;
    }
  /**
   * `remaining`: frames it had left when it ended (0 when it ran out); `recorded`: what a recording buff recorded;
   * `consumed`: an action ended it before it ran out (an `endBuff`, a cast consuming it), not its expiry;
   * `gameBuff`: the BuffData buff it stands for; `recordedFrom`, with `recorded`: the frame the (first) recording
   * instance was applied at, which a replay's firing on it records (TriggerFiring.fromBuff; nothing reads it to decide).
   */
  | { readonly type: "buffEnded"; readonly frame: number; readonly operator: string; readonly buff: string; readonly remaining: number; readonly recorded?: number; readonly recordedFrom?: number; readonly consumed?: boolean; readonly gameBuff?: string }
  /**
   * A periodic tick of one of the operator's kit buffs (KitBuff.every); `snapshot`: the attacker side it took when
   * applied, for tick hits with an ATK snapshot; `first`: the tick at its application (KitBuff.tickOnApply), whose hits
   * don't see the buff's own modifiers.
   */
  | { readonly type: "buffTick"; readonly frame: number; readonly operator: string; readonly buff: string; readonly snapshot?: readonly Modifier[]; readonly first?: true }
  /** `operator` healed `target` (no amounts: what matters is who, and when). */
  | { readonly type: "heal"; readonly frame: number; readonly operator: string; readonly target: string; readonly kind: SkillType | "none" }
  /** The fight starts (permanent auras, start-of-fight effects); `operator` is the controlled one. */
  | { readonly type: "fightStart"; readonly frame: number; readonly operator: string }
  /** The enemy's stagger bar passed one of its Stagger Nodes (a fraction of its stagger HP; `operator` dealt the stagger). */
  | { readonly type: "staggerNode"; readonly frame: number; readonly operator: string; readonly node: number }
  /**
   * An operator's hit or trigger granted SP; `kind`: the skill kind behind it (a hit's, or its owner's skill behind a trigger chain; else none);
   * `sourceType`: the grant's ObtainCostAction atbSourceType (SkillData.spSources: 1 basic attacks, 3 skills, 0 finishers and some extras), when known.
   */
  | { readonly type: "sp"; readonly frame: number; readonly operator: string; readonly amount: number; readonly kind: SkillType | "none"; readonly natural: boolean; readonly sourceType?: number }
  /** The enemy became Staggered (`operator` dealt the last stagger). */
  | { readonly type: "staggered"; readonly frame: number; readonly operator: string }
  /** The enemy attacked `operator` (TimelineScenario.enemyActions); `controlled`: whether it was the controlled operator. */
  | { readonly type: "attacked"; readonly frame: number; readonly operator: string; readonly element: Element; readonly controlled: boolean }
  /** `operator` perfectly dodged an enemy attack (abilityEvent 145, OnPerfectDodge). */
  | { readonly type: "perfectDodge"; readonly frame: number; readonly operator: string }
  /** The enemy started charging a skill; `operator` is the controlled one. */
  | { readonly type: "enemyCharge"; readonly frame: number; readonly operator: string }
  /**
   * One of several targets died (its HP reached 0: BuffData abilityEvent 1 on a buff the target carries); `operator`
   * is the controlled one. Only the log check's replay makes it (targetDies, at a fight's logged kills): a simulation's
   * one enemy lives to the fight's end.
   */
  | { readonly type: "targetDeath"; readonly frame: number; readonly operator: string }
  /**
   * The controlled operator (`operator`) walked onto something an entity left on the field, which its aura then gives
   * (`entity`: the aura's skill or entity id; Kay's thrown weapon, chr_0040_sweetpie_combo_skill_weapon_leave_abilityrange,
   * salvaged by touch). Only the log check's replay makes one, where the log shows what the pickup gives (packages/logs
   * choices.ts loggedPickups): a simulation has no player walking (round 31, the round-32-kay report point 2: before, a
   * pickup trigger listened to a hit of a skill no kit casts, a convention nothing named).
   */
  | { readonly type: "pickup"; readonly frame: number; readonly operator: string; readonly entity: string }
  /** An operator's own stacks were gained or used; `changed`: those whose count changed (a gain capped at the maximum changes none). */
  | { readonly type: "stacks"; readonly frame: number; readonly operator: string; readonly changed?: readonly string[] }
  /**
   * `operator` gained `count` Link stacks (buff_common_affixes_combo_trigger) from `from`'s trigger action `link`. Link
   * stacks are the team's, so one action gives one event per team member (abilityEvent 9 on each of them).
   */
  | { readonly type: "linkGained"; readonly frame: number; readonly operator: string; readonly from: string; readonly count: number }
  /**
   * `operator`'s combo came off cooldown: once per cooldown, at the frame it is ready from (ran out, cut or reset), after
   * everything else of that frame (advance.ts `cooldownEnd`). One event however many forms of the combo share the cooldown;
   * none for a combo ready since the fight's start. Raised only for an operator whose own kit listens (context.ts
   * cooldownEndCombos).
   */
  | { readonly type: "comboCooldownEnded"; readonly frame: number; readonly operator: string };

/**
 * What a buff is, for triggers on buffs of a kind and the `operatorBuff`
 * predicate (the game's buff tags): Amp and Susceptibility by their zone,
 * Weakness and Protection by their attribute (62, 63), Shield by its game
 * buff's applyTags −1757502026 (the loader reads it); KitBuff.categories
 * overrides them (buffs.ts buffReach).
 */
export type BuffCategory = "amp" | "susceptibility" | "weakness" | "protection" | "shield";

/** Which events a trigger listens to (and filters on them). */
export type TriggerOn =
  /**
   * `skills`: only these skills' hits; `decorations`: only landings with any
   * of these; `reaction`: only hits computed as a reaction or burst, or only
   * others; `crit`: only hits that crit, or only others (with expected crits
   * no hit counts as one: crit effects need rolled crits, which a simulation
   * of the expected value plays: timeline/context.ts simulationCritMode).
   */
  | { readonly event: "hit"; readonly kinds?: readonly (SkillType | "none")[]; readonly elements?: readonly Element[]; readonly finalStrike?: boolean; readonly skills?: readonly string[]; readonly decorations?: readonly HitDecoration[]; readonly reaction?: boolean; readonly crit?: boolean }
  /**
   * A skill is cast; `skills` narrows it to these skill IDs (a skill's own
   * effects at frames: with the trigger's `delay`); `finisher`: only
   * finishers, or none; `followUp`: only casts a skill made by itself
   * (CastSkill), or only the player's; `beside`: only casts that run beside
   * the current action (KitSkill.beside: their effects at frame 0), or only
   * those that replace it (the animated path's, at their frames).
   */
  | { readonly event: "cast"; readonly kinds?: readonly SkillType[]; readonly skills?: readonly string[]; readonly finisher?: boolean; readonly followUp?: boolean; readonly beside?: boolean }
  | (StatusOn & {
      /** Only status events caused by hits of these kinds (CheckOriginSkillType); a trigger's applications and ticks are `none`. */
      readonly fromKinds?: readonly (SkillType | "none")[];
    })
  /** One of the trigger owner's own kit buffs is applied, ends, or ticks (KitBuff.every). */
  | { readonly event: "buffApplied" | "buffEnded" | "buffTick"; readonly buff: string }
  /**
   * Someone (`by`: the applier) applies a kit buff of any of these categories (its own, a weapon's or a gear set's);
   * `fromKinds`: only from skills of these kinds; `elements`: only when a listed category of it reaches one of these
   * elements (an all-element or all-Arts one counts); `allElements`: …reaches every one of them (Arts Amp, tag
   * 486772476: only an all-Arts or all-element Amp); `toOthers`: only when it reaches an operator other than its
   * applier; `received`: only when it reaches the trigger's owner ("the wielder gains", from anyone with `by: anyone`).
   * The game's buff tags map onto these filters (the kit loader's `tags`).
   */
  | {
      readonly event: "buffApplied"; readonly categories: readonly BuffCategory[]; readonly fromKinds?: readonly (SkillType | "none")[];
      readonly elements?: readonly Element[]; readonly allElements?: readonly Element[]; readonly toOthers?: boolean; readonly received?: boolean;
    }
  /** Someone (`by`) applies a kit buff standing for one of these BuffData buffs (Grand Vision: "applies Originium Crystals"). */
  | { readonly event: "buffApplied"; readonly gameBuffs: readonly string[] }
  /**
   * A kit buff standing for one of these BuffData buffs ends, whoever owns it (`by`: its owner); `consumed`: only
   * ends by an action before it ran out (an `endBuff`, a cast consuming it), or only the others (Alesh's combo:
   * "Originium Crystals … consumed"). Judged on the situation at the event.
   */
  | { readonly event: "buffEnded"; readonly gameBuffs: readonly string[]; readonly consumed?: boolean }
  /**
   * Someone (`by`) heals someone; `toOthers`: only heals of someone other than the healer; `toOwner`: only heals of
   * the trigger's owner, from any healer `by` allows (abilityEvent 45 OnReceiveHeal; the healer's own heals are 50);
   * `kinds`: only heals by these skill kinds (HealAction healTags).
   */
  | { readonly event: "heal"; readonly toOthers?: boolean; readonly toOwner?: boolean; readonly kinds?: readonly (SkillType | "none")[] }
  | { readonly event: "staggered" }
  /** The enemy's stagger bar passes a Stagger Node. */
  | { readonly event: "staggerNode" }
  /**
   * Someone (`by`) recovers SP for the team by a hit or a trigger (not regeneration); `kinds`: from skills of these kinds;
   * `sourceTypes`: only grants of these atbSourceTypes (CheckObtainAtbType obtainTypeList); a grant whose data doesn't say has none.
   */
  | { readonly event: "sp"; readonly kinds?: readonly (SkillType | "none")[]; readonly natural?: boolean; readonly sourceTypes?: readonly number[] }
  | { readonly event: "fightStart" }
  /** The enemy attacks someone (`by`: the one attacked; `controlled` as for hits); `elements`: only attacks of these elements. */
  | { readonly event: "attacked"; readonly elements?: readonly Element[] }
  /** The enemy starts charging a skill. */
  | { readonly event: "enemyCharge" }
  /**
   * One of several targets dies (BuffData abilityEvent 1, "owner's HP reaches 0", on a buff a kit puts on the target:
   * Camille's buff_chr_0033_camille_normal_skill_listen_target_dead). The trigger's `if` reads the enemy as it is then
   * (`enemyBuff`: the dead target carried that buff). A simulation never has one (one enemy); the log check's replay
   * makes it at the logged landings of such a trigger's hits (packages/logs targets.ts deathMoves).
   */
  | { readonly event: "targetDeath" }
  /** The controlled operator picks up what `entity` (an aura's skill or entity id) left (BattleEvent `pickup`): the log check's replay only. */
  | { readonly event: "pickup"; readonly entity: string }
  /** Someone (`by`) perfectly dodges an enemy attack. */
  | { readonly event: "perfectDodge" }
  /**
   * Someone (`by`: the one who gains it, e.g. `self` for "after the wielder gains Link") gains Link stacks (abilityEvent 9
   * with CheckBuffIdInContext buff_common_affixes_combo_trigger), from anyone's trigger action `link`; `eventCount`: the stacks.
   */
  | { readonly event: "linkGained"; readonly fromSelf?: boolean }
  /** The owner's own combo comes off cooldown (BattleEvent `comboCooldownEnded`; Typhoeus's icon at 8 Signs). */
  | { readonly event: "comboCooldownEnded" }
  /** The owner's own stack reaches a count. */
  | { readonly event: "stackAtLeast"; readonly stack: string; readonly atLeast: number };

/** Triggers on what the enemy's arts and physical state did (status events). */
export type StatusOn =
  /** A reaction status is applied (forced ones included). */
  | { readonly event: "reaction"; readonly statuses?: readonly ReactionStatus[] }
  /** An infliction is consumed or absorbed (a reaction consumes the one it lands on, too). */
  | { readonly event: "inflictionConsumed"; readonly elements?: readonly ArtsElement[] }
  /**
   * An infliction is applied without a reaction, leaving at least `minStacks`; with `reactions`, also one that forms a
   * reaction at once (forced reactions apply no infliction; a reaction leaves no stacks, so not with `minStacks` above 1).
   */
  | { readonly event: "inflictionApplied"; readonly elements?: readonly ArtsElement[]; readonly minStacks?: number; readonly reactions?: true }
  /**
   * An Arts Burst deals its damage; `applied`: instead when its buff is added to the enemy, one triggerInterval before
   * (at its infliction, or a delayed burst hit's landing: the StatusEvent `burstApplied`), for a listener on the
   * burst tag's buff being added (abilityEvent 9: Typhoeus's passitive_enemy_listennaturalspellbrust).
   */
  | { readonly event: "burst"; readonly elements?: readonly ArtsElement[]; readonly applied?: true }
  /** A physical status lands (Lift, Knock Down, Crush, Breach); `forced` narrows it to forced ones. */
  | { readonly event: "physicalStatus"; readonly statuses?: readonly PhysicalStatus[]; readonly forced?: boolean }
  /**
   * Vulnerable stacks are added (by a physical status or directly), leaving at least `minStacks`; `fromNone`: only
   * on an enemy that had none before (true), or only on one that had some (false); `rising`: only when the count
   * went up (true: not a stack added at the cap of 4), or only when it didn't (false).
   */
  | { readonly event: "vulnerable"; readonly minStacks?: number; readonly fromNone?: boolean; readonly rising?: boolean }
  | { readonly event: "shatter" }
  /** A control status is applied (Jade Vessel: "applies Immobilization"). */
  | { readonly event: "control"; readonly statuses?: readonly string[] }
  /** A reaction status is removed by a hit before it runs out (Liino's combo: "an Arts Reaction is consumed"). */
  | { readonly event: "statusConsumed"; readonly statuses?: readonly ReactionStatus[] };

/** The status events, the ones a trigger can run before its hit's damage (KitTrigger.beforeDamage). */
export const STATUS_EVENTS: readonly StatusOn["event"][] = ["reaction", "inflictionConsumed", "inflictionApplied", "burst", "physicalStatus", "vulnerable", "shatter", "control", "statusConsumed"];

/**
 * What a trigger does; each action can have its own `if` (judged for the owner when it runs) and its own `reading`
 * (it runs only under that reading of one of its kit's open assumptions, as KitTrigger.reading does for a whole
 * trigger: round 31, the round-32-control-end report point 4, Tangtang's stare freeze had taken a duplicated trigger
 * whose copies could drift). Under another reading the timeline's kit marks it `off` (context.ts underReadings), so the
 * other actions keep their places (triggerActionAt, a choose's logged outcome).
 */
export type TriggerAction = TriggerActionKind & { readonly if?: Predicate; readonly reading?: { readonly assumption: string; readonly reading: string }; readonly off?: true };

export type TriggerActionKind =
  /**
   * Open the owner's combo window (not while its combo is on cooldown), for
   * `seconds` (default 6) or while the owner's buff `whileBuff` is active
   * (an instance applied by the frame it opens, e.g. later in the same
   * trigger; extending the buff extends the window, its end closes it, and
   * an instance applied afterwards doesn't reopen it), whichever
   * ends first. `skills`: a window of its own that only these combo skills
   * use and need (not while all of them are on cooldown), which the owner's
   * own combo can open (a combo opening its next sequence: Rossi's
   * TriggerComboSkillAction).
   */
  | { readonly kind: "openCombo"; readonly skills?: readonly string[]; readonly seconds?: ValueExpr; readonly whileBuff?: string }
  /** Apply to the enemy, as the owner. */
  | { readonly kind: "apply"; readonly applies: readonly KitApplication[] }
  | { readonly kind: "gain"; readonly gains: readonly StackGain[] }
  /**
   * Ultimate energy for the owner: `value` points, or `value` × its maximum
   * (`percentOfMax`); `ignoreEfficiency` and `ignoreBlock` as the game's
   * ObtainCostAction flags.
   */
  | { readonly kind: "energy"; readonly value: ValueExpr; readonly percentOfMax?: boolean; readonly ignoreEfficiency?: boolean; readonly ignoreBlock?: boolean }
  /** The owner's ultimate energy drops to 0 (a state ending with clearUspOnEnd). */
  | { readonly kind: "clearEnergy" }
  /** SP for the team: `spKind` natural or returned (by default the trigger's skill's data for a plain key, else returned: no ultimate energy when spent). */
  /**
   * SP for the team. `by: "controlled"`: obtained by the controlled operator, not the owner (a pickup the controlled
   * operator touches: Kay's Picnic Snacks), so the `sp` event and the grant's statistic are that operator's.
   */
  | { readonly kind: "sp"; readonly value: ValueExpr; readonly spKind?: SpKind; readonly by?: "controlled" }
  /**
   * Apply one of the owner's kit buffs; `to: "eventSubject"` gives a team
   * buff to the event's subject only (the healed operator of a heal, else
   * the operator who caused the event); `layers`: this many layers at once
   * (default 1; 0 applies none), e.g. one per Status Level consumed;
   * `duration`: this application's seconds instead of the buff's (the
   * CreateBuffAction's assigned duration), so one buff applied for different
   * times keeps one layer cap (Pogranichnik's Fervent Morale: 20 s from
   * talent 1, 10 s from talent 2). `untilFrame`: it ends at this skill
   * frame of its owner's current skill, or when that skill ends sooner (a
   * CreateBuffAction with autoFinishByAction in a clip ending there, shorter
   * than the cast: Ember's talent-1 Protection over frames 0–38 of her
   * battle skill); not applied while the owner isn't in a skill or past it.
   */
  | { readonly kind: "buff"; readonly buff: string; readonly to?: "eventSubject"; readonly layers?: ValueExpr; readonly duration?: ValueExpr; readonly untilFrame?: number }
  /**
   * Add seconds to the remaining time of one of the owner's active kit buffs (all its layers), e.g. a state a skill
   * pauses; `atLeast`: instead each layer with less than `seconds` left gets `seconds` left (SetAbilityEntityDuration
   * after CheckAbilityEntityCurDuration: Zhuang Fangyi's battle skills keep every Sunderblade at least 3 s).
   */
  | { readonly kind: "extendBuff"; readonly buff: string; readonly seconds: ValueExpr; readonly atLeast?: boolean }
  /** Heal (an event for heal triggers; amounts aren't modelled); `healKind`: the skill kind its heal tag names (HealAction healTags), default none. */
  | { readonly kind: "heal"; readonly target: HealTarget; readonly healKind?: SkillType }
  /**
   * End the owner's current skill now (JumpToAction to its end, e.g. when a
   * stance it holds ends): its hits and delayed actions still to come are
   * dropped as if another skill had started, and the operator is free.
   */
  | { readonly kind: "endAction" }
  /**
   * Give the team `count` Link stacks (default 1) lasting `seconds` (default
   * 15, buff_common_affixes_combo_trigger's duration): the data's ComboAction
   * (Lifeng's and Camille's combos). A combo cast gives none by itself
   * (Thermite Cutter reacts to Link its wielder gains; it gives none). The next
   * battle skill or ultimate, by anyone, uses up to 4 of them.
   */
  | { readonly kind: "link"; readonly count?: ValueExpr; readonly seconds?: ValueExpr }
  /**
   * Move the owner's current skill's playhead to frame `to` (an event-driven
   * JumpToAction: Catcher's counter when attacked), if that skill is `skill`
   * and the playhead is in `[from, until)`: the frames between are skipped
   * as for the data's own jumps (SkillTiming.jumps).
   */
  | { readonly kind: "jump"; readonly skill: string; readonly from: number; readonly until: number; readonly to: number }
  /**
   * Judge again, now, the kit jump at skill frame `at` (KitSkill.jumps: its own `if`) of the owner's current cast of
   * `skill`, taking it or dropping it: where the data's check that decides a jump runs at a later frame than the cast's
   * start, before that frame's landings (a `delay` trigger on the cast runs before them). The cast's own judgement at
   * its start stays the forecast its plans read (casting.ts castJumps). Rossi's battle skill: Vulnerable read at frame
   * 35 (CheckBuffStackNumAdvanced), before that frame's Lift, for the JumpToAction at 37 (round 77: a stack running out
   * in those 35 frames gives no Wolven Ambrage). Past `at`, or another skill: nothing.
   */
  | { readonly kind: "judgeJump"; readonly skill: string; readonly at: number }
  /** Drop the owner's hits still to land from one of its triggers (a cast ending a volley on its way: FinishBuff of its launcher). */
  | { readonly kind: "cancelHits"; readonly trigger: string }
  /**
   * End one of the owner's kit buffs: all of it, or its oldest `layers`.
   * `to: "eventSubject"`: a team buff stops reaching the event's subject only
   * (the healed operator of a heal, else the operator who caused the event),
   * the others keep it (Last Rite's perfusion: each holder's own Final
   * Strike ends that holder's); it ends when it reaches no one.
   */
  | { readonly kind: "endBuff"; readonly buff: string; readonly layers?: number; readonly to?: "eventSubject" }
  /**
   * End the enemy's control status `status` now, before its duration (an aura's actionWhenExitAura finishing its
   * debuff when the aura's entity jumps past it: Tangtang's OLDEN STARE at a dive). If it froze the enemy, the time
   * its freeze still had to hold is given back (timeline/clock.ts endControl). A control not running: nothing.
   */
  | { readonly kind: "endControl"; readonly status: string }
  /**
   * A hit-stop: the TimeDilationAction of the BuffData buff `buff` the event creates on `on` (`self`: the owner,
   * `target`: the enemy it hit), held as it holds its effectTargets (timeline/clock.ts dilateClocks): `operator`, the
   * owner's own clock (its current action, its hits on the way, its delayed actions; not the buffs on it), and
   * `target`, the enemy's (its timers, statuses and the debuffs on it, as a freeze holds them), each by the frames its
   * per-frame `scales` take (Σ 1 − scale). The kit names the buff; the loader reads the curve and the targets
   * (packages/data kits.ts dilationOf). Typhoeus's 5th arrow: buff_chr_0034_typhoea_normal_skill_hitstop. Or a
   * SkillData skill's own dilation, `skill` and its timeline action's `frame` in place of `buff` and `on` (kits.ts
   * skillDilationOf): every kit's HitStopActions come this way, derived by the loader (kits.ts hitStopTriggers).
   */
  | ({ readonly kind: "timeDilation"; readonly scales: readonly number[]; readonly operator: boolean; readonly target: boolean } & ({ readonly buff: string; readonly on: "self" | "target" } | { readonly skill: string; readonly frame: number }))
  /**
   * Change the remaining cooldown of an operator's skills of a kind by
   * `seconds`, or by `fraction` of their full cooldown (SetSkillCdAtOnce
   * isPercentage; assumed, in-game test 36); negative cuts it. `set` starts
   * one of `set` seconds whether one is running or not (SetSkillCdAtOnce
   * functionType 1: End Stance's lockout on Liino's battle skill);
   * `setFraction` likewise one of that fraction of each skill's own full
   * cooldown (SetSkillCdAtOnce functionType 1 with isPercentage: Rossi's
   * combo when sequence 2 isn't cast).
   */
  | ({ readonly kind: "cooldown"; readonly who: "self" | "eventOperator" | { readonly slot: number }; readonly skills: SkillType } & ({ readonly seconds: ValueExpr } | { readonly fraction: ValueExpr } | { readonly set: ValueExpr } | { readonly setFraction: ValueExpr }))
  /** The owner casts one of its kit skills by itself (SkillData CastSkill: a follow-up, e.g. Typhoeus's aerial shots off-field): no control, cost or cooldown. */
  | { readonly kind: "cast"; readonly skill: string }
  /**
   * A cast event of a skill the owner's ability entity casts (SkillData CastSkill / a projectile's castSkillOnHit on an
   * entity: the owner doesn't act, no cost, cooldown or timeline): triggers on casts of kind `as` see it, as a
   * follow-up beside the owner's action (Camille's Vesperwings moving to the next target: projhit_sub, of
   * skillSpecification 3, which ZMDLogs logs as a normal_skill event). `skill` needn't be a kit skill.
   */
  | { readonly kind: "castEvent"; readonly skill: string; readonly as: SkillType }
  /**
   * Land hits, as the owner, at frames counted from the event (values from
   * the trigger's `skill`); each names its damage type. `now`: its frame-0
   * hits land as the action runs, before the trigger's next action (a
   * DamageAction inside the game's event handler). `world`: on the world's
   * clock, not the owner's: every slow-down holds them, the owner's own
   * ultimate stop and combo slow-down too (hits a buff's or an ability
   * entity's timeline deals: the game runs buffs on the world's time,
   * docs/design/timeline.md "Time").
   */
  | { readonly kind: "hits"; readonly hits: readonly KitHit[]; readonly now?: boolean; readonly world?: boolean }
  /**
   * One option's actions, picked at random when the action runs: option i with probability weight_i / Σ weights
   * (weights judged then; 0 excludes an option, all 0 runs none), rolled on the battle's `chance` stream
   * (Purrchena's giftbox item). Its actions run in place, before the trigger's next action.
   */
  | { readonly kind: "choose"; readonly options: readonly ChooseOption[] };

/** An option of a `choose` action. */
export interface ChooseOption {
  readonly weight: ValueExpr;
  readonly do: readonly TriggerAction[];
}

/** A list of trigger actions with those inside its `choose` options, in order (an option's after its `choose`). */
export function allActions(actions: readonly TriggerAction[]): TriggerAction[] {
  return actions.flatMap((a) => (a.kind === "choose" ? [a, ...a.options.flatMap((o) => allActions(o.do))] : [a]));
}

/**
 * A skill's hit-stops on its own operator, from a kit's triggers (timeDilation actions on its cast): the skill frame
 * of each, the operator's time scales from there, and its condition where it has one (most often: controlled).
 */
export function castHitStops(triggers: readonly KitTrigger[], skillId: string): { readonly at: number; readonly scales: readonly number[]; readonly when?: Predicate }[] {
  return triggers
    .filter((t) => t.on.event === "cast" && t.on.skills?.includes(skillId) && t.by === "self")
    .flatMap((t) => t.do.flatMap((a) => {
      const when = a.if ?? t.if;
      return a.kind === "timeDilation" && a.operator ? [{ at: t.delay ?? 0, scales: a.scales, ...(when ? { when } : {}) }] : [];
    }));
}

/**
 * The frames a dilation of these per-frame time scales takes from a clock: Σ (1 − scale), rounded; from what comes
 * `own` of the clock's own frames after its start, only what it has taken by then (Last Rite's third attack: her stop
 * at 26 slows to ×0.03 from ×0.30, so the hit at 27 comes 4 frames later, not the whole 10).
 */
export function heldFrames(scales: readonly number[], own = Infinity): number {
  let held = 0;
  let played = 0;
  for (const s of scales) {
    if (played >= own) break;
    const share = played + s > own ? (own - played) / s : 1;
    held += share * Math.max(0, 1 - s);
    played += s;
  }
  return Math.round(held);
}

/**
 * One of a trigger's actions by its place: index `action` in its `do`, then, through `choose` actions, pairs of
 * option and action indexes (`nested`).
 */
export function triggerActionAt(t: Pick<KitTrigger, "do">, action: number, nested: readonly number[] = []): TriggerAction | undefined {
  let a = t.do[action];
  for (let i = 0; i + 1 < nested.length; i += 2) a = a?.kind === "choose" ? a.options[nested[i] as number]?.do[nested[i + 1] as number] : undefined;
  return a;
}

/** Whom a heal reaches: the healer, the controlled operator, the whole team, or the operator who caused the event. */
export type HealTarget = "self" | "controlled" | "team" | "eventOperator";

export interface KitTrigger {
  /** Unique within its kit. */
  readonly id: string;
  readonly on: TriggerOn;
  /** Whose events count: the owner's, a teammate's, anyone's, or the controlled operator's. */
  readonly by: "self" | "teammate" | "anyone" | "controlled";
  /** It exists only under this reading of one of its kit's open assumptions (OperatorKit.assumptions; TimelineOptions.assume). */
  readonly reading?: { readonly assumption: string; readonly reading: string };
  /** Judged for the owner when the event happens. */
  readonly if?: Predicate;
  /** Seconds before it can fire again. */
  readonly cooldown?: ValueExpr;
  /** The cooldown counts per event subject (the healed operator of a heal, else the event's operator): Liino's weapon, per teammate. */
  readonly cooldownPer?: "eventSubject";
  /**
   * The cooldown runs on the world's clock: every time stop and slow-down after it started, and the log replay's
   * placed hidden holds, push its ready frame back by the frames they hold the world (timeline/clock.ts). The data
   * says it (the kit compiler, kits.ts cooldownClockOf): a game CD timer (AddGlobalCDTimer) or a `…_cd` buff, both
   * timers the game keeps as buffs, which run on the world's time. Without it the cooldown is on raw time, as a
   * skill's cooldown is (a timed marker, CreateTimedMarker, or a cooldown the data doesn't show). The engine
   * assumption `trigger-cooldowns` can put every trigger on one clock instead.
   */
  readonly cooldownClock?: "world";
  /**
   * The game's mechanisms behind the cooldown, as the compiler found them (kits.ts cooldownClockOf): each value source
   * whose CD timer (`globalCd`: AddGlobalCDTimer), `…_cd` buff (`cdBuff`) or timed marker (`marker`: CreateTimedMarker)
   * has its length set by the cooldown's key (`length`) or its seconds. Absent: none found (raw time, or a
   * `cooldownClock` the kit writes with its evidence). Read by views (`efsim kit`, kit-census) and by engine readings
   * that select by mechanism (backlog after round 11 point 12); the clock itself is `cooldownClock`.
   */
  readonly cooldownFrom?: readonly { readonly kind: "globalCd" | "cdBuff" | "marker"; readonly source: string; readonly length: string | number }[];
  /** At most this many times per fight. */
  readonly maxCount?: number;
  /** At most this many times per cast whose hits cause the events (the game's per-cast flags, e.g. is_power_attacked); events of no cast don't count. */
  readonly maxPerCast?: number;
  /**
   * It fires with this chance (BuffData `Probablity`), judged for the owner
   * at the event after `if`, rolled on the battle's `chance` stream (the
   * scenario's seed): a miss starts no cooldown and counts for nothing.
   */
  readonly chance?: ValueExpr;
  /** Status events only: run on a hit's own status events before that hit's damage, so a buff it applies acts on the hit (Pursuit's Lift). */
  readonly beforeDamage?: boolean;
  /**
   * Frames after the event when its actions run (its `if` is judged at the
   * event; each action's own `if` when it runs). Delayed actions of a cast
   * event are the cast's own: dropped if the caster starts another skill
   * first, unless `detached`. At its frame they run before that frame's
   * hits (as everything but jumps does), unless `afterHits`.
   */
  readonly delay?: number;
  /**
   * With `delay`: at its frame the actions run after the hits landing then
   * (and before a jump there). The game runs a skill's timeline clips that
   * start on one frame in their file order, which differs by skill: a
   * FinishBuff clip listed after the damage clip it starts with (Yvonne's
   * end strike [28–60] then [28–31]) takes this; one listed before (Mi Fu's
   * normalskill_2 [24–24]) doesn't. With `delay` 0: at the event's own frame,
   * after the hits landing then (Typhoeus's 5th arrow's hit-stop, its
   * projectile's clip [0–3] after the damage clip [0–0], after the Power
   * Shot burst's landing at the arrow's frame).
   */
  readonly afterHits?: boolean;
  /** Delayed actions of a cast event happen even if the cast is cut short. */
  readonly detached?: boolean;
  /**
   * A detached cast trigger's launch (skill frames after the cast, at most
   * `delay`: the frame its entity or projectile comes out): until then its
   * actions are the cast's own, so cutting the cast or a jump over the
   * launch drops them and a jump before it moves them; after it, they run
   * whatever happens. Without it, detached actions are on their way from
   * the cast.
   */
  readonly launch?: number;
  /**
   * A delayed cast trigger whose actions are the skill's own effect (Fluorite's
   * kick planting her explosive): a rotation step without `at` waits for it,
   * as for the cast's own hits. Others (follow-ups the next input cuts) don't
   * hold the next step.
   */
  readonly awaited?: boolean;
  /** The skill a plain value key names (a skill of the owner, or a talent / weapon / gear-set source). */
  readonly skill?: string;
  /**
   * A delayed cast trigger the game marks with a cast event of this SkillData skill of the owner, no press: a
   * ChangeSkillAction swapping the slot back at its frame (Mimino's Defender set off by her combo: the log's
   * `normal_skill` event at the ms of the combo's landing at the trigger's delay, 12 of 13 combos in 2523, 4aa7 and
   * 9238). The engine doesn't read it; the log check's cast assembly makes no press of such an event (packages/logs
   * entityevents.ts entityEvent).
   */
  readonly loggedCastEvent?: string;
  readonly do: readonly TriggerAction[];
}

/** Where a trigger's plain value keys (and its hits' scale) come from: its `skill`, else a name of its own. */
export function triggerSkillId(owner: string, t: Pick<KitTrigger, "id" | "skill">): string {
  return t.skill ?? `${owner}.${t.id}`;
}

/** Whether an event is one a trigger listens to (not who caused it, nor its `if`). */
/**
 * Whether a status event whose own damage crit (its `crit`) counts for a trigger on hits: only a trigger on crits
 * (`crit: true`) none of whose filters a status's damage fails (it is of kind `none`, a reaction's, of no skill, no Final
 * Strike, no decoration). The game's abilityEvent 44 (the wielder deals Critical DMG) with its damage mask disabled
 * fires on any crit: pending/zmdlogs-a9d7fcb089c5.json, Chen Qianyu's Wolven Blood (Lupine Scarlet) layers, one per
 * crit, gain one at each of her Lift hits that crit (12.04, 25.86, 40.46, 61.52 s) and none at those that don't (23.91,
 * 38.76 s), the replay without it a layer short more each time (×1.013 → ×1.044 under the log by 69 s); Rossi's in
 * pending/zmdlogs-d5720d9ceb94.json gain two at 5.50 s (her combo's crit and its Lift's). Only on crits: a status's
 * damage as a hit for other hit triggers isn't in any log.
 */
function statusCritMatches(on: Extract<TriggerOn, { event: "hit" }>, e: Extract<BattleEvent, { type: "status" }>): boolean {
  if (!e.crit || on.crit !== true) return false;
  if (on.kinds && !on.kinds.includes("none")) return false;
  if (on.elements && !on.elements.includes(e.crit.element)) return false;
  return !on.skills && on.finalStrike !== true && !on.decorations && on.reaction !== false;
}

/**
 * The event types a trigger's `on` can match: eventMatches is false for an event of any other type (round 57: runTriggers
 * indexes a kit's triggers by them instead of asking every trigger about every event). Kept beside eventMatches: a new
 * case there adds its types here (tests/trigger-index.test.ts checks every kit trigger's `on` against both).
 */
export function onEventTypes(on: TriggerOn): readonly BattleEvent["type"][] {
  switch (on.event) {
    case "hit":
      return ["hit", "status"];
    case "stackAtLeast":
      return ["stacks"];
    case "cast":
    case "buffApplied":
    case "buffEnded":
    case "buffTick":
    case "heal":
    case "staggered":
    case "staggerNode":
    case "sp":
    case "fightStart":
    case "attacked":
    case "enemyCharge":
    case "targetDeath":
    case "pickup":
    case "perfectDodge":
    case "linkGained":
    case "comboCooldownEnded":
      return [on.event];
    default:
      return ["status"];
  }
}

/** Whether a trigger's list filter lets a value through: no list, or one that has it. */
const has = <T>(list: readonly T[] | undefined, x: T): boolean => !list || list.includes(x);

/**
 * Whether a hit event carries any of the decorations. A loop of its own, not a closure over the event in
 * eventMatches: a closure capturing a parameter makes V8 allocate the function's context at every call, whether the
 * closure is made or not (round 83: eventMatches runs 15 times a landing, its context 40 bytes each).
 */
function decorationsMatch(decorations: readonly HitDecoration[], e: Extract<BattleEvent, { type: "hit" }>): boolean {
  for (const d of decorations) if (d === "finisher" ? e.finisher : d === "dive" ? e.dive === true : e.finalStrike) return true;
  return false;
}

export function eventMatches(on: TriggerOn, e: BattleEvent, owner: string, ownStacks: Readonly<Record<string, number>>): boolean {
  switch (on.event) {
    case "hit":
      if (e.type === "status") return statusCritMatches(on, e);
      return (
        e.type === "hit" && has(on.kinds, e.kind) && has(on.elements, e.element) && has(on.skills, e.skillId) && (on.finalStrike === undefined || on.finalStrike === e.finalStrike) &&
        (!on.decorations || decorationsMatch(on.decorations, e)) && (on.reaction === undefined || on.reaction === (e.reaction ?? false)) &&
        (on.crit === undefined || on.crit === (e.crit ?? false))
      );
    case "cast":
      return (
        e.type === "cast" && has(on.kinds, e.kind) && !(on.kinds && e.unseenByKind) && has(on.skills, e.skillId) && (on.finisher === undefined || on.finisher === e.finisher) && (on.followUp === undefined || on.followUp === (e.followUp ?? false)) &&
        (on.beside === undefined || on.beside === (e.beside ?? false))
      );
    case "buffApplied":
      if ("categories" in on) return e.type === "buffApplied" && categoryMatches(on, e, owner) && has(on.fromKinds, e.fromKind ?? "none");
      if ("gameBuffs" in on) return e.type === "buffApplied" && e.gameBuff !== undefined && on.gameBuffs.includes(e.gameBuff);
      return e.type === on.event && e.operator === owner && e.buff === on.buff;
    case "buffEnded":
      if ("gameBuffs" in on) return e.type === "buffEnded" && e.gameBuff !== undefined && on.gameBuffs.includes(e.gameBuff) && (on.consumed === undefined || on.consumed === (e.consumed ?? false));
      return e.type === on.event && e.operator === owner && e.buff === on.buff;
    case "buffTick":
      return e.type === on.event && e.operator === owner && e.buff === on.buff;
    case "heal":
      return e.type === "heal" && (!on.toOthers || e.target !== e.operator) && (!on.toOwner || e.target === owner) && has(on.kinds, e.kind);
    case "stackAtLeast":
      return e.type === "stacks" && e.operator === owner && (e.changed === undefined || e.changed.includes(on.stack)) && (ownStacks[on.stack] ?? 0) >= on.atLeast;
    case "staggered":
      return e.type === "staggered";
    case "staggerNode":
      return e.type === "staggerNode";
    case "sp":
      return e.type === "sp" && has(on.kinds, e.kind) && (on.natural === undefined || on.natural === e.natural) && (!on.sourceTypes || (e.sourceType !== undefined && on.sourceTypes.includes(e.sourceType)));
    case "fightStart":
      return e.type === "fightStart";
    case "attacked":
      return e.type === "attacked" && has(on.elements, e.element);
    case "enemyCharge":
      return e.type === "enemyCharge";
    case "targetDeath":
      return e.type === "targetDeath";
    case "pickup":
      return e.type === "pickup" && e.entity === on.entity;
    case "perfectDodge":
      return e.type === "perfectDodge";
    case "linkGained":
      return e.type === "linkGained" && (!on.fromSelf || e.from === owner);
    case "comboCooldownEnded":
      return e.type === "comboCooldownEnded" && e.operator === owner;
  }
  if (e.type !== "status" || !has(on.fromKinds, e.fromKind)) return false;
  const s = e.event;
  switch (on.event) {
    case "reaction":
      return s.kind === "reaction" && has(on.statuses, s.status);
    case "inflictionConsumed":
      return (s.kind === "consumed" && has(on.elements, s.element)) || (s.kind === "reaction" && s.consumed !== null && has(on.elements, s.consumed));
    case "inflictionApplied":
      if (on.reactions && s.kind === "reaction" && s.consumed !== null) return has(on.elements, s.element) && (on.minStacks ?? 1) <= 1;
      return s.kind === "inflicted" && has(on.elements, s.element) && s.stacks >= (on.minStacks ?? 1);
    case "burst":
      return (s.kind === "burst" || s.kind === "burstApplied") && (s.kind === "burstApplied") === (on.applied === true) && has(on.elements, s.element);
    case "statusConsumed":
      return s.kind === "statusConsumed" && has(on.statuses, s.status);
    case "physicalStatus":
      return s.kind === "physical" && has(on.statuses, s.status) && (on.forced === undefined || on.forced === s.forced);
    case "vulnerable":
      return s.kind === "vulnerable" && s.stacks >= (on.minStacks ?? 1) && (on.fromNone === undefined || on.fromNone === (s.before === 0)) && (on.rising === undefined || on.rising === s.stacks > s.before);
    case "shatter":
      return s.kind === "shatter";
    case "control":
      return s.kind === "control" && has(on.statuses, s.status);
  }
}

/**
 * Whether an applied buff is of a category trigger's kind: a listed category of it whose elements pass the
 * trigger's element filters, reaching others or the owner as asked.
 */
function categoryMatches(on: Extract<TriggerOn, { readonly categories: readonly BuffCategory[] }>, e: Extract<BattleEvent, { readonly type: "buffApplied" }>, owner: string): boolean {
  const ok = on.categories.some((c) => {
    if (!e.categories.includes(c)) return false;
    const els = e.reach?.[c];
    const reaches = (x: Element) => els === undefined || els.includes(x);
    return (!on.elements || on.elements.some(reaches)) && (!on.allElements || on.allElements.every(reaches));
  });
  const recipients = e.recipients ?? [];
  return ok && (!on.toOthers || recipients.some((r) => r !== e.operator)) && (!on.received || recipients.includes(owner));
}

/** Whether the event's cause counts for a trigger (`by`). Stack and own-buff events are the owner's (a buff category's aren't). */
export function causeMatches(by: KitTrigger["by"], e: BattleEvent, owner: string, on?: TriggerOn): boolean {
  // A buffEnded trigger by game buff judges the ended buff's owner (`by`), as a buffApplied one its applier.
  const ownBuff = ((e.type === "buffApplied" || e.type === "buffEnded") && !(on && ("categories" in on || "gameBuffs" in on))) || e.type === "buffTick";
  if (e.type === "stacks" || ownBuff || e.type === "fightStart" || e.type === "enemyCharge" || e.type === "targetDeath") return true;
  if (by === "anyone") return true;
  if (by === "self") return e.operator === owner;
  if (by === "teammate") return e.operator !== owner;
  // A pickup is the controlled operator's walk (BattleEvent `pickup`).
  if (e.type === "pickup") return true;
  if (e.type === "hit" || e.type === "cast" || e.type === "attacked") return e.controlled;
  return false;
}
