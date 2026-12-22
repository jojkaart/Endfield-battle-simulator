//! The triggers that acted and can't again yet.

use crate::ids::{CastId, OperatorId, TriggerId};
use crate::time::{Frame, Hold};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct Waiting {
    pub trigger: TriggerId,
    pub until: Frame,
    pub on_world_clock: bool,
    /// Only for what this operator, or this cast, sets off.
    pub operator: Option<OperatorId>,
    pub cast: Option<CastId>,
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
        let concerned =
            |x: &Waiting| x.operator.is_none_or(|of| of == operator) && (x.cast.is_none() || x.cast == cast);
        !self.waiting.iter().any(|x| x.trigger == trigger && x.until > now && concerned(x))
    }

    pub fn start(&mut self, new: Waiting, now: Frame) {
        self.waiting.retain(|x| x.until > now);
        self.waiting.push(new);
    }

    /// The world's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.waiting.iter_mut().filter(|x| x.on_world_clock).for_each(|x| hold.delays(&mut x.until));
    }
}
