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
    /// Cast beside the operator's running skill, which goes on.
    pub beside: bool,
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
    /// Frames that hold off every skill.
    pub held_off: Vec<HeldOff>,
    /// Frames from the cast to the end of its cooldown.
    pub cooldown: Option<Frame>,
    pub window: Option<WindowId>,
    pub duration: Frame,
    /// Until this frame only some skills can cut it short, or until the mark, if a jump didn't skip that.
    pub exclusive: Frame,
    pub exclusive_mark: Option<Frame>,
    pub hits: Vec<HitId>,
    /// What the cast takes of its operator's stacks, once its hits have been judged by them.
    pub uses: Vec<(StackId, f64)>,
    /// What the first of its hits to land gives.
    pub sp: Option<SpGain>,
    /// When the team gets ultimate energy for its SP; none: at the press.
    pub energy_comes: Vec<EnergyComes>,
    pub jumps: Vec<Jump>,
    pub ends: Vec<Frame>,
    /// The slow-downs of each path. A path is one number, so that a cast finds what it slows without working it out:
    /// the sum of the jumps it takes, the first of `jumps` counting 1, the next 2, then 4.
    pub slowdowns: Vec<Vec<Slowdown>>,
    pub slows_as: SlowdownKind,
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
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct HeldOff {
    pub from: Frame,
    pub until: Frame,
    pub but_ultimates: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EnergyComes {
    pub at: Frame,
    /// How much of it.
    pub share: f64,
    /// It comes even when the cast is cut short before.
    pub detached: bool,
}

/// The skill goes on at another of its frames.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Jump {
    pub at: Frame,
    pub to: Frame,
    pub condition: Option<Condition>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Slowdown {
    pub from: Frame,
    pub curve: CurveId,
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
    pub from: Frame,
    pub until: Frame,
    /// Until then the attack button doesn't start a new chain.
    pub holds_off_first: Frame,
}
