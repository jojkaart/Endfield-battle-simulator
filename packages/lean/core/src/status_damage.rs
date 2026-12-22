//! What applying statuses does, whoever applies them. `afflict` first, then `land_first` and `land_reactions`: a hit does
//! its own damage and gains in between (landing.rs). And the status damage with a time of its own.

use crate::afflict::apply;
use crate::conditions::{Moment, met};
use crate::damage::{NO_CAST, land_status, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::ids::{ClassId, OperatorId};
use crate::kinds::{Element, Reaction, SkillKind};
use crate::model::{Application, Model, Phase};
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
    lifted: bool,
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
    let before_triggers = zones_of_reactions(model, fight, events.clone(), by.operator);

    act_on(model, fight, events.clone(), Phase::BeforeDamage, Some(by));
    let happened = |is: fn(&Happened) -> bool| events.clone().any(|index| is(&fight.events.at(index).what));
    let lifted = happened(|what| matches!(what, Happened::Lift { .. }));
    let burns = happened(|what| {
        let made = matches!(what, Happened::ReactionMade { reaction: Reaction::Combustion, .. });
        made || matches!(what, Happened::ReactionForced(Reaction::Combustion))
    });
    Afflicted { events, before, before_triggers, burns, lifted }
}

/// What a trigger applies, one after the other: each does all it does before the next.
pub fn apply_each(model: &Model, fight: &mut Fight, applications: &[Application], by: Origin, moment: &mut Moment) {
    for application in applications {
        let start = fight.events.end();
        let afflicted = afflict(model, fight, from_ref(application), by, moment);
        land_first(model, fight, &afflicted, by);
        land_reactions(model, fight, &afflicted, by.operator);
        act_on(model, fight, afflicted.events, Phase::AfterDamage, Some(by));
        fight.events.forget_from(start);
    }
}

fn zones_of_reactions(model: &Model, fight: &Fight, events: Range<usize>, by: OperatorId) -> [Option<Zones>; 4] {
    let status_hits = &model.operators[by.0].status_hits;
    let mut all = [None; 4];
    for event in events.map(|index| fight.events.at(index)) {
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let class = status_hits.reaction.of(reaction).of(event.count).class;
            all[reaction as usize] = Some(zones(model, fight, class, NO_CAST));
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

/// A reaction's own damage comes before what the reaction does to the enemy: Corrosion's and Electrification's sees the
/// one that ran before, Solidification's none.
fn zones_of_own_damage(
    model: &Model,
    fight: &mut Fight,
    class: ClassId,
    reaction: Reaction,
    before: &Statuses,
) -> Zones {
    let seen = match reaction {
        Reaction::Combustion => fight.statuses.reaction(reaction, fight.now),
        Reaction::Corrosion | Reaction::Electrification => before.reaction(reaction, fight.now),
        Reaction::Solidification => None,
    };
    let made = fight.statuses.put_reaction(reaction, seen);
    let read = zones(model, fight, class, NO_CAST);
    fight.statuses.put_reaction(reaction, made);
    read
}

/// What comes before the damage of the hit behind it: Combustion takes its operator's ATK, and a Lift lands, whose
/// triggers act at once.
pub fn land_first(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: Origin) {
    if afflicted.burns {
        note_combustion_atk(model, fight);
    }
    if !afflicted.lifted {
        return;
    }
    let lift = model.operators[by.operator.0].status_hits.lift;
    let read = zones(model, fight, lift.class, NO_CAST);
    land_status(model, fight, lift, read, true);
    act_on(model, fight, afflicted.events.clone(), Phase::OnLift, Some(by));
}

/// The damage of the reactions and Shatters.
pub fn land_reactions(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: OperatorId) {
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        if let Happened::ReactionMade { reaction, .. } = event.what {
            let status = *model.operators[by.0].status_hits.reaction.of(reaction).of(event.count);
            let before_triggers = afflicted.before_triggers[reaction as usize].expect("a reaction without its zones");
            let mut read = zones_of_own_damage(model, fight, status.class, reaction, &afflicted.before);
            read.take_from(&before_triggers, read_before_triggers(reaction));
            land_status(model, fight, status, read, true);
        } else if matches!(event.what, Happened::Shatter) {
            let status = *model.operators[event.operator.0].status_hits.shatter.of(event.count);
            let read = zones(model, fight, status.class, NO_CAST);
            land_status(model, fight, status, read, true);
        }
    }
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
