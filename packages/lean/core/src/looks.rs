//! What there is to see of a fight between two presses, for a report that asks for it: what is on, which icons are lit and
//! what the rules call for. Nothing here is part of the fight. What begins and ends between two looks isn't seen.

use crate::fight::Fight;
use crate::gates::{lit, older_icon};
use crate::ids::{BuffId, OperatorId};
use crate::kinds::{Element, Reaction, SkillKind};
use crate::model::Model;
use crate::noticing::Noticing;
use crate::rules::RuleList;
use serde::Serialize;

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Look {
    /// Each once, however many are on.
    buffs: Vec<BuffId>,
    infliction: Option<Element>,
    vulnerable: bool,
    reactions: Vec<Reaction>,
    breached: bool,
    staggered: bool,
    sp_full: bool,
    sp_regenerates: bool,
    /// Whose is lit up.
    ultimates: Vec<OperatorId>,
    /// Whose icon is lit up, and whose the shared key fires before it.
    combos: Vec<(OperatorId, Option<OperatorId>)>,
    /// The rules whose needs are there, and whether the player has noticed a call for their press.
    called_for: Vec<(usize, bool)>,
}

impl Look {
    pub fn at(model: &Model, list: &RuleList, fight: &Fight, noticing: &Noticing) -> Look {
        let now = fight.now;
        let mut buffs = Vec::new();
        for x in fight.buffs.all().iter().filter(|x| x.is_on(now)) {
            if !buffs.contains(&x.buff) {
                buffs.push(x.buff);
            }
        }
        let reactions =
            [Reaction::Combustion, Reaction::Corrosion, Reaction::Electrification, Reaction::Solidification];
        let operators = || (0..model.operators.len()).map(OperatorId);
        let combo = |operator| {
            let skill = lit(model, fight, operator, SkillKind::Combo)?;
            Some((operator, older_icon(model, fight, skill)))
        };
        let called_for = list.rules.iter().enumerate().filter(|(_, rule)| noticing.holds(rule, false));
        Look {
            buffs,
            infliction: fight.statuses.infliction(now).map(|x| x.element),
            vulnerable: fight.statuses.vulnerable(now).is_some(),
            reactions: reactions.into_iter().filter(|&x| fight.statuses.reaction(x, now).is_some()).collect(),
            breached: fight.statuses.breach(now).is_some(),
            staggered: fight.stagger.staggered(now),
            sp_full: fight.sp.enough(&model.sp, now, model.sp.max),
            sp_regenerates: fight.sp.regenerates(now),
            ultimates: operators().filter(|&x| lit(model, fight, x, SkillKind::Ultimate).is_some()).collect(),
            combos: operators().filter_map(combo).collect(),
            called_for: called_for.map(|(i, rule)| (i, noticing.is_noticed(list, rule.steps[0].press, now))).collect(),
        }
    }
}
