//! The words both languages use, and one thing for each of them: by name, so that no order has to agree across the
//! border.

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum SkillKind {
    Basic,
    Battle,
    Combo,
    Ultimate,
    /// A trigger's hit that counts as no skill's.
    None,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct BySkillKind<T> {
    basic: T,
    battle: T,
    combo: T,
    ultimate: T,
    none: T,
}

impl<T> BySkillKind<T> {
    pub fn of(&self, kind: SkillKind) -> &T {
        match kind {
            SkillKind::Basic => &self.basic,
            SkillKind::Battle => &self.battle,
            SkillKind::Combo => &self.combo,
            SkillKind::Ultimate => &self.ultimate,
            SkillKind::None => &self.none,
        }
    }
}

/// The elements an infliction can have.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Element {
    Fire,
    Pulse,
    Cryst,
    Natural,
}

/// Whose time something runs on.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Clock {
    /// What stops the enemy alone holds it too.
    Enemy,
    /// Its operator's.
    Own,
    /// Every stop holds it, its operator's own too.
    World,
}

/// What the enemy does by itself: a blow of an element or of none, or the start of a charge.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Attack {
    Arts(Element),
    Charge,
    Physical,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ByElement<T> {
    fire: T,
    pulse: T,
    cryst: T,
    natural: T,
}

impl<T> ByElement<T> {
    pub fn of(&self, element: Element) -> &T {
        match element {
            Element::Fire => &self.fire,
            Element::Pulse => &self.pulse,
            Element::Cryst => &self.cryst,
            Element::Natural => &self.natural,
        }
    }
}

/// What an infliction becomes when another element meets it.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Reaction {
    Combustion,
    Electrification,
    Solidification,
    Corrosion,
}

/// Each reaction and the element that makes it of another's infliction.
const MADE_BY: [(Reaction, Element); 4] = [
    (Reaction::Combustion, Element::Fire),
    (Reaction::Electrification, Element::Pulse),
    (Reaction::Solidification, Element::Cryst),
    (Reaction::Corrosion, Element::Natural),
];

impl Reaction {
    pub fn made_by(element: Element) -> Reaction {
        MADE_BY.iter().find(|made| made.1 == element).expect("an element without a reaction").0
    }

    pub fn element(self) -> Element {
        MADE_BY.iter().find(|made| made.0 == self).expect("a reaction without an element").1
    }
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ByReaction<T> {
    combustion: T,
    electrification: T,
    solidification: T,
    corrosion: T,
}

impl<T> ByReaction<T> {
    pub fn of(&self, reaction: Reaction) -> &T {
        match reaction {
            Reaction::Combustion => &self.combustion,
            Reaction::Electrification => &self.electrification,
            Reaction::Solidification => &self.solidification,
            Reaction::Corrosion => &self.corrosion,
        }
    }
}

/// The statuses a hit puts on a Vulnerable enemy.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Physical {
    Lift,
    Knockdown,
    Crush,
    Breach,
}

impl Physical {
    /// It uses up the stacks of Vulnerable for its level; the others add one.
    pub fn uses_up_vulnerable(self) -> bool {
        matches!(self, Physical::Crush | Physical::Breach)
    }

    /// Its own damage comes before that of the hit behind it.
    pub fn lands_first(self) -> bool {
        self != Physical::Breach
    }
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ByPhysical<T> {
    lift: T,
    knockdown: T,
    crush: T,
    breach: T,
}

impl<T> ByPhysical<T> {
    pub fn of(&self, status: Physical) -> &T {
        match status {
            Physical::Lift => &self.lift,
            Physical::Knockdown => &self.knockdown,
            Physical::Crush => &self.crush,
            Physical::Breach => &self.breach,
        }
    }
}

/// One for each level of a status, or number of stacks: from 1 up to 4.
#[derive(Deserialize)]
pub struct ByLevel<T>([T; 4]);

impl<T> ByLevel<T> {
    pub fn of(&self, level: i32) -> &T {
        &self.0[level as usize - 1]
    }
}
