//! What applying statuses does, whoever applies them. `afflict` first, then `land_first` and `land_reactions`: a hit does
//! its own damage and gains in between (landing.rs). And the status damage with a time of its own.

use crate::afflict::{apply, breach};
use crate::conditions::{Moment, amount, met};
use crate::damage::{NO_CAST, atk_of_now, land_status, put_atk, zones};
use crate::events::{Happened, Origin, Phase};
use crate::fight::Fight;
use crate::giving::stagger_enemy;
use crate::ids::{ClassId, OperatorId};
use crate::kinds::{Element, Physical, Reaction, SkillKind};
use crate::model::{Application, Model, StatusHit};
use crate::statuses::{RunningStatus, Statuses};
use crate::triggers::act_on;
use crate::zones::{Zone, Zones};
use std::ops::Range;
use std::slice::from_ref;

/// What some applications did to the enemy, and what the damage of it reads from an earlier moment.
pub struct Afflicted {
    pub events: Range<usize>,
    before: Statuses,
    /// The zones of a reaction's own damage before the triggers that act on it; a hit makes one at most.
    before_triggers: Option<Zones>,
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
    if applications.is_empty() {
        return Afflicted { events: start..start, before: Statuses::default(), before_triggers: None };
    }
    let before = fight.statuses.clone();
    for application in applications {
        if met(model, fight, application.condition.as_ref(), *moment) {
            moment.consumed += apply(model, fight, &application.what, by, *moment);
        }
    }
    let events = fight.events.since(start);
    fight.statistics.noted_statuses(fight.events.those(events.clone()));
    act_on(model, fight, events.clone(), Phase::Infliction, Some(by));
    let mut before_triggers = None;
    for index in events.clone() {
        let event = fight.events.at(index);
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let class = model.operators[event.operator.0].status_hits.reaction.of(reaction).of(event.count).class;
            before_triggers = Some(zones_of_reaction(model, fight, class, reaction, &before));
        }
    }

    act_on(model, fight, events.clone(), Phase::BeforeDamage, Some(by));
    // A Breach takes the Arts Intensity those triggers gave.
    for index in events.clone() {
        let event = fight.events.at(index);
        if let Happened::Physical(Physical::Breach) = event.what {
            breach(model, fight, event.count, by.operator);
        }
    }
    Afflicted { events, before, before_triggers }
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

/// The zones with another reaction on the enemy for the moment, or none.
fn zones_if(
    model: &Model,
    fight: &mut Fight,
    class: ClassId,
    reaction: Reaction,
    seen: Option<RunningStatus>,
) -> Zones {
    let there = fight.statuses.put_reaction(reaction, seen);
    let read = zones(model, fight, class, NO_CAST);
    fight.statuses.put_reaction(reaction, there);
    read
}

/// What comes before the damage of the hit behind it: Combustion takes its operator's ATK, and a Lift, Knock Down or
/// Crush lands, whose triggers act at once. It still sees the Solidification it shatters; the triggers on the Shatter
/// come after it. A Lift's or Knock Down's own Stagger comes right after its damage: if it breaks the bar, the hit
/// behind it meets a Staggered enemy.
pub fn land_first(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: Origin) {
    for index in afflicted.events.clone() {
        if let Happened::ReactionMade { reaction: Reaction::Combustion, .. }
        | Happened::ReactionForced(Reaction::Combustion) = fight.events.at(index).what
        {
            note_combustion_atk(model, fight);
        }
    }
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        if let Happened::Physical(status) = event.what
            && status.lands_first()
        {
            let hit = *model.operators[by.operator.0].status_hits.physical.of(status).of(event.count);
            let solidified = afflicted.before.reaction(Reaction::Solidification, fight.now);
            let read = zones_if(model, fight, hit.class, Reaction::Solidification, solidified);
            land_heard(model, fight, index, hit, read);
            stagger_by_status(model, fight, status, hit.class, by);
            act_on(model, fight, afflicted.events.clone(), Phase::AfterStatus, Some(by));
        }
    }
    act_on(model, fight, afflicted.events.clone(), Phase::Shatter, Some(by));
}

