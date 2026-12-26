//! What a hit's damage is: its strength × each of its zones, which start at the panel's values and grow by the buffs.

use crate::buffs::ActiveBuff;
use crate::conditions::{Moment, met};
use crate::fight::Fight;
use crate::ids::{BuffId, CastId, ClassId, OperatorId};
use crate::model::{DamageClass, Model, StatusHit};
use crate::statistics::{Landing, Source};
use crate::time::Frame;
use crate::zones::{AtkOfThen, Raise, Raiser, Zone, Zones};

/// Who asks for the zones: which of the active buffs count.
#[derive(Clone, Copy)]
pub struct Asking {
    /// A cast's hits have the buffs it used up.
    pub cast: Option<CastId>,
    /// A tick at a buff's very start isn't raised by that buff, given at this frame.
    pub not_raised_by: Option<(BuffId, Frame)>,
    /// Whom the player controlled as that cast began.
    pub controlled: Option<OperatorId>,
}

pub const NO_CAST: Asking = Asking { cast: None, not_raised_by: None, controlled: None };

/// A damage class's zones with the buffs that are on now.
pub fn zones(model: &Model, fight: &Fight, class: ClassId, asking: Asking) -> Zones {
    let class = &model.classes[class.0];
    let mut zones = class.start.clone();
    zones.keeps_raises = fight.statistics.wants_raises();
    add_buffs(model, fight, class, asking, &mut zones);
    fight.statuses.raise(model, class.arts, fight.now, &mut zones);
    zones
}

fn add_buffs(model: &Model, fight: &Fight, class: &DamageClass, asking: Asking, zones: &mut Zones) {
    for (index, active) in fight.buffs.all().iter().enumerate() {
        let effects = &class.effects[active.buff.0];
        if effects.is_empty() || !counts(model, fight, active, class.operator, asking) {
            continue;
        }
        if !outranked(model, fight, index, class.operator) {
            let moment = Moment { controlled: asking.controlled, ..Moment::with_count(1) };
            let hold = effects.iter().filter(|x| met(model, fight, x.condition.as_ref(), moment));
            hold.for_each(|x| zones.add(Raiser::Buff(active.buff), x.zone, x.amount * active.value));
        }
    }
}

fn counts(model: &Model, fight: &Fight, active: &ActiveBuff, operator: OperatorId, asking: Asking) -> bool {
    let buff = &model.buffs[active.buff.0];
    let is_for = match active.kept_by {
        None => buff.used_up_by.is_empty(),
        Some(cast) => asking.cast == Some(cast) || buff.while_casting && runs(model, fight, operator, cast),
    };
    active.ends > fight.now && is_for && asking.not_raised_by != Some((active.buff, active.given))
}

/// Whether a cast is the operator's, and not over.
fn runs(model: &Model, fight: &Fight, operator: OperatorId, cast: CastId) -> bool {
    let running = fight.acts.running(operator).filter(|acting| acting.cast == cast);
    running.is_some_and(|acting| acting.over(model) > fight.now)
}

/// Whether another buff of its group counts instead: the highest priority does, of equals the last given.
fn outranked(model: &Model, fight: &Fight, index: usize, operator: OperatorId) -> bool {
    let all = fight.buffs.all();
    let Some(ranked) = &model.buffs[all[index].buff.0].ranked else { return false };
    all.iter().enumerate().any(|(other_index, other)| {
        let other_buff = &model.buffs[other.buff.0];
        let same_group = other_buff.ranked.as_ref().filter(|x| x.group == ranked.group);
        same_group.is_some_and(|x| {
            let over = (x.of(other.value), other_index) > (ranked.of(all[index].value), index);
            other.is_on(fight.now) && other_buff.reaches[operator.0] && over
        })
    })
}

/// The ATK of now, for damage that comes later.
pub fn atk_of_now(model: &Model, fight: &mut Fight, class: ClassId) -> AtkOfThen {
    let zones = zones(model, fight, class, NO_CAST);
    AtkOfThen { amount: zones.whole_atk(), noted: fight.statistics.gave_atk(zones.raises) }
}

/// Puts the ATK of another moment into the zones.
pub fn put_atk(fight: &Fight, zones: &mut Zones, atk: AtkOfThen) {
    zones.set_whole_atk(atk.amount, fight.statistics.raises_of_atk(atk.noted));
}

/// A hit's damage before its crit.
pub struct Strike {
    pub source: Source,
    pub cast: Option<CastId>,
    pub damage: f64,
    pub crit_rate: f64,
    pub crit_damage: f64,
    /// Its crit is rolled; else the damage is the mean of both.
    pub rolls: bool,
    /// Whether it crit, where that was seen.
    pub seen: Option<bool>,
    /// What raised it, where a report asks.
    pub raises: Vec<Raise>,
}

/// Deals it; whether it crit.
pub fn land(model: &Model, fight: &mut Fight, strike: Strike) -> bool {
    let rate = strike.crit_rate.clamp(0.0, 1.0);
    let crit = strike.seen.or_else(|| strike.rolls.then(|| fight.crits.draw() < rate));
    let share = crit.map_or(rate, |crit| f64::from(u8::from(crit)));
    let damage = strike.damage * (1.0 + share * strike.crit_damage);
    fight.buffs.record(model, damage, fight.now);
    fight.statistics.landed(Landing {
        frame: fight.now,
        source: strike.source,
        cast: strike.cast,
        damage,
        crit: crit == Some(true),
        crit_chance: if crit.is_some() || strike.crit_damage == 0.0 { 0.0 } else { rate },
        without_crit: strike.damage,
        raises: strike.raises,
    });
    crit == Some(true)
}

/// Damage read from an event, which nothing raises: no crit, and no buff records it again.
pub fn land_fixed(fight: &mut Fight, source: Source, damage: f64) {
    let frame = fight.now;
    fight.statistics.landed(Landing {
        frame,
        source,
        cast: None,
        damage,
        crit: false,
        crit_chance: 0.0,
        without_crit: damage,
        raises: Vec::new(),
    });
}

/// What the zones make of a hit of this class; against a Staggered enemy they grow.
pub fn factor(model: &Model, class: ClassId, zones: &mut Zones, staggered: bool) -> f64 {
    let class = &model.classes[class.0];
    if staggered {
        zones.add(Raiser::Stagger, Zone::DamageBonus, class.against_staggered);
        zones.add(Raiser::Stagger, Zone::Multiplicative, model.enemy.staggered_more_damage);
    }
    debug_assert!(!zones.keeps_raises || zones.came_from(&class.start), "a landing's raises aren't all that raised it");
    let intensity = if class.of_status { zones.of(Zone::ArtsIntensity) } else { 1.0 };
    zones.factor() * intensity
}

/// A status's own damage: never raised by what a cast used up. Whether it crit, which only somebody who hears it asks.
pub fn land_status(model: &Model, fight: &mut Fight, status: StatusHit, mut zones: Zones, can_crit: bool) -> bool {
    let staggered = fight.stagger.staggered(fight.now);
    let damage = factor(model, status.class, &mut zones, staggered) * status.strength;
    let crit_damage = if can_crit { zones.of(Zone::CritDamage) } else { 0.0 };
    let crit_rate = zones.of(Zone::CritRate);
    let source = Source::Status(status.class);
    let raises = zones.raises;
    let rolls = !model.listeners.status_crit[status.class.0].is_empty();
    let strike = Strike { source, cast: None, damage, crit_rate, crit_damage, rolls, seen: None, raises };
    land(model, fight, strike)
}
