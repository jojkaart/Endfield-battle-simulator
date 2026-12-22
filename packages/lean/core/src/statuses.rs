//! What the enemy suffers from: an infliction, Vulnerable, the Arts reactions, a freeze. A status that ran out is not
//! there for whoever asks; nothing has to take it off.

use crate::ids::OperatorId;
use crate::kinds::{Element, Reaction};
use crate::time::{Frame, Hold};
use serde::Serialize;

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

#[derive(Clone, Copy, Serialize)]
pub struct RunningReaction {
    pub level: i32,
    pub ends: Frame,
    pub by: OperatorId,
    /// What a kit makes of its effect: a factor.
    pub strength: f64,
}

/// Combustion's damage over time: a tick falls due up to the frame Combustion ends on.
#[derive(Clone, Copy, Serialize)]
pub struct Burning {
    pub next_tick: Frame,
    /// The ATK the next tick takes: its operator's as the tick before it landed.
    pub atk: f64,
}

#[derive(Clone, Default, Serialize)]
pub struct Statuses {
    infliction: Option<Infliction>,
    vulnerable: Option<Vulnerable>,
    /// By reaction.
    reactions: [Option<RunningReaction>; 4],
    burning: Option<Burning>,
    frozen_until: Frame,
}

impl Statuses {
    pub fn infliction(&self, now: Frame) -> Option<Infliction> {
        self.infliction.filter(|x| x.ends > now)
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

    pub fn reaction(&self, reaction: Reaction, now: Frame) -> Option<RunningReaction> {
        self.reactions[reaction as usize].filter(|x| x.ends > now)
    }

    pub fn set_reaction(&mut self, reaction: Reaction, new: RunningReaction) {
        self.reactions[reaction as usize] = Some(new);
    }

    pub fn end_reaction(&mut self, reaction: Reaction) {
        self.reactions[reaction as usize] = None;
    }

    pub fn burn(&mut self, new: Burning) {
        self.burning = Some(new);
    }

    /// The Combustion whose tick is the next to land, and its frame.
    pub fn next_combustion_tick(&self) -> Option<(Frame, RunningReaction, Burning)> {
        let combustion = self.reactions[Reaction::Combustion as usize]?;
        let burning = self.burning.filter(|x| x.next_tick <= combustion.ends)?;
        Some((burning.next_tick, combustion, burning))
    }

    pub fn pass_combustion_tick(&mut self, every: Frame) {
        self.burning.iter_mut().for_each(|x| x.next_tick += every);
    }

    pub fn set_combustion_atk(&mut self, atk: f64) {
        self.burning.iter_mut().for_each(|x| x.atk = atk);
    }

    /// The enemy's clock stands still; reactions run on through a freeze.
    pub fn hold(&mut self, hold: Hold, by_freeze: bool) {
        self.infliction.iter_mut().for_each(|x| hold.delays(&mut x.ends));
        self.vulnerable.iter_mut().for_each(|x| hold.delays(&mut x.ends));
        hold.delays(&mut self.frozen_until);
        if !by_freeze {
            self.reactions.iter_mut().flatten().for_each(|x| hold.delays(&mut x.ends));
            self.burning.iter_mut().for_each(|x| hold.delays(&mut x.next_tick));
        }
    }

    pub fn frozen_until(&self) -> Frame {
        self.frozen_until
    }

    pub fn freeze_until(&mut self, frame: Frame) {
        self.frozen_until = frame;
    }
}
