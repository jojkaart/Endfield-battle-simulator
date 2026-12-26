//! Who hears each event: part of the compiled fight, worked out for every event a fight can have.

use crate::ids::TriggerId;
use crate::kinds::{ByElement, ByLevel, ByPhysical, ByReaction, BySkillKind};
use serde::Deserialize;

/// The triggers that hear each event, in the order they act; an `operator` is who caused it.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Listeners {
    /// By hit, then whether it crit.
    pub hit: Vec<[Vec<TriggerId>; 2]>,
    /// By the class of a status's own damage that crit: the triggers on crits.
    pub status_crit: Vec<Vec<TriggerId>>,
    /// By skill, then whether it was cast beside another.
    pub cast: Vec<[Vec<TriggerId>; 2]>,
    /// By the operator whose combo it is.
    pub combo_cooldown_ended: Vec<Vec<TriggerId>>,
    pub fight_start: Vec<TriggerId>,
    pub enemy_charge: Vec<TriggerId>,
    /// By the operator attacked.
    pub attacked_with_arts: ByElement<Vec<Vec<TriggerId>>>,
    pub attacked_physically: Vec<Vec<TriggerId>>,
    /// By buff.
    pub buff_given: Vec<Vec<TriggerId>>,
    /// By buff, then whether it was used up.
    pub buff_ended: Vec<[Vec<TriggerId>; 2]>,
    pub buff_tick: Vec<Vec<TriggerId>>,
    /// By the kind of skill that heals, then who heals whom.
    pub heal: BySkillKind<Vec<Vec<Vec<TriggerId>>>>,
    /// By the gain's source.
    pub sp: Vec<Vec<TriggerId>>,
    /// By stack: those that wait for so many of it have the number in their condition.
    pub stack_changed: Vec<Vec<TriggerId>>,
    // The statuses, each by operator last.
    /// By the stacks there are now.
    pub inflicted: ByElement<ByLevel<Vec<Vec<TriggerId>>>>,
    pub burst_applied: ByElement<Vec<Vec<TriggerId>>>,
    pub burst: ByElement<Vec<Vec<TriggerId>>>,
    pub consumed: ByElement<Vec<Vec<TriggerId>>>,
    pub reaction_consumed: ByReaction<Vec<Vec<TriggerId>>>,
    pub reaction_forced: ByReaction<Vec<Vec<TriggerId>>>,
    /// By the element that was there.
    pub reaction_made: ByReaction<ByElement<Vec<Vec<TriggerId>>>>,
    /// By the stacks before, from none, and the stacks now.
    pub vulnerable: [ByLevel<Vec<Vec<TriggerId>>>; 5],
    pub physical: ByPhysical<Vec<Vec<TriggerId>>>,
    pub shatter: Vec<Vec<TriggerId>>,
    /// By control.
    pub control: Vec<Vec<Vec<TriggerId>>>,
    pub stagger_node: Vec<Vec<TriggerId>>,
    pub staggered: Vec<Vec<TriggerId>>,
}
