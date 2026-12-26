//! The buffs that are on, and the debuffs on the enemy, in the order they were given.

use crate::events::{Events, Happened, Remains};
use crate::ids::{BuffId, CastId, SkillId};
use crate::model::{Buff, Buttons, Model};
use crate::schedule::Step;
use crate::time::{Frame, Hold, NEVER};
use crate::zones::AtkOfThen;
use serde::{Deserialize, Serialize};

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
    pub atk_of_last_tick: AtkOfThen,
    /// The cast that used it up: only that cast's hits still have it.
    pub kept_by: Option<CastId>,
    /// The cast it ends with.
    pub ends_with: Option<CastId>,
    /// How much of its own time that cast's jumps skipped, less what its hit-stops kept it on beyond that.
    pub skipped: Frame,
}

/// How buffs end before their time, and who is told.
pub struct Ending<'a> {
    pub model: &'a Model,
    pub events: &'a mut Events,
    pub now: Frame,
    pub used_up: bool,
}

/// How near its own end one of a buff's layers has to be for the end it was seen to have: the clocks of a watched fight
/// part by so many frames at most.
const NEAR: Frame = 20;

/// What was seen of a buff: when it ends and next ticks, as far as that is known.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Lasts {
    buff: BuffId,
    /// The one given on this frame, if its own end is near: one that is far off is a rule's to answer for. None: any
    /// there is.
    given: Option<Frame>,
    ends: Option<Frame>,
    ticks: Option<Frame>,
}

impl ActiveBuff {
    pub fn is_on(&self, now: Frame) -> bool {
        self.kept_by.is_none() && self.ends > now
    }

    /// If it ends now.
    fn remains(&self, now: Frame) -> Remains {
        let unused = if self.ends == NEVER { 0 } else { self.ends - now + self.skipped };
        Remains { recorded: self.recorded, unused }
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

    /// What a buff makes the attack button of the operator with these buttons: the first given, of several.
    pub fn attack_button(&self, buttons: &Buttons, now: Frame) -> Option<SkillId> {
        let place = |buff: BuffId| self.active.iter().position(|x| x.buff == buff && x.is_on(now));
        let on = buttons.changed_attacks.iter().filter_map(|&(buff, skill)| Some((place(buff)?, skill)));
        on.min_by_key(|&(place, _)| place).map(|(_, skill)| skill)
    }

    /// Adds one; beyond the limit the oldest goes, without an event. Of several that are one buff it is the weakest,
    /// which can be the new one: false then.
    pub fn add(&mut self, model: &Model, new: ActiveBuff) -> bool {
        let buff = &model.buffs[new.buff.0];
        let is_one = |x: &ActiveBuff| x.buff == new.buff && x.kept_by.is_none();
        if buff.shared_timer {
            self.active.iter_mut().filter(|x| is_one(x)).for_each(|x| x.ends = new.ends);
        }
        self.active.push(new);
        let on = self.active.iter().enumerate().filter(|(_, x)| is_one(x));
        if buff.limit.is_none_or(|limit| on.clone().count() <= limit) {
            return true;
        }
        let rank = |x: &ActiveBuff| buff.ranked.as_ref().map_or(0.0, |ranked| ranked.of(x.value));
        let goes = on.min_by(|(_, a), (_, b)| rank(a).total_cmp(&rank(b))).map(|(index, _)| index);
        let goes = goes.expect("one more than the limit is on");
        self.active.remove(goes);
        goes < self.active.len()
    }

    /// Ends those that `goes` names: one event for each buff among them, in the order they were given.
    pub fn end(&mut self, ending: Ending, goes: impl Fn(&ActiveBuff) -> bool) {
        self.tell_ended(ending, &goes);
        self.active.retain(|x| !goes(x));
    }

    fn tell_ended(&self, Ending { model, events, now, used_up }: Ending, goes: impl Fn(&ActiveBuff) -> bool) {
        for (index, first) in self.active.iter().enumerate().filter(|(_, x)| goes(x)) {
            let same = |x: &&ActiveBuff| x.buff == first.buff && goes(x);
            if self.active[..index].iter().any(|x| same(&x)) {
                continue;
            }
            let rest = self.active[index + 1..].iter().filter(same);
            let remains = rest.fold(first.remains(now), |all, x| all.and(x.remains(now)));
            let what = Happened::BuffEnded { buff: first.buff, used_up, remains };
            events.add(model.buffs[first.buff.0].owner, 1, what);
        }
    }

    /// Ends so many layers of a buff, the oldest first; None: none was on.
    pub fn end_oldest(&mut self, buff: BuffId, layers: usize, now: Frame) -> Option<Remains> {
        let mut remains: Option<Remains> = None;
        let mut left = layers;
        self.active.retain(|x| {
            let goes = left > 0 && x.buff == buff && x.is_on(now);
            if goes {
                left -= 1;
                remains = Some(remains.map_or(x.remains(now), |all| all.and(x.remains(now))));
            }
            !goes
        });
        remains
    }

    /// Lets each layer that is on last longer by so many frames, or at least so many from now.
    pub fn extend(&mut self, buff: BuffId, frames: Frame, at_least: bool, now: Frame) {
        let on = self.active.iter_mut().filter(|x| x.buff == buff && x.is_on(now) && x.ends != NEVER);
        on.for_each(|x| x.ends = if at_least { x.ends.max(now + frames) } else { (x.ends + frames).max(now + 1) });
    }

    /// A cast uses up the buffs that `goes` names and keeps them.
    pub fn use_up(&mut self, ending: Ending, cast: CastId, goes: impl Fn(&ActiveBuff) -> bool) {
        self.tell_ended(ending, &goes);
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
        for x in longer {
            x.ends -= length;
            x.skipped += length;
        }
    }

    /// A cast stands still, and with it those that end with it.
    pub fn hold_with(&mut self, cast: CastId, hold: Hold) {
        for x in self.active.iter_mut().filter(|x| x.ends_with == Some(cast)) {
            let before = x.ends;
            hold.delays(&mut x.ends);
            x.skipped -= x.ends - before;
        }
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
            let later = |(other, y): (usize, &ActiveBuff)| y.buff == x.buff && (y.ends, other) > (x.ends, index);
            if buff.ends_as_one && self.active.iter().enumerate().any(later) {
                continue;
            }
            let what = Happened::BuffEnded { buff: x.buff, used_up: false, remains: x.remains(now) };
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

    /// A buff that is on ends and next ticks when it was seen to.
    pub fn lasts(&mut self, now: Frame, &Lasts { buff, given, ends, ticks }: &Lasts) {
        let is_near = |x: &ActiveBuff| given.is_none_or(|frame| x.given == frame && x.ends <= now + NEAR);
        let is = |x: &ActiveBuff| x.buff == buff && x.is_on(now) && is_near(x);
        for on in self.active.iter_mut().filter(|x| is(x)) {
            on.ends = ends.unwrap_or(on.ends);
            on.next_tick = ticks.unwrap_or(on.next_tick);
        }
    }

    pub fn set_atk_of_last_tick(&mut self, buff: BuffId, given: Frame, atk: AtkOfThen) {
        let same = self.active.iter_mut().filter(|x| x.buff == buff && x.given == given);
        same.for_each(|x| x.atk_of_last_tick = atk);
    }
}
