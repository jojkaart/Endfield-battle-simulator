//! Conditions and values of a kit: what the fight changes of them (conditions.rs judges them).

use crate::ids::BuffId;
use crate::kinds::{Element, Reaction};
use serde::Deserialize;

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
