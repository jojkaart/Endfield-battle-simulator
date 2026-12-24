//! A cast from its press to its end: what it costs, what it puts on the way, the frames it skips.

use crate::acting::{Acting, Skip};
use crate::buffs::{ActiveBuff, Ending};
use crate::conditions::{Moment, amount, met};
use crate::events::Happened;
use crate::fight::Fight;
use crate::giving::{gain_energy, move_combo_cooldown_end};
use crate::holds::{end_slowdowns, slow_down};
use crate::ids::{CastId, HitId, OperatorId, SkillId};
use crate::kinds::SkillKind;
use crate::model::{ChainStep, Hit, Leaves, MOST_LINKS, Model};
use crate::schedule::{AttackAfter, Coming, ComingHit, Due, OfCast, Read};
use crate::statistics::EnergyFrom;
use crate::time::{Frame, NEVER};
use crate::zones::AtkOfThen;
use std::iter::repeat_n;

/// Casts a skill now, whatever a press would have to wait for (gates.rs). `by_itself`: a teammate's own attack.
pub fn cast(model: &Model, fight: &mut Fight, id: SkillId, by_itself: bool) -> CastId {
    let skill = &model.skills[id.0];
    let operator = skill.operator;
    let cast = CastId(fight.casts);
    fight.casts += 1;
    let beside = met(fight, Some(&skill.beside), Moment::with_count(1));
    let natural = pay(model, fight, id);
    if beside {
        fight.acts.cast_beside(operator, cast);
    } else {
        end_running(model, fight, operator);
    }
    let path = judge_path(model, fight, id);
    let is_open = |step: &ChainStep| met(fight, step.condition.as_ref(), Moment::with_count(1));
    let next = fight.acts.next_after(skill, fight.now, is_open);
    let (count, opener) = skill.window.map_or((1, None), |window| fight.windows.press(window, fight.now));
    give_energy_for_sp(model, fight, id, natural, (!beside).then_some(cast));
    schedule_hits(model, fight, id, cast, (count, opener.map_or(Read::Nothing, Read::Opener)));
    for &(stack, used) in &skill.uses {
        fight.stacks.add(model, stack, -used);
    }
    fight.events.add(operator, count, Happened::Cast { skill: id, cast, beside });
    use_up_buffs(model, fight, id, cast);
    use_up_links(model, fight, id, cast);
    if !beside {
        schedule_path(model, fight, id, cast, path);
        fight.acts.start(operator, Acting::new(id, cast, fight.now, by_itself), next);
    }
    if skill.finisher {
        fight.stagger.finish();
    }
    for &(shared, frames) in &skill.cooldowns {
        fight.cooldowns.start_shared(shared, fight.now, frames);
        move_combo_cooldown_end(model, fight, shared);
    }
    slow_the_others(model, fight, id, cast);
    if skill.takes_control {
        take_control(model, fight, operator);
    }
    cast
}

/// The slow-downs the cast ends, and its own: one on its first frame holds at once, a later one is the cast's as its hits
/// are.
fn slow_the_others(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId) {
    let skill = &model.skills[id.0];
    if let Some(frame) = skill.resets {
        end_slowdowns(model, fight, fight.now + frame);
    }
    for &slowdown in &skill.slowdowns {
        if slowdown.from == 0 {
            slow_down(model, fight, skill.operator, skill.slows_as, slowdown);
        } else {
            let frame = fight.now + slowdown.from;
            let cast = Some(OfCast { cast, leaves: Some(frame) });
            let what = Coming::SlowDown { slowdown, kind: skill.slows_as };
            fight.schedule.add(model, Due { frame, clock: skill.operator, cast, what });
        }
    }
}

/// The player controls this operator from now on; who was controlled attacks by themselves again.
pub fn take_control(model: &Model, fight: &mut Fight, operator: OperatorId) {
    let left = fight.acts.controlled();
    if left == operator {
        return;
    }
    fight.acts.control(operator);
    fight.schedule.cancel_attacks(operator);
    let_go(model, fight, left);
}

/// An operator the player doesn't control, or no longer, attacks by themselves after a while.
pub fn let_go(model: &Model, fight: &mut Fight, operator: OperatorId) {
    let own = &model.operators[operator.0];
    let delay = if fight.now == 0 { own.opening_delay } else { own.attack_delay };
    let busy = busy_until(model, fight, operator).map_or(0, |end| end + own.attack_delay);
    let what = Coming::TeammateAttack(AttackAfter::APause);
    fight.schedule.add(model, Due { frame: busy.max(fight.now + delay), clock: operator, cast: None, what });
}

