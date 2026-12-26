//! What is still to come: hits on their way, delayed actions, a skill's jumps and end, teammates' next attacks.

use crate::acting::Skip;
use crate::events::{Event, Happened, Origin};
use crate::ids::{BuffId, CastId, HitId, OperatorId, SkillId, TriggerId};
use crate::kinds::{Clock, Element, SkillKind};
use crate::model::{Model, Slowdown, SlowdownKind};
use crate::time::{Frame, Hold};
use crate::zones::AtkOfThen;
use serde::Serialize;
use std::cmp::Reverse;

mod seen;

pub use seen::{Seen, SeenHit};

/// The order of what falls on one frame. The logs settle it (docs/design/lean-core.md, "Settled rules").
#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub enum Step {
    SlowDown,
    Burst,
    CombustionTick,
    BuffEnd,
    Action,
    Energy,
    EnemyAttack,
    BuffTick,
    Hit,
    ActionAfterHits,
    SkillPath,
    TeammateAttack,
    ComboCooldownEnd,
}

/// Something to come, on its operator's clock: what holds that clock moves it.
#[derive(Clone, Copy, Serialize)]
pub struct Due {
    pub frame: Frame,
    pub clock: OperatorId,
    pub cast: Option<OfCast>,
    pub what: Coming,
}

/// The cast something belongs to: it goes when the cast is cut short before the frame it leaves it (a projectile's
/// launch; its own frame for what never does).
#[derive(Clone, Copy, Serialize)]
pub struct OfCast {
    pub cast: CastId,
    pub leaves: Frame,
}

#[derive(Clone, Copy, Serialize)]
pub enum Coming {
    /// Of a cast, later than its start: only then it's known that the cast comes to it, and what it holds.
    SlowDown {
        #[serde(skip)]
        slowdown: Slowdown,
        #[serde(skip)]
        kind: SlowdownKind,
    },
    /// `kind`: of the skill whose infliction made it.
    Burst {
        element: Element,
        kind: SkillKind,
    },
    Actions {
        trigger: TriggerId,
        event: Event,
        by: Option<Origin>,
        awaited: bool,
        after_hits: bool,
    },
    Energy {
        to: OperatorId,
        amount: f64,
    },
    Hit(ComingHit),
    /// The cast goes on at another of its frames.
    Jump(Skip),
    End,
    TeammateAttack(AttackAfter),
    /// Of its operator's combos. It moves with the cooldown (giving.rs `move_combo_cooldown_end`).
    ComboCooldownEnd,
}

#[derive(Clone, Copy, Serialize)]
pub struct ComingHit {
    pub hit: HitId,
    /// None: a trigger's.
    pub cast: Option<CastId>,
    /// Whom the player controlled as that cast began.
    pub controlled: Option<OperatorId>,
    /// What a kit's "count" reads: the combo window's.
    pub count: i32,
    /// The first of its cast to land: it brings the SP the skill gives.
    pub brings_sp_of: Option<SkillId>,
    pub read: Read,
    /// A buff's tick at its very start isn't raised by that buff, given at this frame.
    pub not_raised_by: Option<(BuffId, Frame)>,
    pub seen: Option<Seen>,
}

/// What a hit's trigger read at its event, or its combo of its window.
#[derive(Clone, Copy, Serialize)]
pub enum Read {
    Nothing,
    /// The whole damage of a fixed hit.
    Damage(f64),
    /// The ATK of the tick before.
    Atk(AtkOfThen),
    /// The infliction stacks the landing used up whose damage this is.
    Consumed(i32),
    /// What opened the combo's window.
    Opener(Happened),
}

/// What a teammate's next attack by itself comes after.
#[derive(Clone, Copy, PartialEq, Eq, Serialize)]
pub enum AttackAfter {
    /// A pause, a skill of its own, or the player's control.
    APause,
    TheStepBefore,
}

