//! A skill: what a press of it needs, its timeline and what it leaves of the basic attacks.

use super::SpGain;
use super::expressions::{Condition, Value};
use crate::ids::{BuffId, CurveId, HitId, OperatorId, SkillId, StackId, WindowId};
use crate::kinds::SkillKind;
use crate::time::Frame;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Skill {
    pub operator: OperatorId,
    pub kind: SkillKind,
    /// The attack a Staggered enemy can be finished with, once a Stagger.
    pub finisher: bool,
    /// When it is cast beside the operator's running skill, which goes on.
    pub beside: Condition,
    /// The player controls its operator from then on.
    pub takes_control: bool,
    pub sp_cost: Value,
    pub energy_cost: f64,
    /// What a press of it needs besides its costs; None: no press casts it.
    pub press: Option<Press>,
    /// A skill of a higher priority cuts one of a lower short on any frame.
    pub priority: i32,
    /// Frames on which it goes over into some skills.
    pub goes_over: Vec<GoesOver>,
    /// Frames that hold off skills of some kinds, whatever their priority.
    pub held_off: Vec<HeldOff>,
    /// What a cast puts on cooldown, itself and what shares it, with the frames from the cast to the cooldown's end.
    pub cooldowns: Vec<(SkillId, Frame)>,
    pub window: Option<WindowId>,
    pub duration: Frame,
    /// Until then only some skills can cut it short: the first of these frames that no jump skipped, else the last.
    pub exclusive: Vec<Frame>,
    pub hits: Vec<HitId>,
    /// What the cast takes of its operator's stacks, once its hits have been judged by them.
    pub uses: Vec<(StackId, f64)>,
    /// What the first of its hits to land gives.
    pub sp: Option<SpGain>,
    /// When the team gets ultimate energy for its SP; none: at the press.
    pub energy_comes: Vec<EnergyComes>,
    pub jumps: Vec<Jump>,
    pub ends: Vec<Frame>,
    pub slowdowns: Vec<Slowdown>,
    pub slows_as: SlowdownKind,
    /// How many frames an ultimate's cinematic takes; 0 for any other skill.
    pub show: Frame,
    /// On this frame the slow-downs end that a reset ends.
    pub resets: Option<Frame>,
    pub chain: Chain,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Press {
    pub available: Option<Condition>,
    /// Its button shows it only while its combo window is open.
    pub shown_by_window: bool,
    /// The buff behind the ring the game closes around its button.
    pub ring: Option<BuffId>,
    pub basic: Option<BasicAttack>,
}

/// Its place in the chain of basic attacks.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BasicAttack {
    First,
    Later,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct GoesOver {
    pub from: Frame,
    /// Its last frame.
    pub until: Frame,
    pub skills: Vec<SkillId>,
    /// Only while the skill is the chain's next step, whose condition was judged as this one started.
    pub as_next_step: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct HeldOff {
    pub from: Frame,
    pub until: Frame,
    pub kinds: Vec<SkillKind>,
    /// Only while the player controls the skill's operator.
    pub while_controlled: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EnergyComes {
    pub at: Frame,
    /// How much of it.
    pub share: f64,
    /// When it leaves the cast, whose end doesn't stop it from then on.
    pub leaves: Frame,
}

/// The skill goes on at another of its frames.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Jump {
    pub at: Frame,
    pub to: Frame,
    pub condition: Option<Condition>,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Slowdown {
    pub from: Frame,
    pub curve: CurveId,
    /// A skill's reset ends it.
    pub until_reset: bool,
}

#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SlowdownKind {
    Ultimate,
    Combo,
    Other,
}

/// What a cast leaves of its operator's chain of basic attacks.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Chain {
    /// The next steps, each in its window.
    Steps(Vec<ChainStep>),
    /// The step that was next, for so many frames.
    Kept(Frame),
    Over,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChainStep {
    pub skill: SkillId,
    /// Judged as the skill before it starts.
    pub condition: Option<Condition>,
    pub from: Frame,
    pub until: Frame,
    /// Until then the attack button doesn't start a new chain.
    pub holds_off_first: Frame,
}
