//! Whether a kit's condition holds now, and what a kit's value is.

use crate::events::{Event, Happened};
use crate::fight::Fight;
use crate::model::{Condition, Value};

/// What a condition or a value reads of the event it is judged for.
#[derive(Clone, Copy)]
pub struct Moment {
    pub count: i32,
    /// The infliction stacks the hit used up.
    pub consumed: i32,
    /// What the buff that ended had recorded.
    pub recorded: f64,
}

impl Moment {
    pub fn with_count(count: i32) -> Moment {
        Moment { count, consumed: 0, recorded: 0.0 }
    }

    pub fn of(event: &Event) -> Moment {
        let recorded = if let Happened::BuffEnded { recorded, .. } = event.what { recorded } else { 0.0 };
        Moment { count: event.count, consumed: 0, recorded }
    }
}

/// Whether a condition holds; one that isn't there does.
pub fn met(fight: &Fight, condition: Option<&Condition>, moment: Moment) -> bool {
    condition.is_none_or(|condition| holds(fight, condition, moment))
}

fn holds(fight: &Fight, condition: &Condition, moment: Moment) -> bool {
    let now = fight.now;
    match condition {
        Condition::All(parts) => parts.iter().all(|part| holds(fight, part, moment)),
        Condition::Any(parts) => parts.iter().any(|part| holds(fight, part, moment)),
        Condition::Not(part) => !holds(fight, part, moment),
        Condition::Never => false,
        Condition::Buff(buff) => fight.buffs.has(*buff, now),
        Condition::Layers { buff, at_least, below } => {
            let layers = fight.buffs.layers(*buff, now);
            layers >= *at_least && below.is_none_or(|below| layers < below)
        }
        Condition::AnyBuff(buffs) => buffs.iter().any(|&buff| fight.buffs.has(buff, now)),
        Condition::Reaction(reaction) => fight.statuses.reaction(*reaction, now).is_some(),
        Condition::Vulnerable(stacks) => fight.statuses.vulnerable_stacks(now) >= *stacks,
        Condition::Infliction { element, at_least } => {
            let infliction = fight.statuses.infliction(now);
            infliction.is_some_and(|x| x.element == *element && x.stacks >= *at_least)
        }
        Condition::Consumed(stacks) => moment.consumed >= *stacks,
    }
}

/// What a value is worth now.
#[expect(
    clippy::only_used_in_recursion,
    reason = "a kit stack or a buff's layers will be read from the fight, as conditions are"
)]
pub fn amount(fight: &Fight, value: &Value, moment: Moment) -> f64 {
    match value {
        Value::Fixed(number) => *number,
        Value::Count => f64::from(moment.count),
        Value::Consumed => f64::from(moment.consumed),
        Value::Recorded => moment.recorded,
        Value::Sum(parts) => parts.iter().map(|part| amount(fight, part, moment)).sum(),
        Value::Product(parts) => parts.iter().map(|part| amount(fight, part, moment)).product(),
    }
}
