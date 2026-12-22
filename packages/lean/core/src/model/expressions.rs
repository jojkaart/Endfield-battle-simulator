//! Conditions and values of a kit: what the fight changes of them (conditions.rs judges them).

use crate::ids::{BuffId, StackId};
use crate::kinds::{Element, Reaction};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Condition {
    All(Vec<Condition>),
    Any(Vec<Condition>),
    /// One of these is on: the kits' debuffs that are one buff in the game.
    AnyBuff(Vec<BuffId>),
    /// One of the operator's own buffs is on.
    Buff(BuffId),
    /// The hit used up at least so many infliction stacks.
    Consumed(i32),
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
    Reaction(Reaction),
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
    VulnerableStacks,
}
