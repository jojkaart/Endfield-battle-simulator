// Every node type ($type) the fetched SkillData and BuffData files hold,
// by what the data layer does with it: interpreted (the compiler, the timing
// reader, the buff reader), a condition the compiler leaves as an undecided
// branch, or walked without being interpreted, with why. A game patch that
// adds a type fails packages/data/test/skillTypes.test.ts until it's listed
// here (design principle 7: an explicit supported subset), so a new
// mechanic can't pass unnoticed through skillCompile.ts's generic walk.

/** A node's type name as listed here: its $type's last dotted part without the `+…Data` suffix (`IfElseAction`, `Selector+AllEnemyFinder`, `CheckHp`). */
export function nodeTypeName($type: string): string {
  const name = $type.split(",")[0] ?? $type;
  return (name.split(".").pop() ?? name).replace(/\+[A-Za-z]*Data$/, "");
}

/** Interpreted: what each reader makes of it is in its own code. */
export const INTERPRETED_TYPES: Readonly<Record<string, readonly string[]>> = {
  // skillCompile.ts exec: damage, effects, costs, buffs, entities, control flow.
  "skillCompile.ts actions": [
    "DamageAction", "SpellInfliction", "ForceSpellStatusAction", "AirborneAction", "KnockDownAction", "CrushAction", "FractureAction", "FinishBuffAdvanced", "FinishBuffAction",
    "ObtainCostAction", "HealAction", "ObtainUspInNormalSkill", "CreateBuffAction", "AuraAction", "CreateGlobalBuffAction", "LaunchProjectile", "SpawnAbilityEntity", "CastSkill",
    "FindTargetAction", "ContinuousFindTargetAction", "IfElseAction", "SwitchAction", "ForEachAction", "DoOnceAction", "ChannelingAction", "ChannelingActionV2", "TickIntervalAction",
    "ExecuteIntervalAction", "JumpToAction", "SimpleCalcBBAction", "ModifyDynamicBlackboard", "RefrainObtainUsp", "EventListenerAction", "VulnerableAction", "TargetPostProcessorAction",
    "NotNextCheckAction", "DebugPrintAction", "DelayTriggerAction", "ExecuteDelayTriggerBuffActions", "TickIntervalActionV2",
  ],
  // skillCompile.ts evalPlain: decided for one enemy, or said as a kit predicate.
  "skillCompile.ts conditions": [
    "CompareFloat", "CheckEntityNum", "CheckObjectTypeMatch", "CheckSquadInFight", "CheckPartTagMatch", "CheckTargetsEqual", "OrConditionAction", "CheckMainCharacterCondition", "Probablity",
    "CheckBuffStackNumAdvanced", "CheckBuffStackNum", "CheckBuffIdInContextAdvanced", "CheckTagMatch", "CheckDamageTag",
  ],
  // skillCompile.ts damage units and targets: scale, stagger, bonuses, the team and the controlled operator.
  "skillCompile.ts parts": ["AtkScaleCalculation", "BreakingAttackCalculation", "DefiniteValueCalculation", "DamageScaleProcessor", "InstantModifyAttribute", "Selector+CharacterTeamFinder", "Selector+MainCharacterValidator"],
  // skillData.ts timing (windows, locks, channels, time stops) and buffData.ts (basic-attack input, skill switches, cast-attached effects).
  "skillData.ts and buffData.ts": [
    "AllowNextSkillAction", "ChannelingCastingAction", "InterruptCurSkillAction", "MarkCanInterrupt", "TogglableAction", "UltimateTimeAction", "TimeDilationAction", "ComboCacheAction",
    "ChangeSkillAction", "CreateBuffAttachingSkill", "CheckDamageDecorateMask", "CheckSkillCastId",
  ],
};

