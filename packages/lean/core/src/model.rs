//! The compiled fight: everything a fight doesn't change, as packages/lean/src/compiler sends it. This is the one
//! description of what crosses between the two languages: a field missing here or there is refused when it is read.
//! An Option is None where a kit has none; everything already worked out from levels, gear and the enemy is.

use crate::ids::{BuffId, ClassId, ControlId, CurveId, GroupId, HitId, OperatorId, SkillId, SpSourceId, WindowId};
use crate::listeners::Listeners;
use crate::time::Frame;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Model {
    pub fight_frames: Frame,
    pub controlled: OperatorId,
    pub operators: Vec<Operator>,
    pub skills: Vec<Skill>,
    pub hits: Vec<Hit>,
    pub buffs: Vec<Buff>,
    pub triggers: Vec<Trigger>,
    pub classes: Vec<DamageClass>,
    /// The scales of slow-downs, frame by frame: 1 is full speed.
    pub curves: Vec<Vec<f64>>,
    pub windows: Vec<Window>,
    pub listeners: Listeners,
    pub sp: SpRules,
    pub enemy: EnemyRules,
    pub links: LinkRules,
}

// Words both languages use

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum SkillKind {
    Basic,
    Battle,
    Combo,
    Ultimate,
    /// A trigger's hit that counts as no skill's.
    None,
}

/// The elements an infliction can have.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Element {
    Fire,
    Pulse,
    Cryst,
    Natural,
}

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Reaction {
    Combustion,
    Electrification,
    Solidification,
    Corrosion,
}

// Conditions and values (conditions.rs)

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Condition {
    All(Vec<Condition>),
    Any(Vec<Condition>),
    Not(Box<Condition>),
    Never,
    /// One of the operator's own buffs is on.
    Buff(BuffId),
    Layers {
        buff: BuffId,
        at_least: usize,
        below: Option<usize>,
    },
    /// One of these is on: the kits' debuffs that are one buff in the game.
    AnyBuff(Vec<BuffId>),
    Reaction(Reaction),
    Vulnerable(i32),
    Infliction {
        element: Element,
        at_least: i32,
    },
    /// The hit used up at least so many infliction stacks.
    Consumed(i32),
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Value {
    Fixed(f64),
    /// The event's count: a combo's from its window.
    Count,
    /// The infliction stacks the hit used up.
    Consumed,
    /// The damage a buff recorded until it ended.
    Recorded,
    Sum(Vec<Value>),
    Product(Vec<Value>),
}

// Operators

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Operator {
    pub energy_at_start: f64,
    pub energy_max: f64,
    /// Ultimate energy for each natural SP the team spends.
    pub energy_per_sp: f64,
    /// Whose hits land first on one frame.
    pub order_in_frame: usize,
    /// Frames before a teammate attacks by itself: at the fight's start, and after a skill of its own.
    pub opening_delay: Frame,
    pub attack_delay: Frame,
    /// Frames between two of its chains.
    pub chain_pause: Frame,
    pub buttons: Buttons,
    /// Whose combo the shared key fires first, of two whose icons came up together.
    pub combo_rank: usize,
    pub status_hits: StatusHits,
}

/// The skills an operator's buttons can cast: the first that can be is.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Buttons {
    pub battle: Vec<SkillId>,
    pub combo: Vec<SkillId>,
    pub ultimate: Vec<SkillId>,
    /// The attack button, besides the next step of the chain: for a Staggered enemy, and to start a chain.
    pub finishers: Vec<SkillId>,
    pub first_attacks: Vec<SkillId>,
}

/// The damage of the statuses an operator causes, those with levels by level.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StatusHits {
    /// By element.
    pub burst: [StatusHit; 4],
    /// By reaction, then level.
    pub reaction: [[StatusHit; 4]; 4],
    pub combustion_tick: [StatusHit; 4],
    pub lift: StatusHit,
    pub shatter: [StatusHit; 4],
}

#[derive(Clone, Copy, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StatusHit {
    pub class: ClassId,
    pub strength: f64,
}