/// The end of a skill the player pressed: when any other could cut it short and nothing more is to leave it.
pub fn busy_until(model: &Model, fight: &Fight, operator: OperatorId) -> Option<Frame> {
    let acting = fight.acts.running(operator).filter(|acting| !acting.by_itself)?;
    let awaited = fight.schedule.last_awaited(acting.cast);
    Some(acting.free_from(model).max(awaited.unwrap_or(0)))
}

/// The jumps it takes, judged as it starts, as one number: the first of `Skill.jumps` counts 1, the next 2, then 4.
fn judge_path(model: &Model, fight: &Fight, id: SkillId) -> usize {
    let jumps = model.skills[id.0].jumps.iter().enumerate();
    let taken = jumps.filter(|(_, jump)| met(fight, jump.condition.as_ref(), Moment::with_count(1)));
    taken.map(|(index, _)| 1 << index).sum()
}

/// Spends what the press waited for, its SP and ultimate energy, before it ends anything that made it cheaper; the
/// natural SP in it.
fn pay(model: &Model, fight: &mut Fight, id: SkillId) -> f64 {
    let skill = &model.skills[id.0];
    fight.energy.spend(skill.operator, skill.energy_cost);
    let cost = amount(fight, &skill.sp_cost, Moment::with_count(1));
    fight.statistics.noted_spent_sp(cost);
    fight.sp.spend(&model.sp, fight.now, cost)
}

/// The team gets ultimate energy for the natural SP spent: on the cast's frames, or at once for a skill cast beside
/// another, which plays none (`cast` None).
fn give_energy_for_sp(model: &Model, fight: &mut Fight, id: SkillId, natural: f64, cast: Option<CastId>) {
    let skill = &model.skills[id.0];
    for operator in (0..model.operators.len()).map(OperatorId).filter(|_| natural > 0.0) {
        let gain = natural * amount(fight, &model.operators[operator.0].energy_per_sp, Moment::with_count(1));
        if cast.is_none() || skill.energy_comes.is_empty() {
            gain_energy(model, fight, operator, gain, EnergyFrom::SpentSp);
        }
        for comes in skill.energy_comes.iter().filter(|_| cast.is_some()) {
            let frame = fight.now + comes.at;
            let leaves = (!comes.detached).then_some(frame);
            let what = Coming::Energy { to: operator, amount: gain * comes.share };
            let cast = cast.map(|cast| OfCast { cast, leaves });
            fight.schedule.add(model, Due { frame, clock: skill.operator, cast, what });
        }
    }
}

/// `count` and `read`: what a combo's window gives its hits.
fn schedule_hits(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId, (count, read): (i32, Read)) {
    let skill = &model.skills[id.0];
    let moment = Moment::with_count(count);
    let of_cast = |hit: &&HitId| met(fight, model.hits[hit.0].at_cast.as_ref(), moment);
    let landings_of = |&hit: &HitId| {
        let Hit { frames, times, .. } = &model.hits[hit.0];
        let times = times.as_ref().map_or(1, |times| amount(fight, times, moment) as usize);
        frames.iter().flat_map(move |&frame| repeat_n((hit, frame), times))
    };
    let landings: Vec<_> = skill.hits.iter().filter(of_cast).flat_map(landings_of).collect();
    let first = landings.iter().min_by_key(|(_, frame)| frame).filter(|_| skill.sp.is_some());
    let controlled = Some(fight.acts.controlled());
    let first_to_come = first.and_then(|first| landings.iter().position(|x| x == first));
    for (index, &(hit, frame)) in landings.iter().enumerate() {
        let leaves = match model.hits[hit.0].leaves {
            Leaves::AsItLands => Some(fight.now + frame),
            Leaves::At(launch) => Some(fight.now + launch),
            Leaves::Unknown => None,
        };
        let brings_sp_of = (first_to_come == Some(index)).then_some(id);
        let what = Coming::Hit(ComingHit {
            hit,
            cast: Some(cast),
            controlled,
            count,
            brings_sp_of,
            read,
            not_raised_by: None,
        });
        let cast = Some(OfCast { cast, leaves });
        fight.schedule.add(model, Due { frame: fight.now + frame, clock: skill.operator, cast, what });
    }
}

