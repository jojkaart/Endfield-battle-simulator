//! A landing: what a hit does, phase by phase. The logs settle the order (docs/design/lean-core.md, "Settled rules").

use crate::afflict;
use crate::conditions::{Moment, amount, met};
use crate::damage::{Asking, NO_CAST, Strike, Zones, land, land_fixed, land_status, staggered_factor, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::giving::give_buff;
use crate::holds::stop_for_break;
use crate::ids::{CastId, OperatorId};
use crate::model::{Element, GivenBuff, Hit, HitDamage, Model, Phase, Reaction, SkillKind, SpGain, Zone};
use crate::schedule::ComingHit;
use crate::statistics::{EnergyFrom, Source};
use crate::triggers::{Hearing, act_on, hear, hear_new};
use std::ops::Range;

/// The events of what a hit applied to the enemy, and what the damage of it reads from an earlier moment.
struct Afflicted {
    events: Range<usize>,
    reaction: Option<Reaction>,
    /// A reaction's damage bonus, from before the triggers that act before damage.
    reaction_bonus: f64,
    lifted: bool,
    /// A Lift that ends a Solidification deals its damage before the Shatter changes anything.
    before_shatter: Option<Zones>,
}

pub fn land_hit(model: &Model, fight: &mut Fight, coming: ComingHit, cast: Option<CastId>) {
    let hit = &model.hits[coming.hit.0];
    let by = Origin { operator: hit.operator, kind: hit.kind };
    let mut moment = Moment::with_count(coming.count);

    let start = fight.events.end();
    if let Some(gain) = coming.brings_sp_of.and_then(|skill| model.skills[skill.0].sp.as_ref()) {
        gain_sp(model, fight, gain, moment, by.operator);
    }
    let sp_of_cast = fight.events.since(start);
    let extra = hit.extra.as_ref().filter(|extra| met(fight, Some(&extra.condition), moment));
    let extra = extra.map_or(1.0, |extra| extra.factor);

    let afflicted = afflict_enemy(model, fight, hit, by, &mut moment);
    act_before_damage(model, fight, hit, by, moment);
    if afflicted.reaction == Some(Reaction::Combustion) {
        note_combustion_atk(model, fight);
    }
    if afflicted.lifted {
        land_lift(model, fight, &afflicted, by);
    }
    let crit = deal_damage(model, fight, (coming, cast), extra, moment);

    let buffs = give_buffs(model, fight, &hit.buffs_after_damage, by.operator, moment);
    let sp_of_hit = gain_from_hit(model, fight, hit, moment);
    land_reactions(model, fight, &afflicted, by.operator);
    let stagger = deal_stagger(model, fight, hit, moment);

    let landed = fight.events.end();
    fight.events.add(by.operator, 1, Happened::Hit { hit: coming.hit, crit });
    let set_off = fight.events.end();
    let after = Hearing { phase: Some(Phase::AfterDamage), of: every_event, by: Some(by) };
    hear(model, fight, landed..set_off, after);
    hear(model, fight, afflicted.events, Hearing { of: but_lifts, ..after });
    for events in [stagger, buffs, sp_of_cast, sp_of_hit] {
        hear(model, fight, events, after);
    }
    hear_new(model, fight, set_off, Some(by));
    fight.events.forget_from(start);
}

fn every_event(_: &Happened) -> bool {
    true
}

fn lifts(what: &Happened) -> bool {
    matches!(what, Happened::Lift { .. })
}

fn but_lifts(what: &Happened) -> bool {
    !lifts(what)
}

fn shatters(what: &Happened) -> bool {
    matches!(what, Happened::Shatter)
}

fn but_shatters(what: &Happened) -> bool {
    !shatters(what)
}

/// What the hit applies to the enemy, and the triggers that act on it before any damage.
fn afflict_enemy(model: &Model, fight: &mut Fight, hit: &Hit, by: Origin, moment: &mut Moment) -> Afflicted {
    let start = fight.events.end();
    for application in &hit.applies {
        if met(fight, application.condition.as_ref(), *moment) {
            moment.consumed += afflict::apply(model, fight, &application.what, by);
        }
    }
    let events = fight.events.since(start);
    let any = |of: fn(&Happened) -> bool| events.clone().any(|index| of(&fight.events.at(index).what));
    let (lifted, shattered) = (any(lifts), any(shatters));
    let reaction = events.clone().rev().find_map(|index| fight.events.at(index).what.reaction());

    let hearing = Hearing { phase: Some(Phase::Infliction), of: every_event, by: Some(by) };
    act_on(model, fight, events.clone(), hearing);
    let class_of = |reaction: Reaction| model.operators[by.operator.0].status_hits.reaction[reaction as usize][0].class;
    let bonus = |reaction| zones(model, fight, class_of(reaction), NO_CAST).of(Zone::DamageBonus);
    let reaction_bonus = reaction.map_or(0.0, bonus);

    let hearing = Hearing { phase: Some(Phase::BeforeDamage), ..hearing };
    act_on(model, fight, events.clone(), Hearing { of: but_shatters, ..hearing });
    let lift = model.operators[by.operator.0].status_hits.lift.class;
    let before_shatter = (lifted && shattered).then(|| zones(model, fight, lift, NO_CAST));
    act_on(model, fight, events.clone(), Hearing { of: shatters, ..hearing });
    Afflicted { events, reaction, reaction_bonus, lifted, before_shatter }
}

/// The buffs and SP a hit gives before its own damage, and what they set off.
fn act_before_damage(model: &Model, fight: &mut Fight, hit: &Hit, by: Origin, moment: Moment) {
    let start = fight.events.end();
    give_buffs(model, fight, &hit.buffs_before_damage, by.operator, moment);
    hear_new(model, fight, start, Some(by));
    if hit.sp_before_damage
        && let Some(gain) = &hit.sp
    {
        gain_sp(model, fight, gain, moment, by.operator);
        hear_new(model, fight, start, Some(by));
    }
}

/// A Lift lands before the hit that causes it, and its triggers act at once.
fn land_lift(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: Origin) {
    let lift = model.operators[by.operator.0].status_hits.lift;
    let mut read = zones(model, fight, lift.class, NO_CAST);
    if let Some(before) = &afflicted.before_shatter {
        for zone in ATTACKERS_OWN {
            read.set(zone, before.of(zone));
        }
    }
    land_status(model, fight, lift, read, true);
    let hearing = Hearing { phase: Some(Phase::AfterDamage), of: lifts, by: Some(by) };
    act_on(model, fight, afflicted.events.clone(), hearing);
}

/// The zones the attacker's side makes; the others are the enemy's.
const ATTACKERS_OWN: [Zone; 6] =
    [Zone::Atk, Zone::DamageBonus, Zone::Amp, Zone::CritRate, Zone::CritDamage, Zone::ArtsIntensity];

/// The hit's own damage; whether it crit.
fn deal_damage(
    model: &Model,
    fight: &mut Fight,
    (coming, cast): (ComingHit, Option<CastId>),
    extra: f64,
    moment: Moment,
) -> bool {
    let hit = &model.hits[coming.hit.0];
    let source = Source::Hit(coming.hit);
    let strength = match &hit.damage {
        HitDamage::Fixed => {
            land_fixed(fight, source, coming.read);
            return false;
        }
        HitDamage::Strength(strength) => amount(strength, moment),
    };
    let mut read = zones(model, fight, hit.class, Asking { cast, not_raised_by: coming.not_raised_by });
    if hit.atk_of_last_tick {
        read.set(Zone::Atk, coming.read);
    }
    let staggered = if hit.finisher { model.enemy.staggered_damage } else { staggered_factor(model, fight) };
    let strike = Strike {
        source,
        cast,
        damage: read.factor() * strength * extra * staggered,
        crit_rate: read.of(Zone::CritRate),
        crit_damage: read.of(Zone::CritDamage),
        rolls: hit.rolls,
    };
    land(model, fight, strike)
}

fn give_buffs(model: &Model, fight: &mut Fight, buffs: &[GivenBuff], by: OperatorId, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    for given in buffs {
        if met(fight, given.condition.as_ref(), moment) {
            give_buff(model, fight, given.buff, by, moment);
        }
    }
    fight.events.since(start)
}

/// The SP and ultimate energy a hit gives after its damage.
fn gain_from_hit(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    if let Some(gain) = hit.sp.as_ref().filter(|_| !hit.sp_before_damage) {
        gain_sp(model, fight, gain, moment, hit.operator);
    }
    if let Some(energy) = &hit.energy {
        let gain = amount(energy, moment);
        fight.energy.gain(model, hit.operator, gain);
        fight.statistics.gave_energy(hit.operator, gain, EnergyFrom::AHit);
    }
    fight.events.since(start)
}

pub fn gain_sp(model: &Model, fight: &mut Fight, gain: &SpGain, moment: Moment, by: OperatorId) {
    let sp = amount(&gain.amount, moment);
    if sp <= 0.0 {
        return;
    }
    fight.sp.gain(&model.sp, fight.now, sp, gain.natural);
    fight.statistics.gave_sp(gain.source, sp);
    fight.events.add(by, 1, Happened::Sp(gain.source));
}

/// The damage of the reactions and Shatters the hit made.
fn land_reactions(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: OperatorId) {
    let status_hits = &model.operators[by.0].status_hits;
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        let level = event.count as usize - 1;
        if let Some(reaction) = event.what.reaction() {
            let status = status_hits.reaction[reaction as usize][level];
            let mut read = zones(model, fight, status.class, NO_CAST);
            read.set(Zone::DamageBonus, afflicted.reaction_bonus);
            land_status(model, fight, status, read, true);
        } else if shatters(&event.what) {
            let status = model.operators[event.operator.0].status_hits.shatter[level];
            let read = zones(model, fight, status.class, NO_CAST);
            land_status(model, fight, status, read, true);
        }
    }
}