/// Half as much of the Arts Intensity raises it as raises their damage.
fn stagger_by_status(model: &Model, fight: &mut Fight, status: Physical, class: ClassId, by: Origin) {
    let stagger =
        amount(model, fight, model.operators[by.operator.0].status_hits.stagger.of(status), Moment::with_count(0));
    if stagger > 0.0 {
        let intensity = zones(model, fight, class, NO_CAST).of(Zone::ArtsIntensity) - 1.0;
        let events = stagger_enemy(model, fight, by.operator, stagger * (1.0 + intensity / 2.0));
        act_on(model, fight, events, Phase::AfterDamage, Some(by));
    }
}

/// The damage of the reactions, Breaches and Shatters.
pub fn land_reactions(model: &Model, fight: &mut Fight, afflicted: &Afflicted) {
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        let hits = &model.operators[event.operator.0].status_hits;
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let status = hits.reaction.of(reaction).of(event.count);
            let before_triggers = afflicted.before_triggers.as_ref().expect("a reaction without its zones");
            // Corrosion's damage is all as before them, the others' has the damage bonus of then.
            let read = if reaction == Reaction::Corrosion {
                before_triggers.clone()
            } else {
                let mut now = zones_of_reaction(model, fight, status.class, reaction, &afflicted.before);
                now.take(Zone::DamageBonus, before_triggers);
                now
            };
            land_heard(model, fight, index, *status, read);
        } else if let Happened::Physical(Physical::Breach) = event.what {
            let status = hits.physical.of(Physical::Breach).of(event.count);
            let there = fight.statuses.put_breach(None);
            let read = zones(model, fight, status.class, NO_CAST);
            fight.statuses.put_breach(there);
            land_heard(model, fight, index, *status, read);
        } else if let Happened::Shatter = event.what {
            let status = hits.shatter.of(event.count);
            let read = zones(model, fight, status.class, NO_CAST);
            land_heard(model, fight, index, *status, read);
        }
    }
}

/// The own damage of the status an event is about, whose triggers hear of its crit with it.
fn land_heard(model: &Model, fight: &mut Fight, event: usize, status: StatusHit, zones: Zones) {
    if land_status(model, fight, status, zones, true) {
        fight.events.crit(event, status.class);
    }
}

/// A reaction's own damage comes before what the reaction does to the enemy: Corrosion's and Electrification's sees the
/// one that ran before, Solidification's none.
fn zones_of_reaction(model: &Model, fight: &mut Fight, class: ClassId, reaction: Reaction, before: &Statuses) -> Zones {
    let seen = match reaction {
        Reaction::Combustion => return zones(model, fight, class, NO_CAST),
        Reaction::Corrosion | Reaction::Electrification => before.reaction(reaction, fight.now),
        Reaction::Solidification => None,
    };
    zones_if(model, fight, class, reaction, seen)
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
    land_heard(model, fight, start, status, read);
    act_on(model, fight, burst, Phase::AfterDamage, by);
    fight.events.forget_from(start);
}

/// A tick of Combustion takes the ATK its operator had at the tick before.
pub fn land_combustion_tick(model: &Model, fight: &mut Fight) {
    let combustion = fight.statuses.burning().expect("a tick without Combustion");
    let mut status = *model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level);
    status.strength *= combustion.scale;
    let mut read = zones(model, fight, status.class, NO_CAST);
    put_atk(fight, &mut read, combustion.atk);
    fight.statuses.pass_combustion_tick();
    land_status(model, fight, status, read, false);
    note_combustion_atk(model, fight);
}

fn note_combustion_atk(model: &Model, fight: &mut Fight) {
    let Some(combustion) = fight.statuses.reaction(Reaction::Combustion, fight.now) else { return };
    let class = model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level).class;
    let atk = atk_of_now(model, fight, class);
    fight.statuses.set_combustion_atk(atk);
}
