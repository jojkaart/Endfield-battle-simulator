//! What a hit's damage is: its strength × each of its zones, which start at the panel's values and grow by the buffs.

use crate::buffs::ActiveBuff;
use crate::fight::Fight;
use crate::ids::{BuffId, CastId, ClassId, OperatorId};
use crate::model::{Effect, Model, StatusHit, ZONES, Zone};
use crate::statistics::{Landing, Source};
use crate::time::Frame;

#[derive(Clone, Copy)]
pub struct Zones([f64; ZONES]);

impl Zones {
    pub fn of(&self, zone: Zone) -> f64 {
        self.0[zone as usize]
    }

    pub fn set(&mut self, zone: Zone, amount: f64) {
        self.0[zone as usize] = amount;
    }

    /// What a hit's strength is multiplied by, its crit and Arts Intensity aside.
    pub fn factor(&self) -> f64 {
        let factors = [Zone::Atk, Zone::DamageBonus, Zone::Amp, Zone::Susceptibility, Zone::DamageTaken];
        let raised = factors.iter().map(|&zone| self.of(zone)).product::<f64>();
        raised * self.of(Zone::Resistance) * self.of(Zone::Multiplicative)
    }

    fn add(&mut self, effects: &[Effect], value: f64) {
        for effect in effects {
            let amount = effect.amount * value;
            let zone = &mut self.0[effect.zone as usize];
            if effect.zone == Zone::Multiplicative {
                *zone *= 1.0 + amount;
            } else {
                *zone += amount;
            }
        }
    }
}

/// Who asks for the zones: which of the active buffs count.
#[derive(Clone, Copy)]
pub struct Asking {
    /// A cast's hits have the buffs it used up.
    pub cast: Option<CastId>,
    /// A tick at a buff's very start isn't raised by that buff, given at this frame.
    pub not_raised_by: Option<(BuffId, Frame)>,
}

pub const NO_CAST: Asking = Asking { cast: None, not_raised_by: None };

/// A damage class's zones with the buffs that are on now.
pub fn zones(model: &Model, fight: &Fight, class: ClassId, asking: Asking) -> Zones {
    let class = &model.classes[class.0];
    let mut zones = Zones(class.start);
    for (index, active) in fight.buffs.all().iter().enumerate() {
        let effects = &class.effects[active.buff.0];
        if effects.is_empty() || !counts(model, fight, active, asking) {
            continue;
        }
        if !outranked(model, fight, index, class.operator) {
            zones.add(effects, active.value);
        }
    }
    zones
}

fn counts(model: &Model, fight: &Fight, active: &ActiveBuff, asking: Asking) -> bool {
    let buff = &model.buffs[active.buff.0];
    // What a cast uses up raises that cast's hits alone.
    let for_this_cast = active.kept_by == asking.cast && (active.kept_by.is_some() || buff.used_up_by.is_empty());
    let for_any = active.kept_by.is_none() && buff.used_up_by.is_empty();
    active.ends > fight.now && (for_this_cast || for_any) && asking.not_raised_by != Some((active.buff, active.given))
}

/// Whether another buff of its group counts instead: the highest priority does, of equals the last given.
fn outranked(model: &Model, fight: &Fight, index: usize, operator: OperatorId) -> bool {
    let all = fight.buffs.all();
    let Some(ranked) = &model.buffs[all[index].buff.0].ranked else { return false };
    all.iter().enumerate().any(|(other_index, other)| {
        let other_buff = &model.buffs[other.buff.0];
        let same_group = other_buff.ranked.as_ref().filter(|x| x.group == ranked.group);
        same_group.is_some_and(|x| {
            let counts = other.is_on(fight.now) && other_buff.reaches[operator.0];
            counts && (x.priority, other_index) > (ranked.priority, index)
        })
    })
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
}

/// Deals it; whether it crit.
pub fn land(model: &Model, fight: &mut Fight, strike: Strike) -> bool {
    let rate = strike.crit_rate.clamp(0.0, 1.0);
    let crit = strike.rolls && fight.random.draw() < rate;
    let share = if strike.rolls { f64::from(u8::from(crit)) } else { rate };
    let damage = strike.damage * (1.0 + share * strike.crit_damage);
    fight.buffs.record(model, damage, fight.now);
    fight.statistics.landed(Landing {
        frame: fight.now,
        source: strike.source,
        cast: strike.cast,
        damage,
        crit,
        crit_chance: if strike.rolls || strike.crit_damage == 0.0 { 0.0 } else { rate },
        without_crit: strike.damage,
    });
    crit
}

/// Damage read from an event, which nothing raises: no crit, and no buff records it again.
pub fn land_fixed(fight: &mut Fight, source: Source, damage: f64) {
    let frame = fight.now;
    let landing = Landing { frame, source, cast: None, damage, crit: false, crit_chance: 0.0, without_crit: damage };
    fight.statistics.landed(landing);
}

/// More damage while the enemy is Staggered.
pub fn staggered_factor(model: &Model, fight: &Fight) -> f64 {
    if fight.stagger.staggered(fight.now) { model.enemy.staggered_damage } else { 1.0 }
}

/// A status's own damage: raised by Arts Intensity, never by what a cast used up.
pub fn land_status(model: &Model, fight: &mut Fight, status: StatusHit, zones: Zones, can_crit: bool) {
    let intensity = zones.of(Zone::ArtsIntensity);
    let damage = zones.factor() * status.strength * intensity * staggered_factor(model, fight);
    let crit_damage = if can_crit { zones.of(Zone::CritDamage) } else { 0.0 };
    let crit_rate = zones.of(Zone::CritRate);
    let source = Source::Status(status.class);
    land(model, fight, Strike { source, cast: None, damage, crit_rate, crit_damage, rolls: false });
}