// Skills

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Skill {
    pub operator: OperatorId,
    pub kind: SkillKind,
    /// The attack a Staggered enemy can be finished with, once a Stagger.
    pub finisher: bool,
    /// Cast beside the operator's running skill, which goes on.
    pub beside: bool,
    pub sp_cost: f64,
    pub energy_cost: f64,
    /// What a press of it needs besides its costs; None: no press casts it.
    pub press: Option<Press>,
    /// A skill of a higher priority cuts one of a lower short on any frame.
    pub priority: i32,
    /// Frames on which it goes over into some skills.
    pub goes_over: Vec<GoesOver>,
    /// Frames that hold off every skill.
    pub held_off: Vec<HeldOff>,
    /// Frames from the cast to the end of its cooldown.
    pub cooldown: Option<Frame>,
    pub window: Option<WindowId>,
    pub duration: Frame,
    /// Until this frame only some skills can cut it short, or until the mark, if a jump didn't skip that.
    pub exclusive: Frame,
    pub exclusive_mark: Option<Frame>,
    pub hits: Vec<HitId>,
    /// What the first of its hits to land gives.
    pub sp: Option<SpGain>,
    /// When the team gets ultimate energy for its SP; None: at the press.
    pub energy_parts: Option<Vec<EnergyPart>>,
    pub jumps: Vec<Jump>,
    pub ends: Vec<Frame>,
    /// The slow-downs of each path: which jumps are taken, the first counting 1, the next 2, then 4.
    pub slowdowns: Vec<Vec<Slowdown>>,
    pub slows_as: SlowdownKind,
    pub chain: Chain,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Press {
    pub available: Option<Condition>,
    /// Its button shows it only while its combo window is open.
    pub shown_by_window: bool,
    /// The buff behind the ring the game closes around its button.
    pub ring: Option<BuffId>,
    pub basic: Option<BasicAttack>,
}

/// Its place in the chain of basic attacks.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BasicAttack {
    First,
    Later,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct GoesOver {
    pub from: Frame,
    /// Its last frame.
    pub until: Frame,
    pub skills: Vec<SkillId>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct HeldOff {
    pub from: Frame,
    pub until: Frame,
    pub but_ultimates: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EnergyPart {
    pub frame: Frame,
    pub ratio: f64,
    /// It comes even when the cast is cut short before.
    pub detached: bool,
}

/// The skill goes on at another of its frames.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Jump {
    pub at: Frame,
    pub to: Frame,
    pub condition: Option<Condition>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Slowdown {
    pub from: Frame,
    pub curve: CurveId,
}

#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SlowdownKind {
    Ultimate,
    Combo,
    Other,
}

/// What a cast leaves of its operator's chain of basic attacks.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Chain {
    /// The next steps, each in its window.
    Steps(Vec<ChainStep>),
    /// The step that was next, for so many frames.
    Kept(Frame),
    Over,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChainStep {
    pub skill: SkillId,
    pub from: Frame,
    pub until: Frame,
    /// Until then the attack button doesn't start a new chain.
    pub holds_off_first: Frame,
}

/// A combo window, with the skills it is for.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Window {
    pub operator: OperatorId,
    pub skills: Vec<SkillId>,
}

// Hits

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Hit {
    pub operator: OperatorId,
    /// The skill it counts as, for the triggers it sets off.
    pub kind: SkillKind,
    pub class: ClassId,
    /// Its landings, by the frame of the skill.
    pub frames: Vec<Frame>,
    /// The frame it leaves the cast, whose end doesn't stop it from then on; None: it never does.
    pub leaves: Option<Frame>,
    pub damage: HitDamage,
    /// More damage under a condition, read before anything the hit does.
    pub extra: Option<Extra>,
    /// Always the damage on a Staggered enemy.
    pub finisher: bool,
    /// A trigger asks whether it crit, so the crit is rolled instead of expected.
    pub rolls: bool,
    /// It can use up inflictions, which puts its operator's hits first on their frame.
    pub consumes: bool,
    /// Damage of a buff's tick, with the ATK of the tick before.
    pub atk_of_last_tick: bool,
    pub applies: Vec<Application>,
    pub buffs_before_damage: Vec<GivenBuff>,
    pub buffs_after_damage: Vec<GivenBuff>,
    pub sp: Option<SpGain>,
    pub sp_before_damage: bool,
    pub energy: Option<Value>,
    pub stagger: Option<Value>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HitDamage {
    /// Its multiplier.
    Strength(Value),
    /// A number its trigger reads from the event (`TriggeredHit.damage`), which nothing raises.
    Fixed,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Extra {
    pub condition: Condition,
    pub factor: f64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct GivenBuff {
    pub buff: BuffId,
    pub condition: Option<Condition>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Application {
    pub condition: Option<Condition>,
    pub what: Applied,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Applied {
    Infliction {
        element: Element,
        stacks: i32,
    },
    /// Uses up an infliction of one of these.
    Consume(Vec<Element>),
    Vulnerable(i32),
    /// Forced: it lifts even an enemy without Vulnerable.
    Lift {
        forced: bool,
    },
    Control {
        control: ControlId,
        /// How long it stops the enemy's clock, for a control that does.
        freezes: Option<Frame>,
    },
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SpGain {
    pub amount: Value,
    /// Natural SP gives ultimate energy when it is spent, returned SP doesn't.
    pub natural: bool,
    pub source: SpSourceId,
}

// Buffs

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Buff {
    pub owner: OperatorId,
    /// By operator: whether they have it.
    pub reaches: Vec<bool>,
    pub on_enemy: bool,
    /// Only its owner has it, so the stop of their own combo doesn't hold it.
    pub own: bool,
    /// None: until something ends it.
    pub duration: Option<Frame>,
    /// How many can be on at once; None: any number.
    pub limit: Option<usize>,
    /// Several are one buff: only the last to run out ends it.
    pub ends_as_one: bool,
    pub shared_timer: bool,
    pub ranked: Option<Ranked>,
    /// A cast of these uses it up, and keeps it for its own hits.
    pub used_up_by: Vec<SkillKind>,
    pub ticks: Option<Ticks>,
    pub runs_through_freeze: bool,
    pub ends_with_cast: bool,
    /// A Link: a battle skill or an ultimate takes all there are.
    pub link: bool,
    /// The share of the team's damage it records.
    pub records: Option<f64>,
    /// What its effects are multiplied by, read when it is given.
    pub value: Option<Value>,
}

/// Of a group's buffs only the one of the highest priority counts, of equals the last given.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Ranked {
    pub group: GroupId,
    pub priority: f64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Ticks {
    pub every: Frame,
    /// The first at once, else after `every`.
    pub at_once: bool,
    /// The class of a tick's damage that takes the ATK of the tick before.
    pub atk_of_last_tick: Option<ClassId>,
}

/// What a hit's damage multiplies: each starts at what the panel gives and grows by the buffs.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Zone {
    /// The whole ATK behind the enemy's defence.
    Atk,
    DamageBonus,
    Amp,
    Susceptibility,
    DamageTaken,
    Resistance,
    CritRate,
    CritDamage,
    ArtsIntensity,
    /// Its effects multiply one another.
    Multiplicative,
}

pub const ZONES: usize = 10;

/// Hits that every modifier treats alike, with what each buff does to them.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DamageClass {
    pub operator: OperatorId,
    /// Each zone without buffs.
    pub start: [f64; ZONES],
    /// By buff; none where the operator doesn't have it.
    pub effects: Vec<Vec<Effect>>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Effect {
    pub zone: Zone,
    /// What it adds, times the buff's value where it has one.
    pub amount: f64,
}

// Triggers

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Trigger {
    pub owner: OperatorId,
    pub phase: Phase,
    pub condition: Option<Condition>,
    pub delay: Option<Delay>,
    pub actions: Vec<Action>,
}

/// When a landing lets a trigger act on what the hit did.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Phase {
    /// On an infliction or its reaction, before the hit's damage and before what the reaction's own damage reads.
    Infliction,
    BeforeDamage,
    AfterDamage,
}

/// Actions some frames after a cast.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Delay {
    pub frames: Frame,
    pub of_cast: bool,
    /// The frame they leave the cast, whose end doesn't stop them from then on; None: they never do.
    pub leaves: Option<Frame>,
    /// A teammate's own attacks wait for them.
    pub awaited: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Action {
    pub condition: Option<Condition>,
    pub what: Deed,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Deed {
    GiveBuff(BuffId),
    EndBuff {
        buff: BuffId,
        /// The oldest so many; None: all.
        layers: Option<usize>,
    },
    ExtendBuff {
        buff: BuffId,
        frames: Value,
    },
    OpenCombo(ComboOpening),
    ChangeCooldowns(CooldownChange),
    /// Hits of its own; `now`: those of frame 0 land inside the event.
    Hits {
        hits: Vec<TriggeredHit>,
        now: bool,
    },
    /// By the kind of the owner's skill that set it off (none: something else did).
    GiveSp([SpGain; 5]),
    /// Decides a jump again that the running cast hasn't reached.
    JudgeJump {
        skill: SkillId,
        jump: usize,
    },
    /// Holds its operator's own clock for so many frames.
    HitStop(Frame),
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TriggeredHit {
    pub hit: HitId,
    /// The damage of a fixed one.
    pub damage: Option<Value>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ComboOpening {
    pub windows: Vec<WindowId>,
    /// The combo skills it is for.
    pub skills: Vec<SkillId>,
    /// None: for as long as `while_buff`.
    pub frames: Option<Frame>,
    pub while_buff: Option<BuffId>,
    /// The operator's own combo can't open it.
    pub not_by_own_combo: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct CooldownChange {
    /// Only the skills of the operator the event is about.
    pub of_event_operator: bool,
    /// Each with a number of frames.
    pub skills: Vec<(SkillId, Value)>,
    /// A new cooldown, else added to a running one.
    pub set: bool,
}

// The fight's rules in numbers

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SpRules {
    pub start: f64,
    pub max: f64,
    pub per_frame: f64,
    /// Frames without regeneration after SP is spent.
    pub pause: Frame,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EnemyRules {
    pub stagger_bar: f64,
    /// The bar's height at each node.
    pub stagger_nodes: Vec<f64>,
    pub staggered_frames: Frame,
    /// The damage factor while Staggered.
    pub staggered_damage: f64,
    /// The stop when the bar breaks.
    pub break_curve: CurveId,
    /// Frames an infliction and Vulnerable last after the last stack.
    pub infliction_frames: Frame,
    pub vulnerable_frames: Frame,
    /// Frames before an Arts Burst lands, by element.
    pub burst_delay: [Frame; 4],
    /// Frames a reaction lasts, by reaction and level.
    pub reaction_frames: [[Frame; 4]; 4],
    pub combustion_every: Frame,
}

/// What a cast makes of the Links it takes, by how many (0 to 4).
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct LinkRules {
    pub battle: [f64; 5],
    pub ultimate: [f64; 5],
    /// By operator: the buff that carries it for the cast's hits.
    pub buffs: Vec<BuffId>,
}