/** Conditions the compiler can't decide or say: each is an undecided branch, labelled with the condition (CompiledLanding.branch); kits say which side happens. */
export const UNDECIDED_CONDITIONS: readonly string[] = [
  "CheckAbilityEntityCurDuration", "CheckAbilityEntityFinishReason", "CheckAllowNormalSkillHighlight", "CheckBuffFromSource", "CheckBuffIdInContext", "CheckBuffStackNumByTag",
  "CheckComboSkillCameraAlphaSetting", "CheckConsumeBuffLayer", "CheckCurHpRatio", "CheckCustomAbilityEvent", "CheckDamageIgnoreImmuneLevel", "CheckDamageTransferredSource", "CheckDamageType",
  "CheckDamageTypeMask", "CheckDistanceCondition", "CheckDungeonCategory", "CheckEnemyRank", "CheckGlobalCDTimerAction", "CheckHasMoveInput", "CheckHealTag", "CheckHp", "CheckMoveSpeed",
  "CheckNavmeshRaycastCondition", "CheckObtainAtbType", "CheckOriginSkillType", "CheckOverHeal", "CheckPerfectDodgeDirection", "CheckPhysicalInflictionType",
  "CheckPoiseValue", "CheckProfession", "CheckProjectileIgnoreImmuneLevel", "CheckProjectileInPerfectDodgeCd", "CheckSkillCameraMotionFree", "CheckSkillHasHit", "CheckSkillId",
  "CheckSkillInterruptReason", "CheckSkillType", "CheckSpellInflictionType", "CheckSuperArmor", "CheckTargetAngle", "CheckTargetContains", "CheckTargetInScreen", "CheckTimedMarkerCondition",
  "CheckTwoDirectionAngle", "CheckUsp", "CompareDeckAttr", "CompareString", "CheckSkillGameplayTag",
  // Hard 33's slug's shield (buff_eny_0129_slwood_*, fetched 2026-12-02): whether a damage's skill cast already hit it.
  "CheckHasDamageSkillCastId",
  // The Centurion's shield skill (SkillData eny_0125_fdcentur_*, fetched 2026-12-25): the weapon a character carries.
  "CheckWeaponTypeCondition",
];

