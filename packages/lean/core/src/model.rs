//! The compiled fight: everything a fight doesn't change, as packages/lean/src/compiler sends it. This is the one
//! description of what crosses between the two languages: a field missing here or there is refused when it is read.
//! An Option is None where a kit has none; everything already worked out from levels, gear and the enemy is.

mod effects;
mod expressions;
mod hits;
mod skills;

pub use effects::*;
pub use expressions::*;
pub use hits::*;
pub use skills::*;

use crate::ids::{BuffId, ClassId, CurveId, OperatorId, SkillId};
use crate::kinds::{Attack, ByElement, ByLevel, ByPhysical, ByReaction};
use crate::listeners::Listeners;
use crate::time::Frame;
use crate::zones::{Zone, Zones};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Model {
    pub fight_frames: Frame,
    /// The fight is over with the enemy's first Stagger, where that is sooner.
    pub ends_with_stagger: bool,
    /// Whom the player controls at the start.
    pub controlled: OperatorId,
    /// Frames between two chains of a teammate's own attacks.
    pub chain_pause: Frame,
    pub operators: Vec<Operator>,
    pub skills: Vec<Skill>,
    pub hits: Vec<Hit>,
    pub stacks: Vec<Stack>,
    pub buffs: Vec<Buff>,
    pub triggers: Vec<Trigger>,
    pub classes: Vec<DamageClass>,
    /// The scales of slow-downs, frame by frame: 1 is full speed. A hit-stop says itself how long it holds.
    pub curves: Vec<Vec<f64>>,
    pub windows: Vec<Window>,
    pub faster_cooldowns: Vec<FasterCooldowns>,
    pub listeners: Listeners,
    pub sp: SpRules,
    pub enemy: EnemyRules,
    pub links: LinkRules,
}

// Operators

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Operator {
    pub energy_max: f64,
    /// Ultimate energy for each natural SP the team spends.
    pub energy_per_sp: Value,
    /// Whose hits land first on one frame.
    pub order_in_frame: usize,
    /// Frames before a teammate attacks by itself: at the fight's start, and after a skill of its own.
    pub opening_delay: Frame,
    pub attack_delay: Frame,
    pub buttons: Buttons,
    /// Whose combo the shared key fires first, of two whose icons came up together.
    pub combo_rank: usize,
    pub status_hits: StatusHits,
    pub status_effects: StatusEffects,
}

/// The skills an operator's buttons can cast: the first that can be is.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Buttons {
    pub battle: Vec<SkillId>,
    pub combo: Vec<SkillId>,
    pub ultimate: Vec<SkillId>,
    /// The attack button, besides the next step of the chain: for a Staggered enemy, and to start a chain.
    pub finishers: Vec<SkillId>,
    pub first_attacks: Vec<SkillId>,
    /// Whether it is an attack that a battle skill or an ultimate brings.
    pub enhanced: Condition,
    /// What it is while such a buff is on, wherever the chain is.
    pub changed_attacks: Vec<(BuffId, SkillId)>,
}

/// The damage of the statuses an operator causes.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StatusHits {
    pub burst: ByElement<StatusHit>,
    pub reaction: ByReaction<ByLevel<StatusHit>>,
    pub combustion_tick: ByLevel<StatusHit>,
    pub physical: ByPhysical<ByLevel<StatusHit>>,
    pub shatter: ByLevel<StatusHit>,
    /// The Stagger they deal beside, before Arts Intensity.
    pub stagger: ByPhysical<Value>,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StatusHit {
    pub class: ClassId,
    pub strength: f64,
}

/// What the statuses an operator causes do to the enemy, by level and without Arts Intensity.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StatusEffects {
    /// Frames a reaction lasts.
    pub reaction_frames: ByReaction<ByLevel<Frame>>,
    /// What Electrification adds to the Arts damage taken.
    pub electrified: ByLevel<f64>,
    pub corroded: ByLevel<Corroded>,
    /// Frames a Breach lasts, and what it adds to the Physical damage taken.
    pub breach_frames: ByLevel<Frame>,
    pub breached: ByLevel<f64>,
}

/// The resistance Corrosion takes away.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Corroded {
    pub at_first: f64,
    pub each_second: f64,
    pub most: f64,
}

/// A combo window, with the skills it is for.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Window {
    pub operator: OperatorId,
    pub skills: Vec<SkillId>,
}

/// While a buff is on, each frame takes so many more off the cooldowns of some skills.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct FasterCooldowns {
    pub buff: BuffId,
    pub skills: Vec<SkillId>,
    pub by: Frame,
}

/// Hits that every modifier treats alike, with what each buff does to them.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DamageClass {
    pub operator: OperatorId,
    /// Of an Arts element, not Physical.
    pub arts: bool,
    /// A status's damage, or a hit's computed as one: Arts Intensity multiplies it.
    pub of_status: bool,
    /// Its zones without buffs.
    pub start: Zones,
    /// By buff; none where the operator doesn't have it.
    pub effects: Vec<Vec<Effect>>,
    /// What its operator adds to its damage bonus against a Staggered enemy.
    pub against_staggered: f64,
}

/// What a buff does to one zone.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Effect {
    pub zone: Zone,
    /// What it adds, times the buff's value where it has one.
    pub amount: f64,
    /// Judged at each landing, for whose damage it is.
    pub condition: Option<Condition>,
}

// The fight's rules in numbers

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SpRules {
    pub start: f64,
    pub max: f64,
    pub per_frame: f64,
    /// Frames without regeneration after SP is spent.
    pub pause: Frame,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EnemyRules {
    pub stagger_bar: f64,
    /// What no hit takes off the bar: where there is any, it breaks only when somebody saw it break.
    pub stagger_left: f64,
    /// The bar's height at each node.
    pub stagger_nodes: Vec<f64>,
    pub staggered_frames: Frame,
    /// How much more damage it takes while Staggered: 1 is twice as much.
    pub staggered_more_damage: f64,
    /// The stop when the bar breaks.
    pub break_curve: CurveId,
    /// Frames an infliction and Vulnerable last after the last stack.
    pub infliction_frames: Frame,
    pub vulnerable_frames: Frame,
    /// Frames before an Arts Burst lands.
    pub burst_delay: ByElement<Frame>,
    /// No control stops it.
    pub control_immune: bool,
    /// When it attacks by itself, and when it charges.
    pub rhythms: Vec<Rhythm>,
}

/// One of its skills at random, some time after the last.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Rhythm {
    /// The random numbers it takes.
    pub stream: u32,
    pub first: Gap,
    pub gap: Gap,
    pub skills: Vec<Vec<Blow>>,
}

/// A number of frames whose logarithm is normally distributed.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Gap {
    pub middle: f64,
    pub spread: f64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Blow {
    /// Its frame of the enemy's skill.
    pub at: Frame,
    pub attack: Attack,
}

/// The most Links that count for one cast.
pub const MOST_LINKS: usize = 4;

/// What a cast makes of the Links it takes, by how many.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct LinkRules {
    pub battle: ByLevel<f64>,
    pub ultimate: ByLevel<f64>,
    /// By operator: the buff that carries it for the cast's hits.
    pub buffs: Vec<BuffId>,
}
