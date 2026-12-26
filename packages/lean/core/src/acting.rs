//! Who does what: each operator's running skill, how far it is, and the next step of their basic attacks.

use crate::ids::{CastId, OperatorId, SkillId};
use crate::model::{Chain, ChainStep, Model, Skill};
use crate::time::{Frame, Hold};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Serialize)]
pub struct Acting {
    pub skill: SkillId,
    pub cast: CastId,
    /// A teammate's own attack, which any skill of theirs can cut short.
    pub by_itself: bool,
    /// Its path was seen.
    pub keeps_to_path: bool,
    /// The frame of the skill a hit that was seen leaves it: it came to that one, whatever cuts it short.
    seen_to: Option<Frame>,
    /// The frame it began, later by what held its operator's clock.
    started: Frame,
    /// The end of its last hit-stop: only an ultimate cuts one short.
    stopped_until: Frame,
    jumps: [Option<JumpTaken>; MOST_JUMPS],
}

/// The most jumps a skill can have.
pub const MOST_JUMPS: usize = 3;

#[derive(Clone, Copy, Serialize)]
struct JumpTaken {
    /// The frame of the jump, later by what held the operator's clock since, as `started` is: how long ago it was. In a
    /// stop it can lie ahead, and says nothing about whether the jump was taken.
    on: Frame,
    skipped: Skip,
}

/// A jump from one frame of a skill to another: those between are skipped.
#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Skip {
    pub from: Frame,
    pub to: Frame,
}

/// The jumps a cast takes. `seen`: in a fight somebody watched, so no trigger changes them.
#[derive(Clone, Copy)]
pub struct Path {
    pub jumps: [Option<Skip>; MOST_JUMPS],
    pub seen: bool,
}

impl Skip {
    pub fn length(&self) -> Frame {
        self.to - self.from
    }

    fn passes(&self, frame: Frame) -> bool {
        frame > self.from && frame < self.to
    }
}

impl Acting {
    pub fn new(skill: SkillId, cast: CastId, now: Frame, by_itself: bool, keeps_to_path: bool) -> Acting {
        let jumps = [None; MOST_JUMPS];
        Acting { skill, cast, by_itself, keeps_to_path, seen_to: None, started: now, stopped_until: now, jumps }
    }

    /// Until when it would have done, as fast as it goes now, all it was seen to come to.
    pub fn seen_until(&self) -> Option<Frame> {
        self.seen_to.map(|frame| self.frame_of(frame))
    }

    pub fn in_hit_stop(&self, now: Frame) -> bool {
        now < self.stopped_until
    }

    /// When the skill reaches one of its frames: one it skips, when it skips it.
    pub fn frame_of(&self, skill_frame: Frame) -> Frame {
        let mut frame = self.started + skill_frame;
        for jump in self.jumps.iter().flatten().filter(|jump| skill_frame > jump.skipped.from) {
            if jump.skipped.passes(skill_frame) {
                return jump.on;
            }
            frame -= jump.skipped.length();
        }
        frame
    }

    /// The first frame of the skill from this one on that is played: one skipped, where its jump lands.
    pub fn first_played(&self, skill_frame: Frame) -> Frame {
        let landing = self.jumps.iter().flatten().find(|jump| jump.skipped.passes(skill_frame));
        landing.map_or(skill_frame, |jump| jump.skipped.to)
    }

    /// How far it is by its operator's clock, which a stop has moved by all it takes at once: the frame it is really on
    /// is `Fight::skill_frame`.
    pub fn skill_frame(&self, now: Frame) -> Frame {
        let taken = self.jumps.iter().flatten().filter(|jump| jump.on <= now);
        now - self.started + taken.map(|jump| jump.skipped.length()).sum::<Frame>()
    }

    pub fn over(&self, model: &Model) -> Frame {
        self.frame_of(model.skills[self.skill.0].duration)
    }

    /// When it comes to the frame from which any skill can cut it short, or came to it, by its operator's clock.
    pub fn free_from(&self, model: &Model) -> Frame {
        self.frame_of(self.free_at(model))
    }

    /// The frame of the skill from which any other can cut it short.
    pub fn free_at(&self, model: &Model) -> Frame {
        let skill = &model.skills[self.skill.0];
        let skipped = |mark: Frame| self.jumps.iter().flatten().any(|jump| jump.skipped.passes(mark));
        let marks = &skill.exclusive;
        let mark = marks.iter().find(|&&mark| !skipped(mark)).or(marks.last());
        skill.duration.min(*mark.expect("a skill nothing can cut short"))
    }
}

/// A step of the basic attacks that can come next, on frames of the fight.
#[derive(Clone, Copy, Serialize)]
pub struct NextStep {
    pub skill: SkillId,
    pub from: Frame,
    pub until: Frame,
    pub holds_off_first: Frame,
}

