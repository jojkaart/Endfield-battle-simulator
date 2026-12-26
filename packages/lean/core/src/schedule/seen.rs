//! The hits of a watched fight whose frame is known (watched.rs).

use super::{Coming, Entry, OfCast, Schedule, Step};
use crate::ids::{CastId, HitId, TriggerId};
use crate::model::{Deed, Model};
use crate::time::Frame;
use serde::{Deserialize, Serialize};

/// What a watched fight says of a hit whose frame it knows: nothing moves it from there or keeps it from coming.
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Seen {
    /// None: chance decides.
    pub crit: Option<bool>,
    /// Its place among the hits of its frame, where that is known.
    pub place: Option<usize>,
    /// The frame of its damage, for one whose damage comes later.
    pub damage: Option<Frame>,
}

/// A hit of a cast on the frame it was seen.
#[derive(Clone, Copy, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SeenHit {
    pub hit: HitId,
    /// Of the landings that hit has in the cast, by their time.
    pub nth: usize,
    pub frame: Frame,
    pub seen: Seen,
}

impl Schedule {
    /// Puts hits of a cast that has just begun on the frames they were seen. One that depends on what the cast found is
    /// none of it where it found something else. If any was seen, how far the cast has come at least: to the frame of
    /// the skill after the last of them left it, on which a kit has what a hit sets off do it.
    pub fn put(&mut self, cast: CastId, now: Frame, hits: &[SeenHit]) -> Option<Frame> {
        let mut last = None;
        // Which each is, before any is moved.
        let found: Vec<_> = hits.iter().filter_map(|hit| Some((self.number_of(cast, hit)?, hit))).collect();
        for (number, SeenHit { frame, seen, .. }) in found {
            assert!(*frame >= now, "a hit is seen on frame {frame}, before its cast on {now}");
            let entry = self.entries.iter_mut().find(|x| x.number == number).expect("a hit found before");
            if let Coming::Hit(coming) = &mut entry.due.what {
                coming.seen = Some(*seen);
            }
            entry.due.frame = *frame;
            last = last.max(entry.due.cast.map(|of| of.leaves - now + 1));
            entry.due.cast = Some(OfCast { cast, leaves: now });
            entry.order = seen.place.unwrap_or(entry.order);
        }
        self.sort();
        last
    }

    /// Of these hits those that nobody saw never come.
    pub fn miss(&mut self, hits: &[HitId]) {
        let is = |x: &Entry| matches!(&x.due.what, Coming::Hit(coming) if hits.contains(&coming.hit));
        self.entries.retain(|x| !is(x) || x.seen().is_some());
    }

    /// What a trigger was to do up to a frame doesn't come.
    pub fn undo(&mut self, of: TriggerId, until: Frame) {
        let is = |x: &Entry| matches!(x.due.what, Coming::Actions { trigger, .. } if trigger == of);
        self.entries.retain(|x| !is(x) || x.due.frame > until);
    }

    /// What a cast cut short was seen to come to doesn't stop the operator or cast another skill: they are at the next.
    pub fn let_go(&mut self, model: &Model, cast: CastId, now: Frame) {
        let of_the_skill = |x: &Entry| {
            let Coming::Actions { trigger, .. } = x.due.what else { return false };
            let actions = &model.triggers[trigger.0].actions;
            actions.iter().any(|action| matches!(action.what, Deed::HitStop(_) | Deed::Cast(_)))
        };
        self.entries.retain(|x| !of_the_skill(x) || x.of_cast(cast).is_none_or(|of| of.leaves <= now));
    }

    /// The hit of a cast that was seen: one on frames the cast skips is the one that comes at the same moment after the
    /// jump.
    fn number_of(&self, cast: CastId, seen: &SeenHit) -> Option<usize> {
        let hits = || self.entries.iter().rev().filter(|x| x.step == Step::Hit && x.of_cast(cast).is_some());
        let is = |x: &&Entry| matches!(x.due.what, Coming::Hit(coming) if coming.hit == seen.hit);
        let named = hits().filter(is).nth(seen.nth)?;
        let leaves = named.due.cast?.leaves;
        let mut jumps = self.of_cast(cast).filter_map(|(_, due)| {
            let Coming::Jump(skip) = due.what else { return None };
            (due.frame < leaves && leaves < due.frame + skip.length()).then_some(skip.length())
        });
        let Some(length) = jumps.next() else { return Some(named.number) };
        Some(hits().find(|x| x.due.frame == named.due.frame + length).unwrap_or(named).number)
    }
}
