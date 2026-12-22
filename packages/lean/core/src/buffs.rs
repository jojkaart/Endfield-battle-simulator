//! The buffs that are on, and the debuffs on the enemy, in the order they were given.

use crate::events::{Events, Happened};
use crate::ids::{BuffId, CastId, OperatorId, SkillId};
use crate::model::{Buff, Model};
use crate::schedule::Step;
use crate::time::{Frame, Hold, NEVER};
use serde::Serialize;

/// A buff that was given. It is on until its time is over; a cast that uses it up keeps it for its own hits alone,
/// until the last of them landed, and lets it go then.
#[derive(Clone, Copy, Serialize)]
pub struct ActiveBuff {
    pub buff: BuffId,
    pub given: Frame,
    pub ends: Frame,
    /// NEVER for one that doesn't tick.
    pub next_tick: Frame,
    /// What its effects are multiplied by.
    pub value: f64,
    /// The damage recorded so far.
    pub recorded: f64,
    /// The ATK its next tick's damage takes.
    pub atk_of_last_tick: f64,
    /// The cast that used it up: only that cast's hits still have it.
    pub kept_by: Option<CastId>,
    /// The cast it ends with.
    pub ends_with: Option<CastId>,
}

impl ActiveBuff {
    pub fn is_on(&self, now: Frame) -> bool {
        self.kept_by.is_none() && self.ends > now
    }

    /// Whether it ticks once more before it ends.
    fn tick_due(&self, model: &Model) -> bool {
        let at_its_end = || model.buffs[self.buff.0].ticks.as_ref().is_some_and(|ticks| ticks.at_its_end);
        self.next_tick < self.ends || (self.next_tick == self.ends && self.ends != NEVER && at_its_end())
    }
}

#[derive(Clone, Serialize)]
pub struct Buffs {
    active: Vec<ActiveBuff>,
}

impl Buffs {
    pub fn new() -> Buffs {
        Buffs { active: Vec::with_capacity(256) }
    }

    pub fn all(&self) -> &[ActiveBuff] {
        &self.active
    }

    /// How many of a buff are on.
    pub fn layers(&self, buff: BuffId, now: Frame) -> usize {
        self.active.iter().filter(|x| x.buff == buff && x.is_on(now)).count()
    }

    pub fn has(&self, buff: BuffId, now: Frame) -> bool {
        self.active.iter().any(|x| x.buff == buff && x.is_on(now))
    }

    /// What a buff makes the operator's attack button.
    pub fn attack_button(&self, model: &Model, operator: OperatorId, now: Frame) -> Option<SkillId> {
        self.active.iter().filter(|x| x.is_on(now)).find_map(|x| {
            let buff = &model.buffs[x.buff.0];
            buff.attack_button.filter(|_| buff.owner == operator)
        })
    }

    /// Adds one; beyond the limit the oldest goes, without an event.
    pub fn add(&mut self, model: &Model, new: ActiveBuff) {
        let buff = &model.buffs[new.buff.0];
        let is_one = |x: &ActiveBuff| x.buff == new.buff && x.kept_by.is_none();
        if let Some(limit) = buff.limit {
            let on = self.active.iter().filter(|x| is_one(x)).count();
            let mut over = (on + 1).saturating_sub(limit);
            self.active.retain(|x| {
                let goes = over > 0 && is_one(x);
                over -= usize::from(goes);
                !goes
            });
        }
        if buff.shared_timer {
            self.active.iter_mut().filter(|x| is_one(x)).for_each(|x| x.ends = new.ends);
        }
        self.active.push(new);
    }

    /// Ends those that `goes` names: one event for each buff among them, in the order they were given.
    pub fn end(&mut self, model: &Model, events: &mut Events, used_up: bool, goes: impl Fn(&ActiveBuff) -> bool) {
        self.tell_ended(model, events, used_up, &goes);
        self.active.retain(|x| !goes(x));
    }

    fn tell_ended(&self, model: &Model, events: &mut Events, used_up: bool, goes: impl Fn(&ActiveBuff) -> bool) {
        for (index, first) in self.active.iter().enumerate().filter(|(_, x)| goes(x)) {
            let same = |x: &&ActiveBuff| x.buff == first.buff && goes(x);
            if self.active[..index].iter().any(|x| same(&x)) {
                continue;
            }
            let recorded = self.active[index..].iter().filter(same).map(|x| x.recorded).sum();
            let what = Happened::BuffEnded { buff: first.buff, used_up, recorded };
            events.add(model.buffs[first.buff.0].owner, 1, what);
        }
    }

