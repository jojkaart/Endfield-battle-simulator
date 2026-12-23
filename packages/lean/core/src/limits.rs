//! The triggers that acted and can't again yet.

use crate::ids::{CastId, OperatorId, TriggerId};
use crate::model::Model;
use crate::time::{Frame, Hold};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct Waiting {
    pub trigger: TriggerId,
    pub until: Frame,
    pub on: What,
}

/// What a trigger that waits doesn't act on: anything, or what one operator or one cast sets off.
#[derive(Clone, Copy, PartialEq, Eq, Serialize)]
pub enum What {
    Anything,
    By(OperatorId),
    Of(CastId),
}

#[derive(Clone, Serialize)]
pub struct Limits {
    waiting: Vec<Waiting>,
}

impl Limits {
    pub fn new() -> Limits {
        Limits { waiting: Vec::with_capacity(64) }
    }

    /// Whether a trigger can act on what an operator, with this cast, set off.
    pub fn allow(&self, trigger: TriggerId, operator: OperatorId, cast: Option<CastId>, now: Frame) -> bool {
        let on = |what: What| what == What::Anything || what == What::By(operator) || Some(what) == cast.map(What::Of);
        !self.waiting.iter().any(|x| x.trigger == trigger && x.until > now && on(x.on))
    }

    pub fn start(&mut self, new: Waiting, now: Frame) {
        self.waiting.retain(|x| x.until > now);
        self.waiting.push(new);
    }

    /// The world's clock stands still.
    pub fn hold(&mut self, model: &Model, hold: Hold) {
        let with_the_world = |x: &Waiting| model.triggers[x.trigger.0].limits.iter().any(|limit| limit.on_world_clock);
        self.waiting.iter_mut().filter(|x| with_the_world(x)).for_each(|x| hold.delays(&mut x.until));
    }
}
