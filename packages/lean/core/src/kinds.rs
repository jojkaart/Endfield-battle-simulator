//! The words both languages use, and one thing for each of them: by name, so that no order has to agree across the
//! border.

use serde::{Deserialize, Serialize};

/// A struct with one thing for each word of an enum.
macro_rules! one_for_each {
    ($By:ident, $Word:ident, $($field:ident $Variant:ident),+) => {
        #[derive(Deserialize)]
        #[serde(deny_unknown_fields, rename_all = "camelCase")]
        pub struct $By<T> {
            $($field: T),+
        }

        impl<T> $By<T> {
            pub fn of(&self, word: $Word) -> &T {
                match word {
                    $($Word::$Variant => &self.$field),+
                }
            }
        }
    };
}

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

one_for_each!(BySkillKind, SkillKind, basic Basic, battle Battle, combo Combo, ultimate Ultimate, none None);

/// The elements an infliction can have.
#[derive(Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Element {
    Fire,
    Pulse,
    Cryst,
    Natural,
}

one_for_each!(ByElement, Element, fire Fire, pulse Pulse, cryst Cryst, natural Natural);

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

one_for_each!(
    ByReaction,
    Reaction,
    combustion Combustion,
    electrification Electrification,
    solidification Solidification,
    corrosion Corrosion
);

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

one_for_each!(ByPhysical, Physical, lift Lift, knockdown Knockdown, crush Crush, breach Breach);

/// One for each level of a status, or number of stacks: from 1 up to 4.
#[derive(Deserialize)]
pub struct ByLevel<T>([T; 4]);

impl<T> ByLevel<T> {
    pub fn of(&self, level: i32) -> &T {
        &self.0[level as usize - 1]
    }
}
