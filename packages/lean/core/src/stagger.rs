//! The enemy's Stagger bar.

use crate::model::EnemyRules;
use crate::time::{Frame, Hold, NEVER, next_after};
use serde::Serialize;

#[derive(Clone, Serialize)]
pub struct Stagger {
    /// What is left of it.
    bar: f64,
    /// The end of the Stagger it broke into; the bar is full again after it.
    staggered_until: Option<Frame>,
    /// Each Stagger can be finished once.
    finished: bool,
    /// Somebody watches the fight and says when the bar breaks and is full again: no hit empties it.
    watched: bool,
}

/// What a hit did to the bar.
pub struct Blow {
    pub nodes: usize,
    pub taken: f64,
    pub broke: bool,
}

impl Stagger {
    pub fn new(rules: &EnemyRules) -> Stagger {
        Stagger { bar: rules.stagger_bar, staggered_until: None, finished: false, watched: false }
    }

    pub fn watch(&mut self) {
        self.watched = true;
    }

    /// The bar was seen to break, and the Stagger lasts until it is seen to be over.
    pub fn break_down(&mut self) {
        self.bar = 0.0;
        self.finished = false;
        self.staggered_until = Some(NEVER);
    }

    /// The bar is full.
    pub fn calm(&mut self, rules: &EnemyRules) {
        self.bar = rules.stagger_bar;
        self.staggered_until = None;
    }

    pub fn staggered(&self, now: Frame) -> bool {
        self.staggered_until.is_some_and(|end| end > now)
    }

    pub fn next_end(&self, now: Frame) -> Frame {
        next_after(now, self.staggered_until)
    }

    /// How full the game shows the bar, in percent: exact at whole ones, which rule lists name. It stays full after a
    /// Stagger until the next blow, which is a doubt (docs/design/lean-core.md).
    pub fn filled(&self, rules: &EnemyRules) -> f64 {
        100.0 * (rules.stagger_bar - self.bar) / rules.stagger_bar
    }

    pub fn can_be_finished(&self, now: Frame) -> bool {
        self.staggered(now) && !self.finished
    }

    pub fn finish(&mut self) {
        self.finished = true;
    }

    /// Takes a hit's Stagger off the bar; a Staggered enemy takes none.
    pub fn take(&mut self, rules: &EnemyRules, now: Frame, amount: f64) -> Blow {
        if amount <= 0.0 || self.staggered(now) {
            return Blow { nodes: 0, taken: 0.0, broke: false };
        }
        let before = if self.staggered_until.is_some() { rules.stagger_bar } else { self.bar };
        self.bar = (before - amount).max(0.0);
        self.finished = false;
        let broke = self.bar == 0.0 && !self.watched;
        self.staggered_until = broke.then_some(now + rules.staggered_frames);
        let passed = rules.stagger_nodes.iter().filter(|&&node| before > node && self.bar <= node);
        Blow { nodes: passed.count(), taken: before - self.bar, broke }
    }

    /// The enemy's clock stands still.
    pub fn hold(&mut self, hold: Hold) {
        self.staggered_until.iter_mut().for_each(|end| hold.delays(end));
    }
}
