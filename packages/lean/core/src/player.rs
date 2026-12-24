//! The player: follows a rule once what it needs is noticed, finishes what a rule started, and attacks in between.

use crate::fight::Fight;
use crate::gates::{Ring, can_start, ring, shown, swaps_back};
use crate::ids::{OperatorId, SkillId};
use crate::looks::Look;
use crate::model::Model;
use crate::noticing::Noticing;
use crate::play::{Press, advance, pass_time, press, start};
use crate::random::keyed;
use crate::rules::{Input, MissedRings, RuleList, Step};
use crate::time::Frame;
use serde::Serialize;

/// The most presses on one frame: more are a circle of skills that take no time.
const MOST_PRESSES: usize = 8;

/// A rule and which of its steps.
type RuleStep = (usize, usize);

/// How a fight played by rules went.
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Run {
    /// When the last press of the opener started or was given up, and the damage up to then; None: never.
    pub opener_end: Option<Frame>,
    pub damage_in_opener: f64,
    pub given_up: Vec<GivenUp>,
    /// With the step each was for, a rule's first where it was followed; None: the opener's, or an attack in between.
    pub presses: Vec<(Frame, Press, Option<RuleStep>)>,
    /// Where the caller asked for them: what there was to see from a frame and a number of presses on, until the next.
    pub looks: Option<Vec<(Frame, usize, Look)>>,
}

/// A step that couldn't start for too long, or whose button showed another skill.
#[derive(Clone, Serialize)]
pub struct GivenUp {
    pub frame: Frame,
    /// None: the opener's.
    pub rule: Option<usize>,
    pub step: usize,
}

/// What is still to be pressed: the rest of the opener or of a rule.
#[derive(Clone, Copy)]
struct ToCome {
    /// None: the opener.
    rule: Option<usize>,
    /// The step.
    next: usize,
    /// Since when its next step is waited for.
    since: Frame,
}

/// A copy of it, with one of the fight, is a branch.
#[derive(Clone)]
pub struct Player {
    seed: u32,
    noticing: Noticing,
    to_come: ToCome,
    opener_over: bool,
    /// A rule that isn't followed before a frame.
    held_back: Option<(usize, Frame)>,
    /// The first frame not played yet.
    next: Frame,
    /// Until then nothing happens and every cue stays as it is; looking all the same would cost a third of a run.
    settled: Frame,
    run: Run,
}

enum ButtonNow {
    Starts(SkillId),
    NotYet,
    /// It shows another skill.
    Other,
}

/// What there is of the opener or of a rule already begun.
enum Next {
    Press(SkillId),
    Waits,
    NothingLeft,
}

/// Plays a fight by a rule list.
pub fn play_rules(model: &Model, list: &RuleList, fight: &mut Fight, seed: u32, looks: bool) -> Run {
    let mut player = Player::new(list, seed, looks);
    start(model, fight);
    player.play_to(model, list, fight, model.fight_frames);
    player.run
}

impl Player {
    pub fn new(list: &RuleList, seed: u32, looks: bool) -> Player {
        let run = Run {
            opener_end: None,
            damage_in_opener: 0.0,

            given_up: Vec::new(),
            presses: Vec::new(),
            looks: looks.then(Vec::new),
        };
        Player {
            seed,
            noticing: Noticing::new(list, seed),
            to_come: ToCome { rule: None, next: 0, since: 0 },
            opener_over: false,
            held_back: None,
            next: 0,
            settled: 0,
            run,
        }
    }

    /// Plays on, up to and with a frame.
    pub fn play_to(&mut self, model: &Model, list: &RuleList, fight: &mut Fight, last: Frame) {
        for frame in self.next..=last {
            if frame < self.settled {
                pass_time(model, fight, frame);
                debug_assert!(!self.noticing.sees_news(model, list, fight), "a cue changed before {}", self.settled);
            } else {
                let next = advance(model, fight, frame);
                self.noticing.look(model, list, fight);
                self.settled = next.min(self.noticing.next_change(model, list, fight));
            }
            if self.press(model, list, fight) {
                self.settled = frame;
            }
            self.count_the_opener(fight);
        }
        self.next = last + 1;
    }

