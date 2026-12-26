//! Giving and taking: a buff, with how long it lasts from now and what it is worth, a kit's stacks, SP, ultimate energy,
//! cooldowns, the enemy's Stagger.

use crate::buffs::ActiveBuff;
use crate::conditions::{Moment, amount, met};
use crate::damage::atk_of_now;
use crate::events::Happened;
use crate::fight::Fight;
use crate::holds::stop_for_break;
use crate::ids::{BuffId, CastId, OperatorId, SkillId};
use crate::model::{CooldownChange, Giving, Heal, Healed, Model, SpGain, StackGain};
use crate::statistics::{EnergyFrom, GivenEnergy, GivenSp};
use crate::time::{Frame, NEVER, rounded};
use crate::zones::AtkOfThen;
use std::ops::Range;

/// Gives a buff; `by` is who the event of it names.
pub fn give_buff(model: &Model, fight: &mut Fight, giving: &Giving, by: OperatorId, moment: Moment) {
    let Some(times) = times(model, fight, giving) else { return };
    let layers = rounded(amount(model, fight, &giving.layers, moment));
    // Of several layers none sees those given with it.
    let worth = worth(model, fight, giving.buff, moment);
    let mut is_given = false;
    for _ in 0..layers {
        is_given |= give_layer(model, fight, giving.buff, &times, worth);
    }
    if is_given {
        fight.events.add(by, 1, Happened::BuffGiven(giving.buff));
    }
}

/// What the effects of a buff given now are multiplied by.
fn worth(model: &Model, fight: &Fight, id: BuffId, moment: Moment) -> f64 {
    model.buffs[id.0].value.as_ref().map_or(1.0, |value| amount(model, fight, value, moment))
}

/// Whether it stays.
fn give_layer(model: &Model, fight: &mut Fight, id: BuffId, times: &Times, value: f64) -> bool {
    let buff = &model.buffs[id.0];
    let last_tick_class = buff.ticks.as_ref().and_then(|ticks| ticks.atk_of_last_tick);
    let new = ActiveBuff {
        buff: id,
        given: fight.now,
        ends: times.ends,
        next_tick: times.next_tick,
        value,
        recorded: 0.0,
        atk_of_last_tick: last_tick_class.map_or(AtkOfThen::default(), |class| atk_of_now(model, fight, class)),
        kept_by: times.kept_by,
        ends_with: times.ends_with,
        skipped: 0,
    };
    fight.buffs.add(model, new)
}

/// Puts a control on the enemy. Its time runs from the hit, also through a stop that a buff a kit gives would wait for.
pub fn put_control(model: &Model, fight: &mut Fight, buff: BuffId, frames: Frame) {
    let times = Times { ends: fight.now + frames, next_tick: NEVER, ends_with: None, kept_by: None };
    give_layer(model, fight, buff, &times, worth(model, fight, buff, Moment::with_count(1)));
}

/// Gives a cast a buff for its own hits alone.
pub fn give_to_cast(model: &Model, fight: &mut Fight, buff: BuffId, value: f64, cast: CastId) {
    let times = Times { ends: NEVER, next_tick: NEVER, ends_with: None, kept_by: Some(cast) };
    give_layer(model, fight, buff, &times, value);
}

struct Times {
    ends: Frame,
    next_tick: Frame,
    ends_with: Option<CastId>,
    kept_by: Option<CastId>,
}

/// None: it ends with a cast that is over already, or past the frame.
fn times(model: &Model, fight: &Fight, giving: &Giving) -> Option<Times> {
    let buff = &model.buffs[giving.buff.0];
    let now = fight.now;
    let ends = giving.duration.map_or(NEVER, |frames| now + frames);
    let next_tick = buff.ticks.as_ref().map_or(NEVER, |ticks| now + ticks.first);
    if let Some(frame) = giving.skill_frame {
        let acting = fight.acts.running(buff.owner)?;
        let over = acting.frame_of(frame.min(model.skills[acting.skill.0].duration));
        let times = Times { ends: ends.min(over), next_tick, ends_with: Some(acting.cast), kept_by: None };
        return (over > now).then_some(times);
    }
    let held = fight.stops.hold_on_new_timer(model, now, buff.own.then_some(buff.owner));
    let later = |timer: Frame| if timer > now && timer != NEVER { timer + held } else { timer };
    Some(Times { ends: later(ends), next_tick: later(next_tick), ends_with: None, kept_by: None })
}

