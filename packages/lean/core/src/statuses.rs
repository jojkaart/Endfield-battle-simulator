//! What the enemy suffers from: an infliction, Vulnerable, the Arts reactions, a freeze. A status that ran out is not
//! there for whoever asks; nothing has to take it off.

use crate::ids::{MOST_OPERATORS, OperatorId};
use crate::kinds::{Element, Reaction};
use crate::model::Model;

use crate::time::{Frame, Hold, SECOND, next_after};
use crate::zones::{AtkOfThen, Raiser, Zone, Zones};
use serde::Serialize;
use std::mem::take;

pub const MOST_STACKS: i32 = 4;

#[derive(Clone, Copy, Serialize)]
pub struct Infliction {
    pub element: Element,
    pub stacks: i32,
    pub ends: Frame,
}

#[derive(Clone, Copy, Serialize)]
pub struct Vulnerable {
    pub stacks: i32,
    pub ends: Frame,
    /// Who made the first stack.
    pub by: OperatorId,
}

/// A reaction, or a Breach, which has nothing from `scale` on but its effect.
#[derive(Clone, Copy, Default, Serialize)]
pub struct RunningStatus {
    pub level: i32,
    pub ends: Frame,
    pub by: OperatorId,
    /// What its operator makes of a reaction's effect: a factor.
    pub scale: f64,
    /// What it does to the enemy: Electrification and Breach add it to the damage taken, Corrosion has taken it from
    /// the resistance.
    pub effect: f64,
    /// Every second Combustion deals damage, up to the frame it ends on, and Corrosion's effect grows.
    pub next_tick: Frame,
    /// By how much more the tick after that is later: a hold that begins between the two.
    pub then_later: Frame,
    /// The ATK Combustion's next tick takes: its operator's as the tick before it landed.
    pub atk: AtkOfThen,
}

impl RunningStatus {
    /// Lets Corrosion grow up to a frame. What it took over from another may be above its own limit, and stays.
    fn grow(&mut self, model: &Model, until: Frame) {
        let corroded = model.operators[self.by.0].status_effects.corroded.of(self.level);
        let most = self.effect.max(corroded.most * self.scale);
        while self.next_tick <= until {
            self.next_tick += SECOND + take(&mut self.then_later);
            self.effect = most.min(self.effect + corroded.each_second * self.scale);
        }
    }
}

#[derive(Clone, Default, Serialize)]
pub struct Statuses {
    infliction: Option<Infliction>,
    vulnerable: Option<Vulnerable>,
    /// By reaction.
    reactions: [Option<RunningStatus>; 4],
    breach: Option<RunningStatus>,
    /// By operator: when the last of their controls that stop the enemy ends.
    frozen_until: [Frame; MOST_OPERATORS],
}

impl Statuses {
    pub fn infliction(&self, now: Frame) -> Option<Infliction> {
        self.infliction.filter(|x| x.ends > now)
    }

    /// When the next of them ends.
    pub fn next_end(&self, now: Frame) -> Frame {
        let running = self.reactions.iter().chain([&self.breach]).flatten().map(|x| x.ends);
        let marks = [self.infliction.map(|x| x.ends), self.vulnerable.map(|x| x.ends)];
        next_after(now, running.chain(marks.into_iter().flatten()))
    }

    pub fn set_infliction(&mut self, new: Infliction) {
        self.infliction = Some(new);
    }

    pub fn take_infliction(&mut self) {
        self.infliction = None;
    }

    pub fn vulnerable(&self, now: Frame) -> Option<Vulnerable> {
        self.vulnerable.filter(|x| x.ends > now)
    }

    pub fn vulnerable_stacks(&self, now: Frame) -> i32 {
        self.vulnerable(now).map_or(0, |x| x.stacks)
    }

    pub fn set_vulnerable(&mut self, new: Vulnerable) {
        self.vulnerable = Some(new);
    }

