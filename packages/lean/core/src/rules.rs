//! A rule list as the compiler sends it (packages/lean/src/compiler/rules.ts), and whether a rule's cue is there:
//! what the player sees on the screen.

use crate::conditions::{Moment, met};
use crate::fight::Fight;
use crate::gates::{combo_lit, combo_next, ultimate_ready};
use crate::ids::{OperatorId, SkillId};
use crate::kinds::SkillKind;
use crate::model::{Condition, Model};
use crate::time::Frame;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct RuleList {
    /// What the player presses first.
    pub opener: Vec<Step>,
    /// The first whose cue is there and seen is followed.
    pub rules: Vec<Rule>,
    /// How many different presses the cues tell apart.
    pub presses: usize,
    pub player: PlayerRules,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Rule {
    /// The player sees this and presses a moment later.
    pub cue: Cue,
    /// What has to hold at the press besides: a combo whose icon is up may still be behind an older one.
    pub at_press: Option<Cue>,
    pub steps: Vec<Step>,
    /// Its stream of delays.
    pub stream: u32,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Step {
    pub input: Input,
    /// Its number among the presses the cues tell apart.
    pub press: usize,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Input {
    /// The attack button of the controlled operator.
    Attack,
    Button {
        operator: OperatorId,
        kind: SkillKind,
        /// Only while it shows one of these.
        shows: Option<Vec<SkillId>>,
    },
}

/// How quick the player is.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct PlayerRules {
    /// Frames from a cue to its press, on average, and the share of them it varies by.
    pub reaction: f64,
    pub varies: f64,
    /// Frames a step is waited for before it is given up.
    pub patience: Frame,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Cue {
    All(Vec<Cue>),
    Any(Vec<Cue>),
    Not(Box<Cue>),
    /// A condition as kits have them.
    Fight(Condition),
    Sp {
        at_least: Option<f64>,
        below: Option<f64>,
    },
    Staggered,
    ComboLit(OperatorId),
    ComboNext(OperatorId),
    UltimateReady(OperatorId),
    /// So many frames since a press, or it was never pressed.
    Since {
        press: usize,
        frames: Frame,
    },
}

/// `last`: the frame of each press so far.
pub fn seen(model: &Model, fight: &Fight, cue: &Cue, last: &[Option<Frame>]) -> bool {
    match cue {
        Cue::All(parts) => parts.iter().all(|part| seen(model, fight, part, last)),
        Cue::Any(parts) => parts.iter().any(|part| seen(model, fight, part, last)),
        Cue::Not(part) => !seen(model, fight, part, last),
        Cue::Fight(condition) => met(fight, Some(condition), Moment::with_count(1)),
        Cue::Sp { at_least, below } => {
            let enough = |sp: f64| fight.sp.enough(&model.sp, fight.now, sp);
            at_least.is_none_or(enough) && below.is_none_or(|sp| !enough(sp))
        }
        Cue::Staggered => fight.stagger.staggered(fight.now),
        Cue::ComboLit(operator) => combo_lit(model, fight, *operator),
        Cue::ComboNext(operator) => combo_next(model, fight, *operator),
        Cue::UltimateReady(operator) => ultimate_ready(model, fight, *operator),
        Cue::Since { press, frames } => last[*press].is_none_or(|frame| fight.now - frame >= *frames),
    }
}
