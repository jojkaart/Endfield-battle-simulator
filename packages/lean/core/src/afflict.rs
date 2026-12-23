//! What a hit applies to the enemy: inflictions and the reactions they make, Vulnerable and the physical statuses,
//! controls.

use crate::conditions::{Moment, amount};
use crate::damage::{NO_CAST, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::giving::put_control;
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
        Applied::Burst(element) => burst(model, fight, *element, by),
        Applied::Consume { elements, stacks } => {
            let stacks = amount(fight, stacks, moment) as i32;
            return consume(fight, elements, stacks, by.operator);
        }
        Applied::ConsumeReactions(reactions) => consume_reactions(fight, reactions, by.operator),
        Applied::Control { control, frames, freezes, buff } => {
            if let Some(buff) = buff {
                put_control(model, fight, *buff, *frames);
            }
            let freezes = freezes.then_some(*frames);
            fight.events.add(by.operator, 1, Happened::Control { control: *control, freezes });
        }
        Applied::Infliction { element, stacks } => {
            let stacks = known_level(fight, amount(fight, stacks, moment), by.operator);
            inflict(model, fight, *element, stacks, by);
        }
        Applied::BurstBegins(element) => fight.events.add(by.operator, 1, Happened::BurstApplied(*element)),
        Applied::IsBurst(element) => fight.events.add(by.operator, 1, Happened::Burst(*element)),
        Applied::MoreOfInfliction => {
            if let Some(there) = fight.statuses.infliction(fight.now) {
                inflict(model, fight, there.element, 1, by);
            }
        }
        Applied::Physical { status, forced } => apply_physical(model, fight, *status, *forced, by.operator),
        Applied::Reaction(forced) => force_reaction(model, fight, forced, by.operator, moment),
        Applied::Repeat { physical, again } => {
            let last = || fight.windows.opened((*again)?).map(|window| window.by.repeated(false));
            let opener = moment.opener.or_else(last);
            repeat(model, fight, *physical, opener, by);
        }
        Applied::Vulnerable(stacks) => {
            let first = make_vulnerable(model, fight, *stacks, by.operator);
            shatter(fight, first);
        }
    }
    0
}

/// A number of stacks or a level that the fight says; no rule says what another than these would do.
fn known_level(fight: &Fight, level: f64, by: OperatorId) -> i32 {
    let known = (1..=MOST_STACKS).find(|&known| f64::from(known) == level);
    known.unwrap_or_else(|| {
        panic!("operator {} applies a status of {level} stacks or levels on frame {}", by.0, fight.now)
    })
}

/// What opened a combo's window, once more: a physical status, or an infliction.
fn repeat(model: &Model, fight: &mut Fight, physical: bool, opener: Option<Happened>, by: Origin) {
    if let Some(Happened::Physical(status)) = opener.filter(|_| physical) {
        apply_physical(model, fight, status, false, by.operator);
    }
    if let Some(Happened::Inflicted(element)) = opener.filter(|_| !physical) {
        inflict(model, fight, element, 1, by);
    }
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
        burst(model, fight, element, by);
    }
}

/// An Arts Burst, whose damage comes a while later.
fn burst(model: &Model, fight: &mut Fight, element: Element, by: Origin) {
    fight.events.add(by.operator, 1, Happened::BurstApplied(element));
    let delay = *model.enemy.burst_delay.of(element);
    let frame = fight.stops.delay_over(model, by.operator, fight.now, delay);
    let what = Coming::Burst { element, kind: by.kind };
    fight.schedule.add(model, Due { frame, clock: by.operator, cast: None, what });
}

fn react(model: &Model, fight: &mut Fight, element: Element, met: Infliction, by: OperatorId) {
    let reaction = Reaction::made_by(element);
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
    let running = RunningStatus {
        level,
        ends: starts + frames,
        by,
        scale,
        effect,
        next_tick: starts + SECOND,
        then_later: 0,
        atk: 0.0,
    };
    fight.statuses.put_reaction(reaction, Some(running));
}

/// What the Arts Intensity behind a status's damage makes of its effect on the enemy: up to three times as much.
fn intensity_effect(model: &Model, fight: &Fight, class: ClassId) -> f64 {
    let intensity = zones(model, fight, class, NO_CAST).of(Zone::ArtsIntensity) - 1.0;
    1.0 + 2.0 * intensity / (intensity + 3.0)
}

fn force_reaction(model: &Model, fight: &mut Fight, forced: &ForcedReaction, by: OperatorId, moment: Moment) {
    let level = amount(fight, &forced.level, moment);
    if level == 0.0 {
        return;
    }
    let level = known_level(fight, level, by);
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

/// What it leaves of the infliction lasts as long as before.
fn consume(fight: &mut Fight, elements: &[Element], most: i32, by: OperatorId) -> i32 {
    let there = fight.statuses.infliction(fight.now).filter(|there| elements.contains(&there.element));
    let Some(there) = there else { return 0 };
    let used = most.clamp(0, there.stacks);
    if used == 0 {
        return 0;
    }
    fight.statuses.take_infliction();
    if used < there.stacks {
        fight.statuses.set_infliction(Infliction { stacks: there.stacks - used, ..there });
    }
    fight.events.add(by, used, Happened::InflictionConsumed(there.element));
    used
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
    fight.statuses.put_breach(Some(RunningStatus {
        level,
        ends,
        by,
        scale,
        effect,
        next_tick: ends,
        then_later: 0,
        atk: 0.0,
    }));
}

/// Physical status and Vulnerable end a Solidification.
fn shatter(fight: &mut Fight, by: OperatorId) {
    if let Some(there) = fight.statuses.reaction(Reaction::Solidification, fight.now) {
        fight.statuses.put_reaction(Reaction::Solidification, None);
        fight.events.add(by, there.level, Happened::Shatter);
    }
}