/// The jumps the cast takes, and its end.
fn schedule_path(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId, path: usize) {
    let skill = &model.skills[id.0];
    let jumps = skill.jumps.iter().enumerate().filter(|(index, _)| path & (1 << index) != 0);
    let jumps = jumps.map(|(_, jump)| (jump.at, Coming::Jump(Skip { from: jump.at, to: jump.to })));
    for (frame, what) in jumps.chain(skill.ends.iter().map(|&end| (end, Coming::End))) {
        let frame = fight.now + frame;
        let cast = Some(OfCast { cast, leaves: Some(frame) });
        fight.schedule.add(model, Due { frame, clock: skill.operator, cast, what });
    }
}

/// The cast uses up the buffs for its kind of skill; its own hits alone keep them.
fn use_up_buffs(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId) {
    let skill = &model.skills[id.0];
    let now = fight.now;
    fight.buffs.use_up(Ending { model, events: &mut fight.events, now, used_up: true }, cast, |x| {
        let buff = &model.buffs[x.buff.0];
        x.is_on(now) && buff.reaches[skill.operator.0] && buff.used_up_by.contains(&skill.kind)
    });
}

/// A battle skill or an ultimate that is pressed takes every Link that reaches it, for its own hits.
fn use_up_links(model: &Model, fight: &mut Fight, id: SkillId, cast: CastId) {
    let skill = &model.skills[id.0];
    let bonus = match skill.kind {
        _ if skill.press.is_none() => return,
        SkillKind::Battle => &model.links.battle,
        SkillKind::Ultimate => &model.links.ultimate,
        SkillKind::Basic | SkillKind::Combo | SkillKind::None => return,
    };
    let now = fight.now;
    let is_link = |x: &ActiveBuff| {
        let buff = &model.buffs[x.buff.0];
        buff.link && x.is_on(now) && buff.reaches[skill.operator.0]
    };
    let links = fight.buffs.all().iter().filter(|x| is_link(x)).count();
    if links == 0 {
        return;
    }
    fight.buffs.end(Ending { model, events: &mut fight.events, now, used_up: true }, is_link);
    let carried = ActiveBuff {
        buff: model.links.buffs[skill.operator.0],
        given: now,
        ends: NEVER,
        next_tick: NEVER,
        value: *bonus.of(links.min(MOST_LINKS) as i32),
        recorded: 0.0,
        atk_of_last_tick: AtkOfThen::default(),
        kept_by: Some(cast),
        ends_with: None,
        skipped: 0,
    };
    fight.buffs.add(model, carried);
}

/// The operator's cast is over: what hasn't left it goes, and the buffs that last as long as it.
pub fn end_running(model: &Model, fight: &mut Fight, operator: OperatorId) {
    let Some(cast) = fight.acts.last_cast(operator) else { return };
    let now = fight.now;
    let ending = Ending { model, events: &mut fight.events, now, used_up: false };
    fight.buffs.end(ending, |x| x.ends_with == Some(cast) && x.ends > now);
    fight.schedule.cancel(cast, now);
    fight.acts.end(operator);
}

/// The skill comes to its end, unless another has replaced it.
pub fn end_cast(model: &Model, fight: &mut Fight, operator: OperatorId, cast: CastId) {
    if fight.acts.running(operator).is_some_and(|acting| acting.cast == cast) {
        end_running(model, fight, operator);
    }
}

/// The skill goes on at another of its frames, unless another has replaced it.
pub fn jump(model: &Model, fight: &mut Fight, operator: OperatorId, cast: CastId, skipped: Skip) {
    let Some(&acting) = fight.acts.running(operator).filter(|acting| acting.cast == cast) else { return };
    let now = fight.now;
    // Held on the jump's own frame, the skill hasn't come to it: what comes later has moved by as much.
    let still_held = (skipped.from - acting.skill_frame(now)).max(0);
    let until = now + skipped.length() + still_held;
    let ends_among_them = |x: &ActiveBuff| x.ends_with == Some(cast) && x.ends > now && x.ends < until;
    fight.buffs.end(Ending { model, events: &mut fight.events, now, used_up: false }, ends_among_them);
    fight.buffs.skip(cast, until, skipped.length());
    fight.schedule.skip(cast, now, until, skipped.length());
    fight.acts.jump(operator, now, skipped);
}
