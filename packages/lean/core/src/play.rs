//! Playing a fight: whatever comes next, in its order, up to a frame.

use crate::casts::{end_cast, jump, take_control};
use crate::damage::{NO_CAST, zones};
use crate::events::Happened;
use crate::fight::Fight;
use crate::giving::gain_energy;
use crate::holds::slow_down;
use crate::ids::{CastId, OperatorId, SkillId};
use crate::kinds::Attack;
use crate::landing::land_hit;
use crate::model::{FasterCooldowns, Model};
use crate::schedule::{Coming, Due, Step};
use crate::statistics::EnergyFrom;
use crate::status_damage::{land_burst, land_combustion_tick};
use crate::teammates;
use crate::time::{Frame, NEVER};
use crate::triggers::{act, cast_skill, hear_new};

/// What comes before anything else of a fight.
pub fn start(model: &Model, fight: &mut Fight) {
    teammates::start(model, fight);
    fight.events.add(model.controlled, 1, Happened::FightStart);
    hear_new(model, fight, 0, None);
}

/// What the player does: starts a skill, or takes back whom they control (None).
pub type Press = Option<SkillId>;

/// Plays a fight in which these are pressed, each at its frame, whatever the gates say.
pub fn play_presses(model: &Model, fight: &mut Fight, presses: &[(Frame, Press)]) {
    start(model, fight);
    for &(frame, what) in presses {
        let in_order = (fight.now..=model.fight_frames).contains(&frame);
        assert!(in_order, "a press at frame {frame} comes after frame {} or the fight's end", fight.now);
        advance(model, fight, frame);
        press(model, fight, what);
    }
    advance(model, fight, model.fight_frames);
}

pub fn press(model: &Model, fight: &mut Fight, what: Press) {
    match what {
        Some(skill) => {
            cast_skill(model, fight, skill, false);
        }
        None => take_control(model, fight, model.controlled),
    }
}

/// Plays on, up to and with everything of a frame; when the next thing comes.
pub fn advance(model: &Model, fight: &mut Fight, to: Frame) -> Frame {
    loop {
        let first = fight.schedule.next(model);
        let scheduled = first.map(|(_, frame, step)| (frame, step));
        let combustion = fight.statuses.burning().map(|burning| (burning.next_tick, Step::CombustionTick));
        let next =
            [scheduled, combustion, fight.buffs.next(model), fight.enemy_attacks.next()].into_iter().flatten().min();
        let Some((frame, step)) = next.filter(|&(frame, _)| frame <= to) else {
            pass_time(model, fight, to);
            return next.map_or(NEVER, |(frame, _)| frame);
        };
        pass_time(model, fight, frame);
        match step {
            Step::CombustionTick => land_combustion_tick(model, fight),
            Step::BuffEnd => end_buffs(model, fight),
            Step::BuffTick => tick_buff(model, fight),
            Step::EnemyAttack => attack_the_team(model, fight),
            Step::SlowDown
            | Step::Burst
            | Step::Action
            | Step::Energy
            | Step::Hit
            | Step::ActionAfterHits
            | Step::SkillPath
            | Step::TeammateAttack
            | Step::ComboCooldownEnd => {
                let (index, ..) = first.expect("something is scheduled");
                let due = fight.schedule.take(index);
                happen(model, fight, due);
            }
        }
        fight.let_go_of_buffs(model);
    }
}

/// Nothing happens between now and that frame: whatever buff is on now is on until then.
pub fn pass_time(model: &Model, fight: &mut Fight, to: Frame) {
    for FasterCooldowns { buff, skills, by } in &model.faster_cooldowns {
        if fight.buffs.all().iter().any(|x| x.buff == *buff) {
            skills.iter().for_each(|&skill| fight.cooldowns.run_faster(skill, *by, fight.now, to));
        }
    }
    fight.now = to;
}

fn happen(model: &Model, fight: &mut Fight, due: Due) {
    let cast = due.cast.map(|of| of.cast);
    let of_a_cast = |cast: Option<CastId>| cast.expect("a skill's path without its cast");
    match due.what {
        Coming::SlowDown { slowdown, kind } => slow_down(model, fight, due.clock, kind, slowdown),
        Coming::Burst { element, kind } => land_burst(model, fight, due.clock, element, kind),
        Coming::Actions { trigger, event, by, .. } => {
            let start = fight.events.end();
            act(model, fight, trigger, event, by);
            hear_new(model, fight, start, by);
        }
        Coming::Energy { to, amount } => gain_energy(model, fight, to, amount, EnergyFrom::SpentSp),
        Coming::Hit(coming) => land_hit(model, fight, coming),
        Coming::Jump(skipped) => {
            let start = fight.events.end();
            jump(model, fight, due.clock, of_a_cast(cast), skipped);
            hear_new(model, fight, start, None);
        }
        Coming::End => {
            let start = fight.events.end();
            end_cast(model, fight, due.clock, of_a_cast(cast));
            hear_new(model, fight, start, None);
        }
        Coming::TeammateAttack(after) => teammates::attack(model, fight, due.clock, after),
        Coming::ComboCooldownEnd => {
            let start = fight.events.end();
            fight.events.add(due.clock, 1, Happened::ComboCooldownEnded);
            hear_new(model, fight, start, None);
        }
    }
}

/// The enemy's blow meets everyone.
fn attack_the_team(model: &Model, fight: &mut Fight) {
    let start = fight.events.end();
    let attack = fight.enemy_attacks.take();
    let controlled = fight.acts.controlled().0;
    let met = if attack == Attack::Charge { controlled..controlled + 1 } else { 0..model.operators.len() };
    met.for_each(|operator| fight.events.add(OperatorId(operator), 1, Happened::EnemyAttack(attack)));
    hear_new(model, fight, start, None);
}

fn end_buffs(model: &Model, fight: &mut Fight) {
    let start = fight.events.end();
    fight.buffs.run_out(model, &mut fight.events, fight.now);
    hear_new(model, fight, start, None);
}

fn tick_buff(model: &Model, fight: &mut Fight) {
    let ticked = fight.buffs.tick(model, fight.now);
    let buff = &model.buffs[ticked.buff.0];
    let start = fight.events.end();
    let at_its_start = ticked.given == fight.now;
    let what = Happened::BuffTick { buff: ticked.buff, at_its_start, atk_of_last_tick: ticked.atk_of_last_tick };
    fight.events.add(buff.owner, 1, what);
    hear_new(model, fight, start, None);
    if let Some(class) = buff.ticks.as_ref().and_then(|ticks| ticks.atk_of_last_tick) {
        let atk = zones(model, fight, class, NO_CAST).whole_atk();
        fight.buffs.set_atk_of_last_tick(ticked.buff, ticked.given, atk);
    }
}
