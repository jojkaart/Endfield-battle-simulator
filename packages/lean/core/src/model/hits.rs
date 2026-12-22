//! A hit: its damage, what it applies to the enemy and what it gives.

use super::effects::{Giving, Heal, StackGain};
use super::expressions::{Condition, Value};
use crate::ids::{BuffId, ClassId, ControlId, HitId, OperatorId, SpSourceId, WindowId};
use crate::kinds::{ByLevel, Clock, Element, Physical, Reaction, SkillKind};
use crate::time::Frame;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Hit {
    pub operator: OperatorId,
    /// The skill it counts as, for the triggers it sets off.
    pub kind: SkillKind,
    pub class: ClassId,
    /// Its landings, by the frame of the skill.
    pub frames: Vec<Frame>,
    /// How often it lands on each, read as the cast starts; None: once.
    pub times: Option<Value>,
    pub leaves: Leaves,
    /// Whose time it is on once it has left its cast.
    pub clock: Clock,
    /// It lands only where this holds, judged before anything it does.
    pub condition: Option<Condition>,
    /// The hit that lands in its place where that doesn't.
    pub otherwise: Option<HitId>,
    pub damage: HitDamage,
    /// Judged as the cast starts, or as its trigger acts: without it the hit doesn't come.
    pub at_cast: Option<Condition>,
    /// What multiplies its strength besides, read as it deals its damage: by the infliction stacks it used up, or an
    /// attribute with what buffs give it.
    pub at_damage: Value,
    /// Always the damage on a Staggered enemy.
    pub finisher: bool,
    /// A trigger asks whether it crit, so the crit is rolled instead of expected.
    pub rolls: bool,
    /// It can use up inflictions, which puts its operator's hits first on their frame.
    pub consumes: bool,
    /// Damage of a buff's tick, with the ATK of the tick before.
    pub atk_of_last_tick: bool,
    /// Before its damage.
    pub applies: Vec<Application>,
    pub applies_after: Vec<Application>,
    pub gains: Vec<StackGain>,
    /// Given before its damage.
    pub buffs: Vec<GivenBuff>,
    pub buffs_after: Vec<GivenBuff>,
    pub sp: Option<SpGain>,
    pub sp_before_damage: bool,
    pub energy: Option<Value>,
    pub stagger: Option<Value>,
    /// Its Stagger is only the controlled operator's: a Final Strike's.
    pub staggers_only_controlled: bool,
    pub heals: Option<Heal>,
}

/// When a hit leaves its cast, which neither stops nor slows it from then on.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Leaves {
    AsItLands,
    At(Frame),
    /// The end of the cast doesn't stop it, and nothing says from when: it is taken to leave after any hit-stop.
    Unknown,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HitDamage {
    /// Its multiplier, read before anything the hit does.
    Strength(Value),
    /// A number its trigger reads from the event (`TriggeredHit.damage`), which nothing raises.
    Fixed,
    /// Another hit deals it, so many frames later on the enemy's clock; till then no trigger hears a hit.
    Later { hit: HitId, after: Frame },
    /// It only staggers, and no trigger hears a hit.
    OnlyStagger,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct GivenBuff {
    pub condition: Option<Condition>,
    pub giving: Giving,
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
    /// An Arts Burst without an infliction.
    Burst(Element),
    /// Uses up at most so many stacks of an infliction of one of these.
    Consume {
        elements: Vec<Element>,
        stacks: Value,
    },
    /// Ends those of these reactions that run.
    ConsumeReactions(Vec<Reaction>),
    Control {
        control: ControlId,
        frames: Frame,
        /// It stops the enemy's clock meanwhile.
        freezes: bool,
        /// Says that it is on, for a control some condition asks for.
        buff: Option<BuffId>,
    },
    Infliction {
        element: Element,
        stacks: Value,
    },
    /// The hit sets off an Arts Burst, for the triggers that act before a burst's damage.
    BurstBegins(Element),
    /// The hit's own damage is an Arts Burst's, for triggers too.
    IsBurst(Element),
    /// One more stack of the infliction that is there.
    MoreOfInfliction,
    /// Forced: a Lift or a Knock Down also of an enemy without Vulnerable.
    Physical {
        status: Physical,
        forced: bool,
    },
    Reaction(ForcedReaction),
    /// What opened the window of the combo it is a hit of, if that was a physical status, or an infliction; `again`: a
    /// second press in the window repeats what opened it last.
    Repeat {
        physical: bool,
        again: Option<WindowId>,
    },
    Vulnerable(i32),
}

/// A reaction without an infliction to meet, and without damage of its own.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ForcedReaction {
    pub reaction: Reaction,
    /// 0: none comes.
    pub level: Value,
    pub frames: ByLevel<Frame>,
    /// What its effect is multiplied by.
    pub scale: f64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SpGain {
    pub amount: Value,
    /// Natural SP gives ultimate energy when it is spent, returned SP doesn't.
    pub natural: bool,
    pub source: SpSourceId,
}
