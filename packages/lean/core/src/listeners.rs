//! Who hears each event: part of the compiled fight, worked out for every event a fight can have.

use crate::ids::TriggerId;
use serde::Deserialize;

/// The triggers that hear each event, in the order they act; an `operator` is who caused it.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Listeners {
    /// By hit, then whether it crit.
    pub hit: Vec<[Vec<TriggerId>; 2]>,
    /// By skill.
    pub cast: Vec<Vec<TriggerId>>,
    /// By buff.
    pub buff_given: Vec<Vec<TriggerId>>,
    /// By buff, then whether it was used up.
    pub buff_ended: Vec<[Vec<TriggerId>; 2]>,
    pub buff_tick: Vec<Vec<TriggerId>>,
    /// By the gain's source.
    pub sp: Vec<Vec<TriggerId>>,
    /// By element, the stacks there are now (from 1), and operator.
    pub inflicted: [[Vec<Vec<TriggerId>>; 4]; 4],
    /// By element, then operator; the same for the next two.
    pub burst_applied: [Vec<Vec<TriggerId>>; 4],
    pub burst: [Vec<Vec<TriggerId>>; 4],
    pub consumed: [Vec<Vec<TriggerId>>; 4],
    /// By reaction, the element that was there, and operator.
    pub reaction: [[Vec<Vec<TriggerId>>; 4]; 4],
    /// By the stacks before, the stacks now, and operator.
    pub vulnerable: [[Vec<Vec<TriggerId>>; 5]; 5],
    /// By whether it was forced, then operator.
    pub lift: [Vec<Vec<TriggerId>>; 2],
    pub shatter: Vec<Vec<TriggerId>>,
    /// By control, then operator.
    pub control: Vec<Vec<Vec<TriggerId>>>,
    pub stagger_node: Vec<Vec<TriggerId>>,
    pub staggered: Vec<Vec<TriggerId>>,
}
