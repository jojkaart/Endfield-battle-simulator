//! Triggers: who hears an event, and what they do then. A trigger's hit can land inside its event (landing.rs), which
//! sets off triggers again: the one circle between two files.

use crate::conditions::{Moment, amount, met};
use crate::events::{Event, Happened, Origin, listeners};
use crate::fight::Fight;
use crate::giving::give_buff;
use crate::holds::{freeze, hit_stop};
use crate::ids::{CastId, OperatorId, SkillId, TriggerId};
use crate::landing::{gain_sp, land_hit};
use crate::model::{ComboOpening, CooldownChange, Deed, Model, Phase, SkillKind, TriggeredHit};
use crate::schedule::{Coming, ComingHit, Due, OfCast};
use crate::time::{Frame, NEVER, rounded};
use crate::windows::OpenWindow;
use std::ops::Range;

/// Which triggers hear, of which events.
#[derive(Clone, Copy)]
pub struct Hearing {
    /// None: every trigger, whatever its phase.
    pub phase: Option<Phase>,
    pub of: fn(&Happened) -> bool,
    /// The skill behind the events, if one is.
    pub by: Option<Origin>,
}

/// Lets the triggers act on some events; what they set off waits at the end of the queue for `hear_new`.
pub fn hear(model: &Model, fight: &mut Fight, events: Range<usize>, hearing: Hearing) {
    for index in events {
        let event = fight.events.at(index);
        if (hearing.of)(&event.what) {
            hear_one(model, fight, event, hearing);
        }
    }
}

/// Lets every trigger act on the events since `from`, and on what those set off in turn, and forgets them.
pub fn hear_new(model: &Model, fight: &mut Fight, from: usize, by: Option<Origin>) {
    let mut index = from;
    while index < fight.events.end() {
        let event = fight.events.at(index);
        hear_one(model, fight, event, Hearing { phase: None, of: |_| true, by });
        index += 1;
    }
    fight.events.forget_from(from);
}

pub fn act_on(model: &Model, fight: &mut Fight, events: Range<usize>, hearing: Hearing) {
    let set_off = fight.events.end();
    hear(model, fight, events, hearing);
    hear_new(model, fight, set_off, hearing.by);
}

/// The most triggers on one event.
const MOST_LISTENERS: usize = u32::BITS as usize;

fn hear_one(model: &Model, fight: &mut Fight, event: Event, hearing: Hearing) {
    if hearing.phase.is_none_or(|phase| phase == Phase::AfterDamage) {
        follow(model, fight, event);
    }
    let triggers = listeners(model, &event);
    assert!(triggers.len() <= MOST_LISTENERS, "too many triggers on one event");
    // All conditions are judged before any trigger acts.
    let mut acting = 0_u32;
    for (index, &id) in triggers.iter().enumerate() {
        let trigger = &model.triggers[id.0];
        let hears = hearing.phase.is_none_or(|phase| phase == trigger.phase);
        if hears && met(fight, trigger.condition.as_ref(), Moment::of(&event)) {
            acting |= 1 << index;
        }
    }
    for (index, &id) in triggers.iter().enumerate() {
        if acting & (1 << index) != 0 {
            act_or_wait(model, fight, id, event, hearing.by);
        }
    }
}

/// What an event does by itself.
fn follow(model: &Model, fight: &mut Fight, event: Event) {
    if let Happened::Control { freezes: Some(frames), .. } = event.what {
        freeze(model, fight, frames);
    }
    if let Happened::BuffEnded { buff, .. } = event.what {
        fight.windows.close_with(buff);
    }
}

fn act_or_wait(model: &Model, fight: &mut Fight, id: TriggerId, event: Event, by: Option<Origin>) {
    let trigger = &model.triggers[id.0];
    let Some(delay) = &trigger.delay else { return act(model, fight, id, event, by) };
    let frame = fight.now + delay.frames;
    let of_cast = |cast: CastId| OfCast { cast, leaves: delay.leaves.map_or(frame, |leaves| fight.now + leaves) };
    let cast = event.what.cast().filter(|_| delay.of_cast).map(of_cast);
    let clock = if cast.is_some() { event.operator } else { trigger.owner };
    let what = Coming::Actions { trigger: id, event, by, awaited: delay.awaited };
    fight.schedule.add(model, Due { frame, clock, cast, what });
}

