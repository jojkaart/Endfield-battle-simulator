//! A rule list as the compiler sends it (packages/lean/src/compiler/rules.ts): the things there are to notice, which of
//! them each rule needs, and what it presses.

use crate::ids::{OperatorId, SkillId};
use crate::kinds::SkillKind;
use crate::model::Condition;
use crate::time::Frame;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct RuleList {
    /// What the player presses first.
    pub opener: Vec<Step>,
    /// The first that may be followed is.
    pub rules: Vec<Rule>,
    /// What the rules read and the buttons they press, each once.
    pub things: Vec<Thing>,
    /// The presses the list names, each once.
    pub presses: Vec<Press>,
    /// By how many frames went by, the share of draws (0 to 1) that take no longer; after the last, all.
    pub delays: Vec<Vec<f64>>,
    pub final_strikes: Vec<SkillId>,
    pub missed_rings: Option<MissedRings>,
    /// Frames a step is waited for before it is given up.
    pub patience: Frame,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Rule {
    /// Everything of one of these.
    pub needs: Vec<Vec<Need>>,
    pub steps: Vec<Step>,
}

/// A thing that has to be so, or not.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Need {
    pub thing: usize,
    pub is: bool,
}

/// What the player notices by itself.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Thing {
    pub cue: Cue,
    /// From its change to the player's noticing it, and from when no combo is called for, if that is sooner; None: known
    /// at once.
    pub delays: Option<[usize; 2]>,
    /// The press whose button it is: looked at anew after each.
    pub button_of: Option<usize>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Press {
    /// The rules that begin with it.
    pub rules: Vec<usize>,
    /// The stream of draws, one a press, for what the waits since it seem to take.
    pub waits: u32,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Step {
    pub input: Input,
    pub press: usize,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Input {
    /// The attack button of the controlled operator.
    Attack,
    /// The same button, only while it is their finisher.
    Finisher,
    Button(Button),
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Button {
    pub operator: OperatorId,
    pub kind: SkillKind,
    /// Only while it shows one of these.
    pub shows: Option<Vec<SkillId>>,
}

impl Button {
    pub fn wants(&self, skill: SkillId) -> bool {
        self.shows.as_ref().is_none_or(|shows| shows.contains(&skill))
    }
}

/// The player doesn't wait for every ring.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct MissedRings {
    pub share: f64,
    /// By skill, its stream of draws, one a cast.
    pub streams: Vec<u32>,
}

/// As for a condition: what time alone can change has its moment in noticing.rs `next_change`.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Cue {
    /// The combo key fires this operator's.
    Combo(OperatorId),
    ComboCooled(OperatorId),
    /// The ultimate's gauge has at least this much.
    Energy {
        operator: OperatorId,
        amount: f64,
    },
    /// A condition as kits have them.
    Fight(Condition),
    /// A wait since a press that by the player's own count is over, or it was never pressed.
    Since {
        press: usize,
        delays: usize,
    },
    /// At least this much.
    Sp(f64),
    /// So many Final Strikes since a rule for the press was followed.
    FinalStrikes {
        press: usize,
        at_least: u32,
    },
    /// The Stagger bar is full by at least so many percent.
    StaggerBar(f64),
    /// The button is lit up, and shows what the step wants.
    Usable(Button),
}
