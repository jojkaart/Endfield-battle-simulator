//! A landing: what a hit does, phase by phase. The logs settle the order (docs/design/lean-core.md, "Settled rules").

use crate::conditions::{Moment, amount, met};
use crate::damage::{Asking, Strike, land, land_fixed, staggered_factor, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::giving::{gain_energy, gain_sp, give_buff, heal};
use crate::holds::stop_for_break;
use crate::model::{Hit, HitDamage, Model, Phase};
use crate::schedule::{ComingHit, Read};
use crate::statistics::{EnergyFrom, Source};
use crate::status_damage::{afflict, freeze_enemy, land_first, land_reactions};
use crate::triggers::{hear, hear_new};
use crate::zones::Zone;
use std::ops::Range;

pub fn land_hit(model: &Model, fight: &mut Fight, coming: ComingHit) {
    let hit = &model.hits[coming.hit.0];
    let by = Origin { operator: hit.operator, kind: hit.kind, cast: coming.cast };
    let mut moment = Moment::with_count(coming.count);

    let start = fight.events.end();
    if let Some(gain) = coming.brings_sp_of.and_then(|skill| model.skills[skill.0].sp.as_ref()) {
        gain_sp(model, fight, gain, by.operator, moment);
    }
    let sp_of_cast = fight.events.since(start);
    let extra = hit.extra.as_ref().filter(|extra| met(fight, Some(&extra.condition), moment));
    let extra = extra.map_or(1.0, |extra| extra.factor);

    let afflicted = afflict(model, fight, &hit.applies, by, &mut moment);
    give_before_damage(model, fight, hit, by, moment);
    land_first(model, fight, &afflicted, by);
    let crit = deal_damage(model, fight, coming, extra, moment);

    let sp_of_hit = gain_from_hit(model, fight, hit, moment);
    land_reactions(model, fight, &afflicted, by.operator);
    let stagger = deal_stagger(model, fight, hit, moment);

    let landed = fight.events.end();
    fight.events.add(by.operator, 1, Happened::Hit { hit: coming.hit, crit });
    let set_off = fight.events.end();
    hear(model, fight, landed..set_off, Phase::AfterDamage, Some(by));
    freeze_enemy(model, fight, &afflicted);
    for events in [afflicted.events, stagger, sp_of_cast, sp_of_hit] {
        hear(model, fight, events, Phase::AfterDamage, Some(by));
    }
    hear_new(model, fight, set_off, Some(by));
    fight.events.forget_from(start);
}

/// The buffs and SP a hit gives before its damage, and what they set off.
fn give_before_damage(model: &Model, fight: &mut Fight, hit: &Hit, by: Origin, moment: Moment) {
    let start = fight.events.end();
    for &buff in &hit.buffs {
        give_buff(model, fight, buff, by.operator, moment);
    }
    hear_new(model, fight, start, Some(by));
    if hit.sp_before_damage
        && let Some(gain) = &hit.sp
    {
        gain_sp(model, fight, gain, by.operator, moment);
        hear_new(model, fight, start, Some(by));
    }
}

/// The hit's own damage; whether it crit.
fn deal_damage(model: &Model, fight: &mut Fight, coming: ComingHit, extra: f64, moment: Moment) -> bool {
    let hit = &model.hits[coming.hit.0];
    let source = Source::Hit(coming.hit);
    let strength = match &hit.damage {
        HitDamage::Fixed => {
            let Read::Damage(damage) = coming.read else { panic!("a hit of fixed damage without its damage") };
            land_fixed(fight, source, damage);
            return false;
        }
        HitDamage::Strength(strength) => amount(fight, strength, moment),
    };
    let asking = Asking { cast: coming.cast, not_raised_by: coming.not_raised_by };
    let mut read = zones(model, fight, hit.class, asking);
    if let Read::Atk(atk) = coming.read {
        read.set(Zone::Atk, atk);
    }
    let staggered = if hit.finisher { model.enemy.staggered_damage } else { staggered_factor(model, fight) };
    let strike = Strike {
        source,
        cast: coming.cast,
        damage: read.factor() * strength * extra * staggered,
        crit_rate: read.of(Zone::CritRate),
        crit_damage: read.of(Zone::CritDamage),
        rolls: hit.rolls,
    };
    land(model, fight, strike)
}

/// The SP and ultimate energy a hit gives after its damage, and whom it heals.
fn gain_from_hit(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    if let Some(gain) = hit.sp.as_ref().filter(|_| !hit.sp_before_damage) {
        gain_sp(model, fight, gain, hit.operator, moment);
    }
    if let Some(energy) = &hit.energy {
        let gain = amount(fight, energy, moment);
        gain_energy(model, fight, hit.operator, gain, EnergyFrom::AHit);
    }
    if let Some(given) = &hit.heals {
        heal(fight, given, hit.operator, hit.operator);
    }
    fight.events.since(start)
}

fn deal_stagger(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    let Some(stagger) = &hit.stagger else { return start..start };
    if hit.staggers_only_controlled && fight.acts.controlled() != hit.operator {
        return start..start;
    }
    let stagger = amount(fight, stagger, moment);
    let blow = fight.stagger.take(&model.enemy, fight.now, stagger);
    for _ in 0..blow.nodes {
        fight.events.add(hit.operator, 1, Happened::StaggerNode);
    }
    if blow.broke {
        fight.events.add(hit.operator, 1, Happened::Staggered);
        stop_for_break(model, fight);
    }
    fight.events.since(start)
}