    /// Follows a rule now, whatever it needs; whether that can be: its first step could be pressed, be it before its ring,
    /// and nothing of another is still to come.
    pub fn turn_to(&mut self, model: &Model, list: &RuleList, fight: &Fight, rule: usize) -> bool {
        let is_free = steps_to_come(list, self.to_come).len() <= self.to_come.next;
        let button = button_now(model, fight, &list.rules[rule].steps[0], Ring::None);
        let is_begun = is_free && matches!(button, ButtonNow::Starts(_));
        if is_begun {
            self.to_come = ToCome { rule: Some(rule), next: 0, since: fight.now };
        }
        is_begun
    }

    /// Doesn't follow a rule before a frame.
    pub fn hold_back(&mut self, rule: usize, until: Frame) {
        self.held_back = Some((rule, until));
    }

    /// Presses what there is to press on this frame; whether that was anything.
    fn press(&mut self, model: &Model, list: &RuleList, fight: &mut Fight) -> bool {
        let now = fight.now;
        let before = self.run.presses.len();
        for _ in 0..MOST_PRESSES {
            self.look(model, list, fight);
            let (what, step) = if swaps_back(model, fight) {
                (None, None)
            } else {
                let Some((skill, step)) = self.next_press(model, list, fight) else { break };
                (Some(skill), step)
            };
            press(model, fight, what);
            self.run.presses.push((now, what, step));
            if what.is_some_and(|skill| list.final_strikes.contains(&skill)) {
                self.noticing.count_a_strike();
            }
            // What it lands at once: the frame's next press comes after it.
            advance(model, fight, now);
        }
        self.run.presses.len() > before
    }

    /// Notes what there is to see before each press and after a frame's last one, if it has changed.
    fn look(&mut self, model: &Model, list: &RuleList, fight: &Fight) {
        let Some(looks) = &mut self.run.looks else { return };
        let look = Look::at(model, list, fight, &self.noticing);
        if looks.last().is_none_or(|(.., last)| *last != look) {
            looks.push((fight.now, self.run.presses.len(), look));
        }
    }

