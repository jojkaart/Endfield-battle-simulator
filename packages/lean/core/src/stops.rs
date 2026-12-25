//! The slow-downs that run: a skill's stop holds the world and everyone but its caster.

use crate::ids::{CastId, CurveId, MOST_OPERATORS, OperatorId};
use crate::model::{Model, SlowdownKind};
use crate::time::{Frame, rounded};
use serde::Serialize;

#[derive(Clone, Copy, Serialize)]
pub struct Stop {
    pub start: Frame,
    pub length: Frame,
    pub curve: CurveId,
    /// The frame of the curve it starts at, for the rest of one that was held itself.
    pub curve_from: Frame,
    /// Whose skill made it; None: the enemy's Stagger breaking.
    pub caster: Option<OperatorId>,
    #[serde(skip)]
    pub kind: SlowdownKind,
    pub until_reset: bool,
    /// How many casts there were as it began: it never held one that came later, pressed inside it.
    pub casts: usize,
    /// Whom it doesn't hold: its caster, and who had their own combo running as another's began.
    pub spared: [bool; MOST_OPERATORS],
}

impl Stop {
    /// One of a whole curve, that no skill made, after so many casts.
    pub fn new(model: &Model, start: Frame, curve: CurveId, kind: SlowdownKind, casts: usize) -> Stop {
        let length = model.curves[curve.0].len() as Frame;
        let spared = [false; MOST_OPERATORS];
        Stop { start, length, curve, curve_from: 0, caster: None, kind, until_reset: false, casts, spared }
    }

    /// Whether what belongs to an operator's cast (None: to no cast, or to the world) waited as it began.
    fn held(&self, operator: Option<OperatorId>, cast: Option<CastId>) -> bool {
        operator.is_none_or(|x| !self.spared[x.0]) && cast.is_none_or(|x| x.0 < self.casts)
    }

    pub fn end(&self) -> Frame {
        self.start + self.length
    }

    fn runs(&self, frame: Frame) -> bool {
        frame >= self.start && frame < self.end()
    }

    pub fn scale(&self, model: &Model, frame: Frame) -> f64 {
        model.curves[self.curve.0][(self.curve_from + frame - self.start) as usize]
    }
}

#[derive(Clone, Serialize)]
pub struct Stops {
    running: Vec<Stop>,
    /// The frame of the last reset.
    pub reset: Frame,
    /// When the last ultimate's cinematic is over: only then can another start.
    pub show_over: Frame,
}

impl Stops {
    pub fn new() -> Stops {
        Stops { running: Vec::with_capacity(32), reset: 0, show_over: 0 }
    }

    pub fn add(&mut self, stop: Stop) {
        self.running.push(stop);
    }

    pub fn drop_over(&mut self, now: Frame) {
        self.running.retain(|stop| stop.end() > now);
    }

    /// The speed the stops that `count` leave a clock on a frame: the slowest of them.
    fn speed(&self, model: &Model, frame: Frame, counts: impl Fn(&Stop) -> bool) -> f64 {
        let running = self.running.iter().filter(|stop| stop.runs(frame) && counts(stop));
        running.map(|stop| stop.scale(model, frame)).fold(1.0, f64::min)
    }

    /// The speed of an operator's clock, which their own stops don't slow, or of the world's (None).
    pub fn speed_of(&self, model: &Model, operator: Option<OperatorId>, frame: Frame) -> f64 {
        self.speed(model, frame, |stop| operator.is_none() || stop.caster != operator)
    }

    /// Whether an operator's own stop of a kind runs on a frame.
    pub fn in_own(&self, operator: OperatorId, kind: SlowdownKind, frame: Frame) -> bool {
        self.running.iter().any(|stop| stop.caster == Some(operator) && stop.kind == kind && stop.runs(frame))
    }

    /// How long a timer that starts now is held by the stops that already run. An own buff's isn't held by its owner's
    /// combo (`spared_by`), only by their ultimate's stop.
    pub fn hold_on_new_timer(&self, model: &Model, now: Frame, spared_by: Option<OperatorId>) -> Frame {
        let counts =
            |stop: &Stop| stop.kind == SlowdownKind::Ultimate || spared_by.is_none() || stop.caster != spared_by;
        let running = self.running.iter().filter(|stop| counts(stop) && stop.start <= now);
        let end = running.map(Stop::end).max().unwrap_or(now);
        rounded((now..end).map(|frame| 1.0 - self.speed(model, frame, counts)).sum())
    }

    /// The frame a delay on an operator's clock is over when it starts now. Their ultimate's stop holds it as the
    /// others' stops do.
    pub fn delay_over(&self, model: &Model, operator: OperatorId, now: Frame, delay: Frame) -> Frame {
        let counts = |stop: &Stop| stop.caster != Some(operator) || stop.kind == SlowdownKind::Ultimate;
        let end = self.running.iter().filter(|stop| counts(stop)).map(Stop::end).max().unwrap_or(now);
        let delay = f64::from(delay);
        let mut run = 0.0;
        let mut frame = now;
        while run < delay && frame < end {
            run += self.speed(model, frame, counts);
            frame += 1;
        }
        frame + rounded(delay - run).max(0)
    }

    /// Whom a new stop doesn't hold: combos pressed together each run on their own caster's clock.
    pub fn spares(&self, stop: &Stop, operator: OperatorId) -> bool {
        let combo = SlowdownKind::Combo;
        stop.caster == Some(operator) || stop.kind == combo && self.in_own(operator, combo, stop.start)
    }

    /// What the running stops are still to take from now on from a cast's share of an operator's clock (None: what
    /// belongs to no cast), or from the world's: each what it slows beyond those before it. An own ultimate's keeps the
    /// others' off.
    pub fn still_to_take(&self, model: &Model, operator: Option<OperatorId>, cast: Option<CastId>, now: Frame) -> f64 {
        let end = self.running.iter().map(Stop::end).max().unwrap_or(now);
        let is_held = |&frame: &Frame| operator.is_none_or(|x| !self.in_own(x, SlowdownKind::Ultimate, frame));
        let mut taken = 0.0;
        for frame in (now..end).filter(is_held) {
            let mut speed: f64 = 1.0;
            let counts = |stop: &&Stop| stop.runs(frame) && (operator.is_none() || stop.caster != operator);
            for stop in self.running.iter().filter(counts) {
                let slower = speed.min(stop.scale(model, frame));
                if stop.held(operator, cast) {
                    taken += speed - slower;
                }
                speed = slower;
            }
        }
        taken
    }

    /// The running slow-downs end that a reset ends.
    pub fn end_at_reset(&mut self, reset: Frame) {
        for stop in self.running.iter_mut().filter(|stop| stop.until_reset && stop.runs(reset)) {
            stop.length = reset - stop.start;
        }
        self.reset = reset;
    }

    pub fn any_ultimate(&self, now: Frame) -> bool {
        self.running.iter().any(|stop| stop.kind == SlowdownKind::Ultimate && stop.runs(now))
    }

    /// Every running stop waits `length` frames: what is left of one goes on after them.
    pub fn hold(&mut self, now: Frame, length: Frame) {
        for index in 0..self.running.len() {
            let stop = self.running[index];
            if stop.start >= now {
                self.running[index].start += length;
            } else if stop.runs(now) {
                let played = now - stop.start;
                let rest = Stop {
                    start: now + length,
                    length: stop.length - played,
                    curve_from: stop.curve_from + played,
                    ..stop
                };
                self.running[index].length = played;
                self.running.push(rest);
            }
        }
    }
}