    pub fn end_vulnerable(&mut self) {
        self.vulnerable = None;
    }

    pub fn reaction(&self, reaction: Reaction, now: Frame) -> Option<RunningStatus> {
        self.reactions[reaction as usize].filter(|x| x.ends > now)
    }

    /// The resistance Corrosion has taken from the enemy.
    pub fn corroded(&self, model: &Model, now: Frame) -> f64 {
        let Some(mut corrosion) = self.reaction(Reaction::Corrosion, now) else { return 0.0 };
        corrosion.grow(model, now);
        corrosion.effect
    }

    /// Puts another in its place, or none; the one that was there.
    pub fn put_reaction(&mut self, reaction: Reaction, new: Option<RunningStatus>) -> Option<RunningStatus> {
        std::mem::replace(&mut self.reactions[reaction as usize], new)
    }

    pub fn breach(&self, now: Frame) -> Option<RunningStatus> {
        self.breach.filter(|x| x.ends > now)
    }

    pub fn put_breach(&mut self, new: Option<RunningStatus>) -> Option<RunningStatus> {
        std::mem::replace(&mut self.breach, new)
    }

    /// What the enemy's statuses change of a hit's zones; `arts`: the hit is of an Arts element.
    pub fn raise(&self, model: &Model, arts: bool, now: Frame, zones: &mut Zones) {
        let (by, raising) = if arts {
            (Raiser::Electrification, self.reaction(Reaction::Electrification, now))
        } else {
            (Raiser::Breach, self.breach(now))
        };
        let taken = raising.map_or(0.0, |x| x.effect);
        if taken > 0.0 {
            zones.add(by, Zone::DamageTaken, taken);
        }
        let corroded = self.corroded(model, now);
        if corroded > 0.0 {
            zones.add(Raiser::Corrosion, Zone::Resistance, corroded);
        }
    }

    /// The Combustion whose tick is still to land.
    pub fn burning(&self) -> Option<RunningStatus> {
        self.reactions[Reaction::Combustion as usize].filter(|x| x.next_tick <= x.ends)
    }

    pub fn pass_combustion_tick(&mut self) {
        self.reactions[Reaction::Combustion as usize].iter_mut().for_each(|x| x.next_tick += SECOND);
    }

    pub fn set_combustion_atk(&mut self, atk: AtkOfThen) {
        self.reactions[Reaction::Combustion as usize].iter_mut().for_each(|x| x.atk = atk);
    }

    /// The enemy's clock stands still; reactions run on through a freeze.
    pub fn hold(&mut self, model: &Model, now: Frame, hold: Hold, by_freeze: bool) {
        self.infliction.iter_mut().for_each(|x| hold.delays(&mut x.ends));
        self.vulnerable.iter_mut().for_each(|x| hold.delays(&mut x.ends));
        self.breach.iter_mut().for_each(|x| hold.delays(&mut x.ends));
        self.frozen_until.iter_mut().for_each(|x| hold.delays(x));
        if !by_freeze {
            if let Some(corrosion) = &mut self.reactions[Reaction::Corrosion as usize] {
                corrosion.grow(model, now);
                corrosion.then_later += if corrosion.next_tick <= hold.start { hold.frames } else { 0 };
            }
            for reaction in self.reactions.iter_mut().flatten() {
                hold.delays(&mut reaction.ends);
                hold.delays(&mut reaction.next_tick);
            }
        }
    }

    /// How long the controls of these operators still stop the enemy.
    pub fn frozen_until(&self, counts: impl Fn(OperatorId) -> bool) -> Frame {
        let ends = self.frozen_until.iter().enumerate().filter(|(by, _)| counts(OperatorId(*by)));
        ends.map(|(_, ends)| *ends).max().unwrap_or(0)
    }

    pub fn freeze_until(&mut self, by: OperatorId, frame: Frame) {
        self.frozen_until[by.0] = frame;
    }
}