impl Coming {
    fn step(&self) -> Step {
        match self {
            Coming::SlowDown { .. } => Step::SlowDown,
            Coming::Burst { .. } => Step::Burst,
            Coming::Actions { after_hits: false, .. } => Step::Action,
            Coming::Actions { after_hits: true, .. } => Step::ActionAfterHits,
            Coming::Energy { .. } => Step::Energy,
            Coming::Hit(_) => Step::Hit,
            Coming::Jump(_) | Coming::End => Step::SkillPath,
            Coming::TeammateAttack(_) => Step::TeammateAttack,
            Coming::ComboCooldownEnd => Step::ComboCooldownEnd,
        }
    }
}

#[derive(Clone, Copy, Serialize)]
struct Entry {
    due: Due,
    /// Its place among those of its frame: the step, an operator's place for hits, then as they were scheduled.
    step: Step,
    order: usize,
    number: usize,
}

impl Entry {
    fn place(&self) -> (Frame, Step, usize, usize) {
        (self.due.frame, self.step, self.order, self.number)
    }

    fn of_cast(&self, cast: CastId) -> Option<OfCast> {
        self.due.cast.filter(|of| of.cast == cast)
    }

    fn seen(&self) -> Option<Seen> {
        if let Coming::Hit(coming) = self.due.what { coming.seen } else { None }
    }

    fn move_to(&mut self, later: impl Fn(Frame) -> Frame) {
        // No stop holds a cooldown.
        if self.step == Step::ComboCooldownEnd || self.seen().is_some() {
            return;
        }
        self.due.frame = later(self.due.frame);
        if let Some(of) = &mut self.due.cast {
            of.leaves = later(of.leaves);
        }
    }

    /// Whose time it is on.
    fn clock(&self, model: &Model, now: Frame) -> Clock {
        let Coming::Hit(coming) = self.due.what else { return Clock::Own };
        if self.has_left(now) { model.hits[coming.hit.0].clock } else { Clock::Own }
    }

    fn has_left(&self, now: Frame) -> bool {
        self.due.cast.is_none_or(|of| of.leaves <= now)
    }

    /// Its operator has thrown it by now. What a trigger waits to do is thrown where something of its cast's is to do it.
    fn is_thrown(&self, model: &Model, now: Frame) -> bool {
        let waits = matches!(self.due.what, Coming::Actions { .. }) && self.due.cast.is_some();
        let hit = matches!(self.due.what, Coming::Hit(coming) if model.hits[coming.hit.0].thrown);
        (waits || hit) && self.has_left(now)
    }
}

#[derive(Clone, Serialize)]
pub struct Schedule {
    /// The next one last.
    entries: Vec<Entry>,
    added: usize,
}

impl Schedule {
    pub fn new() -> Schedule {
        Schedule { entries: Vec::with_capacity(256), added: 0 }
    }

    pub fn add(&mut self, model: &Model, due: Due) {
        let step = due.what.step();
        let by_operator = matches!(step, Step::Hit | Step::TeammateAttack);
        let order = if by_operator { model.operators[due.clock.0].order_in_frame } else { 0 };
        let mut new = Entry { due, step, order, number: self.added };
        new.order = new.seen().and_then(|seen| seen.place).unwrap_or(order);
        let index = self.entries.partition_point(|x| x.place() > new.place());
        self.entries.insert(index, new);
        self.added += 1;
    }

    /// The next to come: its number in the schedule for `take`, its frame and its step.
    pub fn next(&self, model: &Model) -> Option<(usize, Frame, Step)> {
        let first = self.entries.last()?;
        let index = if first.step == Step::Hit { self.consumer_first(model, first.due.frame) } else { None };
        Some((index.unwrap_or(self.entries.len() - 1), first.due.frame, first.step))
    }

    /// The hits of an operator whose cast's hit uses up an infliction land before the others' on their frame.
    fn consumer_first(&self, model: &Model, frame: Frame) -> Option<usize> {
        let hits =
            || self.entries.iter().enumerate().rev().take_while(|(_, x)| (x.due.frame, x.step) == (frame, Step::Hit));
        let consumes = |x: &Entry| matches!(x.due.what, Coming::Hit(coming) if model.hits[coming.hit.0].consumes);
        let (_, consumer) = hits().find(|(_, x)| consumes(x))?;
        if hits().any(|(_, x)| x.seen().is_some_and(|seen| seen.place.is_some())) {
            return None;
        }
        hits().find(|(_, x)| x.due.clock == consumer.due.clock).map(|(index, _)| index)
    }

