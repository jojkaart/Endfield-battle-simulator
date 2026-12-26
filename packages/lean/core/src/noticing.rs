//! What the player has noticed: a change a delay after it, how long by one draw for everything about a press, taken as a
//! rule begins to call for that press. Nothing here is part of the fight.

use crate::conditions::{Moment, amount, met};
use crate::fight::Fight;
use crate::gates::{combo_cooled, lit, older_icon};
use crate::kinds::SkillKind;
use crate::model::Model;
use crate::random::{CALLS, keyed};
use crate::rules::{Cue, Input, Need, Rule, RuleList, Step, Thing};
use crate::time::{Frame, NEVER, next_after};

#[derive(Clone)]
pub struct Noticing {
    seed: u32,
    /// By thing.
    things: Vec<Watched>,
    /// By press.
    presses: Vec<Awaited>,
    /// The player has used a skill since the last look, or the fight begins: what that changed is no news.
    acted: bool,
    /// Since when no combo is called for, so that the player looks at the gauges; NEVER: one is.
    free_since: Frame,
}

#[derive(Clone, Copy)]
struct Watched {
    seen: Seen,
    /// The frame of its last change; None: there is nothing left to notice.
    changed: Option<Frame>,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Seen {
    No,
    /// A combo's icon is up, behind an older one.
    Queued,
    Yes,
}

#[derive(Clone, Copy)]
struct Awaited {
    /// How slow the player is this time (0 to 1); None: no rule calls for the press.
    draw: Option<f64>,
    last: Option<Last>,
    /// The Final Strikes since a rule for it was followed.
    strikes: u32,
}

/// The last time a press was made.
#[derive(Clone, Copy)]
struct Last {
    frame: Frame,
    /// How wrong the player counts from it (0 to 1).
    draw: f64,
}

impl Noticing {
    pub fn new(list: &RuleList, seed: u32) -> Noticing {
        Noticing {
            seed,
            things: vec![Watched { seen: Seen::No, changed: None }; list.things.len()],
            presses: vec![Awaited { draw: None, last: None, strikes: 0 }; list.presses.len()],
            acted: true,
            free_since: NEVER,
        }
    }

    /// Looks at everything, once a frame.
    pub fn look(&mut self, model: &Model, list: &RuleList, fight: &Fight) {
        for (index, thing) in list.things.iter().enumerate() {
            let seen = self.see(model, list, fight, &thing.cue);
            let watched = &mut self.things[index];
            if (seen == Seen::No) != (watched.seen == Seen::No) {
                let is_news = !self.acted || thing.button_of.is_some();
                watched.changed = is_news.then_some(fight.now);
            }
            watched.seen = seen;
        }
        self.acted = false;
        for (index, press) in list.presses.iter().enumerate() {
            let is_called_for = press.rules.iter().any(|&rule| self.holds(&list.rules[rule], true));
            let draw = self.presses[index].draw;
            self.presses[index].draw = is_called_for.then(|| draw.unwrap_or_else(|| self.draw(fight.now)));
        }
        let is_busy = list.rules.iter().any(|rule| is_for_a_combo(rule) && self.holds(rule, false));
        self.free_since = if is_busy { NEVER } else { self.free_since.min(fight.now) };
    }

    /// How slow the player is over a press that a rule begins to call for on a frame.
    fn draw(&self, frame: Frame) -> f64 {
        keyed([self.seed, CALLS, frame as u32])
    }

    fn see(&self, model: &Model, list: &RuleList, fight: &Fight, cue: &Cue) -> Seen {
        let is_so = match cue {
            Cue::Combo(operator) => {
                let icon = lit(model, fight, *operator, SkillKind::Combo);
                if icon.is_some_and(|skill| older_icon(model, fight, skill).is_some()) {
                    return Seen::Queued;
                }
                icon.is_some()
            }
            Cue::ComboCooled(operator) => combo_cooled(model, fight, *operator),
            Cue::Energy { operator, amount } => fight.energy.enough(*operator, *amount),
            Cue::Fight(condition) => met(model, fight, Some(condition), Moment::with_count(1)),
            Cue::FinalStrikes { press, at_least } => self.presses[*press].strikes >= *at_least,
            Cue::Since { press, delays } => self.presses[*press]
                .last
                .is_none_or(|last| is_over(&list.delays[*delays], fight.now - last.frame, last.draw)),
            Cue::Sp(amount) => fight.sp.enough(&model.sp, fight.now, *amount),
            Cue::StaggerBar(percent) => fight.stagger.filled(&model.enemy) >= *percent,
            Cue::Usable(button) => {
                lit(model, fight, button.operator, button.kind).is_some_and(|skill| button.wants(skill))
            }
        };
        if is_so { Seen::Yes } else { Seen::No }
    }

    /// Whether some cue is no longer as it was at the last look.
    pub fn sees_news(&self, model: &Model, list: &RuleList, fight: &Fight) -> bool {
        let mut watched = list.things.iter().zip(&self.things);
        watched.any(|(thing, watched)| self.see(model, list, fight, &thing.cue) != watched.seen)
    }

