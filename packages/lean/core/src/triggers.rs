//! Triggers: who acts on an event, and what they do then. A trigger's hit can land inside its event (landing.rs), which
//! sets off triggers again, as a status's damage does (status_damage.rs): the one circle between files.

use crate::acting::{Acting, Skip};
use crate::casts::{cast, end_running, jump};
use crate::conditions::{Moment, amount, met};
use crate::events::{Event, Happened, Origin, Phase, listeners};
use crate::fight::Fight;
use crate::giving::{change_cooldowns, end_buff, gain_energy, gain_energy_unblocked};
use crate::giving::{gain_sp, gain_stacks, give_buff, heal};
use crate::holds::{freeze, hit_stop};
use crate::ids::{CastId, OperatorId, SkillId, TriggerId};
use crate::kinds::SkillKind;
use crate::landing::land_hit;
use crate::limits::{Waiting, What};
use crate::model::{Action, Choice, ComboOpening, Deed, JumpNow, Model, Per, TriggeredHit};
use crate::schedule::{Coming, ComingHit, Due, OfCast, Read};
use crate::statistics::EnergyFrom;
use crate::status_damage::apply_each;
use crate::time::{NEVER, rounded};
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

/// Casts a skill (casts.rs) and lets the triggers act on it.
pub fn cast_skill(model: &Model, fight: &mut Fight, id: SkillId, by_itself: bool) {
    let start = fight.events.end();
    let cast = cast(model, fight, id, by_itself, None);
    hear_cast(model, fight, id, cast, start);
}

/// Lets the triggers act on a cast that has just begun, whose events are those since `start`.
pub fn hear_cast(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId, start: usize) {
    let skill = &model.skills[id.0];
    hear_new(model, fight, start, Some(Origin { operator: skill.operator, kind: skill.kind, cast: Some(cast) }));
    fight.let_go_of_buffs(model);
}

/// A trigger acts on something that a watched fight alone tells, if it does at all.
pub fn touch(model: &Model, fight: &mut Fight, id: TriggerId) {
    let event = Event { operator: fight.acts.controlled(), count: 1, what: Happened::Touched, crit: None };
    let holds = met(model, fight, model.triggers[id.0].condition.as_ref(), Moment::of(&event));
    if holds && starts(model, fight, id, event.operator, None) {
        act_or_wait(model, fight, id, event, None);
    }
}

/// `phase` None: every trigger, whatever its phase.
fn hear_one(model: &Model, fight: &mut Fight, index: usize, phase: Option<Phase>, by: Option<Origin>) {
    let event = fight.events.at(index);
    let after_damage = phase.is_none_or(|phase| phase == Phase::AfterDamage);
    if let Happened::Control { freezes: Some(frames), .. } = event.what
        && after_damage
    {
        freeze(model, fight, frames, event.operator);
    }
    let from = Origin::kind_of(by, event.operator);
    let acts = |id: &TriggerId| {
        let trigger = &model.triggers[id.0];
        let acts_in = event.what.phase(trigger.before_damage, trigger.on_infliction);
        let hears = phase.is_none_or(|phase| phase == acts_in)
            && trigger.only_from.as_ref().is_none_or(|kinds| kinds.contains(&from));
        hears && met(model, fight, trigger.condition.as_ref(), Moment::of(&event))
    };
    // All conditions are judged before any trigger acts.
    let on_crit = event.crit.map_or(&[][..], |class| &model.listeners.status_crit[class.0]);
    let mut acting: Vec<TriggerId> = listeners(model, &event).iter().chain(on_crit).copied().filter(acts).collect();
    if !on_crit.is_empty() {
        acting.sort_unstable();
    }
    for id in acting {
        if starts(model, fight, id, event.subject(), by.and_then(|by| by.cast)) {
            act_or_wait(model, fight, id, event, by);
        }
    }
}

/// Whether a trigger acts now that its condition holds: its limits, which those that acted before it on the event may
/// have started, then its chance. What it does starts its limits, whenever it does it.
fn starts(model: &Model, fight: &mut Fight, id: TriggerId, by: OperatorId, cast: Option<CastId>) -> bool {
    let trigger = &model.triggers[id.0];
    let now = fight.now;
    let allowed = trigger.limits.is_empty() || fight.limits.allow(id, by, cast, now);
    if !allowed || trigger.chance.is_some_and(|chance| fight.chances.draw() >= chance) {
        return false;
    }
    for limit in &trigger.limits {
        let held = if limit.on_world_clock { fight.stops.hold_on_new_timer(model, now) } else { 0 };
        let until = limit.frames.map_or(NEVER, |frames| now + frames + held);
        let on = match limit.per {
            Per::Cast => cast.map(What::Of),
            Per::Operator => Some(What::By(by)),
            Per::Trigger => Some(What::Anything),
        };
        on.into_iter().for_each(|on| fight.limits.start(Waiting { trigger: id, until, on }, now));
    }
    true
}