    pub fn take(&mut self, index: usize) -> Due {
        self.entries.remove(index).due
    }

    fn sort(&mut self) {
        self.entries.sort_by_key(|x| Reverse(x.place()));
    }

    /// An operator's clock stands still.
    pub fn hold(&mut self, model: &Model, operator: OperatorId, hold: Hold) {
        self.hold_entries(hold, |x| x.due.clock == operator && x.clock(model, hold.start) == Clock::Own);
    }

    /// An operator's clock moves, by `hold` for each cast (None: what belongs to none, an Arts Burst too: it waited for
    /// the stops it was made in). A teammate's next attack goes with their last cast.
    pub fn hold_by_cast(
        &mut self,
        model: &Model,
        operator: OperatorId,
        (now, last_cast): (Frame, Option<CastId>),
        hold: impl Fn(Option<CastId>) -> Hold,
    ) {
        for entry in self.entries.iter_mut().filter(|x| x.due.clock == operator && x.clock(model, now) == Clock::Own) {
            let of_cast = entry.due.cast.map(|of| of.cast);
            let hold = hold(if entry.step == Step::TeammateAttack { last_cast } else { of_cast });
            entry.move_to(|frame| hold.later(frame));
        }
        self.sort();
    }

    /// What stands still where no operator's clock does: the enemy's alone, or the world's with it.
    pub fn hold_clocks(&mut self, model: &Model, clocks: &[Clock], hold: Hold) {
        self.hold_entries(hold, |x| clocks.contains(&x.clock(model, hold.start)));
    }

    pub fn hold_bursts(&mut self, operator: OperatorId, hold: Hold) {
        self.hold_entries(hold, |x| x.due.clock == operator && x.step == Step::Burst);
    }

    /// What an operator has in the air stands still while they go on, but for what `cast` throws.
    pub fn hold_thrown(&mut self, model: &Model, (operator, cast): (OperatorId, Option<CastId>), hold: Hold) {
        let of_it = |x: &Entry| x.due.cast.is_some_and(|of| Some(of.cast) == cast);
        self.hold_entries(hold, |x| x.due.clock == operator && !of_it(x) && x.is_thrown(model, hold.start));
    }

    /// A hit-stop slows an operator's cast: what hasn't left it by `now` comes at a `later` frame.
    pub fn hit_stop(&mut self, operator: OperatorId, cast: CastId, now: Frame, later: impl Fn(Frame) -> Frame) {
        self.move_entries(later, |x| x.due.clock == operator && x.of_cast(cast).is_some_and(|of| of.leaves > now));
    }

    fn hold_entries(&mut self, hold: Hold, held: impl Fn(&Entry) -> bool) {
        self.move_entries(|frame| hold.later(frame), held);
    }

    fn move_entries(&mut self, later: impl Fn(Frame) -> Frame, moves: impl Fn(&Entry) -> bool) {
        for entry in self.entries.iter_mut().filter(|x| moves(x)) {
            entry.move_to(&later);
        }
        self.sort();
    }

    /// A cast is cut short: what hasn't left it by a frame goes. That can be a later one, which it was seen to come to:
    /// then by the jumps it had before that.
    pub fn cancel(&mut self, cast: CastId, mut until: Frame) {
        let next_jump = |x: &Entry| matches!(x.due.what, Coming::Jump(_)) && x.of_cast(cast).is_some();
        while let Some(at) = self.entries.iter().rposition(|x| next_jump(x) && x.due.frame < until) {
            let due = self.entries.remove(at).due;
            let Coming::Jump(skipped) = due.what else { unreachable!() };
            self.skip(cast, due.frame, due.frame + skipped.length(), skipped.length());
            until = (until - skipped.length()).max(due.frame);
        }
        let stays = |x: &Entry, of: OfCast| of.leaves <= until && x.step != Step::SkillPath;
        self.entries.retain(|x| x.of_cast(cast).is_none_or(|of| stays(x, of)));
    }

