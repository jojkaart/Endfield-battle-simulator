//! Triggers: who acts on an event, and what they do then. A trigger's hit can land inside its event (landing.rs), which
//! sets off triggers again: the one circle between two files.

use crate::acting::Skip;
use crate::conditions::{Moment, amount, met};
use crate::events::{Event, Happened, Origin, listeners};
use crate::fight::Fight;
use crate::giving::{gain_sp, give_buff};
use crate::holds::hit_stop;
use crate::ids::{CastId, OperatorId, SkillId, TriggerId};
use crate::kinds::SkillKind;
use crate::landing::land_hit;
use crate::model::{ComboOpening, CooldownChange, Deed, Model, Phase, TriggeredHit};
use crate::schedule::{Coming, ComingHit, Due, OfCast, Read};
use crate::time::{Frame, NEVER, rounded};
use crate::windows::OpenWindow;
use std::ops::Range;

/// Lets the triggers of a phase act on some events; what they set off waits at the end of the queue for `hear_new`.
/// `by`: the skill behind the events, if one is.
pub fn hear(model: &Model, fight: &mut Fight, events: Range<usize>, phase: Phase, by: Option<Origin>) {
    for index in events {
        hear_one(model, fight, index, Some(phase), by);
    }
}

/// Lets every trigger act on the events since `from`, and on what those set off in turn, and forgets them.
pub fn hear_new(model: &Model, fight: &mut Fight, from: usize, by: Option<Origin>) {
    let mut index = from;
    while index < fight.events.end() {
        hear_one(model, fight, index, None, by);
        index += 1;
    }
    fight.events.forget_from(from);
}

/// `hear`, then everything that set off.
pub fn act_on(model: &Model, fight: &mut Fight, events: Range<usize>, phase: Phase, by: Option<Origin>) {
    let set_off = fight.events.end();
    hear(model, fight, events, phase, by);
    hear_new(model, fight, set_off, by);
}

/// `phase` None: every trigger, whatever its phase.
fn hear_one(model: &Model, fight: &mut Fight, index: usize, phase: Option<Phase>, by: Option<Origin>) {
    let event = fight.events.at(index);
    let acts = |id: &TriggerId| {
        let trigger = &model.triggers[id.0];
        let hears = phase.is_none_or(|phase| phase == trigger.phase);
        hears && met(fight, trigger.condition.as_ref(), Moment::of(&event))
    };
    // All conditions are judged before any trigger acts.
    let acting: Vec<TriggerId> = listeners(model, &event).iter().copied().filter(acts).collect();
    for id in acting {
        act_or_wait(model, fight, id, event, by);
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
                if let Some(recorded) = fight.buffs.end_layers(*buff, *layers, fight.now) {
                    fight.events.add(owner, 1, Happened::BuffEnded { buff: *buff, used_up: true, recorded });
                }
            }
            Deed::ExtendBuff { buff, frames } => {
                let frames = rounded(amount(fight, frames, moment));
                fight.buffs.extend(*buff, frames, fight.now);
            }
            Deed::OpenCombo(opening) => open_combo(fight, opening, event.count, owner, by),
            Deed::ChangeCooldowns(change) => change_cooldowns(model, fight, change, event),
            Deed::Hits { hits, now } => schedule_hits(model, fight, hits, *now, event),
            Deed::GiveSp(gains) => {
                let of_owner = by.filter(|by| by.operator == owner);
                let kind = of_owner.map_or(SkillKind::None, |by| by.kind);
                gain_sp(model, fight, gains.of(kind), owner, moment);
            }
            Deed::JudgeJump { skill, jump } => judge_jump(model, fight, *skill, *jump, moment),
            Deed::HitStop(frames) => hit_stop(fight, owner, *frames),
        }
    }
}

/// Lights the combo skills' icons; `by`: the skill behind the event.
fn open_combo(fight: &mut Fight, opening: &ComboOpening, count: i32, owner: OperatorId, by: Option<Origin>) {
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
        let frames = rounded(amount(fight, frames, Moment::of(&event)));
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
        let what = Coming::Hit(coming_hit(model, fight, triggered, event));
        for &frame in hit.frames.iter().filter(|&&frame| !at_once(frame)) {
            fight.schedule.add(model, Due { frame: fight.now + frame, clock: hit.operator, cast: None, what });
        }
    }
    for triggered in hits {
        let coming = coming_hit(model, fight, triggered, event);
        for _ in model.hits[triggered.hit.0].frames.iter().filter(|&&frame| at_once(frame)) {
            land_hit(model, fight, coming);
        }
    }
}

fn coming_hit(model: &Model, fight: &Fight, triggered: &TriggeredHit, event: Event) -> ComingHit {
    let damage = triggered.damage.as_ref().map(|damage| Read::Damage(amount(fight, damage, Moment::of(&event))));
    let read = damage.unwrap_or(Read::Nothing);
    let hit = ComingHit { hit: triggered.hit, cast: None, count: 1, brings_sp_of: None, read, not_raised_by: None };
    let Happened::BuffTick { buff, at_its_start, atk_of_last_tick } = event.what else { return hit };
    let not_raised_by = at_its_start.then_some((buff, fight.now));
    let read = if model.hits[triggered.hit.0].atk_of_last_tick { Read::Atk(atk_of_last_tick) } else { read };
    ComingHit { read, not_raised_by, ..hit }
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
    let skipped = Skip { from: jump.at, to: jump.to };
    fight.schedule.drop_jump(acting.cast, skipped);
    if met(fight, jump.condition.as_ref(), moment) {
        let frame = fight.now + jump.at - playing;
        let cast = Some(OfCast { cast: acting.cast, leaves: frame });
        let what = Coming::Jump(skipped);
        fight.schedule.add(model, Due { frame, clock: operator, cast, what });
    }
}