fn act_or_wait(model: &Model, fight: &mut Fight, id: TriggerId, event: Event, by: Option<Origin>) {
    let trigger = &model.triggers[id.0];
    let Some(delay) = &trigger.delay else { return act(model, fight, id, event, by) };
    let frame = fight.now + delay.frames;
    let cast = event.what.cast().map(|cast| OfCast { cast, leaves: fight.now + delay.leaves });
    let clock = if cast.is_some() { event.operator } else { trigger.owner };
    let what = Coming::Actions { trigger: id, event, by, awaited: delay.awaited, after_hits: delay.after_hits };
    fight.schedule.add(model, Due { frame, clock, cast, what });
}

/// Why something is done: the event, for whom the trigger acts, and the kind of their skill behind it.
#[derive(Clone, Copy)]
struct Cause {
    trigger: TriggerId,
    event: Event,
    owner: OperatorId,
    kind: SkillKind,
}

/// What a trigger does.
pub fn act(model: &Model, fight: &mut Fight, id: TriggerId, event: Event, by: Option<Origin>) {
    let trigger = &model.triggers[id.0];
    let owner = trigger.owner;
    act_all(
        model,
        fight,
        &trigger.actions,
        Cause { trigger: id, event, owner, kind: Origin::kind_of(by, owner) },
        &mut Moment::of(&event),
    );
}

/// Actions, one after the other.
fn act_all(model: &Model, fight: &mut Fight, actions: &[Action], cause: Cause, moment: &mut Moment) {
    for action in actions {
        if met(model, fight, action.condition.as_ref(), *moment) {
            act_once(model, fight, &action.what, cause, moment);
        }
    }
}

fn act_once(model: &Model, fight: &mut Fight, deed: &Deed, cause: Cause, moment: &mut Moment) {
    let Cause { trigger, event, owner, kind } = cause;
    match deed {
        Deed::Apply(applications) => {
            apply_each(model, fight, applications, Origin { operator: owner, kind, cast: None }, moment);
        }
        Deed::Cast(skill) => {
            cast(model, fight, *skill, false, None);
        }
        Deed::ChangeCooldowns(change) => change_cooldowns(model, fight, change, *moment),
        Deed::Choose(choices) => {
            if let Some(choice) = choose(model, fight, trigger, choices, *moment) {
                act_all(model, fight, &choice.actions, cause, moment);
            }
        }
        Deed::ClearEnergy => fight.energy.spend(owner, model.operators[owner.0].energy_max),
        Deed::EndBuff { buff, layers } => end_buff(fight, *buff, *layers, owner),
        Deed::EndSkill => end_running(model, fight, owner),
        Deed::ExtendBuff { buff, frames, at_least } => {
            let frames = rounded(amount(model, fight, frames, *moment));
            fight.buffs.extend(*buff, frames, *at_least, fight.now);
        }
        Deed::GainStacks(gains) => gain_stacks(model, fight, gains, owner, *moment),
        Deed::GiveBuff(giving) => give_buff(model, fight, giving, owner, *moment),
        Deed::GiveBuffOf(by_operator) => {
            give_buff(model, fight, &by_operator[event.subject().0], owner, *moment);
        }
        Deed::GiveEnergy { amount: more, unblocked, raised } => {
            let gain = if *unblocked { gain_energy_unblocked } else { gain_energy };
            let more = amount(model, fight, more, *moment);
            gain(model, fight, owner, more, EnergyFrom::Trigger { id: trigger, raised: *raised });
        }
        Deed::GiveSp(gains) => gain_sp(model, fight, gains.of(kind), owner, *moment),
        Deed::Heal(given) => heal(fight, given, owner, event.operator),
        Deed::HitStop(stop) => hit_stop(model, fight, owner, stop),
        Deed::Hits { hits, now } => schedule_hits(model, fight, hits, *now, event),
        Deed::JudgeJump { skill, jump } => judge_jump(model, fight, *skill, *jump, *moment),
        Deed::Jump(taken) => jump_now(model, fight, taken),
        Deed::OpenCombo(opening) => open_combo(model, fight, opening, event),
    }
}