/// Ends the oldest layers of a buff, or all, as used up; `by` is who the event of it names.
pub fn end_buff(fight: &mut Fight, id: BuffId, layers: Option<usize>, by: OperatorId) {
    if let Some(remains) = fight.buffs.end_oldest(id, layers.unwrap_or(usize::MAX), fight.now) {
        fight.events.add(by, 1, Happened::BuffEnded { buff: id, used_up: true, remains });
    }
}

/// Gives an operator more of what their kit counts; only a stack that changed has an event.
pub fn gain_stacks(model: &Model, fight: &mut Fight, gains: &[StackGain], by: OperatorId, moment: Moment) {
    for StackGain { stack, amount: more, condition } in gains {
        if !met(model, fight, condition.as_ref(), moment) {
            continue;
        }
        let more = amount(model, fight, more, moment);
        if fight.stacks.add(model, *stack, more) {
            fight.events.add(by, 1, Happened::StackChanged(*stack));
        }
    }
}

/// Gives the team SP; `by` is who the event of it names.
pub fn gain_sp(model: &Model, fight: &mut Fight, gain: &SpGain, by: OperatorId, moment: Moment) {
    let sp = amount(model, fight, &gain.amount, moment);
    if sp <= 0.0 {
        return;
    }
    let lost = fight.sp.gain(&model.sp, fight.now, sp, gain.natural);
    fight.statistics.gave_sp(GivenSp { source: gain.source, amount: sp, lost });
    fight.events.add(by, 1, Happened::Sp(gain.source));
}

/// Gives an operator ultimate energy, if none of their buffs blocks it.
pub fn gain_energy(model: &Model, fight: &mut Fight, operator: OperatorId, amount: f64, from: EnergyFrom) {
    let blocks = |x: &ActiveBuff| {
        let buff = &model.buffs[x.buff.0];
        buff.blocks_energy && buff.owner == operator && x.is_on(fight.now)
    };
    if !fight.buffs.all().iter().any(blocks) {
        gain_energy_unblocked(model, fight, operator, amount, from);
    }
}

pub fn gain_energy_unblocked(model: &Model, fight: &mut Fight, operator: OperatorId, amount: f64, from: EnergyFrom) {
    let lost = fight.energy.gain(model, operator, amount);
    fight.statistics.gave_energy(GivenEnergy { to: operator, from, amount, lost });
}

pub fn change_cooldowns(model: &Model, fight: &mut Fight, change: &CooldownChange, moment: Moment) {
    for (skill, frames) in &change.skills {
        let frames = rounded(amount(model, fight, frames, moment));
        if change.set {
            fight.cooldowns.start(*skill, fight.now, frames);
        } else {
            fight.cooldowns.add(*skill, fight.now, frames);
        }
        move_combo_cooldown_end(model, fight, *skill);
    }
}

/// A skill's cooldown was started or changed. Where a trigger waits for the end of the combo cooldown it belongs to, that
/// end is put where it is now: the logs have an icon that comes up then.
pub fn move_combo_cooldown_end(model: &Model, fight: &mut Fight, skill: SkillId) {
    let Some(window) = model.skills[skill.0].window.map(|window| &model.windows[window.0]) else { return };
    if !model.listeners.combo_cooldown_ended[window.operator.0].is_empty() {
        let over = fight.cooldowns.first_over(&window.skills);
        fight.schedule.move_combo_cooldown_end(model, window.operator, over, fight.now);
    }
}

/// `of_event`: who caused the event it answers.
pub fn heal(fight: &mut Fight, heal: &Heal, by: OperatorId, of_event: OperatorId) {
    let controlled = fight.acts.controlled();
    let mut add = |healed| fight.events.add(by, 1, Happened::Heal { healed, kind: heal.kind });
    match &heal.whom {
        Healed::Controlled => add(controlled),
        Healed::EventOperator => add(of_event),
        Healed::Operators(operators) => operators.iter().copied().for_each(add),
    }
}

/// Takes an operator's Stagger off the bar, with the stop where it breaks; what that is to the triggers.
pub fn stagger_enemy(model: &Model, fight: &mut Fight, by: OperatorId, amount: f64) -> Range<usize> {
    let start = fight.events.end();
    let blow = fight.stagger.take(&model.enemy, fight.now, amount);
    fight.statistics.noted_stagger(by, blow.taken, blow.broke);
    for _ in 0..blow.nodes {
        fight.events.add(by, 1, Happened::StaggerNode);
    }
    if blow.broke {
        bar_broke(model, fight, by, true);
    }
    fight.events.since(start)
}

/// The Stagger bar has just broken.
pub fn bar_broke(model: &Model, fight: &mut Fight, by: OperatorId, stops: bool) {
    fight.events.add(by, 1, Happened::Staggered);
    if stops {
        stop_for_break(model, fight);
    }
}
