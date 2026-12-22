//! The player: sees a rule's cue, presses a moment later, finishes what a rule started, and attacks in between.

use crate::fight::Fight;
use crate::gates::{Ring, can_start, ring, shown};
use crate::ids::{OperatorId, SkillId};
use crate::model::Model;
use crate::play::{advance, start};
use crate::random::keyed;
use crate::rules::{Input, Rule, RuleList, Step, seen};
use crate::time::{Frame, rounded};
use crate::triggers::cast_skill;
use serde::Serialize;

/// The most presses on one frame: more are a circle of skills that take no time.
const MOST_PRESSES: usize = 8;
const FIRST_MINUTE: Frame = 60 * 30;

/// How a fight played by rules went.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Run {
    pub damage: f64,
    pub damage_in_first_minute: f64,
    /// When the last press of the opener started or was given up, and the damage up to then; None: never.
    pub opener_end: Option<Frame>,
    pub damage_in_opener: f64,
    /// By rule, how often it was followed.
    pub followed: Vec<u32>,
    pub given_up: u32,
    pub presses: Vec<(Frame, SkillId)>,
}

/// What the player knows about a rule.
#[derive(Clone, Copy, Default)]
struct Watch {
    /// The frame from which the player presses; None while the cue is away.
    ready_at: Option<Frame>,
    /// As the frame began: another press on it doesn't change it.
    may_press: bool,
    /// How many of its stream were drawn.
    delays: u32,
}

/// What is still to be pressed: the rest of the opener or of a rule.
#[derive(Clone, Copy)]
struct ToCome {
    /// None: the opener.
    rule: Option<usize>,
    next: usize,
    /// Since when its next step is waited for.
    since: Frame,
}

struct Player {
    seed: u32,
    watches: Vec<Watch>,
    last: Vec<Option<Frame>>,
    to_come: ToCome,
    opener_over: bool,
    run: Run,
}

/// What a step's button does now.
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
pub fn play_rules(model: &Model, list: &RuleList, fight: &mut Fight, seed: u32) -> Run {
    let mut player = Player::new(list, seed);
    start(model, fight);
    for frame in 0..=model.fight_frames {
        advance(model, fight, frame);
        player.watch(model, list, fight);
        player.press(model, list, fight);
        // What the presses land at once.
        advance(model, fight, frame);
        player.count(fight);
    }
    player.run.damage = fight.statistics.damage();
    player.run
}

impl Player {
    fn new(list: &RuleList, seed: u32) -> Player {
        let run = Run {
            damage: 0.0,
            damage_in_first_minute: 0.0,
            opener_end: None,
            damage_in_opener: 0.0,
            followed: vec![0; list.rules.len()],
            given_up: 0,
            presses: Vec::new(),
        };
        Player {
            seed,
            watches: vec![Watch::default(); list.rules.len()],
            last: vec![None; list.presses],
            to_come: ToCome { rule: None, next: 0, since: 0 },
            opener_over: false,
            run,
        }
    }

    /// Looks for every rule's cue.
    fn watch(&mut self, model: &Model, list: &RuleList, fight: &Fight) {
        for (index, rule) in list.rules.iter().enumerate() {
            let sees = seen(model, fight, &rule.cue, &self.last);
            if !sees {
                self.watches[index].ready_at = None;
            } else if self.watches[index].ready_at.is_none() {
                self.react(list, index, fight.now);
            }
            self.watches[index].may_press =
                sees && rule.at_press.as_ref().is_none_or(|cue| seen(model, fight, cue, &self.last));
        }
    }

    /// The press follows after the player's next delay.
    fn react(&mut self, list: &RuleList, index: usize, from: Frame) {
        let watch = &mut self.watches[index];
        let drawn = keyed([self.seed, list.rules[index].stream, watch.delays]);
        let varied = 1.0 + list.player.varies * (2.0 * drawn - 1.0);
        watch.ready_at = Some(from + rounded(list.player.reaction * varied).max(0));
        watch.delays += 1;
    }

    fn press(&mut self, model: &Model, list: &RuleList, fight: &mut Fight) {
        let now = fight.now;
        for _ in 0..MOST_PRESSES {
            let Some(skill) = self.next_press(model, list, fight) else { break };
            cast_skill(model, fight, skill, false);
            self.run.presses.push((fight.now, skill));
            // What it gives at once counts for the frame's next press.
            advance(model, fight, now);
        }
    }

