//! A landing: what a hit does, phase by phase. The logs settle the order (docs/design/lean-core.md, "Settled rules").

use crate::conditions::{Moment, amount, met};
use crate::damage::{Asking, Strike, factor, land, land_fixed, zones};
use crate::events::{Happened, Origin, Phase};
use crate::fight::Fight;
use crate::giving::{gain_energy, gain_sp, gain_stacks, give_buff, heal};
use crate::holds::stop_for_break;
use crate::ids::{HitId, OperatorId};
use crate::model::{GivenBuff, Hit, HitDamage, Model};
use crate::schedule::{Coming, ComingHit, Due, Read};
use crate::statistics::{EnergyFrom, Source};
use crate::status_damage::{afflict, land_first, land_reactions};
use crate::triggers::{hear, hear_new};
use crate::zones::Zone;
use std::iter::successors;
use std::ops::Range;

/// The skill's SP comes even where no hit lands.
pub fn land_hit(model: &Model, fight: &mut Fight, coming: ComingHit) {
    let moment = Moment::with_count(coming.count);
    let start = fight.events.end();
    if let Some(gain) = coming.brings_sp_of.and_then(|skill| model.skills[skill.0].sp.as_ref()) {
        gain_sp(model, fight, gain, model.hits[coming.hit.0].operator, moment);
    }
    let sp_of_cast = fight.events.since(start);
    if let Some(hit) = that_lands(model, fight, coming.hit, moment) {
        land_one(model, fight, ComingHit { hit, ..coming }, sp_of_cast);
    }
    fight.events.forget_from(start);
}

/// The hit, or the one in its place: all are judged before any of them does something. Each is in the list before the
/// one it stands in for, so there is no circle of them.
fn that_lands(model: &Model, fight: &Fight, hit: HitId, moment: Moment) -> Option<HitId> {
    let mut in_place = successors(Some(hit), |id| model.hits[id.0].otherwise.inspect(|other| assert!(other.0 < id.0)));
    in_place.find(|id| met(fight, model.hits[id.0].condition.as_ref(), moment))
}

fn land_one(model: &Model, fight: &mut Fight, coming: ComingHit, sp_of_cast: Range<usize>) {
    let hit = &model.hits[coming.hit.0];
    let by = Origin { operator: hit.operator, kind: hit.kind, cast: coming.cast };
    let opener = if let Read::Opener(what) = coming.read { Some(what) } else { None };
    let consumed = if let Read::Consumed(stacks) = coming.read { stacks } else { 0 };
    let mut moment = Moment { opener, consumed, ..Moment::with_count(coming.count) };
    let extra = hit.extra.as_ref().filter(|extra| met(fight, Some(&extra.condition), moment));
    let extra = extra.map_or(1.0, |extra| extra.factor);

    let afflicted = afflict(model, fight, &hit.applies, by, &mut moment);
    // Before what it gains: a hit that uses up a stack still counts it.
    let strength = strength(fight, hit, moment) * extra;
    let gained = give_before_damage(model, fight, hit, by, moment);
    land_first(model, fight, &afflicted, by);
    let crit = deal_damage(model, fight, coming, strength, moment.consumed);

    let late = afflict(model, fight, &hit.applies_after, by, &mut moment);
    land_first(model, fight, &late, by);
    let buffs = give_buffs(model, fight, &hit.buffs_after, by.operator, moment);
    let sp_of_hit = gain_from_hit(model, fight, hit, moment);
    land_reactions(model, fight, &afflicted);
    let stagger = deal_stagger(model, fight, hit, moment);

    let landed = fight.events.end();
    if !matches!(hit.damage, HitDamage::OnlyStagger | HitDamage::Later { .. }) {
        fight.events.add(by.operator, 1, Happened::Hit { hit: coming.hit, crit });
    }
    let set_off = fight.events.end();
    hear(model, fight, landed..set_off, Phase::AfterDamage, Some(by));
    for events in [afflicted.events, late.events, stagger, buffs, sp_of_cast, sp_of_hit, gained] {
        hear(model, fight, events, Phase::AfterDamage, Some(by));
    }
    hear_new(model, fight, set_off, Some(by));
}

/// The stacks, buffs and SP a hit gives before its damage, and what they set off. The stacks' own events come with the
/// SP's, or are returned for the end of the landing.
fn give_before_damage(model: &Model, fight: &mut Fight, hit: &Hit, by: Origin, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    gain_stacks(model, fight, &hit.gains, by.operator, moment);
    let gained = fight.events.since(start);
    let start = gained.end;
    give_buffs(model, fight, &hit.buffs, by.operator, moment);
    hear_new(model, fight, start, Some(by));
    if hit.sp_before_damage
        && let Some(gain) = &hit.sp
    {
        gain_sp(model, fight, gain, by.operator, moment);
        let set_off = fight.events.end();
        hear(model, fight, start..set_off, Phase::AfterDamage, Some(by));
        hear(model, fight, gained, Phase::AfterDamage, Some(by));
        hear_new(model, fight, set_off, Some(by));
        return start..start;
    }
    gained
}

/// A hit's multiplier, 0 where it has none.
fn strength(fight: &Fight, hit: &Hit, moment: Moment) -> f64 {
    if let HitDamage::Strength(strength) = &hit.damage { amount(fight, strength, moment) } else { 0.0 }
}

fn give_buffs(model: &Model, fight: &mut Fight, buffs: &[GivenBuff], by: OperatorId, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    for given in buffs {
        if met(fight, given.condition.as_ref(), moment) {
            give_buff(model, fight, &given.giving, by, moment);
        }
    }
    fight.events.since(start)
}

/// The hit's own damage; whether it crit.
fn deal_damage(model: &Model, fight: &mut Fight, coming: ComingHit, strength: f64, consumed: i32) -> bool {
    let hit = &model.hits[coming.hit.0];
    let source = Source::Hit(coming.hit);
    match hit.damage {
        HitDamage::Fixed => {
            let Read::Damage(damage) = coming.read else { panic!("a hit of fixed damage without its damage") };
            land_fixed(fight, source, damage);
            return false;
        }
        HitDamage::Later { hit: damage, after } => {
            let what =
                Coming::Hit(ComingHit { hit: damage, read: Read::Consumed(consumed), brings_sp_of: None, ..coming });
            fight.schedule.add(model, Due { frame: fight.now + after, clock: hit.operator, cast: None, what });
            return false;
        }
        HitDamage::OnlyStagger => return false,
        HitDamage::Strength(_) => {}
    }
    let asking = Asking { cast: coming.cast, not_raised_by: coming.not_raised_by };
    let mut read = zones(model, fight, hit.class, asking);
    if let Read::Atk(atk) = coming.read {
        read.set_whole_atk(atk);
    }
    let staggered = hit.finisher || fight.stagger.staggered(fight.now);
    let strike = Strike {
        source,
        cast: coming.cast,
        damage: factor(model, hit.class, read, staggered) * strength,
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
        gain_energy(model, fight, hit.operator, gain, EnergyFrom::AKit);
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
