//! Conditions and values of a kit: what the fight changes of them (conditions.rs judges them).

use crate::ids::{BuffId, OperatorId, SkillId, StackId};
use crate::kinds::{Element, Reaction};
use crate::time::Frame;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Condition {
    All(Vec<Condition>),
    Any(Vec<Condition>),
    /// One of these is on: the kits' debuffs that are one buff in the game.
    AnyBuff(Vec<BuffId>),
    /// The enemy has a Breach.
    Breached,
    /// One of the operator's own buffs is on.
    Buff(BuffId),
    /// The hit used up at least so many infliction stacks.
    Consumed(i32),
    /// The player controls this operator, in a team whose controlled operator can change; for a hit, as its cast began.
    Controlled(OperatorId),
    /// The same as a hit lands: where its operator stands then.
    ControlledNow(OperatorId),
    /// By who caused the event.
    EventOperator(Vec<Condition>),
    Infliction {
        element: Element,
        at_least: i32,
    },
    Layers {
        buff: BuffId,
        at_least: usize,
    },
    Never,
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
    Stack {
        stack: StackId,
        at_least: f64,
    },
    Staggered,
    Vulnerable(i32),
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Value {
    /// The infliction stacks the hit used up.
    Consumed,
    /// The event's count: a combo's from its window.
    Count,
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
