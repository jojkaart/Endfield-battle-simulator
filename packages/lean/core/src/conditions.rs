//! Whether a kit's condition holds now, and what a kit's value is.

use crate::events::{Event, Happened, Remains};
use crate::fight::Fight;
use crate::ids::OperatorId;
use crate::model::{Condition, Model, Value};

/// What a condition or a value reads of the event it is judged for.
#[derive(Clone, Copy)]
pub struct Moment {
    /// Who caused it; None: it is judged for no event.
    pub operator: Option<OperatorId>,
    pub count: i32,
    /// The infliction stacks the hit used up.
    pub consumed: i32,
    /// Of the buff that ended.
    pub remains: Remains,
    /// What opened the window of the combo it is a hit of.
    pub opener: Option<Happened>,
    /// Whom the player controlled as its cast began; None: it is of no cast.
    pub controlled: Option<OperatorId>,
}

impl Moment {
    pub fn with_count(count: i32) -> Moment {
        Moment { operator: None, count, consumed: 0, remains: Remains::default(), opener: None, controlled: None }
    }

    pub fn of(event: &Event) -> Moment {
        let remains = if let Happened::BuffEnded { remains, .. } = event.what { remains } else { Remains::default() };
        Moment { operator: Some(event.operator), remains, ..Moment::with_count(event.count) }
    }

    pub fn controlled(&self, fight: &Fight) -> OperatorId {
        self.controlled.unwrap_or(fight.acts.controlled())
    }
}

/// Whether a condition holds; one that isn't there does.
pub fn met(model: &Model, fight: &Fight, condition: Option<&Condition>, moment: Moment) -> bool {
    condition.is_none_or(|condition| holds(model, fight, condition, moment))
}

fn holds(model: &Model, fight: &Fight, condition: &Condition, moment: Moment) -> bool {
    let now = fight.now;
    match condition {
        Condition::All(parts) => parts.iter().all(|part| holds(model, fight, part, moment)),
        Condition::Any(parts) => parts.iter().any(|part| holds(model, fight, part, moment)),
        Condition::AnyBuff(buffs) => buffs.iter().any(|&buff| fight.buffs.has(buff, now)),
        Condition::AtLeast { value, number } => amount(model, fight, value, moment) >= *number,
        Condition::Breached => fight.statuses.breach(now).is_some(),
        Condition::Controlled(operator) => moment.controlled(fight) == *operator,
        Condition::ControlledNow(operator) => fight.acts.controlled() == *operator,
        Condition::EventOperator(by) => moment.operator.is_some_and(|x| holds(model, fight, &by[x.0], moment)),

        Condition::Not(part) => !holds(model, fight, part, moment),
        Condition::Playing { operator, before } => fight.acts.running(*operator).is_some_and(|acting| {
            let playing = fight.skill_frame(model, acting);
            before.iter().any(|&(skill, frame)| acting.skill == skill && playing < frame)
        }),
        Condition::Reaction { reaction, at_least } => {
            fight.statuses.reaction(*reaction, now).is_some_and(|x| x.level >= *at_least)
        }
        Condition::Staggered => fight.stagger.staggered(now),
    }
}

/// What a value is worth now.
pub fn amount(model: &Model, fight: &Fight, value: &Value, moment: Moment) -> f64 {
    let worth = |part: &Value| amount(model, fight, part, moment);
    match value {
        Value::Consumed => f64::from(moment.consumed),
        Value::Count => f64::from(moment.count),
        Value::EnemyHp => fight.enemy_hp,
        Value::Fixed(number) => *number,
        Value::If { condition, then, otherwise } => {
            worth(if holds(model, fight, condition, moment) { then } else { otherwise })
        }
        Value::InflictionStacks(element) => {
            let infliction = fight.statuses.infliction(fight.now).filter(|x| x.element == *element);
            infliction.map_or(0.0, |x| f64::from(x.stacks))
        }
        Value::Layers(buff) => fight.buffs.layers(*buff, fight.now) as f64,
        Value::Max(parts) => parts.iter().map(worth).fold(f64::NEG_INFINITY, f64::max),
        Value::Min(parts) => parts.iter().map(worth).fold(f64::INFINITY, f64::min),
        Value::Product(parts) => parts.iter().map(worth).product(),
        Value::Recorded => moment.remains.recorded,
        Value::Stack(stack) => fight.stacks.of(*stack),
        Value::Sum(parts) => parts.iter().map(worth).sum(),
        Value::Unused => f64::from(moment.remains.unused),
        Value::VulnerableStacks => f64::from(fight.statuses.vulnerable_stacks(fight.now)),
    }
}