    /// What the player presses next: what is still to come of a rule, else the first rule that is ready, else an
    /// attack.
    fn next_press(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Option<SkillId> {
        let press = match self.next_to_come(model, list, fight) {
            Next::Press(skill) => Some(skill),
            Next::Waits => None,
            Next::NothingLeft => {
                self.opener_over = true;
                self.follow_a_rule(model, list, fight)
            }
        };
        press.or_else(|| attack(model, fight))
    }

    fn next_to_come(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Next {
        while let Some(step) = steps_to_come(list, self.to_come).get(self.to_come.next) {
            let button = button_now(model, fight, step);
            let given_up = fight.now - self.to_come.since >= list.player.patience;
            if matches!(button, ButtonNow::NotYet) && !given_up {
                return Next::Waits;
            }
            self.to_come.next += 1;
            self.to_come.since = fight.now;
            if let ButtonNow::Starts(skill) = button {
                self.last[step.press] = Some(fight.now);
                return Next::Press(skill);
            }
            self.run.given_up += 1;
        }
        Next::NothingLeft
    }

    fn follow_a_rule(&mut self, model: &Model, list: &RuleList, fight: &Fight) -> Option<SkillId> {
        // The operator whose ring a rule above waits for: no other rule presses anything of theirs until it is there.
        let mut awaited = None;
        for (index, rule) in list.rules.iter().enumerate() {
            let watch = self.watches[index];
            let Some(ready_at) = watch.ready_at.filter(|_| watch.may_press) else { continue };
            let ring = ring_of(model, fight, rule);
            let operator = operator_of(model, &rule.steps[0]);
            if ring == Ring::Coming {
                awaited = Some(operator);
            }
            if awaited == Some(operator) || (fight.now < ready_at && ring != Ring::On) {
                continue;
            }
            let ButtonNow::Starts(skill) = button_now(model, fight, &rule.steps[0]) else { continue };
            self.last[rule.steps[0].press] = Some(fight.now);
            self.run.followed[index] += 1;
            // A cue that stays is seen anew on the next frame.
            self.react(list, index, fight.now + 1);
            self.to_come = ToCome { rule: Some(index), next: 1, since: fight.now };
            return Some(skill);
        }
        None
    }

    /// The damage at the end of the opener and of the first minute.
    fn count(&mut self, fight: &Fight) {
        if self.opener_over && self.run.opener_end.is_none() {
            self.run.opener_end = Some(fight.now);
            self.run.damage_in_opener = fight.statistics.damage();
        }
        if fight.now <= FIRST_MINUTE {
            self.run.damage_in_first_minute = fight.statistics.damage();
        }
    }
}

fn steps_to_come(list: &RuleList, to_come: ToCome) -> &[Step] {
    to_come.rule.map_or(&list.opener, |rule| &list.rules[rule].steps)
}

fn operator_of(model: &Model, step: &Step) -> OperatorId {
    match &step.input {
        Input::Attack => model.controlled,
        Input::Button { operator, .. } => *operator,
    }
}

fn ring_of(model: &Model, fight: &Fight, rule: &Rule) -> Ring {
    let Input::Button { operator, kind, .. } = &rule.steps[0].input else { return Ring::None };
    shown(model, fight, *operator, *kind).map_or(Ring::None, |skill| ring(model, fight, skill))
}

fn button_now(model: &Model, fight: &Fight, step: &Step) -> ButtonNow {
    let starts = match &step.input {
        Input::Attack => attack(model, fight),
        Input::Button { operator, kind, shows } => {
            let Some(skill) = shown(model, fight, *operator, *kind) else { return ButtonNow::NotYet };
            if shows.as_ref().is_some_and(|shows| !shows.contains(&skill)) {
                return ButtonNow::Other;
            }
            let waits = ring(model, fight, skill) == Ring::Coming;
            Some(skill).filter(|&skill| !waits && can_start(model, fight, skill))
        }
    };
    starts.map_or(ButtonNow::NotYet, ButtonNow::Starts)
}

/// The attack button: a Staggered enemy's finisher, the next step of the chain, or a new one.
fn attack(model: &Model, fight: &Fight) -> Option<SkillId> {
    let buttons = &model.operators[model.controlled.0].buttons;
    let steps = fight.acts.next_steps(model.controlled).map(|step| step.skill);
    let finishers = buttons.finishers.iter().copied();
    let brought = fight.buffs.attack_button(model, model.controlled, fight.now);
    let first = buttons.first_attacks.iter().copied();
    finishers.chain(steps).chain(brought).chain(first).find(|&skill| can_start(model, fight, skill))
}