/// One of them by chance, each as often as its weight says. A number is drawn whatever they weigh, so that the draws
/// after it don't depend on them.
fn choose<'a>(
    model: &Model,
    fight: &mut Fight,
    trigger: TriggerId,
    choices: &'a [Choice],
    moment: Moment,
) -> Option<&'a Choice> {
    if let Some(seen) = fight.choice_seen(trigger) {
        return choices.get(seen);
    }
    let weights: Vec<f64> = choices.iter().map(|choice| amount(model, fight, &choice.weight, moment)).collect();
    let mut left = fight.chances.draw() * weights.iter().sum::<f64>();
    let mut chosen = None;
    for (choice, weight) in choices.iter().zip(weights).filter(|&(_, weight)| weight > 0.0) {
        chosen = Some(choice);
        if left < weight {
            break;
        }
        left -= weight;
    }
    chosen
}

/// The running skill goes on at another of its frames, from any frame of a part of it.
fn jump_now(model: &Model, fight: &mut Fight, taken: &JumpNow) {
    let operator = model.skills[taken.skill.0].operator;
    let goes_on = |acting: &&Acting| acting.skill == taken.skill && !acting.keeps_to_path;
    let Some(&acting) = fight.acts.running(operator).filter(goes_on) else { return };
    let playing = fight.skill_frame(model, &acting);
    if taken.from <= playing && playing < taken.until && playing < taken.to {
        jump(model, fight, operator, acting.cast, Skip { from: playing, to: taken.to });
    }
}

/// Lights the combo skills' icons, but for a cooldown that still runs.
fn open_combo(model: &Model, fight: &mut Fight, opening: &ComboOpening, event: Event) {
    let from = fight.now;
    let ready = fight.cooldowns.first_over(&opening.skills);
    if ready > from {
        return;
    }
    let until = opening.frames.map_or(NEVER, |frames| from + frames + fight.stops.hold_on_new_timer(model, from));
    let Event { count, what: by, .. } = event;
    let new = OpenWindow { from, until, count, while_buff: opening.while_buff, by };
    for &window in &opening.windows {
        fight.windows.open(window, new, ready);
    }
}

fn schedule_hits(model: &Model, fight: &mut Fight, hits: &[TriggeredHit], now: bool, event: Event) {
    let mut land_now = Vec::new();
    for triggered in hits {
        let hit = &model.hits[triggered.hit.0];
        if !met(model, fight, hit.at_cast.as_ref(), Moment::of(&event)) {
            continue;
        }
        let coming = coming_hit(model, fight, triggered, event);
        for landing in &hit.landings {
            if now && landing.at == 0 {
                land_now.push(coming);
            } else {
                let what = Coming::Hit(coming);
                fight.schedule.add(model, Due { frame: fight.now + landing.at, clock: hit.operator, cast: None, what });
            }
        }
    }
    land_now.into_iter().for_each(|coming| land_hit(model, fight, coming));
}

fn coming_hit(model: &Model, fight: &Fight, triggered: &TriggeredHit, event: Event) -> ComingHit {
    let damage = triggered.damage.as_ref().map(|damage| Read::Damage(amount(model, fight, damage, Moment::of(&event))));
    let read = damage.unwrap_or(Read::Nothing);
    let hit = ComingHit {
        hit: triggered.hit,
        cast: None,
        controlled: None,
        count: 1,
        brings_sp_of: None,
        read,
        not_raised_by: None,
        seen: None,
    };
    let Happened::BuffTick { buff, at_its_start, atk_of_last_tick } = event.what else { return hit };
    let not_raised_by = at_its_start.then_some((buff, fight.now));
    let read = if model.hits[triggered.hit.0].atk_of_last_tick { Read::Atk(atk_of_last_tick) } else { read };
    ComingHit { read, not_raised_by, ..hit }
}

/// Decides one of the running skill's jumps again, as long as the skill hasn't come to it.
fn judge_jump(model: &Model, fight: &mut Fight, skill: SkillId, jump: usize, moment: Moment) {
    let operator = model.skills[skill.0].operator;
    let jump = &model.skills[skill.0].jumps[jump];
    let goes_on = |acting: &&Acting| acting.skill == skill && !acting.keeps_to_path;
    let Some(&acting) = fight.acts.running(operator).filter(goes_on) else { return };
    if fight.skill_frame(model, &acting) >= jump.at {
        return;
    }
    let skipped = Skip { from: jump.at, to: jump.to };
    if !met(model, fight, jump.condition.as_ref(), moment) {
        fight.schedule.drop_jump(acting.cast, skipped);
    } else if !fight.schedule.has_jump(acting.cast, skipped) {
        let frame = acting.frame_of(jump.at);
        let cast = Some(OfCast { cast: acting.cast, leaves: frame });
        let what = Coming::Jump(skipped);
        fight.schedule.add(model, Due { frame, clock: operator, cast, what });
    }
}