fn deal_stagger(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    let Some(stagger) = &hit.stagger else { return start..start };
    let blow = fight.stagger.take(&model.enemy, fight.now, amount(stagger, moment));
    for _ in 0..blow.nodes {
        fight.events.add(hit.operator, 1, Happened::StaggerNode);
    }
    if blow.broke {
        fight.events.add(hit.operator, 1, Happened::Staggered);
        stop_for_break(model, fight);
    }
    fight.events.since(start)
}

/// An Arts Burst, by its operator's own damage; `kind` is of the skill whose infliction made it.
pub fn land_burst(model: &Model, fight: &mut Fight, operator: OperatorId, element: Element, kind: SkillKind) {
    let start = fight.events.end();
    fight.events.add(operator, 1, Happened::Burst(element));
    let burst = fight.events.since(start);
    let hearing = Hearing { phase: Some(Phase::BeforeDamage), of: every_event, by: Some(Origin { operator, kind }) };
    act_on(model, fight, burst.clone(), hearing);
    let status = model.operators[operator.0].status_hits.burst[element as usize];
    let read = zones(model, fight, status.class, NO_CAST);
    land_status(model, fight, status, read, true);
    act_on(model, fight, burst, Hearing { phase: Some(Phase::AfterDamage), ..hearing });
    fight.events.forget_from(start);
}

/// A tick of Combustion takes the ATK its operator had at the tick before.
pub fn land_combustion_tick(model: &Model, fight: &mut Fight) {
    let (_, combustion, burning) = fight.statuses.next_combustion_tick().expect("a tick without Combustion");
    let status_hits = &model.operators[combustion.by.0].status_hits;
    let status = status_hits.combustion_tick[combustion.level as usize - 1];
    let mut read = zones(model, fight, status.class, NO_CAST);
    read.set(Zone::Atk, burning.atk);
    fight.statuses.pass_combustion_tick(model.enemy.combustion_every);
    land_status(model, fight, status, read, false);
    note_combustion_atk(model, fight);
}

fn note_combustion_atk(model: &Model, fight: &mut Fight) {
    let Some(combustion) = fight.statuses.reaction(Reaction::Combustion, fight.now) else { return };
    let class = model.operators[combustion.by.0].status_hits.combustion_tick[0].class;
    let atk = zones(model, fight, class, NO_CAST).of(Zone::Atk);
    fight.statuses.set_combustion_atk(atk);
}