/** Walked without being interpreted (skillCompile.ts generic: their nested sequences are followed), by why. */
export const UNINTERPRETED_TYPES: Readonly<Record<string, readonly string[]>> = {
  "Presentation (animation, camera, effects, sound, voice, UI, floating text): changes no number.": [
    "AddCameraControlStateAction", "AddDynamicCcsAction", "AnimEventReceiver", "AnimatedCameraAction", "AnimatorAimOffsetAction", "BoneAttachAction", "CameraImpulseAction", "CameraRotateAction",
    "CharHurtAnimAction", "CharWeaponAnimationAction", "CharWeaponVisibleAction", "ContinuousSetAnimTimeScale", "EffectAction", "EnemyHurtAnimAction", "FlowTextAction", "FootStepChangeAction",
    "ForceHideHeadBarAction", "HideUIAction", "HurtAnimAction", "IgniteBuffTextAction", "ImmuneTextAction", "InheritCCSAction", "LockCameraAimAction", "ModifyWeaponMountPoint",
    "NotifyCharPassiveUIAction", "OverrideCameraFollowAction", "PlayAnimationAction", "PlayAnimationWithStep", "PlayPerfectDodgeAnim", "PlaySoundAction", "RayCastEffectAction",
    "RefreshHeadBarShowHideAction", "SetAnimTimeScaleAction", "SetAnimatorParamAction", "SetSkinEffectKeyAction", "ShakeCountShieldUIAction", "ShowComboRingQte", "ShowComboSkillUI",
    "ShowHideActorAction", "ShowTyphoeaHudHint", "TriggerLiinoUIEvent", "UltimateShowAction", "VoiceInterruptAction", "VoiceTriggerAction", "SetIgnoreGlobalTimeScaleAction",
    "CountShieldUIAction", "EnemyWarningAction",
    "HideDashInfo", "LockLODAction", "HideEffectOnTargetExceptTagAction",
    // Mimino's bomb (buff_chr_0039_mimino_bomb, game 1.7's 2026-12-16 update): a line effect to its centre.
    "EffectLineCenterAction",
  ],
  "Movement and position (motion, colliders, teleports, knock-backs, turning, physics casts): one enemy at a fixed distance.": [
    "BlockMoveInterruptSkill", "BlowOffAction", "BlowOffCharacterAction", "BlowOffEnemyAction", "BreakInteractiveAction", "BreakPassingSmallSceneObject", "ChangeMoveGaitMultiplier",
    "ChangePushBackDistanceFactor", "ChangeSpecificLayerAction", "CustomRootMotionAction", "DisableMoveColliderAction", "DisableRootMotionAction", "EnableMoveColliderAction", "LaunchUpwardAction",
    "MoveGaitAction", "MoveToAction", "MoveToTargetAction", "PhysicsCastAction", "PullAction", "PushBackAction", "ReceiveMoveInputAction", "SelfRotateAction", "SetStrafeModeAction",
    "SnapToTargetWithRangeAction", "TeleportAction", "TeleportPosSelectAction", "TryToTeleportSquadAction", "SkillAIMoveAction", "TyphoeaArcheryGetPhantomPosAction",
    "GetPatrolTeleportPos",
  ],
  "Targeting (finders, validators, sorters): one enemy, every hit lands on it.": [
    "Selector+AbilityEntityTargetFinder", "Selector+AllEnemyFinder", "Selector+CheckRaycastValidator", "Selector+CircularOrderSort", "Selector+ConvertToSlot", "Selector+CurHpRatioValidator",
    "Selector+DistanceValidator", "Selector+ExcludeOwnerValidator", "Selector+ExcludeTarget", "Selector+FixedPointFinder", "Selector+GodEntityFinder", "Selector+HitBoxFinder",
    "Selector+HittableObjectValidator", "Selector+InFightEnemyFinder", "Selector+InScreenValidator", "Selector+InteractiveShapeFinder", "Selector+MainTargetFinder",
    "Selector+NavMeshRaycastPointFinder", "Selector+OwnerMountPointPosFinder", "Selector+OwnerPartsFinder", "Selector+OwnerSoulFinder", "Selector+OwnerSpawnedEntityFinder", "Selector+PointFinder",
    "Selector+PriorityFilter", "Selector+ProjectileFinder", "Selector+RandomPointFinder", "Selector+ReplacePartWithMainBody", "Selector+ShapeFinder", "Selector+ShuffleTarget",
    "Selector+SkillCastIdValidator", "Selector+SmartTargetFinder", "Selector+SnapPointFinder", "Selector+SourceFinder", "Selector+TagValidator", "Selector+TargetContainsValidator",
    "Selector+TyphoeaArcherySelectedFinder", "TyphoeaArcheryTargetSelect", "TyphoeaIsInShootingRangeAction", "PickTargetAction", "MergeTargetAction", "ConvertToTargetContext", "UpdateGlobalContextTarget", "ForceTargetInFightAction",
    "Selector+BuffValidator", "Selector+InteractiveKeyValidator",
    // Mimino's ultimate (chr_0039_mimino_ultimate_skill, game 1.7's 2026-12-16 update): her main target set.
    "SetMainTargetAction",
  ],
  "Input and controls (dashes, buttons, combo prompts, mode switches): the rotation decides; skill timing comes from skillData.ts.": [
    "AttackClickListenerAction", "ChangeGeneralAbilityButton", "ChangeSkillType", "LockMainCharacterToggleAction", "MarkCanDash", "MarkInheritSkillCastIdOnNormalAttack", "OverrideMultiDashLimit",
    "SetFirstDashParam", "TemporaryUnlockAction", "TriggerComboSkillAction", "PauseComboSkillTime", "SwitchModeAction", "RecoverDashEnergy", "TyphoeaArcheryBrainToggleRegisterAction",
    "TyphoeaArcheryChipDataAction", "ReversePlayerMoveInputAction",
  ],
  "Values saved for later reads: the blackboard keys they write become unknown values (skillCompile.ts invalidate), shown as `$key?` or `Type→key`.": [
    "CurveEvaluateFloat", "GetCharBySquadSlot", "GetTargetBuffBBAction", "GetTargetBuffBBAdvanced", "ModifyCollectedBuffBbValue", "RandomAction", "ReadSkillSettingData", "SaveAtbObtainValue",
    "SaveBuffLifeTime", "SaveBuffStackNum", "SaveBuffStackNumAdvanced", "SaveBuffStackNumByTag", "SaveCameraAngle", "SaveCharTypeId", "SaveCharTypeIdToIntBySquadSlot", "SaveCollectedBuffBbValue",
    "SaveDamageContext", "SaveMoveAxisAngle", "SaveTargetDistanceAction", "SaveTransferredSource", "SaveTwoDirectionAngle", "StoreAttributeValue", "StoreBuffCount", "StoreCurSkillExecuteFrame",
    "StoreEntityProperty", "StoreSkillDamageType", "SaveValueFromAIBlackboard", "SaveDamageSkillCastId",
    "GetAITransDataAction",
  ],
  "Damage, heal and stagger parts the compiler doesn't read: kits write crit and penetration bonuses, other bases (`base`) and heals by hand.": [
    "AttackCriticalRateProcessor", "AttackerPenProcessor", "InstantModifyAttributeForHeal", "InstantModifyAttributeForPoise", "ModifyCalcResult", "ModifyHealCalcResult",
    "MultiplyAttributeCalculation", "PrimaryAttrCalculation",
    "DamageIndependentHealthProcessor",
  ],
  "Mechanics the compiler doesn't model: kits hand-write them (buffs, triggers, Link, cooldowns), the engine has its own rule, or they're outside a one-enemy fight.": [
    "AddAIMarkerAction", "AddGlobalCDTimer", "AddTagAction", "AddTagToEntities", "BombClearAction", "BombTouchLayerAction", "ClearProjectileAction", "ComboAction", "CreateAdditionalBattleShape",
    "CreateDynamicBattleShape", "CreateTimedMarker", "DispelAction", "EnhancedAction", "ExtendBuffAction", "FinishBuffByTag", "FinishCurBuff", "FinishGlobalBuffAction", "FinishOwnerAction",
    "ForceTriggerWeakness", "GainBreakingAttackAtb", "GainCostAction", "HitStopAction", "IgniteAction", "IgnoreModelIntervalCheck", "InheritBuffAction", "InterruptAction", "InverseSpellInfliction",
    "ModifyResilienceDecreaseFactor", "OnPhysicalNoGuardStart", "OnSpellAbnormalStartFinish", "OnSpellInflictionStart", "OverrideRawAttributeAction", "PauseBuffTime", "RaiseTrainLevelEvent",
    "RecordBattleDetails", "RecoverPoiseAction", "RefreshBuffAttrModifierValue", "SealAction", "SendBattleSignalToLevel", "SetAbilityEntityDuration", "SetAbilityEntityTarget",
    "SetBuffDurationAction", "SetDamageTagImmuneRule", "SetSkillCdAtOnce", "SetSuperArmorAction", "ShelterAction", "SkillAffixAction", "SlowAction", "SpeedupAction", "TakeDownAction",
    "TagQueryListenerAction", "TriggerCharSpellInflictionEvent", "TriggerCustomAbilityEvent", "TriggerSpellBurstEventAction", "WeakAction",
    "TriggerFakeBuffConsumeEvent", "RefrainObtainAtb",
    // The tower stages' own buffs (buff_tower_*, fetched 2026-12-01): Tower 18's infliction layers, the season tower's
    // energy meter and its bounty enemies; packages/data stageRules.ts and enemies.ts read the stage rules modelled.
    "ModifySpellInflictionLayer", "ChangeSeasonTowerEnergyAction", "BindBountyEnemyAction",
    // Hard 11's bosses' buffs (buff_eny_0090_wgabyss_*, buff_eny_0091_wgshoal_*, fetched 2026-12-01): a damage-number
    // display and an infliction on a character, an enemy's attack on the team.
    "DamageTextProcessor", "SpellInflictionOnChar",
    // Hard 11's boss's skills (SkillData eny_0090_wgabyss_*, fetched 2026-12-02, for its ×0.1 phase's start): the
    // enemy's AI (its weak point, alerting its allies).
    "SetWeaknessAction", "BroadcastAlertToCharactersAction",
    // Hard 33's slug's skills (SkillData eny_0129_slwood_*, fetched 2026-12-02, for its burrow's re-shielding): the
    // enemy's AI (its rage state's end).
    "FinishAngryOnEnd",
    // Hard 18's, the bigents' and Rhodagn's skills and buffs (SkillData eny_0082_hsbear_*, eny_0127_bigents_*,
    // eny_0051_rodin_*, BuffData buff_abilityentity_eny_0127*, buff_eny_0051_rodin_*, fetched 2026-12-04 for round 38's
    // open stage leads): the enemies' AI, movement, spawns and poise recovery; read by stage rules only where named.
    "ToggleMeshAction", "JumpToTargetAction", "CommandToCharactersAction", "EliteBackSwingBeHit", "EffectFindTargetAction",
    "AchieveSpecialGameEventAction", "SpawnEnemyAction", "CharFollowAction", "RecoverFromPoiseBreak",
    "SetMultiTimesWeakness",
    // The Si boss's skills and buffs (SkillData eny_0134_jsspsi_*, BuffData buff_eny_0134_jsspsi_*,
    // buff_eny_inkcommon_mech_jsspsi, fetched 2026-12-04 for round 43's resources lead: every operator short of
    // energy after its ~21 s gap in 3f78 and 4a64): its battle shape and a teleport that drops the team's pending
    // combos; read by stage rules only where named. (Its tick loop, TickIntervalActionV2, is interpreted since
    // Mimino's barrages, game 1.7.2: tickMode 1 only; the boss's tickMode 2 loops are walked once, as before.)
    "SetBattleShapeAction", "RemoveAllPendingComboSkill",
    // The Centurion's and three other bosses' skills (SkillData eny_0125_fdcentur_*, eny_0124_kltdcap_*, fetched
    // 2026-12-25 for the Stagger of their interrupted weaknesses, round 124): a volley's repeats, a part of the
    // enemy's model with an HP of its own, and the team's miasma meter; the enemies' own attacks.
    "RepeatAction", "EnablePartsAction", "BlightMiasmaToleranceZero",
    // Mimino's bomb (buff_chr_0039_mimino_bomb, game 1.7's 2026-12-16 update): water from a drone ends it early, an
    // exploration interaction outside a fight.
    "WaterDroneHitAction",
  ],
};

