//! What stands still when: a skill's slow-down, the stop of a Stagger, a freeze, a hit-stop. Each subsystem moves its own
//! timers; here is only whose.

use crate::fight::Fight;
use crate::ids::OperatorId;
use crate::model::{Model, Slowdown, SlowdownKind};
use crate::stops::Stop;
use crate::time::{Frame, Hold, rounded};

/// A cast slows everyone but its caster.
pub fn slow_down(model: &Model, fight: &mut Fight, caster: OperatorId, kind: SlowdownKind, slowdowns: &[Slowdown]) {
    fight.stops.drop_over(fight.now);
    for slowdown in slowdowns {
        let length = model.curves[slowdown.curve.0].len() as Frame;
        let start = fight.now + slowdown.from;
        add_stop(
            model,
            fight,
            Stop { start, length, curve: slowdown.curve, curve_from: 0, caster: Some(caster), kind },
        );
    }
}

/// The stop when the Stagger bar breaks. An ultimate's stop swallows it; any other running one waits until it is over.
pub fn stop_for_break(model: &Model, fight: &mut Fight) {
    let now = fight.now;
    if fight.stops.any_ultimate(now) {
        return;
    }
    let curve = model.enemy.break_curve;
    let length = model.curves[curve.0].len() as Frame;
    let stop = Stop { start: now, length, curve, curve_from: 0, caster: None, kind: SlowdownKind::Other };
    fight.stops.drop_over(now);
    if fight.stops.speed_of(model, None, now) < 1.0 {
        fight.stops.hold(now, length);
        let hold = Hold { start: now, frames: length };
        hold_world(model, fight, hold);
        (0..model.operators.len()).for_each(|operator| hold_operator(fight, OperatorId(operator), hold));
        fight.stops.add(stop);
    } else {
        add_stop(model, fight, stop);
    }
}

fn add_stop(model: &Model, fight: &mut Fight, stop: Stop) {
    let world = Hold { start: stop.start, ..held_by(model, fight, &stop, None) };
    hold_world(model, fight, world);
    for operator in (0..model.operators.len()).map(OperatorId) {
        // A combo played in slow motion is not slowed again by the next one.
        let in_own_combo =
            stop.kind == SlowdownKind::Combo && fight.stops.in_own(operator, SlowdownKind::Combo, stop.start);
        if stop.caster != Some(operator) && !in_own_combo {
            let hold = held_by(model, fight, &stop, Some(operator));
            hold_operator(fight, operator, hold);
        }
    }
    // Their own ultimate holds an operator's Arts Bursts too.
    if let (Some(caster), SlowdownKind::Ultimate) = (stop.caster, stop.kind) {
        fight.schedule.hold_bursts(caster, world);
    }
    fight.stops.add(stop);
}

/// How long a new stop holds an operator's clock, or the world's (None), beyond what already slows it.
fn held_by(model: &Model, fight: &Fight, stop: &Stop, operator: Option<OperatorId>) -> Hold {
    let mut first = None;
    let mut lost = 0.0;
    for (index, scale) in model.curves[stop.curve.0].iter().enumerate() {
        let frame = stop.start + index as Frame;
        if operator.is_some_and(|x| fight.stops.in_own(x, SlowdownKind::Ultimate, frame)) {
            continue;
        }
        let more = fight.stops.speed_of(model, operator, frame) - scale;
        if more > 0.0 {
            first.get_or_insert(frame);
            lost += more;
        }
    }
    Hold { start: first.unwrap_or(stop.start), frames: rounded(lost) }
}

/// The world stands still, and with it the enemy, every buff's time and the combo windows.
fn hold_world(model: &Model, fight: &mut Fight, hold: Hold) {
    fight.statuses.hold(hold, false);
    fight.stagger.hold(hold);
    fight.buffs.hold(model, hold, false);
    fight.windows.hold(hold);
}

fn hold_operator(fight: &mut Fight, operator: OperatorId, hold: Hold) {
    fight.schedule.hold(operator, hold, true);
    fight.acts.hold(operator, hold);
}

/// A kit's hit-stop holds its operator, not their Arts Bursts on their way.
pub fn hit_stop(fight: &mut Fight, operator: OperatorId, frames: Frame) {
    let hold = Hold { start: fight.now, frames };
    fight.schedule.hold(operator, hold, false);
    fight.acts.hold(operator, hold);
}

/// A control that stops the enemy: its reactions run on, the debuffs on it wait.
pub fn freeze(model: &Model, fight: &mut Fight, frames: Frame) {
    let now = fight.now;
    let until = now + frames;
    let frozen = fight.statuses.frozen_until();
    let more = until - now.max(frozen);
    if more <= 0 {
        return;
    }
    let hold = Hold { start: now, frames: more };
    fight.statuses.hold(hold, true);
    fight.stagger.hold(hold);
    fight.buffs.hold(model, hold, true);
    fight.statuses.freeze_until(until);
}
