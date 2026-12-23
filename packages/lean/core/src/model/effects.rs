//! Buffs, and the triggers that act on what happens.

use super::expressions::{Condition, Value};
use super::{Application, SpGain};
use crate::ids::{BuffId, ClassId, GroupId, HitId, OperatorId, SkillId, StackId, WindowId};
use crate::kinds::{BySkillKind, SkillKind};
use crate::time::Frame;
use serde::Deserialize;

/// A number a kit keeps: Melting Flame, the arrows in hand, SP still to be turned into a buff.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Stack {
    pub at_start: f64,
    pub max: f64,
}

/// More of a stack; a negative amount uses it up.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StackGain {
    pub stack: StackId,
    pub amount: Value,
    pub condition: Option<Condition>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Buff {
    pub owner: OperatorId,
    /// By operator: whether they have it.
    pub reaches: Vec<bool>,
    pub on_enemy: bool,
    /// Only its owner has it, so the stop of their own combo doesn't hold it.
    pub own: bool,

    /// How many can be on at once; None: any number.
    pub limit: Option<usize>,
    /// Several are one buff: only the last to run out ends it.
    pub ends_as_one: bool,
    pub shared_timer: bool,
    pub ranked: Option<Ranked>,
    /// A cast of these uses it up, and keeps it for its own hits.
    pub used_up_by: Vec<SkillKind>,
    /// Such a cast keeps it for all its operator does while the cast runs.
    pub while_casting: bool,
    pub ticks: Option<Ticks>,
    pub runs_through_freeze: bool,
    /// A Link: a battle skill or an ultimate takes all there are.
    pub link: bool,
    /// Its owner gains no ultimate energy meanwhile.
    pub blocks_energy: bool,
    /// What its owner's attack button is meanwhile, wherever the chain is.
    pub attack_button: Option<SkillId>,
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
    /// Multiplied by the buff's value, as its effects are.
    pub priority: f64,
}

impl Ranked {
    /// The priority of one with this value.
    pub fn of(&self, value: f64) -> f64 {
        self.priority * value
    }
}

/// A buff something gives, and for how long.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Giving {
    pub buff: BuffId,
    /// So many at once.
    pub layers: Value,
    /// None: until something ends it.
    pub duration: Option<Frame>,
    /// It ends with its owner's running skill, at the latest at this frame of it.
    pub skill_frame: Option<Frame>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Ticks {
    /// So long after it is given.
    pub first: Frame,
    pub every: Frame,
    /// A tick on the very frame the buff ends still happens.
    pub at_its_end: bool,
    /// The class of a tick's damage that takes the ATK of the tick before.
    pub atk_of_last_tick: Option<ClassId>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Trigger {
    pub owner: OperatorId,
    /// In a landing it acts before the hit's damage (events.rs Phase).
    pub before_damage: bool,
    /// It acts on an infliction, also one that became a reaction: before what that reaction's own damage reads.
    pub on_infliction: bool,
    /// Only what skills of these kinds did.
    pub only_from: Option<Vec<SkillKind>>,
    /// Only what the operator the player controls did.
    pub by_controlled: bool,
    pub condition: Option<Condition>,
    /// How likely it acts then.
    pub chance: Option<f64>,
    pub limits: Vec<Limit>,
    pub delay: Option<Delay>,
    pub actions: Vec<Action>,
}

/// How long a trigger that acted doesn't again.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Limit {
    /// None: for the rest of the fight.
    pub frames: Option<Frame>,
    pub on_world_clock: bool,
    pub per: Per,
}

/// What it then doesn't act on: anything, or what the same cast or the same operator sets off.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Per {
    Cast,
    Operator,
    Trigger,
}

/// Actions some frames after their event.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Delay {
    pub frames: Frame,
    /// Once the hits of that frame have landed.
    pub after_hits: bool,
    /// They belong to the cast that is their event.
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
    Apply(Vec<Application>),
    /// Hits of its owner still to come.
    CancelHits(Vec<HitId>),
    /// A skill of its owner that no press casts now, which replaces the running one.
    Cast(SkillId),
    ChangeCooldowns(CooldownChange),
    /// All of its operator's ultimate energy goes.
    ClearEnergy,
    Choose(Vec<Choice>),
    EndBuff {
        buff: BuffId,
        /// The oldest ones; None: all.
        layers: Option<usize>,
    },
    /// The running one of its owner.
    EndSkill,
    ExtendBuff {
        buff: BuffId,
        frames: Value,
        /// Not longer by so much, but to so much where less is left.
        at_least: bool,
    },
    GainStacks(Vec<StackGain>),
    GiveBuff(Giving),
    /// The buff of whom the event is about, by operator.
    GiveBuffOf(Vec<Giving>),
    GiveEnergy {
        amount: Value,
        /// A buff that blocks its operator's energy doesn't block this.
        unblocked: bool,
    },
    /// By the kind of the owner's skill that set it off (none: something else did), which the triggers on SP tell
    /// apart.
    GiveSp(BySkillKind<SpGain>),
    Heal(Heal),
    /// Slows its operator's own clock, and the enemy's.
    HitStop(HitStop),
    /// Hits of its own; `now`: those of frame 0 land inside the event.
    Hits {
        hits: Vec<TriggeredHit>,
        now: bool,
    },
    /// Decides a jump again that the running cast hasn't reached.
    JudgeJump {
        skill: SkillId,
        jump: usize,
    },
    Jump(JumpNow),
    OpenCombo(ComboOpening),
}

/// While the skill plays between two of its frames it goes on at another at once.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct JumpNow {
    pub skill: SkillId,
    pub from: Frame,
    pub until: Frame,
    pub to: Frame,
}

/// What a trigger may do, as often as its weight among the others' says.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Choice {
    pub weight: Value,
    pub actions: Vec<Action>,
}

/// A heal: whom it reaches and which kind of skill it is of is all a kit asks.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Heal {
    pub whom: Healed,
    pub kind: SkillKind,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Healed {
    Controlled,
    /// Who caused the trigger's event.
    EventOperator,
    Operators(Vec<OperatorId>),
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct HitStop {
    pub length: Frame,
    /// How long it holds a clock until that has played so many of its own frames, by their number; the last is all of it.
    pub held: Vec<Frame>,
    /// How long it holds the enemy, by how many of its frames a control stops the enemy anyway; none where it doesn't.
    pub holds_enemy: Vec<Frame>,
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
    /// Each with a number of frames.
    pub skills: Vec<(SkillId, Value)>,
    /// A new cooldown, else added to a running one.
    pub set: bool,
}