#[derive(Clone, Default, Serialize)]
struct OperatorActs {
    running: Option<Acting>,
    last_cast: Option<CastId>,
    chain: Vec<NextStep>,
}

#[derive(Clone, Serialize)]
pub struct Acts {
    operators: Vec<OperatorActs>,
    /// Whom the player controls.
    controlled: OperatorId,
}

impl Acts {
    pub fn new(model: &Model) -> Acts {
        Acts { operators: vec![OperatorActs::default(); model.operators.len()], controlled: model.controlled }
    }

    pub fn controlled(&self) -> OperatorId {
        self.controlled
    }

    pub fn control(&mut self, operator: OperatorId) {
        self.controlled = operator;
    }

    pub fn running(&self, operator: OperatorId) -> Option<&Acting> {
        self.operators[operator.0].running.as_ref()
    }

    /// When a cast is over; None: another skill has ended it.
    pub fn end_of(&self, model: &Model, cast: CastId) -> Option<Frame> {
        let running = self.operators.iter().filter_map(|x| x.running.as_ref());
        running.filter(|acting| acting.cast == cast).map(|acting| acting.over(model)).next()
    }

    /// The running cast, or the last one: its hits may still be on their way.
    pub fn last_cast(&self, operator: OperatorId) -> Option<CastId> {
        let acts = &self.operators[operator.0];
        acts.running.map(|acting| acting.cast).or(acts.last_cast)
    }

    pub fn next_steps(&self, operator: OperatorId) -> impl Iterator<Item = &NextStep> {
        self.operators[operator.0].chain.iter()
    }

    /// A cast beside the running skill leaves that running.
    pub fn cast_beside(&mut self, operator: OperatorId, cast: CastId) {
        self.operators[operator.0].last_cast = Some(cast);
    }

    pub fn start(&mut self, operator: OperatorId, new: Acting, next: Vec<NextStep>) {
        let acts = &mut self.operators[operator.0];
        acts.last_cast = Some(new.cast);
        acts.running = Some(new);
        acts.chain = next;
    }

    /// What can come next in the chain of basic attacks once a skill starts now.
    pub fn next_after(&self, skill: &Skill, now: Frame, open: impl Fn(&ChainStep) -> bool) -> Vec<NextStep> {
        let next = |step: &ChainStep| {
            let [from, until, holds_off_first] = [step.from, step.until, step.holds_off_first].map(|x| now + x);
            NextStep { skill: step.skill, from, until, holds_off_first }
        };
        match &skill.chain {
            Chain::Steps(steps) => steps.iter().filter(|step| open(step)).map(next).collect(),
            Chain::Kept(frames) => {
                let kept = self.next_steps(skill.operator).next().filter(|step| step.until >= now);
                let until = now + frames;
                kept.map(|step| NextStep { from: now, until, holds_off_first: until, ..*step }).into_iter().collect()
            }
            Chain::Over => Vec::new(),
        }
    }

    pub fn end(&mut self, operator: OperatorId) {
        self.operators[operator.0].running = None;
    }

    pub fn jump(&mut self, operator: OperatorId, now: Frame, skipped: Skip) {
        let running = self.operators[operator.0].running.as_mut().expect("a jump of an operator without a skill");
        let free = running.jumps.iter_mut().find(|jump| jump.is_none()).expect("too many jumps in a cast");
        *free = Some(JumpTaken { on: now, skipped });
    }

    /// The running skill was seen to come to one of its frames.
    pub fn saw(&mut self, operator: OperatorId, cast: CastId, skill_frame: Option<Frame>) {
        if let Some(acting) = self.operators[operator.0].running.as_mut().filter(|acting| acting.cast == cast) {
            acting.seen_to = skill_frame;
        }
    }

    /// The running skill was seen to come to its last frame.
    pub fn goes_on(&mut self, model: &Model, operator: OperatorId) {
        if let Some(acting) = self.operators[operator.0].running.as_mut() {
            acting.seen_to = Some(model.skills[acting.skill.0].duration);
        }
    }

    /// The running skill has a hit-stop; one it is in already may last longer.
    pub fn stop(&mut self, operator: OperatorId, until: Frame) {
        if let Some(acting) = &mut self.operators[operator.0].running {
            acting.stopped_until = acting.stopped_until.max(until);
        }
    }

    /// The operator's clock stands still.
    pub fn hold(&mut self, operator: OperatorId, hold: Hold) {
        let acts = &mut self.operators[operator.0];
        if let Some(acting) = &mut acts.running {
            acting.started += hold.frames;
            hold.delays(&mut acting.stopped_until);
            acting.jumps.iter_mut().flatten().for_each(|jump| jump.on += hold.frames);
        }
        for step in &mut acts.chain {
            hold.delays(&mut step.from);
            hold.delays(&mut step.until);
            hold.delays(&mut step.holds_off_first);
        }
    }
}