    /// The end of an operator's combo cooldown is on this frame now. One that was still to come comes in any case, if
    /// only at once; one that is long past comes no more.
    pub fn move_combo_cooldown_end(&mut self, model: &Model, operator: OperatorId, frame: Frame, now: Frame) {
        let is = |x: &Entry| x.step == Step::ComboCooldownEnd && x.due.clock == operator;
        if frame > now || self.entries.iter().any(is) {
            self.entries.retain(|x| !is(x));
            self.add(model, Due { frame, clock: operator, cast: None, what: Coming::ComboCooldownEnd });
        }
    }

    /// An operator no longer attacks by themselves.
    pub fn cancel_attacks(&mut self, operator: OperatorId) {
        self.entries.retain(|x| x.step != Step::TeammateAttack || x.due.clock != operator);
    }

    /// A cast skips `length` frames of its skill: what hasn't left it goes when it was due among them (`until`, which
    /// counts frames its clock is still to be held), and comes sooner when it was due after.
    pub fn skip(&mut self, cast: CastId, now: Frame, until: Frame, length: Frame) {
        let still_leaves = |x: &Entry| x.of_cast(cast).map(|of| of.leaves).filter(|&frame| frame > now);
        self.entries.retain(|x| still_leaves(x).is_none_or(|frame| frame >= until));
        for entry in &mut self.entries {
            let Some(leaves) = still_leaves(entry) else { continue };
            entry.due.frame -= length;
            entry.due.cast = Some(OfCast { cast, leaves: leaves - length });
        }
        self.sort();
    }

    /// The triggers whose actions are still to come.
    pub fn triggers(&self) -> impl Iterator<Item = TriggerId> {
        self.entries
            .iter()
            .filter_map(|x| if let Coming::Actions { trigger, .. } = x.due.what { Some(trigger) } else { None })
    }

    pub fn has_hits_of(&self, cast: CastId) -> bool {
        self.entries.iter().any(|x| x.step == Step::Hit && x.of_cast(cast).is_some())
    }

    /// Drops a jump a cast has still to take.
    pub fn drop_jump(&mut self, cast: CastId, jump: Skip) {
        let is = |x: &Entry| x.of_cast(cast).is_some() && matches!(x.due.what, Coming::Jump(skip) if skip == jump);
        self.entries.retain(|x| !is(x));
    }

    pub fn has_jump(&self, cast: CastId, jump: Skip) -> bool {
        self.of_cast(cast).any(|(_, due)| matches!(due.what, Coming::Jump(skip) if skip == jump))
    }

    /// The last frame a teammate waits for after a cast before going on by itself: the hits and awaited actions still
    /// to leave the cast, unless it ends or jumps past them first.
    pub fn last_awaited(&self, cast: CastId) -> Option<Frame> {
        let end = self.end_before_any_jump(cast);
        let awaited = self
            .of_cast(cast)
            .filter(|(_, due)| matches!(due.what, Coming::Hit(_) | Coming::Actions { awaited: true, .. }));
        let leaves = awaited.map(|(of, _)| of.leaves).filter(|&frame| end.is_none_or(|end| frame <= end));
        leaves.filter(|&frame| !self.jumps_past(cast, frame)).max()
    }

    /// What is still to come of a cast, in the order it is due.
    fn of_cast(&self, cast: CastId) -> impl Iterator<Item = (OfCast, &Due)> {
        self.entries.iter().rev().filter_map(move |x| x.of_cast(cast).map(|of| (of, &x.due)))
    }

    /// The end of a cast that has no jump to take before it.
    fn end_before_any_jump(&self, cast: CastId) -> Option<Frame> {
        let (_, next) = self.of_cast(cast).find(|(_, due)| matches!(due.what, Coming::Jump(_) | Coming::End))?;
        matches!(next.what, Coming::End).then_some(next.frame)
    }

    /// Whether a jump still to come passes the frame. One among the frames an earlier one skips is never reached.
    fn jumps_past(&self, cast: CastId, frame: Frame) -> bool {
        let mut last_end = Frame::MIN;
        self.of_cast(cast).any(|(_, due)| {
            let Coming::Jump(skip) = due.what else { return false };
            if due.frame < last_end {
                return false;
            }
            last_end = due.frame + skip.length();
            due.frame < frame && frame < last_end
        })
    }
}