    /// Ends so many layers of a buff, the oldest first; the damage they had recorded, or None where none was on.
    pub fn end_oldest(&mut self, buff: BuffId, layers: usize, now: Frame) -> Option<f64> {
        let mut recorded = None;
        let mut left = layers;
        self.active.retain(|x| {
            let goes = left > 0 && x.buff == buff && x.is_on(now);
            if goes {
                left -= 1;
                recorded = Some(recorded.unwrap_or(0.0) + x.recorded);
            }
            !goes
        });
        recorded
    }

    /// Lets each layer that is on last longer by so many frames, or at least so many from now.
    pub fn extend(&mut self, buff: BuffId, frames: Frame, at_least: bool, now: Frame) {
        let on = self.active.iter_mut().filter(|x| x.buff == buff && x.is_on(now) && x.ends != NEVER);
        on.for_each(|x| x.ends = if at_least { x.ends.max(now + frames) } else { (x.ends + frames).max(now + 1) });
    }

    /// A cast uses up the buffs that `goes` names and keeps them.
    pub fn use_up(&mut self, model: &Model, events: &mut Events, cast: CastId, goes: impl Fn(&ActiveBuff) -> bool) {
        self.tell_ended(model, events, true, &goes);
        for x in self.active.iter_mut().filter(|x| goes(x)) {
            x.kept_by = Some(cast);
            x.ends = NEVER;
        }
    }

    /// Ends what a cast kept when the cast needs it no longer.
    pub fn let_go(&mut self, needed_until: impl Fn(BuffId, CastId) -> Frame) {
        for x in &mut self.active {
            if let Some(cast) = x.kept_by.filter(|_| x.ends == NEVER) {
                x.ends = needed_until(x.buff, cast);
            }
        }
    }

    /// A cast skips frames of its skill, and with them that much of the buffs that end with it.
    pub fn skip(&mut self, cast: CastId, until: Frame, length: Frame) {
        let longer = self.active.iter_mut().filter(|x| x.ends_with == Some(cast) && x.ends >= until && x.ends != NEVER);
        longer.for_each(|x| x.ends -= length);
    }

    /// A cast stands still, and with it those that end with it.
    pub fn hold_with(&mut self, cast: CastId, hold: Hold) {
        self.active.iter_mut().filter(|x| x.ends_with == Some(cast)).for_each(|x| hold.delays(&mut x.ends));
    }

    /// The timers of these buffs stand still.
    pub fn hold(&mut self, model: &Model, hold: Hold, holds: impl Fn(&Buff) -> bool) {
        for x in self.active.iter_mut().filter(|x| holds(&model.buffs[x.buff.0])) {
            hold.delays(&mut x.ends);
            hold.delays(&mut x.next_tick);
        }
    }

    pub fn record(&mut self, model: &Model, damage: f64, now: Frame) {
        for x in &mut self.active {
            if let Some(share) = model.buffs[x.buff.0].records
                && x.ends > now
            {
                x.recorded += share * damage;
            }
        }
    }

    /// The next frame one ends or ticks, and which.
    pub fn next(&self, model: &Model) -> Option<(Frame, Step)> {
        let due =
            |x: &ActiveBuff| if x.tick_due(model) { (x.next_tick, Step::BuffTick) } else { (x.ends, Step::BuffEnd) };
        self.active.iter().map(due).min().filter(|(frame, _)| *frame < NEVER)
    }

    /// Ends those whose time is over.
    pub fn run_out(&mut self, model: &Model, events: &mut Events, now: Frame) {
        let over = |x: &ActiveBuff| x.ends == now && !x.tick_due(model);
        for (index, x) in self.active.iter().enumerate().filter(|(_, x)| over(x) && x.kept_by.is_none()) {
            let buff = &model.buffs[x.buff.0];
            let later = |(other, y): (usize, &ActiveBuff)| {
                y.buff == x.buff && y.kept_by.is_none() && (y.ends, other) > (x.ends, index)
            };
            if buff.ends_as_one && self.active.iter().enumerate().any(later) {
                continue;
            }
            let what = Happened::BuffEnded { buff: x.buff, used_up: false, recorded: x.recorded };
            events.add(buff.owner, 1, what);
        }
        self.active.retain(|x| !over(x));
    }

    /// The buff that ticks now, with its next tick set.
    pub fn tick(&mut self, model: &Model, now: Frame) -> ActiveBuff {
        let ticks = |x: &&mut ActiveBuff| x.next_tick == now && x.tick_due(model);
        let x = self.active.iter_mut().find(ticks).expect("no buff ticks on this frame");
        let every = model.buffs[x.buff.0].ticks.as_ref().expect("a buff without ticks ticked").every;
        x.next_tick += every;
        *x
    }

    pub fn set_atk_of_last_tick(&mut self, buff: BuffId, given: Frame, atk: f64) {
        let same = self.active.iter_mut().filter(|x| x.buff == buff && x.given == given);
        same.for_each(|x| x.atk_of_last_tick = atk);
    }
}
