//! What applying statuses does, whoever applies them. `afflict` first, then `land_first` and `land_reactions`: a hit does
//! its own damage and gains in between (landing.rs). And the status damage with a time of its own.

use crate::afflict::{apply, breach};
use crate::conditions::{Moment, met};
use crate::damage::{NO_CAST, land_status, zones};
use crate::events::{Happened, Origin, Phase};
use crate::fight::Fight;
use crate::ids::{ClassId, OperatorId};
use crate::kinds::{Element, Physical, Reaction, SkillKind};
use crate::model::{Application, Model, StatusHit};
use crate::statuses::Statuses;
use crate::triggers::act_on;
use crate::zones::{ATTACKERS_OWN, Zone, Zones};
use std::ops::Range;
use std::slice::from_ref;

/// What some applications did to the enemy, and what the damage of it reads from an earlier moment.
pub struct Afflicted {
    pub events: Range<usize>,
    before: Statuses,
    /// By reaction made: its damage's zones before the triggers that act on it.
    before_triggers: [Option<Zones>; 4],
    burns: bool,
    /// The Lift, Knock Down or Crush, with its damage's zones before the triggers that act on a Shatter it made.
    first: Option<(StatusHit, Zones)>,
}

/// Applies them and lets the triggers act that do so before any damage: those on an infliction before it becomes a
/// reaction.
pub fn afflict(
    model: &Model,
    fight: &mut Fight,
    applications: &[Application],
    by: Origin,
    moment: &mut Moment,
) -> Afflicted {
    let start = fight.events.end();
    let before = fight.statuses.clone();
    for application in applications {
        if met(fight, application.condition.as_ref(), *moment) {
            moment.consumed += apply(model, fight, &application.what, by, *moment);
        }
    }
    let events = fight.events.since(start);
    act_on(model, fight, events.clone(), Phase::Infliction, Some(by));
    let before_triggers = zones_of_reactions(model, fight, events.clone(), &before);

    act_on(model, fight, events.clone(), Phase::BeforeDamage, Some(by));
    let first = status_that_lands_first(model, fight, events.clone(), &before, by.operator);
    let burns = events.clone().any(|index| {
        let what = fight.events.at(index).what;
        let made = matches!(what, Happened::ReactionMade { reaction: Reaction::Combustion, .. });
        made || matches!(what, Happened::ReactionForced(Reaction::Combustion))
    });
    act_on(model, fight, events.clone(), Phase::Shatter, Some(by));
    Afflicted { events, before, before_triggers, burns, first }
}

/// What a trigger applies, one after the other: each does all it does before the next.
pub fn apply_each(model: &Model, fight: &mut Fight, applications: &[Application], by: Origin, moment: &mut Moment) {
    for application in applications {
        let start = fight.events.end();
        let afflicted = afflict(model, fight, from_ref(application), by, moment);
        land_first(model, fight, &afflicted, by);
        land_reactions(model, fight, &afflicted);
        act_on(model, fight, afflicted.events, Phase::AfterDamage, Some(by));
        fight.events.forget_from(start);
    }
}

fn zones_of_reactions(model: &Model, fight: &mut Fight, events: Range<usize>, before: &Statuses) -> [Option<Zones>; 4] {
    let mut all = [None; 4];
    for index in events {
        let event = fight.events.at(index);
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let class = model.operators[event.operator.0].status_hits.reaction.of(reaction).of(event.count).class;
            all[reaction as usize] = Some(zones_of_reaction(model, fight, class, reaction, before));
        }
    }
    all
}

/// What a reaction's own damage has as it was before the triggers that act on the reaction: Corrosion everything of the
/// attacker's, the others their damage bonus alone.
fn read_before_triggers(reaction: Reaction) -> &'static [Zone] {
    match reaction {
        Reaction::Corrosion => &ATTACKERS_OWN,
        Reaction::Combustion | Reaction::Electrification | Reaction::Solidification => &[Zone::DamageBonus],
    }
}

/// The Lift, Knock Down or Crush among these, as the triggers before a Shatter's left the attacker: its own damage still
/// sees the Solidification it shatters. A Breach takes the Arts Intensity those triggers gave.
fn status_that_lands_first(
    model: &Model,
    fight: &mut Fight,
    mut events: Range<usize>,
    before: &Statuses,
    by: OperatorId,
) -> Option<(StatusHit, Zones)> {
    let (status, level) = events.find_map(|index| {
        let event = fight.events.at(index);
        if let Happened::Physical(status) = event.what { Some((status, event.count)) } else { None }
    })?;
    if !status.lands_first() {
        breach(model, fight, level, by);
        return None;
    }
    let hit = *model.operators[by.0].status_hits.physical.of(status).of(level);
    let solidified = before.reaction(Reaction::Solidification, fight.now);
    let read = zones_if(model, fight, hit.class, |x| x.put_reaction(Reaction::Solidification, solidified));
    Some((hit, read))
}

