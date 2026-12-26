//! Conditions and values of a kit: what the fight changes of them (conditions.rs judges them).

use crate::ids::{BuffId, OperatorId, SkillId, StackId};
use crate::kinds::{Element, Reaction};
use crate::time::Frame;
use serde::Deserialize;

/// One that time alone can change, without anything happening, has its moment in noticing.rs `next_change`.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Condition {
    All(Vec<Condition>),
    Any(Vec<Condition>),
    /// One of these is on: of the kits' debuffs several can be one buff in the game.
    AnyBuff(Vec<BuffId>),
    AtLeast {
        value: Box<Value>,
        number: f64,
    },
    /// The enemy has a Breach.
    Breached,
    /// The player controls this operator, in a team whose controlled operator can change; for a hit, as its cast began.
    Controlled(OperatorId),
    /// The same as a hit lands: where its operator stands then.
    ControlledNow(OperatorId),
    /// By who caused the event.
    EventOperator(Vec<Condition>),
    Not(Box<Condition>),
    /// The operator's running skill is one of these, before that frame of it.
    Playing {
        operator: OperatorId,
        before: Vec<(SkillId, Frame)>,
    },
    Reaction {
        reaction: Reaction,
        at_least: i32,
    },
    Staggered,
}

/// As for a condition: what time alone can change has its moment in noticing.rs `next_change`.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Value {
    /// The infliction stacks the hit used up.
    Consumed,
    /// The event's count: a combo's from its window.
    Count,
    /// The share of its HP the enemy still has.
    EnemyHp,
    Fixed(f64),
    If {
        condition: Condition,
        then: Box<Value>,
        otherwise: Box<Value>,
    },
    /// Of an infliction of this element, 0 without one.
    InflictionStacks(Element),
    /// How many of a buff are on.
    Layers(BuffId),
    /// The largest of them.
    Max(Vec<Value>),
    Min(Vec<Value>),
    Product(Vec<Value>),
    /// The damage a buff recorded until it ended.
    Recorded,
    Stack(StackId),
    Sum(Vec<Value>),
    /// The frames the buff that ended was on less than its own time.
    Unused,
    VulnerableStacks,
}
