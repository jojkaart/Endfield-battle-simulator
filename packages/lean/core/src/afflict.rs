//! What a hit applies to the enemy: inflictions and the reactions they make, Vulnerable and the physical statuses,
//! controls.

use crate::conditions::{Moment, amount};
use crate::damage::{NO_CAST, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::ids::{ClassId, OperatorId};
use crate::kinds::{Element, Physical, Reaction};
use crate::model::{Applied, ForcedReaction, Model, Operator};
use crate::schedule::{Coming, Due};
use crate::statuses::{Infliction, MOST_STACKS, RunningStatus, Vulnerable};
use crate::time::{Frame, SECOND};
use crate::zones::Zone;

/// Applies one thing; the infliction stacks it used up.
pub fn apply(model: &Model, fight: &mut Fight, applied: &Applied, by: Origin, moment: Moment) -> i32 {
    match applied {
        Applied::Consume(elements) => return consume(fight, elements, by.operator),
        Applied::ConsumeReactions(reactions) => consume_reactions(fight, reactions, by.operator),
        Applied::Control { control, freezes } => {
            fight.events.add(by.operator, 1, Happened::Control { control: *control, freezes: *freezes });
        }
        Applied::Infliction { element, stacks } => inflict(model, fight, *element, *stacks, by),
        Applied::Physical { status, forced } => apply_physical(model, fight, *status, *forced, by.operator),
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
    let frames = *model.operators[by.0].status_effects.reaction_frames.of(reaction).of(level);
    fight.statuses.take_infliction();
    start_reaction(model, fight, New { reaction, level, frames, scale: 1.0 }, by);
    fight.events.add(by, level, Happened::ReactionMade { reaction, met: met.element });
}

/// A reaction to begin; its effect is multiplied by the scale.
struct New {
    reaction: Reaction,
    level: i32,
    frames: Frame,
    scale: f64,
}

/// A reaction made while a stop runs waits for the rest of it, as a new buff does; an infliction's and Vulnerable's time
/// runs from the hit (docs/design/lean-core.md, "Settled rules").
fn start_reaction(model: &Model, fight: &mut Fight, new: New, by: OperatorId) {
    let New { reaction, level, frames, scale } = new;
    let starts = fight.now + fight.stops.hold_on_new_timer(model, fight.now, None);
    let Operator { status_effects: effects, status_hits: hits, .. } = &model.operators[by.0];
    let scale = match reaction {
        // Combustion's ticks have the Arts Intensity they land with.
        Reaction::Combustion | Reaction::Solidification => scale,
        Reaction::Electrification | Reaction::Corrosion => {
            scale * intensity_effect(model, fight, hits.reaction.of(reaction).of(level).class)
        }
    };
    let effect = match reaction {
        Reaction::Combustion | Reaction::Solidification => 0.0,
        Reaction::Electrification => effects.electrified.of(level) * scale,
        // It goes on from what a running one has taken already, if that is more.
        Reaction::Corrosion => {
            (effects.corroded.of(level).at_first * scale).max(fight.statuses.corroded(model, fight.now))
        }
    };
    let running =
        RunningStatus { level, ends: starts + frames, by, scale, effect, next_tick: starts + SECOND, atk: 0.0 };
    fight.statuses.put_reaction(reaction, Some(running));
}

/// What the Arts Intensity behind a status's damage makes of its effect on the enemy: up to three times as much.
fn intensity_effect(model: &Model, fight: &Fight, class: ClassId) -> f64 {
    let intensity = zones(model, fight, class, NO_CAST).of(Zone::ArtsIntensity) - 1.0;
    1.0 + 2.0 * intensity / (intensity + 3.0)
}

fn force_reaction(model: &Model, fight: &mut Fight, forced: &ForcedReaction, by: OperatorId, moment: Moment) {
    let level = amount(fight, &forced.level, moment) as i32;
    if level == 0 {
        return;
    }
    let reaction = forced.reaction;
    start_reaction(model, fight, New { reaction, level, frames: *forced.frames.of(level), scale: forced.scale }, by);
    fight.events.add(by, level, Happened::ReactionForced(reaction));
}

/// Each of these that runs ends, and is an event of its own.
fn consume_reactions(fight: &mut Fight, reactions: &[Reaction], by: OperatorId) {
    for &reaction in reactions {
        if let Some(there) = fight.statuses.reaction(reaction, fight.now) {
            fight.statuses.put_reaction(reaction, None);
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

/// A physical status needs a Vulnerable enemy, or force; else it only makes them Vulnerable. A Shatter is of who made
/// the first stack it adds to.
fn apply_physical(model: &Model, fight: &mut Fight, status: Physical, forced: bool, by: OperatorId) {
    let stacks = fight.statuses.vulnerable_stacks(fight.now);
    let comes = stacks > 0 || forced;
    if !comes || !status.uses_up_vulnerable() {
        let first = make_vulnerable(model, fight, 1, by);
        if comes {
            fight.events.add(by, 1, Happened::Physical(status));
        }
        return shatter(fight, first);
    }
    fight.statuses.end_vulnerable();
    if status == Physical::Breach {
        breach(model, fight, stacks, by);
    }
    fight.events.add(by, stacks, Happened::Physical(status));
    shatter(fight, by);
}

/// A Breach, or its operator's running one with the Arts Intensity they have now.
pub fn breach(model: &Model, fight: &mut Fight, level: i32, by: OperatorId) {
    let Operator { status_effects: effects, status_hits: hits, .. } = &model.operators[by.0];
    let scale = intensity_effect(model, fight, hits.physical.of(Physical::Breach).of(level).class);
    let effect = effects.breached.of(level) * scale;
    let ends = fight.now + effects.breach_frames.of(level);
    fight.statuses.put_breach(Some(RunningStatus { level, ends, by, scale, effect, next_tick: ends, atk: 0.0 }));
}

/// Physical status and Vulnerable end a Solidification.
fn shatter(fight: &mut Fight, by: OperatorId) {
    if let Some(there) = fight.statuses.reaction(Reaction::Solidification, fight.now) {
        fight.statuses.put_reaction(Reaction::Solidification, None);
        fight.events.add(by, there.level, Happened::Shatter);
    }
}