/** Each enabled node type under a parsed SkillData or BuffData file's node, with the first file it's in (`out`). */
export function collectNodeTypes(node: unknown, file: string, out: Map<string, string>): void {
  if (Array.isArray(node)) {
    for (const n of node) collectNodeTypes(n, file, out);
    return;
  }
  if (typeof node !== "object" || node === null) return;
  const o = node as Record<string, unknown>;
  if (typeof o["$type"] === "string" && o["isEnable"] !== false) {
    const t = nodeTypeName(o["$type"]);
    if (!out.has(t)) out.set(t, file);
  }
  for (const v of Object.values(o)) collectNodeTypes(v, file, out);
}

/**
 * The found types (collectNodeTypes) this module doesn't list, each with a file it's in, and the listed types none of
 * the files holds: what skillTypes.test.ts fails on, for scripts/fetch-data.ts to print when a fetch brings new files.
 */
export function nodeTypeGaps(found: ReadonlyMap<string, string>): { readonly unlisted: readonly string[]; readonly stale: readonly string[] } {
  const listed = listedNodeTypes();
  return { unlisted: [...found].filter(([t]) => !listed.has(t)).map(([t, f]) => `${t} (e.g. ${f})`), stale: [...listed.keys()].filter((t) => !found.has(t)) };
}

/** Every listed type, with where it's listed (a type is listed once). */
export function listedNodeTypes(): Map<string, string> {
  const out = new Map<string, string>();
  const add = (group: string, types: readonly string[]) => {
    for (const t of types) {
      if (out.has(t)) throw new Error(`skillTypes.ts: ${t} is listed under both "${out.get(t)}" and "${group}"`);
      out.set(t, group);
    }
  };
  for (const [g, ts] of Object.entries(INTERPRETED_TYPES)) add(g, ts);
  add("undecided conditions", UNDECIDED_CONDITIONS);
  for (const [g, ts] of Object.entries(UNINTERPRETED_TYPES)) add(g, ts);
  return out;
}
