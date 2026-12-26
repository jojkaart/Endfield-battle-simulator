//! What stands still when: a skill's slow-down, the stop of a Stagger, a freeze, a hit-stop. Each subsystem moves its
//! own timers; here is only whose.

use crate::fight::Fight;
use crate::ids::OperatorId;
use crate::kinds::Clock;
use crate::model::{HitStop, Model, Slowdown, SlowdownKind};
use crate::stops::{Stop, Stops};
use crate::time::{Frame, Hold, rounded};

/// A cast slows everyone but its caster, a combo's at most until a reset still to come.
pub fn slow_down(model: &Model, fight: &mut Fight, caster: OperatorId, kind: SlowdownKind, slowdown: Slowdown) {
    fight.stops.drop_over(fight.now);
    let mut stop = Stop::new(model, fight.now, slowdown.curve, kind, fight.casts);
    if slowdown.until_reset && fight.stops.reset > fight.now {
        stop.length = stop.length.min(fight.stops.reset - fight.now);
    }
    add_stop(model, fight, Stop { caster: Some(caster), until_reset: slowdown.until_reset, ..stop });
}

/// A skill resets the slow-downs of the combos: the game keeps one of them at a time, and a reset is one that slows
/// nothing. The cast that brings it says beforehand that it comes at `start`. What they held comes sooner by what they
/// would still have taken; whoever they spared, and a skill pressed inside them, gets nothing back.
pub fn end_slowdowns(model: &Model, fight: &mut Fight, start: Frame) {
    let before = fight.stops.clone();
    fight.stops.end_at_reset(start);
    let after = fight.stops.clone();
    let back = |clock, cast| {
        let still = |stops: &Stops| stops.still_to_take(model, clock, cast, start);
        Hold { start, frames: -rounded(still(&before) - still(&after)) }
    };
    hold_world(model, fight, back(None, None));
    for operator in (0..model.operators.len()).map(OperatorId) {
        let last_cast = fight.acts.last_cast(operator);
        fight.schedule.hold_by_cast(model, operator, (start, last_cast), |cast| back(Some(operator), cast));
        fight.acts.hold(operator, back(Some(operator), last_cast));
    }
}

/// The stop when the Stagger bar breaks. The logs show none inside an ultimate's stop, and inside a combo's slow-down
/// both in full, one after the other: the slow-down stands still too, and goes on after it.
pub fn stop_for_break(model: &Model, fight: &mut Fight) {
    let now = fight.now;
    if fight.stops.any_ultimate(now) {
        return;
    }
    let stop = Stop::new(model, now, model.enemy.break_curve, SlowdownKind::Other, fight.casts);
    fight.stops.drop_over(now);
    if fight.stops.speed_of(model, None, now) < 1.0 {
        stand_still(model, fight, stop.length, true);
        fight.stops.add(stop);
    } else {
        add_stop(model, fight, stop);
    }
}

/// A stop no rule of the fight makes: the world's clock stands still, or `all` do, the slow-downs too.
pub fn stand_still(model: &Model, fight: &mut Fight, frames: Frame, all: bool) {
    let hold = Hold { start: fight.now, frames };
    hold_world(model, fight, hold);
    if all {
        fight.stops.hold(fight.now, frames);
        (0..model.operators.len()).for_each(|operator| hold_operator(model, fight, OperatorId(operator), hold));
    }
}

fn add_stop(model: &Model, fight: &mut Fight, mut stop: Stop) {
    let world = Hold { start: stop.start, ..held_by(model, fight, &stop, None) };
    hold_world(model, fight, world);
    for operator in (0..model.operators.len()).map(OperatorId) {
        stop.spared[operator.0] = fight.stops.spares(&stop, operator);
        if !stop.spared[operator.0] {
            let hold = held_by(model, fight, &stop, Some(operator));
            hold_operator(model, fight, operator, hold);
        }
    }
    // An Arts Burst on its way is the enemy's by then: its operator's own ultimate holds it as every other clock. It
    // holds what they threw before it too, which no slow-down of their combos held.
    if let (Some(caster), SlowdownKind::Ultimate) = (stop.caster, stop.kind) {
        fight.schedule.hold_bursts(caster, world);
        let hold = held_by(model, fight, &stop, Some(caster));
        fight.schedule.hold_thrown(model, (caster, fight.acts.last_cast(caster)), hold);
    }
    fight.stops.add(stop);
}

