//! A rule list as the compiler sends it (packages/lean/src/compiler/rules.ts), and whether a rule's cue is there:
//! what the player sees on the screen.

use crate::conditions::{Moment, met};
use crate::fight::Fight;
use crate::gates::{combo_cooled, combo_lit, combo_next, ultimate_ready};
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
    ComboCooled(OperatorId),
    ComboLit(OperatorId),
    ComboNext(OperatorId),
    /// At least this share of the ultimate's gauge is full.
    Energy {
        operator: OperatorId,
        share: f64,
    },
    /// A condition as kits have them.
    Fight(Condition),
    Not(Box<Cue>),
    /// So many frames since a press, or it was never pressed.
    Since {
        press: usize,
        frames: Frame,
    },
    /// At least this much.
    Sp(f64),
    /// The Stagger bar is full by at least so many percent.
    StaggerBar(f64),
    Staggered,
    UltimateReady(OperatorId),
}

/// `last`: the frame of each press so far.
pub fn seen(model: &Model, fight: &Fight, cue: &Cue, last: &[Option<Frame>]) -> bool {
    match cue {
        Cue::All(parts) => parts.iter().all(|part| seen(model, fight, part, last)),
        Cue::Any(parts) => parts.iter().any(|part| seen(model, fight, part, last)),
        Cue::ComboCooled(operator) => combo_cooled(model, fight, *operator),
        Cue::ComboLit(operator) => combo_lit(model, fight, *operator),
        Cue::ComboNext(operator) => combo_next(model, fight, *operator),
        Cue::Energy { operator, share } => {
            fight.energy.enough(*operator, share * model.operators[operator.0].energy_max)
        }
        Cue::Fight(condition) => met(fight, Some(condition), Moment::with_count(1)),
        Cue::Not(part) => !seen(model, fight, part, last),
        Cue::Since { press, frames } => last[*press].is_none_or(|frame| fight.now - frame >= *frames),
        Cue::Sp(amount) => fight.sp.enough(&model.sp, fight.now, *amount),
        Cue::StaggerBar(percent) => fight.stagger.filled(&model.enemy) >= *percent,
        Cue::Staggered => fight.stagger.staggered(fight.now),
        Cue::UltimateReady(operator) => ultimate_ready(model, fight, *operator),
    }
}
