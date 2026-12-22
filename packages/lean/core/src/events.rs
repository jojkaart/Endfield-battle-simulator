//! What happens in a fight that triggers can hear: one queue of events, and who hears each.

use crate::ids::{BuffId, CastId, ControlId, HitId, OperatorId, SkillId, SpSourceId, TriggerId};
use crate::model::{Element, Model, Reaction, SkillKind};
use crate::time::Frame;
use serde::Serialize;
use std::ops::Range;

#[derive(Clone, Copy, Serialize)]
pub struct Event {
    /// Who caused it; the owner of a buff.
    pub operator: OperatorId,
    /// What a kit's "count" reads: a cast's from its combo window, a status's stacks or level, else 1.
    pub count: i32,
    pub what: Happened,
}

#[derive(Clone, Copy, Serialize)]
pub enum Happened {
    Hit { hit: HitId, crit: bool },
    Cast { skill: SkillId, cast: CastId },
    BuffGiven(BuffId),
    BuffEnded { buff: BuffId, used_up: bool, recorded: f64 },
    BuffTick { buff: BuffId, at_its_start: bool, atk_of_last_tick: f64 },
    Sp(SpSourceId),
    Inflicted(Element),
    BurstApplied(Element),
    Burst(Element),
    InflictionConsumed(Element),
    Reaction { reaction: Reaction, met: Element },
    Vulnerable { before: i32 },
    Lift { forced: bool },
    Shatter,
    Control { control: ControlId, freezes: Option<Frame> },
    StaggerNode,
    Staggered,
}

impl Happened {
    pub fn cast(&self) -> Option<CastId> {
        if let Happened::Cast { cast, .. } = self { Some(*cast) } else { None }
    }

    pub fn reaction(&self) -> Option<Reaction> {
        if let Happened::Reaction { reaction, .. } = self { Some(*reaction) } else { None }
    }
}

/// The skill that set something off: a landing's or a cast's triggers know whose it is and which kind.
#[derive(Clone, Copy, Serialize)]
pub struct Origin {
    pub operator: OperatorId,
    pub kind: SkillKind,
}

/// The events not heard yet. Whoever adds some has them heard and takes them off again, so a rule that runs inside
/// another adds its own behind the other's.
#[derive(Clone, Default, Serialize)]
pub struct Events {
    queue: Vec<Event>,
}

/// More events at once than any kit sets off: triggers that set each other off without an end.
const TOO_MANY: usize = 4096;

impl Events {
    pub fn add(&mut self, operator: OperatorId, count: i32, what: Happened) {
        assert!(self.queue.len() < TOO_MANY, "triggers set each other off without an end");
        self.queue.push(Event { operator, count, what });
    }

    /// Where the next event goes.
    pub fn end(&self) -> usize {
        self.queue.len()
    }

    /// The events added since `from`.
    pub fn since(&self, from: usize) -> Range<usize> {
        from..self.queue.len()
    }

    pub fn at(&self, index: usize) -> Event {
        self.queue[index]
    }

    pub fn forget_from(&mut self, from: usize) {
        self.queue.truncate(from);
    }
}

/// The triggers that hear an event, in the order they act.
pub fn listeners<'a>(model: &'a Model, event: &Event) -> &'a [TriggerId] {
    let heard = &model.listeners;
    let by = event.operator.0;
    match event.what {
        Happened::Hit { hit, crit } => &heard.hit[hit.0][usize::from(crit)],
        Happened::Cast { skill, .. } => &heard.cast[skill.0],
        Happened::BuffGiven(buff) => &heard.buff_given[buff.0],
        Happened::BuffEnded { buff, used_up, .. } => &heard.buff_ended[buff.0][usize::from(used_up)],
        Happened::BuffTick { buff, .. } => &heard.buff_tick[buff.0],
        Happened::Sp(source) => &heard.sp[source.0],
        Happened::Inflicted(element) => &heard.inflicted[element as usize][event.count as usize - 1][by],
        Happened::BurstApplied(element) => &heard.burst_applied[element as usize][by],
        Happened::Burst(element) => &heard.burst[element as usize][by],
        Happened::InflictionConsumed(element) => &heard.consumed[element as usize][by],
        Happened::Reaction { reaction, met } => &heard.reaction[reaction as usize][met as usize][by],
        Happened::Vulnerable { before } => &heard.vulnerable[before as usize][event.count as usize][by],
        Happened::Lift { forced } => &heard.lift[usize::from(forced)][by],
        Happened::Shatter => &heard.shatter[by],
        Happened::Control { control, .. } => &heard.control[control.0][by],
        Happened::StaggerNode => &heard.stagger_node[by],
        Happened::Staggered => &heard.staggered[by],
    }
}