/// How long a new stop holds an operator's clock, or the world's (None), beyond what already slows it, and the first
/// frame it takes. An operator whose own ultimate still covers its first frames is held from the ultimate's end on:
/// what falls due right then comes in time. The world has nothing of its own, so all of it is held from the stop's
/// start.
fn held_by(model: &Model, fight: &Fight, stop: &Stop, operator: Option<OperatorId>) -> Hold {
    let mut first = None;
    let mut lost = 0.0;
    for frame in stop.start..stop.end() {
        if operator.is_some_and(|x| fight.stops.in_own(x, SlowdownKind::Ultimate, frame)) {
            continue;
        }
        let more = fight.stops.speed_of(model, operator, frame) - stop.scale(model, frame);
        if more > 0.0 {
            first.get_or_insert(frame);
            lost += more;
        }
    }
    Hold { start: first.unwrap_or(stop.start), frames: rounded(lost) }
}

/// The world stands still, and with it the enemy, every buff's time, the combo windows and some triggers' cooldowns.
fn hold_world(model: &Model, fight: &mut Fight, hold: Hold) {
    fight.statuses.hold(model, fight.now, hold, false);
    fight.stagger.hold(hold);
    fight.enemy_attacks.hold(hold);
    fight.buffs.hold(model, hold, |_| true);
    fight.windows.hold(hold);
    fight.limits.hold(model, hold);
    fight.schedule.hold_clocks(model, &[Clock::Enemy, Clock::World], hold);
}

fn hold_operator(model: &Model, fight: &mut Fight, operator: OperatorId, hold: Hold) {
    fight.schedule.hold(model, operator, hold);
    fight.acts.hold(operator, hold);
}

/// A hit-stop slows its operator and, where the game says so, the enemy as a control does, even one immune to controls.
/// The time a control stops the enemy for anyway isn't taken twice.
pub fn hit_stop(model: &Model, fight: &mut Fight, operator: OperatorId, stop: &HitStop) {
    slow_own_skill(fight, operator, stop);
    let frozen = if model.enemy.control_immune { 0 } else { fight.statuses.frozen_until(|_| true) };
    let start = fight.now.max(frozen);
    if let Some(&frames) = stop.holds_enemy.get((start - fight.now) as usize) {
        let hold = Hold { start, frames };
        hold_enemy(model, fight, hold);
        hold_debuffs(model, fight, hold, |_| true);
    }
}

/// Of what is the operator's own: the running skill, what can come after it and the buffs that end with it come later by
/// all the stop holds, and what the skill still has to do by what the stop has held by then. What has left the skill
/// goes on.
fn slow_own_skill(fight: &mut Fight, operator: OperatorId, stop: &HitStop) {
    let Some(cast) = fight.acts.running(operator).map(|acting| acting.cast) else { return };
    let now = fight.now;
    let last = stop.held.len() - 1;
    let hold = Hold { start: now, frames: stop.held[last] };
    fight.schedule.hit_stop(operator, cast, now, |frame| frame + stop.held[last.min((frame - now) as usize)]);
    fight.buffs.hold_with(cast, hold);
    fight.acts.hold(operator, hold);
    fight.acts.stop(operator, now + stop.length);
}

/// The enemy stands still. The Arts reactions run on: the game keeps them as statuses of their own, whose time and ticks
/// the logs show unheld.
fn hold_enemy(model: &Model, fight: &mut Fight, hold: Hold) {
    fight.statuses.hold(model, fight.now, hold, true);
    fight.stagger.hold(hold);
    fight.enemy_attacks.hold(hold);
    fight.schedule.hold_clocks(model, &[Clock::Enemy], hold);
}

/// The debuffs on the enemy wait, those of the operators that count.
fn hold_debuffs(model: &Model, fight: &mut Fight, hold: Hold, counts: impl Fn(OperatorId) -> bool) {
    fight.buffs.hold(model, hold, |buff| buff.on_enemy && !buff.runs_through_freeze && counts(buff.owner));
}

/// A control that stops the enemy: its timers and the debuffs on it wait. An enemy immune to controls goes on, but the
/// debuffs of whoever gave the control wait all the same.
pub fn freeze(model: &Model, fight: &mut Fight, frames: Frame, by: OperatorId) {
    let immune = model.enemy.control_immune;
    let counts = |operator: OperatorId| !immune || operator == by;
    let now = fight.now;
    let until = now + frames;
    let more = until - now.max(fight.statuses.frozen_until(counts));
    if more <= 0 {
        return;
    }
    let hold = Hold { start: now, frames: more };
    if !immune {
        hold_enemy(model, fight, hold);
    }
    hold_debuffs(model, fight, hold, counts);
    fight.statuses.freeze_until(by, until);
}