/// The zones with the enemy's statuses changed for the moment.
fn zones_if(model: &Model, fight: &mut Fight, class: ClassId, change: impl FnOnce(&mut Statuses)) -> Zones {
    let there = fight.statuses.clone();
    change(&mut fight.statuses);
    let read = zones(model, fight, class, NO_CAST);
    fight.statuses = there;
    read
}

/// What comes before the damage of the hit behind it: Combustion takes its operator's ATK, and a Lift, Knock Down or
/// Crush lands, whose triggers act at once.
pub fn land_first(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: Origin) {
    if afflicted.burns {
        note_combustion_atk(model, fight);
    }
    let Some((status, before_shatter)) = &afflicted.first else { return };
    let mut read = zones(model, fight, status.class, NO_CAST);
    if afflicted.events.clone().any(|index| matches!(fight.events.at(index).what, Happened::Shatter)) {
        read.take_from(before_shatter, &ATTACKERS_OWN);
    }
    land_status(model, fight, *status, read, true);
    act_on(model, fight, afflicted.events.clone(), Phase::AfterStatus, Some(by));
}

/// The damage of the reactions, Breaches and Shatters.
pub fn land_reactions(model: &Model, fight: &mut Fight, afflicted: &Afflicted) {
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        let hits = &model.operators[event.operator.0].status_hits;
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let status = hits.reaction.of(reaction).of(event.count);
            let mut read = zones_of_reaction(model, fight, status.class, reaction, &afflicted.before);
            let before_triggers = afflicted.before_triggers[reaction as usize].expect("a reaction without its zones");
            read.take_from(&before_triggers, read_before_triggers(reaction));
            land_status(model, fight, *status, read, true);
        } else if let Happened::Physical(Physical::Breach) = event.what {
            let status = hits.physical.of(Physical::Breach).of(event.count);
            let read = zones_if(model, fight, status.class, |x| x.put_breach(None));
            land_status(model, fight, *status, read, true);
        } else if let Happened::Shatter = event.what {
            let status = hits.shatter.of(event.count);
            let read = zones(model, fight, status.class, NO_CAST);
            land_status(model, fight, *status, read, true);
        }
    }
}

/// A reaction's own damage comes before what the reaction does to the enemy: Corrosion's and Electrification's sees the
/// one that ran before, Solidification's none.
fn zones_of_reaction(model: &Model, fight: &mut Fight, class: ClassId, reaction: Reaction, before: &Statuses) -> Zones {
    let seen = match reaction {
        Reaction::Combustion => fight.statuses.reaction(reaction, fight.now),
        Reaction::Corrosion | Reaction::Electrification => before.reaction(reaction, fight.now),
        Reaction::Solidification => None,
    };
    zones_if(model, fight, class, |x| x.put_reaction(reaction, seen))
}

// Later

/// An Arts Burst, by its operator's own damage; `kind` is of the skill whose infliction made it.
pub fn land_burst(model: &Model, fight: &mut Fight, operator: OperatorId, element: Element, kind: SkillKind) {
    let by = Some(Origin { operator, kind, cast: None });
    let start = fight.events.end();
    fight.events.add(operator, 1, Happened::Burst(element));
    let burst = fight.events.since(start);
    act_on(model, fight, burst.clone(), Phase::BeforeDamage, by);
    let status = *model.operators[operator.0].status_hits.burst.of(element);
    let read = zones(model, fight, status.class, NO_CAST);
    land_status(model, fight, status, read, true);
    act_on(model, fight, burst, Phase::AfterDamage, by);
    fight.events.forget_from(start);
}

/// A tick of Combustion takes the ATK its operator had at the tick before.
pub fn land_combustion_tick(model: &Model, fight: &mut Fight) {
    let combustion = fight.statuses.burning().expect("a tick without Combustion");
    let mut status = *model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level);
    status.strength *= combustion.scale;
    let mut read = zones(model, fight, status.class, NO_CAST);
    read.set(Zone::Atk, combustion.atk);
    fight.statuses.pass_combustion_tick();
    land_status(model, fight, status, read, false);
    note_combustion_atk(model, fight);
}

fn note_combustion_atk(model: &Model, fight: &mut Fight) {
    let Some(combustion) = fight.statuses.reaction(Reaction::Combustion, fight.now) else { return };
    let class = model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level).class;
    let atk = zones(model, fight, class, NO_CAST).of(Zone::Atk);
    fight.statuses.set_combustion_atk(atk);
}