/// A trigger's actions, one after the other.
pub fn act(model: &Model, fight: &mut Fight, id: TriggerId, event: Event, by: Option<Origin>) {
    let trigger = &model.triggers[id.0];
    let owner = trigger.owner;
    let moment = Moment::of(&event);
    for action in &trigger.actions {
        if !met(fight, action.condition.as_ref(), moment) {
            continue;
        }
        match &action.what {
            Deed::GiveBuff(buff) => give_buff(model, fight, *buff, owner, moment),
            Deed::EndBuff { buff, layers } => {
                fight.buffs.end_layers(&mut fight.events, (owner, *buff), *layers, fight.now);
            }
            Deed::ExtendBuff { buff, frames } => {
                fight.buffs.extend(*buff, rounded(amount(frames, moment)), fight.now);
            }
            Deed::OpenCombo(opening) => open_combo(fight, opening, event.count, (owner, by)),
            Deed::ChangeCooldowns(change) => change_cooldowns(model, fight, change, event),
            Deed::Hits { hits, now } => schedule_hits(model, fight, hits, *now, event),
            Deed::GiveSp(gains) => {
                let of_owner = by.filter(|by| by.operator == owner);
                let kind = of_owner.map_or(SkillKind::None, |by| by.kind);
                gain_sp(model, fight, &gains[kind as usize], moment, owner);
            }
            Deed::JudgeJump { skill, jump } => judge_jump(model, fight, *skill, *jump, moment),
            Deed::HitStop(frames) => hit_stop(fight, owner, *frames),
        }
    }
}

/// Lights the combo skills' icons; `by`: the trigger's owner and the skill behind the event.
fn open_combo(fight: &mut Fight, opening: &ComboOpening, count: i32, (owner, by): (OperatorId, Option<Origin>)) {
    let own_combo = by.is_some_and(|by| by.operator == owner && by.kind == SkillKind::Combo);
    if opening.not_by_own_combo && own_combo {
        return;
    }
    let from = fight.now;
    let until = opening.frames.map_or(NEVER, |frames| from + frames);
    let new = OpenWindow { from, until, count, pressed: false, while_buff: opening.while_buff };
    let ready = opening.skills.iter().map(|&skill| fight.cooldowns.over(skill)).min().unwrap_or(0);
    for &window in &opening.windows {
        fight.windows.open(window, new, ready);
    }
}

fn change_cooldowns(model: &Model, fight: &mut Fight, change: &CooldownChange, event: Event) {
    let named = |skill: SkillId| !change.of_event_operator || model.skills[skill.0].operator == event.operator;
    for (skill, frames) in change.skills.iter().filter(|(skill, _)| named(*skill)) {
        let frames = rounded(amount(frames, Moment::of(&event)));
        if change.set {
            fight.cooldowns.start(*skill, fight.now, frames);
        } else {
            fight.cooldowns.add(*skill, fight.now, frames);
        }
    }
}

fn schedule_hits(model: &Model, fight: &mut Fight, hits: &[TriggeredHit], now: bool, event: Event) {
    let at_once = |frame: Frame| now && frame == 0;
    for triggered in hits {
        let hit = &model.hits[triggered.hit.0];
        let what = Coming::Hit(coming_hit(fight, triggered, event));
        for &frame in hit.frames.iter().filter(|&&frame| !at_once(frame)) {
            fight.schedule.add(model, Due { frame: fight.now + frame, clock: hit.operator, cast: None, what });
        }
    }
    for triggered in hits {
        let coming = coming_hit(fight, triggered, event);
        for _ in model.hits[triggered.hit.0].frames.iter().filter(|&&frame| at_once(frame)) {
            land_hit(model, fight, coming, None);
        }
    }
}

fn coming_hit(fight: &Fight, triggered: &TriggeredHit, event: Event) -> ComingHit {
    let fixed = triggered.damage.as_ref().map(|damage| amount(damage, Moment::of(&event)));
    let hit =
        ComingHit { hit: triggered.hit, count: 1, brings_sp_of: None, read: fixed.unwrap_or(0.0), not_raised_by: None };
    let Happened::BuffTick { buff, at_its_start, atk_of_last_tick } = event.what else { return hit };
    let not_raised_by = at_its_start.then_some((buff, fight.now));
    ComingHit { read: fixed.unwrap_or(atk_of_last_tick), not_raised_by, ..hit }
}

/// Decides one of the running skill's jumps again, as long as the skill hasn't come to it.
fn judge_jump(model: &Model, fight: &mut Fight, skill: SkillId, jump: usize, moment: Moment) {
    let operator = model.skills[skill.0].operator;
    let jump = &model.skills[skill.0].jumps[jump];
    let Some(&acting) = fight.acts.running(operator).filter(|acting| acting.skill == skill) else { return };
    let playing = acting.skill_frame(fight.now);
    if playing >= jump.at {
        return;
    }
    fight.schedule.drop_jump(acting.cast, (jump.at, jump.to));
    if met(fight, jump.condition.as_ref(), moment) {
        let frame = fight.now + jump.at - playing;
        let cast = Some(OfCast { cast: acting.cast, leaves: frame });
        let what = Coming::Jump { from: jump.at, to: jump.to };
        fight.schedule.add(model, Due { frame, clock: operator, cast, what });
    }
}
