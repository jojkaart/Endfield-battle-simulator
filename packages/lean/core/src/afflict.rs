//! What a hit applies to the enemy: inflictions and the reactions they make, Vulnerable, Lift, controls.

use crate::conditions::{Moment, amount};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::ids::OperatorId;
use crate::kinds::{Element, Reaction};
use crate::model::{Applied, ForcedReaction, Model};
use crate::schedule::{Coming, Due};
use crate::statuses::{Burning, Infliction, MOST_STACKS, RunningReaction, Vulnerable};

/// Applies one thing; the infliction stacks it used up.
pub fn apply(model: &Model, fight: &mut Fight, applied: &Applied, by: Origin, moment: Moment) -> i32 {
    match applied {
        Applied::Consume(elements) => return consume(fight, elements, by.operator),
        Applied::ConsumeReactions(reactions) => consume_reactions(fight, reactions, by.operator),
        Applied::Control { control, freezes } => {
            fight.events.add(by.operator, 1, Happened::Control { control: *control, freezes: *freezes });
        }
        Applied::Infliction { element, stacks } => inflict(model, fight, *element, *stacks, by),
        Applied::Lift { forced } => lift(model, fight, *forced, by.operator),
        Applied::Reaction(forced) => force_reaction(model, fight, forced, by.operator, moment),
        Applied::Vulnerable(stacks) => {
            let first = make_vulnerable(model, fight, *stacks, by.operator);
            shatter(fight, first);
        }
    }
    0
}

/// The same element stacks and bursts; another one's infliction is used up for the reaction of the new element.
fn inflict(model: &Model, fight: &mut Fight, element: Element, stacks: i32, by: Origin) {
    let there = fight.statuses.infliction(fight.now);
    if let Some(there) = there.filter(|there| there.element != element) {
        return react(model, fight, element, there, by.operator);
    }
    let stacks = MOST_STACKS.min(there.map_or(0, |there| there.stacks) + stacks);
    let ends = fight.now + model.enemy.infliction_frames;
    fight.statuses.set_infliction(Infliction { element, stacks, ends });
    fight.events.add(by.operator, stacks, Happened::Inflicted(element));
    if there.is_some() {
        fight.events.add(by.operator, 1, Happened::BurstApplied(element));
        let delay = *model.enemy.burst_delay.of(element);
        let frame = fight.stops.delay_over(model, by.operator, fight.now, delay);
        let what = Coming::Burst { element, kind: by.kind };
        fight.schedule.add(model, Due { frame, clock: by.operator, cast: None, what });
    }
}

fn react(model: &Model, fight: &mut Fight, element: Element, met: Infliction, by: OperatorId) {
    let reaction = match element {
        Element::Fire => Reaction::Combustion,
        Element::Pulse => Reaction::Electrification,
        Element::Cryst => Reaction::Solidification,
        Element::Natural => Reaction::Corrosion,
    };
    let level = met.stacks;
    let ends = fight.now + model.enemy.reaction_frames.of(reaction).of(level);
    fight.statuses.take_infliction();
    start_reaction(model, fight, reaction, RunningReaction { level, ends, by, strength: 1.0 });
    fight.events.add(by, level, Happened::Reaction { reaction, met: Some(met.element) });
}

/// A reaction made while a stop runs waits for the rest of it, as a new buff does; an infliction's and Vulnerable's time
/// runs from the hit (docs/design/lean-core.md, "Settled rules").
fn start_reaction(model: &Model, fight: &mut Fight, reaction: Reaction, new: RunningReaction) {
    let held = fight.stops.hold_on_new_timer(model, fight.now, None);
    fight.statuses.set_reaction(reaction, RunningReaction { ends: new.ends + held, ..new });
    if reaction == Reaction::Combustion {
        let next_tick = fight.now + model.enemy.combustion_every + held;
        fight.statuses.burn(Burning { next_tick, atk: 0.0 });
    }
}

fn force_reaction(model: &Model, fight: &mut Fight, forced: &ForcedReaction, by: OperatorId, moment: Moment) {
    let level = amount(fight, &forced.level, moment) as i32;
    if level == 0 {
        return;
    }
    let ends = fight.now + forced.frames.of(level);
    let reaction = forced.reaction;
    start_reaction(model, fight, reaction, RunningReaction { level, ends, by, strength: forced.strength });
    fight.events.add(by, level, Happened::Reaction { reaction, met: None });
}

/// Each of these that runs ends, and is an event of its own.
fn consume_reactions(fight: &mut Fight, reactions: &[Reaction], by: OperatorId) {
    for &reaction in reactions {
        if let Some(there) = fight.statuses.reaction(reaction, fight.now) {
            fight.statuses.end_reaction(reaction);
            fight.events.add(by, there.level, Happened::ReactionConsumed(reaction));
        }
    }
}

fn consume(fight: &mut Fight, elements: &[Element], by: OperatorId) -> i32 {
    let there = fight.statuses.infliction(fight.now).filter(|there| elements.contains(&there.element));
    let Some(there) = there else { return 0 };
    fight.statuses.take_infliction();
    fight.events.add(by, there.stacks, Happened::InflictionConsumed(there.element));
    there.stacks
}

/// Adds stacks of Vulnerable; who made the first of them.
fn make_vulnerable(model: &Model, fight: &mut Fight, stacks: i32, by: OperatorId) -> OperatorId {
    let there = fight.statuses.vulnerable(fight.now);
    let before = there.map_or(0, |there| there.stacks);
    let stacks = MOST_STACKS.min(before + stacks);
    let ends = fight.now + model.enemy.vulnerable_frames;
    let first = there.map_or(by, |there| there.by);
    let ends = there.map_or(ends, |there| there.ends.max(ends));
    fight.statuses.set_vulnerable(Vulnerable { stacks, ends, by: first });
    fight.events.add(by, stacks, Happened::Vulnerable { before });
    first
}

/// Lifts a Vulnerable enemy, or any when forced; else it only makes them Vulnerable.
fn lift(model: &Model, fight: &mut Fight, forced: bool, by: OperatorId) {
    let was_vulnerable = fight.statuses.vulnerable(fight.now).is_some();
    let first = make_vulnerable(model, fight, 1, by);
    if was_vulnerable || forced {
        fight.events.add(by, 1, Happened::Lift { forced });
    }
    shatter(fight, first);
}

/// Physical status and Vulnerable end a Solidification.
fn shatter(fight: &mut Fight, by: OperatorId) {
    if let Some(there) = fight.statuses.reaction(Reaction::Solidification, fight.now) {
        fight.statuses.end_reaction(Reaction::Solidification);
        fight.events.add(by, there.level, Happened::Shatter);
    }
}