    /// What the player presses next, and for which rule's step: what is still to come of one, else the first that is
    /// ready, else an attack.
    fn next_press(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Option<(SkillId, Option<RuleStep>)> {
        let press = match self.next_to_come(model, list, fight) {
            Next::Press(skill) => Some(skill),
            Next::Waits => None,
            Next::NothingLeft => {
                self.opener_over = true;
                self.follow_a_rule(model, list, fight)
            }
        };
        let of_a_rule = press.map(|skill| (skill, self.to_come.rule.map(|rule| (rule, self.to_come.next - 1))));
        of_a_rule.or_else(|| attack(model, fight).map(|skill| (skill, None)))
    }

    fn next_to_come(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Next {
        while let Some(step) = steps_to_come(list, self.to_come).get(self.to_come.next) {
            let button = button_now(model, fight, step, self.ring_of(model, list, fight, step));
            let ToCome { rule, next, since } = self.to_come;
            if matches!(button, ButtonNow::NotYet) && fight.now - since < list.patience {
                return Next::Waits;
            }
            self.to_come = ToCome { rule, next: next + 1, since: fight.now };
            if let ButtonNow::Starts(skill) = button {
                self.noticing.pressed(list, step, fight.now, rule.is_none());
                // Begun by `turn_to`: a rule he follows by himself is past its first step here.
                if rule.is_some() && next == 0 {
                    self.noticing.followed(step.press);
                }
                return Next::Press(skill);
            }
            self.run.given_up.push(GivenUp { frame: fight.now, rule, step: next });
        }
        Next::NothingLeft
    }

    fn follow_a_rule(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Option<SkillId> {
        // The operator whose ring a rule above waits for: no other rule presses anything of theirs until it is there.
        let mut awaited = None;
        for (index, rule) in list.rules.iter().enumerate().filter(|(_, rule)| self.noticing.holds(rule, false)) {
            if self.held_back.is_some_and(|(held, until)| held == index && fight.now < until) {
                continue;
            }
            let step = &rule.steps[0];
            let ring = self.ring_of(model, list, fight, step);
            let operator = operator_of(model, step);
            if ring == Ring::Coming {
                awaited = Some(operator);
            }
            let is_noticed = || self.noticing.is_noticed(list, step.press, fight.now);
            if awaited == Some(operator) || (ring != Ring::On && !is_noticed()) {
                continue;
            }
            let ButtonNow::Starts(skill) = button_now(model, fight, step, ring) else { continue };
            self.noticing.pressed(list, step, fight.now, false);
            self.noticing.followed(step.press);

            self.to_come = ToCome { rule: Some(index), next: 1, since: fight.now };
            return Some(skill);
        }
        None
    }

    /// The ring around a step's button, if the player doesn't miss it this time.
    fn ring_of(&self, model: &Model, list: &RuleList, fight: &Fight, step: &Step) -> Ring {
        let Input::Button(button) = &step.input else { return Ring::None };
        let Some(skill) = shown(model, fight, button.operator, button.kind) else { return Ring::None };
        let ring = ring(model, fight, skill);
        let is_missed = |MissedRings { share, streams }: &MissedRings| {
            let casts = self.run.presses.iter().filter(|press| press.1 == Some(skill)).count();
            keyed([self.seed, streams[skill.0], casts as u32]) < *share
        };
        if ring != Ring::None && list.missed_rings.as_ref().is_some_and(is_missed) { Ring::None } else { ring }
    }

    fn count_the_opener(&mut self, fight: &Fight) {
        if self.opener_over && self.run.opener_end.is_none() {
            self.run.opener_end = Some(fight.now);
            self.run.damage_in_opener = fight.statistics.damage();
        }
    }
}

fn steps_to_come(list: &RuleList, to_come: ToCome) -> &[Step] {
    to_come.rule.map_or(&list.opener, |rule| &list.rules[rule].steps)
}

fn operator_of(model: &Model, step: &Step) -> OperatorId {
    match &step.input {
        Input::Attack | Input::Finisher => model.controlled,
        Input::Button(button) => button.operator,
    }
}

/// What a step's button does now: it isn't pressed while its ring is on its way.
fn button_now(model: &Model, fight: &Fight, step: &Step, ring: Ring) -> ButtonNow {
    let starts = match &step.input {
        Input::Attack => attack(model, fight),
        Input::Finisher => attack(model, fight).filter(|&skill| model.skills[skill.0].finisher),
        Input::Button(button) => match shown(model, fight, button.operator, button.kind) {
            Some(skill) if !button.wants(skill) => return ButtonNow::Other,
            skill => skill.filter(|&skill| ring != Ring::Coming && can_start(model, fight, skill)),
        },
    };
    starts.map_or(ButtonNow::NotYet, ButtonNow::Starts)
}

/// The attack button, of whomever the player controls: a Staggered enemy's finisher, the next step of the chain, or a
/// new one.
fn attack(model: &Model, fight: &Fight) -> Option<SkillId> {
    let controlled = fight.acts.controlled();
    let buttons = &model.operators[controlled.0].buttons;
    let steps = fight.acts.next_steps(controlled).map(|step| step.skill);
    let finishers = buttons.finishers.iter().copied();
    let brought = fight.buffs.attack_button(buttons, fight.now);
    let first = buttons.first_attacks.iter().copied();
    finishers.chain(steps).chain(brought).chain(first).find(|&skill| can_start(model, fight, skill))
}
