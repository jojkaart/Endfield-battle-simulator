//! What the compiled fight numbers, each kind of thing by a type of its own.

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Default, PartialEq, Eq, Deserialize, Serialize)]
pub struct OperatorId(pub usize);

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct SkillId(pub usize);

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct HitId(pub usize);

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct BuffId(pub usize);

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Deserialize, Serialize)]
pub struct TriggerId(pub usize);

/// Hits that every modifier treats alike: a damage class (model.rs `DamageClass`).
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct ClassId(pub usize);

/// What a kit counts for its operator.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct StackId(pub usize);

/// A combo window: an operator's, or one combo skill's own.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct WindowId(pub usize);

/// Buffs of which only the strongest counts.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct GroupId(pub usize);

/// A control status (Freeze, Stun…), numbered as the kits name them.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct ControlId(pub usize);

/// An SP gain's operator, kind and source: what a trigger can tell about it.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct SpSourceId(pub usize);

/// How a slow-down's scale runs, frame by frame.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
pub struct CurveId(pub usize);

/// A cast of the fight, numbered as they start.
#[derive(Clone, Copy, PartialEq, Eq, Serialize)]
pub struct CastId(pub usize);

/// The most a team has.
pub const MOST_OPERATORS: usize = 4;