    /// The first frame on which a cue can change although nothing happens and nothing is pressed until then.
    pub fn next_change(&self, model: &Model, list: &RuleList, fight: &Fight) -> Frame {
        let now = fight.now;
        if model.faster_cooldowns.iter().any(|faster| fight.buffs.has(faster.buff, now)) {
            return now + 1;
        }
        let costs = model.skills.iter().map(|skill| amount(model, fight, &skill.sp_cost, Moment::with_count(1)));
        let by_themselves = [
            costs.map(|cost| fight.sp.next_enough(&model.sp, now, cost)).min().unwrap_or(NEVER),
            fight.cooldowns.next_over(now),
            fight.windows.next_close(now),
            fight.statuses.next_end(now),
            fight.stagger.next_end(now),
        ];
        let by_cue = list.things.iter().map(|thing| match &thing.cue {
            Cue::Since { press, delays } => self.presses[*press].last.map_or(NEVER, |last| {
                let frames = list.delays[*delays].partition_point(|&share| last.draw >= share);
                next_after(now, [last.frame + frames as Frame])
            }),
            Cue::Sp(amount) => fight.sp.next_enough(&model.sp, now, *amount),
            Cue::Combo(_)
            | Cue::ComboCooled(_)
            | Cue::Energy { .. }
            | Cue::Fight(_)
            | Cue::FinalStrikes { .. }
            | Cue::StaggerBar(_)
            | Cue::Usable(_) => NEVER,
        });
        by_themselves.into_iter().chain(by_cue).min().unwrap_or(NEVER)
    }

    /// Whether what a rule needs is there; a queued combo may be pressed for once it is its turn, and isn't there yet.
    pub fn holds(&self, rule: &Rule, counts_queued: bool) -> bool {
        meets(rule, |need| is_met(need, self.things[need.thing].seen, counts_queued))
    }

    /// Whether by what the player has noticed some rule for a press asks for it; one of them holds.
    pub fn is_noticed(&self, list: &RuleList, press: usize, now: Frame) -> bool {
        let Some(draw) = self.presses[press].draw else { return false };
        let mut rules = list.presses[press].rules.iter().map(|&rule| &list.rules[rule]);
        // The player watches for what a combo still waits for.
        let free_since = if rules.clone().any(is_for_a_combo) { 0 } else { self.free_since };
        let taken_for = |need: &Need| {
            let Watched { seen, changed } = self.things[need.thing];
            let Thing { delays, button_of, .. } = &list.things[need.thing];
            let is_past = |delays: usize, since: Frame| is_over(&list.delays[delays], now - since, draw);
            let is_known = changed.zip(*delays).is_none_or(|(changed, [delays, when_free])| {
                is_past(delays, changed) || is_past(when_free, free_since.max(changed))
            });
            match (is_known, seen) {
                (true, seen) => seen,
                // A button not looked at yet is never taken for lit.
                (false, Seen::No) if button_of.is_none() => Seen::Yes,
                (false, _) => Seen::No,
            }
        };
        rules.any(|rule| meets(rule, |need| is_met(need, taken_for(need), true)))
    }

    /// A rule for this press is followed.
    pub fn followed(&mut self, press: usize) {
        self.presses[press].strikes = 0;
    }

    pub fn count_a_strike(&mut self) {
        self.presses.iter_mut().for_each(|press| press.strikes += 1);
    }

    /// The player has pressed something. A rule's press takes another look at its button from the next frame on; one of
    /// the opener was planned.
    pub fn pressed(&mut self, list: &RuleList, step: &Step, now: Frame, is_planned: bool) {
        self.acted |= matches!(step.input, Input::Button(_));
        let draw = keyed([self.seed, list.presses[step.press].waits, now as u32]);
        self.presses[step.press].last = Some(Last { frame: now, draw });
        if is_planned {
            return;
        }
        for (watched, thing) in self.things.iter_mut().zip(&list.things) {
            if thing.button_of == Some(step.press) {
                watched.changed = Some(now + 1);
            }
        }
        self.presses[step.press].draw = None;
    }
}

fn is_for_a_combo(rule: &Rule) -> bool {
    matches!(&rule.steps[0].input, Input::Button(button) if button.kind == SkillKind::Combo)
}

fn meets(rule: &Rule, is_met: impl Fn(&Need) -> bool) -> bool {
    rule.needs.iter().any(|needs| needs.iter().all(&is_met))
}

fn is_met(need: &Need, seen: Seen, counts_queued: bool) -> bool {
    match seen {
        Seen::No => !need.is,
        Seen::Queued => !need.is || counts_queued,
        Seen::Yes => need.is,
    }
}

/// Whether a delay of these is over after some frames.
fn is_over(delays: &[f64], frames: Frame, draw: f64) -> bool {
    usize::try_from(frames).is_ok_and(|frames| delays.get(frames).is_none_or(|&share| draw < share))
}
